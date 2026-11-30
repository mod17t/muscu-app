import 'fake-indexeddb/auto'
import { describe, it, expect, vi, beforeAll } from 'vitest'

// Faux Supabase en mémoire : assez pour tester la logique de synchro.
const distant = {}
let horloge = 0
const fauxSupabase = {
  from(table) {
    distant[table] ??= new Map()
    const lignes = distant[table]
    return {
      upsert(rows, { onConflict }) {
        const cles = onConflict.split(',').filter((c) => c !== 'user_id')
        for (const r of rows) {
          horloge++
          lignes.set(cles.map((c) => r[c]).join('|'), { ...r, user_id: 'u1', synced_at: new Date(horloge * 1000).toISOString() })
        }
        return Promise.resolve({ error: null })
      },
      select() {
        let depuis = ''
        const q = {
          gt(_c, v) { depuis = v; return q },
          order() { return q },
          limit() {
            const data = [...lignes.values()].filter((r) => r.synced_at > depuis).sort((a, b) => a.synced_at.localeCompare(b.synced_at))
            return Promise.resolve({ data, error: null })
          },
        }
        return q
      },
    }
  },
}

vi.mock('./supabase', () => ({
  supabase: fauxSupabase,
  utilisateurConnecte: async () => ({ id: 'u1' }),
  cloudConfigure: () => true,
}))

const { db, enregistrer, supprimer } = await import('./db')
const { installerProgrammeDefaut } = await import('./programmeDefaut')
const { synchroniser } = await import('./sync')

beforeAll(() => { Object.defineProperty(navigator, 'onLine', { value: true, configurable: true }) })

async function nouveauTelephone() {
  await db.delete()
  await db.open()
}

describe('synchro', () => {
  it('envoie le programme par défaut et les modifications', async () => {
    await installerProgrammeDefaut()
    const upper = await db.programmes.get('prog-upper')
    await enregistrer('programmes', { ...upper, nom: 'Upper V2' })
    await enregistrer('pesees', { date: '2026-11-30', poidsKg: 84.6 })
    await enregistrer('series', { id: 's1', seanceId: 'x', exerciceId: 'squat', numero: 1, poidsKg: 80, reps: 8, dureeS: null, faiteA: 1 })
    const r = await synchroniser()
    expect(r.ok).toBe(true)
    expect(distant.programmes.get('prog-upper').nom).toBe('Upper V2')
    expect(distant.series.get('s1').poids_kg).toBe(80)
    expect(distant.pesees.get('2026-11-30').poids_kg).toBe(84.6)
    expect(await db.programmes.where('dirty').equals(1).count()).toBe(0)
  })

  it('un nouveau téléphone récupère les modifs au lieu de les écraser avec le programme par défaut', async () => {
    await nouveauTelephone()
    await installerProgrammeDefaut()
    expect((await db.programmes.get('prog-upper')).nom).toBe('Upper body')
    await synchroniser()
    expect((await db.programmes.get('prog-upper')).nom).toBe('Upper V2')
    expect(distant.programmes.get('prog-upper').nom).toBe('Upper V2')
    const s = await db.series.get('s1')
    expect(s.poidsKg).toBe(80)
    expect(s.dirty).toBe(0)
    expect((await db.pesees.get('2026-11-30')).poidsKg).toBe(84.6)
  })

  it('les suppressions se propagent', async () => {
    await supprimer('programmes', 'prog-bonus-abdos')
    await synchroniser()
    expect(distant.programmes.get('prog-bonus-abdos').deleted).toBe(true)
  })
})
