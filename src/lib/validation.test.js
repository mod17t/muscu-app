import { describe, it, expect } from 'vitest'
import { valider, normaliser, preparerEnvoi, estDateValide, SCHEMAS, TAILLE_MAX_IMPORT, LIGNES_MAX_PAR_TABLE } from './validation'

// Une ligne valide par table (forme exacte de ce que l'appli enregistre).
const base = { updatedAt: 1764500000000, deleted: 0 }
const OK = {
  exercices: { id: 'squat', nom: 'Squat', muscle: 'Quadriceps', type: 'charge', ...base },
  programmes: { id: 'prog-upper', nom: 'Upper body', planning: 'ulf', categorie: 'principal', ordre: 1, duree: '≈ 85 min', ...base },
  lignes: { id: 'prog-upper-1', programmeId: 'prog-upper', exerciceId: 'squat', ordre: 1, seriesCibles: 4, repsCibles: '6-10', reposSecondes: 150, ...base },
  seances: { id: 's1', date: '2026-11-30', programmeId: 'prog-upper', nomProgramme: 'Upper body', debut: 1764500000000, fin: 1764505000000, note: 'Bonne séance', ...base },
  series: { id: 'r1', seanceId: 's1', exerciceId: 'squat', numero: 1, poidsKg: 82.5, reps: 8, dureeS: null, faiteA: 1764500100000, ...base },
  presences: { date: '2026-11-30', statut: 'PRESENT', source: 'MANUEL', ...base },
  pesees: { date: '2026-11-30', poidsKg: 84.6, ...base },
}
const TABLES = Object.keys(OK)
const avec = (table, changes) => ({ ...OK[table], ...changes })
const sans = (table, cle) => { const o = { ...OK[table] }; delete o[cle]; return o }

