import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, vivants, enregistrer, nouvelId } from '../lib/db'
import { demarrerSeance, lireSeanceActive, terminerSeance } from '../lib/seanceActive'
import { synchroBientot } from '../lib/sync'
import { dureeLisible } from '../lib/stats'
import { Page, Feuille, IcoPlus, IcoDroite, IcoPlay, Objectif } from '../components/ui'
import ChoixPlanning from '../components/ChoixPlanning'
import { PLANNINGS, PLANNING_PAR_DEFAUT, lirePlanningActif, choisirPlanning, programmeDuPlanning, objectifSeance } from '../lib/programmeDefaut'

const GROUPES = [
  ['principal', null], // titre = nom du planning actif
  ['bonus', 'Séances bonus'],
  ['perso', 'Mes entraînements'],
]

export default function Programmes() {
  const nav = useNavigate()
  const [ouvert, setOuvert] = useState(null)
  const [choixOuvert, setChoixOuvert] = useState(false)

  const donnees = useLiveQuery(async () => ({
    programmes: vivants(await db.programmes.toArray()).sort((a, b) => a.ordre - b.ordre),
    lignes: vivants(await db.lignes.toArray()),
    exercices: new Map((await db.exercices.toArray()).map((e) => [e.id, e])),
    planningActif: (await lirePlanningActif()) ?? PLANNING_PAR_DEFAUT,
  }), [])
  const planning = PLANNINGS[donnees?.planningActif ?? PLANNING_PAR_DEFAUT]

  const creer = async () => {
    const id = nouvelId()
    const ordre = (donnees?.programmes.reduce((m, p) => Math.max(m, p.ordre), 0) ?? 0) + 1
    await enregistrer('programmes', { id, nom: 'Nouvel entraînement', planning: null, categorie: 'perso', ordre, duree: '' })
    synchroBientot()
    nav(`/programmes/${id}`)
  }

  const lancer = async (id) => {
    if (lireSeanceActive() && !window.confirm('Une séance est déjà en cours. La remplacer ? (elle sera enregistrée)')) return
    if (lireSeanceActive()) await terminerSeance()
    await demarrerSeance(id)
    nav('/seance')
  }

  return (
    <Page titre="Programmes" droite={
      <button type="button" aria-label="Créer un entraînement" onClick={creer} className="w-11 h-11 rounded-xl bg-accent text-[#141414] flex items-center justify-center"><IcoPlus taille={22} /></button>
    }>
      {donnees && (
        <button type="button" onClick={() => setChoixOuvert(true)} className="w-full mb-6 bg-carte rounded-2xl p-4 flex items-center justify-between gap-3 text-left">
          <span>
            <span className="block text-[13px] text-doux">Mon planning</span>
            <span className="block font-titre text-xl font-bold">{planning.nom}</span>
            <span className="block text-[13px] text-doux">{planning.jours} séances par semaine · {planning.semaine}</span>
            <Objectif texte={planning.objectif} className="mt-1.5" />
          </span>
          <span className="text-sm font-semibold text-accent shrink-0">Changer</span>
        </button>
      )}
      {donnees && GROUPES.map(([cat, titreGroupe]) => {
        const titre = titreGroupe ?? planning.nom
        const progs = donnees.programmes.filter((p) => (p.categorie ?? 'perso') === cat && programmeDuPlanning(p, planning.id))
        if (!progs.length && cat !== 'perso') return null
        return (
          <section key={cat} className="mb-6">
            <h2 className="text-[13px] uppercase tracking-wide text-doux mb-2.5">{titre}</h2>
            {!progs.length && (
              <button type="button" onClick={creer} className="w-full h-14 rounded-2xl border border-dashed border-bord text-accent font-semibold flex items-center justify-center gap-2">
                <IcoPlus taille={18} />Créer mon entraînement
              </button>
            )}
            <div className="flex flex-col gap-2.5">
              {progs.map((p) => {
                const lignes = donnees.lignes.filter((l) => l.programmeId === p.id).sort((a, b) => a.ordre - b.ordre)
                const estOuvert = ouvert === p.id
                return (
                  <div key={p.id} className={`bg-carte rounded-2xl ${estOuvert ? 'ring-2 ring-accent' : ''}`}>
                    <button type="button" onClick={() => setOuvert(estOuvert ? null : p.id)} className="w-full flex items-center justify-between gap-3 p-4 text-left">
                      <span>
                        <span className="block font-titre text-xl font-bold">{p.nom}</span>
                        <span className="block text-[13px] text-doux">{lignes.length} exercices{p.duree ? ` · ${p.duree}` : ''}</span>
                        <Objectif texte={objectifSeance(p.id)} className="mt-1" />
                      </span>
                      <IcoDroite taille={20} className={`text-doux transition-transform ${estOuvert ? 'rotate-90' : ''}`} />
                    </button>
                    {estOuvert && (
                      <div className="px-4 pb-4 flex flex-col gap-3">
                        <div className="text-sm">
                          {lignes.map((l, i) => (
                            <div key={l.id} className={`flex justify-between gap-3 py-1.5 ${i < lignes.length - 1 ? 'border-b border-carte2' : ''}`}>
                              <span>{donnees.exercices.get(l.exerciceId)?.nom}</span>
                              <span className="text-doux shrink-0">{l.seriesCibles} × {l.repsCibles} · repos {dureeLisible(l.reposSecondes)}</span>
                            </div>
                          ))}
                        </div>
                        <div className="flex gap-2.5">
                          <button type="button" onClick={() => lancer(p.id)} className="flex-1 h-13 rounded-xl bg-accent text-[#141414] font-semibold flex items-center justify-center gap-2 py-3.5">
                            <IcoPlay taille={18} />Démarrer
                          </button>
                          <button type="button" onClick={() => nav(`/programmes/${p.id}`)} className="px-5 rounded-xl border border-bord text-clair font-semibold">Modifier</button>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        )
      })}
      <button type="button" onClick={() => lancer(null)} className="w-full h-12 text-doux text-sm">Démarrer une séance libre</button>
      <Feuille ouverte={choixOuvert} onFermer={() => setChoixOuvert(false)} titre="Choisir mon planning">
        <ChoixPlanning actif={planning.id} onChoisir={async (id) => { await choisirPlanning(id); setChoixOuvert(false); setOuvert(null) }} />
      </Feuille>
    </Page>
  )
}
