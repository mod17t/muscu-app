import { RAYON_IDS } from './rayons'

// Validation stricte des données importées depuis un fichier, reçues du cloud ou
// envoyées au cloud. Tout ce qui n'est pas attendu est rejeté ou ignoré : un fichier
// piégé ne peut pas glisser de champ inconnu ni de valeur énorme dans la base.
// Les bornes sont les mêmes que les contraintes SQL (supabase/migrations/…_schema.sql) :
// une valeur que Postgres refuserait ne doit jamais partir dans la synchro.

// Longueur comptée comme Postgres (char_length = caractères, pas unités UTF-16).
const longueur = (s) => { let n = 0; for (const _ of s) n++; return n }
// Postgres ne stocke pas le caractère nul, et refuse le JSON avec une demi-paire UTF-16.
const texteSain = (s) => !s.includes('\u0000') && (typeof s.isWellFormed !== 'function' || s.isWellFormed())
const nettoyer = (s) => (typeof s.toWellFormed === 'function' ? s.toWellFormed() : s).replaceAll('\u0000', '')
const couper = (s, max) => (longueur(s) <= max ? s : Array.from(s).slice(0, max).join(''))

// Chaque règle vérifie une valeur (renvoie la valeur propre, ou undefined si invalide).
// "borner" ramène une valeur saisie dans l'appli dans les limites (texte coupé, nombre borné).
const regle = (verifier, borner) => Object.assign(verifier, { borner })

const texte = (max, requis = false) => regle(
  (v) => {
    if (v == null || v === '') return requis ? undefined : null
    return typeof v === 'string' && texteSain(v) && longueur(v) <= max ? v : undefined
  },
  (v) => (typeof v === 'string' ? couper(nettoyer(v), max) : v),
)
const verifNombre = (v, min, max, requis) => {
  if (v == null) return requis ? undefined : null
  return typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : undefined
}
const nombre = (min, max, requis = false, decimales = null) => regle(
  (v) => verifNombre(v, min, max, requis),
  (v) => {
    if (typeof v !== 'number') return v
    if (!Number.isFinite(v)) return requis ? v : null
    const r = decimales == null ? v : Math.round(v * 10 ** decimales) / 10 ** decimales
    return Math.min(max, Math.max(min, r))
  },
)
const entier = (min, max, requis = false) => regle(
  (v) => {
    const n = verifNombre(v, min, max, requis)
    return n == null || Number.isInteger(n) ? n : undefined
  },
  (v) => {
    if (typeof v !== 'number') return v
    if (!Number.isFinite(v)) return requis ? v : null
    return Math.min(max, Math.max(min, Math.round(v)))
  },
)
const parmi = (valeurs, requis = true) => (v) => (valeurs.includes(v) ? v : requis ? undefined : null)

// AAAA-MM-JJ, entre 2000 et 2100, et date qui existe vraiment (pas de 31 février).
const dateIso = (v) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || v < '2000-01-01' || v > '2100-12-31') return undefined
  const [a, m, j] = v.split('-').map(Number)
  const d = new Date(Date.UTC(a, m - 1, j))
  return d.getUTCFullYear() === a && d.getUTCMonth() === m - 1 && d.getUTCDate() === j ? v : undefined
}
export const estDateValide = (v) => dateIso(v) !== undefined

const id = texte(64, true)
const horodatage = entier(0, 8.64e15, true)
// Identifiant de planning (v4, ulf, morgane…) ou null = programme perso, comme la contrainte SQL.
const planning = (v) => (v == null || v === '' ? null : typeof v === 'string' && /^[a-z0-9-]{1,40}$/.test(v) ? v : undefined)

// Identifiant lisible (recette, article de courses) : minuscules, chiffres et tirets.
const slug = (v) => (typeof v === 'string' && /^[a-z0-9-]{1,64}$/.test(v) ? v : undefined)
const booleen = (v) => (v === true || v === 1 ? true : v === false || v === 0 || v == null ? false : undefined)

