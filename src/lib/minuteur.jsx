import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { programmerNotifRepos, decalerNotifRepos, annulerNotifRepos } from './push'

// Minuteur de repos basé sur l'heure de fin (pas sur un compteur) :
// il reste juste même si iOS met l'appli en pause.

const Ctx = createContext(null)
const CLE = 'minuteurRepos'

let audio = null
// iOS : le son doit être "débloqué" pendant un appui de l'utilisateur.
export function debloquerSon() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)()
    if (audio.state === 'suspended') audio.resume()
  } catch { /* pas de son, tant pis */ }
}

function bip() {
  try {
    if (!audio) return
    const t0 = audio.currentTime
    for (let i = 0; i < 3; i++) {
      const o = audio.createOscillator()
      const g = audio.createGain()
      o.frequency.value = 880
      g.gain.setValueAtTime(0.0001, t0 + i * 0.35)
      g.gain.exponentialRampToValueAtTime(0.4, t0 + i * 0.35 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.35 + 0.25)
      o.connect(g).connect(audio.destination)
      o.start(t0 + i * 0.35)
      o.stop(t0 + i * 0.35 + 0.3)
    }
    navigator.vibrate?.([200, 100, 200])
  } catch { /* ignore */ }
}

function lire() {
  try { return JSON.parse(localStorage.getItem(CLE)) } catch { return null }
}

export function MinuteurProvider({ children }) {
  const [etat, setEtat] = useState(lire) // { fin, total, prochaine }
  const [maintenant, setMaintenant] = useState(Date.now())
  const sonne = useRef(false)

  useEffect(() => {
    if (etat) localStorage.setItem(CLE, JSON.stringify(etat))
    else localStorage.removeItem(CLE)
  }, [etat])

  useEffect(() => {
    if (!etat) return
    const id = setInterval(() => setMaintenant(Date.now()), 250)
    return () => clearInterval(id)
  }, [etat])

  const restantMs = etat ? Math.max(0, etat.fin - maintenant) : 0

  useEffect(() => {
    if (!etat) { sonne.current = false; return }
    if (restantMs === 0 && !sonne.current) {
      sonne.current = true
      if (document.visibilityState === 'visible') bip()
    }
    if (restantMs > 0) sonne.current = false
  }, [etat, restantMs])

  const demarrer = useCallback((secondes, prochaine) => {
    const fin = Date.now() + secondes * 1000
    setEtat({ fin, total: secondes, prochaine })
    setMaintenant(Date.now())
    programmerNotifRepos(fin, prochaine ? `À toi : ${prochaine}` : 'Prochaine série !').catch(() => {})
  }, [])

  const ajuster = useCallback((deltaS) => {
    setEtat((e) => {
      if (!e) return e
      const fin = Math.max(Date.now(), e.fin + deltaS * 1000)
      decalerNotifRepos(fin).catch(() => {})
      return { ...e, fin, total: Math.max(1, e.total + deltaS) }
    })
  }, [])

  const arreter = useCallback(() => {
    setEtat(null)
    annulerNotifRepos().catch(() => {})
  }, [])

  return (
    <Ctx.Provider value={{ actif: Boolean(etat), restantMs, total: etat?.total ?? 0, prochaine: etat?.prochaine, demarrer, ajuster, arreter }}>
      {children}
    </Ctx.Provider>
  )
}

export const useMinuteur = () => useContext(Ctx)

export const formatDuree = (s) => {
  s = Math.max(0, Math.round(s))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
