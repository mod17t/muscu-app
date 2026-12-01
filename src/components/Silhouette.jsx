import { createElement, useEffect, useRef, useState } from 'react'
import { dessin, poseAuTemps, completer, cadreDe } from '../lib/silhouette'

const mouvementReduit = () => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false }
}

// Dessin d'un mouvement. Animé en boucle (30 images/s suffisent), ou fixe pour les
// vignettes. Avec « Réduire les animations » : la position finale, et la position de
// départ en transparence, pour comprendre le geste sans animation.
export default function Silhouette({ mouvement, anime = true, enPause = false, className = '' }) {
  const [t, setT] = useState(0)
  const temps = useRef(0)
  const reduit = anime && mouvementReduit()
  const animer = anime && !reduit

  useEffect(() => { temps.current = 0; setT(0) }, [mouvement])

  useEffect(() => {
    if (!animer || enPause) return undefined
    let id
    let precedent = null
    let image = -1
    const boucle = (maintenant) => {
      // Écart plafonné : au retour sur l'appli, le geste reprend où il était.
      if (precedent != null) temps.current += Math.min(0.1, (maintenant - precedent) / 1000)
      precedent = maintenant
      const n = Math.floor(temps.current * 30)
      if (n !== image) { image = n; setT(temps.current) }
      id = requestAnimationFrame(boucle)
    }
    id = requestAnimationFrame(boucle)
    return () => cancelAnimationFrame(id)
  }, [animer, enPause, mouvement])

  const { poses, affiche = poses.length - 1 } = mouvement.anim
  const vue = mouvement.vue ?? 'profil'
  const pose = animer ? poseAuTemps(mouvement, t) : completer(poses[affiche], vue)
  const c = cadreDe(mouvement)
  const elements = (p, prefixe, corpsSeul = false) => dessin(mouvement, p)
    .filter(({ tag }) => !corpsSeul || (tag !== 'line' && tag !== 'rect'))
    .map(({ tag, attrs }, i) => createElement(tag, { key: prefixe + i, ...attrs, strokeLinecap: 'round', strokeLinejoin: 'round' }))

  return (
    <svg viewBox={`${c.x} ${c.y} ${c.largeur} ${c.hauteur}`} className={className} role="img" aria-label={`Démonstration : ${mouvement.nom}`}>
      {reduit && <g opacity="0.28">{elements(completer(poses[0], vue), 'a', true)}</g>}
      {elements(pose, 'p')}
    </svg>
  )
}
