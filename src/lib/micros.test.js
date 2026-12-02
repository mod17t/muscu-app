import { describe, it, expect } from 'vitest'
import { NUTRIMENTS, MICROS, microsDe, richeEn, cibleAssiette, cibleMicro } from './micros'
import { ALIMENTS, alimentParId, apports } from './aliments'
import { RECETTES, recetteParId, recettesPour } from './recettes'

describe('vitamines et minéraux', () => {
  it('chaque aliment du catalogue a ses 12 valeurs, positives', () => {
    for (const al of ALIMENTS) {
      expect(MICROS[al.id], al.id).toHaveLength(NUTRIMENTS.length)
      expect(MICROS[al.id].every((x) => Number.isFinite(x) && x >= 0), al.id).toBe(true)
    }
    expect(Object.keys(MICROS).filter((id) => !alimentParId(id))).toEqual([])
  })

  it('quantités : pour 100 g, ou par pièce', () => {
    const lentilles = microsDe(alimentParId('lentilles'), 50)
    expect(lentilles[0]).toBeCloseTo(3.25) // fer
    const sardines = microsDe(alimentParId('sardines'), 2)
    expect(sardines[4]).toBeCloseTo(16.2) // B12, 2 boîtes
    expect(apports(alimentParId('kiwi'), 2).micros[6]).toBe(136) // vitamine C
  })

  it('repères : vitamine D visée par l’assiette, le reste vient du soleil', () => {
    const d = NUTRIMENTS.find((n) => n.id === 'vitD')
    expect(cibleMicro(d, 'kader')).toBe(15)
    expect(cibleAssiette(d, 'kader')).toBe(5)
    expect(cibleMicro(NUTRIMENTS.find((n) => n.id === 'mg'), 'morgane')).toBe(360)
    expect(NUTRIMENTS.every((n) => ['energie', 'peau'].includes(n.role))).toBe(true)
  })

  it('les recettes portent leurs micros par portion', () => {
    for (const r of RECETTES) expect(r.micros, r.id).toHaveLength(NUTRIMENTS.length)
    const chili = recetteParId('chili-con-carne')
    const seul = RECETTES.find((r) => r.portions === 1)
    expect(chili.micros[0]).toBeGreaterThan(0)
    expect(seul.micros.every((x) => x >= 0)).toBe(true)
  })

  it('nouvelles recettes de Kader : riches en vitamines, sans porc', () => {
    const ids = ['pates-sardines-epinards', 'boeuf-patate-douce-brocoli', 'foies-volaille-lentilles', 'maquereau-riz-carottes',
      'salade-pois-chiches-thon', 'porridge-noix-kiwi', 'omelette-epinards-champignons', 'skyr-noix-kiwi-chocolat', 'smoothie-fruits-rouges-avoine']
    const kader = new Set(recettesPour('kader').map((r) => r.id))
    for (const id of ids) {
      const r = recetteParId(id)
      expect(r, id).toBeTruthy()
      expect(kader.has(id)).toBe(true)
      expect(r.ingredients.some((i) => i.al.porc), id).toBe(false)
      expect(richeEn(r.micros, 'kader').length, id).toBeGreaterThanOrEqual(3)
    }
    expect(recetteParId('foies-volaille-lentilles').unParSemaine).toBe(true)
    expect(richeEn(recetteParId('pates-sardines-epinards').micros).map((n) => n.id)).toEqual(expect.arrayContaining(['fer', 'b12', 'vitD']))
  })
})
