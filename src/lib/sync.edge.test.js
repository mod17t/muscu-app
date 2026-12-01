import 'fake-indexeddb/auto'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// --- Faux navigateur (environnement node) ---
const stockage = new Map()
globalThis.localStorage = {
  getItem: (k) => (stockage.has(k) ? stockage.get(k) : null),
  setItem: (k, v) => stockage.set(k, String(v)),
  removeItem: (k) => stockage.delete(k),
  clear: () => stockage.clear(),
}
const enLigne = (v) => Object.defineProperty(navigator, 'onLine', { value: v, configurable: true })

// --- Faux Supabase : un "cloud" par utilisateur (comme RLS), limit() respecté, erreurs injectables ---
const etat = { user: null, cloud: {}, horloge: 0, avantUpsert: null, erreurs: {}, appels: [] }
const T0 = Date.UTC(2026, 0, 1)
const prochainSyncedAt = () => new Date(T0 + ++etat.horloge * 1000).toISOString()
const tableCloud = (uid, table) => ((etat.cloud[uid] ??= {})[table] ??= new Map())

const fauxSupabase = {
  from(table) {
    const uid = etat.user?.id
    return {
      async upsert(rows, { onConflict }) {
        etat.appels.push({ op: 'upsert', table, n: rows.length })
        const err = etat.erreurs.upsert?.[table]
        const e = typeof err === 'function' ? err(rows) : err ? { message: err } : null
        if (e) return { error: e }
        if (etat.avantUpsert) await etat.avantUpsert(table, rows)
        const cles = onConflict.split(',').filter((c) => c !== 'user_id')
        for (const r of rows) tableCloud(uid, table).set(cles.map((c) => r[c]).join('|'), { ...r, user_id: uid, synced_at: prochainSyncedAt() })
        return { error: null }
      },
      select() {
        let depuis = ''
        const q = {
          gt(_col, v) { depuis = v; return q },
          order() { return q },
          async limit(n) {
            if (etat.erreurs.select?.[table]) return { data: null, error: { message: etat.erreurs.select[table] } }
            const data = [...tableCloud(uid, table).values()]
              .filter((r) => r.synced_at > depuis)
              .sort((a, b) => a.synced_at.localeCompare(b.synced_at))
              .slice(0, n)
              .map((r) => ({ ...r }))
            etat.appels.push({ op: 'select', table, n, depuis, recu: data.length })
            return { data, error: null }
          },
        }
        return q
      },
    }
  },
}

vi.mock('./supabase', () => ({
  supabase: fauxSupabase,
  utilisateurConnecte: async () => etat.user,
  cloudConfigure: () => true,
}))

const { db, enregistrer, supprimer, lireMeta, ecrireMeta, vivants } = await import('./db')
const { synchroniser, suspendreSynchro, reprendreSynchro, compterNonEnvoyees, A_ENVOYER, REFUSEE } = await import('./sync')

// Une ligne écrite "par un autre appareil" directement dans le cloud.
function ecrireCloud(uid, table, cle, ligne) {
  tableCloud(uid, table).set(cle, { deleted: false, ...ligne, user_id: uid, synced_at: prochainSyncedAt() })
}
const programmeCloud = (id, nom, updatedAt, deleted = false) =>
  ({ id, nom, categorie: 'perso', ordre: 9, duree: null, updated_at: updatedAt, deleted })
const serieCloud = (i) => ({
  id: `s${String(i).padStart(5, '0')}`, seance_id: 'x', exercice_id: 'squat', numero: 1, poids_kg: 80, reps: 8,
  duree_s: null, faite_a: i, updated_at: i, deleted: false,
})
const appels = (op, table) => etat.appels.filter((a) => a.op === op && a.table === table)
const dormir = (ms) => new Promise((r) => setTimeout(r, ms))

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()))
  stockage.clear()
  Object.assign(etat, { user: { id: 'u1' }, cloud: {}, avantUpsert: null, erreurs: {}, appels: [] })
  enLigne(true)
})
afterEach(() => reprendreSynchro())

