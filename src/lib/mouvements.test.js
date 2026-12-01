import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { db } from './db'
import { installerProgrammeDefaut } from './programmeDefaut'
import { MOUVEMENTS, ZONES, zoneDeSeance, routineEchauffement, routineEtirements, dureeRoutine } from './mouvements'
import { poseAuTemps, dureeCycle, boite, cadreDe, articulations, completer, dessin, CADRE } from './silhouette'

const ids = Object.keys(MOUVEMENTS)
const echantillons = (m, n = 120) => Array.from({ length: n }, (_, k) => poseAuTemps(m, (k * dureeCycle(m)) / n))

describe('mouvements dessinés', () => {
  it.each(ids)('%s : fiche complète', (id) => {
    const m = MOUVEMENTS[id]
    expect(m.nom.length).toBeGreaterThan(3)
    expect(m.travail.length).toBeGreaterThan(3)
    expect(m.consigne.length).toBeGreaterThan(30)
    expect(['profil', 'face']).toContain(m.vue)
    expect(m.anim.poses.length).toBeGreaterThanOrEqual(2)
  })

  it.each(ids)('%s : le dessin tient dans son cadre pendant tout le geste', (id) => {
    const m = MOUVEMENTS[id]
    const c = cadreDe(m)
    for (const pose of echantillons(m)) {
      const b = boite(m, pose)
      expect(b.x0).toBeGreaterThanOrEqual(c.x)
      expect(b.x1).toBeLessThanOrEqual(c.x + c.largeur)
      expect(b.y0).toBeGreaterThanOrEqual(c.y)
      expect(b.y1).toBeLessThanOrEqual(CADRE.sol + 0.01) // rien sous le sol
    }
  })

  it.each(ids)('%s : le geste est fluide (pas de saut d’une image à l’autre)', (id) => {
    const m = MOUVEMENTS[id]
    const points = echantillons(m, 200).map((p) => articulations(p, m.vue, m.ancre, m.ancreX ?? 0))
    for (let k = 0; k < points.length; k++) {
      const a = points[k]; const b = points[(k + 1) % points.length]
      for (const nom of ['main0', 'main1', 'cheville0', 'cheville1', 'tete']) {
        expect(Math.hypot(a[nom][0] - b[nom][0], a[nom][1] - b[nom][1]), `${nom} à l’image ${k}`).toBeLessThan(12)
      }
    }
  })

  it('une boucle revient exactement à sa première image', () => {
    for (const m of Object.values(MOUVEMENTS).filter((x) => x.anim.mode === 'boucle')) {
      const [a, z] = [completer(m.anim.poses[0], m.vue), completer(m.anim.poses.at(-1), m.vue)]
      a.bras.flat().forEach((v, i) => expect(((z.bras.flat()[i] - v) % 360 + 360) % 360).toBe(0))
    }
  })

  it('les membres gardent leur longueur et les traits n’ont pas de remplissage', () => {
    const m = MOUVEMENTS.squat
    const el = dessin(m, poseAuTemps(m, 0.7))
    expect(el.filter((e) => e.tag === 'polyline').every((e) => e.attrs.fill === 'none')).toBe(true)
    const p = articulations(poseAuTemps(m, 0.7), 'profil')
    expect(Math.hypot(p.genou0[0] - p.hanche0[0], p.genou0[1] - p.hanche0[1])).toBeCloseTo(40, 5)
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
