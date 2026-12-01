import { Routes, Route, Navigate } from 'react-router-dom'
import { MinuteurProvider } from './lib/minuteur'
import Accueil from './pages/Accueil'
import Seance from './pages/Seance'
import Calendrier from './pages/Calendrier'
import Progres from './pages/Progres'
import Programmes from './pages/Programmes'
import ProgrammeEdition from './pages/ProgrammeEdition'
import Historique from './pages/Historique'
import SeanceDetail from './pages/SeanceDetail'
import Reglages from './pages/Reglages'
import Nutrition from './pages/Nutrition'
import NouveauMotDePasse from './pages/NouveauMotDePasse'
import { ROUTE_RECUPERATION } from './lib/auth'

export default function App() {
  return (
    <MinuteurProvider>
      <Routes>
        <Route path="/" element={<Accueil />} />
        <Route path="/seance" element={<Seance />} />
        <Route path="/calendrier" element={<Calendrier />} />
        <Route path="/progres" element={<Progres />} />
        <Route path="/programmes" element={<Programmes />} />
        <Route path="/programmes/:id" element={<ProgrammeEdition />} />
        <Route path="/historique" element={<Historique />} />
        <Route path="/historique/:id" element={<SeanceDetail />} />
        <Route path="/reglages" element={<Reglages />} />
        <Route path="/nutrition" element={<Nutrition />} />
        <Route path={ROUTE_RECUPERATION} element={<NouveauMotDePasse />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </MinuteurProvider>
  )
}