describe('valider — lignes acceptées', () => {
  it.each(TABLES)('%s : une ligne valide est acceptée telle quelle', (t) => {
    expect(valider(t, OK[t])).toEqual(OK[t])
  })

  it.each(TABLES)('%s : le résultat ne contient que les champs du schéma', (t) => {
    const r = valider(t, { ...OK[t], dirty: 1, user_id: 'x', synced_at: 'y', html: '<b>', role: 'admin' })
    expect(Object.keys(r).sort()).toEqual(Object.keys(SCHEMAS[t]).sort())
    expect(r).not.toHaveProperty('dirty')
    expect(r).not.toHaveProperty('user_id')
    expect(r).not.toHaveProperty('html')
  })

  it('ne recopie pas un __proto__ venant d\'un JSON (pas de pollution de prototype)', () => {
    const piege = JSON.parse('{"__proto__": {"admin": true}, "constructor": {"prototype": {"x": 1}}, "id": "a", "nom": "A", "type": "charge", "updatedAt": 1}')
    const r = valider('exercices', piege)
    expect(r).not.toBeNull()
    expect(Object.getPrototypeOf(r)).toBe(Object.prototype)
    expect(r.admin).toBeUndefined()
    expect({}.admin).toBeUndefined()
    expect(Object.keys(r)).not.toContain('constructor')
  })

  it('les champs facultatifs absents ou vides deviennent null', () => {
    expect(valider('exercices', sans('exercices', 'muscle')).muscle).toBeNull()
    expect(valider('exercices', avec('exercices', { muscle: '' })).muscle).toBeNull()
    expect(valider('programmes', avec('programmes', { duree: '' })).duree).toBeNull()
    const s = valider('seances', avec('seances', { programmeId: null, fin: null, note: '', nomProgramme: undefined }))
    expect(s).toMatchObject({ programmeId: null, fin: null, note: null, nomProgramme: null })
    const r = valider('series', avec('series', { poidsKg: null, reps: undefined, dureeS: 45 }))
    expect(r).toMatchObject({ poidsKg: null, reps: null, dureeS: 45 })
    expect(valider('lignes', sans('lignes', 'repsCibles')).repsCibles).toBeNull()
  })

  it('deleted est normalisé en 0 / 1', () => {
    expect(valider('exercices', avec('exercices', { deleted: true })).deleted).toBe(1)
    expect(valider('exercices', avec('exercices', { deleted: 1 })).deleted).toBe(1)
    expect(valider('exercices', avec('exercices', { deleted: false })).deleted).toBe(0)
    expect(valider('exercices', avec('exercices', { deleted: 'oui' })).deleted).toBe(0)
    expect(valider('exercices', sans('exercices', 'deleted')).deleted).toBe(0)
  })

  it('accepte les bornes exactes', () => {
    expect(valider('exercices', avec('exercices', { nom: 'a'.repeat(100), muscle: 'm'.repeat(60), id: 'i'.repeat(64) }))).not.toBeNull()
    expect(valider('series', avec('series', { poidsKg: 0, reps: 0, numero: 1, dureeS: 0 }))).not.toBeNull()
    expect(valider('series', avec('series', { poidsKg: 1000, reps: 1000, numero: 200, dureeS: 36000 }))).not.toBeNull()
    expect(valider('pesees', avec('pesees', { poidsKg: 20 }))).not.toBeNull()
    expect(valider('pesees', avec('pesees', { poidsKg: 400 }))).not.toBeNull()
    expect(valider('lignes', avec('lignes', { seriesCibles: 1, reposSecondes: 0, ordre: 0 }))).not.toBeNull()
    expect(valider('lignes', avec('lignes', { seriesCibles: 50, reposSecondes: 3600, ordre: 100000, repsCibles: 'r'.repeat(30) }))).not.toBeNull()
    expect(valider('seances', avec('seances', { note: 'n'.repeat(2000), date: '2000-01-01' }))).not.toBeNull()
    expect(valider('seances', avec('seances', { date: '2100-12-31' }))).not.toBeNull()
    expect(valider('programmes', avec('programmes', { duree: 'd'.repeat(40) }))).not.toBeNull()
    expect(valider('exercices', avec('exercices', { updatedAt: 0 }))).not.toBeNull()
    expect(valider('exercices', avec('exercices', { updatedAt: 8.64e15 }))).not.toBeNull()
  })

  it('accepte chaque valeur d\'énumération', () => {
    for (const type of ['charge', 'corps', 'duree']) expect(valider('exercices', avec('exercices', { type }))).not.toBeNull()
    for (const categorie of ['principal', 'bonus', 'perso']) expect(valider('programmes', avec('programmes', { categorie }))).not.toBeNull()
    for (const statut of ['PRESENT', 'ABSENT', 'REPOS', 'MALADE']) expect(valider('presences', avec('presences', { statut }))).not.toBeNull()
    for (const source of ['AUTO', 'MANUEL']) expect(valider('presences', avec('presences', { source }))).not.toBeNull()
  })

  it('du HTML dans un nom reste du simple texte (accepté, React l\'échappe à l\'affichage)', () => {
    const r = valider('exercices', avec('exercices', { nom: '<img src=x onerror=alert(1)>' }))
    expect(r.nom).toBe('<img src=x onerror=alert(1)>')
  })
})

