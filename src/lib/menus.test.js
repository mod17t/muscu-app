import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { db } from './db'
import { valider } from './validation'
import { recetteParId, PRIX_PETIT_BUDGET } from './recettes'
import { alimentParId } from './aliments'
import { ajouterArticles } from './courses'
import {
  CRENEAUX, CIBLES, extrasPossibles, genererMenu, changerRecette, poserRecette, menuVide,
  totalJour, resumeMenu, articlesDuMenu, dateDuJourMenu,
} from './menus'

const recettes = (m) => m.jours.flatMap((j) => CRENEAUX.map((c) => j[c.id]))
const debut = '2026-12-01'

describe('menu composé par l’appli', () => {
  it.each(['kader', 'morgane'])('%s : 7 jours complets, recettes de son profil et du bon moment', (profilId) => {
    const m = genererMenu({ profilId, graine: 42, debut })
    expect(m.jours).toHaveLength(7)
    for (const j of m.jours) {
      for (const c of CRENEAUX) {
        const r = recetteParId(j[c.id])
        expect(r, c.id).toBeTruthy()
        expect(['tous', profilId]).toContain(r.pour)
        expect(r.moment).toBe(c.moment)
      }
    }
  })

  it.each(['kader', 'morgane'])('%s : chaque jour approche ses repères (calories et protéines)', (profilId) => {
    const cible = CIBLES[profilId]
    for (const graine of [1, 2, 3, 4, 5]) {
      for (const j of genererMenu({ profilId, graine, debut }).jours) {
        const t = totalJour(j)
        expect(t.kcal).toBeGreaterThan(cible.kcal * 0.8)
        expect(t.kcal).toBeLessThan(cible.kcal * 1.25)
        expect(t.prot).toBeGreaterThan(cible.prot * 0.75)
      }
    }
  })

  it('jamais le même plat deux jours de suite, peu de répétitions sur la semaine', () => {
    for (const profilId of ['kader', 'morgane']) {
      for (const graine of [7, 8, 9]) {
        const m = genererMenu({ profilId, graine, debut })
        for (let d = 1; d < 7; d++) {
          const hier = new Set([m.jours[d - 1].midi, m.jours[d - 1].soir])
          expect(hier.has(m.jours[d].midi) || hier.has(m.jours[d].soir)).toBe(false)
        }
        const repas = m.jours.flatMap((j) => [j.midi, j.soir])
        expect(new Set(repas).size).toBeGreaterThanOrEqual(12) // 14 repas, au plus 2 doublons
      }
    }
  })

  it('un nouveau menu est différent du précédent', () => {
    for (const profilId of ['kader', 'morgane']) {
      const a = genererMenu({ profilId, graine: 100, debut })
      const b = genererMenu({ profilId, graine: 101, debut, precedent: a })
      const memes = recettes(a).filter((id, i) => recettes(b)[i] === id).length
      expect(memes).toBeLessThan(8) // sur 28 repas
      const repasA = new Set(a.jours.flatMap((j) => [j.midi, j.soir]))
      const communs = b.jours.flatMap((j) => [j.midi, j.soir]).filter((id) => repasA.has(id)).length
      expect(communs).toBeLessThan(10)
    }
  })

  it('même graine = même menu (reproductible)', () => {
    expect(genererMenu({ profilId: 'kader', graine: 5, debut })).toEqual(genererMenu({ profilId: 'kader', graine: 5, debut }))
  })

  it('petit budget : repas moins chers', () => {
    const cher = resumeMenu(genererMenu({ profilId: 'kader', graine: 3, debut }))
    const eco = genererMenu({ profilId: 'kader', graine: 3, debut, petitBudget: true })
    expect(resumeMenu(eco).prix).toBeLessThan(cher.prix)
    const repas = eco.jours.flatMap((j) => [j.midi, j.soir]).map(recetteParId)
    expect(repas.filter((r) => r.prix <= PRIX_PETIT_BUDGET).length).toBeGreaterThan(repas.length / 2)
  })

  it('3 et 5 jours', () => {
    expect(genererMenu({ profilId: 'morgane', nbJours: 3, graine: 1, debut }).jours).toHaveLength(3)
    expect(genererMenu({ profilId: 'morgane', nbJours: 5, graine: 1, debut }).jours).toHaveLength(5)
  })

  it('les « en plus » existent et sont propres à chaque profil', () => {
    for (const p of ['kader', 'morgane']) for (const [id, q] of extrasPossibles(p)) { expect(alimentParId(id)).toBeTruthy(); expect(q).toBeGreaterThan(0) }
    expect(extrasPossibles('kader')).not.toEqual(extrasPossibles('morgane'))
  })
})

