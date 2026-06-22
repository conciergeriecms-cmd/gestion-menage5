import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { Bouton, Carte, Badge, Chargement } from "../components/UI";

export default function TableauDeBord() {
  const { profile, seDeconnecter } = useAuth();
  const [logements, setLogements] = useState(null);

  useEffect(() => {
    if (!profile) return;
    chargerLogements();
  }, [profile]);

  async function chargerLogements() {
    const { data: logs, error } = await supabase
      .from("logements")
      .select("*, passages(id, date_passage, termine)")
      .order("nom");

    if (error) {
      console.error(error);
      setLogements([]);
      return;
    }

    setLogements(logs);
  }

  if (!logements) return <Chargement texte="Chargement des logements..." />;

  const estAdmin = profile?.role === "admin";

  return (
    <div className="min-h-screen bg-cream">
      <header className="bg-white border-b border-line px-6 py-5 flex items-center justify-between">
        <div>
          <p className="text-ink/40 text-xs uppercase tracking-wide font-semibold">
            {estAdmin ? "Administrateur" : "Propriétaire"}
          </p>
          <h1 className="font-display text-xl font-semibold text-ink">{profile?.full_name}</h1>
        </div>
        <button onClick={seDeconnecter} className="text-ink/50 text-sm underline underline-offset-2">
          Se déconnecter
        </button>
      </header>

      <main className="px-6 py-8 max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-2xl font-semibold text-ink">
            {estAdmin ? "Tous les logements" : "Vos logements"}
          </h2>
          {estAdmin && (
            <Bouton as={Link} to="/logements/nouveau" variant="secondaire">
              + Ajouter un logement
            </Bouton>
          )}
        </div>

        {logements.length === 0 ? (
          <Carte className="text-center py-12">
            <p className="text-ink/50">
              {estAdmin
                ? "Aucun logement enregistré pour le moment."
                : "Aucun logement ne vous est encore rattaché."}
            </p>
          </Carte>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {logements.map((logement) => {
              const dernierPassage = [...(logement.passages || [])].sort(
                (a, b) => new Date(b.date_passage) - new Date(a.date_passage)
              )[0];

              return (
                <Link key={logement.id} to={`/logements/${logement.id}`}>
                  <Carte className="hover:shadow-card hover:-translate-y-0.5 transition-all duration-150 cursor-pointer h-full">
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="font-display text-lg font-semibold text-ink">{logement.nom}</h3>
                      {dernierPassage ? (
                        <Badge ton={dernierPassage.termine ? "succes" : "alerte"}>
                          {dernierPassage.termine ? "Fait" : "En cours"}
                        </Badge>
                      ) : (
                        <Badge>Pas encore visité</Badge>
                      )}
                    </div>
                    {logement.adresse && <p className="text-ink/50 text-sm">{logement.adresse}</p>}
                    {dernierPassage && (
                      <p className="text-ink/40 text-xs mt-3">
                        Dernier passage :{" "}
                        {new Date(dernierPassage.date_passage).toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    )}
                  </Carte>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
