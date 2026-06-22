import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import RouteProtegee from "./components/RouteProtegee";

import Accueil from "./pages/Accueil";
import Connexion from "./pages/Connexion";
import EspaceMenage from "./pages/EspaceMenage";
import TableauDeBord from "./pages/TableauDeBord";
import DetailLogement from "./pages/DetailLogement";
import NouveauLogement from "./pages/NouveauLogement";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Accueil />} />
          <Route path="/connexion" element={<Connexion />} />
          <Route path="/menage" element={<EspaceMenage />} />

          <Route
            path="/tableau-de-bord"
            element={
              <RouteProtegee>
                <TableauDeBord />
              </RouteProtegee>
            }
          />
          <Route
            path="/logements/nouveau"
            element={
              <RouteProtegee roleRequis="admin">
                <NouveauLogement />
              </RouteProtegee>
            }
          />
          <Route
            path="/logements/:id"
            element={
              <RouteProtegee>
                <DetailLogement />
              </RouteProtegee>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
