import { describe, it, expect } from 'vitest'
import {
  ALIMENTS, CATEGORIES, alimentParId, enUniteDeBase, normaliserTexte, trouverAliment, chercherAliments,
  formatQte, infosPortion,
} from './aliments'
import { RAYON_IDS } from './rayons'
import { RECETTES, recettesPour, filtrerRecettes, alimentsDesRecettes, estPetitBudget, recetteParId, MOMENTS } from './recettes'
import { PROFILS_NUTRITION, journeeType, profilPourPlanning } from './nutrition'

describe('catalogue des aliments', () => {
  it('plus de 100 aliments, id uniques, champs cohérents', () => {
    expect(ALIMENTS.length).toBeGreaterThanOrEqual(100)
    expect(new Set(ALIMENTS.map((a) => a.id)).size).toBe(ALIMENTS.length)
    const cats = CATEGORIES.map((c) => c.id)
    for (const a of ALIMENTS) {
      expect(a.id, a.id).toMatch(/^[a-z0-9-]{1,40}$/)
      expect(cats, a.id).toContain(a.cat)
      expect(RAYON_IDS, a.id).toContain(a.rayon)
      expect(['g', 'ml', 'pc'], a.id).toContain(a.u)
      expect(a.kcal, a.id).toBeGreaterThanOrEqual(0)
      expect(a.prot, a.id).toBeGreaterThanOrEqual(0)
      // Les protéines (4 kcal/g) ne peuvent pas dépasser les calories totales.
      expect(a.prot * 4, a.id).toBeLessThanOrEqual(a.kcal * 1.05 + 1)
      expect(a.prix, a.id).toBeGreaterThan(0)
      expect(a.portion, a.id).toBeGreaterThan(0)
      expect(a.atout.length, a.id).toBeGreaterThan(3)
      if (a.pc) expect(a.pc, a.id).toHaveLength(2)
    }
    expect(CATEGORIES.every((c) => ALIMENTS.some((a) => a.cat === c.id))).toBe(true)
  })

  it('apports d’une portion : quelques repères connus', () => {
    expect(infosPortion(alimentParId('oeufs'))).toMatchObject({ texte: '2 œufs', kcal: 150, prot: 13 })
    expect(infosPortion(alimentParId('poulet'))).toMatchObject({ kcal: 173, prot: 36 })
    expect(infosPortion(alimentParId('poulet')).prix).toBeCloseTo(1.8, 5)
    expect(infosPortion(alimentParId('avoine')).prot).toBeCloseTo(8.1, 1)
  })

  it('conversions des cuillères', () => {
    const huile = alimentParId('huile-olive')
    expect(enUniteDeBase(huile, 1, 'cs')).toBe(10)
    expect(enUniteDeBase(huile, 3, 'cc')).toBe(10)
    expect(enUniteDeBase(alimentParId('banane'), 1, 'cs')).toBeNull()
  })

  it('recherche tolérante (accents, pluriels, œ)', () => {
    expect(normaliserTexte('Œufs')).toBe('oeuf')
    expect(normaliserTexte('Pâtes complètes !')).toBe('pate complete')
    expect(trouverAliment('oeufs').id).toBe('oeufs')
    expect(trouverAliment('poulet').id).toBe('poulet')
    expect(trouverAliment('Pommes de terre').id).toBe('pdt')
    expect(trouverAliment('papier toilette')).toBeNull()
    expect(chercherAliments('p')).toEqual([])
    expect(chercherAliments('poul').map((a) => a.id)).toContain('poulet')
    expect(chercherAliments('lait', 3)).toHaveLength(3)
  })

  it('affichage des quantités', () => {
    expect(formatQte(1500, 'g')).toBe('1,5 kg')
    expect(formatQte(250, 'ml')).toBe('250 ml')
    expect(formatQte(2000, 'ml')).toBe('2 L')
    expect(formatQte(2, 'pc', alimentParId('thon'))).toBe('2 boîtes')
    expect(formatQte(0.5, 'pc', alimentParId('pois-chiches'))).toBe('½ boîte')
    expect(formatQte(1.5, 'pc')).toBe('1 ½')
    expect(formatQte(1, 'cs')).toBe('1 c. à soupe')
    expect(formatQte(null, null)).toBe('')
  })
})

