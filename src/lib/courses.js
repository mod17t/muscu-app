import { db, enregistrer, enregistrerTout, supprimer, vivants } from './db'
import { alimentParId, trouverAliment, normaliserTexte, enUniteDeBase, cout, formatQte } from './aliments'
import { RAYONS } from './rayons'

// Liste de courses. Un article du catalogue a toujours le même id (« a-poulet ») et
// un article tapé à la main un id tiré de son nom (« t-papier-toilette ») : ajouter
// deux fois la même chose, même depuis deux téléphones, ne crée jamais de doublon.

export const idPourAliment = (alimentId) => `a-${alimentId}`.slice(0, 64)

export function idPourTexte(nom) {
  const s = normaliserTexte(nom).replace(/ /g, '-').slice(0, 60).replace(/-+$/, '')
  return s ? `t-${s}` : `t-${crypto.randomUUID().slice(0, 8)}`
}

export const alimentDeLigne = (ligne) => (ligne.id.startsWith('a-') ? alimentParId(ligne.id.slice(2)) : null)

const arrondi = (q) => Math.min(100000, Math.max(0, Math.round(q * 100) / 100))

const UNITES = {
  g: ['g', 1], gr: ['g', 1], kg: ['g', 1000], kilo: ['g', 1000], kilos: ['g', 1000],
  ml: ['ml', 1], cl: ['ml', 10], l: ['ml', 1000], litre: ['ml', 1000], litres: ['ml', 1000],
}
const NOMBRE = '(\\d+(?:[.,]\\d+)?)'
const UNITE = '(kilos|kilo|kg|gr|g|ml|cl|litres|litre|l)'
const AU_DEBUT = new RegExp(`^${NOMBRE}\\s*(?:${UNITE}(?![a-zà-ÿ]))?\\s*(?:de\\s+|d['’]\\s*)?(.+)$`, 'i')
const A_LA_FIN = new RegExp(`^(.+?)\\s+${NOMBRE}\\s*(?:${UNITE})?$`, 'i')

// « 500 g de poulet », « poulet 500g », « 6 œufs », « lait 2 L » → nom, quantité, unité.
export function analyserSaisie(texte) {
  const t = String(texte ?? '').replace(/\s+/g, ' ').trim()
  let nom = t, nombre = null, unite = null
  const debut = t.match(AU_DEBUT)
  const fin = debut ? null : t.match(A_LA_FIN)
  if (debut) [, nombre, unite, nom] = debut
  else if (fin) [, nom, nombre, unite] = fin
  nom = nom.trim()
  if (nombre == null || !nom) return { nom: t, qte: null, unite: null }
  const n = parseFloat(nombre.replace(',', '.'))
  if (!(n > 0)) return { nom, qte: null, unite: null }
  const [u, facteur] = unite ? UNITES[unite.toLowerCase()] : ['pc', 1]
  return { nom, qte: arrondi(n * facteur), unite: u }
}

// Ajoute des articles : { al } (catalogue) ou { nom } (texte libre), avec ou sans quantité.
// Même article déjà dans la liste : les quantités s'additionnent (même unité),
// sinon la nouvelle quantité remplace l'ancienne. Un article coché ou retiré revient.
export async function ajouterArticles(articles) {
  const lignes = new Map()
  const modifiees = new Set()
  await db.transaction('rw', db.courses, async () => {
    for (const art of articles) {
      const nom = (art.al ? art.al.nom : String(art.nom ?? '')).replace(/\s+/g, ' ').trim()
      if (!nom) continue
      const id = art.al ? idPourAliment(art.al.id) : idPourTexte(nom)
      const qte = art.qte == null || !(art.qte > 0) ? null : arrondi(art.qte)
      const unite = qte == null ? null : art.unite
      const existant = lignes.get(id) ?? (await db.courses.get(id))
      let ligne
      if (existant && !existant.deleted && !existant.coche) {
        if (qte == null) { lignes.set(id, existant); continue }
        const somme = existant.qte != null && existant.unite === unite
        ligne = { ...existant, qte: somme ? arrondi(existant.qte + qte) : qte, unite }
      } else {
        ligne = { id, nom, rayon: art.al?.rayon ?? 'autre', qte, unite, coche: false, deleted: 0 }
      }
      lignes.set(id, ligne)
      modifiees.add(id)
    }
    if (modifiees.size) await enregistrerTout('courses', [...modifiees].map((id) => lignes.get(id)))
  })
  return modifiees.size
}