describe('valider — objets refusés', () => {
  it('table inconnue ou objet qui n\'en est pas un', () => {
    expect(valider('utilisateurs', OK.exercices)).toBeNull()
    expect(valider('meta', { cle: 'x', valeur: 1 })).toBeNull()
    expect(valider('exercices', null)).toBeNull()
    expect(valider('exercices', undefined)).toBeNull()
    expect(valider('exercices', [OK.exercices])).toBeNull()
    expect(valider('exercices', 'squat')).toBeNull()
    expect(valider('exercices', 42)).toBeNull()
  })

  it('régression : un nom de table hérité d\'Object (__proto__, constructor) est refusé', () => {
    // SCHEMAS['__proto__'] vaut Object.prototype : valider renvoie {} au lieu de null.
    expect(valider('__proto__', { id: 'x' })).toBeNull()
    expect(valider('constructor', { id: 'x' })).toBeNull()
    expect(valider('toString', { id: 'x' })).toBeNull()
  })

  const REQUIS = {
    exercices: ['id', 'nom', 'type', 'updatedAt'],
    programmes: ['id', 'nom', 'categorie', 'ordre', 'updatedAt'],
    lignes: ['id', 'programmeId', 'exerciceId', 'ordre', 'seriesCibles', 'reposSecondes', 'updatedAt'],
    seances: ['id', 'date', 'debut', 'updatedAt'],
    series: ['id', 'seanceId', 'exerciceId', 'numero', 'faiteA', 'updatedAt'],
    presences: ['date', 'statut', 'source', 'updatedAt'],
    pesees: ['date', 'poidsKg', 'updatedAt'],
  }
  for (const [t, champs] of Object.entries(REQUIS)) {
    it.each(champs)(`${t} : champ obligatoire %s absent -> refusé`, (c) => {
      expect(valider(t, sans(t, c))).toBeNull()
      expect(valider(t, avec(t, { [c]: null }))).toBeNull()
    })
  }

  it('texte : mauvais type, trop long, obligatoire vide', () => {
    expect(valider('exercices', avec('exercices', { nom: 42 }))).toBeNull()
    expect(valider('exercices', avec('exercices', { nom: ['Squat'] }))).toBeNull()
    expect(valider('exercices', avec('exercices', { nom: { toString: () => 'x' } }))).toBeNull()
    expect(valider('exercices', avec('exercices', { nom: '' }))).toBeNull()
    expect(valider('exercices', avec('exercices', { nom: 'a'.repeat(101) }))).toBeNull()
    expect(valider('exercices', avec('exercices', { nom: 'a'.repeat(10000) }))).toBeNull()
    expect(valider('exercices', avec('exercices', { muscle: 'm'.repeat(61) }))).toBeNull()
    expect(valider('exercices', avec('exercices', { id: 'i'.repeat(65) }))).toBeNull()
    expect(valider('exercices', avec('exercices', { id: 7 }))).toBeNull()
    expect(valider('programmes', avec('programmes', { duree: 'd'.repeat(41) }))).toBeNull()
    expect(valider('lignes', avec('lignes', { repsCibles: 'r'.repeat(31) }))).toBeNull()
    expect(valider('lignes', avec('lignes', { repsCibles: 10 }))).toBeNull()
    expect(valider('seances', avec('seances', { note: 'n'.repeat(2001) }))).toBeNull()
    expect(valider('seances', avec('seances', { nomProgramme: 'p'.repeat(101) }))).toBeNull()
    expect(valider('seances', avec('seances', { programmeId: 'p'.repeat(65) }))).toBeNull()
  })

  it('nombre : texte, NaN, infini, négatif, hors bornes', () => {
    for (const poidsKg of ['80', NaN, Infinity, -Infinity, -0.5, -20, 1000.01, true, [80], { v: 80 }]) {
      expect(valider('series', avec('series', { poidsKg }))).toBeNull()
    }
    for (const poidsKg of [19.9, 400.1, 5, 500, '84.6']) expect(valider('pesees', avec('pesees', { poidsKg }))).toBeNull()
  })

  it('entier : décimal, négatif, hors bornes', () => {
    expect(valider('series', avec('series', { numero: 1.5 }))).toBeNull()
    expect(valider('series', avec('series', { numero: 0 }))).toBeNull()
    expect(valider('series', avec('series', { numero: 201 }))).toBeNull()
    expect(valider('series', avec('series', { reps: -1 }))).toBeNull()
    expect(valider('series', avec('series', { reps: 8.5 }))).toBeNull()
    expect(valider('series', avec('series', { reps: 1001 }))).toBeNull()
    expect(valider('series', avec('series', { dureeS: 36001 }))).toBeNull()
    expect(valider('series', avec('series', { faiteA: -1 }))).toBeNull()
    expect(valider('lignes', avec('lignes', { seriesCibles: 0 }))).toBeNull()
    expect(valider('lignes', avec('lignes', { seriesCibles: 51 }))).toBeNull()
    expect(valider('lignes', avec('lignes', { reposSecondes: 3601 }))).toBeNull()
    expect(valider('lignes', avec('lignes', { reposSecondes: -10 }))).toBeNull()
    expect(valider('lignes', avec('lignes', { ordre: 100001 }))).toBeNull()
    expect(valider('programmes', avec('programmes', { ordre: -1 }))).toBeNull()
    expect(valider('programmes', avec('programmes', { ordre: '1' }))).toBeNull()
  })

  it('horodatages : flottant, négatif, texte, trop grand', () => {
    for (const updatedAt of [1.5, -1, '1764500000000', 8.64e15 + 1, NaN]) {
      expect(valider('exercices', avec('exercices', { updatedAt }))).toBeNull()
    }
    expect(valider('seances', avec('seances', { debut: -5 }))).toBeNull()
    expect(valider('seances', avec('seances', { fin: 1.25 }))).toBeNull()
    expect(valider('seances', avec('seances', { fin: '2026' }))).toBeNull()
  })

  it('énumérations : valeur inconnue ou mauvaise casse', () => {
    expect(valider('exercices', avec('exercices', { type: 'cardio' }))).toBeNull()
    expect(valider('exercices', avec('exercices', { type: 'CHARGE' }))).toBeNull()
    expect(valider('programmes', avec('programmes', { categorie: 'autre' }))).toBeNull()
    expect(valider('presences', avec('presences', { statut: 'present' }))).toBeNull()
    expect(valider('presences', avec('presences', { statut: 'VACANCES' }))).toBeNull()
    expect(valider('presences', avec('presences', { source: 'IMPORT' }))).toBeNull()
  })

  it('dates : format et bornes', () => {
    for (const date of ['2026-1-5', '30/11/2026', '2026-11-30T00:00:00Z', ' 2026-11-30', '1999-12-31', '2101-01-01', 20261130, null, '', 'aaaa-bb-cc']) {
      expect(valider('presences', avec('presences', { date }))).toBeNull()
      expect(valider('seances', avec('seances', { date }))).toBeNull()
    }
  })

  // Régressions : Postgres refuse ces valeurs ("date" impossible, caractère NUL, demi-paire UTF-16).
  // Si un import les laissait passer, l'envoi au cloud échouerait à chaque synchro.
  it('régression : refuse une date impossible (mois 13, 31 février)', () => {
    expect(valider('presences', avec('presences', { date: '2026-13-45' }))).toBeNull()
    expect(valider('seances', avec('seances', { date: '2026-02-31' }))).toBeNull()
    expect(valider('pesees', avec('pesees', { date: '2026-00-00' }))).toBeNull()
  })

  it('régression : refuse le caractère NUL (\\u0000) que Postgres ne peut pas stocker', () => {
    expect(valider('exercices', avec('exercices', { nom: 'Squat\u0000' }))).toBeNull()
    expect(valider('seances', avec('seances', { note: 'a\u0000b' }))).toBeNull()
  })
})

