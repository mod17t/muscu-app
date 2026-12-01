import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, vivants, enregistrer, supprimer, dateDuJour } from '../lib/db'
import { synchroBientot } from '../lib/sync'
import { estDateValide } from '../lib/validation'
import { statutDuJour, dateLisible, NOMS_MOIS } from '../lib/stats'
import { Page, Carte, IcoGauche, IcoDroite } from '../components/ui'

const STATUTS = [
  ['PRESENT', 'Présent'],
  ['ABSENT', 'Absent'],
  ['REPOS', 'Repos'],
  ['MALADE', 'Malade'],
]

const STYLE = {
  PRESENT: 'bg-accent text-[#141414] font-semibold',
  ABSENT: 'bg-bord text-texte',
  REPOS: 'border border-repos text-[#CFE5FF]',
  MALADE: 'border border-dashed border-clair text-clair',
}

export default function Calendrier() {
  const auj = dateDuJour()
  const [mois, setMois] = useState(() => { const d = new Date(); return { a: d.getFullYear(), m: d.getMonth() } })
  const [choisi, setChoisi] = useState(auj)

  const donnees = useLiveQuery(async () => ({
    seances: vivants(await db.seances.toArray()),
    presences: await db.presences.toArray(),
  }), [])

  if (!donnees) return <Page titre="Calendrier" />
  const dates = new Set(donnees.seances.map((s) => s.date))
  const parDate = new Map(donnees.presences.map((p) => [p.date, p]))

  const premier = new Date(mois.a, mois.m, 1)
  const decalage = (premier.getDay() + 6) % 7
  const nbJours = new Date(mois.a, mois.m + 1, 0).getDate()
  const p2 = (n) => String(n).padStart(2, '0')
  const jours = Array.from({ length: nbJours }, (_, i) => `${mois.a}-${p2(mois.m + 1)}-${p2(i + 1)}`)

  const compte = { PRESENT: 0, ABSENT: 0 }
  for (const d of jours) {
    const { statut } = statutDuJour(d, parDate, dates)
    if (statut in compte) compte[statut]++
  }

  const changerMois = (delta) => setMois(({ a, m }) => { const d = new Date(a, m + delta, 1); return { a: d.getFullYear(), m: d.getMonth() } })

  const { statut, source } = statutDuJour(choisi, parDate, dates)
  const seancesJour = donnees.seances.filter((s) => s.date === choisi)

  const definir = async (st) => {
    // Le cloud n'accepte que 2000-2100 : on ne crée pas de statut hors de ces années.
    if (!estDateValide(choisi)) return
    const existant = parDate.get(choisi)
    if (st === null) {
      if (existant && !existant.deleted) await supprimer('presences', choisi)
    } else {
      await enregistrer('presences', { date: choisi, statut: st, source: 'MANUEL' })
    }
    synchroBientot()
  }

  return (
    <Page>
      <div className="flex items-center justify-between pt-3 pb-4">
        <button type="button" aria-label="Mois précédent" onClick={() => changerMois(-1)} className="w-11 h-11 rounded-xl bg-carte flex items-center justify-center"><IcoGauche taille={20} /></button>
        <h1 className="font-titre text-2xl font-bold capitalize">{NOMS_MOIS[mois.m]} {mois.a}</h1>
        <button type="button" aria-label="Mois suivant" onClick={() => changerMois(1)} className="w-11 h-11 rounded-xl bg-carte flex items-center justify-center"><IcoDroite taille={20} /></button>
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center text-xs text-doux mb-1.5">
        {'LMMJVSD'.split('').map((l, i) => <span key={i}>{l}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: decalage }, (_, i) => <span key={`v${i}`} />)}
        {jours.map((d) => {
          const { statut: st } = statutDuJour(d, parDate, dates)
          const base = st ? STYLE[st] : d === auj ? 'border-2 border-accent' : 'bg-carte text-doux'
          return (
            <button key={d} type="button" onClick={() => setChoisi(d)} aria-label={dateLisible(d, true)}
              className={`h-10 rounded-xl text-sm flex items-center justify-center ${base} ${d === choisi ? 'outline-2 outline-offset-2 outline-texte' : ''}`}>
              {Number(d.slice(8))}
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap gap-3.5 text-xs text-clair mt-3.5">
        <Legende classe="bg-accent">Présent</Legende>
        <Legende classe="bg-bord">Absent</Legende>
        <Legende classe="border border-repos">Repos</Legende>
        <Legende classe="border border-dashed border-clair">Malade</Legende>
      </div>

      <Carte className="mt-4 flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <span className="font-semibold">{dateLisible(choisi, true)}</span>
          <span className="text-xs text-doux">{source === 'AUTO' ? 'Statut auto' : source === 'MANUEL' ? 'Statut manuel' : 'Pas de statut'}</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {STATUTS.map(([st, l]) => (
            <button key={st} type="button" onClick={() => definir(st)}
              className={`h-11 rounded-xl text-[13px] font-semibold ${statut === st ? 'bg-accent text-[#141414]' : 'border border-bord text-clair'}`}>{l}</button>
          ))}
        </div>
        {source === 'MANUEL' && (
          <button type="button" onClick={() => definir(null)} className="text-sm text-doux self-start py-1">Revenir au statut automatique</button>
        )}
        {seancesJour.map((s) => (
          <Link key={s.id} to={`/historique/${s.id}`} className="text-sm text-accent">
            {s.nomProgramme}{s.fin ? ` · ${Math.round((s.fin - s.debut) / 60000)} min` : ' · en cours'} →
          </Link>
        ))}
      </Carte>

      <div className="flex gap-4 text-[13px] text-doux mt-4">
        <span><strong className="text-texte text-[15px]">{compte.PRESENT}</strong> présence{compte.PRESENT > 1 ? 's' : ''}</span>
        <span><strong className="text-texte text-[15px]">{compte.ABSENT}</strong> absence{compte.ABSENT > 1 ? 's' : ''}</span>
      </div>
    </Page>
  )
}

const Legende = ({ classe, children }) => (
  <span className="flex items-center gap-1.5"><span className={`w-3 h-3 rounded ${classe}`} />{children}</span>
)