describe('garde propriétaire (un téléphone = un compte)', () => {
  it('première synchro : rien n\'est effacé, les données locales partent dans le compte', async () => {
    await enregistrer('programmes', { id: 'p-local', nom: 'Local', categorie: 'perso', ordre: 1, duree: null })
    expect(await synchroniser()).toEqual({ ok: true })
    expect(await lireMeta('proprietaire')).toBe('u1')
    expect(tableCloud('u1', 'programmes').get('p-local').nom).toBe('Local')
    expect((await db.programmes.get('p-local')).dirty).toBe(0)
  })

  it('même compte : rien n\'est effacé', async () => {
    await ecrireMeta('proprietaire', 'u1')
    await enregistrer('pesees', { date: '2026-11-30', poidsKg: 84 })
    localStorage.setItem('seanceActive', '{"seanceId":"a"}')
    await synchroniser()
    expect(await db.pesees.count()).toBe(1)
    expect(localStorage.getItem('seanceActive')).not.toBeNull()
  })

  it('autre compte : tout est effacé AVANT la réception, rien n\'est envoyé dans le mauvais compte', async () => {
    await ecrireMeta('proprietaire', 'ancien')
    await ecrireMeta('derniereReception:programmes', '2999-01-01T00:00:00Z') // doit être oublié
    await enregistrer('series', { id: 's-ancien', seanceId: 'x', exerciceId: 'squat', numero: 1, poidsKg: 100, reps: 5, dureeS: null, faiteA: 1 })
    await enregistrer('programmes', { id: 'p-ancien', nom: 'Secret', categorie: 'perso', ordre: 1, duree: null })
    for (const k of ['seanceActive', 'minuteurRepos', 'notifRepos', 'clePush']) localStorage.setItem(k, 'x')
    ecrireCloud('u2', 'programmes', 'p-u2', programmeCloud('p-u2', 'Programme de u2', 10))

    etat.user = { id: 'u2' }
    expect(await synchroniser()).toEqual({ ok: true })

    expect(await db.series.get('s-ancien')).toBeUndefined()
    expect((await db.programmes.toArray()).map((p) => p.id)).toEqual(['p-u2'])
    expect((await db.programmes.get('p-u2')).dirty).toBe(0)
    expect(tableCloud('u2', 'series').size).toBe(0)
    expect(tableCloud('u2', 'programmes').has('p-ancien')).toBe(false)
    for (const k of ['seanceActive', 'minuteurRepos', 'notifRepos', 'clePush']) expect(localStorage.getItem(k), k).toBeNull()
    expect(await lireMeta('proprietaire')).toBe('u2')
  })
})

