import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, vivants, dateDuJour } from '../lib/db'
import { demarrerSeance, lireSeanceActive, programmeSuggere } from '../lib/seanceActive'
import { statutDuJour, joursDeLaSemaine, dateLisible } from '../lib/stats'
import { Page, Carte, IcoPlay, IcoReglages, IcoInfo, Objectif } from '../components/ui'
import ChoixPlanning from '../components/ChoixPlanning'
import { PLANNINGS, lirePlanningActif, choisirPlanning, programmeDuPlanning, objectifSeance } from '../lib/programmeDefaut'

const STYLE_JOUR = {
  PRESENT: 'bg-accent text-[#141414] font-semibold',
  ABSENT: 'bg-bord text-texte',
  REPOS: 'border border-repos text-[#CFE5FF]',
  MALADE: 'border border-dashed border-clair text-clair',
}

export default function Accueil() {
  const nav = useNavigate()
  const [active, setActive] = useState(lireSeanceActive)
  useEffect(() => {
    const maj = () => setActive(lireSeanceActive())
    window.addEventListener('seance-active', maj)
    return () => window.removeEventListener('seance-active', maj)
  }, [])

  const donnees = useLiveQuery(async () => {
    const programmes = vivants(await db.programmes.toArray())
    const seances = vivants(await db.seances.toArray())
    const presences = vivants(await db.presences.toArray())
    const lignes = vivants(await db.lignes.toArray())
    const pesees = vivants(await db.pesees.toArray()).sort((a, b) => b.date.localeCompare(a.date))
    const planningActif = await lirePlanningActif()
    return { programmes, seances, presences, lignes, dernierePesee: pesees[0] ?? null, planningActif }
  }, [])

  const nomsExos = useNomsExercices()
  if (!donnees) return <Page />
  const { programmes, seances, presences, lignes, dernierePesee, planningActif } = donnees

  // Premier lancement : on choisit son planning avant tout.
  if (!planningActif) {
    return (
      <Page>
        <header className="pt-3 pb-5">
          <p className="text-sm text-doux">Bienvenue</p>
          <h1 className="font-titre text-3xl font-bold">Choisis ton planning</h1>
        </header>
        <ChoixPlanning actif={null} onChoisir={(id) => choisirPlanning(id)} />
      </Page>
    )
  }

  const planning = PLANNINGS[planningActif]
  const suggere = programmeSuggere(programmes, seances, planningActif)
  const lignesSuggere = lignes.filter((l) => l.programmeId === suggere?.id).sort((a, b) => a.ordre - b.ordre)

  const auj = dateDuJour()
  const dates = new Set(seances.map((s) => s.date))
  const parDate = new Map(presences.map((p) => [p.date, p]))
  const semaine = joursDeLaSemaine()
  const mois = auj.slice(0, 7)
  const nbMois = new Set(seances.filter((s) => s.date.startsWith(mois)).map((s) => s.date)).size
  const derniere = [...seances].filter((s) => s.fin).sort((a, b) => b.debut - a.debut)[0]
  const joursSansPesee = dernierePesee ? Math.floor((new Date(auj) - new Date(dernierePesee.date)) / 86400000) : null
  // Rappel de pesée seulement pour un planning avec un objectif de poids.
  const rappelPesee = Boolean(planning.objectifPoids) && (joursSansPesee === null || joursSansPesee >= 7)
  const faitesSemaine = new Set(seances.filter((s) => {
    const p = programmes.find((x) => x.id === s.programmeId)
    return semaine.includes(s.date) && p?.categorie === 'principal' && programmeDuPlanning(p, planningActif)
  }).map((s) => s.programmeId)).size

  const lancer = async (id) => {
    await demarrerSeance(id)
    nav('/seance')
  }

  return (
    <Page>
      <header className="flex items-start justify-between pt-3 pb-5">
        <div>
          <p className="text-sm text-doux">{dateLisible(auj, true)}</p>
          <h1 className="font-titre text-3xl font-bold">{active ? 'Séance en cours' : 'Séance du jour'}</h1>
        </div>
        <Link to="/reglages" aria-label="Réglages" className="w-11 h-11 rounded-xl bg-carte flex items-center justify-center text-clair"><IcoReglages taille={22} /></Link>
      </header>

      {active ? (
        <Carte className="flex flex-col gap-3.5 p-5 border-2 border-accent">
          <p className="text-clair">Ta séance est toujours ouverte.</p>
          <Link to="/seance" className="h-16 rounded-2xl bg-accent text-[#141414] text-lg font-semibold flex items-center justify-center gap-2.5"><IcoPlay taille={22} />Reprendre la séance</Link>
        </Carte>
      ) : suggere ? (
        <Carte className="flex flex-col gap-3.5 p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-titre text-2xl font-bold">{suggere.nom}</span>
            {suggere.categorie === 'principal' && (
              <span className="text-xs text-accent-clair bg-[#3A2412] px-2.5 py-1 rounded-full whitespace-nowrap">Séance {Math.min(faitesSemaine + 1, planning.jours)} / {planning.jours}</span>
            )}
          </div>
          <p className="text-sm text-doux">{planning.nom} · {lignesSuggere.length} exercices{suggere.duree ? ` · ${suggere.duree}` : ''}</p>
          <Objectif texte={objectifSeance(suggere.id)} />
          <ApercuExercices noms={lignesSuggere.map((l) => nomsExos.get(l.exerciceId)).filter(Boolean)} />
          <button type="button" onClick={() => lancer(suggere.id)} className="h-16 rounded-2xl bg-accent text-[#141414] text-lg font-semibold flex items-center justify-center gap-2.5">
            <IcoPlay taille={22} />Démarrer la séance
          </button>
          <Link to="/programmes" className="self-center text-sm text-doux py-1.5">Choisir une autre séance</Link>
        </Carte>
      ) : null}

      {!active && !seances.some((x) => x.fin) && <PremiersPas />}
      {planning.conseil && <Conseil texte={planning.conseil} />}

      <section className="mt-6">
        <div className="flex items-baseline justify-between mb-2.5">
          <h2 className="font-semibold">Cette semaine</h2>
          <Link to="/calendrier" className="text-[13px] text-accent">Calendrier</Link>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {semaine.map((d, i) => {
            const { statut } = statutDuJour(d, parDate, dates)
            const style = statut ? STYLE_JOUR[statut] : d === auj ? 'border-2 border-accent font-semibold' : 'bg-carte text-doux'
            return (
              <div key={d} className="flex flex-col items-center gap-1.5">
                <span className="text-xs text-doux">{'LMMJVSD'[i]}</span>
                <span className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm ${style}`}>{Number(d.slice(8))}</span>
              </div>
            )
          })}
        </div>
      </section>

      {rappelPesee && (
        <Link to="/progres?vue=poids" className="mt-5 flex items-center justify-between gap-3 bg-carte rounded-2xl px-4 py-3.5">
          <span>
            <span className="block font-semibold">Pesée de la semaine</span>
            <span className="block text-[13px] text-doux">{joursSansPesee === null ? 'Note ton poids pour suivre ta prise de masse' : `Dernière pesée il y a ${joursSansPesee} jours`}</span>
          </span>
          <span className="text-accent text-sm font-semibold shrink-0">Me peser</span>
        </Link>
      )}

      <section className="mt-6 grid grid-cols-2 gap-3">
        <Carte className="flex flex-col gap-1">
          <span className="text-[13px] text-doux">Séances ce mois</span>
          <span className="font-titre text-3xl font-bold">{nbMois}</span>
        </Carte>
        <Link to={derniere ? `/historique/${derniere.id}` : '/historique'} className="bg-carte rounded-2xl p-4 flex flex-col gap-1">
          <span className="text-[13px] text-doux">Dernière séance</span>
          {derniere ? (
            <>
              <span className="font-semibold">{derniere.nomProgramme}</span>
              <span className="text-[13px] text-doux">{dateLisible(derniere.date)} · {Math.round((derniere.fin - derniere.debut) / 60000)} min</span>
            </>
          ) : <span className="text-sm text-clair">Aucune pour l'instant</span>}
        </Link>
      </section>

      <Link to="/historique" className="mt-3 block text-center text-sm text-doux py-2">Tout l'historique</Link>
    </Page>
  )
}

function useNomsExercices() {
  const exos = useLiveQuery(() => db.exercices.toArray(), []) ?? []
  return new Map(exos.map((e) => [e.id, e.nom]))
}

// Les premiers exercices en pastilles (plus lisible qu'une longue phrase).
function ApercuExercices({ noms }) {
  const visibles = noms.slice(0, 4)
  const reste = noms.length - visibles.length
  return (
    <div className="flex flex-wrap gap-1.5">
      {visibles.map((n) => (
        <span key={n} className="h-7 px-2.5 rounded-lg bg-carte2 text-[12px] font-medium leading-7 text-clair truncate max-w-full">{n.replace(/\s*\(.*?\)/g, '')}</span>
      ))}
      {reste > 0 && <span className="h-7 px-2.5 rounded-lg bg-carte2 text-[12px] font-semibold leading-7 text-doux">+{reste}</span>}
    </div>
  )
}

// Tant qu'aucune séance n'est terminée : comment ça marche, en 3 étapes.
function PremiersPas() {
  const etapes = [
    ['Démarre', 'Touche « Démarrer la séance » : l’appli te montre l’exercice et la charge à mettre.'],
    ['Valide', 'Après chaque série, touche « Valider la série ». Le repos se lance tout seul.'],
    ['Termine', 'À la fin, touche « Terminer » : tout est enregistré, ta présence aussi.'],
  ]
  return (
    <section className="mt-4 bg-carte rounded-2xl p-4">
      <h2 className="font-semibold mb-3">Comment ça marche</h2>
      <ol className="flex flex-col gap-3">
        {etapes.map(([titre, texte], i) => (
          <li key={titre} className="flex gap-3">
            <span className="w-7 h-7 shrink-0 rounded-full bg-accent text-[#141414] text-[13px] font-bold flex items-center justify-center">{i + 1}</span>
            <span className="text-sm leading-snug"><strong className="font-semibold">{titre}.</strong> <span className="text-clair">{texte}</span></span>
          </li>
        ))}
      </ol>
    </section>
  )
}

// Conseil du planning : 2 lignes, à déplier si on veut tout lire.
function Conseil({ texte }) {
  const [ouvert, setOuvert] = useState(false)
  return (
    <button type="button" onClick={() => setOuvert(!ouvert)} aria-expanded={ouvert}
      className="mt-3 w-full text-left flex gap-2.5 rounded-2xl bg-carte/60 border border-carte2 px-3.5 py-3">
      <IcoInfo taille={18} className="text-accent shrink-0 mt-0.5" />
      <span className="flex-1 min-w-0">
        <span className={`text-[13px] text-clair leading-relaxed ${ouvert ? 'block' : 'line-clamp-2'}`}>{texte}</span>
        <span className="block text-[12px] font-semibold text-accent mt-1">{ouvert ? 'Réduire' : 'Lire le conseil'}</span>
      </span>
    </button>
  )
}
