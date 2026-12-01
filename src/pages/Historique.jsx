import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, vivants } from '../lib/db'
import { dateLisible, NOMS_MOIS } from '../lib/stats'
import { Page, Retour, IcoDroite } from '../components/ui'

export default function Historique() {
  const donnees = useLiveQuery(async () => {
    const seances = vivants(await db.seances.toArray()).sort((a, b) => b.debut - a.debut)
    const series = vivants(await db.series.toArray())
    const nb = new Map()
    for (const s of series) nb.set(s.seanceId, (nb.get(s.seanceId) ?? 0) + 1)
    return { seances, nb }
  }, [])

  const groupes = []
  for (const s of donnees?.seances ?? []) {
    const cle = s.date.slice(0, 7)
    if (groupes[groupes.length - 1]?.cle !== cle) groupes.push({ cle, seances: [] })
    groupes[groupes.length - 1].seances.push(s)
  }

  return (
    <Page onglets={false}>
      <div className="pt-2"><Retour vers="/" libelle="Accueil" /></div>
      <h1 className="font-titre text-3xl font-bold mt-2 mb-4">Historique</h1>
      {donnees && !donnees.seances.length && (
        <div className="bg-carte rounded-2xl flex flex-col items-center text-center gap-3 py-8 px-4">
          <p className="font-semibold">Aucune séance pour l’instant</p>
          <p className="text-sm text-clair">Tes séances terminées s’afficheront ici, avec leurs séries et tes records.</p>
          <Link to="/" className="mt-1 h-12 px-5 rounded-xl bg-accent text-[#141414] font-semibold flex items-center">Démarrer une séance</Link>
        </div>
      )}
      {groupes.map((g) => {
        const [a, m] = g.cle.split('-').map(Number)
        return (
          <section key={g.cle} className="mb-5">
            <h2 className="text-[13px] uppercase tracking-wide text-doux mb-2">{NOMS_MOIS[m - 1]} {a}</h2>
            <div className="flex flex-col gap-2">
              {g.seances.map((s) => (
                <Link key={s.id} to={`/historique/${s.id}`} className="bg-carte rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3">
                  <span>
                    <span className="block font-semibold">{s.nomProgramme}</span>
                    <span className="block text-[13px] text-doux">
                      {dateLisible(s.date)} · {s.fin ? `${Math.round((s.fin - s.debut) / 60000)} min` : 'en cours'} · {donnees.nb.get(s.id) ?? 0} séries
                    </span>
                  </span>
                  <IcoDroite taille={20} className="text-doux shrink-0" />
                </Link>
              ))}
            </div>
          </section>
        )
      })}
    </Page>
  )
}