describe('envoi', () => {
  it('une ligne modifiée pendant l\'envoi garde dirty = 1 et repart à la synchro suivante', async () => {
    await enregistrer('programmes', { id: 'p1', nom: 'V1', categorie: 'perso', ordre: 1, duree: null })
    let fait = false
    etat.avantUpsert = async (table) => {
      if (table !== 'programmes' || fait) return
      fait = true
      await dormir(5)
      await enregistrer('programmes', { ...(await db.programmes.get('p1')), nom: 'V2' })
    }
    await synchroniser()
    expect(tableCloud('u1', 'programmes').get('p1').nom).toBe('V1')
    expect(await db.programmes.get('p1')).toMatchObject({ nom: 'V2', dirty: 1 })

    etat.avantUpsert = null
    await synchroniser()
    expect(tableCloud('u1', 'programmes').get('p1').nom).toBe('V2')
    expect((await db.programmes.get('p1')).dirty).toBe(0)
  })

  it('une ligne supprimée pendant l\'envoi garde dirty = 1 et la suppression part ensuite', async () => {
    await enregistrer('series', { id: 'r1', seanceId: 'x', exerciceId: 'squat', numero: 1, poidsKg: 80, reps: 8, dureeS: null, faiteA: 1 })
    etat.avantUpsert = async (table) => {
      if (table !== 'series') return
      etat.avantUpsert = null
      await dormir(5)
      await supprimer('series', 'r1')
    }
    await synchroniser()
    expect(tableCloud('u1', 'series').get('r1').deleted).toBe(false)
    expect(await db.series.get('r1')).toMatchObject({ deleted: 1, dirty: 1 })
    await synchroniser()
    expect(tableCloud('u1', 'series').get('r1').deleted).toBe(true)
    expect((await db.series.get('r1')).dirty).toBe(0)
  })

  it('envoi par paquets de 200 lignes', async () => {
    await db.series.bulkPut(Array.from({ length: 450 }, (_, i) => ({
      id: `r${i}`, seanceId: 'x', exerciceId: 'squat', numero: 1, poidsKg: 80, reps: 8, dureeS: null, faiteA: i, updatedAt: i + 1, dirty: 1, deleted: 0,
    })))
    await synchroniser()
    expect(appels('upsert', 'series').map((a) => a.n)).toEqual([200, 200, 50])
    expect(await db.series.where('dirty').equals(1).count()).toBe(0)
    expect(tableCloud('u1', 'series').size).toBe(450)
  })

  it('format envoyé : snake_case, deleted booléen, jamais "dirty"', async () => {
    await enregistrer('series', { id: 'r1', seanceId: 'sx', exerciceId: 'squat', numero: 2, poidsKg: 82.5, reps: 8, dureeS: null, faiteA: 77 })
    await synchroniser()
    const r = tableCloud('u1', 'series').get('r1')
    expect(r).toMatchObject({ id: 'r1', seance_id: 'sx', exercice_id: 'squat', numero: 2, poids_kg: 82.5, reps: 8, duree_s: null, faite_a: 77, deleted: false })
    expect(r).not.toHaveProperty('dirty')
    expect(r).not.toHaveProperty('seanceId')
  })

  it('n\'envoie rien quand rien n\'a changé', async () => {
    await enregistrer('pesees', { date: '2026-11-30', poidsKg: 84 })
    await synchroniser()
    etat.appels = []
    await synchroniser()
    expect(etat.appels.filter((a) => a.op === 'upsert')).toEqual([])
  })

  it('erreur d\'envoi : la synchro échoue avec le nom de la table et les lignes restent à envoyer', async () => {
    await enregistrer('series', { id: 'r1', seanceId: 'x', exerciceId: 'squat', numero: 1, poidsKg: 80, reps: 8, dureeS: null, faiteA: 1 })
    etat.erreurs.upsert = { series: 'JWT expired' }
    await expect(synchroniser()).rejects.toThrow('series : JWT expired')
    expect((await db.series.get('r1')).dirty).toBe(1)
    etat.erreurs = {}
    await synchroniser()
    expect((await db.series.get('r1')).dirty).toBe(0)
  })

  // Avant correction : une ligne refusée par Postgres arrêtait la synchro des tables suivantes à chaque essai.
  it('régression : une table en erreur ne bloque pas l\'envoi des tables suivantes', async () => {
    await enregistrer('seances', { id: 's1', date: '2026-11-30', programmeId: null, nomProgramme: 'X', debut: 1, fin: 2, note: null })
    await enregistrer('pesees', { date: '2026-11-30', poidsKg: 84 })
    etat.erreurs.upsert = { seances: 'fetch failed' }
    await expect(synchroniser()).rejects.toThrow('seances : fetch failed')
    expect(tableCloud('u1', 'pesees').has('2026-11-30')).toBe(true)
    expect((await db.seances.get('s1')).dirty).toBe(A_ENVOYER)
  })
})