// Menu de la semaine : 1 à 7 jours ; par jour, une recette (identifiant) ou rien pour
// chaque repas, et au plus 4 « en plus » [aliment, quantité].
const CRENEAUX_MENU = ['matin', 'midi', 'collation', 'soir']
const joursMenu = (v) => {
  if (!Array.isArray(v) || v.length < 1 || v.length > 7) return undefined
  const jours = []
  for (const j of v) {
    if (!j || typeof j !== 'object' || Array.isArray(j)) return undefined
    const r = {}
    for (const c of CRENEAUX_MENU) {
      const x = j[c] ?? null
      if (x !== null && slug(x) === undefined) return undefined
      r[c] = x
    }
    const portions = j.portions ?? {}
    if (!portions || typeof portions !== 'object' || Array.isArray(portions)) return undefined
    r.portions = {}
    for (const [c, f] of Object.entries(portions)) {
      if (!CRENEAUX_MENU.includes(c) || ![1.5, 2].includes(f)) return undefined
      r.portions[c] = f
    }
    const extras = j.extras ?? []
    if (!Array.isArray(extras) || extras.length > 4) return undefined
    r.extras = []
    for (const e of extras) {
      if (!Array.isArray(e) || e.length !== 2 || slug(e[0]) === undefined || typeof e[1] !== 'number' || !(e[1] > 0 && e[1] <= 5000)) return undefined
      r.extras.push([e[0], e[1]])
    }
    jours.push(r)
  }
  return jours
}

// Recette créée dans l'appli : ingrédients [aliment, quantité, unité ?] (1 à 25),
// étapes (0 à 15 lignes de 300 caractères au plus).
const ingredientsRecette = (v) => {
  if (!Array.isArray(v) || v.length < 1 || v.length > 25) return undefined
  const r = []
  for (const x of v) {
    if (!Array.isArray(x) || x.length < 2 || x.length > 3 || slug(x[0]) === undefined) return undefined
    if (typeof x[1] !== 'number' || !Number.isFinite(x[1]) || !(x[1] > 0 && x[1] <= 5000)) return undefined
    if (x.length === 3 && x[2] !== null && !['cs', 'cc'].includes(x[2])) return undefined
    r.push(x.length === 3 && x[2] ? [x[0], x[1], x[2]] : [x[0], x[1]])
  }
  return r
}
const etapesRecette = (v) => {
  if (v == null) return []
  if (!Array.isArray(v) || v.length > 15) return undefined
  const r = []
  for (const e of v) {
    if (typeof e !== 'string' || !texteSain(e) || longueur(e) < 1 || longueur(e) > 300) return undefined
    r.push(e)
  }
  return r
}
const nomRecette = regle(
  (v) => (typeof v === 'string' && texteSain(v) && longueur(v.trim()) >= 2 && longueur(v) <= 80 ? v : undefined),
  (v) => (typeof v === 'string' ? couper(nettoyer(v), 80) : v),
)
// Auteur d'une ligne partagée : rempli par le serveur (user_id), jamais envoyé.
const idOptionnel = (v) => (v == null ? null : texte(64, true)(v))

const COMMUN = { updatedAt: horodatage, deleted: (v) => (v === 1 || v === true ? 1 : 0) }

