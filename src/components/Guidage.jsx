import { useEffect, useRef, useState } from 'react'
import Silhouette from './Silhouette'
import { BoutonPrincipal, IcoCheck, IcoCroix, IcoPause, IcoPlay } from './ui'
import { formatDuree } from '../lib/minuteur'
import { jouer, debloquerSon } from '../lib/sons'
import { dureeRoutine, ZONES } from '../lib/mouvements'

const TEXTES = {
  echauffement: {
    titre: 'Échauffement',
    but: 'Prépare tes muscles et tes articulations : tu forces mieux et tu évites les blessures.',
    passer: 'Passer l’échauffement',
    finTitre: 'Échauffement terminé',
    finBouton: 'Commencer la séance',
  },
  etirements: {
    titre: 'Étirements',
    but: 'Quelques minutes pour récupérer et garder de la souplesse. Étire-toi sans douleur, en respirant lentement.',
    passer: 'Plus tard',
    finTitre: 'Étirements terminés',
    finBouton: 'Voir le bilan',
  },
}

const minutes = (s) => `${Math.max(1, Math.round(s / 60))} min`
const secondes = (s) => (s < 60 ? `${s} s` : formatDuree(s))

// Échauffement ou étirements guidés : présentation, puis chaque mouvement avec son
// dessin animé et un minuteur. Le minuteur se base sur l'heure de fin, comme le repos.
export default function Guidage({ type, routine, zone, conseilFin, entete, onTerminer }) {
  const t = TEXTES[type]
  const [phase, setPhase] = useState('intro') // intro | etape | fin
  const [i, setI] = useState(0)
  const [fin, setFin] = useState(0) // heure de fin du mouvement en cours (ms)
  const [pause, setPause] = useState(null) // ms restantes quand le minuteur est en pause
  const [maintenant, setMaintenant] = useState(Date.now())
  const dernierTic = useRef(null)
  const coteAnnonce = useRef(false)

  const etape = routine[i]
  const restantMs = pause ?? Math.max(0, fin - maintenant)
  const restant = Math.ceil(restantMs / 1000)
  const coteDeux = etape?.cotes && restantMs <= (etape.duree * 1000) / 2

  const lancer = (k) => {
    setI(k)
    setFin(Date.now() + routine[k].duree * 1000)
    setMaintenant(Date.now())
    setPause(null)
    dernierTic.current = null
    coteAnnonce.current = false
  }
  const demarrer = () => { debloquerSon(); jouer('go'); setPhase('etape'); lancer(0) }
  const suivant = () => {
    if (i < routine.length - 1) { jouer('serie'); lancer(i + 1) } else { jouer(type === 'echauffement' ? 'go' : 'serie'); setPhase('fin') }
  }
  const basculerPause = () => {
    jouer('clic')
    if (pause != null) { setFin(Date.now() + pause); setMaintenant(Date.now()); setPause(null) } else setPause(Math.max(0, fin - Date.now()))
  }

  useEffect(() => {
    if (phase !== 'etape' || pause != null) return undefined
    const id = setInterval(() => setMaintenant(Date.now()), 200)
    return () => clearInterval(id)
  }, [phase, pause])

  // Sons : changement de côté à la moitié, tic des 3 dernières secondes, puis mouvement suivant.
  useEffect(() => {
    if (phase !== 'etape' || pause != null || !etape) return
    if (coteDeux && !coteAnnonce.current && restantMs > 0) { coteAnnonce.current = true; jouer('ajout') }
    if (restant <= 3 && restant > 0 && dernierTic.current !== restant) { dernierTic.current = restant; jouer('compte') }
    if (restantMs === 0) suivant()
  }, [maintenant]) // eslint-disable-line react-hooks/exhaustive-deps

  if (phase === 'intro') {
    const total = dureeRoutine(routine)
    return (
      <div className="anim-apparition min-h-dvh pt-safe px-5 pb-safe flex flex-col">
        {entete && <div className="flex justify-center pt-3">{entete}</div>}
        <h1 className="font-titre text-[30px] font-bold leading-tight mt-5">{t.titre}</h1>
        <p className="text-[15px] font-semibold text-accent-clair mt-1">{minutes(total)} · pour {ZONES[zone] ?? ZONES.complet}</p>
        <p className="text-[14px] text-clair leading-relaxed mt-2">{t.but}</p>
        <ol className="flex flex-col gap-2 mt-4 mb-6" aria-label={`Mouvements : ${t.titre}`}>
          {routine.map((e, k) => (
            <li key={e.id + k} className="flex items-center gap-3 bg-carte rounded-2xl p-2 pr-4">
              <span className="w-16 h-16 shrink-0 rounded-xl bg-carte2 overflow-hidden">
                <Silhouette mouvement={e} anime={false} className="w-full h-full" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-tight">{e.nom}</span>
                <span className="block text-[13px] text-doux mt-0.5">{e.travail}</span>
              </span>
              <span className="text-[13px] text-clair tabular-nums text-right shrink-0">
                {e.cotes ? <>{secondes(e.duree / 2)}<span className="block text-[11px] text-doux">par côté</span></> : secondes(e.duree)}
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-auto flex flex-col gap-1 pb-2">
          <BoutonPrincipal onClick={demarrer}><IcoPlay taille={20} />C’est parti</BoutonPrincipal>
          <button type="button" onClick={() => onTerminer(false)} className="h-12 text-[15px] font-semibold text-doux">{t.passer}</button>
        </div>
      </div>
    )
  }

  if (phase === 'fin') {
    return (
      <div className="anim-apparition min-h-dvh pt-safe px-5 pb-safe flex flex-col items-center text-center">
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <span className="anim-pop w-20 h-20 rounded-full bg-ok/15 text-ok flex items-center justify-center"><IcoCheck taille={40} /></span>
          <h1 className="font-titre text-[28px] font-bold">{t.finTitre}</h1>
          {conseilFin && <p className="text-[15px] text-clair leading-relaxed max-w-[320px]">{conseilFin}</p>}
        </div>
        <div className="self-stretch pb-2">
          <BoutonPrincipal onClick={() => onTerminer(true)}>{t.finBouton}</BoutonPrincipal>
        </div>
      </div>
    )
  }

  const part = etape.duree ? restantMs / (etape.duree * 1000) : 0
  return (
    <div className="min-h-dvh pt-safe px-5 pb-safe flex flex-col">
      <header className="flex items-center justify-between gap-3 pt-2">
        <button type="button" onClick={() => onTerminer(false)} aria-label={t.passer}
          className="w-11 h-11 rounded-full bg-carte flex items-center justify-center text-clair"><IcoCroix taille={18} /></button>
        <div className="flex-1 text-center">
          <p className="text-[12px] text-doux">{t.titre}</p>
          <p className="font-titre text-lg font-semibold leading-tight">{i + 1} / {routine.length}</p>
        </div>
        <span className="w-11" />
      </header>
      <div className="flex gap-1 mt-3" aria-hidden="true">
        {routine.map((_, k) => (
          <div key={k} className="flex-1 h-1.5 rounded-full bg-carte2 overflow-hidden">
            <div className={`h-full rounded-full ${k < i ? 'bg-ok w-full' : k === i ? 'bg-accent' : 'w-0'}`}
              style={k === i ? { width: `${(1 - part) * 100}%`, transition: 'width 0.2s linear' } : undefined} />
          </div>
        ))}
      </div>

      <section key={i} className="anim-apparition relative mt-4 rounded-3xl bg-carte bg-[radial-gradient(120%_90%_at_50%_0%,rgba(255,122,26,0.16)_0%,transparent_65%)] border border-white/5 overflow-hidden">
        <Silhouette mouvement={etape} enPause={pause != null} className="w-full h-[min(36vh,320px)]" />
        {etape.cotes && (
          <span key={coteDeux ? 'c2' : 'c1'} className={`anim-pop absolute top-3 left-3 h-8 px-3 rounded-full text-[13px] font-bold leading-8 ${coteDeux ? 'bg-accent text-[#141414]' : 'bg-black/40 text-clair'}`}>
            {coteDeux ? 'Change de côté' : 'Côté 1'}
          </span>
        )}
      </section>

      <h1 className="font-titre text-[26px] font-bold leading-tight mt-4">{etape.nom}</h1>
      <span className="self-start mt-1.5 h-7 px-2.5 rounded-full bg-accent/15 text-[12px] font-semibold leading-7 text-accent-clair">{etape.travail}</span>
      <p className="text-[15px] text-clair leading-relaxed mt-2">{etape.consigne}</p>

      <div className="flex items-center justify-center gap-4 mt-auto pt-4">
        <span role="timer" aria-label={`${formatDuree(restant)} restantes`}
          className={`font-titre text-[52px] leading-none font-bold tabular-nums ${restant <= 3 && pause == null ? 'anim-battement text-accent' : ''}`}>
          {formatDuree(restant)}
        </span>
        <button type="button" onClick={basculerPause} aria-label={pause != null ? 'Reprendre' : 'Pause'}
          className="w-14 h-14 rounded-full bg-carte flex items-center justify-center">
          {pause != null ? <IcoPlay taille={22} /> : <IcoPause taille={22} />}
        </button>
      </div>
      <div className="pt-4 pb-2">
        <BoutonPrincipal onClick={suivant}>{i < routine.length - 1 ? 'Mouvement suivant' : type === 'echauffement' ? 'Fin de l’échauffement' : 'Fin des étirements'}</BoutonPrincipal>
      </div>
    </div>
  )
}
