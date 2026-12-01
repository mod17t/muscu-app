import { describe, it, expect } from 'vitest'
import { noterRecette } from './notation'
import { apercuRecette, definirRecettesPerso, recettesPour, recetteParId, RECETTES } from './recettes'
import { genererMenu, momentsSansFavori, CRENEAUX } from './menus'
import { valider } from './validation'

const rec = (ingredients, o = {}) => apercuRecette({ nom: 'Test', moment: 'repas', portions: 1, ingredients, ...o })

describe('note sur 10', () => {
  it('toujours entre 0 et 10, par demi-points, avec 4 critères', () => {
    for (const r of RECETTES) for (const p of ['kader', 'morgane']) {
      const n = noterRecette(r, p)
      expect(n.note).toBeGreaterThanOrEqual(0)
      expect(n.note).toBeLessThanOrEqual(10)
      expect(n.note * 2).toBe(Math.round(n.note * 2))
      expect(n.details.map((d) => d.critere)).toEqual(['Protéines', 'Calories', 'Prix', 'Fruits et légumes'])
      expect(n.details.reduce((s, d) => s + d.max, 0)).toBe(10)
    }
  })

  it('un repas riche en protéines, pas cher et avec légumes est excellent', () => {
    const bon = rec([['poulet', 200], ['riz', 120], ['haricots-verts', 150]])
    expect(noterRecette(bon, 'kader').note).toBeGreaterThanOrEqual(8)
    expect(noterRecette(bon, 'morgane').note).toBeGreaterThanOrEqual(6)
  })

  it('un plat sans protéines ni légumes est mal noté, avec des conseils', () => {
    const mauvais = rec([['pain-complet', 100], ['miel', 60]])
    const n = noterRecette(mauvais, 'morgane')
    expect(n.note).toBeLessThan(5)
    expect(n.details[0].texte).toMatch(/Peu de protéines/)
    expect(n.details[3].texte).toMatch(/Ni fruit ni légume/)
  })

  it('une recette chère perd des points de prix', () => {
    const cher = rec([['saumon', 300], ['riz', 100], ['brocoli', 150]])
    expect(noterRecette(cher, 'kader').details[2].points).toBeLessThan(1.5)
  })

  it('les gros repas de prise de muscle conviennent mieux à Kader qu’à Morgane', () => {
    const smoothie = RECETTES.find((r) => r.id === 'smoothie-masse')
    expect(noterRecette(smoothie, 'kader').note).toBeGreaterThan(noterRecette(smoothie, 'morgane').note)
  })

  it('les recettes fournies sont bien notées pour leur profil', () => {
    for (const p of ['kader', 'morgane']) {
      const notes = recettesPour(p).filter((r) => !r.perso).map((r) => noterRecette(r, p).note)
      expect(notes.reduce((s, x) => s + x, 0) / notes.length).toBeGreaterThanOrEqual(7.5)
    }
  })
})

describe('recettes créées dans l’appli', () => {
  const ligne = { id: '11111111-1111-4111-8111-111111111111', nom: 'Bowl de Morgane', moment: 'repas', pour: 'tous', minutes: 15, portions: 2,
    ingredients: [['poulet', 300], ['riz', 160], ['brocoli', 300], ['huile-olive', 1, 'cs']], etapes: ['Cuire le riz.'], auteur: 'Morgane', auteurId: 'u2', updatedAt: 1, deleted: 0 }

  it('rejoignent le catalogue des deux profils, calculées par portion', () => {
    definirRecettesPerso([ligne])
    const r = recetteParId(ligne.id)
    expect(r).toMatchObject({ nom: 'Bowl de Morgane', perso: true, auteur: 'Morgane', portions: 2 })
    expect(r.prot).toBeGreaterThan(30)
    expect(recettesPour('kader').some((x) => x.id === ligne.id)).toBe(true)
    expect(recettesPour('morgane').some((x) => x.id === ligne.id)).toBe(true)
    definirRecettesPerso([{ ...ligne, pour: 'morgane' }])
    expect(recettesPour('kader').some((x) => x.id === ligne.id)).toBe(false)
    definirRecettesPerso([{ ...ligne, deleted: 1 }])
    expect(recetteParId(ligne.id)).toBeNull()
    definirRecettesPerso([{ ...ligne, ingredients: [['aliment-disparu', 100], ['riz', 80]] }])
    expect(recetteParId(ligne.id).ingredients.map((i) => i.al.id)).toEqual(['riz'])
    definirRecettesPerso([])
  })

  it('validation : forme stricte, champs inconnus retirés', () => {
    const ok = valider('recettesPerso', ligne)
    expect(ok).toBeTruthy()
    expect(valider('recettesPerso', { ...ligne, pirate: 1 })).not.toHaveProperty('pirate')
    for (const mauvais of [
      { nom: 'a' }, { nom: 'x'.repeat(81) }, { moment: 'goûter' }, { pour: 'tout le monde' }, { portions: 0 }, { portions: 13 },
      { ingredients: [] }, { ingredients: [['poulet']] }, { ingredients: [['Poulet!', 100]] }, { ingredients: [['poulet', -1]] },
      { ingredients: [['poulet', 1, 'tasse']] }, { ingredients: Array(26).fill(['riz', 10]) },
      { etapes: [''] }, { etapes: ['x'.repeat(301)] }, { etapes: Array(16).fill('a') }, { etapes: [3] },
    ]) expect(valider('recettesPerso', { ...ligne, ...mauvais }), JSON.stringify(mauvais).slice(0, 60)).toBeNull()
  })

  it('peuvent être utilisées dans les menus', () => {
    definirRecettesPerso([ligne])
    const seulement = new Set([ligne.id])
    const m = genererMenu({ profilId: 'kader', graine: 3, debut: '2026-12-01', seulement })
    expect(m.jours.flatMap((j) => [j.midi, j.soir]).every((id) => id === ligne.id)).toBe(true)
    definirRecettesPerso([])
  })
})

describe('menu à partir des favoris', () => {
  it('n’utilise que les favoris quand il y en a, et complète les moments sans favori', () => {
    const favoris = new Set(['bowl-poulet-riz', 'chili-con-carne', 'pates-lentilles-corail', 'riz-lentilles-oeuf', 'overnight-oats'])
    const m = genererMenu({ profilId: 'kader', graine: 9, debut: '2026-12-01', seulement: favoris })
    for (const j of m.jours) {
      expect(favoris.has(j.midi) && favoris.has(j.soir) && favoris.has(j.matin)).toBe(true)
      expect(j.collation).toBeTruthy() // pas de favori collation : recettes de l'appli
    }
    expect(momentsSansFavori('kader', favoris)).toEqual(['collation'])
    expect(CRENEAUX.length).toBe(4)
  })
})