export const SCHEMAS = {
  exercices: { id, nom: texte(100, true), muscle: texte(60), type: parmi(['charge', 'corps', 'duree']), ...COMMUN },
  programmes: {
    id, nom: texte(100, true), planning, categorie: parmi(['principal', 'bonus', 'perso']), ordre: entier(0, 100000, true),
    duree: texte(40), ...COMMUN,
  },
  lignes: {
    id, programmeId: id, exerciceId: id, ordre: entier(0, 100000, true), seriesCibles: entier(1, 50, true),
    repsCibles: texte(30), reposSecondes: entier(0, 3600, true), ...COMMUN,
  },
  seances: {
    id, date: dateIso, programmeId: texte(64), nomProgramme: texte(100), debut: horodatage,
    fin: entier(0, 8.64e15), note: texte(2000), ...COMMUN,
  },
  series: {
    // poids_kg numeric(6,2) : 2 décimales au plus.
    id, seanceId: id, exerciceId: id, numero: entier(1, 200, true), poidsKg: nombre(0, 1000, false, 2), reps: entier(0, 1000),
    dureeS: entier(0, 36000), faiteA: horodatage, ...COMMUN,
  },
  presences: { date: dateIso, statut: parmi(['PRESENT', 'ABSENT', 'REPOS', 'MALADE']), source: parmi(['AUTO', 'MANUEL']), ...COMMUN },
  pesees: { date: dateIso, poidsKg: nombre(20, 400, true, 2), ...COMMUN },
  courses: {
    id: slug, nom: texte(80, true), rayon: parmi(RAYON_IDS), qte: nombre(0, 100000, false, 2),
    unite: parmi(['g', 'ml', 'pc'], false), coche: booleen, ...COMMUN,
  },
  favoris: { id: slug, ...COMMUN },
  menus: { id: parmi(['kader', 'morgane']), debut: dateIso, jours: joursMenu, graine: entier(0, 4294967295, true), ...COMMUN },
  recettesPerso: {
    id, nom: nomRecette, moment: parmi(['matin', 'repas', 'collation']), pour: parmi(['tous', 'kader', 'morgane']),
    minutes: entier(1, 600, true), portions: entier(1, 12, true), ingredients: ingredientsRecette, etapes: etapesRecette,
    auteur: texte(30), auteurId: idOptionnel, ...COMMUN,
  },
}

// Règles entre plusieurs champs (les mêmes que les contraintes SQL).
const COHERENCE = {
  // Une quantité a toujours une unité, et inversement.
  courses: (o) => (o.qte == null) === (o.unite == null),
}

// Uniquement les vraies tables (pas "__proto__", "constructor"… hérités d'Object).
const schemaDe = (table) => (typeof table === 'string' && Object.hasOwn(SCHEMAS, table) ? SCHEMAS[table] : null)

// Renvoie l'objet nettoyé (champs connus uniquement) ou null s'il est invalide.
export function valider(table, objet) {
  const schema = schemaDe(table)
  if (!schema || !objet || typeof objet !== 'object' || Array.isArray(objet)) return null
  const r = {}
  for (const [cle, verifier] of Object.entries(schema)) {
    const v = verifier(Object.hasOwn(objet, cle) ? objet[cle] : undefined)
    if (v === undefined) return null
    r[cle] = v
  }
  return !Object.hasOwn(COHERENCE, table) || COHERENCE[table](r) ? r : null
}

// Avant d'enregistrer une saisie : ramène textes et nombres dans les limites de la base
// (ex. reps 8,5 -> 9, poids 1002,5 -> 1000, nom trop long coupé). Les autres champs
// (dirty, champs inconnus…) ne sont pas touchés.
export function normaliser(table, objet) {
  const schema = schemaDe(table)
  if (!schema || !objet || typeof objet !== 'object') return objet
  const r = { ...objet }
  for (const [cle, verifier] of Object.entries(schema)) {
    if (verifier.borner && Object.hasOwn(r, cle)) r[cle] = verifier.borner(r[cle])
  }
  return r
}

// Valeurs par défaut des colonnes (les mêmes que dans le schéma SQL), pour une ligne ancienne incomplète.
const DEFAUTS = {
  exercices: { type: 'charge' },
  programmes: { categorie: 'perso', ordre: 0 },
  lignes: { ordre: 0, seriesCibles: 3, reposSecondes: 90 },
  presences: { source: 'MANUEL' },
  courses: { rayon: 'autre', coche: false },
  menus: { graine: 0 },
}

// Ligne prête à partir au cloud (champs connus, bornes respectées), ou null si le serveur la refuserait.
export function preparerEnvoi(table, objet) {
  if (!schemaDe(table) || !objet || typeof objet !== 'object') return null
  const complet = { ...objet }
  for (const [k, v] of Object.entries(DEFAUTS[table] ?? {})) complet[k] ??= v
  return valider(table, complet)
}

export const TAILLE_MAX_IMPORT = 5 * 1024 * 1024 // 5 Mo
export const LIGNES_MAX_PAR_TABLE = 50000
