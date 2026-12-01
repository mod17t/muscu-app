import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, vivants, enregistrer, supprimer, dateDuJour } from '../lib/db'
import { synchroBientot } from '../lib/sync'
import { PLANNINGS, PLANNING_PAR_DEFAUT, lirePlanningActif } from '../lib/programmeDefaut'
import { unRM, arrondi, formatKg, resumeSerie, dateLisible, dureeLisible } from '../lib/stats'
import { Page, Carte, Puce, Compteur, BoutonPrincipal, IcoCorbeille, IcoCourbe } from '../components/ui'

const MESURES = {
  max: { libelle: 'Poids max', unite: 'kg' },
  rm: { libelle: '1RM estimé', unite: 'kg' },
  volume: { libelle: 'Volume', unite: 'kg' },
}

export default function Progres() {
  const [params, setParams] = useSearchParams()
  const vue = params.get('vue') === 'poids' ? 'poids' : 'exercices'
  return (
    <Page titre="Progression">
      <div className="grid grid-cols-2 gap-1 p-1 bg-carte rounded-2xl mb-4">
        {[['exercices', 'Exercices'], ['poids', 'Poids de corps']].map(([v, l]) => (
          <button key={v} type="button" onClick={() => setParams(v === 'poids' ? { vue: 'poids' } : {}, { replace: true })}
            className={`h-10 rounded-xl text-sm font-semibold ${vue === v ? 'bg-carte2 text-texte' : 'text-doux'}`}>{l}</button>
        ))}
      </div>
      {vue === 'poids' ? <VuePoids /> : <VueExercices />}
    </Page>
  )
}

function VueExercices() {
  const [choix, setChoix] = useState(null)
  const [mesure, setMesure] = useState('max')

  const donnees = useLiveQuery(async () => ({
    exercices: vivants(await db.exercices.toArray()),
    series: vivants(await db.series.toArray()),
    seances: vivants(await db.seances.toArray()),
  }), [])

  if (!donnees) return null

  const seanceParId = new Map(donnees.seances.map((s) => [s.id, s]))
  const series = donnees.series.filter((s) => seanceParId.has(s.seanceId))
  // Exercices déjà travaillés, du plus récent au plus ancien.
  const recents = new Map()
  for (const s of [...series].sort((a, b) => b.faiteA - a.faiteA)) if (!recents.has(s.exerciceId)) recents.set(s.exerciceId, s.faiteA)
  const exos = [...recents.keys()].map((id) => donnees.exercices.find((e) => e.id === id)).filter(Boolean)

  if (!exos.length) {
    return (
      <Carte className="flex flex-col items-center text-center gap-3 py-8">
        <span className="w-14 h-14 rounded-2xl bg-accent/15 text-accent flex items-center justify-center"><IcoCourbe taille={28} /></span>
        <p className="font-semibold">Pas encore de progression</p>
        <p className="text-sm text-clair max-w-[260px]">Termine ta première séance : tes charges, ton volume et tes records apparaîtront ici.</p>
        <Link to="/" className="mt-1 h-12 px-5 rounded-xl bg-accent text-[#141414] font-semibold flex items-center">Aller à ma séance</Link>
      </Carte>
    )
  }

  const exo = exos.find((e) => e.id === choix) ?? exos[0]
  const duree = exo.type === 'duree'
  const tout = series.filter((x) => x.exerciceId === exo.id)
  // Poids du corps sans lest : on suit les répétitions.
  const enReps = exo.type === 'corps' && tout.every((x) => !x.poidsKg)
  const mesureActive = duree ? 'duree' : enReps ? 'reps' : mesure

  // Une valeur par séance pour cet exercice.
  const parSeance = new Map()
  for (const s of series.filter((x) => x.exerciceId === exo.id)) {
    if (!parSeance.has(s.seanceId)) parSeance.set(s.seanceId, [])
    parSeance.get(s.seanceId).push(s)
  }
  const points = [...parSeance.entries()]
    .map(([sid, ss]) => {
      const se = seanceParId.get(sid)
      const valeur = duree ? Math.max(...ss.map((x) => x.dureeS ?? 0))
        : enReps ? Math.max(...ss.map((x) => x.reps ?? 0))
        : mesureActive === 'max' ? Math.max(...ss.map((x) => x.poidsKg ?? 0))
          : mesureActive === 'rm' ? Math.max(...ss.map((x) => unRM(x.poidsKg, x.reps)))
            : ss.reduce((t, x) => t + (x.poidsKg ?? 0) * (x.reps ?? 0), 0)
      return { date: se.date, debut: se.debut, valeur: arrondi(valeur), series: ss.sort((a, b) => a.numero - b.numero) }
    })
    .sort((a, b) => a.debut - b.debut)

  const record = duree ? null : tout.reduce((m, x) => (!m || x.poidsKg > m.poidsKg || (x.poidsKg === m.poidsKg && x.reps > m.reps) ? x : m), null)
  const meilleurRM = duree ? 0 : Math.max(...tout.map((x) => unRM(x.poidsKg, x.reps)))
  const meilleureDuree = duree ? Math.max(...tout.map((x) => x.dureeS ?? 0)) : 0
  const ecart = points.length > 1 ? points[points.length - 1].valeur - points[0].valeur : 0
  const unite = duree ? 's' : enReps ? 'reps' : 'kg'
  const titreMesure = duree ? 'Durée max' : enReps ? 'Répétitions max' : MESURES[mesure].libelle

  return (
    <>
      <div className="flex gap-2 overflow-x-auto -mx-5 px-5 pb-1">
        {exos.map((e) => <Puce key={e.id} actif={e.id === exo.id} onClick={() => setChoix(e.id)}>{e.nom}</Puce>)}
      </div>

      {!duree && !enReps && (
        <div className="grid grid-cols-3 gap-1.5 mt-3">
          {Object.entries(MESURES).map(([k, m]) => (
            <button key={k} type="button" onClick={() => setMesure(k)}
              className={`h-10 rounded-xl text-[13px] font-semibold ${mesure === k ? 'bg-carte2 text-texte' : 'text-doux'}`}>{m.libelle}</button>
          ))}
        </div>
      )}

      <Carte className="mt-3 flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-doux">{titreMesure} · {points.length} séance{points.length > 1 ? 's' : ''}</span>
          {points.length > 1 && (
            <span className={`text-sm font-semibold ${ecart >= 0 ? 'text-[#8FE3B0]' : 'text-[#FF8A80]'}`}>{ecart >= 0 ? '+' : '−'}{duree ? dureeLisible(Math.abs(ecart)) : `${String(arrondi(Math.abs(ecart))).replace('.', ',')} ${unite}`}</span>
          )}
        </div>
        <Courbe points={points} unite={unite} format={duree ? dureeLisible : undefined} />
      </Carte>

      <div className="grid grid-cols-2 gap-3 mt-3">
        <Carte className="flex flex-col gap-1">
          <span className="text-[13px] text-doux">Record</span>
          <span className="font-titre text-xl font-bold">{duree ? dureeLisible(meilleureDuree) : resumeSerie(record, exo.type)}</span>
        </Carte>
        <Carte className="flex flex-col gap-1">
          <span className="text-[13px] text-doux">{duree || enReps ? 'Séries faites' : '1RM estimé'}</span>
          <span className="font-titre text-xl font-bold">{duree || enReps ? tout.length : meilleurRM ? formatKg(arrondi(meilleurRM)) : '–'}</span>
        </Carte>
      </div>

      <h2 className="font-semibold mt-5 mb-1">Dernières séances</h2>
      {[...points].reverse().slice(0, 6).map((p) => (
        <div key={p.debut} className="flex justify-between gap-3 py-2.5 border-b border-carte2 text-sm">
          <span className="text-doux shrink-0">{dateLisible(p.date)}</span>
          <span className="text-right">{p.series.map((s) => resumeSerie(s, exo.type)).join(' · ')}</span>
        </div>
      ))}
    </>
  )
}

