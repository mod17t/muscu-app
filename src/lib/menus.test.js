import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { db } from './db'
import { valider } from './validation'
import { recetteParId, RECETTES } from './recettes'
import { alimentParId } from './aliments'
import { ajouterArticles } from './courses'
import {
  CRENEAUX, CIBLES, extrasPossibles, genererMenu, changerRecette, poserRecette, menuVide,
  totalJour, microsDuMenu, resumeMenu, articlesDuMenu, dateDuJourMenu, budgetPour, ajusterJour,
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

  it.each(['kader', 'morgane'])('%s : apports atteints chaque jour (vitamines comprises) et liste de courses dans le budget', (profilId) => {
    const cible = CIBLES[profilId]
    for (const nbJours of [3, 5, 7]) {
      for (let graine = 1; graine <= 25; graine++) {
        const m = genererMenu({ profilId, nbJours, graine, debut })
        const r = resumeMenu(m)
        expect(r.prix, `${nbJours} jours, graine ${graine}`).toBeLessThanOrEqual(budgetPour(nbJours))
        for (const j of m.jours) {
          const t = totalJour(j)
          expect(t.kcal).toBeGreaterThanOrEqual(cible.kcal * 0.97)
          expect(t.kcal).toBeLessThanOrEqual(cible.kcal * 1.2 + 10)
          expect(t.prot).toBeGreaterThanOrEqual(cible.prot * 0.97)
        }
        // Vitamines, minéraux, oméga-3 et fibres : repères atteints en moyenne.
        expect(r.microsOk, `${nbJours} jours, graine ${graine} : ${microsDuMenu(m).filter((x) => !x.atteint).map((x) => x.id)}`).toBe(true)
      }
    }
    expect(budgetPour(7)).toBe(50)
  }, 60000)

  it('le prix affiché est celui de la liste de courses (quantités arrondies comprises)', () => {
    const m = genererMenu({ profilId: 'kader', graine: 4, debut })
    const { articles, cout: total } = articlesDuMenu(m)
    expect(total).toBeGreaterThan(articles.length * 0.1)
    expect(resumeMenu(m).prix).toBe(total)
  })

  it('jamais le même plat deux jours de suite ni midi et soir, assez de variété', () => {
    for (const profilId of ['kader', 'morgane']) {
      for (const graine of [7, 8, 9, 10, 11]) {
        const m = genererMenu({ profilId, graine, debut })
        m.jours.forEach((j, d) => {
          expect(j.midi).not.toBe(j.soir)
          if (d > 0) {
            const hier = new Set(CRENEAUX.map((c) => m.jours[d - 1][c.id]))
            for (const c of CRENEAUX) expect(hier.has(j[c.id]), `${profilId} jour ${d} ${c.id}`).toBe(false)
          }
        })
        expect(new Set(m.jours.flatMap((j) => [j.midi, j.soir])).size).toBeGreaterThanOrEqual(9) // sur 14 repas
      }
    }
  })

  it('un nouveau menu est différent du précédent', () => {
    for (const profilId of ['kader', 'morgane']) {
      const a = genererMenu({ profilId, graine: 100, debut })
      const b = genererMenu({ profilId, graine: 101, debut, precedent: a })
      const memes = recettes(a).filter((id, i) => recettes(b)[i] === id).length
      expect(memes).toBeLessThan(10) // sur 28 repas
    }
  })

  it('rapide : moins de 400 ms pour 7 jours', () => {
    const t0 = performance.now()
    genererMenu({ profilId: 'kader', graine: 77, debut })
    expect(performance.now() - t0).toBeLessThan(400)
  })

  it('même graine = même menu (reproductible)', () => {
    expect(genererMenu({ profilId: 'kader', graine: 5, debut })).toEqual(genererMenu({ profilId: 'kader', graine: 5, debut }))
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
    expect(resumeMenu(m2).prix).toBeLessThanOrEqual(budgetPour(7) + 3) // reste autour du budget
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
    expect(qte('poulet').unite).toBe('g')
    expect(qte('poulet').qte % 10).toBe(0)
    expect(qte('poulet').qte).toBeGreaterThanOrEqual(320)
    expect(qte('steak-5').qte).toBeGreaterThanOrEqual(150)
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

describe('sans porc (Kader n’en mange pas)', () => {
  it('aucune recette ne contient de porc', () => {
    for (const r of RECETTES) {
      for (const { al } of r.ingredients) expect(al.porc, `${r.nom} : ${al.nom}`).toBeFalsy()
      expect(r.nom).not.toMatch(/porc|jambon|lardon|saucisse|chorizo|bacon/i)
    }
  })
  it('les menus et leurs listes de courses non plus', () => {
    for (const profilId of ['kader', 'morgane']) {
      for (let graine = 1; graine <= 10; graine++) {
        const { articles } = articlesDuMenu(genererMenu({ profilId, graine, debut }))
        expect(articles.filter((a) => a.al.porc)).toEqual([])
      }
    }
    for (const [id] of [...extrasPossibles('kader'), ...extrasPossibles('morgane')]) expect(alimentParId(id).porc).toBeFalsy()
  })
  it('un menu enregistré avec l’ancien gratin au jambon retrouve la version à la dinde', () => {
    expect(recetteParId('gratin-pates-jambon').id).toBe('gratin-pates-dinde')
    expect(recetteParId('gratin-pates-jambon').ingredients.some((i) => i.al.porc)).toBe(false)
  })
})