describe('lignes refusées (dirty = 2)', () => {
  const serie = (id, extra = {}) => ({ id, seanceId: 'x', exerciceId: 'squat', numero: 1, poidsKg: 80, reps: 8, dureeS: null, faiteA: 1, updatedAt: 10, dirty: 1, deleted: 0, ...extra })

  it('une ligne locale que Postgres refuserait n\'est pas envoyée, les autres partent', async () => {
    await db.seances.bulkPut([
      { id: 'mauvaise', date: '2026-13-45', programmeId: null, nomProgramme: 'X', debut: 1, fin: 2, note: null, updatedAt: 5, dirty: 1, deleted: 0 },
      { id: 'bonne', date: '2026-11-30', programmeId: null, nomProgramme: 'X', debut: 1, fin: 2, note: null, updatedAt: 5, dirty: 1, deleted: 0 },
    ])
    expect(await synchroniser()).toEqual({ ok: true, refusees: 1 })
    expect([...tableCloud('u1', 'seances').keys()]).toEqual(['bonne'])
    expect((await db.seances.get('mauvaise')).dirty).toBe(REFUSEE)
    expect(await compterNonEnvoyees()).toEqual({ enAttente: 0, refusees: 1 })
    etat.appels = []
    expect(await synchroniser()).toEqual({ ok: true })
    expect(appels('upsert', 'seances')).toEqual([])
  })

  it('« Synchroniser » (reessayerRefusees) la retente ; corrigée, elle part', async () => {
    await db.seances.put({ id: 'm', date: '2026-02-30', programmeId: null, nomProgramme: 'X', debut: 1, fin: 2, note: null, updatedAt: 5, dirty: 1, deleted: 0 })
    await synchroniser()
    expect(await synchroniser({ reessayerRefusees: true })).toEqual({ ok: true, refusees: 1 })
    await enregistrer('seances', { ...(await db.seances.get('m')), date: '2026-02-28' })
    expect(await synchroniser()).toEqual({ ok: true })
    expect(tableCloud('u1', 'seances').get('m').date).toBe('2026-02-28')
    expect((await db.seances.get('m')).dirty).toBe(0)
  })

  it('le serveur refuse une ligne d\'un paquet (code 23514) : envoi une par une, seule la mauvaise est refusée', async () => {
    await db.series.bulkPut([serie('a'), serie('b'), serie('mauvaise'), serie('c')])
    etat.erreurs.upsert = {
      series: (rows) => (rows.some((r) => r.id === 'mauvaise') ? { code: '23514', message: 'violates check constraint' } : null),
    }
    expect(await synchroniser()).toEqual({ ok: true, refusees: 1 })
    expect([...tableCloud('u1', 'series').keys()].sort()).toEqual(['a', 'b', 'c'])
    expect((await db.series.get('mauvaise')).dirty).toBe(REFUSEE)
    for (const id of ['a', 'b', 'c']) expect((await db.series.get(id)).dirty).toBe(0)
  })

  it('erreur réseau ou de session (sans code de donnée) : les lignes restent à envoyer, pas refusées', async () => {
    await db.series.bulkPut([serie('a'), serie('b')])
    etat.erreurs.upsert = { series: () => ({ code: 'PGRST301', message: 'JWT expired' }) }
    await expect(synchroniser()).rejects.toThrow('series : JWT expired')
    expect(await compterNonEnvoyees()).toEqual({ enAttente: 2, refusees: 0 })
  })

  it('une ligne refusée modifiée par l\'utilisateur repart dans la file', async () => {
    await db.series.put(serie('r', { dirty: REFUSEE }))
    await enregistrer('series', { ...(await db.series.get('r')), reps: 9 })
    expect((await db.series.get('r')).dirty).toBe(A_ENVOYER)
    await synchroniser()
    expect(tableCloud('u1', 'series').get('r').reps).toBe(9)
  })
})

describe('réception : lignes mal formées venant du cloud', () => {
  it('sont ignorées sans bloquer les autres ni la suite', async () => {
    ecrireCloud('u1', 'series', 'ok1', { ...serieCloud(1), id: 'ok1' })
    ecrireCloud('u1', 'series', 'neg', { ...serieCloud(2), id: 'neg', poids_kg: -5 })
    ecrireCloud('u1', 'series', 'html', { ...serieCloud(3), id: 'html', reps: '<b>8</b>' })
    ecrireCloud('u1', 'pesees', '2026-02-30', { date: '2026-02-30', poids_kg: 80, updated_at: 1 })
    ecrireCloud('u1', 'series', 'ok2', { ...serieCloud(4), id: 'ok2', colonne_en_plus: 'x' })
    expect(await synchroniser()).toEqual({ ok: true })
    expect((await db.series.toArray()).map((x) => x.id).sort()).toEqual(['ok1', 'ok2'])
    expect(await db.series.get('ok2')).not.toHaveProperty('colonneEnPlus')
    expect(await db.pesees.count()).toBe(0)
    expect(await lireMeta('derniereReception:series')).toBe([...tableCloud('u1', 'series').values()].at(-1).synced_at)
  })
})

describe('suspendre la synchro (déconnexion)', () => {
  it('la synchro en cours s\'arrête avant sa prochaine écriture locale, puis plus rien jusqu\'à la reprise', async () => {
    let liberer
    const barriere = new Promise((r) => { liberer = r })
    etat.avantUpsert = async (table) => { if (table === 'exercices') await barriere }
    await enregistrer('exercices', { id: 'e1', nom: 'Squat', muscle: null, type: 'charge' })
    const enVol = synchroniser().then(() => 'fini', (e) => e.message)
    await dormir(30)
    const suspension = suspendreSynchro()
    liberer()
    await suspension
    expect(await enVol).toBe('Synchro interrompue.')
    expect((await db.exercices.get('e1')).dirty).toBe(A_ENVOYER)
    expect(await synchroniser()).toEqual({ ok: false, raison: 'pause' })
    etat.avantUpsert = null
    reprendreSynchro()
    expect(await synchroniser()).toEqual({ ok: true })
    expect((await db.exercices.get('e1')).dirty).toBe(0)
  })
})