function Courbe({ points, unite, format = (v) => `${String(v).replace('.', ',')} ${unite}` }) {
  const L = 320, H = 160, m = { g: 8, d: 8, h: 22, b: 20 }
  if (!points.length) return null
  const vals = points.map((p) => p.valeur)
  let min = Math.min(...vals), max = Math.max(...vals)
  if (min === max) { min -= 1; max += 1 }
  const x = (i) => m.g + (points.length === 1 ? (L - m.g - m.d) / 2 : (i * (L - m.g - m.d)) / (points.length - 1))
  const y = (v) => m.h + (1 - (v - min) / (max - min)) * (H - m.h - m.b)
  const dernier = points[points.length - 1]
  const lx = x(points.length - 1)
  return (
    <svg viewBox={`0 0 ${L} ${H}`} className="w-full h-auto" role="img"
      aria-label={`Évolution de ${format(points[0].valeur)} à ${format(dernier.valeur)}`}>
      <line x1={m.g} y1={H - m.b} x2={L - m.d} y2={H - m.b} stroke="#3A3E45" />
      <polyline fill="none" stroke="#FF7A1A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
        points={points.map((p, i) => `${x(i)},${y(p.valeur)}`).join(' ')} />
      {points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.valeur)} r={i === points.length - 1 ? 5 : 3} fill="#FF7A1A" />)}
      <text x={Math.min(lx, L - 60)} y={Math.max(14, y(dernier.valeur) - 10)} fill="#F2F3F5" fontSize="12" fontWeight="600" textAnchor="start">
        {format(dernier.valeur)}
      </text>
      <text x={m.g} y={H - 4} fill="#9BA1A9" fontSize="11">{dateLisible(points[0].date)}</text>
      {points.length > 1 && <text x={L - m.d} y={H - 4} fill="#9BA1A9" fontSize="11" textAnchor="end">{dateLisible(dernier.date)}</text>}
    </svg>
  )
}

