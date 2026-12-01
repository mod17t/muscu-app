import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { db, vivants } from './db'
import { alimentParId } from './aliments'
import { recetteParId } from './recettes'
import { PROFILS_NUTRITION } from './nutrition'
import { valider } from './validation'
import {
  analyserSaisie, idPourTexte, idPourAliment, ajouterArticles, ajouterSaisie, ajouterRecette, ajouterBasiques,
  basculerCoche, retirerArticle, retirerCoches, viderListe, grouperListe, texteListe, coutEstime, quantiteLigne, basculerFavori,
} from './courses'

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()))
})

const liste = async () => vivants(await db.courses.toArray())
const ligne = (id) => db.courses.get(id)

describe('saisie rapide', () => {
  it.each([
    ['500 g de poulet', { nom: 'poulet', qte: 500, unite: 'g' }],
    ['500g poulet', { nom: 'poulet', qte: 500, unite: 'g' }],
    ['poulet 500 g', { nom: 'poulet', qte: 500, unite: 'g' }],
    ['2 kg pommes de terre', { nom: 'pommes de terre', qte: 2000, unite: 'g' }],
    ['1,5 kg riz', { nom: 'riz', qte: 1500, unite: 'g' }],
    ['lait 2 L', { nom: 'lait', qte: 2000, unite: 'ml' }],
    ['2 litres de lait', { nom: 'lait', qte: 2000, unite: 'ml' }],
    ['6 œufs', { nom: 'œufs', qte: 6, unite: 'pc' }],
    ['3 gousses d’ail', { nom: 'gousses d’ail', qte: 3, unite: 'pc' }],
    ['  papier   toilette ', { nom: 'papier toilette', qte: null, unite: null }],
    ['0 banane', { nom: 'banane', qte: null, unite: null }],
  ])('« %s »', (texte, attendu) => {
    expect(analyserSaisie(texte)).toEqual(attendu)
  })

  it('id stables et valides', () => {
    expect(idPourTexte('Papier toilette')).toBe('t-papier-toilette')
    expect(idPourTexte('papier  TOILETTE !')).toBe('t-papier-toilette')
    expect(idPourTexte('🙂')).toMatch(/^t-[a-z0-9-]{8}$/)
    expect(idPourTexte('x'.repeat(200))).toMatch(/^[a-z0-9-]{1,64}$/)
    expect(idPourAliment('poulet')).toBe('a-poulet')
  })
})