describe('réception', () => {
  it('pagination : 2 500 lignes reçues en 3 pages de 1 000', async () => {
    for (let i = 1; i <= 2500; i++) ecrireCloud('u1', 'series', `s${i}`, serieCloud(i))
    await synchroniser()
    expect(await db.series.count()).toBe(2500)
    const pages = appels('select', 'series')
    expect(pages.map((p) => p.recu)).toEqual([1000, 1000, 500])
    expect(pages.every((p) => p.n === 1000)).toBe(true)
    expect(pages[1].depuis > pages[0].depuis && pages[2].depuis > pages[1].depuis).toBe(true)
    const derniere = [...tableCloud('u1', 'series').values()].at(-1).synced_at
    expect(await lireMeta('derniereReception:series')).toBe(derniere)
    expect(await db.series.where('dirty').equals(1).count()).toBe(0)
  })

  it('pile 1 000 lignes : une page vide en plus, rien de perdu', async () => {
    for (let i = 1; i <= 1000; i++) ecrireCloud('u1', 'series', `s${i}`, serieCloud(i))
    await synchroniser()
    expect(appels('select', 'series').map((p) => p.recu)).toEqual([1000, 0])
    expect(await db.series.count()).toBe(1000)
  })

  it('synchro suivante : ne redemande que ce qui a changé', async () => {
    for (let i = 1; i <= 3; i++) ecrireCloud('u1', 'series', `s${i}`, serieCloud(i))
    await synchroniser()
    ecrireCloud('u1', 'series', 's4', serieCloud(4))
    etat.appels = []
    await synchroniser()
    expect(appels('select', 'series').map((p) => p.recu)).toEqual([1])
    expect(await db.series.count()).toBe(4)
  })

  it('format reçu : camelCase, numeric en texte -> nombre, colonnes serveur retirées, dirty = 0', async () => {
    ecrireCloud('u1', 'series', 'r1', { ...serieCloud(1), id: 'r1', poids_kg: '82.50' })
    ecrireCloud('u1', 'pesees', '2026-11-30', { date: '2026-11-30', poids_kg: '84.60', updated_at: 3, deleted: true })
    await synchroniser()
    const r = await db.series.get('r1')
    expect(r).toMatchObject({ seanceId: 'x', exerciceId: 'squat', poidsKg: 82.5, faiteA: 1, updatedAt: 1, dirty: 0, deleted: 0 })
    expect(r).not.toHaveProperty('user_id')
    expect(r).not.toHaveProperty('syncedAt')
    expect(r).not.toHaveProperty('synced_at')
    expect(await db.pesees.get('2026-11-30')).toMatchObject({ poidsKg: 84.6, deleted: 1, dirty: 0 })
  })

  it('dernière modification gagnante (updatedAt)', async () => {
    await db.programmes.bulkPut([
      { id: 'local-recent', nom: 'Local', categorie: 'perso', ordre: 1, duree: null, updatedAt: 200, dirty: 1, deleted: 0 },
      { id: 'cloud-recent', nom: 'Local', categorie: 'perso', ordre: 1, duree: null, updatedAt: 100, dirty: 1, deleted: 0 },
      { id: 'egalite', nom: 'Local', categorie: 'perso', ordre: 1, duree: null, updatedAt: 150, dirty: 1, deleted: 0 },
      { id: 'deja-envoye', nom: 'Local', categorie: 'perso', ordre: 1, duree: null, updatedAt: 999, dirty: 0, deleted: 0 },
    ])
    ecrireCloud('u1', 'programmes', 'local-recent', programmeCloud('local-recent', 'Cloud', 100))
    ecrireCloud('u1', 'programmes', 'cloud-recent', programmeCloud('cloud-recent', 'Cloud', 200))
    ecrireCloud('u1', 'programmes', 'egalite', programmeCloud('egalite', 'Cloud', 150))
    ecrireCloud('u1', 'programmes', 'deja-envoye', programmeCloud('deja-envoye', 'Cloud', 1))
    await synchroniser()
    const nom = async (id) => (await db.programmes.get(id)).nom
    expect(await nom('local-recent')).toBe('Local')
    expect(tableCloud('u1', 'programmes').get('local-recent').nom).toBe('Local')
    expect(await nom('cloud-recent')).toBe('Cloud')
    expect(tableCloud('u1', 'programmes').get('cloud-recent').nom).toBe('Cloud')
    expect(await nom('egalite')).toBe('Cloud')
    expect(await nom('deja-envoye')).toBe('Cloud')
  })
})