describe('recettes', () => {
  it('plus de 40 recettes, chacune complète et calculable', () => {
    expect(RECETTES.length).toBeGreaterThanOrEqual(40)
    expect(new Set(RECETTES.map((r) => r.id)).size).toBe(RECETTES.length)
    const moments = MOMENTS.map((m) => m.id)
    for (const r of RECETTES) {
      expect(r.id, r.id).toMatch(/^[a-z0-9-]{1,64}$/)
      expect(['kader', 'morgane', 'tous'], r.id).toContain(r.pour)
      expect(moments, r.id).toContain(r.moment)
      expect(r.portions, r.id).toBeGreaterThanOrEqual(1)
      expect(r.etapes.length, r.id).toBeGreaterThanOrEqual(2)
      expect(r.minutes, r.id).toBeGreaterThan(0)
      for (const i of r.ingredients) expect(i.qBase, `${r.id} ${i.al.id}`).not.toBeNull()
      expect(r.kcal, r.id).toBeGreaterThan(100)
      expect(r.prot, r.id).toBeGreaterThan(3)
      expect(r.prix, r.id).toBeGreaterThan(0)
    }
  })

  it('beaucoup de choix pour chacun, dont des recettes petit budget', () => {
    for (const p of ['kader', 'morgane']) {
      const l = recettesPour(p)
      expect(l.length, p).toBeGreaterThanOrEqual(26)
      expect(l.filter(estPetitBudget).length, p).toBeGreaterThanOrEqual(10)
      for (const m of MOMENTS) expect(l.some((r) => r.moment === m.id), `${p} ${m.id}`).toBe(true)
    }
  })

  it('filtres et tris', () => {
    const base = recettesPour('kader')
    const avecOeufs = filtrerRecettes(base, { aliments: ['oeufs'] })
    expect(avecOeufs.length).toBeGreaterThan(3)
    expect(avecOeufs.every((r) => r.alimentIds.includes('oeufs'))).toBe(true)
    const deux = filtrerRecettes(base, { aliments: ['oeufs', 'pain-complet'] })
    expect(deux.every((r) => r.alimentIds.includes('oeufs') && r.alimentIds.includes('pain-complet'))).toBe(true)

    const prix = filtrerRecettes(base, { tri: 'prix' }).map((r) => r.prix)
    expect(prix).toEqual([...prix].sort((a, b) => a - b))
    const prot = filtrerRecettes(base, { tri: 'prot' }).map((r) => r.prot)
    expect(prot).toEqual([...prot].sort((a, b) => b - a))

    expect(filtrerRecettes(base, { petitBudget: true }).every(estPetitBudget)).toBe(true)
    expect(filtrerRecettes(base, { favoris: new Set(['porridge-banane']) }).map((r) => r.id)).toEqual(['porridge-banane'])
    expect(filtrerRecettes(base, { moment: 'collation' }).every((r) => r.moment === 'collation')).toBe(true)
    // La recherche trouve aussi par ingrédient.
    const thon = filtrerRecettes(base, { texte: 'thon' }, normaliserTexte)
    expect(thon.map((r) => r.id)).toEqual(expect.arrayContaining(['wrap-thon', 'pates-thon-tomate']))
  })

  it('puces de filtre : protéines d’abord, jamais les produits de placard', () => {
    const puces = alimentsDesRecettes(recettesPour('morgane'))
    expect(puces[0].al.cat).toBe('viandes')
    expect(puces.some((x) => x.al.placard)).toBe(false)
  })
})

describe('profils nutrition', () => {
  it('la journée type tombe dans les repères annoncés', () => {
    const tot = (p) => journeeType(PROFILS_NUTRITION[p]).reduce((t, r) => ({ kcal: t.kcal + r.kcal, prot: t.prot + r.prot }), { kcal: 0, prot: 0 })
    const k = tot('kader')
    expect(k.kcal).toBeGreaterThanOrEqual(3300)
    expect(k.kcal).toBeLessThanOrEqual(3500)
    expect(k.prot).toBeGreaterThanOrEqual(150)
    expect(k.prot).toBeLessThanOrEqual(180)
    const m = tot('morgane')
    expect(m.kcal).toBeGreaterThanOrEqual(2100)
    expect(m.prot).toBeGreaterThanOrEqual(80)
  })

  it('aliments et recettes cités existent', () => {
    for (const p of Object.values(PROFILS_NUTRITION)) {
      for (const id of p.indispensables) expect(alimentParId(id), id).toBeTruthy()
      for (const [id, q] of p.basiques) { expect(alimentParId(id), id).toBeTruthy(); expect(q).toBeGreaterThan(0) }
      for (const j of p.journee) expect(recetteParId(j.recette), j.recette).toBeTruthy()
    }
  })

  it('profil proposé selon le planning', () => {
    expect(profilPourPlanning('morgane')).toBe('morgane')
    expect(profilPourPlanning('kley')).toBe('morgane')
    expect(profilPourPlanning('v4')).toBe('kader')
    expect(profilPourPlanning('ppl')).toBe('kader')
    expect(profilPourPlanning(null)).toBe('kader')
  })
})