describe('limites d\'import', () => {
  it('5 Mo et 50 000 lignes par table', () => {
    expect(TAILLE_MAX_IMPORT).toBe(5 * 1024 * 1024)
    expect(LIGNES_MAX_PAR_TABLE).toBe(50000)
  })

  it('les 11 tables synchronisées ont un schéma', () => {
    expect(Object.keys(SCHEMAS).sort()).toEqual(['courses', 'exercices', 'favoris', 'lignes', 'menus', 'pesees', 'presences', 'programmes', 'recettesPerso', 'seances', 'series'])
  })
})

describe('planning d\'un programme', () => {
  it('identifiant simple, ou null pour un entraînement perso', () => {
    for (const planning of ['v4', 'ulf', 'morgane', 'mon-planning-2']) expect(valider('programmes', avec('programmes', { planning })).planning).toBe(planning)
    expect(valider('programmes', avec('programmes', { planning: null })).planning).toBeNull()
    expect(valider('programmes', avec('programmes', { planning: '' })).planning).toBeNull()
    expect(valider('programmes', sans('programmes', 'planning')).planning).toBeNull()
  })
  it('refuse un planning piégé ou mal formé', () => {
    for (const planning of ['<script>', 'ULF', 'v4 ', 'a'.repeat(41), 'é', 4, ['v4'], { id: 'v4' }]) {
      expect(valider('programmes', avec('programmes', { planning }))).toBeNull()
    }
  })
})

describe('textes Unicode', () => {
  it('compte les caractères comme Postgres (un emoji = 1)', () => {
    expect(valider('exercices', avec('exercices', { nom: '💪'.repeat(100) }))).not.toBeNull()
    expect(valider('exercices', avec('exercices', { nom: '💪'.repeat(101) }))).toBeNull()
  })
  it('refuse une demi-paire UTF-16 isolée', () => {
    expect(valider('exercices', avec('exercices', { nom: 'Squat \uD83D' }))).toBeNull()
  })
  it('accepte le 29 février d\'une année bissextile seulement', () => {
    expect(estDateValide('2024-02-29')).toBe(true)
    expect(estDateValide('2026-02-29')).toBe(false)
    expect(estDateValide('2026-04-31')).toBe(false)
    expect(estDateValide('2026-12-31')).toBe(true)
    expect(estDateValide(null)).toBe(false)
  })
})

