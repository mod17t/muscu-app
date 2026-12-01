import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { db } from './db'
import { installerProgrammeDefaut } from './programmeDefaut'
import { MOUVEMENTS, ZONES, zoneDeSeance, routineEchauffement, routineEtirements, dureeRoutine, lienVideoMouvement } from './mouvements'

const ids = Object.keys(MOUVEMENTS)

describe('mouvements', () => {
  it.each(ids)('%s : fiche complète et démo vidéo', (id) => {
    const m = MOUVEMENTS[id]
    expect(m.nom.length).toBeGreaterThan(3)
    expect(m.travail.length).toBeGreaterThan(3)
    expect(m.consigne.length).toBeGreaterThan(30)
    expect(m.video.length).toBeGreaterThan(5)
    const url = new URL(lienVideoMouvement(m))
    expect(url.origin).toBe('https://www.youtube.com')
    expect(url.searchParams.get('search_query')).toBe(m.video)
  })

  it('consignes au neutre (Kader et Morgane les lisent)', () => {
    for (const m of Object.values(MOUVEMENTS)) expect(m.consigne).not.toMatch(/\b(allongée?|assise?|échauffée?)\b/i)
  })
})

describe('routines', () => {
  it.each(Object.keys(ZONES))('zone %s : échauffement de 3 à 6 min, étirements de 2 à 5 min', (zone) => {
    const e = routineEchauffement(zone)
    const s = routineEtirements(zone)
    expect(dureeRoutine(e)).toBeGreaterThanOrEqual(180)
    expect(dureeRoutine(e)).toBeLessThanOrEqual(360)
    expect(dureeRoutine(s)).toBeGreaterThanOrEqual(120)
    expect(dureeRoutine(s)).toBeLessThanOrEqual(300)
    for (const x of [...e, ...s]) {
      expect(MOUVEMENTS[x.id]).toBeTruthy()
      if (x.cotes) expect(x.duree % 2).toBe(0) // une moitié par côté
    }
    // Pas deux fois le même mouvement dans une routine
    expect(new Set(e.map((x) => x.id)).size).toBe(e.length)
    expect(new Set(s.map((x) => x.id)).size).toBe(s.length)
  })

  it('zone inconnue : routine « tout le corps »', () => {
    expect(routineEchauffement('?')).toEqual(routineEchauffement('complet'))
  })

  it('zone de la séance d’après les muscles', () => {
    expect(zoneDeSeance(['Pecs (haut)', 'Dos', 'Épaules', 'Biceps', 'Triceps'])).toBe('haut')
    expect(zoneDeSeance(['Quadriceps', 'Ischios', 'Fessiers', 'Mollets', 'Abdos'])).toBe('bas')
    expect(zoneDeSeance(['Abdos', 'Obliques', 'Abdos'])).toBe('tronc')
    expect(zoneDeSeance(['Pecs', 'Dos', 'Quadriceps', 'Ischios'])).toBe('complet')
    expect(zoneDeSeance(['Pecs', 'Dos', 'Épaules', 'Triceps', 'Biceps', 'Dos', 'Fessiers'])).toBe('haut') // un exercice isolé du bas
    expect(zoneDeSeance(['Pecs (haut)', 'Dos', 'Quadriceps', 'Épaules', 'Biceps'])).toBe('complet') // full body avec squat
    expect(zoneDeSeance([])).toBe('complet')
    expect(zoneDeSeance([undefined, '', 'Cardio'])).toBe('complet')
  })
})

describe('zones des séances fournies', () => {
  beforeEach(async () => { await Promise.all(db.tables.map((t) => t.clear())) })

  it('chaque séance fournie a une zone cohérente avec son contenu', async () => {
    await installerProgrammeDefaut()
    const exos = new Map((await db.exercices.toArray()).map((e) => [e.id, e]))
    const lignes = await db.lignes.toArray()
    const zone = (pid) => zoneDeSeance(lignes.filter((l) => l.programmeId === pid).map((l) => exos.get(l.exerciceId)?.muscle))
    expect(zone('v4-haut-a')).toBe('haut')
    expect(zone('v4-bas-a')).toBe('bas')
    expect(zone('v4-bonus-abdos')).toBe('tronc')
    expect(zone('v4-bonus-bras')).toBe('haut')
    expect(zone('morgane4-1')).toBe('bas')
    expect(zone('morgane4-2')).toBe('haut')
    expect(zone('prog-full')).toBe('complet')
    expect(zone('express-a')).toBe('complet')
    expect(zone('prog-lower')).toBe('bas')
    const programmes = await db.programmes.toArray()
    for (const p of programmes) expect(Object.keys(ZONES)).toContain(zone(p.id))
  })
})
