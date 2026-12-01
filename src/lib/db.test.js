import 'fake-indexeddb/auto'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// localStorage minimal (environnement node)
const stockage = new Map()
globalThis.localStorage = {
  getItem: (k) => (stockage.has(k) ? stockage.get(k) : null),
  setItem: (k, v) => stockage.set(k, String(v)),
  removeItem: (k) => stockage.delete(k),
  clear: () => stockage.clear(),
}

const {
  db, TABLES_SYNC, enregistrer, enregistrerTout, supprimer, vivants, lireMeta, ecrireMeta,
  dateDuJour, nouvelId, effacerDonneesLocales,
} = await import('./db')

beforeEach(async () => {
  stockage.clear()
  await Promise.all(db.tables.map((t) => t.clear()))
})
afterEach(() => vi.restoreAllMocks())

describe('schéma', () => {
  it('11 tables synchronisées + meta, version 5 (recettes partagées)', async () => {
    await db.open()
    expect(db.verno).toBe(5)
    expect(Object.keys(TABLES_SYNC).sort()).toEqual(['courses', 'exercices', 'favoris', 'lignes', 'menus', 'pesees', 'presences', 'programmes', 'recettesPerso', 'seances', 'series'])
    expect(db.tables.map((t) => t.name).sort()).toEqual(['courses', 'exercices', 'favoris', 'lignes', 'menus', 'meta', 'pesees', 'presences', 'programmes', 'recettesPerso', 'seances', 'series'])
    expect(TABLES_SYNC.menus).toEqual({ distant: 'menus', cle: 'id' })
    expect(TABLES_SYNC.favoris).toEqual({ distant: 'recettes_favorites', cle: 'id' })
    expect(TABLES_SYNC.presences).toEqual({ distant: 'jours_presence', cle: 'date' })
    expect(TABLES_SYNC.lignes).toEqual({ distant: 'lignes_programme', cle: 'id' })
    expect(TABLES_SYNC.pesees.cle).toBe('date')
  })
})

describe('enregistrer / supprimer', () => {
  it('enregistrer marque la ligne à envoyer (updatedAt, dirty = 1, deleted = 0)', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234)
    await enregistrer('exercices', { id: 'e1', nom: 'Squat', type: 'charge', updatedAt: 1, dirty: 0, deleted: 0 })
    expect(await db.exercices.get('e1')).toEqual({ id: 'e1', nom: 'Squat', type: 'charge', updatedAt: 1234, dirty: 1, deleted: 0 })
  })

  it('enregistrer une ligne supprimée la "ressuscite" (deleted repasse à 0)', async () => {
    await db.exercices.put({ id: 'e1', nom: 'A', updatedAt: 1, dirty: 0, deleted: 1 })
    await enregistrer('exercices', { ...(await db.exercices.get('e1')), nom: 'B' })
    expect(await db.exercices.get('e1')).toMatchObject({ nom: 'B', deleted: 0, dirty: 1 })
  })

  it('enregistrerTout : même horodatage pour toutes les lignes', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(999)
    await enregistrerTout('pesees', [{ date: '2026-11-01', poidsKg: 80 }, { date: '2026-11-08', poidsKg: 80.4 }])
    const p = await db.pesees.toArray()
    expect(p).toHaveLength(2)
    for (const x of p) expect(x).toMatchObject({ updatedAt: 999, dirty: 1, deleted: 0 })
  })

  it('supprimer = suppression douce, les autres champs sont gardés', async () => {
    await db.series.put({ id: 's1', seanceId: 'x', poidsKg: 80, reps: 8, updatedAt: 1, dirty: 0, deleted: 0 })
    vi.spyOn(Date, 'now').mockReturnValue(5000)
    await supprimer('series', 's1')
    expect(await db.series.get('s1')).toEqual({ id: 's1', seanceId: 'x', poidsKg: 80, reps: 8, updatedAt: 5000, dirty: 1, deleted: 1 })
  })

  it('supprimer par date (presences, pesees)', async () => {
    await enregistrer('presences', { date: '2026-11-30', statut: 'REPOS', source: 'MANUEL' })
    await supprimer('presences', '2026-11-30')
    expect((await db.presences.get('2026-11-30')).deleted).toBe(1)
  })

  it('supprimer une clé inconnue ne crée rien', async () => {
    await supprimer('series', 'inconnue')
    expect(await db.series.count()).toBe(0)
  })

  it('vivants filtre les lignes supprimées', () => {
    expect(vivants([{ id: 1, deleted: 0 }, { id: 2, deleted: 1 }, { id: 3 }]).map((o) => o.id)).toEqual([1, 3])
  })
})

describe('meta, dates, identifiants', () => {
  it('lireMeta renvoie la valeur par défaut si absente', async () => {
    expect(await lireMeta('x')).toBeNull()
    expect(await lireMeta('x', 'def')).toBe('def')
    await ecrireMeta('x', { a: 1 })
    expect(await lireMeta('x', 'def')).toEqual({ a: 1 })
    await ecrireMeta('x', 0)
    expect(await lireMeta('x', 'def')).toBe(0)
  })

  it('dateDuJour : date locale AAAA-MM-JJ (pas UTC)', () => {
    expect(dateDuJour(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(dateDuJour(new Date(2026, 10, 30, 23, 59, 59))).toBe('2026-11-30')
    expect(dateDuJour(new Date(2026, 11, 1, 0, 0, 1))).toBe('2026-12-01')
    expect(dateDuJour()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('nouvelId : UUID unique', () => {
    const ids = new Set(Array.from({ length: 200 }, nouvelId))
    expect(ids.size).toBe(200)
    for (const id of ids) expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })
})

describe('effacerDonneesLocales (déconnexion)', () => {
  it('vide les 9 tables, la meta et les clés locales de l\'appli', async () => {
    for (const t of Object.keys(TABLES_SYNC)) {
      const cle = TABLES_SYNC[t].cle
      await db.table(t).put({ [cle]: cle === 'date' ? '2026-11-30' : 'x', updatedAt: 1, dirty: 1, deleted: 0 })
    }
    await ecrireMeta('proprietaire', 'u1')
    await ecrireMeta('programmeDefautInstalle', true)
    for (const k of ['seanceActive', 'minuteurRepos', 'notifRepos', 'clePush', 'autre-cle']) localStorage.setItem(k, '1')

    await effacerDonneesLocales()

    for (const t of Object.keys(TABLES_SYNC)) expect(await db.table(t).count(), t).toBe(0)
    expect(await db.meta.count()).toBe(0)
    for (const k of ['seanceActive', 'minuteurRepos', 'notifRepos', 'clePush']) expect(localStorage.getItem(k), k).toBeNull()
    expect(localStorage.getItem('autre-cle')).toBe('1')
  })

  it('la base reste utilisable après', async () => {
    await effacerDonneesLocales()
    await enregistrer('pesees', { date: '2026-12-01', poidsKg: 85 })
    expect(await db.pesees.count()).toBe(1)
  })
})
