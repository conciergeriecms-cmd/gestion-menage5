import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { Bouton, Carte } from "../components/UI";

export default function Accueil() {
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [erreur, setErreur] = useState("");
  const [verification, setVerification] = useState(false);

  async function validerCode(e) {
    e.preventDefault();
    setErreur("");
    if (code.trim().length < 4) {
      setErreur("Entrez le code complet.");
      return;
    }
    setVerification(true);
    const { data, error } = await supabase.rpc("verifier_code_acces", { p_code: code.trim() });
    setVerification(false);

    if (error || !data?.succes) {
      setErreur("Code invalide. Vérifiez auprès de l'administrateur.");
      return;
    }

    sessionStorage.setItem("menage_session", JSON.stringify(data));
    navigate("/menage");
  }

  return (
    <div className="min-h-screen bg-cream flex flex-col">
      <header className="px-6 pt-10 pb-6 text-center">
        <div className="inline-flex items-center gap-2 mb-2">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path
              d="M14 3C9 8 6 12 6 16.5C6 21.2 9.6 25 14 25C18.4 25 22 21.2 22 16.5C22 12 19 8 14 3Z"
              fill="#5B7B6E"
            />
          </svg>
          <span className="font-display text-lg text-ink/60 tracking-wide">Maison Claire</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl text-ink font-semibold leading-tight">
          Ménage & linge,<br />sous contrôle.
        </h1>
      </header>

      <main className="flex-1 px-6 pb-10 flex flex-col gap-5 max-w-md mx-auto w-full">
        {/* Bloc code ménage — mis en avant car usage le plus fréquent sur le terrain */}
        <Carte className="bg-sage text-cream border-none">
          <p className="font-body text-sm text-cream/80 mb-1">Femme de ménage</p>
          <h2 className="font-display text-xl font-semibold mb-4">Entrer le code du logement</h2>
          <form onSubmit={validerCode} className="flex flex-col gap-3">
            <input
              type="text"
              inputMode="numeric"
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Ex. 4821"
              className="w-full text-center text-2xl font-display tracking-[0.3em] py-3 rounded-md text-ink bg-cream placeholder:text-ink/30 placeholder:tracking-normal placeholder:text-base focus:outline-none focus:ring-2 focus:ring-cream/60"
            />
            {erreur && <p className="text-terracotta-light text-sm font-medium -mt-1">{erreur}</p>}
            <Bouton type="submit" disabled={verification} className="bg-cream text-sage-dark hover:bg-white w-full">
              {verification ? "Vérification..." : "Accéder au logement"}
            </Bouton>
          </form>
        </Carte>

        {/* Bloc connexion admin / propriétaire */}
        <Carte>
          <p className="font-body text-sm text-ink/50 mb-1">Administrateur ou propriétaire</p>
          <h2 className="font-display text-xl font-semibold text-ink mb-4">Se connecter</h2>
          <Bouton as="a" href="/connexion" variant="secondaire" className="w-full">
            Accéder à mon espace
          </Bouton>
        </Carte>
      </main>
    </div>
  );
}
