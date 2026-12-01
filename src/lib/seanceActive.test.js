import 'fake-indexeddb/auto'
import { describe, it, expect, vi, beforeEach } from 'vitest'

// --- Faux navigateur (environnement node) ---
const stockage = new Map()
globalThis.localStorage = {
  getItem: (k) => (stockage.has(k) ? stockage.get(k) : null),
  setItem: (k, v) => stockage.set(k, String(v)),
  removeItem: (k) => stockage.delete(k),
  clear: () => stockage.clear(),
}
globalThis.window = new EventTarget()

// Pas de cloud : on vérifie juste que la synchro est demandée.
const synchroBientot = vi.fn()
vi.mock('./sync', () => ({ synchroBientot: (...a) => synchroBientot(...a) }))

const { db, enregistrer, dateDuJour } = await import('./db')
const {
  programmeSuggere, valeursProposees, demarrerSeance, terminerSeance,
  lireSeanceActive, ecrireSeanceActive, derniereFois, chargesRecentes,
} = await import('./seanceActive')

beforeEach(async () => {
  stockage.clear()
  synchroBientot.mockClear()
  await Promise.all(db.tables.map((t) => t.clear()))
})

const P = (id, categorie, ordre, nom = id) => ({ id, nom, categorie, ordre })
const S = (programmeId, debut) => ({ id: `s-${debut}`, programmeId, debut })
const UPPER = P('prog-upper', 'principal', 1)
const LOWER = P('prog-lower', 'principal', 2)
const FULL = P('prog-full', 'principal', 3)
const BRAS = P('prog-bonus-bras', 'bonus', 4)
const PERSO = P('perso-1', 'perso', 6)
const TOUS = [BRAS, FULL, PERSO, LOWER, UPPER] // volontairement dans le désordre

describe('programmeSuggere dans un planning', () => {
  const pl = (id, planning, ordre, categorie = 'principal') => ({ id, nom: id, planning, categorie, ordre })
  const HA = pl('v4-haut-a', 'v4', 1), BA = pl('v4-bas-a', 'v4', 2), HB = pl('v4-haut-b', 'v4', 3), BB = pl('v4-bas-b', 'v4', 4)
  const UP = pl('prog-upper', 'ulf', 11), LO = pl('prog-lower', 'ulf', 12), FU = pl('prog-full', 'ulf', 13)
  const MA = pl('morgane-a', 'morgane', 21)
  const PERSO_PRINCIPAL = pl('perso-p', null, 30)
  const BONUS = pl('prog-bonus-bras', 'ulf', 14, 'bonus')
  const tous = [MA, FU, BB, UP, HA, LO, HB, BA, PERSO_PRINCIPAL, BONUS]

  it('ne fait tourner que les séances principales du planning actif (+ perso sans planning)', () => {
    expect(programmeSuggere(tous, [], 'v4')).toBe(HA)
    expect(programmeSuggere(tous, [S(HA.id, 1)], 'v4')).toBe(BA)
    expect(programmeSuggere(tous, [S(BA.id, 1)], 'v4')).toBe(HB)
    expect(programmeSuggere(tous, [S(HB.id, 1)], 'v4')).toBe(BB)
    expect(programmeSuggere(tous, [S(BB.id, 1)], 'v4')).toBe(PERSO_PRINCIPAL)
    expect(programmeSuggere(tous, [S(PERSO_PRINCIPAL.id, 1)], 'v4')).toBe(HA)
  })
  it('les séances d\'un autre planning sont ignorées', () => {
    expect(programmeSuggere(tous, [S(HA.id, 1), S(UP.id, 2), S(MA.id, 3)], 'v4')).toBe(BA)
    expect(programmeSuggere(tous, [S(UP.id, 1), S(HA.id, 2)], 'ulf')).toBe(LO)
  })
  it('changer de planning repart du début de ce planning', () => {
    expect(programmeSuggere(tous, [S(HA.id, 1), S(BA.id, 2)], 'ulf')).toBe(UP)
  })
  it('sans planning (ancienne version) : tous les principaux tournent', () => {
    expect(programmeSuggere(tous, [S(BB.id, 1)])).toBe(UP)
  })
})

