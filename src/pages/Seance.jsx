import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, vivants, enregistrer, supprimer, nouvelId } from '../lib/db'
import { lireSeanceActive, ecrireSeanceActive, terminerSeance, valeursProposees, derniereFois } from '../lib/seanceActive'
import { useMinuteur, debloquerSon, formatDuree } from '../lib/minuteur'
import { synchroBientot } from '../lib/sync'
import { resumeSerie } from '../lib/stats'
import { Compteur, Feuille, BoutonPrincipal, BoutonSecondaire, IcoCheck, IcoGauche, IcoDroite, IcoListe, IcoPlus } from '../components/ui'

// Garde l'écran allumé pendant la séance (si le téléphone le permet).
function useEcranAllume() {
  useEffect(() => {
    let verrou = null
    const demander = async () => {
      try { if (document.visibilityState === 'visible') verrou = await navigator.wakeLock?.request('screen') } catch { /* non supporté */ }
    }
    demander()
    document.addEventListener('visibilitychange', demander)
    return () => { document.removeEventListener('visibilitychange', demander); verrou?.release?.() }
  }, [])
}

function useChrono(debut) {
  const [t, setT] = useState(Date.now())
  useEffect(() => { const id = setInterval(() => setT(Date.now()), 1000); return () => clearInterval(id) }, [])
  return debut ? Math.floor((t - debut) / 1000) : 0
}

