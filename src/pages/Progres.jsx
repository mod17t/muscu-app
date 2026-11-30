import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, vivants } from '../lib/db'
import { unRM, arrondi, formatKg, resumeSerie, dateLisible } from '../lib/stats'
import { Page, Carte, Puce } from '../components/ui'

const MESURES = {
  max: { libelle: 'Poids max', unite: 'kg' },
  rm: { libelle: '1RM estimé', unite: 'kg' },
  volume: { libelle: 'Volume', unite: 'kg' },
}

export default function Progres() {
  const [choix, setChoix] = useState(null)
  const [mesure, setMesure] = useState('max')

  const donnees = useLiveQuery(async () => ({
    exercices: vivants(await db.exercices.toArray()),
    series: vivants(await db.series.toArray()),
    seances: vivants(await db.seances.toArray()),
  }), [])

  if (!donnees) return <Page titre="Progression" />

  const seanceParId = new Map(donnees.seances.map((s) => [s.id, s]))
  const series = donnees.series.filter((s) => seanceParId.has(s.seanceId))
  // Exercices déjà travaillés, du plus récent au plus ancien.
  const recents = new Map()
  for (const s of [...series].sort((a, b) => b.faiteA - a.faiteA)) if (!recents.has(s.exerciceId)) recents.set(s.exerciceId, s.faiteA)
  const exos = [...recents.keys()].map((id) => donnees.exercices.find((e) => e.id === id)).filter(Boolean)

  if (!exos.length) {
    return (
      <Page titre="Progression">
        <Carte><p className="text-clair">Termine ta première séance pour voir ta progression ici.</p></Carte>
      </Page>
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
    <Page titre="Progression">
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
            <span className={`text-sm font-semibold ${ecart >= 0 ? 'text-[#8FE3B0]' : 'text-[#FF8A80]'}`}>{ecart >= 0 ? '+' : ''}{String(arrondi(ecart)).replace('.', ',')} {unite}</span>
          )}
        </div>
        <Courbe points={points} unite={unite} />
      </Carte>

      <div className="grid grid-cols-2 gap-3 mt-3">
        <Carte className="flex flex-col gap-1">
          <span className="text-[13px] text-doux">Record</span>
          <span className="font-titre text-xl font-bold">{duree ? `${meilleureDuree} s` : resumeSerie(record, exo.type)}</span>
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
    </Page>
  )
}

function Courbe({ points, unite }) {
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
      aria-label={`Évolution de ${points[0].valeur} à ${dernier.valeur} ${unite}`}>
      <line x1={m.g} y1={H - m.b} x2={L - m.d} y2={H - m.b} stroke="#3A3E45" />
      <polyline fill="none" stroke="#FF7A1A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
        points={points.map((p, i) => `${x(i)},${y(p.valeur)}`).join(' ')} />
      {points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.valeur)} r={i === points.length - 1 ? 5 : 3} fill="#FF7A1A" />)}
      <text x={Math.min(lx, L - 60)} y={Math.max(14, y(dernier.valeur) - 10)} fill="#F2F3F5" fontSize="12" fontWeight="600" textAnchor="start">
        {String(dernier.valeur).replace('.', ',')} {unite}
      </text>
      <text x={m.g} y={H - 4} fill="#9BA1A9" fontSize="11">{dateLisible(points[0].date)}</text>
      {points.length > 1 && <text x={L - m.d} y={H - 4} fill="#9BA1A9" fontSize="11" textAnchor="end">{dateLisible(dernier.date)}</text>}
    </svg>
  )
}