describe('programmeSuggere (rotation Upper -> Lower -> Full body)', () => {
  it('première fois : le premier programme principal par ordre', () => {
    expect(programmeSuggere(TOUS, [])).toBe(UPPER)
  })
  it.each([
    [UPPER, LOWER],
    [LOWER, FULL],
    [FULL, UPPER],
  ])('après %o -> %o', (fait, suivant) => {
    expect(programmeSuggere(TOUS, [S(fait.id, 100)])).toBe(suivant)
  })
  it('se base sur la séance la plus récente (debut), pas sur l\'ordre de la liste', () => {
    const seances = [S(LOWER.id, 300), S(UPPER.id, 100), S(FULL.id, 200)]
    expect(programmeSuggere(TOUS, seances)).toBe(FULL)
  })
  it('ignore les séances bonus, perso, libres et les programmes inconnus', () => {
    const seances = [S(UPPER.id, 100), S(BRAS.id, 200), S(PERSO.id, 300), S(null, 400), S('prog-supprime', 500)]
    expect(programmeSuggere(TOUS, seances)).toBe(LOWER)
  })
  it('un entraînement perso passé en "principal" entre dans la rotation', () => {
    const perso = { ...PERSO, categorie: 'principal' }
    expect(programmeSuggere([UPPER, LOWER, FULL, perso], [S(FULL.id, 1)])).toBe(perso)
    expect(programmeSuggere([UPPER, LOWER, FULL, perso], [S(perso.id, 1)])).toBe(UPPER)
  })
  it('sans programme principal : le premier de la liste, sinon null', () => {
    expect(programmeSuggere([BRAS, PERSO], [])).toBe(BRAS)
    expect(programmeSuggere([], [])).toBeNull()
  })
  it('ne modifie pas le tableau des séances reçu', () => {
    const seances = [S(UPPER.id, 100), S(LOWER.id, 300)]
    const copie = [...seances]
    programmeSuggere(TOUS, seances)
    expect(seances).toEqual(copie)
  })
})

async function serie(id, seanceId, exerciceId, numero, poidsKg, reps, faiteA, extra = {}) {
  await db.series.put({ id, seanceId, exerciceId, numero, poidsKg, reps, dureeS: null, faiteA, updatedAt: 1, dirty: 0, deleted: 0, ...extra })
}

describe('valeursProposees', () => {
  const ligne = { exerciceId: 'squat', seriesCibles: 3, repsCibles: '6-10', reposSecondes: 180 }

  it('sans historique : 0 kg et le bas de la fourchette', async () => {
    expect(await valeursProposees('squat', 'auj', 1, ligne, 'charge')).toEqual({ poidsKg: 0, reps: 6, dureeS: 6, source: { type: 'aucune' } })
    expect(await valeursProposees('gainage', 'auj', 1, { repsCibles: '30-60 s' }, 'duree')).toMatchObject({ dureeS: 30 })
    expect(await valeursProposees('x', 'auj', 1, undefined, 'charge')).toMatchObject({ poidsKg: 0, reps: 10, dureeS: 30 })
    expect(await valeursProposees('x', 'auj', 1, { repsCibles: 'max' }, 'charge')).toMatchObject({ poidsKg: 0, reps: 10, dureeS: 30 })
  })

  it('reprend la dernière série faite aujourd\'hui', async () => {
    await serie('a1', 'auj', 'squat', 1, 80, 8, 1000)
    await serie('a2', 'auj', 'squat', 2, 82.5, 7, 2000)
    await serie('old', 'hier', 'squat', 1, 200, 10, 500)
    expect(await valeursProposees('squat', 'auj', 3, ligne, 'charge')).toEqual({ poidsKg: 82.5, reps: 7, dureeS: 30, source: { type: 'aujourdhui' } })
  })

  it('propose +2,5 kg quand le haut de la fourchette est atteint partout la dernière fois', async () => {
    for (let i = 1; i <= 3; i++) await serie(`h${i}`, 'hier', 'squat', i, 80, 10, 1000 + i)
    const v = await valeursProposees('squat', 'auj', 1, ligne, 'charge')
    expect(v).toMatchObject({ poidsKg: 82.5, reps: 6, dureeS: 30 })
    expect(v.suggestion).toEqual({ poidsKg: 82.5, reps: 6, pas: 2.5, haut: 10 })
  })

  it('sinon reprend la série du même numéro de la dernière séance', async () => {
    await serie('h1', 'hier', 'squat', 1, 80, 10, 1001)
    await serie('h2', 'hier', 'squat', 2, 77.5, 9, 1002)
    await serie('h3', 'hier', 'squat', 3, 75, 8, 1003)
    const date = dateDuJour(new Date(1003))
    expect(await valeursProposees('squat', 'auj', 2, ligne, 'charge')).toEqual({ poidsKg: 77.5, reps: 9, dureeS: 30, source: { type: 'derniere', date } })
    // Numéro absent la dernière fois : la dernière série faite (même si elles sont enregistrées dans le désordre).
    expect(await valeursProposees('squat', 'auj', 5, ligne, 'charge')).toMatchObject({ poidsKg: 75, reps: 8 })
    await serie('h0', 'hier', 'squat', 4, 72.5, 8, 999)
    expect(await valeursProposees('squat', 'auj', 6, ligne, 'charge')).toMatchObject({ poidsKg: 72.5, reps: 8 })
  })

  it('charges déjà utilisées : les plus récentes, sans doublon ni zéro, triées', async () => {
    await serie('v1', 'vieille', 'squat', 1, 60, 10, 100)
    await serie('h1', 'hier', 'squat', 1, 80, 10, 1001)
    await serie('h2', 'hier', 'squat', 2, 80, 8, 1002)
    await serie('h3', 'hier', 'squat', 3, 0, 8, 1003)
    await serie('a1', 'auj', 'squat', 1, 82.5, 6, 2000)
    await serie('x1', 'auj', 'squat', 2, 100, 1, 3000, { deleted: 1 })
    expect(await chargesRecentes('squat')).toEqual([60, 80, 82.5])
    expect(await chargesRecentes('squat', 2)).toEqual([80, 82.5])
    expect(await chargesRecentes('inconnu')).toEqual([])
  })

  it('ne regarde que la séance précédente (pas une plus ancienne)', async () => {
    for (let i = 1; i <= 3; i++) await serie(`v${i}`, 'vieille', 'squat', i, 60, 10, 100 + i)
    await serie('h1', 'hier', 'squat', 1, 70, 6, 1001)
    const v = await valeursProposees('squat', 'auj', 1, ligne, 'charge')
    expect(v.suggestion).toBeUndefined()
    expect(v.poidsKg).toBe(70)
  })

  it('ignore les séries supprimées', async () => {
    for (let i = 1; i <= 3; i++) await serie(`h${i}`, 'hier', 'squat', i, 80, 10, 1000 + i)
    await serie('a1', 'auj', 'squat', 1, 300, 1, 5000, { deleted: 1 })
    await serie('h4', 'plus-recente', 'squat', 1, 999, 1, 9000, { deleted: 1 })
    expect(await valeursProposees('squat', 'auj', 1, ligne, 'charge')).toMatchObject({ poidsKg: 82.5 })
  })

  it('exercice en durée : reprend la durée précédente, jamais de +2,5 kg', async () => {
    for (let i = 1; i <= 3; i++) await db.series.put({ id: `g${i}`, seanceId: 'hier', exerciceId: 'gainage', numero: i, poidsKg: null, reps: null, dureeS: 60, faiteA: i, updatedAt: 1, dirty: 0, deleted: 0 })
    const v = await valeursProposees('gainage', 'auj', 1, { seriesCibles: 3, repsCibles: '30-60 s' }, 'duree')
    expect(v).toMatchObject({ poidsKg: 0, reps: 0, dureeS: 60, source: { type: 'derniere' } })
    expect(v.suggestion).toBeUndefined()
  })

  it('poids du corps sans lest : pas de suggestion de charge', async () => {
    for (let i = 1; i <= 3; i++) await serie(`t${i}`, 'hier', 'tractions', i, 0, 10, i)
    const v = await valeursProposees('tractions', 'auj', 1, ligne, 'corps')
    expect(v.suggestion).toBeUndefined()
    expect(v).toMatchObject({ poidsKg: 0, reps: 10 })
  })
})