// Texte tapé dans la liste : reconnaît les aliments du catalogue (rayon, prix).
export function ajouterSaisie(texte) {
  const { nom, qte, unite } = analyserSaisie(texte)
  const al = trouverAliment(nom)
  return ajouterArticles([al ? { al, qte, unite } : { nom, qte, unite }])
}

// Ingrédients d'une recette. Les produits de placard (huile, épices…) ne sont pas
// ajoutés : on les a souvent déjà. Les cuillères ne comptent pas comme quantité.
export async function ajouterRecette(recette) {
  const placard = []
  const articles = []
  for (const { al, q, u } of recette.ingredients) {
    if (al.placard) { placard.push(al.nom); continue }
    const parUnite = u === al.u
    articles.push({ al, qte: parUnite ? q : null, unite: parUnite ? al.u : null })
  }
  const ajoutes = await ajouterArticles(articles)
  return { ajoutes, placard: [...new Set(placard)] }
}

export function ajouterBasiques(profil) {
  return ajouterArticles(profil.basiques.map(([id, q]) => {
    const al = alimentParId(id)
    return { al, qte: q, unite: al.u }
  }))
}

export async function basculerCoche(id) {
  const l = await db.courses.get(id)
  if (l && !l.deleted) await enregistrer('courses', { ...l, coche: !l.coche })
}

export const retirerArticle = (id) => supprimer('courses', id)

async function retirerTout(filtre) {
  const t = Date.now()
  const a = vivants(await db.courses.toArray()).filter(filtre)
  await db.courses.bulkPut(a.map((l) => ({ ...l, updatedAt: t, dirty: 1, deleted: 1 })))
  return a.length
}

export const retirerCoches = () => retirerTout((l) => l.coche)
export const viderListe = () => retirerTout(() => true)

// Articles à acheter regroupés par rayon (ordre du magasin), puis ceux déjà dans le panier.
export function grouperListe(lignes) {
  const tri = (x, y) => x.nom.localeCompare(y.nom, 'fr')
  const aAcheter = lignes.filter((l) => !l.coche)
  const groupes = RAYONS.map((r) => ({ rayon: r, articles: aAcheter.filter((l) => l.rayon === r.id).sort(tri) }))
    .filter((g) => g.articles.length)
  return { groupes, panier: lignes.filter((l) => l.coche).sort(tri) }
}

export const quantiteLigne = (l) => formatQte(l.qte, l.unite, alimentDeLigne(l))

// Texte à envoyer par message ou à coller dans Notes.
export function texteListe(lignes) {
  const { groupes } = grouperListe(lignes)
  const blocs = groupes.map((g) =>
    `${g.rayon.nom}\n${g.articles.map((l) => `- ${l.nom}${l.qte != null ? ` (${quantiteLigne(l)})` : ''}`).join('\n')}`)
  return ['Liste de courses', ...blocs].join('\n\n')
}

// Total estimé des articles à acheter qui ont une quantité et un prix connu.
export function coutEstime(lignes) {
  let total = 0, sansPrix = 0
  for (const l of lignes) {
    if (l.coche) continue
    const al = alimentDeLigne(l)
    const qBase = al && l.qte != null ? enUniteDeBase(al, l.qte, l.unite) : null
    if (qBase == null) sansPrix++
    else total += cout(al, qBase)
  }
  return { total: Math.round(total * 100) / 100, sansPrix }
}

// ---------- Recettes favorites ----------
export async function basculerFavori(recetteId) {
  const f = await db.favoris.get(recetteId)
  if (f && !f.deleted) await supprimer('favoris', recetteId)
  else await enregistrer('favoris', { id: recetteId })
}
