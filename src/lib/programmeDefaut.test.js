import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { db, enregistrer, supprimer, lireMeta, ecrireMeta } from './db'
import { installerProgrammeDefaut } from './programmeDefaut'
import { valider } from './validation'

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()))
})

describe('programme par défaut', () => {
  it('installe les 5 programmes (Upper, Lower, Full body, Bonus bras, Bonus abdos)', async () => {
    await installerProgrammeDefaut()
    const progs = (await db.programmes.toArray()).sort((a, b) => a.ordre - b.ordre)
    expect(progs.map((p) => [p.id, p.nom, p.categorie, p.ordre])).toEqual([
      ['prog-upper', 'Upper body', 'principal', 1],
      ['prog-lower', 'Lower body', 'principal', 2],
      ['prog-full', 'Full body', 'principal', 3],
      ['prog-bonus-bras', 'Bonus bras', 'bonus', 4],
      ['prog-bonus-abdos', 'Bonus abdos', 'bonus', 5],
    ])
    expect(await lireMeta('programmeDefautInstalle')).toBe(true)
  })

  it('lignes : bon nombre par programme, ordre 1..n, id fixes, exercices existants', async () => {
    await installerProgrammeDefaut()
    const lignes = await db.lignes.toArray()
    const exos = new Set((await db.exercices.toArray()).map((e) => e.id))
    const nb = {}
    for (const l of lignes) nb[l.programmeId] = (nb[l.programmeId] ?? 0) + 1
    expect(nb).toEqual({ 'prog-upper': 8, 'prog-lower': 7, 'prog-full': 9, 'prog-bonus-bras': 4, 'prog-bonus-abdos': 4 })
    for (const l of lignes) {
      expect(exos.has(l.exerciceId)).toBe(true)
      expect(l.id).toBe(`${l.programmeId}-${l.ordre}`)
    }
    for (const pid of Object.keys(nb)) {
      const ordres = lignes.filter((l) => l.programmeId === pid).map((l) => l.ordre).sort((a, b) => a - b)
      expect(ordres).toEqual(Array.from({ length: nb[pid] }, (_, i) => i + 1))
    }
    expect(await db.lignes.get('prog-upper-1')).toMatchObject({ exerciceId: 'inc-halteres', seriesCibles: 4, repsCibles: '6-10', reposSecondes: 150 })
    expect(await db.lignes.get('prog-bonus-abdos-3')).toMatchObject({ exerciceId: 'gainage', repsCibles: '30-60 s' })
  })

  it('27 exercices avec un type valide (gainage en durée, tractions au poids du corps)', async () => {
    await installerProgrammeDefaut()
    const exos = await db.exercices.toArray()
    expect(exos).toHaveLength(27)
    expect(new Set(exos.map((e) => e.nom)).size).toBe(27)
    expect((await db.exercices.get('gainage')).type).toBe('duree')
    expect((await db.exercices.get('gainage-lat')).type).toBe('duree')
    expect((await db.exercices.get('tractions')).type).toBe('corps')
    expect((await db.exercices.get('releves-jambes')).type).toBe('corps')
    expect((await db.exercices.get('squat')).type).toBe('charge')
  })

  it('updatedAt = 0 (le cloud gagne), dirty = 1 (à envoyer), deleted = 0', async () => {
    await installerProgrammeDefaut()
    for (const t of ['exercices', 'programmes', 'lignes']) {
      for (const o of await db.table(t).toArray()) expect(o).toMatchObject({ updatedAt: 0, dirty: 1, deleted: 0 })
    }
  })

  it('chaque ligne installée passe la validation d\'import (export -> import sans perte)', async () => {
    await installerProgrammeDefaut()
    for (const t of ['exercices', 'programmes', 'lignes']) {
      for (const o of await db.table(t).toArray()) expect(valider(t, o), `${t} ${o.id}`).not.toBeNull()
    }
  })

  it('idempotent : un 2e appel ne crée rien et n\'écrase pas les modifications', async () => {
    await installerProgrammeDefaut()
    const upper = await db.programmes.get('prog-upper')
    await enregistrer('programmes', { ...upper, nom: 'Upper V2' })
    await installerProgrammeDefaut()
    expect(await db.programmes.count()).toBe(5)
    expect(await db.lignes.count()).toBe(32)
    expect(await db.exercices.count()).toBe(27)
    expect((await db.programmes.get('prog-upper')).nom).toBe('Upper V2')
  })

  it('appels en parallèle (StrictMode, double onglet) : pas de doublon', async () => {
    await Promise.all([installerProgrammeDefaut(), installerProgrammeDefaut(), installerProgrammeDefaut()])
    expect(await db.programmes.count()).toBe(5)
    expect(await db.lignes.count()).toBe(32)
  })

  it('sans le drapeau (ex. après une synchro) : ne recrée pas un programme modifié ou supprimé', async () => {
    await installerProgrammeDefaut()
    await supprimer('programmes', 'prog-bonus-abdos')
    await supprimer('exercices', 'gainage')
    const lower = await db.programmes.get('prog-lower')
    await enregistrer('programmes', { ...lower, nom: 'Jambes' })
    await supprimer('lignes', 'prog-lower-1')
    await ecrireMeta('programmeDefautInstalle', false)
    await installerProgrammeDefaut()
    expect((await db.programmes.get('prog-bonus-abdos')).deleted).toBe(1)
    expect((await db.exercices.get('gainage')).deleted).toBe(1)
    expect((await db.programmes.get('prog-lower')).nom).toBe('Jambes')
    expect((await db.lignes.get('prog-lower-1')).deleted).toBe(1)
  })

  it('un exercice déjà présent (venu du cloud) n\'est pas écrasé', async () => {
    await db.exercices.put({ id: 'squat', nom: 'Squat barre haute', muscle: 'Cuisses', type: 'charge', updatedAt: 5, dirty: 0, deleted: 0 })
    await installerProgrammeDefaut()
    expect(await db.exercices.get('squat')).toMatchObject({ nom: 'Squat barre haute', updatedAt: 5, dirty: 0 })
  })
})