describe('suppressions', () => {
  it('suppression locale -> deleted = true dans le cloud', async () => {
    await enregistrer('programmes', { id: 'p1', nom: 'A', categorie: 'perso', ordre: 1, duree: null })
    await synchroniser()
    await supprimer('programmes', 'p1')
    await synchroniser()
    expect(tableCloud('u1', 'programmes').get('p1').deleted).toBe(true)
    expect((await db.programmes.get('p1')).dirty).toBe(0)
  })

  it('suppression faite sur un autre appareil -> supprimée ici aussi', async () => {
    await enregistrer('programmes', { id: 'p1', nom: 'A', categorie: 'perso', ordre: 1, duree: null })
    await synchroniser()
    const t = tableCloud('u1', 'programmes').get('p1').updated_at
    ecrireCloud('u1', 'programmes', 'p1', programmeCloud('p1', 'A', t + 10, true))
    await synchroniser()
    expect((await db.programmes.get('p1')).deleted).toBe(1)
    expect(vivants(await db.programmes.toArray())).toHaveLength(0)
  })

  it('suppression distante plus récente que ma modif locale -> la suppression gagne', async () => {
    await db.programmes.put({ id: 'p1', nom: 'Modifié ici', categorie: 'perso', ordre: 1, duree: null, updatedAt: 100, dirty: 1, deleted: 0 })
    ecrireCloud('u1', 'programmes', 'p1', programmeCloud('p1', 'A', 200, true))
    await synchroniser()
    expect(await db.programmes.get('p1')).toMatchObject({ deleted: 1, dirty: 0 })
    expect(tableCloud('u1', 'programmes').get('p1').deleted).toBe(true)
  })

  it('ma modif locale plus récente qu\'une suppression distante -> ma modif gagne', async () => {
    await db.programmes.put({ id: 'p1', nom: 'Modifié ici', categorie: 'perso', ordre: 1, duree: null, updatedAt: 300, dirty: 1, deleted: 0 })
    ecrireCloud('u1', 'programmes', 'p1', programmeCloud('p1', 'A', 200, true))
    await synchroniser()
    expect(await db.programmes.get('p1')).toMatchObject({ nom: 'Modifié ici', deleted: 0, dirty: 0 })
    expect(tableCloud('u1', 'programmes').get('p1')).toMatchObject({ nom: 'Modifié ici', deleted: false })
  })
})

describe('conditions de synchro', () => {
  it('hors ligne : rien n\'est appelé', async () => {
    enLigne(false)
    expect(await synchroniser()).toEqual({ ok: false, raison: 'hors-ligne' })
    expect(etat.appels).toEqual([])
  })

  it('non connecté : rien n\'est appelé', async () => {
    etat.user = null
    expect(await synchroniser()).toEqual({ ok: false, raison: 'non-connecte' })
    expect(etat.appels).toEqual([])
  })

  it('deux appels en même temps = une seule synchro', async () => {
    await enregistrer('pesees', { date: '2026-11-30', poidsKg: 84 })
    const [a, b] = [synchroniser(), synchroniser()]
    expect(a).toBe(b)
    await a
    expect(appels('upsert', 'pesees')).toHaveLength(1)
  })

  it('erreur de lecture : message avec le nom de la table', async () => {
    etat.erreurs.select = { exercices: 'permission denied' }
    await expect(synchroniser()).rejects.toThrow('exercices : permission denied')
  })

  it('note l\'heure de la dernière synchro réussie', async () => {
    const avant = Date.now()
    await synchroniser()
    expect(await lireMeta('derniereSynchro')).toBeGreaterThanOrEqual(avant)
  })
})
