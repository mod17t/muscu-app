import { dateDuJour } from './db'

// 1RM estimé (formule d'Epley). Seulement pour des séries "lourdes" (≤ 12 reps) pour rester fiable.
export const unRM = (poids, reps) => (poids > 0 && reps > 0 && reps <= 12 ? poids * (1 + reps / 30) : 0)

// Valeur d'une série pour comparer les records d'un même exercice : 1RM estimé
// (ou la charge au-delà de 12 reps), puis les répétitions (poids du corps), puis la durée.
export const valeurRecord = (s) => (unRM(s.poidsKg, s.reps) || s.poidsKg || 0) * 1000 + (s.reps ?? 0) + (s.dureeS ?? 0) / 1000

export const arrondi = (n, pas = 0.5) => Math.round(n / pas) * pas

export function formatKg(n) {
  if (n == null) return '–'
  return `${Number.isInteger(n) ? n : n.toFixed(1).replace('.', ',')} kg`
}

// Durée lisible par un humain : « 45 s », « 8 min », « 1 min 30 s », « 1 h 05 min ».
export function dureeLisible(secondes) {
  const s = Math.max(0, Math.round(Number(secondes) || 0))
  if (s < 60) return `${s} s`
  const m = Math.floor(s / 60)
  const r = s % 60
  if (m >= 60) return `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')} min` : ''}`
  return `${m} min${r ? ` ${r} s` : ''}`
}

export function resumeSerie(serie, type) {
  if (type === 'duree') return dureeLisible(serie.dureeS)
  if (type === 'corps' && !serie.poidsKg) return `${serie.reps} reps`
  return `${formatKg(serie.poidsKg)} × ${serie.reps}`
}

// Statut d'un jour : manuel s'il existe, sinon "présent" automatique si une séance a eu lieu.
export function statutDuJour(date, presencesParDate, datesAvecSeance) {
  const m = presencesParDate.get(date)
  if (m && !m.deleted) return { statut: m.statut, source: 'MANUEL' }
  if (datesAvecSeance.has(date)) return { statut: 'PRESENT', source: 'AUTO' }
  return { statut: null, source: null }
}

export const NOMS_JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.']
export const NOMS_MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']

const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
const JOURS_LONGS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

// "lun. 30 nov." ou "Lundi 30 novembre"
export function dateLisible(iso, long = false) {
  const [a, m, j] = iso.split('-').map(Number)
  const d = new Date(a, m - 1, j)
  return long ? `${JOURS_LONGS[d.getDay()]} ${j} ${NOMS_MOIS[m - 1]}` : `${NOMS_JOURS[d.getDay()]} ${j} ${MOIS_COURTS[m - 1]}`
}

// Lundi de la semaine d'une date
export function lundiDe(d = new Date()) {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  r.setDate(r.getDate() - ((r.getDay() + 6) % 7))
  return r
}

export function joursDeLaSemaine(d = new Date()) {
  const l = lundiDe(d)
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(l)
    x.setDate(l.getDate() + i)
    return dateDuJour(x)
  })
}

// "6-10" -> {bas: 6, haut: 10} ; "15" -> {15, 15} ; "10 / jambe" -> {10, 10}
export function fourchette(repsCibles) {
  const n = String(repsCibles ?? '').match(/\d+/g)?.map(Number) ?? []
  if (!n.length) return null
  return { bas: n[0], haut: n[n.length - 1] }
}

// Règle de progression (page Notion) : quand tu atteins le haut de la fourchette
// sur toutes les séries, augmente la charge.
export function suggestionCharge(dernieres, ligne, type, pas = 2.5) {
  if (!dernieres?.length || !ligne) return null
  const f = fourchette(ligne.repsCibles)
  if (!f) return null
  const avecPoids = dernieres.some((s) => s.poidsKg > 0)
  if (type === 'duree' || (type === 'corps' && !avecPoids) || !avecPoids) return null
  if (dernieres.length < ligne.seriesCibles) return null
  if (!dernieres.every((s) => (s.reps ?? 0) >= f.haut)) return null
  const poids = Math.max(...dernieres.map((s) => s.poidsKg ?? 0)) + pas
  return { poidsKg: poids, reps: f.bas, pas, haut: f.haut }
}
