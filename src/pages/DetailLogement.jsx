import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { Bouton, Carte, Badge, Chargement } from "../components/UI";
import {
  TACHES_MENAGE,
  TACHES_LITERIE,
  TACHES_LINGE_SUR_PLACE,
  TACHES_LINGE_PRESTATAIRE,
} from "./NouveauLogement";

const BLOCS_RAPIDES = [
  { nom: "Ménage", taches: TACHES_MENAGE },
  { nom: "Literie", taches: TACHES_LITERIE },
  { nom: "Linge sur place", taches: TACHES_LINGE_SUR_PLACE },
  { nom: "Linge prestataire", taches: TACHES_LINGE_PRESTATAIRE },
];

export default function DetailLogement() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [logement, setLogement] = useState(null);
  const [passages, setPassages] = useState([]);
  const [codeActif, setCodeActif] = useState(null);
  const [photosParPassage, setPhotosParPassage] = useState({});
  const [chargement, setChargement] = useState(true);
  const [nouvelleTache, setNouvelleTache] = useState("");
  const [tachesModeles, setTachesModeles] = useState([]);

  const estAdmin = profile?.role === "admin";

  useEffect(() => {
    chargerTout();
  }, [id]);

  async function chargerTout() {
    setChargement(true);

    const { data: log } = await supabase.from("logements").select("*").eq("id", id).single();
    setLogement(log);

    const { data: pass } = await supabase
      .from("passages")
      .select("*, taches_passage(*)")
      .eq("logement_id", id)
      .order("date_passage", { ascending: false })
      .limit(10);
    setPassages(pass || []);

    if (pass && pass.length > 0) {
      const { data: photos } = await supabase
        .from("photos")
        .select("*")
        .in("passage_id", pass.map((p) => p.id));

      const groupes = {};
      for (const photo of photos || []) {
        const { data: urlData } = supabase.storage
          .from("photos-menage")
          .getPublicUrl(photo.storage_path);
        groupes[photo.passage_id] = groupes[photo.passage_id] || [];
        groupes[photo.passage_id].push(urlData.publicUrl);
      }
      setPhotosParPassage(groupes);
    }

    if (estAdmin) {
      const { data: code } = await supabase
        .from("codes_acces")
        .select("*")
        .eq("logement_id", id)
        .eq("actif", true)
        .maybeSingle();
      setCodeActif(code);

      const { data: modeles } = await supabase
        .from("taches_modeles")
        .select("*")
        .eq("logement_id", id)
        .order("ordre");
      setTachesModeles(modeles || []);
    }

    setChargement(false);
  }

  async function genererCode() {
    const nouveauCode = Math.floor(1000 + Math.random() * 9000).toString();
    if (codeActif) {
      await supabase.from("codes_acces").update({ actif: false }).eq("id", codeActif.id);
    }
    const { data } = await supabase
      .from("codes_acces")
      .insert({ logement_id: id, code: nouveauCode })
      .select()
      .single();
    setCodeActif(data);
  }

  async function ajouterTache(e) {
    e.preventDefault();
    if (!nouvelleTache.trim()) return;
    const { data } = await supabase
      .from("taches_modeles")
      .insert({ logement_id: id, libelle: nouvelleTache.trim(), ordre: tachesModeles.length })
      .select()
      .single();
    setTachesModeles((prev) => [...prev, data]);
    setNouvelleTache("");
  }

  async function ajouterBloc(taches) {
    const libellesExistants = new Set(tachesModeles.map((t) => t.libelle));
    const aAjouter = taches.filter((libelle) => !libellesExistants.has(libelle));
    if (aAjouter.length === 0) return;

    const lignes = aAjouter.map((libelle, i) => ({
      logement_id: id,
      libelle,
      ordre: tachesModeles.length + i,
    }));
    const { data } = await supabase.from("taches_modeles").insert(lignes).select();
    setTachesModeles((prev) => [...prev, ...(data || [])]);
  }

  async function supprimerTache(tacheId) {
    await supabase.from("taches_modeles").delete().eq("id", tacheId);
    setTachesModeles((prev) => prev.filter((t) => t.id !== tacheId));
  }

  if (chargement) return <Chargement texte="Chargement du logement..." />;
  if (!logement) return <Chargement texte="Logement introuvable." />;

  return (
    <div className="min-h-screen bg-cream">
      <header className="bg-white border-b border-line px-6 py-5">
        <button onClick={() => navigate("/tableau-de-bord")} className="text-ink/50 text-sm mb-2 hover:text-ink">
          ← Tous les logements
        </button>
        <h1 className="font-display text-2xl font-semibold text-ink">{logement.nom}</h1>
        {logement.adresse && <p className="text-ink/50 text-sm mt-1">{logement.adresse}</p>}
      </header>

      <main className="px-6 py-8 max-w-3xl mx-auto flex flex-col gap-6">
        {/* Code d'accès — admin uniquement */}
        {estAdmin && (
          <Carte>
            <h2 className="font-display text-lg font-semibold text-ink mb-3">Code d'accès ménage</h2>
            {codeActif ? (
              <div className="flex items-center justify-between bg-sage-light rounded-md px-4 py-3 mb-3">
                <span className="font-display text-2xl tracking-[0.3em] text-sage-dark font-semibold">
                  {codeActif.code}
                </span>
                <span className="text-sage-dark text-xs font-semibold uppercase">Actif</span>
              </div>
            ) : (
              <p className="text-ink/50 text-sm mb-3">Aucun code actif pour ce logement.</p>
            )}
            <Bouton variant="secondaire" onClick={genererCode} className="w-full sm:w-auto">
              {codeActif ? "Générer un nouveau code" : "Créer un code"}
            </Bouton>
          </Carte>
        )}

        {/* Checklist type — admin uniquement */}
        {estAdmin && (
          <Carte>
            <h2 className="font-display text-lg font-semibold text-ink mb-3">Checklist de ménage</h2>
            <ul className="flex flex-col gap-2 mb-4">
              {tachesModeles.map((tache) => (
                <li key={tache.id} className="flex items-center justify-between bg-sand rounded-md px-3 py-2">
                  <span className="text-sm text-ink">{tache.libelle}</span>
                  <button
                    onClick={() => supprimerTache(tache.id)}
                    className="text-terracotta text-xs font-semibold hover:underline"
                  >
                    Retirer
                  </button>
                </li>
              ))}
              {tachesModeles.length === 0 && (
                <p className="text-ink/40 text-sm">Aucune tâche définie encore.</p>
              )}
            </ul>
            <form onSubmit={ajouterTache} className="flex gap-2 mb-4">
              <input
                value={nouvelleTache}
                onChange={(e) => setNouvelleTache(e.target.value)}
                placeholder="Ex. Changer les draps"
                className="flex-1 px-3 py-2 rounded-md border border-line bg-cream text-sm focus:outline-none focus:ring-2 focus:ring-sage"
              />
              <Bouton type="submit" variant="secondaire">Ajouter</Bouton>
            </form>

            <p className="text-xs text-ink/40 mb-2">Ajouter un bloc de tâches prédéfinies :</p>
            <div className="flex flex-wrap gap-2">
              {BLOCS_RAPIDES.map((bloc) => (
                <button
                  key={bloc.nom}
                  onClick={() => ajouterBloc(bloc.taches)}
                  className="text-xs font-medium px-3 py-1.5 rounded-sm bg-sage-light text-sage-dark hover:bg-sage hover:text-cream transition-colors"
                >
                  + {bloc.nom}
                </button>
              ))}
            </div>
          </Carte>
        )}

        {/* Historique des passages */}
        <div>
          <h2 className="font-display text-lg font-semibold text-ink mb-3">Historique des passages</h2>
          {passages.length === 0 ? (
            <Carte className="text-center py-10">
              <p className="text-ink/50 text-sm">Aucun passage de ménage enregistré.</p>
            </Carte>
          ) : (
            <div className="flex flex-col gap-4">
              {passages.map((passage) => {
                const taches = passage.taches_passage || [];
                const nbFaites = taches.filter((t) => t.faite).length;
                const photos = photosParPassage[passage.id] || [];

                return (
                  <Carte key={passage.id}>
                    <div className="flex justify-between items-center mb-3">
                      <span className="font-body font-semibold text-ink text-sm">
                        {new Date(passage.date_passage).toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "long",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      <Badge ton={nbFaites === taches.length && taches.length > 0 ? "succes" : "neutre"}>
                        {nbFaites} / {taches.length} tâches
                      </Badge>
                    </div>

                    {taches.length > 0 && (
                      <ul className="flex flex-wrap gap-2 mb-3">
                        {taches.map((t) => (
                          <li
                            key={t.id}
                            className={`text-xs px-2.5 py-1 rounded-sm ${
                              t.faite ? "bg-sage-light text-sage-dark" : "bg-sand text-ink/50"
                            }`}
                          >
                            {t.faite ? "✓ " : ""}
                            {t.libelle}
                          </li>
                        ))}
                      </ul>
                    )}

                    {photos.length > 0 ? (
                      <div className="grid grid-cols-4 gap-2">
                        {photos.map((url, i) => (
                          <img key={i} src={url} alt="" className="w-full h-20 object-cover rounded-sm border border-line" />
                        ))}
                      </div>
                    ) : (
                      <p className="text-ink/30 text-xs italic">Pas de photo (ou expirée après 24 h)</p>
                    )}
                  </Carte>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
