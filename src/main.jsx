import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/space-grotesk/500.css'
import '@fontsource/space-grotesk/700.css'
import './index.css'
import App from './App'
import { installerProgrammeDefaut } from './lib/programmeDefaut'
import { demarrerSynchroAuto } from './lib/sync'
import { db } from './lib/db'
import { nettoyerAdresse } from './lib/auth'

// En premier : retire de l'adresse les jetons d'un lien d'email (#access_token=…),
// au chargement et si l'adresse change sans recharger la page.
nettoyerAdresse()
window.addEventListener('hashchange', () => nettoyerAdresse())

registerSW({ immediate: true })

// Demande au navigateur de ne pas effacer la base locale.
navigator.storage?.persist?.().catch(() => {})

installerProgrammeDefaut()
  .catch((e) => console.error('Programme par défaut', e))
  .finally(() => demarrerSynchroAuto((e) => console.warn('Synchro', e.message)))

// Accès console à la base uniquement en développement.
if (import.meta.env.DEV) window.__db = db

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
