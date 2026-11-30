// Validation stricte des données importées depuis un fichier (et des saisies).
// Tout ce qui n'est pas attendu est rejeté ou ignoré : un fichier piégé ne peut
// pas glisser de champ inconnu ni de valeur énorme dans la base.

const texte = (max, requis = false) => (v) => {
  if (v == null || v === '') return requis ? undefined : null
  return typeof v === 'string' && v.length <= max ? v : undefined
}
const nombre = (min, max, requis = false) => (v) => {
  if (v == null) return requis ? undefined : null
  return typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : undefined
}
const entier = (min, max, requis = false) => (v) => {
  const n = nombre(min, max, requis)(v)
  return n == null || Number.isInteger(n) ? n : undefined
}
const parmi = (valeurs, requis = true) => (v) => (valeurs.includes(v) ? v : requis ? undefined : null)
const dateIso = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && v >= '2000-01-01' && v <= '2100-12-31' ? v : undefined)
const id = texte(64, true)
const horodatage = entier(0, 8.64e15, true)

const COMMUN = { updatedAt: horodatage, deleted: (v) => (v === 1 || v === true ? 1 : 0) }

export const SCHEMAS = {
  exercices: { id, nom: texte(100, true), muscle: texte(60), type: parmi(['charge', 'corps', 'duree']), ...COMMUN },
  programmes: { id, nom: texte(100, true), categorie: parmi(['principal', 'bonus', 'perso']), ordre: entier(0, 100000, true), duree: texte(40), ...COMMUN },
  lignes: {
    id, programmeId: id, exerciceId: id, ordre: entier(0, 100000, true), seriesCibles: entier(1, 50, true),
    repsCibles: texte(30), reposSecondes: entier(0, 3600, true), ...COMMUN,
  },
  seances: {
    id, date: dateIso, programmeId: texte(64), nomProgramme: texte(100), debut: horodatage,
    fin: entier(0, 8.64e15), note: texte(2000), ...COMMUN,
  },
  series: {
    id, seanceId: id, exerciceId: id, numero: entier(1, 200, true), poidsKg: nombre(0, 1000), reps: entier(0, 1000),
    dureeS: entier(0, 36000), faiteA: horodatage, ...COMMUN,
  },
  presences: { date: dateIso, statut: parmi(['PRESENT', 'ABSENT', 'REPOS', 'MALADE']), source: parmi(['AUTO', 'MANUEL']), ...COMMUN },
  pesees: { date: dateIso, poidsKg: nombre(20, 400, true), ...COMMUN },
}

// Renvoie l'objet nettoyé (champs connus uniquement) ou null s'il est invalide.
export function valider(table, objet) {
  const schema = SCHEMAS[table]
  if (!schema || !objet || typeof objet !== 'object' || Array.isArray(objet)) return null
  const r = {}
  for (const [cle, verifier] of Object.entries(schema)) {
    const v = verifier(objet[cle])
    if (v === undefined) return null
    r[cle] = v
  }
  return r
}

export const TAILLE_MAX_IMPORT = 5 * 1024 * 1024 // 5 Mo
export const LIGNES_MAX_PAR_TABLE = 50000
