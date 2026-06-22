import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { Bouton, Carte } from "../components/UI";

// Checklists par défaut proposées à la création d'un logement.
// L'admin peut ensuite ajouter/retirer des tâches une par une sur la page du logement.
export const TACHES_MENAGE = [
  "Aérer les pièces",
  "Dépoussiérer les surfaces et meubles",
  "Passer l'aspirateur partout",
  "Laver les sols",
  "Nettoyer les vitres et miroirs",
  "Nettoyer la cuisine (plan de travail, évier, plaques)",
  "Nettoyer l'intérieur du four et du micro-ondes",
  "Nettoyer le réfrigérateur",
  "Vider et nettoyer les poubelles, mettre de nouveaux sacs",
  "Nettoyer la salle de bain (douche/baignoire, lavabo)",
  "Détartrer et désinfecter les WC",
  "Vérifier et recharger papier toilette, savon, essuie-mains",
  "Vérifier qu'aucun objet personnel du client précédent ne reste",
  "Vérifier le bon fonctionnement des équipements (TV, wifi, volets)",
];

export const TACHES_LITERIE = [
  "Retirer les draps et housses sales",
  "Vérifier l'état des matelas et oreillers (taches, usure)",
  "Refaire le lit avec des draps propres",
  "Installer les housses de couette propres",
  "Installer les taies d'oreiller propres",
  "Plier et ranger les couvertures/plaids supplémentaires",
  "Préparer le canapé-lit si présent (draps + couverture à disposition)",
];

export const TACHES_LINGE_SUR_PLACE = [
  "Trier le linge sale (couleurs / blancs / délicats)",
  "Lancer la machine à laver (programme adapté)",
  "Étendre ou lancer le sèche-linge",
  "Plier le linge propre",
  "Repasser si nécessaire (draps, taies)",
  "Disposer les draps et serviettes propres sur les lits / dans la salle de bain",
  "Ranger le linge de rechange restant dans le placard prévu",
];

export const TACHES_LINGE_PRESTATAIRE = [
  "Compter et noter la quantité de linge sale à remettre",
  "Préparer le sac/bac de linge sale pour le prestataire",
  "Réceptionner le linge propre livré par le prestataire",
  "Vérifier la quantité et l'état du linge livré",
  "Disposer les draps et serviettes propres sur les lits / dans la salle de bain",
  "Signaler au prestataire tout linge taché ou abîmé",
];

function listeChecklist(modeLinge) {
  const taches = [...TACHES_MENAGE, ...TACHES_LITERIE];
  if (modeLinge === "sur_place") taches.push(...TACHES_LINGE_SUR_PLACE);
  if (modeLinge === "prestataire") taches.push(...TACHES_LINGE_PRESTATAIRE);
  return taches;
}

export default function NouveauLogement() {
  const navigate = useNavigate();
  const [nom, setNom] = useState("");
  const [adresse, setAdresse] = useState("");
  const [ownerId, setOwnerId] = useState("");
  const [proprietaires, setProprietaires] = useState([]);
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [modeLinge, setModeLinge] = useState("sur_place");

  useEffect(() => {
    supabase
      .from("profiles")
      .select("id, full_name")
      .eq("role", "proprietaire")
      .then(({ data }) => setProprietaires(data || []));
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    if (!nom.trim()) {
      setErreur("Le nom du logement est requis.");
      return;
    }
    setEnvoi(true);

    const { data: logement, error } = await supabase
      .from("logements")
      .insert({
        nom: nom.trim(),
        adresse: adresse.trim() || null,
        owner_id: ownerId || null,
      })
      .select()
      .single();

    if (error) {
      setErreur("Erreur lors de la création. Réessayez.");
      setEnvoi(false);
      return;
    }

    // Crée automatiquement la checklist (ménage + literie + linge selon le mode choisi)
    const taches = listeChecklist(modeLinge).map((libelle, i) => ({
      logement_id: logement.id,
      libelle,
      ordre: i,
    }));
    const { error: erreurTaches } = await supabase.from("taches_modeles").insert(taches);

    setEnvoi(false);
    if (erreurTaches) {
      // Le logement est créé même si la checklist a échoué ; l'admin pourra l'ajouter à la main.
      console.error("Erreur création checklist :", erreurTaches);
    }
    navigate(`/logements/${logement.id}`);
  }

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center px-6 py-10">
      <div className="w-full max-w-md">
        <Link to="/tableau-de-bord" className="text-ink/50 text-sm mb-6 inline-block hover:text-ink">
          ← Retour
        </Link>
        <Carte>
          <h1 className="font-display text-2xl font-semibold text-ink mb-6">Nouveau logement</h1>
          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <div>
              <label className="block text-sm font-medium text-ink/70 mb-1.5">Nom du logement</label>
              <input
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                placeholder="Ex. Appartement Vieux-Port"
                className="w-full px-4 py-2.5 rounded-md border border-line bg-cream focus:outline-none focus:ring-2 focus:ring-sage"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink/70 mb-1.5">Adresse (facultatif)</label>
              <input
                value={adresse}
                onChange={(e) => setAdresse(e.target.value)}
                placeholder="Ex. 12 rue de la République, Marseille"
                className="w-full px-4 py-2.5 rounded-md border border-line bg-cream focus:outline-none focus:ring-2 focus:ring-sage"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink/70 mb-1.5">Propriétaire</label>
              <select
                value={ownerId}
                onChange={(e) => setOwnerId(e.target.value)}
                className="w-full px-4 py-2.5 rounded-md border border-line bg-cream focus:outline-none focus:ring-2 focus:ring-sage"
              >
                <option value="">Aucun pour le moment</option>
                {proprietaires.map((p) => (
                  <option key={p.id} value={p.id}>{p.full_name}</option>
                ))}
              </select>
              <p className="text-xs text-ink/40 mt-1.5">
                Pour ajouter un propriétaire, créez d'abord son compte (voir README).
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-ink/70 mb-1.5">Gestion du linge</label>
              <div className="flex flex-col gap-2">
                {[
                  { val: "sur_place", label: "Lavage sur place", desc: "Lave-linge / sèche-linge dans le logement" },
                  { val: "prestataire", label: "Prestataire externe", desc: "Le linge est récupéré et livré propre" },
                  { val: "aucun", label: "Aucune gestion de linge", desc: "Ce logement n'a pas de linge à gérer" },
                ].map((opt) => (
                  <label
                    key={opt.val}
                    className={`flex items-start gap-3 px-3 py-2.5 rounded-md border cursor-pointer transition-colors ${
                      modeLinge === opt.val ? "border-sage bg-sage-light" : "border-line"
                    }`}
                  >
                    <input
                      type="radio"
                      name="modeLinge"
                      value={opt.val}
                      checked={modeLinge === opt.val}
                      onChange={() => setModeLinge(opt.val)}
                      className="mt-1 accent-sage"
                    />
                    <span>
                      <span className="block text-sm font-medium text-ink">{opt.label}</span>
                      <span className="block text-xs text-ink/50">{opt.desc}</span>
                    </span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-ink/40 mt-2">
                La checklist de ménage, literie{modeLinge !== "aucun" ? " et linge" : ""} sera créée automatiquement — modifiable ensuite.
              </p>
            </div>

            {erreur && <p className="text-terracotta text-sm font-medium">{erreur}</p>}
            <Bouton type="submit" disabled={envoi} className="w-full mt-2">
              {envoi ? "Création..." : "Créer le logement"}
            </Bouton>
          </form>
        </Carte>
      </div>
    </div>
  );
}