describe('menu modifié à la main', () => {
  it('changer un repas : autre recette du même moment', () => {
    const m = genererMenu({ profilId: 'kader', graine: 11, debut })
    const m2 = changerRecette(m, 2, 'soir', 99)
    expect(m2.jours[2].soir).not.toBe(m.jours[2].soir)
    expect(recetteParId(m2.jours[2].soir).moment).toBe('repas')
    expect(m.jours[2].soir).toBe(genererMenu({ profilId: 'kader', graine: 11, debut }).jours[2].soir) // l'original n'est pas modifié
  })

  it('menu vide puis choisir ses recettes', () => {
    let m = menuVide({ profilId: 'morgane', nbJours: 5, debut })
    expect(resumeMenu(m).repas).toBe(0)
    m = poserRecette(m, 0, 'midi', 'salade-pates-mozza')
    m = poserRecette(m, 0, 'soir', null)
    expect(m.jours[0].midi).toBe('salade-pates-mozza')
    expect(resumeMenu(m).repas).toBe(1)
  })

  it('dates des jours', () => {
    expect(dateDuJourMenu('2026-12-30', 3)).toBe('2027-01-02')
  })
})

describe('courses du menu', () => {
  beforeEach(async () => { await Promise.all(db.tables.map((t) => t.clear())) })

  it('quantités selon le nombre de repas et les portions, placard à part', () => {
    let m = menuVide({ profilId: 'kader', nbJours: 3, debut })
    m = poserRecette(m, 0, 'midi', 'bowl-poulet-riz') // 1 portion : 160 g de poulet
    m = poserRecette(m, 1, 'midi', 'bowl-poulet-riz')
    m = poserRecette(m, 2, 'soir', 'chili-con-carne') // 3 portions, servi une fois : 1/3
    const { articles, placard } = articlesDuMenu(m)
    const qte = (id) => articles.find((a) => a.al.id === id)
    expect(qte('poulet')).toMatchObject({ qte: 320, unite: 'g' })
    expect(qte('steak-5')).toMatchObject({ qte: 150, unite: 'g' })
    expect(qte('haricots-rouges').qte).toBe(1) // pièce arrondie au-dessus
    expect(placard.length).toBeGreaterThan(0)
    expect(articles.some((a) => a.al.placard)).toBe(false)
  })

  it('toute une semaine part dans la liste de courses, sans doublon', async () => {
    const m = genererMenu({ profilId: 'morgane', graine: 21, debut })
    const { articles } = articlesDuMenu(m)
    expect(new Set(articles.map((a) => a.al.id)).size).toBe(articles.length)
    const n = await ajouterArticles(articles)
    expect(n).toBe(articles.length)
    expect((await db.courses.toArray()).length).toBe(articles.length)
  })
})

describe('validation (synchro et import)', () => {
  const base = { id: 'kader', debut, graine: 3, updatedAt: 1, deleted: 0 }
  it('un menu généré est valide', () => {
    const m = genererMenu({ profilId: 'kader', graine: 3, debut })
    expect(valider('menus', { ...base, jours: m.jours })).toBeTruthy()
  })
  it('refuse les menus mal formés', () => {
    const bon = menuVide({ profilId: 'kader', nbJours: 1, debut }).jours
    expect(valider('menus', { ...base, id: 'autre', jours: bon })).toBeNull()
    expect(valider('menus', { ...base, jours: [] })).toBeNull()
    expect(valider('menus', { ...base, jours: Array(8).fill(bon[0]) })).toBeNull()
    expect(valider('menus', { ...base, jours: [{ ...bon[0], midi: '<script>' }] })).toBeNull()
    expect(valider('menus', { ...base, jours: [{ ...bon[0], extras: [['banane', -1]] }] })).toBeNull()
    expect(valider('menus', { ...base, jours: [{ ...bon[0], extras: Array(5).fill(['banane', 1]) }] })).toBeNull()
    expect(valider('menus', { ...base, jours: ['x'] })).toBeNull()
    expect(valider('menus', { ...base, debut: '2026-02-30', jours: bon })).toBeNull()
  })
  it('garde seulement les champs connus', () => {
    const r = valider('menus', { ...base, jours: [{ matin: 'bowl-skyr', pirate: 1 }] })
    expect(r.jours[0]).toEqual({ matin: 'bowl-skyr', midi: null, collation: null, soir: null, extras: [], portions: {} })
    expect(valider('menus', { ...base, jours: [{ midi: 'x', portions: { midi: 3 } }] })).toBeNull()
    expect(valider('menus', { ...base, jours: [{ midi: 'x', portions: { midi: 1.5 } }] }).jours[0].portions).toEqual({ midi: 1.5 })
  })
})
