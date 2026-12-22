import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { db, enregistrer, supprimer, lireMeta, ecrireMeta } from './db'
import { installerProgrammeDefaut, PLANNINGS, lirePlanningActif, choisirPlanning, programmeDuPlanning, objectifSeance, OBJECTIFS_SEANCES } from './programmeDefaut'
import { techniqueDe, lienVideo } from './techniques'
import { valider } from './validation'

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()))
})

describe('programme par défaut', () => {
  it('installe les 10 plannings (6 pour Kader, 4 pour Morgane)', async () => {
    await installerProgrammeDefaut()
    const progs = (await db.programmes.toArray()).sort((a, b) => a.ordre - b.ordre)
    expect(progs.map((p) => [p.id, p.planning, p.categorie])).toEqual([
      ['v4-haut-a', 'v4', 'principal'],
      ['v4-bas-a', 'v4', 'principal'],
      ['v4-haut-b', 'v4', 'principal'],
      ['v4-bas-b', 'v4', 'principal'],
      ['v4-bonus-bras', 'v4', 'bonus'],
      ['v4-bonus-abdos', 'v4', 'bonus'],
      ['prog-upper', 'ulf', 'principal'],
      ['prog-lower', 'ulf', 'principal'],
      ['prog-full', 'ulf', 'principal'],
      ['prog-bonus-bras', 'ulf', 'bonus'],
      ['prog-bonus-abdos', 'ulf', 'bonus'],
      ['morgane-a', 'morgane', 'principal'],
      ['morgane-b', 'morgane', 'principal'],
      ['morgane-c', 'morgane', 'principal'],
      ['morgane-bonus', 'morgane', 'bonus'],
      ['kley-a', 'kley', 'principal'],
      ['kley-b', 'kley', 'principal'],
      ['kley-c', 'kley', 'principal'],
      ['kley-bonus', 'kley', 'bonus'],
      ['ppl-push', 'ppl', 'principal'],
      ['ppl-pull', 'ppl', 'principal'],
      ['ppl-legs', 'ppl', 'principal'],
      ['express-a', 'express', 'principal'],
      ['express-b', 'express', 'principal'],
      ['express-c', 'express', 'principal'],
      ['maison-a', 'maison', 'principal'],
      ['maison-b', 'maison', 'principal'],
      ['maison-c', 'maison', 'principal'],
      ['morgane4-1', 'morgane4', 'principal'],
      ['morgane4-2', 'morgane4', 'principal'],
      ['morgane4-3', 'morgane4', 'principal'],
      ['morgane4-4', 'morgane4', 'principal'],
      ['chambre-a', 'chambre', 'principal'],
      ['chambre-b', 'chambre', 'principal'],
      ['chambre-c', 'chambre', 'principal'],
      ['ulf2-upper', 'ulf2', 'principal'],
      ['ulf2-lower', 'ulf2', 'principal'],
      ['ulf2-full', 'ulf2', 'principal'],
      ['ulf2-bonus', 'ulf2', 'bonus'],
    ])
    expect(await lireMeta('programmeDefautInstalle')).toBe(true)
    expect(await lireMeta('versionProgrammes')).toBe(8)
    // Chaque planning a autant de séances principales que de jours annoncés
    // (Push Pull Legs : 3 séances faites deux fois par semaine).
    for (const pl of Object.values(PLANNINGS)) {
      expect(progs.filter((p) => p.planning === pl.id && p.categorie === 'principal')).toHaveLength(pl.seances ?? pl.jours)
      for (const b of pl.bonus) expect(progs.some((p) => p.id === b)).toBe(true)
    }
  })

  it('lignes : bon nombre par programme, ordre 1..n, id fixes, exercices existants', async () => {
    await installerProgrammeDefaut()
    const lignes = await db.lignes.toArray()
    const exos = new Set((await db.exercices.toArray()).map((e) => e.id))
    const nb = {}
    for (const l of lignes) nb[l.programmeId] = (nb[l.programmeId] ?? 0) + 1
    expect(nb).toEqual({
      'v4-haut-a': 7, 'v4-bas-a': 7, 'v4-haut-b': 9, 'v4-bas-b': 7, 'v4-bonus-bras': 6, 'v4-bonus-abdos': 4,
      'prog-upper': 8, 'prog-lower': 7, 'prog-full': 9, 'prog-bonus-bras': 4, 'prog-bonus-abdos': 4,
      'morgane-a': 6, 'morgane-b': 7, 'morgane-c': 6, 'morgane-bonus': 5,
      'kley-a': 7, 'kley-b': 7, 'kley-c': 8, 'kley-bonus': 5,
      'morgane4-1': 7, 'morgane4-2': 9, 'morgane4-3': 7, 'morgane4-4': 8,
      'ppl-push': 7, 'ppl-pull': 7, 'ppl-legs': 6,
      'express-a': 5, 'express-b': 5, 'express-c': 5,
      'maison-a': 6, 'maison-b': 6, 'maison-c': 6,
      'chambre-a': 6, 'chambre-b': 6, 'chambre-c': 6,
      'ulf2-upper': 8, 'ulf2-lower': 8, 'ulf2-full': 10, 'ulf2-bonus': 5,
    })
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
    expect(await db.lignes.get('morgane-a-1')).toMatchObject({ exerciceId: 'hip-thrust', seriesCibles: 4 })
    // Morgane Gym Kley : échauffement au tapis, aucune machine ni poulie.
    expect(await db.lignes.get('kley-a-1')).toMatchObject({ exerciceId: 'tapis-marche', repsCibles: '8 min' })
    const kley = lignes.filter((l) => l.programmeId.startsWith('kley-')).map((l) => l.exerciceId)
    expect(kley.filter((id) => /poulie|machine|presse|leg-|tirage|tractions|hip-thrust|^abduction$/.test(id))).toEqual([])
    // Morgane 4 jours : haltères et poids du corps seulement, bas du corps à chaque séance,
    // titres neutres (« Séance 1 »…).
    const m4 = (await db.programmes.toArray()).filter((p) => p.planning === 'morgane4').sort((a, b) => a.ordre - b.ordre)
    expect(m4.map((p) => p.nom)).toEqual(['Séance 1', 'Séance 2', 'Séance 3', 'Séance 4'])
    expect(PLANNINGS.morgane4.nom).toBe('Morgane 4 jours')
    const exosM4 = lignes.filter((l) => l.programmeId.startsWith('morgane4-')).map((l) => l.exerciceId)
    expect(exosM4.filter((id) => /poulie|machine|presse|leg-|tirage|tractions|hip-thrust|^abduction$|fentes-bulgares|step-up|curl-incline|inc-/.test(id))).toEqual([])
    for (const p of m4) {
      const ex = lignes.filter((l) => l.programmeId === p.id).map((l) => l.exerciceId).join(' ')
      expect(/pont-fessier|frog|kickback|fentes|squat|sdt|abduction-sol/.test(ex), p.id).toBe(true)
    }
  })

  it('chaque planning a un objectif, chaque séance fournie dit ce qu’elle travaille', async () => {
    await installerProgrammeDefaut()
    for (const pl of Object.values(PLANNINGS)) expect(pl.objectif?.length, pl.id).toBeGreaterThan(20)
    const progs = await db.programmes.toArray()
    for (const p of progs) expect(objectifSeance(p.id)?.length, p.id).toBeGreaterThan(10)
    expect(Object.keys(OBJECTIFS_SEANCES).sort()).toEqual(progs.map((p) => p.id).sort())
    expect(objectifSeance('perso-inconnu')).toBeNull()
    // Morgane 4 jours : titres neutres, l'objectif dit ce que travaille la séance.
    expect((await db.programmes.get('morgane4-1')).nom).toBe('Séance 1')
    expect(objectifSeance('morgane4-1')).toMatch(/bas du corps/i)
  })

  it('aucun programme ne contient deux fois le même exercice (les séries sont comptées par exercice)', async () => {
    await installerProgrammeDefaut()
    const lignes = await db.lignes.toArray()
    for (const pid of new Set(lignes.map((l) => l.programmeId))) {
      const ids = lignes.filter((l) => l.programmeId === pid).map((l) => l.exerciceId)
      expect(new Set(ids).size, pid).toBe(ids.length)
    }
  })

  it('125 exercices (dont calisthenics, mobilité et chambre) avec un type valide et une fiche technique (gainage en durée, tractions et pompes au poids du corps)', async () => {
    await installerProgrammeDefaut()
    const exos = await db.exercices.toArray()
    expect(exos).toHaveLength(125)
    expect(new Set(exos.map((e) => e.nom)).size).toBe(125)
    for (const e of exos) {
      const t = techniqueDe(e.id)
      expect(t, e.id).toBeTruthy()
      expect(t.etapes.length, e.id).toBeGreaterThanOrEqual(3)
      expect(t.erreur.length, e.id).toBeGreaterThan(10)
      expect(lienVideo(e)).toMatch(/^https:\/\/www\.youtube\.com\/results\?search_query=/)
    }
    expect((await db.exercices.get('tapis-marche')).type).toBe('duree')
    expect((await db.exercices.get('pompes-negatives')).type).toBe('corps')
    expect((await db.exercices.get('gainage')).type).toBe('duree')
    expect((await db.exercices.get('gainage-lat')).type).toBe('duree')
    expect((await db.exercices.get('tractions')).type).toBe('corps')
    expect((await db.exercices.get('pompes')).type).toBe('corps')
    expect((await db.exercices.get('releves-jambes')).type).toBe('corps')
    expect((await db.exercices.get('squat')).type).toBe('charge')
  })

  it('v1 -> v2 : les programmes Notion déjà installés rejoignent « Upper Lower Full » sans perdre leurs modifications', async () => {
    await db.programmes.put({ id: 'prog-upper', nom: 'Mon Upper', categorie: 'principal', ordre: 1, duree: '', updatedAt: 9, dirty: 0, deleted: 0 })
    await ecrireMeta('programmeDefautInstalle', true)
    await installerProgrammeDefaut()
    expect(await db.programmes.get('prog-upper')).toMatchObject({ nom: 'Mon Upper', planning: 'ulf', dirty: 1 })
    expect(await db.programmes.get('v4-haut-a')).toBeTruthy()
  })

  it('planning actif : choix, lecture, programmes visibles', async () => {
    await installerProgrammeDefaut()
    expect(await lirePlanningActif()).toBeNull()
    await choisirPlanning('morgane')
    expect(await lirePlanningActif()).toBe('morgane')
    await expect(choisirPlanning('inconnu')).rejects.toThrow()
    const progs = await db.programmes.toArray()
    const visibles = (pl) => progs.filter((p) => programmeDuPlanning(p, pl)).map((p) => p.id).sort()
    expect(visibles('morgane')).toEqual(['morgane-a', 'morgane-b', 'morgane-bonus', 'morgane-c'])
    expect(visibles('v4')).toEqual(['v4-bas-a', 'v4-bas-b', 'v4-bonus-abdos', 'v4-bonus-bras', 'v4-haut-a', 'v4-haut-b'])
    expect(programmeDuPlanning({ id: 'x', planning: null }, 'morgane')).toBe(true)
    expect(PLANNINGS.morgane.objectifPoids).toBeNull()
    expect(PLANNINGS.kley.objectifPoids).toBeNull()
    await choisirPlanning('kley')
    expect(visibles('kley')).toEqual(['kley-a', 'kley-b', 'kley-bonus', 'kley-c'])
    expect(visibles('ppl')).toEqual(['ppl-legs', 'ppl-pull', 'ppl-push', 'prog-bonus-abdos', 'prog-bonus-bras'])
  })

  it('posé par l’appli : updatedAt = numéro de version (0 ou 4), dirty = 1, deleted = 0', async () => {
    await installerProgrammeDefaut()
    for (const t of ['exercices', 'programmes', 'lignes']) {
      for (const o of await db.table(t).toArray()) {
        expect(o).toMatchObject({ dirty: 1, deleted: 0 })
        expect([0, 4], `${t} ${o.id}`).toContain(o.updatedAt)
      }
    }
    expect((await db.programmes.get('v4-haut-a')).updatedAt).toBe(4)
    expect((await db.programmes.get('prog-upper')).updatedAt).toBe(0)
  })

  it('séances de Kader : haut des pecs en premier, son dos d’origine, épaules à la machine, bras à chaque séance du haut', async () => {
    await installerProgrammeDefaut()
    const lignes = await db.lignes.toArray()
    const de = (pid) => lignes.filter((l) => l.programmeId === pid).sort((a, b) => a.ordre - b.ordre).map((l) => l.exerciceId)
    const kader = Object.values(PLANNINGS).filter((pl) => pl.pour === 'kader').map((pl) => pl.id)
    expect(kader.sort()).toEqual(['express', 'maison', 'ppl', 'ulf', 'ulf2', 'v4'])
    expect(Object.values(PLANNINGS).filter((pl) => pl.pour === 'morgane').map((pl) => pl.id).sort()).toEqual(['chambre', 'kley', 'morgane', 'morgane4'])
    const progs = (await db.programmes.toArray()).filter((p) => ['v4', 'ppl', 'express', 'maison'].includes(p.planning))
    const tout = progs.flatMap((p) => de(p.id))
    // Pas de développé militaire ni d'épaules aux haltères : la machine le remplace.
    expect(tout.filter((id) => id === 'dev-epaules-halteres')).toEqual([])
    for (const id of ['tractions', 'rowing-barre', 'dips']) expect(tout, id).toContain(id)
    // Le haut des pecs ouvre les séances de poussée.
    for (const pid of ['v4-haut-a', 'ppl-push', 'express-a', 'maison-a']) expect(['inc-halteres', 'inc-machine', 'pompes-declinees'], pid).toContain(de(pid)[0])
    // Bras dans chaque séance du haut (biceps et triceps), même sans bonus.
    const biceps = /curl|rowing-table|tractions/
    const triceps = /ext-tri|dips|pompes-serrees/
    for (const pid of ['v4-haut-a', 'v4-haut-b', 'ppl-push', 'ppl-pull', 'maison-a']) {
      const ex = de(pid).join(' ')
      expect(biceps.test(ex) || triceps.test(ex), pid).toBe(true)
    }
    for (const p of progs) expect(Number(p.duree.match(/\d+/)[0]), p.id).toBeLessThanOrEqual(90)
    // Bonus du V-Taper : poids libres et poulie seulement, aucune machine.
    for (const pid of ['v4-bonus-bras', 'v4-bonus-abdos']) {
      expect(de(pid).length, pid).toBeGreaterThanOrEqual(4)
      expect(de(pid).filter((id) => /machine|presse|leg-|abduction|hip-thrust|roue/.test(id)), pid).toEqual([])
    }
  })

  it('v3 → v4 : une séance jamais modifiée est mise à jour, une séance modifiée est gardée', async () => {
    // État v3 : Haut A avec rowing appuyé, Express B modifié par l'utilisateur.
    await db.programmes.bulkPut([
      { id: 'v4-haut-a', nom: 'Haut A — Pecs & dos', planning: 'v4', categorie: 'principal', ordre: 1, duree: '≈ 80 min', updatedAt: 0, dirty: 0, deleted: 0 },
      { id: 'express-b', nom: 'Mon express', planning: 'express', categorie: 'principal', ordre: 52, duree: '', updatedAt: 1796000000000, dirty: 0, deleted: 0 },
      { id: 'maison-a', nom: 'Maison A', planning: 'maison', categorie: 'principal', ordre: 61, duree: '', updatedAt: 0, dirty: 0, deleted: 0 },
    ])
    const l = (programmeId, ordre, exerciceId, updatedAt = 0) => ({ id: `${programmeId}-${ordre}`, programmeId, ordre, exerciceId, seriesCibles: 3, repsCibles: '8', reposSecondes: 60, updatedAt, dirty: 0, deleted: 0 })
    await db.lignes.bulkPut([
      l('v4-haut-a', 4, 'rowing-appuye'), l('express-b', 1, 'sdt-roumain'),
      // Maison A : une ligne modifiée à la main → le programme entier est gardé.
      l('maison-a', 1, 'pompes', 1796000000000),
      // Ligne en trop d'une ancienne version : retirée à la mise à jour.
      l('v4-haut-a', 8, 'face-pull'),
    ])
    await ecrireMeta('versionProgrammes', 3)
    await installerProgrammeDefaut()
    expect(await db.lignes.get('v4-haut-a-4')).toMatchObject({ exerciceId: 'rowing-barre', updatedAt: 4, dirty: 1 })
    expect(await db.lignes.get('v4-haut-a-8')).toMatchObject({ deleted: 1, updatedAt: 4, dirty: 1 })
    expect((await db.programmes.get('express-b')).nom).toBe('Mon express')
    expect((await db.lignes.get('express-b-1')).exerciceId).toBe('sdt-roumain')
    expect((await db.lignes.get('maison-a-1')).exerciceId).toBe('pompes')
    expect(await db.exercices.get('dips')).toBeTruthy()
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
    expect(await db.programmes.count()).toBe(39)
    expect(await db.lignes.count()).toBe(256)
    expect(await db.exercices.count()).toBe(125)
    expect((await db.programmes.get('prog-upper')).nom).toBe('Upper V2')
  })

  it('appels en parallèle (StrictMode, double onglet) : pas de doublon', async () => {
    await Promise.all([installerProgrammeDefaut(), installerProgrammeDefaut(), installerProgrammeDefaut()])
    expect(await db.programmes.count()).toBe(39)
    expect(await db.lignes.count()).toBe(256)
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

describe('Morgane Chambre (vacances)', () => {
  it('3 séances au poids du corps, 40 min maximum, sans saut', async () => {
    const { PLANNINGS: PL } = await import('./programmeDefaut')
    expect(PL.chambre).toMatchObject({ pour: 'morgane', jours: 3, bonus: [] })
    await installerProgrammeDefaut()
    const progs = (await db.programmes.toArray()).filter((p) => p.planning === 'chambre')
    expect(progs.map((p) => p.id).sort()).toEqual(['chambre-a', 'chambre-b', 'chambre-c'])
    for (const p of progs) {
      expect(Number(p.duree.match(/\d+/)[0])).toBeLessThanOrEqual(40)
      const lignes = await db.lignes.where('programmeId').equals(p.id).toArray()
      for (const l of lignes) {
        const ex = await db.exercices.get(l.exerciceId)
        expect(['corps', 'duree'], `${p.id} ${ex.id}`).toContain(ex.type)
        expect(['burpees', 'tapis-cardio', 'tapis-marche', 'rowing-table', 'dips-chaise']).not.toContain(ex.id)
      }
    }
  })
})

describe('Upper Lower Full + bonus (programme de Kader)', () => {
  const attendu = {
    'ulf2-upper': [['inc-halteres', 4, '6-10'], ['tractions', 4, '6-10'], ['dev-epaules-machine', 3, '8-12'], ['rowing-barre', 3, '8-10'],
      ['elev-lat-poulie', 4, '12-20'], ['face-pull', 3, '12-15'], ['curl-incline', 3, '10-12'], ['ext-tri-tete', 3, '10-15']],
    'ulf2-lower': [['squat', 4, '6-10'], ['sdt-roumain', 3, '8-10'], ['presse', 3, '10-12'], ['leg-curl', 3, '10-15'], ['leg-ext', 2, '12-15'],
      ['mollets-debout', 4, '10-15'], ['crunch-poulie', 3, '10-15'], ['releves-jambes', 3, '10-15']],
    'ulf2-full': [['dc-halteres', 3, '8-12'], ['tirage-vertical-neutre', 3, '8-12'], ['fentes-bulgares', 3, '8-12 / jambe'], ['rowing-poulie', 3, '10-12'],
      ['dips', 2, '8-12'], ['leg-curl', 2, '10-15'], ['elev-lat-halteres', 4, '12-20'], ['face-pull', 2, '12-15'], ['curl-marteau', 2, '10-12'], ['ext-tri-poulie', 2, '10-15']],
    'ulf2-bonus': [['curl-incline', 3, '10-12'], ['ext-tri-tete', 3, '10-15'], ['curl-marteau', 2, '10-12'], ['elev-lat-halteres', 3, '12-20'], ['gainage', 3, '30-60 s']],
  }
  it('séances, séries et répétitions exactement comme le programme, repos selon les règles', async () => {
    await installerProgrammeDefaut()
    expect(PLANNINGS.ulf2).toMatchObject({ pour: 'kader', jours: 3, bonus: ['ulf2-bonus'] })
    expect(PLANNINGS.ulf2.conseil).toContain('Arrête l’exercice en cas de douleur.')
    expect(PLANNINGS.ulf2.conseil).toContain('Une séance bonus manquée ne compte pas comme un échec.')
    const gros = new Set(['inc-halteres', 'tractions', 'rowing-barre', 'squat', 'sdt-roumain', 'presse', 'dc-halteres', 'tirage-vertical-neutre', 'fentes-bulgares'])
    for (const [pid, lignesAttendues] of Object.entries(attendu)) {
      const lignes = (await db.lignes.where('programmeId').equals(pid).toArray()).sort((a, b) => a.ordre - b.ordre)
      expect(lignes.map((l) => [l.exerciceId, l.seriesCibles, l.repsCibles]), pid).toEqual(lignesAttendues)
      for (const l of lignes) {
        expect(await db.exercices.get(l.exerciceId), l.exerciceId).toBeTruthy()
        expect(techniqueDe(l.exerciceId), l.exerciceId).toBeTruthy()
        // 2 à 3 min sur les gros exercices, 60 à 90 s ailleurs, 15 s pour passer au 2e exercice d'un superset.
        if (gros.has(l.exerciceId)) expect(l.reposSecondes, `${pid} ${l.exerciceId}`).toBeGreaterThanOrEqual(120)
        else expect([15, 60, 75, 90], `${pid} ${l.exerciceId}`).toContain(l.reposSecondes)
      }
    }
    const bonus = await db.programmes.get('ulf2-bonus')
    expect(bonus.categorie).toBe('bonus')
    expect(Number(bonus.duree.match(/\d+/)[0])).toBeLessThanOrEqual(40)
  })

  it('ajouté sans toucher aux données existantes (séances, séries, charges, autres plannings)', async () => {
    await installerProgrammeDefaut()
    await ecrireMeta('versionProgrammes', 7)
    await enregistrer('seances', { id: 's-ancienne', date: '2026-12-01', programmeId: 'prog-upper', nomProgramme: 'Upper body', debut: 1, fin: 2, note: '' })
    await enregistrer('series', { id: 'se-1', seanceId: 's-ancienne', exerciceId: 'inc-halteres', numero: 1, poidsKg: 32, reps: 8, dureeS: null, faiteA: 2 })
    await db.programmes.delete('ulf2-upper')
    const avant = await db.lignes.where('programmeId').equals('prog-upper').toArray()
    await installerProgrammeDefaut()
    expect(await db.programmes.get('ulf2-upper')).toBeTruthy()
    expect(await db.series.get('se-1')).toMatchObject({ poidsKg: 32, reps: 8 })
    expect(await db.seances.get('s-ancienne')).toMatchObject({ programmeId: 'prog-upper' })
    expect(await db.lignes.where('programmeId').equals('prog-upper').toArray()).toEqual(avant)
  })
})