// --- Poids de corps (classe Pesee) ---

function VuePoids() {
  const auj = dateDuJour()
  const pesees = useLiveQuery(async () => vivants(await db.pesees.toArray()).sort((a, b) => a.date.localeCompare(b.date)), [])
  // Objectif de poids du planning actif (prise de muscle) ; aucun pour le planning Morgane.
  const OBJECTIF = useLiveQuery(async () => PLANNINGS[(await lirePlanningActif()) ?? PLANNING_PAR_DEFAUT]?.objectifPoids ?? null, [])
  const [saisie, setSaisie] = useState(null)
  if (!pesees) return null

  const derniere = pesees[pesees.length - 1]
  const duJour = pesees.find((p) => p.date === auj)
  const valeur = saisie ?? duJour?.poidsKg ?? derniere?.poidsKg ?? 0

  const enregistrerPesee = async () => {
    if (!(valeur > 20 && valeur < 300)) return
    await enregistrer('pesees', { date: auj, poidsKg: Math.round(valeur * 10) / 10 })
    synchroBientot()
    setSaisie(null)
  }

  // Tendance sur 30 jours : dernière pesée comparée à celle d'il y a environ un mois.
  let tendance = null
  if (pesees.length >= 2) {
    const fin = derniere
    const ref = new Date(fin.date); ref.setDate(ref.getDate() - 30)
    const iso = dateDuJour(ref)
    const debut = [...pesees].reverse().find((p) => p.date <= iso) ?? pesees[0]
    const jours = Math.max(1, (new Date(fin.date) - new Date(debut.date)) / 86400000)
    if (debut !== fin) tendance = { ecart: fin.poidsKg - debut.poidsKg, parMois: ((fin.poidsKg - debut.poidsKg) / jours) * 30, jours: Math.round(jours) }
  }
  const verdict = !tendance || !OBJECTIF ? null
    : tendance.parMois < OBJECTIF.min ? { texte: 'En dessous de ton objectif', couleur: 'text-accent-clair' }
      : tendance.parMois > OBJECTIF.max ? { texte: 'Au-dessus de ton objectif', couleur: 'text-accent-clair' }
        : { texte: 'Dans ton objectif', couleur: 'text-[#8FE3B0]' }

  const fmt = (n, signe = false) => `${signe && n >= 0 ? '+' : ''}${n.toFixed(1).replace('.', ',')} kg`

  return (
    <>
      <Carte className="flex flex-col gap-3">
        <span className="font-semibold">{duJour ? 'Pesée du jour (enregistrée)' : 'Pesée du jour'}</span>
        <Compteur libelle="Poids (kg)" valeur={valeur} pas={0.1} max={400} decimal onChange={setSaisie} />
        <BoutonPrincipal className="h-12 text-base" disabled={!(valeur > 20 && valeur < 300) || (duJour && saisie === null)} onClick={enregistrerPesee}>
          {duJour ? 'Mettre à jour' : 'Enregistrer'}
        </BoutonPrincipal>
        <p className="text-xs text-doux">Une pesée par semaine suffit, le matin à jeun pour comparer ce qui est comparable.</p>
      </Carte>

      {pesees.length > 0 && (
        <Carte className="mt-3 flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm text-doux">Poids · {pesees.length} pesée{pesees.length > 1 ? 's' : ''}</span>
            {tendance && <span className="text-sm font-semibold">{fmt(tendance.ecart, true)} en {tendance.jours} j</span>}
          </div>
          <Courbe points={pesees.map((p) => ({ date: p.date, debut: p.date, valeur: p.poidsKg }))} unite="kg" />
          {verdict && (
            <p className="text-sm">
              <span className={verdict.couleur}>{verdict.texte}</span>
              <span className="text-doux"> · rythme {fmt(tendance.parMois, true)} / mois, objectif +0,5 à +1 kg</span>
            </p>
          )}
        </Carte>
      )}

      {pesees.length > 0 && <h2 className="font-semibold mt-5 mb-1">Pesées</h2>}
      {[...pesees].reverse().slice(0, 12).map((p) => (
        <div key={p.date} className="flex items-center justify-between gap-3 py-2 border-b border-carte2 text-sm">
          <span className="text-doux">{dateLisible(p.date)}</span>
          <span className="flex items-center gap-3">
            {fmt(p.poidsKg)}
            <button type="button" aria-label={`Supprimer la pesée du ${dateLisible(p.date)}`} onClick={async () => { await supprimer('pesees', p.date); synchroBientot() }}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-doux"><IcoCorbeille taille={16} /></button>
          </span>
        </div>
      ))}
    </>
  )
}
