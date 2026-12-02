import { db, enregistrer, supprimer, nouvelId, dateDuJour, vivants } from './db'
import { synchroBientot } from './sync'
import { suggestionCharge, valeurRecord } from './stats'

// La séance en cours (plan + exercice affiché) est gardée dans localStorage
// pour pouvoir fermer l'appli et la reprendre.
const CLE = 'seanceActive'

export function lireSeanceActive() {
  try { return JSON.parse(localStorage.getItem(CLE)) } catch { return null }
}
export function ecrireSeanceActive(s) {
  if (s) localStorage.setItem(CLE, JSON.stringify(s))
  else localStorage.removeItem(CLE)
  window.dispatchEvent(new Event('seance-active'))
}

export async function demarrerSeance(programmeId) {
  const prog = programmeId ? await db.programmes.get(programmeId) : null
  const lignes = programmeId
    ? vivants(await db.lignes.where('programmeId').equals(programmeId).toArray()).sort((a, b) => a.ordre - b.ordre)
    : []
  const id = nouvelId()
  await enregistrer('seances', {
    id, date: dateDuJour(), programmeId: prog?.id ?? null, nomProgramme: prog?.nom ?? 'Séance libre',
    debut: Date.now(), fin: null, note: '',
  })
  ecrireSeanceActive({
    seanceId: id,
    index: 0,
    plan: lignes.map((l) => ({ exerciceId: l.exerciceId, seriesCibles: l.seriesCibles, repsCibles: l.repsCibles, reposSecondes: l.reposSecondes })),
  })
  synchroBientot()
  return id
}

// Séance hors programme avec un plan déjà prêt (calisthenics, mobilité).
// sansGuidage : pas d'échauffement ni d'étirements guidés (séance de mobilité).
export async function demarrerSeancePlan(nom, plan, { sansGuidage = false } = {}) {
  if (!plan?.length) throw new Error('Séance vide.')
  const id = nouvelId()
  await enregistrer('seances', {
    id, date: dateDuJour(), programmeId: null, nomProgramme: String(nom).slice(0, 100),
    debut: Date.now(), fin: null, note: '',
  })
  ecrireSeanceActive({
    seanceId: id,
    index: 0,
    plan: plan.map((l) => ({ exerciceId: l.exerciceId, seriesCibles: l.seriesCibles, repsCibles: l.repsCibles, reposSecondes: l.reposSecondes })),
    ...(sansGuidage ? { sansGuidage: true } : {}),
  })
  synchroBientot()
  return id
}

export async function terminerSeance() {
  const a = lireSeanceActive()
  if (!a) return null
  const s = await db.seances.get(a.seanceId)
  const nb = await db.series.where('seanceId').equals(a.seanceId).filter((x) => !x.deleted).count()
  if (s && nb === 0) await supprimer('seances', s.id)
  else if (s) await enregistrer('seances', { ...s, fin: Date.now() })
  ecrireSeanceActive(null)
  synchroBientot()
  return nb ? a.seanceId : null
}

// Programme suivant dans la rotation (ex. Haut A -> Bas A -> Haut B -> Bas B).
// planningId : seules les séances principales de ce planning tournent (sans planning : toutes).
export function programmeSuggere(programmes, seances, planningId = null) {
  const principaux = programmes
    .filter((p) => p.categorie === 'principal' && (!planningId || p.planning === planningId || p.planning == null))
    .sort((a, b) => a.ordre - b.ordre)
  if (!principaux.length) return programmes[0] ?? null
  const derniere = [...seances].sort((a, b) => b.debut - a.debut).find((s) => principaux.some((p) => p.id === s.programmeId))
  if (!derniere) return principaux[0]
  const i = principaux.findIndex((p) => p.id === derniere.programmeId)
  return principaux[(i + 1) % principaux.length]
}

const premierNombre = (t, defaut) => {
  const m = String(t ?? '').match(/\d+/)
  return m ? Number(m[0]) : defaut
}

// Nouveau record : la série bat toutes les précédentes de cet exercice (séances
// d'avant et séries déjà faites aujourd'hui). Pas de « record » la toute première fois.
export async function estUnRecord(exerciceId, seanceId, serie) {
  const toutes = vivants(await db.series.where('exerciceId').equals(exerciceId).toArray())
  if (!toutes.some((s) => s.seanceId !== seanceId)) return false
  const v = valeurRecord(serie)
  return v > 0 && v > Math.max(0, ...toutes.map(valeurRecord))
}

// Durée visée en secondes : « 30-45 s » → 30, « 8 min » → 480.
export function dureeCible(texte, defaut = 30) {
  const n = premierNombre(texte, null)
  if (n == null) return defaut
  return /min/i.test(String(texte)) ? n * 60 : n
}

// Valeurs proposées pour la prochaine série : la dernière série faite aujourd'hui,
// sinon la séance précédente (avec +2,5 kg si le haut de la fourchette a été atteint partout),
// sinon le bas de la fourchette.
export async function valeursProposees(exerciceId, seanceId, numero, ligne, type) {
  const toutes = vivants(await db.series.where('exerciceId').equals(exerciceId).toArray())
  const aujourdhui = toutes.filter((s) => s.seanceId === seanceId).sort((a, b) => b.faiteA - a.faiteA)
  if (aujourdhui.length) {
    const d = aujourdhui[0]
    return { poidsKg: d.poidsKg ?? 0, reps: d.reps ?? 0, dureeS: d.dureeS ?? 30, source: { type: 'aujourdhui' } }
  }
  const avant = toutes.filter((s) => s.seanceId !== seanceId).sort((a, b) => b.faiteA - a.faiteA)
  if (avant.length) {
    const derniereSeance = avant[0].seanceId
    const memeSeance = avant.filter((s) => s.seanceId === derniereSeance).sort((a, b) => a.numero - b.numero)
    const date = dateDuJour(new Date(avant[0].faiteA))
    const suggestion = suggestionCharge(memeSeance, ligne, type)
    if (suggestion) {
      return { poidsKg: suggestion.poidsKg, reps: suggestion.reps, dureeS: 30, suggestion, source: { type: 'progression', date } }
    }
    // Même numéro de série que la dernière fois, sinon la dernière série faite ce jour-là.
    const d = memeSeance.find((s) => s.numero === numero) ?? memeSeance[memeSeance.length - 1]
    return { poidsKg: d.poidsKg ?? 0, reps: d.reps ?? 0, dureeS: d.dureeS ?? 30, source: { type: 'derniere', date } }
  }
  return { poidsKg: 0, reps: premierNombre(ligne?.repsCibles, 10), dureeS: dureeCible(ligne?.repsCibles), source: { type: 'aucune' } }
}

// Charges déjà utilisées sur cet exercice (les plus récentes d'abord), pour les choisir d'un appui.
export async function chargesRecentes(exerciceId, max = 4) {
  const series = vivants(await db.series.where('exerciceId').equals(exerciceId).toArray())
    .filter((s) => s.poidsKg > 0)
    .sort((a, b) => b.faiteA - a.faiteA)
  return [...new Set(series.map((s) => s.poidsKg))].slice(0, max).sort((a, b) => a - b)
}

// "Dernière fois" : résumé de la dernière séance pour cet exercice.
export async function derniereFois(exerciceId, seanceId) {
  const avant = vivants(await db.series.where('exerciceId').equals(exerciceId).toArray())
    .filter((s) => s.seanceId !== seanceId)
    .sort((a, b) => b.faiteA - a.faiteA)
  if (!avant.length) return null
  const sid = avant[0].seanceId
  return avant.filter((s) => s.seanceId === sid).sort((a, b) => a.numero - b.numero)
}
