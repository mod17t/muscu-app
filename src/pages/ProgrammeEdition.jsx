import { useEffect, useState } from 'react'
import { dureeLisible } from '../lib/stats'
import { useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, vivants, enregistrer, supprimer, nouvelId } from '../lib/db'
import { synchroBientot } from '../lib/sync'
import { Page, Retour, Carte, Feuille, BoutonPrincipal, IcoHaut, IcoBas, IcoCorbeille, IcoPlus, Objectif } from '../components/ui'
import { objectifSeance } from '../lib/programmeDefaut'
import { ChoixExercice } from './Seance'

const CATEGORIES = [['principal', 'Programme'], ['bonus', 'Bonus'], ['perso', 'Perso']]

export default function ProgrammeEdition() {
  const { id } = useParams()
  const nav = useNavigate()
  const [ajout, setAjout] = useState(false)

  const donnees = useLiveQuery(async () => ({
    programme: await db.programmes.get(id),
    lignes: vivants(await db.lignes.where('programmeId').equals(id).toArray()).sort((a, b) => a.ordre - b.ordre),
    exercices: vivants(await db.exercices.toArray()),
  }), [id])

  const [nom, setNom] = useState('')
  const [duree, setDuree] = useState('')
  useEffect(() => {
    if (donnees?.programme) { setNom(donnees.programme.nom); setDuree(donnees.programme.duree ?? '') }
  }, [donnees?.programme?.id])

  if (!donnees) return <Page onglets={false} />
  if (!donnees.programme || donnees.programme.deleted) return <Page onglets={false}><Retour vers="/programmes" /><p className="text-clair mt-4">Programme introuvable.</p></Page>

  const { programme, lignes, exercices } = donnees
  const exoParId = new Map(exercices.map((e) => [e.id, e]))

  const majProgramme = async (changes) => { await enregistrer('programmes', { ...programme, ...changes }); synchroBientot() }
  const majLigne = async (l, changes) => { await enregistrer('lignes', { ...l, ...changes }); synchroBientot() }

  const deplacer = async (i, d) => {
    const a = lignes[i], b = lignes[i + d]
    if (!b) return
    await enregistrer('lignes', { ...a, ordre: b.ordre })
    await enregistrer('lignes', { ...b, ordre: a.ordre })
    synchroBientot()
  }

  const ajouter = async (exerciceId) => {
    const ordre = (lignes[lignes.length - 1]?.ordre ?? 0) + 1
    await enregistrer('lignes', { id: nouvelId(), programmeId: id, exerciceId, ordre, seriesCibles: 3, repsCibles: '8-12', reposSecondes: 90 })
    synchroBientot()
    setAjout(false)
  }

  const supprimerProgramme = async () => {
    if (!window.confirm(`Supprimer « ${programme.nom} » ? Tes séances déjà faites restent dans l'historique.`)) return
    for (const l of lignes) await supprimer('lignes', l.id)
    await supprimer('programmes', id)
    synchroBientot()
    nav('/programmes', { replace: true })
  }

  return (
    <Page onglets={false}>
      <div className="pt-2"><Retour vers="/programmes" libelle="Programmes" /></div>

      <div className="flex flex-col gap-3 mt-2">
        <input aria-label="Nom de l'entraînement" maxLength={100} value={nom} onChange={(e) => setNom(e.target.value)} onBlur={() => nom.trim() && nom !== programme.nom && majProgramme({ nom: nom.trim() })}
          className="bg-transparent font-titre text-3xl font-bold outline-none border-b border-carte2 focus:border-accent pb-1" />
        <Objectif texte={objectifSeance(programme.id)} />
        <input aria-label="Durée indicative" maxLength={40} placeholder="Durée indicative (ex. ≈ 60 min)" value={duree} onChange={(e) => setDuree(e.target.value)} onBlur={() => duree !== (programme.duree ?? '') && majProgramme({ duree })}
          className="bg-transparent text-sm text-clair outline-none placeholder:text-doux" />
        <div className="grid grid-cols-3 gap-1.5">
          {CATEGORIES.map(([c, l]) => (
            <button key={c} type="button" onClick={() => majProgramme({ categorie: c })}
              className={`h-10 rounded-xl text-[13px] font-semibold ${(programme.categorie ?? 'perso') === c ? 'bg-carte2 text-texte' : 'text-doux border border-carte2'}`}>{l}</button>
          ))}
        </div>
        <p className="text-xs text-doux">Les séances « Programme » tournent dans l'ordre sur l'accueil.</p>
      </div>

      <div className="flex flex-col gap-2.5 mt-5">
        {lignes.map((l, i) => (
          <Carte key={l.id} className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <span className="font-semibold leading-snug">{exoParId.get(l.exerciceId)?.nom ?? 'Exercice supprimé'}</span>
              <div className="flex gap-1 shrink-0">
                <button type="button" aria-label="Monter" disabled={i === 0} onClick={() => deplacer(i, -1)} className="w-9 h-9 rounded-lg bg-carte2 flex items-center justify-center disabled:opacity-30"><IcoHaut taille={18} /></button>
                <button type="button" aria-label="Descendre" disabled={i === lignes.length - 1} onClick={() => deplacer(i, 1)} className="w-9 h-9 rounded-lg bg-carte2 flex items-center justify-center disabled:opacity-30"><IcoBas taille={18} /></button>
                <button type="button" aria-label="Retirer" onClick={async () => { await supprimer('lignes', l.id); synchroBientot() }} className="w-9 h-9 rounded-lg bg-carte2 flex items-center justify-center text-[#FF8A80]"><IcoCorbeille taille={18} /></button>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <ChampNombre libelle="Séries" valeur={l.seriesCibles} onValider={(v) => majLigne(l, { seriesCibles: Math.min(50, Math.max(1, v)) })} />
              <ChampTexte libelle="Reps" valeur={l.repsCibles} onValider={(v) => majLigne(l, { repsCibles: v })} />
              <ChampRepos valeur={l.reposSecondes} onValider={(v) => majLigne(l, { reposSecondes: v })} />
            </div>
          </Carte>
        ))}
        <button type="button" onClick={() => setAjout(true)} className="h-14 rounded-2xl border border-dashed border-bord text-accent font-semibold flex items-center justify-center gap-2">
          <IcoPlus taille={18} />Ajouter un exercice
        </button>
      </div>

      <BoutonPrincipal className="mt-6" onClick={() => nav('/programmes')}>Terminé</BoutonPrincipal>
      <button type="button" onClick={supprimerProgramme} className="w-full h-12 mt-2 text-[#FF8A80] font-semibold">Supprimer cet entraînement</button>

      <Feuille ouverte={ajout} onFermer={() => setAjout(false)} titre="Ajouter un exercice">
        <ChoixExercice exercices={exercices} onChoisir={ajouter} />
      </Feuille>
    </Page>
  )
}