describe('derniereFois', () => {
  it('null sans historique', async () => {
    expect(await derniereFois('squat', 'auj')).toBeNull()
  })
  it('séries de la dernière autre séance, triées par numéro', async () => {
    await serie('h2', 'hier', 'squat', 2, 80, 8, 1002)
    await serie('h1', 'hier', 'squat', 1, 80, 10, 1001)
    await serie('v1', 'vieille', 'squat', 1, 60, 10, 10)
    await serie('a1', 'auj', 'squat', 1, 90, 5, 5000)
    const r = await derniereFois('squat', 'auj')
    expect(r.map((x) => x.id)).toEqual(['h1', 'h2'])
  })
})

describe('séance active (localStorage)', () => {
  it('lecture robuste : rien ou JSON abîmé -> null', () => {
    expect(lireSeanceActive()).toBeNull()
    localStorage.setItem('seanceActive', '{pas du json')
    expect(lireSeanceActive()).toBeNull()
  })
  it('écrire puis effacer, avec l\'événement "seance-active"', () => {
    const ecoute = vi.fn()
    window.addEventListener('seance-active', ecoute)
    ecrireSeanceActive({ seanceId: 'x', index: 2, plan: [] })
    expect(lireSeanceActive()).toEqual({ seanceId: 'x', index: 2, plan: [] })
    ecrireSeanceActive(null)
    expect(lireSeanceActive()).toBeNull()
    expect(localStorage.getItem('seanceActive')).toBeNull()
    expect(ecoute).toHaveBeenCalledTimes(2)
    window.removeEventListener('seance-active', ecoute)
  })
})

