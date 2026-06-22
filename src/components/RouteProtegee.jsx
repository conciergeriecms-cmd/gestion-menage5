import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Chargement } from "./UI";

export default function RouteProtegee({ children, roleRequis }) {
  const { estConnecte, chargementInitial, profile, loadingProfile } = useAuth();

  if (chargementInitial || loadingProfile) return <Chargement texte="Vérification..." />;
  if (!estConnecte) return <Navigate to="/connexion" replace />;
  if (roleRequis && profile?.role !== roleRequis && profile?.role !== "admin") {
    return <Navigate to="/tableau-de-bord" replace />;
  }
  return children;
}