describe('normaliser (avant enregistrement d\'une saisie)', () => {
  it('borne et arrondit les nombres de la saisie', () => {
    const r = normaliser('series', { id: 'r', poidsKg: 1002.5, reps: 8.5, dureeS: -3, numero: 0, dirty: 1, inconnu: 'garde' })
    expect(r).toMatchObject({ poidsKg: 1000, reps: 9, dureeS: 0, numero: 1, dirty: 1, inconnu: 'garde' })
    expect(normaliser('series', { poidsKg: 22.456 }).poidsKg).toBe(22.46)
    expect(normaliser('pesees', { poidsKg: 5 }).poidsKg).toBe(20)
    expect(normaliser('lignes', { seriesCibles: 99, reposSecondes: 5000 })).toMatchObject({ seriesCibles: 50, reposSecondes: 3600 })
  })
  it('coupe les textes trop longs et retire les caractères interdits', () => {
    expect(normaliser('exercices', { nom: 'a'.repeat(150) }).nom).toHaveLength(100)
    expect(normaliser('exercices', { nom: 'Squat\u0000' }).nom).toBe('Squat')
    expect(normaliser('seances', { note: 'n'.repeat(2500) }).note).toHaveLength(2000)
    expect(Array.from(normaliser('exercices', { nom: '💪'.repeat(120) }).nom)).toHaveLength(100)
  })
  it('ne touche pas aux champs absents, aux valeurs non numériques, ni aux tables inconnues', () => {
    expect(normaliser('series', { id: 'r' })).toEqual({ id: 'r' })
    expect(normaliser('series', { poidsKg: null }).poidsKg).toBeNull()
    expect(normaliser('series', { poidsKg: NaN }).poidsKg).toBeNull()
    const o = { a: 1 }
    expect(normaliser('inconnue', o)).toBe(o)
  })
  it('le résultat d\'une saisie normalisée passe la validation', () => {
    const r = normaliser('series', { ...OK.series, poidsKg: 1500.333, reps: 2000, numero: 999 })
    expect(valider('series', r)).not.toBeNull()
  })
})

describe('preparerEnvoi (ligne prête pour le cloud)', () => {
  it('complète les colonnes par défaut d\'une ligne ancienne', () => {
    const vieux = { id: 'p', nom: 'Vieux', updatedAt: 1, deleted: 0, dirty: 1 }
    expect(preparerEnvoi('programmes', vieux)).toMatchObject({ categorie: 'perso', ordre: 0 })
    expect(preparerEnvoi('exercices', { id: 'e', nom: 'E', updatedAt: 1 })).toMatchObject({ type: 'charge' })
    expect(preparerEnvoi('presences', { date: '2026-11-30', statut: 'REPOS', updatedAt: 1 })).toMatchObject({ source: 'MANUEL' })
  })
  it('retire dirty et les champs inconnus', () => {
    const r = preparerEnvoi('series', { ...OK.series, dirty: 1, html: '<b>' })
    expect(r).not.toHaveProperty('dirty')
    expect(r).not.toHaveProperty('html')
  })
  it('refuse ce que Postgres refuserait', () => {
    expect(preparerEnvoi('seances', avec('seances', { date: '2026-02-30' }))).toBeNull()
    expect(preparerEnvoi('series', avec('series', { poidsKg: -1 }))).toBeNull()
    expect(preparerEnvoi('inconnue', {})).toBeNull()
    expect(preparerEnvoi('series', null)).toBeNull()
  })
})

describe('planning des programmes', () => {
  const p = { id: 'x', nom: 'X', categorie: 'perso', ordre: 0, updatedAt: 1, deleted: 0 }
  it('accepte un identifiant de planning ou rien (programme perso)', () => {
    expect(valider('programmes', { ...p, planning: 'morgane' }).planning).toBe('morgane')
    expect(valider('programmes', { ...p }).planning).toBeNull()
    expect(valider('programmes', { ...p, planning: '' }).planning).toBeNull()
  })
  it('refuse un planning mal formé (comme la contrainte SQL)', () => {
    for (const planning of ['Morgane', 'a b', 'x'.repeat(41), '<script>', 5]) expect(valider('programmes', { ...p, planning })).toBeNull()
  })
})