describe('demarrerSeance / terminerSeance', () => {
  async function programmeTest() {
    await enregistrer('programmes', { id: 'p1', nom: 'Upper body', categorie: 'principal', ordre: 1, duree: '' })
    await enregistrer('lignes', { id: 'l3', programmeId: 'p1', exerciceId: 'c', ordre: 3, seriesCibles: 2, repsCibles: '15', reposSecondes: 60 })
    await enregistrer('lignes', { id: 'l1', programmeId: 'p1', exerciceId: 'a', ordre: 1, seriesCibles: 4, repsCibles: '6-10', reposSecondes: 150 })
    await enregistrer('lignes', { id: 'l2', programmeId: 'p1', exerciceId: 'b', ordre: 2, seriesCibles: 3, repsCibles: '8-10', reposSecondes: 120 })
    await db.lignes.put({ id: 'l9', programmeId: 'p1', exerciceId: 'supprime', ordre: 0, seriesCibles: 3, repsCibles: '8', reposSecondes: 60, updatedAt: 1, dirty: 1, deleted: 1 })
    await enregistrer('lignes', { id: 'autre', programmeId: 'p2', exerciceId: 'z', ordre: 1, seriesCibles: 3, repsCibles: '8', reposSecondes: 60 })
  }

  it('démarre une séance du programme : séance enregistrée + plan dans l\'ordre, sans lignes supprimées', async () => {
    await programmeTest()
    const avant = Date.now()
    const id = await demarrerSeance('p1')
    const s = await db.seances.get(id)
    expect(s).toMatchObject({ id, date: dateDuJour(), programmeId: 'p1', nomProgramme: 'Upper body', fin: null, note: '', dirty: 1, deleted: 0 })
    expect(s.debut).toBeGreaterThanOrEqual(avant)
    expect(lireSeanceActive()).toEqual({
      seanceId: id,
      index: 0,
      plan: [
        { exerciceId: 'a', seriesCibles: 4, repsCibles: '6-10', reposSecondes: 150 },
        { exerciceId: 'b', seriesCibles: 3, repsCibles: '8-10', reposSecondes: 120 },
        { exerciceId: 'c', seriesCibles: 2, repsCibles: '15', reposSecondes: 60 },
      ],
    })
    expect(synchroBientot).toHaveBeenCalled()
  })

  it('séance libre (sans programme)', async () => {
    const id = await demarrerSeance(null)
    expect(await db.seances.get(id)).toMatchObject({ programmeId: null, nomProgramme: 'Séance libre' })
    expect(lireSeanceActive().plan).toEqual([])
  })

  it('terminer sans séance active -> null', async () => {
    expect(await terminerSeance()).toBeNull()
  })

  it('terminer avec 0 série : la séance est supprimée (douce) et rien n\'est renvoyé', async () => {
    await programmeTest()
    const id = await demarrerSeance('p1')
    synchroBientot.mockClear()
    expect(await terminerSeance()).toBeNull()
    const s = await db.seances.get(id)
    expect(s).toMatchObject({ deleted: 1, dirty: 1, fin: null })
    expect(lireSeanceActive()).toBeNull()
    expect(synchroBientot).toHaveBeenCalled()
  })

  it('terminer avec seulement des séries supprimées compte comme 0 série', async () => {
    const id = await demarrerSeance(null)
    await serie('x1', id, 'squat', 1, 80, 8, Date.now(), { deleted: 1 })
    expect(await terminerSeance()).toBeNull()
    expect((await db.seances.get(id)).deleted).toBe(1)
  })

  it('terminer avec des séries : heure de fin enregistrée et id renvoyé', async () => {
    await programmeTest()
    const id = await demarrerSeance('p1')
    await serie('x1', id, 'a', 1, 80, 8, Date.now())
    const avant = Date.now()
    expect(await terminerSeance()).toBe(id)
    const s = await db.seances.get(id)
    expect(s.deleted).toBe(0)
    expect(s.dirty).toBe(1)
    expect(s.fin).toBeGreaterThanOrEqual(avant)
    expect(lireSeanceActive()).toBeNull()
  })

  it('séance active qui pointe vers une séance disparue : on nettoie sans planter', async () => {
    ecrireSeanceActive({ seanceId: 'nexiste-pas', index: 0, plan: [] })
    expect(await terminerSeance()).toBeNull()
    expect(lireSeanceActive()).toBeNull()
    expect(await db.seances.count()).toBe(0)
  })
})

describe('durée visée', () => {
  it('lit les secondes et les minutes', async () => {
    const { dureeCible } = await import('./seanceActive')
    expect(dureeCible('30-45 s')).toBe(30)
    expect(dureeCible('8 min')).toBe(480)
    expect(dureeCible('20 s / côté')).toBe(20)
    expect(dureeCible('max')).toBe(30)
    expect(dureeCible(null, 45)).toBe(45)
  })
})