describe('liste de courses', () => {
  it('même article : quantités additionnées, jamais de doublon', async () => {
    const poulet = alimentParId('poulet')
    await ajouterArticles([{ al: poulet, qte: 500, unite: 'g' }])
    await ajouterArticles([{ al: poulet, qte: 500, unite: 'g' }, { al: poulet }])
    expect(await liste()).toHaveLength(1)
    expect(await ligne('a-poulet')).toMatchObject({ nom: 'Blanc de poulet', rayon: 'boucherie', qte: 1000, unite: 'g', coche: false, dirty: 1 })
    // Unité différente : la nouvelle quantité remplace l'ancienne.
    await ajouterArticles([{ al: poulet, qte: 2, unite: 'pc' }])
    expect(await ligne('a-poulet')).toMatchObject({ qte: 2, unite: 'pc' })
  })

  it('un article coché ou retiré revient, décoché, avec la nouvelle quantité', async () => {
    const banane = alimentParId('banane')
    await ajouterArticles([{ al: banane, qte: 6, unite: 'pc' }])
    await basculerCoche('a-banane')
    expect((await ligne('a-banane')).coche).toBe(true)
    await ajouterArticles([{ al: banane, qte: 4, unite: 'pc' }])
    expect(await ligne('a-banane')).toMatchObject({ coche: false, qte: 4 })
    await retirerArticle('a-banane')
    expect((await ligne('a-banane')).deleted).toBe(1)
    await ajouterArticles([{ al: banane }])
    expect(await ligne('a-banane')).toMatchObject({ deleted: 0, qte: null, unite: null })
  })

  it('saisie libre : reconnaît le catalogue, sinon rayon « Autre »', async () => {
    await ajouterSaisie('2 kg pommes de terre')
    await ajouterSaisie('papier toilette')
    await ajouterSaisie('   ')
    expect(await ligne('a-pdt')).toMatchObject({ rayon: 'fruits-legumes', qte: 2000, unite: 'g' })
    expect(await ligne('t-papier-toilette')).toMatchObject({ nom: 'papier toilette', rayon: 'autre', qte: null })
    expect(await liste()).toHaveLength(2)
  })

  it('recette : ingrédients ajoutés, placard et cuillères à part', async () => {
    const rec = recetteParId('bowl-poulet-riz')
    const r = await ajouterRecette(rec)
    expect(r.placard).toEqual(['Huile d’olive', 'Sauce soja', 'Épices et herbes'])
    expect(r.ajoutes).toBe(3)
    expect(await ligne('a-poulet')).toMatchObject({ qte: 160, unite: 'g' })
    expect(await ligne('a-huile-olive')).toBeUndefined()
    // Beurre de cacahuète en cuillère : ajouté sans quantité.
    await ajouterRecette(recetteParId('porridge-banane'))
    expect(await ligne('a-beurre-cacahuete')).toMatchObject({ qte: null, unite: null })
  })

  it('basiques de la semaine en un geste', async () => {
    const p = PROFILS_NUTRITION.kader
    expect(await ajouterBasiques(p)).toBe(p.basiques.length)
    expect(await liste()).toHaveLength(p.basiques.length)
    await ajouterBasiques(p)
    expect((await ligne('a-oeufs')).qte).toBe(36)
  })

  it('cocher, retirer les cochés, vider', async () => {
    await ajouterSaisie('riz')
    await ajouterSaisie('pâtes')
    await ajouterSaisie('lait')
    await basculerCoche('a-riz')
    expect(await retirerCoches()).toBe(1)
    expect((await ligne('a-riz')).deleted).toBe(1)
    expect((await ligne('a-riz')).dirty).toBe(1)
    expect(await viderListe()).toBe(2)
    expect(await liste()).toEqual([])
  })

  it('regroupement par rayon dans l’ordre du magasin, texte à partager, total estimé', async () => {
    await ajouterArticles([
      { al: alimentParId('skyr'), qte: 1000, unite: 'g' },
      { al: alimentParId('banane'), qte: 6, unite: 'pc' },
      { al: alimentParId('poulet'), qte: 1000, unite: 'g' },
      { nom: 'Éponges' },
    ])
    await basculerCoche('a-skyr')
    const l = await liste()
    const { groupes, panier } = grouperListe(l)
    expect(groupes.map((g) => g.rayon.id)).toEqual(['fruits-legumes', 'boucherie', 'autre'])
    expect(panier.map((x) => x.id)).toEqual(['a-skyr'])
    expect(quantiteLigne(l.find((x) => x.id === 'a-poulet'))).toBe('1 kg')
    const t = texteListe(l)
    expect(t).toContain('Fruits et légumes\n- Bananes (6)')
    expect(t).toContain('- Blanc de poulet (1 kg)')
    expect(t).not.toContain('Skyr')
    // 6 bananes × 0,25 € + 1 kg de poulet × 12 € ; les éponges n'ont pas de prix.
    expect(coutEstime(l)).toEqual({ total: 13.5, sansPrix: 1 })
  })

  it('chaque ligne écrite passe la validation de la synchro', async () => {
    await ajouterBasiques(PROFILS_NUTRITION.morgane)
    await ajouterSaisie('papier toilette')
    await basculerCoche('a-avocat')
    for (const l of await db.courses.toArray()) expect(valider('courses', l), l.id).not.toBeNull()
  })
})

describe('recettes favorites', () => {
  it('étoile : ajoute puis retire', async () => {
    await basculerFavori('porridge-banane')
    expect(await db.favoris.get('porridge-banane')).toMatchObject({ deleted: 0, dirty: 1 })
    expect(valider('favoris', await db.favoris.get('porridge-banane'))).not.toBeNull()
    await basculerFavori('porridge-banane')
    expect((await db.favoris.get('porridge-banane')).deleted).toBe(1)
    await basculerFavori('porridge-banane')
    expect((await db.favoris.get('porridge-banane')).deleted).toBe(0)
  })
})

describe('validation des courses', () => {
  const base = { id: 'a-riz', nom: 'Riz', rayon: 'epicerie', qte: 1000, unite: 'g', coche: false, updatedAt: 1, deleted: 0 }
  it('accepte une ligne correcte, refuse les incohérences', () => {
    expect(valider('courses', base)).toMatchObject({ id: 'a-riz', qte: 1000 })
    expect(valider('courses', { ...base, qte: null, unite: null })).not.toBeNull()
    expect(valider('courses', { ...base, unite: null })).toBeNull()
    expect(valider('courses', { ...base, qte: null })).toBeNull()
    expect(valider('courses', { ...base, id: 'A RIZ' })).toBeNull()
    expect(valider('courses', { ...base, rayon: 'cave' })).toBeNull()
    expect(valider('courses', { ...base, unite: 'kg' })).toBeNull()
    expect(valider('courses', { ...base, qte: 100001 })).toBeNull()
    expect(valider('courses', { ...base, coche: 'oui' })).toBeNull()
    expect(valider('courses', { ...base, nom: '' })).toBeNull()
    expect(valider('favoris', { id: 'x'.repeat(65), updatedAt: 1, deleted: 0 })).toBeNull()
  })
})
