import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Bouton, Carte } from "../components/UI";

export default function Connexion() {
  const { seConnecter } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setErreur("");
    setChargement(true);
    const { error } = await seConnecter(email, password);
    setChargement(false);
    if (error) {
      setErreur("Email ou mot de passe incorrect.");
      return;
    }
    navigate("/tableau-de-bord");
  }

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center px-6">
      <Link to="/" className="text-ink/50 text-sm mb-8 hover:text-ink">
        ← Retour à l'accueil
      </Link>
      <Carte className="w-full max-w-sm">
        <h1 className="font-display text-2xl font-semibold text-ink mb-1">Connexion</h1>
        <p className="text-ink/50 text-sm mb-6">Espace administrateur et propriétaires</p>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-medium text-ink/70 mb-1.5">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-md border border-line bg-cream focus:outline-none focus:ring-2 focus:ring-sage"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink/70 mb-1.5">Mot de passe</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-md border border-line bg-cream focus:outline-none focus:ring-2 focus:ring-sage"
            />
          </div>
          {erreur && <p className="text-terracotta text-sm font-medium">{erreur}</p>}
          <Bouton type="submit" disabled={chargement} className="w-full mt-2">
            {chargement ? "Connexion..." : "Se connecter"}
          </Bouton>
        </form>
      </Carte>
    </div>
  );
}
