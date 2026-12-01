import { useEffect, useRef, useState } from 'react'
import { BoutonPrincipal, IcoCheck, IcoCroix, IcoPause, IcoPlay, IcoVideo } from './ui'
import { formatDuree } from '../lib/minuteur'
import { jouer, debloquerSon } from '../lib/sons'
import { dureeRoutine, lienVideoMouvement, ZONES } from '../lib/mouvements'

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

// Échauffement ou étirements guidés : présentation, puis chaque mouvement avec sa
// consigne, une démo vidéo et un minuteur. Le minuteur se base sur l'heure de fin, comme le repos.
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
            <li key={e.id + k} className="flex items-center gap-3 bg-carte rounded-2xl px-3 py-3 pr-4">
              <span className="w-8 h-8 shrink-0 rounded-full bg-carte2 text-[13px] font-semibold text-doux flex items-center justify-center">{k + 1}</span>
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
  const R = 84
  const C = 2 * Math.PI * R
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

      <section key={i} className="anim-apparition mt-4 rounded-3xl p-5 bg-carte bg-[radial-gradient(140%_120%_at_0%_0%,rgba(255,122,26,0.18)_0%,transparent_60%)] border border-white/5">
        <h1 className="font-titre text-[28px] font-bold leading-tight">{etape.nom}</h1>
        <span className="inline-block mt-2 h-7 px-2.5 rounded-full bg-accent/15 text-[12px] font-semibold leading-7 text-accent-clair">{etape.travail}</span>
        <p className="text-[16px] leading-relaxed mt-3">{etape.consigne}</p>
        <a href={lienVideoMouvement(etape)} target="_blank" rel="noopener noreferrer"
          onClick={() => { if (pause == null) setPause(Math.max(0, fin - Date.now())) }}
          className="mt-4 h-12 rounded-2xl bg-black/30 font-semibold flex items-center justify-center gap-2">
          <IcoVideo taille={20} className="text-accent" />Voir une démo vidéo
        </a>
      </section>

      <div className="flex-1 flex flex-col items-center justify-center gap-3 py-4">
        {etape.cotes && (
          <span key={coteDeux ? 'c2' : 'c1'} className={`anim-pop h-9 px-4 rounded-full text-[14px] font-bold leading-9 ${coteDeux ? 'bg-accent text-[#141414]' : 'bg-carte text-clair'}`}>
            {coteDeux ? 'Change de côté' : 'Côté 1'}
          </span>
        )}
        <div className={`relative w-48 h-48 ${restant <= 3 && pause == null ? 'anim-battement' : ''}`} role="timer" aria-label={`${formatDuree(restant)} restantes`}>
          <svg width="192" height="192" viewBox="0 0 192 192" aria-hidden="true">
            <circle cx="96" cy="96" r={R} fill="none" stroke="#25282D" strokeWidth="12" />
            <circle cx="96" cy="96" r={R} fill="none" stroke="#FF7A1A" strokeWidth="12" strokeLinecap="round"
              strokeDasharray={C} strokeDashoffset={C * (1 - part)} transform="rotate(-90 96 96)" style={{ transition: 'stroke-dashoffset 0.2s linear' }} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-titre text-[48px] leading-none font-bold tabular-nums">{formatDuree(restant)}</span>
            {pause != null && <span className="text-[13px] text-doux mt-1">En pause</span>}
          </div>
        </div>
        <button type="button" onClick={basculerPause}
          className="h-11 px-5 rounded-full bg-carte text-[15px] font-semibold flex items-center gap-2">
          {pause != null ? <><IcoPlay taille={18} />Reprendre</> : <><IcoPause taille={18} />Pause</>}
        </button>
      </div>
      <div className="pb-2">
        <BoutonPrincipal onClick={suivant}>{i < routine.length - 1 ? 'Mouvement suivant' : type === 'echauffement' ? 'Fin de l’échauffement' : 'Fin des étirements'}</BoutonPrincipal>
      </div>
    </div>
  )
}
