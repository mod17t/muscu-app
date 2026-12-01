import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, vivants, enregistrer, supprimer, nouvelId } from '../lib/db'
import { lireSeanceActive, ecrireSeanceActive, terminerSeance, valeursProposees, derniereFois } from '../lib/seanceActive'
import { useMinuteur, debloquerSon, formatDuree } from '../lib/minuteur'
import { synchroBientot } from '../lib/sync'
import { resumeSerie } from '../lib/stats'
import { Feuille, BoutonPrincipal, BoutonSecondaire, IcoCheck, IcoGauche, IcoDroite, IcoListe, IcoPlus, IcoCroix, IcoVideo } from '../components/ui'
import { techniqueDe, lienVideo } from '../lib/techniques'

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

  const technique = exo ? techniqueDe(exo.id) : null
  const volume = donnees.series.reduce((t, s) => t + (s.poidsKg ?? 0) * (s.reps ?? 0), 0)

  if (minuteur.actif) {
    return (
      <>
        <EcranRepos minuteur={minuteur} exo={exo} technique={technique} onTechnique={() => setFeuille('technique')} />
        {feuille === 'technique' && exo && <FicheTechnique exo={exo} technique={technique} onFermer={() => setFeuille(null)} />}
      </>
    )
  }

  return (
    <div className="min-h-dvh pt-safe px-5 flex flex-col gap-4 pb-44">
      <header className="flex items-center justify-between gap-3 pt-2">
        <button type="button" aria-label="Quitter" onClick={() => nav('/')} className="w-11 h-11 rounded-full bg-carte flex items-center justify-center text-clair">
          <IcoCroix taille={18} />
        </button>
        <div className="flex-1 min-w-0 text-center">
          <p className="text-[12px] text-doux truncate">{donnees.seance.nomProgramme}</p>
          <p className="font-titre text-lg font-semibold tabular-nums leading-tight">{formatDuree(chrono)}</p>
        </div>
        <button type="button" onClick={() => setFeuille('fin')} className="h-11 px-4 rounded-full bg-carte text-[15px] font-semibold text-accent">Terminer</button>
      </header>

      {plan.length > 0 && (
        <div className="flex gap-1" aria-label={`${nbExosFinis} exercices terminés sur ${plan.length}`}>
          {plan.map((l, i) => {
            const part = Math.min(1, faitsParExo(l.exerciceId) / l.seriesCibles)
            return (
              <div key={i} className="flex-1 h-1.5 rounded-full bg-carte2 overflow-hidden">
                <div className={`h-full rounded-full transition-all ${part >= 1 ? 'bg-ok' : 'bg-accent'}`} style={{ width: `${part * 100}%` }} />
              </div>
            )
          })}
        </div>
      )}

      {!ligne ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center py-16">
          <p className="text-clair">Ajoute un exercice pour commencer.</p>
          <BoutonSecondaire onClick={() => setFeuille('ajout')}>Ajouter un exercice</BoutonSecondaire>
        </div>
      ) : (
        <>
          <section className="rounded-3xl p-4 bg-carte bg-[radial-gradient(140%_120%_at_0%_0%,rgba(255,122,26,0.22)_0%,transparent_60%)] border border-white/5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1">
                <button type="button" aria-label="Exercice précédent" disabled={index === 0} onClick={() => maj({ index: index - 1 })}
                  className="w-8 h-8 rounded-full bg-black/30 flex items-center justify-center disabled:opacity-30"><IcoGauche taille={16} /></button>
                <span className="h-8 px-2.5 rounded-full bg-black/30 text-[12px] font-semibold leading-8 text-clair whitespace-nowrap">
                  {plan.length ? `Exercice ${index + 1} / ${plan.length}` : 'Séance libre'}
                </span>
                <button type="button" aria-label="Exercice suivant" disabled={index >= plan.length - 1} onClick={() => maj({ index: index + 1 })}
                  className="w-8 h-8 rounded-full bg-black/30 flex items-center justify-center disabled:opacity-30"><IcoDroite taille={16} /></button>
              </span>
              <button type="button" onClick={() => setFeuille('technique')} aria-label="Voir la technique"
                className="h-8 px-3 rounded-full bg-black/30 text-[13px] font-semibold flex items-center gap-1.5 shrink-0">
                <IcoVideo taille={18} className="text-accent" />Technique
              </button>
            </div>
            <h1 className="font-titre text-[28px] font-bold leading-tight mt-3">{exo?.nom ?? '…'}</h1>
            {exo?.muscle && <p className="text-[13px] font-semibold text-accent-clair mt-0.5">{exo.muscle}</p>}
            <div className="flex flex-wrap gap-1.5 mt-3">
              <Pastille>{ligne.seriesCibles} série{ligne.seriesCibles > 1 ? 's' : ''}</Pastille>
              <Pastille>{ligne.repsCibles}{type === 'duree' || /s$|min/.test(ligne.repsCibles) ? '' : ' reps'}</Pastille>
              {ligne.reposSecondes > 0 && <Pastille>Repos {formatDuree(ligne.reposSecondes)}</Pastille>}
            </div>
            {dernier && <p className="text-[13px] text-accent-clair mt-3">Dernière fois : {dernier.map((s) => resumeSerie(s, type)).join(' · ')}</p>}
            {technique && faites === 0 && <p className="text-[13px] text-clair mt-2 leading-snug"><span className="text-doux">Clé : </span>{technique.etapes[1] ?? technique.etapes[0]}</p>}
          </section>

          <div className="flex flex-col gap-1.5">
            {seriesExo.map((s) => (
              <button key={s.id} type="button" onClick={() => setFeuille({ edition: s })}
                className="flex items-center gap-3 bg-carte rounded-2xl px-3.5 h-11 text-[15px]">
                <span className="w-7 h-7 rounded-full bg-ok/15 text-ok flex items-center justify-center"><IcoCheck taille={16} /></span>
                <span className="text-doux">Série {s.numero}</span>
                <span className="ml-auto font-semibold text-clair">{resumeSerie(s, type)}</span>
              </button>
            ))}
            <div className="flex items-center gap-3 rounded-2xl px-3.5 h-11 text-[15px] font-semibold bg-accent/10 ring-2 ring-accent">
              <span className="w-7 h-7 rounded-full bg-accent text-[#141414] text-[13px] flex items-center justify-center">{numero}</span>
              <span>Série {numero}</span>
              <span className="ml-auto text-accent-clair text-[13px]">{faites >= ligne.seriesCibles ? 'En plus' : 'En cours'}</span>
            </div>
            {Array.from({ length: Math.max(0, ligne.seriesCibles - faites - 1) }, (_, i) => (
              <div key={i} className="flex items-center gap-3 rounded-2xl px-3.5 h-10 text-[14px] text-doux border border-dashed border-bord">
                <span className="w-7 h-7 rounded-full border border-bord text-[12px] flex items-center justify-center">{numero + i + 1}</span>
                <span>Série {numero + i + 1}</span>
              </div>
            ))}
          </div>

          {valeurs.suggestion && (
            <div className="rounded-2xl bg-accent/10 text-accent-clair px-4 py-3 text-sm leading-snug">
              <strong className="font-semibold">+{String(valeurs.suggestion.pas).replace('.', ',')} kg proposé :</strong> tu as fait {valeurs.suggestion.haut} reps sur toutes tes séries la dernière fois.
            </div>
          )}
          <Saisie type={type} valeurs={valeurs} setValeurs={setValeurs} />

          <div className="fixed left-0 right-0 bottom-0 z-20 px-5 pt-3 pb-safe bg-gradient-to-t from-fond via-fond to-transparent">
            <button type="button" onClick={valider}
              className="w-full h-16 rounded-2xl bg-accent text-[#141414] text-[17px] font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform shadow-lg shadow-accent/20">
              <IcoCheck taille={22} />Valider la série
            </button>
            <button type="button" onClick={() => setFeuille('liste')} className="w-full flex items-center justify-center gap-2 text-sm text-doux h-11">
              <IcoListe taille={18} />Tous les exercices{plan.length ? ` · ${nbExosFinis} / ${plan.length}` : ''}
            </button>
          </div>
        </>
      )}

      <Feuille ouverte={feuille === 'liste'} onFermer={() => setFeuille(null)} titre="Exercices de la séance">
        <div className="flex flex-col gap-2">
          {plan.map((l, i) => {
            const f = faitsParExo(l.exerciceId)
            const fini = f >= l.seriesCibles
            return (
              <button key={i} type="button" onClick={() => { maj({ index: i }); setFeuille(null) }}
                className={`flex items-center gap-3 rounded-2xl px-3.5 py-3 text-left ${i === index ? 'ring-2 ring-accent bg-accent/10' : 'bg-carte'}`}>
                <span className={`w-7 h-7 shrink-0 rounded-full text-[12px] font-semibold flex items-center justify-center ${fini ? 'bg-ok/15 text-ok' : 'bg-carte2 text-doux'}`}>
                  {fini ? <IcoCheck taille={15} /> : i + 1}
                </span>
                <span className="min-w-0 flex-1">{exos.get(l.exerciceId)?.nom}</span>
                <span className={`text-sm shrink-0 ${fini ? 'text-ok' : 'text-doux'}`}>{f} / {l.seriesCibles}</span>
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
        <div className="grid grid-cols-2 gap-2 mb-5">
          <Stat valeur={`${Math.round(chrono / 60)} min`} libelle="Durée" />
          <Stat valeur={donnees.series.length} libelle={`série${donnees.series.length > 1 ? 's' : ''}`} />
          <Stat valeur={plan.length ? `${nbExosFinis} / ${plan.length}` : nbExosFinis} libelle="exercices finis" />
          <Stat valeur={`${Math.round(volume).toLocaleString('fr-FR')} kg`} libelle="soulevés au total" />
        </div>
        <div className="flex flex-col gap-3">
          <BoutonPrincipal onClick={terminer}>Terminer</BoutonPrincipal>
          <BoutonSecondaire onClick={() => setFeuille(null)} className="h-12">Continuer la séance</BoutonSecondaire>
        </div>
      </Feuille>

      {feuille === 'technique' && exo && <FicheTechnique exo={exo} technique={technique} onFermer={() => setFeuille(null)} />}

      {feuille?.edition && (
        <EditionSerie serie={feuille.edition} type={exos.get(feuille.edition.exerciceId)?.type} onFermer={() => setFeuille(null)} />
      )}
    </div>
  )
}

const Pastille = ({ children }) => (
  <span className="h-7 px-2.5 rounded-lg bg-black/30 text-[13px] font-semibold leading-7 text-clair">{children}</span>
)

const Stat = ({ valeur, libelle }) => (
  <div className="bg-carte rounded-2xl px-4 py-3" role="group" aria-label={`${valeur} ${libelle}`}>
    <span className="block font-titre text-2xl font-bold tabular-nums">{valeur}</span>
    <span className="block text-[13px] text-doux">{libelle}</span>
  </div>
)

// Démonstration : points clés, erreur à éviter et vidéo.
function FicheTechnique({ exo, technique, onFermer }) {
  return (
    <Feuille ouverte onFermer={onFermer} titre={exo.nom}>
      {exo.muscle && <span className="inline-block h-7 px-2.5 rounded-full bg-accent/15 text-[12px] font-semibold leading-7 text-accent-clair mb-4">{exo.muscle}</span>}
      {technique ? (
        <>
          <h3 className="text-[13px] font-semibold text-doux uppercase tracking-wide mb-2">Les points clés</h3>
          <ol className="flex flex-col gap-2.5 mb-4">
            {technique.etapes.map((e, i) => (
              <li key={i} className="flex gap-3 text-[15px] leading-relaxed">
                <span className="w-6 h-6 mt-0.5 shrink-0 rounded-full bg-accent text-[#141414] text-[12px] font-bold flex items-center justify-center">{i + 1}</span>
                <span>{e}</span>
              </li>
            ))}
          </ol>
          <div className="rounded-2xl bg-[#3A1A1A] text-[#FFB4A8] px-4 py-3 text-sm leading-snug mb-5">
            <strong className="font-semibold">À éviter : </strong>{technique.erreur}
          </div>
        </>
      ) : (
        <p className="text-sm text-clair mb-5">Pas de fiche écrite pour cet exercice, mais tu peux regarder une démonstration en vidéo.</p>
      )}
      <a href={lienVideo(exo)} target="_blank" rel="noopener noreferrer"
        className="h-14 rounded-2xl bg-carte2 font-semibold flex items-center justify-center gap-2">
        <IcoVideo taille={22} className="text-accent" />Voir une démonstration vidéo
      </a>
      <p className="text-xs text-doux text-center mt-2">S’ouvre sur YouTube. Reviens ensuite dans l’appli : ta séance est gardée.</p>
    </Feuille>
  )
}

function Saisie({ type, valeurs, setValeurs }) {
  if (type === 'duree') {
    return <Reglage libelle="Durée (secondes)" valeur={valeurs.dureeS} pas={15} max={36000} aide={formatDuree(valeurs.dureeS)}
      onChange={(v) => setValeurs({ ...valeurs, dureeS: v })} />
  }
  return (
    <div className="flex flex-col gap-2">
      <Reglage libelle={type === 'corps' ? 'Lest (kg)' : 'Poids (kg)'} valeur={valeurs.poidsKg} pas={2.5} max={1000} decimal
        onChange={(v) => setValeurs({ ...valeurs, poidsKg: v })} />
      <Reglage libelle="Répétitions" valeur={valeurs.reps} max={1000} onChange={(v) => setValeurs({ ...valeurs, reps: v })} />
    </div>
  )
}

// Réglage d'une valeur : − / valeur / +, gros boutons faciles au pouce.
function Reglage({ libelle, valeur, onChange, pas = 1, min = 0, max = 100000, decimal = false, aide }) {
  // Entier si la valeur n'est pas décimale (reps, secondes) : la base refuse "8,5 reps".
  const changer = (v) => onChange(Math.min(max, Math.max(min, decimal ? Math.round(v * 100) / 100 : Math.round(v))))
  const bouton = 'w-[52px] h-[52px] shrink-0 rounded-full bg-carte2 text-[28px] leading-none flex items-center justify-center active:scale-90 transition-transform'
  return (
    <div className="bg-carte rounded-2xl px-3 py-2">
      <span className="block text-center text-[12px] text-doux">{libelle}</span>
      <div className="flex items-center gap-2">
        <button type="button" aria-label={`Moins ${pas}`} onClick={() => changer(valeur - pas)} className={bouton}>−</button>
        <input
          aria-label={libelle}
          className="flex-1 min-w-0 bg-transparent text-center font-titre text-[40px] leading-tight font-bold outline-none tabular-nums"
          type="number" inputMode={decimal ? 'decimal' : 'numeric'} step="any"
          value={Number.isFinite(valeur) ? valeur : ''}
          onFocus={(e) => e.target.select()}
          onChange={(e) => { const v = parseFloat(e.target.value.replace(',', '.')); changer(Number.isFinite(v) ? v : 0) }}
        />
        <button type="button" aria-label={`Plus ${pas}`} onClick={() => changer(valeur + pas)} className={bouton}>+</button>
      </div>
      {aide && <span className="block text-center text-[12px] text-doux -mt-1">{aide}</span>}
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

function EcranRepos({ minuteur, exo, technique, onTechnique }) {
  const { restantMs, total, prochaine, ajuster, arreter } = minuteur
  const restant = Math.ceil(restantMs / 1000)
  const fini = restantMs === 0
  const R = 108
  const C = 2 * Math.PI * R
  const part = total ? restantMs / (total * 1000) : 0
  return (
    <div className="min-h-dvh pt-safe pb-safe px-5 flex flex-col items-center gap-5 bg-[radial-gradient(90%_60%_at_50%_30%,rgba(255,122,26,0.14)_0%,transparent_70%)]">
      <div className="self-stretch flex items-center justify-center pt-3">
        <span className="h-9 px-3.5 rounded-full bg-ok/15 text-ok text-sm font-semibold flex items-center gap-2"><IcoCheck taille={18} />Série enregistrée</span>
      </div>
      <div className="relative w-64 h-64 mt-4" role="timer" aria-label={`${formatDuree(restant)} restantes`}>
        <svg width="256" height="256" viewBox="0 0 256 256" aria-hidden="true">
          <defs>
            <linearGradient id="anneau" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={fini ? '#5FD38D' : '#FFB26B'} />
              <stop offset="100%" stopColor={fini ? '#3FB873' : '#FF7A1A'} />
            </linearGradient>
          </defs>
          <circle cx="128" cy="128" r={R} fill="none" stroke="#25282D" strokeWidth="14" />
          <circle cx="128" cy="128" r={R} fill="none" stroke="url(#anneau)" strokeWidth="14" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={C * (1 - part)} transform="rotate(-90 128 128)" style={{ transition: 'stroke-dashoffset 0.25s linear' }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
          <span className="text-[13px] text-doux uppercase tracking-widest">{fini ? 'C’est l’heure' : 'Repos'}</span>
          <span className="font-titre text-[64px] leading-none font-bold tabular-nums">{fini ? 'Go !' : formatDuree(restant)}</span>
          <span className="text-sm text-doux">sur {formatDuree(total)}</span>
        </div>
      </div>
      <div className="flex gap-3">
        <button type="button" onClick={() => ajuster(-15)} className="w-24 h-12 rounded-full bg-carte text-[16px] font-semibold active:scale-95 transition-transform">−15 s</button>
        <button type="button" onClick={() => ajuster(15)} className="w-24 h-12 rounded-full bg-carte text-[16px] font-semibold active:scale-95 transition-transform">+15 s</button>
      </div>
      {prochaine && (
        <div className="self-stretch bg-carte rounded-2xl p-4 flex flex-col gap-1.5 mt-1">
          <span className="text-[12px] text-doux uppercase tracking-wide">Ensuite</span>
          <span className="text-[17px] font-semibold">{prochaine}</span>
          {technique && (
            <button type="button" onClick={onTechnique} className="mt-1 text-left text-[13px] leading-snug text-clair">
              <span className="text-accent font-semibold">Rappel {exo?.nom ? `· ${exo.nom}` : ''} : </span>{technique.erreur}
            </button>
          )}
        </div>
      )}
      <button type="button" onClick={arreter}
        className={`mt-auto w-full h-16 rounded-2xl text-[17px] font-bold active:scale-[0.98] transition-transform ${fini ? 'bg-ok text-[#141414]' : 'bg-accent text-[#141414]'}`}>
        {fini ? 'C’est reparti' : 'Passer le repos'}
      </button>
    </div>
  )
}
