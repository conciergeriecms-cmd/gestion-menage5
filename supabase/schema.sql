-- ============================================================
-- SCHEMA: Gestion ménage & linge multi-logements
-- À exécuter dans Supabase : SQL Editor > New query > Run
-- ============================================================

-- Extension nécessaire pour générer des UUID
create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- 1. PROFILS UTILISATEURS
-- Chaque compte (admin ou propriétaire) a un profil avec un rôle.
-- La femme de ménage n'a PAS de compte : elle utilise un code (voir plus bas).
-- ------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('admin', 'proprietaire')),
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 2. LOGEMENTS
-- owner_id = le propriétaire qui peut le voir.
-- L'admin voit tout, peu importe owner_id.
-- ------------------------------------------------------------
create table logements (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  adresse text,
  owner_id uuid references profiles(id) on delete set null,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 3. CODES D'ACCÈS MÉNAGE
-- Un code à 6 chiffres par logement, donné à la femme de ménage.
-- Pas de compte nécessaire : elle tape le code sur l'écran d'accueil.
-- ------------------------------------------------------------
create table codes_acces (
  id uuid primary key default gen_random_uuid(),
  logement_id uuid not null references logements(id) on delete cascade,
  code text not null unique,
  actif boolean default true,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 4. MODÈLES DE TÂCHES (checklist type, réutilisable par logement)
-- ------------------------------------------------------------
create table taches_modeles (
  id uuid primary key default gen_random_uuid(),
  logement_id uuid not null references logements(id) on delete cascade,
  libelle text not null,
  ordre integer default 0,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------
-- 5. PASSAGES DE MÉNAGE (une "session" de ménage = une visite)
-- ------------------------------------------------------------
create table passages (
  id uuid primary key default gen_random_uuid(),
  logement_id uuid not null references logements(id) on delete cascade,
  date_passage timestamptz default now(),
  termine boolean default false
);

-- ------------------------------------------------------------
-- 6. TÂCHES COCHÉES pour un passage donné
-- ------------------------------------------------------------
create table taches_passage (
  id uuid primary key default gen_random_uuid(),
  passage_id uuid not null references passages(id) on delete cascade,
  tache_modele_id uuid references taches_modeles(id) on delete set null,
  libelle text not null, -- copié au moment du passage, garde l'historique même si le modèle change
  faite boolean default false,
  fait_a timestamptz
);

-- ------------------------------------------------------------
-- 7. PHOTOS liées à un passage
-- Stockage réel des fichiers : bucket Supabase Storage "photos-menage"
-- expire_a = date_passage + 24h, une tâche planifiée les supprime (voir edge function)
-- ------------------------------------------------------------
create table photos (
  id uuid primary key default gen_random_uuid(),
  passage_id uuid not null references passages(id) on delete cascade,
  logement_id uuid not null references logements(id) on delete cascade,
  storage_path text not null,
  created_at timestamptz default now(),
  expire_a timestamptz not null default (now() + interval '24 hours')
);

-- ============================================================
-- SÉCURITÉ : Row Level Security (RLS)
-- ============================================================

alter table profiles enable row level security;
alter table logements enable row level security;
alter table codes_acces enable row level security;
alter table taches_modeles enable row level security;
alter table passages enable row level security;
alter table taches_passage enable row level security;
alter table photos enable row level security;

-- Fonction utilitaire : récupère le rôle de l'utilisateur connecté
create or replace function mon_role()
returns text
language sql security definer stable
as $$
  select role from profiles where id = auth.uid()
$$;

-- ---- PROFILES ----
create policy "Chacun voit son propre profil" on profiles
  for select using (id = auth.uid());

create policy "Admin voit tous les profils" on profiles
  for select using (mon_role() = 'admin');

-- ---- LOGEMENTS ----
create policy "Admin voit tous les logements" on logements
  for all using (mon_role() = 'admin');

create policy "Proprietaire voit ses logements" on logements
  for select using (owner_id = auth.uid());

-- ---- CODES D'ACCÈS ----
-- Seul l'admin gère les codes (création/désactivation).
-- La vérification du code par la femme de ménage se fait via une fonction publique sécurisée (voir plus bas),
-- jamais par lecture directe de la table.
create policy "Admin gere les codes" on codes_acces
  for all using (mon_role() = 'admin');

-- ---- TÂCHES MODÈLES ----
create policy "Admin gere les taches modeles" on taches_modeles
  for all using (mon_role() = 'admin');

create policy "Proprietaire voit les taches de son logement" on taches_modeles
  for select using (
    logement_id in (select id from logements where owner_id = auth.uid())
  );

-- ---- PASSAGES ----
create policy "Admin voit tous les passages" on passages
  for all using (mon_role() = 'admin');

create policy "Proprietaire voit les passages de son logement" on passages
  for select using (
    logement_id in (select id from logements where owner_id = auth.uid())
  );

-- ---- TÂCHES PASSAGE ----
create policy "Admin gere toutes les taches passage" on taches_passage
  for all using (mon_role() = 'admin');

create policy "Proprietaire voit les taches de ses passages" on taches_passage
  for select using (
    passage_id in (
      select p.id from passages p
      join logements l on l.id = p.logement_id
      where l.owner_id = auth.uid()
    )
  );

-- ---- PHOTOS ----
create policy "Admin voit toutes les photos" on photos
  for all using (mon_role() = 'admin');

create policy "Proprietaire voit les photos de son logement" on photos
  for select using (
    logement_id in (select id from logements where owner_id = auth.uid())
  );

-- ============================================================
-- ACCÈS FEMME DE MÉNAGE (sans compte, via code)
-- On utilise une fonction "security definer" : elle s'exécute avec les
-- droits du créateur (donc peut lire/écrire), mais ne fait QUE ce qui est
-- prévu dans le code ci-dessous. Le frontend appelle cette fonction avec
-- le code tapé par la femme de ménage ; jamais d'accès direct aux tables.
-- ============================================================

-- Vérifie un code et renvoie les infos du logement + sa checklist du jour
create or replace function verifier_code_acces(p_code text)
returns json
language plpgsql security definer
as $$
declare
  v_logement_id uuid;
  v_logement record;
  v_passage_id uuid;
  result json;
begin
  select logement_id into v_logement_id
  from codes_acces
  where code = p_code and actif = true;

  if v_logement_id is null then
    return json_build_object('succes', false, 'message', 'Code invalide');
  end if;

  select * into v_logement from logements where id = v_logement_id;

  -- Crée un nouveau passage pour aujourd'hui (ou réutilise celui du jour, non terminé)
  select id into v_passage_id
  from passages
  where logement_id = v_logement_id
    and termine = false
    and date_passage > now() - interval '12 hours'
  order by date_passage desc
  limit 1;

  if v_passage_id is null then
    insert into passages (logement_id) values (v_logement_id)
    returning id into v_passage_id;

    -- Copie les tâches modèles dans ce nouveau passage
    insert into taches_passage (passage_id, tache_modele_id, libelle)
    select v_passage_id, id, libelle
    from taches_modeles
    where logement_id = v_logement_id
    order by ordre;
  end if;

  select json_build_object(
    'succes', true,
    'logement_id', v_logement.id,
    'logement_nom', v_logement.nom,
    'passage_id', v_passage_id,
    'taches', (
      select coalesce(json_agg(json_build_object(
        'id', id, 'libelle', libelle, 'faite', faite
      ) order by libelle), '[]'::json)
      from taches_passage where passage_id = v_passage_id
    )
  ) into result;

  return result;
end;
$$;

-- Coche / décoche une tâche (la femme de ménage doit fournir le passage_id, obtenu via verifier_code_acces)
create or replace function basculer_tache(p_tache_id uuid, p_faite boolean)
returns void
language sql security definer
as $$
  update taches_passage
  set faite = p_faite, fait_a = case when p_faite then now() else null end
  where id = p_tache_id;
$$;

-- Enregistre une photo prise pendant un passage (le chemin du fichier est déjà uploadé dans Storage)
create or replace function ajouter_photo(p_passage_id uuid, p_logement_id uuid, p_storage_path text)
returns uuid
language sql security definer
as $$
  insert into photos (passage_id, logement_id, storage_path)
  values (p_passage_id, p_logement_id, p_storage_path)
  returning id;
$$;

-- ============================================================
-- SUPPRESSION AUTOMATIQUE DES PHOTOS APRÈS 24H
-- À programmer via Supabase : Database > Cron Jobs (pg_cron), toutes les heures.
-- Cette fonction supprime les lignes ET les fichiers expirés.
-- ============================================================

create or replace function purger_photos_expirees()
returns void
language plpgsql security definer
as $$
declare
  r record;
begin
  for r in select storage_path from photos where expire_a < now() loop
    perform storage.delete_object('photos-menage', r.storage_path);
  end loop;

  delete from photos where expire_a < now();
end;
$$;

-- Pour activer pg_cron (à faire une fois, dans le SQL editor) :
-- create extension if not exists pg_cron;
-- select cron.schedule('purge-photos-24h', '0 * * * *', 'select purger_photos_expirees();');
