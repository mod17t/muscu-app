// Note sur 10 d'une recette pour un profil : est-elle intéressante pour son objectif ?
// 4 critères, pour une portion :
//   Protéines (5 pts)          : quantité par portion (2,5) et part des calories venant des protéines (2,5)
//   Calories (2 pts)           : adaptées au moment (petit-déj, repas, collation) et aux besoins du profil
//   Prix (1,5 pt)              : compatible avec 50 € de courses la semaine
//   Fruits et légumes (1,5 pt)
// Pour Kader (prise de muscle), une recette légère peut être servie × 1,5 ou × 2 (comme
// dans les menus) ; pour Morgane (silhouette tonique), on regarde la portion telle quelle.

import { CIBLES, budgetPour } from './menus'

const PARTS = { matin: 0.24, repas: 0.3, collation: 0.16 }
// Protéines visées par portion, et densité visée (g de protéines pour 100 kcal : de -> à).
const PROT = {
  kader: { matin: 30, repas: 40, collation: 25, densite: [2.5, 5.5] },
  morgane: { matin: 20, repas: 28, collation: 15, densite: [4, 7] },
}
const arrondiDemi = (x) => Math.round(x * 2) / 2
const virgule = (x) => String(x).replace('.', ',')
const euros = (x) => `${x.toFixed(2).replace('.', ',')} €`

export function noterRecette(rec, profilId) {
  const p = PROT[profilId] ?? PROT.kader
  const cible = CIBLES[profilId] ?? CIBLES.kader
  const moment = PARTS[rec.moment] ? rec.moment : 'repas'
  const details = []

  // Portion retenue : × 1, 1,5 ou 2 pour Kader, la plus proche de ses besoins.
  const visees = cible.kcal * PARTS[moment]
  const facteurs = profilId === 'kader' ? [1, 1.5, 2] : [1]
  let portion = { f: 1, ecart: Math.abs(rec.kcal - visees) / visees }
  for (const f of facteurs) {
    const ecart = Math.abs(rec.kcal * f - visees) / visees
    if (ecart < portion.ecart - 0.05) portion = { f, ecart }
  }
  const prot = rec.prot * portion.f
  const fois = portion.f > 1 ? ` (× ${virgule(portion.f)})` : ''

  // 1. Protéines
  const ptsQte = 2.5 * Math.min(1, prot / p[moment])
  const densite = rec.kcal > 0 ? (rec.prot * 100) / rec.kcal : 0
  const [bas, haut] = p.densite
  const ptsDensite = 2.5 * Math.min(1, Math.max(0, (densite - bas) / (haut - bas)))
  const ptsProt = arrondiDemi(ptsQte + ptsDensite)
  details.push({
    critere: 'Protéines', points: ptsProt, max: 5,
    texte: ptsProt >= 4 ? `Riche en protéines : ${Math.round(prot)} g par portion${fois}.`
      : ptsProt >= 2.5 ? `Protéines correctes : ${Math.round(prot)} g${fois} (idéal : ${p[moment]} g).`
        : `Peu de protéines : ${Math.round(prot)} g${fois} (idéal : ${p[moment]} g). Ajoute œufs, poulet, skyr ou lentilles.`,
  })

  // 2. Calories adaptées au moment
  let ptsKcal = portion.ecart <= 0.2 ? 2 : portion.ecart <= 0.35 ? 1.5 : portion.ecart <= 0.5 ? 1 : 0
  if (portion.f === 2 && ptsKcal > 0) ptsKcal -= 0.5 // il faut doubler la recette
  const ideal = Math.round(visees / 10) * 10
  details.push({
    critere: 'Calories', points: ptsKcal, max: 2,
    texte: ptsKcal >= 1.5 && portion.ecart <= 0.2 ? `${rec.kcal} kcal${fois} : bien pour ce moment de la journée.`
      : rec.kcal * portion.f > visees ? `${rec.kcal} kcal : un peu lourd pour ce moment (idéal ≈ ${ideal} kcal).`
        : `${rec.kcal} kcal : un peu léger pour ce moment (idéal ≈ ${ideal} kcal).`,
  })

  // 3. Prix (part du budget de 50 € la semaine pour ce repas, avec 10 % de marge)
  const partBudget = (budgetPour(7) / 7) * PARTS[moment] * 1.1
  const prix = rec.prix * portion.f
  const ptsPrix = prix <= partBudget ? 1.5 : prix <= partBudget * 1.5 ? 1 : 0
  details.push({
    critere: 'Prix', points: ptsPrix, max: 1.5,
    texte: ptsPrix === 1.5 ? `Bon marché : ≈ ${euros(prix)} la portion${fois}.`
      : `≈ ${euros(prix)} la portion${fois} : ${ptsPrix ? 'un peu' : 'trop'} cher pour 50 € la semaine.`,
  })

  // 4. Fruits et légumes
  const vegetal = rec.ingredients.filter(({ al }) => al.cat === 'legumes' || al.cat === 'fruits')
  const assez = vegetal.some(({ al, qBase }) => (al.u === 'pc' ? qBase / rec.portions >= 0.5 : qBase / rec.portions >= 80))
  const ptsVeg = assez ? 1.5 : vegetal.length ? 0.5 : 0
  details.push({
    critere: 'Fruits et légumes', points: ptsVeg, max: 1.5,
    texte: ptsVeg === 1.5 ? 'Avec des fruits ou des légumes.'
      : ptsVeg ? 'Un peu de fruits ou légumes : une vraie portion serait mieux.' : 'Ni fruit ni légume : ajoutes-en pour gagner des points.',
  })

  const note = arrondiDemi(details.reduce((s, d) => s + d.points, 0))
  const verdict = note >= 8 ? 'Excellente pour l’objectif'
    : note >= 6 ? 'Bonne recette pour l’objectif'
      : note >= 4 ? 'Correcte, de temps en temps'
        : 'Pas adaptée à l’objectif'
  return { note, noteTexte: `${virgule(note)}/10`, verdict, details, portion: portion.f }
}

export const couleurNote = (note) => (note >= 8 ? 'vert' : note >= 6 ? 'accent' : note >= 4 ? 'jaune' : 'rouge')
