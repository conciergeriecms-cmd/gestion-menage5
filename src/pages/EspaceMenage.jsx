import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { Bouton, Carte, TamponValide, Chargement } from "../components/UI";
import { TACHES_MENAGE, TACHES_LITERIE, TACHES_LINGE_SUR_PLACE, TACHES_LINGE_PRESTATAIRE } from "./NouveauLogement";

// Range une tâche dans une catégorie d'affichage, selon son libellé.
// Permet de regrouper visuellement une longue checklist (ménage / literie / linge)
// sans avoir besoin de stocker la catégorie en base.
function categoriser(libelle) {
  if (TACHES_LITERIE.includes(libelle)) return "Literie";
  if (TACHES_LINGE_SUR_PLACE.includes(libelle) || TACHES_LINGE_PRESTATAIRE.includes(libelle)) return "Linge";
  if (TACHES_MENAGE.includes(libelle)) return "Ménage";
  return "Autres tâches";
}

const ORDRE_CATEGORIES = ["Ménage", "Literie", "Linge", "Autres tâches"];

export default function EspaceMenage() {
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [taches, setTaches] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [envoiPhoto, setEnvoiPhoto] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const raw = sessionStorage.getItem("menage_session");
    if (!raw) {
      navigate("/");
      return;
    }
    const data = JSON.parse(raw);
    setSession(data);
    setTaches(data.taches || []);
  }, [navigate]);

  async function basculerTache(tacheId, faiteActuelle) {
    setTaches((prev) =>
      prev.map((t) => (t.id === tacheId ? { ...t, faite: !faiteActuelle } : t))
    );
    const { error } = await supabase.rpc("basculer_tache", {
      p_tache_id: tacheId,
      p_faite: !faiteActuelle,
    });
    if (error) {
      setTaches((prev) =>
        prev.map((t) => (t.id === tacheId ? { ...t, faite: faiteActuelle } : t))
      );
    }
  }

  async function envoyerPhoto(e) {
    const fichier = e.target.files?.[0];
    if (!fichier || !session) return;

    setEnvoiPhoto(true);
    const cheminFichier = `${session.logement_id}/${session.passage_id}/${Date.now()}-${fichier.name}`;

    const { error: erreurUpload } = await supabase.storage
      .from("photos-menage")
      .upload(cheminFichier, fichier);

    if (erreurUpload) {
      alert("Échec de l'envoi de la photo. Réessayez.");
      setEnvoiPhoto(false);
      return;
    }

    await supabase.rpc("ajouter_photo", {
      p_passage_id: session.passage_id,
      p_logement_id: session.logement_id,
      p_storage_path: cheminFichier,
    });

    const { data: urlData } = supabase.storage.from("photos-menage").getPublicUrl(cheminFichier);
    setPhotos((prev) => [...prev, urlData.publicUrl]);
    setEnvoiPhoto(false);
  }

  function quitter() {
    sessionStorage.removeItem("menage_session");
    navigate("/");
  }

  if (!session) return <Chargement texte="Ouverture du logement..." />;

  const nbFaites = taches.filter((t) => t.faite).length;
  const toutEstFait = taches.length > 0 && nbFaites === taches.length;

  // Regroupe les tâches par catégorie, dans un ordre fixe et lisible
  const groupes = ORDRE_CATEGORIES.map((cat) => ({
    nom: cat,
    taches: taches.filter((t) => categoriser(t.libelle) === cat),
  })).filter((g) => g.taches.length > 0);

  return (
    <div className="min-h-screen bg-cream">
      <header className="bg-sage text-cream px-6 py-5 flex items-center justify-between sticky top-0 z-10 shadow-soft">
        <div>
          <p className="text-cream/70 text-xs uppercase tracking-wide font-semibold">Logement</p>
          <h1 className="font-display text-xl font-semibold">{session.logement_nom}</h1>
        </div>
        <button onClick={quitter} className="text-cream/80 text-sm underline underline-offset-2">
          Quitter
        </button>
      </header>

      <main className="px-5 py-6 max-w-md mx-auto flex flex-col gap-6 pb-28">
        {/* Progression globale */}
        <div>
          <div className="flex justify-between items-baseline mb-2">
            <span className="font-body text-sm font-medium text-ink/60">
              {nbFaites} / {taches.length} tâches faites
            </span>
            {toutEstFait && (
              <span className="text-sage font-semibold text-sm">Tout est prêt ✓</span>
            )}
          </div>
          <div className="h-2 bg-line rounded-full overflow-hidden">
            <div
              className="h-full bg-sage transition-all duration-300"
              style={{ width: `${taches.length ? (nbFaites / taches.length) * 100 : 0}%` }}
            />
          </div>
        </div>

        {/* Checklist groupée par catégorie */}
        {taches.length === 0 ? (
          <Carte>
            <p className="text-ink/50 text-sm text-center py-6">
              Aucune tâche définie pour ce logement.
            </p>
          </Carte>
        ) : (
          groupes.map((groupe) => {
            const nbFaitesGroupe = groupe.taches.filter((t) => t.faite).length;
            return (
              <div key={groupe.nom}>
                <div className="flex items-baseline justify-between mb-2 px-1">
                  <h2 className="font-display text-base font-semibold text-ink">{groupe.nom}</h2>
                  <span className="text-xs text-ink/40 font-medium">
                    {nbFaitesGroupe}/{groupe.taches.length}
                  </span>
                </div>
                <Carte className="p-2">
                  <ul className="divide-y divide-line">
                    {groupe.taches.map((tache) => (
                      <li key={tache.id}>
                        <button
                          onClick={() => basculerTache(tache.id, tache.faite)}
                          className="w-full flex items-center gap-3 px-3 py-3.5 text-left active:bg-sand transition-colors"
                        >
                          <span
                            className={`shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                              tache.faite ? "border-sage bg-sage" : "border-line"
                            }`}
                          >
                            {tache.faite && (
                              <svg viewBox="0 0 12 12" className="w-3 h-3" fill="none">
                                <path d="M2 6L4.5 8.5L10 3" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            )}
                          </span>
                          <span className={`flex-1 font-body text-[15px] ${tache.faite ? "text-ink/40 line-through" : "text-ink"}`}>
                            {tache.libelle}
                          </span>
                          <TamponValide visible={tache.faite} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </Carte>
              </div>
            );
          })
        )}

        {/* Photos */}
        <Carte>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-lg font-semibold text-ink">Photos</h2>
            <span className="text-xs text-ink/40 font-medium">conservées 24 h</span>
          </div>

          {photos.length > 0 && (
            <div className="grid grid-cols-3 gap-2 mb-4">
              {photos.map((url, i) => (
                <img key={i} src={url} alt="" className="w-full h-24 object-cover rounded-md border border-line" />
              ))}
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={envoyerPhoto}
            className="hidden"
          />
          <Bouton
            variant="secondaire"
            className="w-full"
            disabled={envoiPhoto}
            onClick={() => fileInputRef.current?.click()}
          >
            {envoiPhoto ? "Envoi en cours..." : "Prendre / ajouter une photo"}
          </Bouton>
        </Carte>
      </main>
    </div>
  );
}
