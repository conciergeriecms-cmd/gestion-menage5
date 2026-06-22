# Maison Claire — Gestion ménage & linge

Application de suivi du ménage et du linge pour plusieurs logements.

## Qui voit quoi ?

- **Admin (vous)** : voit tous les logements, crée les logements, génère les codes d'accès, gère la checklist de chaque logement.
- **Propriétaire** : voit uniquement le ou les logements qui lui sont rattachés (historique des passages, photos, checklist faite).
- **Femme de ménage** : pas de compte. Elle entre un code à 4 chiffres sur la page d'accueil, ce qui lui donne accès à la checklist du jour et à l'envoi de photos, uniquement pour ce logement.

Les photos sont automatiquement supprimées après 24 heures.

---

## Étape 1 — Créer le projet Supabase (gratuit)

1. Allez sur [supabase.com](https://supabase.com) → **Start your project** → connectez-vous.
2. **New project** → donnez un nom (ex. `gestion-menage`), un mot de passe de base de données (notez-le), une région proche (ex. *Central EU*).
3. Attendez ~2 minutes que le projet soit prêt.

### Créer les tables

1. Dans le menu de gauche, ouvrez **SQL Editor**.
2. Cliquez **New query**.
3. Copiez-collez tout le contenu du fichier `supabase/schema.sql` de ce projet, puis cliquez **Run**.

Cela crée toutes les tables, la sécurité (chacun ne voit que ce qu'il doit voir), et les fonctions nécessaires.

### Créer le stockage des photos

1. Dans le menu de gauche, ouvrez **Storage**.
2. **New bucket** → nom exact : `photos-menage` → cochez **Public bucket** → **Create bucket**.

### Activer la suppression automatique après 24h

1. Toujours dans **SQL Editor**, lancez ces deux lignes (une fois) :
   ```sql
   create extension if not exists pg_cron;
   select cron.schedule('purge-photos-24h', '0 * * * *', 'select purger_photos_expirees();');
   ```
   Cela supprime les photos expirées toutes les heures.

### Récupérer vos clés

1. **Project Settings** (icône engrenage en bas à gauche) → **API**.
2. Notez :
   - **Project URL**
   - **anon public key**

---

## Étape 2 — Configurer le projet en local

1. Dupliquez le fichier `.env.example` en `.env` :
   ```bash
   cp .env.example .env
   ```
2. Ouvrez `.env` et collez vos deux valeurs Supabase :
   ```
   VITE_SUPABASE_URL=https://xxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGc...
   ```
3. Installez les dépendances et lancez le projet :
   ```bash
   npm install
   npm run dev
   ```
4. Ouvrez l'adresse affichée (en général `http://localhost:5173`).

---

## Étape 3 — Créer votre compte admin

Supabase ne crée pas de compte automatiquement : il faut le faire une fois, manuellement.

1. Dans le tableau de bord Supabase → **Authentication** → **Users** → **Add user** → **Create new user**.
2. Entrez votre email et un mot de passe. Cliquez **Create user**.
3. Copiez l'**UID** de l'utilisateur créé (visible dans la liste).
4. Retournez dans **SQL Editor** et lancez (en remplaçant les valeurs) :
   ```sql
   insert into profiles (id, full_name, role)
   values ('COLLEZ_LUID_ICI', 'Votre nom', 'admin');
   ```
5. Vous pouvez maintenant vous connecter sur le site avec cet email/mot de passe → vous arrivez sur l'espace admin.

### Ajouter un propriétaire

Même procédure : créez l'utilisateur dans **Authentication → Users**, puis :
```sql
insert into profiles (id, full_name, role)
values ('UID_DU_PROPRIETAIRE', 'Nom du propriétaire', 'proprietaire');
```
Ensuite, en tant qu'admin sur le site, vous pourrez l'assigner à un logement lors de sa création (ou modifier `owner_id` dans la table `logements` depuis Supabase).

---

## Étape 4 — Déployer sur Netlify

1. Mettez ce projet sur GitHub (créez un repo, poussez le code).
2. Sur [netlify.com](https://netlify.com) → **Add new site** → **Import an existing project** → choisissez votre repo GitHub.
3. Netlify détecte automatiquement la configuration (`netlify.toml`).
4. Avant de déployer, allez dans **Site settings → Environment variables** et ajoutez :
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   (les mêmes valeurs que dans votre `.env` local)
5. Cliquez **Deploy**.

Votre site est en ligne. Chaque fois que vous modifiez le code et le poussez sur GitHub, Netlify redéploie automatiquement.

---

## Utilisation au quotidien

- **Créer un logement** : connectez-vous en admin → "+ Ajouter un logement".
- **Générer un code ménage** : ouvrez le logement → "Créer un code" → donnez ce code (4 chiffres) à la femme de ménage.
- **Définir la checklist** : sur la page du logement, ajoutez les tâches (ex. "Changer les draps", "Passer l'aspirateur"...).
- **La femme de ménage** : sur la page d'accueil du site, elle tape le code → coche les tâches → ajoute des photos.
- **Suivi** : vous et le propriétaire voyez en temps réel l'avancement et les photos (pendant 24h).

## Structure du projet

```
src/
  pages/         → les écrans (accueil, connexion, espace ménage, tableau de bord...)
  components/    → éléments réutilisables (boutons, cartes...)
  context/       → gestion de la connexion utilisateur
  lib/           → connexion à Supabase
supabase/
  schema.sql     → tout le schéma de base de données à exécuter une fois
```
