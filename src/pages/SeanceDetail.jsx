import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, vivants, enregistrer, supprimer } from '../lib/db'
import { synchroBientot } from '../lib/sync'
import { lireSeanceActive } from '../lib/seanceActive'
import { resumeSerie, dateLisible, valeurRecord } from '../lib/stats'
import { Page, Retour, Carte } from '../components/ui'

export default function SeanceDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const bravo = useLocation().state?.bravo // on arrive juste après « Terminer »
  const donnees = useLiveQuery(async () => {
    const seance = await db.seances.get(id)
    const series = vivants(await db.series.where('seanceId').equals(id).toArray())
    const exercices = new Map((await db.exercices.toArray()).map((e) => [e.id, e]))
    // Records battus : meilleure série de l'exercice faite pendant cette séance.
    const records = new Set()
    for (const exoId of new Set(series.map((s) => s.exerciceId))) {
      const toutes = vivants(await db.series.where('exerciceId').equals(exoId).toArray())
      const avant = toutes.filter((s) => s.seanceId !== id && s.faiteA < (seance?.debut ?? 0))
      const best = (l) => Math.max(0, ...l.map(valeurRecord))
      if (avant.length && best(series.filter((s) => s.exerciceId === exoId)) > best(avant)) records.add(exoId)
    }
    return { seance, series, exercices, records }
  }, [id])

  const [note, setNote] = useState('')
  useEffect(() => { setNote(donnees?.seance?.note ?? '') }, [donnees?.seance?.id])

  if (!donnees) return <Page onglets={false} />
  const { seance, series, exercices, records } = donnees
  if (!seance || seance.deleted) return <Page onglets={false}><Retour /><p className="text-clair mt-4">Séance introuvable.</p></Page>

  const parExo = []
  for (const s of [...series].sort((a, b) => a.faiteA - b.faiteA)) {
    let g = parExo.find((x) => x.id === s.exerciceId)
    if (!g) { g = { id: s.exerciceId, series: [] }; parExo.push(g) }
    g.series.push(s)
  }
  const volume = series.reduce((t, s) => t + (s.poidsKg ?? 0) * (s.reps ?? 0), 0)
  const enCours = lireSeanceActive()?.seanceId === id

  const effacer = async () => {
    if (!window.confirm('Supprimer cette séance et toutes ses séries ?')) return
    for (const s of series) await supprimer('series', s.id)
    await supprimer('seances', id)
    synchroBientot()
    nav(-1)
  }

  return (
    <Page onglets={false}>
      <div className="pt-2"><Retour /></div>
      {bravo && (
        <div className="anim-pop mt-3 rounded-3xl p-5 text-center bg-carte bg-[radial-gradient(120%_120%_at_50%_0%,rgba(255,122,26,0.28)_0%,transparent_65%)] border border-white/5">
          <p className="font-titre text-2xl font-bold">Bravo, séance terminée !</p>
          <p className="text-sm text-clair mt-1">
            {records.size > 0
              ? `${records.size} record${records.size > 1 ? 's' : ''} battu${records.size > 1 ? 's' : ''} aujourd’hui. Continue comme ça.`
              : 'Une séance de plus vers ton objectif. Pense à bien manger et à dormir.'}
          </p>
          <button type="button" onClick={() => nav('/', { replace: true })} className="mt-4 h-12 px-6 rounded-xl bg-accent text-[#141414] font-semibold">Retour à l’accueil</button>
        </div>
      )}
      <h1 className="font-titre text-3xl font-bold mt-2">{seance.nomProgramme}</h1>
      <p className="text-doux mt-1">{dateLisible(seance.date, true)}</p>

      <div className="grid grid-cols-3 gap-2.5 mt-4">
        <Stat libelle="Durée" valeur={seance.fin ? `${Math.round((seance.fin - seance.debut) / 60000)} min` : 'en cours'} />
        <Stat libelle="Séries" valeur={series.length} />
        <Stat libelle="Volume" valeur={`${Math.round(volume)} kg`} />
      </div>

      <div className="flex flex-col gap-2.5 mt-4">
        {parExo.map((g) => {
          const exo = exercices.get(g.id)
          return (
            <Carte key={g.id} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{exo?.nom}</span>
                {records.has(g.id) && <span className="text-xs text-accent-clair bg-[#3A2412] px-2 py-0.5 rounded-full shrink-0">Record</span>}
              </div>
              <span className="text-sm text-clair">{g.series.sort((a, b) => a.numero - b.numero).map((s) => resumeSerie(s, exo?.type)).join(' · ')}</span>
            </Carte>
          )
        })}
      </div>

      <label className="flex flex-col gap-1.5 mt-5 text-sm text-doux">Note
        <textarea rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Sensations, gêne, remarques…"
          onBlur={async () => { if (note !== (seance.note ?? '')) { await enregistrer('seances', { ...seance, note }); synchroBientot() } }}
          className="rounded-xl bg-carte p-3 text-base text-texte outline-none placeholder:text-doux" />
      </label>

      {!enCours && <button type="button" onClick={effacer} className="w-full h-12 mt-6 text-[#FF8A80] font-semibold">Supprimer la séance</button>}
    </Page>
  )
}

const Stat = ({ libelle, valeur }) => (
  <div className="bg-carte rounded-2xl p-3 flex flex-col gap-0.5">
    <span className="text-xs text-doux">{libelle}</span>
    <span className="font-titre text-lg font-bold">{valeur}</span>
  </div>
)