export default function Seance() {
  const nav = useNavigate()
  const [active, setActive] = useState(lireSeanceActive)
  const minuteur = useMinuteur()
  useEcranAllume()

  const maj = (changes) => {
    const s = { ...lireSeanceActive(), ...changes }
    ecrireSeanceActive(s)
    setActive(s)
  }

  const donnees = useLiveQuery(async () => {
    if (!active) return null
    const seance = await db.seances.get(active.seanceId)
    const exercices = vivants(await db.exercices.toArray())
    const series = vivants(await db.series.where('seanceId').equals(active.seanceId).toArray())
    return { seance, exercices, series }
  }, [active?.seanceId])

  const plan = active?.plan ?? []
  const index = Math.min(active?.index ?? 0, Math.max(0, plan.length - 1))
  const ligne = plan[index]
  const exos = useMemo(() => new Map((donnees?.exercices ?? []).map((e) => [e.id, e])), [donnees])
  const exo = ligne ? exos.get(ligne.exerciceId) : null
  const seriesExo = (donnees?.series ?? []).filter((s) => ligne && s.exerciceId === ligne.exerciceId).sort((a, b) => a.numero - b.numero)
  const faites = seriesExo.length
  // Numéro de la prochaine série : le plus grand + 1 (une série supprimée ne crée pas de doublon).
  const numero = seriesExo.reduce((m, s) => Math.max(m, s.numero ?? 0), 0) + 1

  const [valeurs, setValeurs] = useState({ poidsKg: 0, reps: 10, dureeS: 30 })
  const [dernier, setDernier] = useState(null)
  const [feuille, setFeuille] = useState(null) // 'liste' | 'ajout' | 'fin' | {edition: serie}
  const enCours = useRef(false) // empêche un double appui sur « Valider la série »

  useEffect(() => {
    if (!ligne || !active) return
    // Si on change d'exercice avant la réponse, l'ancienne réponse est ignorée.
    let annule = false
    valeursProposees(ligne.exerciceId, active.seanceId, numero, ligne, exos.get(ligne.exerciceId)?.type)
      .then((v) => { if (!annule) setValeurs(v) })
    derniereFois(ligne.exerciceId, active.seanceId).then((d) => { if (!annule) setDernier(d) })
    return () => { annule = true }
  }, [ligne?.exerciceId, active?.seanceId, numero, exos.size])

  const chrono = useChrono(donnees?.seance?.debut)

  if (!active) return <Navigate to="/" replace />
  if (!donnees) return <div className="min-h-dvh bg-fond" />
  if (!donnees.seance) { ecrireSeanceActive(null); return <Navigate to="/" replace /> }

  const type = exo?.type ?? 'charge'
  const faitsParExo = (id) => donnees.series.filter((s) => s.exerciceId === id).length
  const nbExosFinis = plan.filter((l) => faitsParExo(l.exerciceId) >= l.seriesCibles).length

  const valider = async () => {
    debloquerSon()
    if (!ligne || enCours.current) return
    enCours.current = true
    try {
      await validerSerie()
    } finally {
      enCours.current = false
    }
  }

  const validerSerie = async () => {
    await enregistrer('series', {
      id: nouvelId(), seanceId: active.seanceId, exerciceId: ligne.exerciceId, numero,
      poidsKg: type === 'duree' ? null : valeurs.poidsKg, reps: type === 'duree' ? null : valeurs.reps,
      dureeS: type === 'duree' ? valeurs.dureeS : null, faiteA: Date.now(),
    })
    synchroBientot()
    const resume = resumeSerie(valeurs, type)
    if (faites + 1 < ligne.seriesCibles) {
      minuteur.demarrer(ligne.reposSecondes, `Série ${numero + 1} · ${resume}`)
    } else if (index < plan.length - 1) {
      const suivant = exos.get(plan[index + 1].exerciceId)
      maj({ index: index + 1 })
      minuteur.demarrer(ligne.reposSecondes, suivant?.nom ?? 'Exercice suivant')
    } else {
      setFeuille('fin')
    }
  }

  const terminer = async () => {
    minuteur.arreter()
    const id = await terminerSeance()
    nav(id ? `/historique/${id}` : '/', { replace: true })
  }

  const ajouterExercice = (exerciceId) => {
    const nouveauPlan = [...plan, { exerciceId, seriesCibles: 3, repsCibles: '8-12', reposSecondes: 90 }]
    maj({ plan: nouveauPlan, index: nouveauPlan.length - 1 })
    setFeuille(null)
  }

  if (minuteur.actif) return <EcranRepos minuteur={minuteur} />

  return (
    <div className="min-h-dvh pt-safe pb-safe px-5 flex flex-col gap-4">
      <div className="flex items-center justify-between pt-2">
        <button type="button" onClick={() => nav('/')} className="text-[15px] text-doux py-2.5">Quitter</button>
        <span className="font-titre text-lg font-medium tabular-nums">{formatDuree(chrono)}</span>
        <button type="button" onClick={() => setFeuille('fin')} className="text-[15px] font-semibold text-accent py-2.5">Terminer</button>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-[13px] text-doux">
          {plan.length ? `Exercice ${index + 1} / ${plan.length}` : 'Séance libre'} · {donnees.seance.nomProgramme}
        </span>
        <div className="h-1.5 bg-carte2 rounded-full">
          <div className="h-1.5 bg-accent rounded-full transition-all" style={{ width: `${plan.length ? (nbExosFinis / plan.length) * 100 : 0}%` }} />
        </div>
      </div>

      {!ligne ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
          <p className="text-clair">Ajoute un exercice pour commencer.</p>
          <BoutonSecondaire onClick={() => setFeuille('ajout')}>Ajouter un exercice</BoutonSecondaire>
        </div>
      ) : (
        <>
          <div className="flex items-start gap-2">
            <button type="button" aria-label="Exercice précédent" disabled={index === 0} onClick={() => maj({ index: index - 1 })}
              className="w-11 h-11 shrink-0 rounded-xl bg-carte flex items-center justify-center disabled:opacity-30"><IcoGauche taille={20} /></button>
            <div className="flex-1 min-w-0 text-center">
              <h1 className="font-titre text-2xl font-bold leading-tight">{exo?.nom ?? '…'}</h1>
              <p className="text-sm text-doux mt-1">Objectif {ligne.seriesCibles} × {ligne.repsCibles} · repos {formatDuree(ligne.reposSecondes)}</p>
              {dernier && <p className="text-sm text-accent-clair mt-0.5">Dernière fois : {dernier.map((s) => resumeSerie(s, type)).join(' · ')}</p>}
            </div>
            <button type="button" aria-label="Exercice suivant" disabled={index >= plan.length - 1} onClick={() => maj({ index: index + 1 })}
              className="w-11 h-11 shrink-0 rounded-xl bg-carte flex items-center justify-center disabled:opacity-30"><IcoDroite taille={20} /></button>
          </div>

          <div className="flex flex-col gap-2">
            {seriesExo.map((s) => (
              <button key={s.id} type="button" onClick={() => setFeuille({ edition: s })}
                className="flex items-center justify-between bg-carte rounded-xl px-4 py-2.5 text-[15px] text-doux">
                <span>Série {s.numero}</span><span className="text-clair">{resumeSerie(s, type)}</span><IcoCheck taille={20} className="text-ok" />
              </button>
            ))}
            <div className="flex items-center justify-between border-2 border-accent rounded-xl px-4 py-2 text-[15px] font-semibold">
              <span>Série {numero}</span><span className="text-accent-clair">{faites >= ligne.seriesCibles ? 'En plus' : 'En cours'}</span>
            </div>
            {Array.from({ length: Math.max(0, ligne.seriesCibles - faites - 1) }, (_, i) => (
              <div key={i} className="flex items-center justify-between border border-dashed border-bord rounded-xl px-4 py-2.5 text-[15px] text-doux">
                <span>Série {numero + i + 1}</span><span>À faire</span>
              </div>
            ))}
          </div>

          {valeurs.suggestion && (
            <div className="rounded-xl bg-[#3A2412] text-accent-clair px-4 py-2.5 text-sm leading-snug">
              <strong className="font-semibold">+{String(valeurs.suggestion.pas).replace('.', ',')} kg proposé :</strong> tu as fait {valeurs.suggestion.haut} reps sur toutes tes séries la dernière fois.
            </div>
          )}
          <Saisie type={type} valeurs={valeurs} setValeurs={setValeurs} />

          <div className="mt-auto flex flex-col gap-2.5 pt-2">
            <BoutonPrincipal onClick={valider}>Valider la série</BoutonPrincipal>
            <button type="button" onClick={() => setFeuille('liste')} className="flex items-center justify-center gap-2 text-sm text-doux py-2">
              <IcoListe taille={18} />Tous les exercices
            </button>
          </div>
        </>
      )}

      <Feuille ouverte={feuille === 'liste'} onFermer={() => setFeuille(null)} titre="Exercices de la séance">
        <div className="flex flex-col gap-2">
          {plan.map((l, i) => {
            const f = faitsParExo(l.exerciceId)
            return (
              <button key={i} type="button" onClick={() => { maj({ index: i }); setFeuille(null) }}
                className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-left ${i === index ? 'border-2 border-accent' : 'bg-carte'}`}>
                <span className="min-w-0">{exos.get(l.exerciceId)?.nom}</span>
                <span className={`text-sm shrink-0 ${f >= l.seriesCibles ? 'text-ok' : 'text-doux'}`}>{f} / {l.seriesCibles}</span>
              </button>
            )
          })}
          <button type="button" onClick={() => setFeuille('ajout')} className="mt-2 flex items-center justify-center gap-2 h-12 rounded-xl border border-bord text-clair font-semibold">
            <IcoPlus taille={18} />Ajouter un exercice
          </button>
        </div>
      </Feuille>

      <Feuille ouverte={feuille === 'ajout'} onFermer={() => setFeuille(null)} titre="Ajouter un exercice">
        <ChoixExercice exercices={donnees.exercices} onChoisir={ajouterExercice} />
      </Feuille>

      <Feuille ouverte={feuille === 'fin'} onFermer={() => setFeuille(null)} titre="Terminer la séance ?">
        <p className="text-clair mb-5">{donnees.series.length} séries enregistrées en {Math.round(chrono / 60)} min.</p>
        <div className="flex flex-col gap-3">
          <BoutonPrincipal onClick={terminer}>Terminer</BoutonPrincipal>
          <BoutonSecondaire onClick={() => setFeuille(null)} className="h-12">Continuer la séance</BoutonSecondaire>
        </div>
      </Feuille>

      {feuille?.edition && (
        <EditionSerie serie={feuille.edition} type={exos.get(feuille.edition.exerciceId)?.type} onFermer={() => setFeuille(null)} />
      )}
    </div>
  )
}

function Saisie({ type, valeurs, setValeurs }) {
  if (type === 'duree') {
    return <Compteur libelle="Durée (secondes)" valeur={valeurs.dureeS} pas={5} max={36000} onChange={(v) => setValeurs({ ...valeurs, dureeS: v })} />
  }
  return (
    <div className="grid grid-cols-2 gap-3">
      <Compteur libelle={type === 'corps' ? 'Lest (kg)' : 'Poids (kg)'} valeur={valeurs.poidsKg} pas={2.5} max={1000} decimal
        onChange={(v) => setValeurs({ ...valeurs, poidsKg: v })} />
      <Compteur libelle="Répétitions" valeur={valeurs.reps} max={1000} onChange={(v) => setValeurs({ ...valeurs, reps: v })} />
    </div>
  )
}

function EditionSerie({ serie, type = 'charge', onFermer }) {
  const [v, setV] = useState({ poidsKg: serie.poidsKg ?? 0, reps: serie.reps ?? 0, dureeS: serie.dureeS ?? 30 })
  const sauver = async () => {
    await enregistrer('series', { ...serie, ...(type === 'duree' ? { dureeS: v.dureeS } : { poidsKg: v.poidsKg, reps: v.reps }) })
    synchroBientot(); onFermer()
  }
  const effacer = async () => { await supprimer('series', serie.id); synchroBientot(); onFermer() }
  return (
    <Feuille ouverte onFermer={onFermer} titre={`Modifier la série ${serie.numero}`}>
      <div className="flex flex-col gap-4">
        <Saisie type={type} valeurs={v} setValeurs={setV} />
        <BoutonPrincipal onClick={sauver}>Enregistrer</BoutonPrincipal>
        <button type="button" onClick={effacer} className="h-12 text-[#FF8A80] font-semibold">Supprimer la série</button>
      </div>
    </Feuille>
  )
}

export function ChoixExercice({ exercices, onChoisir }) {
  const [filtre, setFiltre] = useState('')
  const [nouveau, setNouveau] = useState(null)
  const liste = exercices.filter((e) => !e.deleted && e.nom.toLowerCase().includes(filtre.toLowerCase()))
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))

  const creer = async () => {
    if (!nouveau.nom.trim()) return
    const id = nouvelId()
    await enregistrer('exercices', { id, nom: nouveau.nom.trim(), muscle: nouveau.muscle.trim(), type: nouveau.type })
    synchroBientot()
    onChoisir(id)
  }

  if (nouveau) {
    return (
      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1.5 text-sm text-doux">Nom
          <input autoFocus maxLength={100} className="h-12 rounded-xl bg-carte px-4 text-texte text-base outline-none" value={nouveau.nom} onChange={(e) => setNouveau({ ...nouveau, nom: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm text-doux">Muscle
          <input maxLength={60} className="h-12 rounded-xl bg-carte px-4 text-texte text-base outline-none" value={nouveau.muscle} onChange={(e) => setNouveau({ ...nouveau, muscle: e.target.value })} />
        </label>
        <div className="flex flex-col gap-1.5 text-sm text-doux">Type
          <div className="grid grid-cols-3 gap-2">
            {[['charge', 'Avec poids'], ['corps', 'Poids du corps'], ['duree', 'Durée']].map(([t, l]) => (
              <button key={t} type="button" onClick={() => setNouveau({ ...nouveau, type: t })}
                className={`h-11 rounded-xl text-[13px] font-semibold ${nouveau.type === t ? 'bg-accent text-[#141414]' : 'border border-bord text-clair'}`}>{l}</button>
            ))}
          </div>
        </div>
        <BoutonPrincipal onClick={creer} disabled={!nouveau.nom.trim()}>Créer et ajouter</BoutonPrincipal>
        <button type="button" onClick={() => setNouveau(null)} className="h-11 text-doux">Annuler</button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <input placeholder="Rechercher…" maxLength={100} className="h-12 rounded-xl bg-carte px-4 text-base outline-none placeholder:text-doux" value={filtre} onChange={(e) => setFiltre(e.target.value)} />
      <button type="button" onClick={() => setNouveau({ nom: filtre, muscle: '', type: 'charge' })}
        className="flex items-center gap-2 h-12 px-4 rounded-xl border border-dashed border-bord text-accent font-semibold"><IcoPlus taille={18} />Nouvel exercice</button>
      {liste.map((e) => (
        <button key={e.id} type="button" onClick={() => onChoisir(e.id)} className="flex items-center justify-between gap-3 bg-carte rounded-xl px-4 py-3 text-left">
          <span>{e.nom}</span><span className="text-xs text-doux shrink-0">{e.muscle}</span>
        </button>
      ))}
    </div>
  )
}

function EcranRepos({ minuteur }) {
  const { restantMs, total, prochaine, ajuster, arreter } = minuteur
  const restant = Math.ceil(restantMs / 1000)
  const fini = restantMs === 0
  const C = 2 * Math.PI * 102
  const part = total ? restantMs / (total * 1000) : 0
  return (
    <div className="min-h-dvh pt-safe pb-safe px-5 flex flex-col items-center gap-5">
      <div className="self-stretch flex items-center justify-between pt-2">
        <span className="w-14" />
        <span className="text-[15px] text-doux py-2.5">Repos</span>
        <span className="w-14" />
      </div>
      <div className="self-stretch rounded-2xl bg-[#12301F] text-[#8FE3B0] px-4 py-3 flex items-center gap-2.5">
        <IcoCheck taille={20} />Série enregistrée
      </div>
      <div className="relative w-60 h-60 mt-2" role="timer" aria-label={`${formatDuree(restant)} restantes`}>
        <svg width="240" height="240" viewBox="0 0 240 240" aria-hidden="true">
          <circle cx="120" cy="120" r="102" fill="none" stroke="#25282D" strokeWidth="16" />
          <circle cx="120" cy="120" r="102" fill="none" stroke={fini ? '#5FD38D' : '#FF7A1A'} strokeWidth="16" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={C * (1 - part)} transform="rotate(-90 120 120)" style={{ transition: 'stroke-dashoffset 0.25s linear' }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
          <span className="font-titre text-6xl font-bold tabular-nums">{fini ? 'Go !' : formatDuree(restant)}</span>
          <span className="text-sm text-doux">sur {formatDuree(total)}</span>
        </div>
      </div>
      <div className="flex gap-3">
        <button type="button" onClick={() => ajuster(-15)} className="w-24 h-14 rounded-2xl bg-carte text-[17px] font-semibold">−15 s</button>
        <button type="button" onClick={() => ajuster(15)} className="w-24 h-14 rounded-2xl bg-carte text-[17px] font-semibold">+15 s</button>
      </div>
      {prochaine && (
        <div className="self-stretch bg-carte rounded-2xl p-4 flex flex-col gap-1">
          <span className="text-[13px] text-doux">Ensuite</span>
          <span className="text-[17px] font-semibold">{prochaine}</span>
        </div>
      )}
      <BoutonPrincipal className="mt-auto" onClick={arreter}>{fini ? 'C’est reparti' : 'Passer le repos'}</BoutonPrincipal>
    </div>
  )
}