function ChampNombre({ libelle, valeur, onValider }) {
  const [v, setV] = useState(String(valeur))
  useEffect(() => setV(String(valeur)), [valeur])
  return (
    <label className="flex flex-col gap-1 text-xs text-doux">{libelle}
      <input type="number" inputMode="numeric" value={v} onChange={(e) => setV(e.target.value)} onFocus={(e) => e.target.select()}
        onBlur={() => { const n = parseInt(v, 10); if (Number.isFinite(n) && n !== valeur) onValider(n); else setV(String(valeur)) }}
        className="h-11 rounded-xl bg-carte2 px-3 text-base text-texte outline-none text-center" />
    </label>
  )
}

// Repos : liste de durées lisibles (roue de choix sur iPhone) plutôt qu'un nombre de secondes.
const REPOS = [0, 15, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300]
function ChampRepos({ valeur, onValider }) {
  const options = REPOS.includes(valeur) ? REPOS : [...REPOS, valeur].sort((a, b) => a - b)
  return (
    <label className="flex flex-col gap-1 text-xs text-doux">Repos
      <select value={valeur} onChange={(e) => onValider(Math.min(3600, Math.max(0, parseInt(e.target.value, 10) || 0)))}
        className="h-11 rounded-xl bg-carte2 px-2 text-[15px] text-texte outline-none text-center appearance-none">
        {options.map((s) => <option key={s} value={s}>{s === 0 ? 'Aucun' : dureeLisible(s)}</option>)}
      </select>
    </label>
  )
}

function ChampTexte({ libelle, valeur, onValider }) {
  const [v, setV] = useState(valeur ?? '')
  useEffect(() => setV(valeur ?? ''), [valeur])
  return (
    <label className="flex flex-col gap-1 text-xs text-doux">{libelle}
      <input value={v} maxLength={30} onChange={(e) => setV(e.target.value)} onBlur={() => v.trim() && v !== valeur && onValider(v.trim())}
        className="h-11 rounded-xl bg-carte2 px-3 text-base text-texte outline-none text-center" />
    </label>
  )
}
