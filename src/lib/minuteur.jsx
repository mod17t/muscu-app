import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { programmerNotifRepos, decalerNotifRepos, annulerNotifRepos } from './push'
import { debloquerSon, jouer } from './sons'

// Minuteur de repos basé sur l'heure de fin (pas sur un compteur) :
// il reste juste même si iOS met l'appli en pause.

const Ctx = createContext(null)
const CLE = 'minuteurRepos'

// Le son vit dans sons.js ; réexporté ici pour les écrans qui l'importaient déjà.
export { debloquerSon }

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
  const tic = useRef(null)

  useEffect(() => {
    if (!etat) { sonne.current = false; tic.current = null; return }
    const visible = document.visibilityState === 'visible'
    if (restantMs === 0 && !sonne.current) {
      sonne.current = true
      if (visible) jouer('go')
    }
    if (restantMs > 0) sonne.current = false
    // Petit tic pendant les 3 dernières secondes.
    const s = Math.ceil(restantMs / 1000)
    if (s >= 1 && s <= 3 && tic.current !== s) {
      tic.current = s
      if (visible) jouer('compte')
    }
  }, [etat, restantMs])

  const demarrer = useCallback((secondes, prochaine, extra = {}) => {
    const fin = Date.now() + secondes * 1000
    setEtat({ fin, total: secondes, prochaine, record: Boolean(extra.record) })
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
    <Ctx.Provider value={{ actif: Boolean(etat), restantMs, total: etat?.total ?? 0, prochaine: etat?.prochaine, record: Boolean(etat?.record), demarrer, ajuster, arreter }}>
      {children}
    </Ctx.Provider>
  )
}

export const useMinuteur = () => useContext(Ctx)

export const formatDuree = (s) => {
  s = Math.max(0, Math.round(s))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
