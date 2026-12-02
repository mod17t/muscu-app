import { lazy, Suspense } from 'react'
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
import NouveauMotDePasse from './pages/NouveauMotDePasse'
import { ROUTE_RECUPERATION } from './lib/auth'

// Nutrition (catalogue d'aliments et recettes) chargée à part : l'appli démarre plus vite.
// Le fichier est quand même mis en cache par le service worker, donc dispo hors ligne.
const Nutrition = lazy(() => import('./pages/Nutrition'))
const Calisthenics = lazy(() => import('./pages/Calisthenics'))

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
        <Route path="/nutrition" element={<Suspense fallback={<div className="min-h-dvh" />}><Nutrition /></Suspense>} />
        <Route path="/calisthenics" element={<Suspense fallback={<div className="min-h-dvh" />}><Calisthenics /></Suspense>} />
        <Route path={ROUTE_RECUPERATION} element={<NouveauMotDePasse />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </MinuteurProvider>
  )
}
