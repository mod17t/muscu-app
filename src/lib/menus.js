// Menu de la semaine : 4 repas par jour (petit-déj, déjeuner, collation, dîner) pris dans
// les recettes du profil, avec quelques « en plus » pour atteindre ses repères.
// L'appli peut le composer (un menu différent à chaque fois), ou on le fait soi-même ;
// puis la liste de courses se remplit en un appui, quantités ajustées aux portions.

import { recettesPour, recetteParId, PRIX_PETIT_BUDGET } from './recettes'
import { alimentParId, apports, cout } from './aliments'

export const CRENEAUX = [
  { id: 'matin', nom: 'Petit-déj', moment: 'matin' },
  { id: 'midi', nom: 'Déjeuner', moment: 'repas' },
  { id: 'collation', nom: 'Collation', moment: 'collation' },
  { id: 'soir', nom: 'Dîner', moment: 'repas' },
]
export const CRENEAU_IDS = CRENEAUX.map((c) => c.id)
export const JOURS_POSSIBLES = [3, 5, 7]

// Repères par jour (mêmes que l'onglet Repères) et petits « en plus » pour les atteindre.
export const CIBLES = {
  kader: { kcal: 3300, prot: 170 },
  morgane: { kcal: 2200, prot: 90 },
}
const EXTRAS = {
  kader: [['banane', 1], ['lait-entier', 250], ['amandes', 30], ['skyr', 150], ['yaourt', 1], ['pain-complet', 60], ['beurre-cacahuete', 30]],
  morgane: [['pomme', 1], ['yaourt', 1], ['skyr', 150], ['amandes', 20], ['kiwi', 2], ['fruits-rouges', 100], ['orange', 1]],
}
export const extrasPossibles = (profilId) => EXTRAS[profilId] ?? EXTRAS.kader

// Hasard reproductible (même graine = même menu) : utile pour les tests.
export function hasard(graine) {
  let a = graine >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const nouvelleGraine = () => (Math.floor(Math.random() * 4294967295) ^ Date.now()) >>> 0

function melanger(liste, alea) {
  for (let i = liste.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1));
    [liste[i], liste[j]] = [liste[j], liste[i]]
  }
  return liste
}

export const jourVide = () => ({ matin: null, midi: null, collation: null, soir: null, extras: [], portions: {} })

// Part des calories du jour visée par repas (le reste vient des « en plus »).
const PARTS = { matin: 0.24, midi: 0.3, collation: 0.16, soir: 0.3 }
export const PORTIONS = [1, 1.5, 2]
export const portionDe = (jour, creneauId) => jour?.portions?.[creneauId] ?? 1

// Portion la plus proche de ce qu'il faut à ce repas (ex. une salade « pour tous »
// servie × 1,5 pour Kader). Jamais plus de 2 portions.
function portionPour(profilId, recette, creneauId) {
  if (!recette) return 1
  const cible = ((CIBLES[profilId] ?? CIBLES.kader).kcal - 250) * PARTS[creneauId]
  return PORTIONS.reduce((m, f) => (Math.abs(recette.kcal * f - cible) < Math.abs(recette.kcal * m - cible) ? f : m), 1)
}
const avecPortion = (jour, profilId, creneauId) => {
  const f = portionPour(profilId, recetteParId(jour[creneauId]), creneauId)
  const portions = { ...(jour.portions ?? {}) }
  if (f > 1) portions[creneauId] = f
  else delete portions[creneauId]
  return { ...jour, portions }
}

function candidats(profilId, moment, petitBudget) {
  const tous = recettesPour(profilId).filter((r) => r.moment === moment)
  if (!petitBudget) return tous
  const pas = tous.filter((r) => r.prix <= PRIX_PETIT_BUDGET)
  return pas.length >= 3 ? pas : [...tous].sort((x, y) => x.prix - y.prix).slice(0, Math.max(3, Math.ceil(tous.length / 2)))
}

const recettesDuJour = (jour) => (jour ? CRENEAU_IDS.map((c) => jour[c]).filter(Boolean) : [])

// Choisit une recette pour un créneau : au hasard, mais en évitant ce qui est déjà
// dans le menu, la veille, le même jour, et (un peu) le menu précédent.
function choisir({ liste, alea, jours, d, precedent, exclure = null }) {
  const compte = new Map()
  for (const j of jours) for (const id of recettesDuJour(j)) compte.set(id, (compte.get(id) ?? 0) + 1)
  const proches = new Set([...recettesDuJour(jours[d - 1]), ...recettesDuJour(jours[d]), ...recettesDuJour(jours[d + 1])])
  let meilleur = null
  let score = -Infinity
  for (const r of liste) {
    if (r.id === exclure && liste.length > 1) continue
    const s = alea() - 1.2 * (compte.get(r.id) ?? 0) - (proches.has(r.id) ? 2 : 0) - (precedent.has(r.id) ? 0.6 : 0)
    if (s > score) { score = s; meilleur = r }
  }
  return meilleur?.id ?? null
}

// Ajoute 0 à 3 « en plus » pour approcher les calories et protéines du jour.
function completer(profilId, jour, alea) {
  const cible = CIBLES[profilId] ?? CIBLES.kader
  const t = totalJour({ ...jour, extras: [] })
  const choix = melanger([...extrasPossibles(profilId)], alea)
  if (cible.prot - t.prot > 20) choix.sort((x, y) => apports(alimentParId(y[0]), y[1]).prot - apports(alimentParId(x[0]), x[1]).prot)
  const extras = []
  let kcal = t.kcal
  for (const [id, q] of choix) {
    if (extras.length >= 3 || cible.kcal - kcal < 120) break
    const e = apports(alimentParId(id), q)
    if (e.kcal <= cible.kcal - kcal + 120) { extras.push([id, q]); kcal += e.kcal }
  }
  return extras
}

// Menu composé par l'appli. precedent : l'ancien menu, pour en proposer un vraiment différent.
export function genererMenu({ profilId, nbJours = 7, graine = nouvelleGraine(), precedent = null, petitBudget = false, debut }) {
  const alea = hasard(graine)
  const avant = new Set((precedent?.jours ?? []).flatMap(recettesDuJour))
  const jours = Array.from({ length: nbJours }, () => jourVide())
  for (let d = 0; d < nbJours; d++) {
    for (const c of CRENEAUX) {
      jours[d][c.id] = choisir({ liste: candidats(profilId, c.moment, petitBudget), alea, jours, d, precedent: avant })
      jours[d] = avecPortion(jours[d], profilId, c.id)
    }
    jours[d].extras = completer(profilId, jours[d], alea)
  }
  return { id: profilId, debut, jours, graine }
}

// Une autre recette pour un seul créneau (bouton « Changer »).
export function changerRecette(menu, d, creneauId, graine = nouvelleGraine(), petitBudget = false) {
  const c = CRENEAUX.find((x) => x.id === creneauId)
  const jours = menu.jours.map((j) => ({ ...j }))
  const actuel = jours[d][creneauId]
  jours[d][creneauId] = null
  jours[d][creneauId] = choisir({ liste: candidats(menu.id, c.moment, petitBudget), alea: hasard(graine), jours, d, precedent: new Set(), exclure: actuel })
  jours[d] = avecPortion(jours[d], menu.id, creneauId)
  return { ...menu, jours }
}

export function poserRecette(menu, d, creneauId, recetteId) {
  const jours = menu.jours.map((j, i) => (i === d ? avecPortion({ ...j, [creneauId]: recetteId }, menu.id, creneauId) : j))
  return { ...menu, jours }
}

export function menuVide({ profilId, nbJours = 7, debut }) {
  return { id: profilId, debut, jours: Array.from({ length: nbJours }, () => jourVide()), graine: 0 }
}

// Calories, protéines et prix d'un jour (recettes à 1 portion + en plus).
export function totalJour(jour) {
  let kcal = 0, prot = 0, prix = 0
  for (const c of CRENEAU_IDS) {
    const r = recetteParId(jour?.[c])
    const f = portionDe(jour, c)
    if (r) { kcal += r.kcal * f; prot += r.prot * f; prix += r.prix * f }
  }
  for (const [id, q] of jour?.extras ?? []) {
    const al = alimentParId(id)
    if (!al) continue
    const e = apports(al, q)
    kcal += e.kcal; prot += e.prot; prix += cout(al, q)
  }
  return { kcal: Math.round(kcal / 10) * 10, prot: Math.round(prot), prix: Math.round(prix * 100) / 100 }
}

export function resumeMenu(menu) {
  const totaux = menu.jours.map(totalJour)
  const n = Math.max(1, totaux.length)
  const somme = (k) => totaux.reduce((s, t) => s + t[k], 0)
  return {
    kcal: Math.round(somme('kcal') / n / 10) * 10,
    prot: Math.round(somme('prot') / n),
    prix: Math.round(somme('prix') * 100) / 100,
    repas: menu.jours.reduce((s, j) => s + recettesDuJour(j).length, 0),
  }
}

// Courses du menu : chaque recette compte pour le nombre de repas où elle apparaît
// (une recette « 3 portions » servie une fois = un tiers des ingrédients).
// Produits de placard à part ; cuillères sans quantité ; pièces arrondies au-dessus.
export function articlesDuMenu(menu) {
  const parAliment = new Map()
  const placard = new Set()
  const ajouter = (al, qte) => {
    const l = parAliment.get(al.id) ?? { al, qte: 0, avecQte: false }
    if (qte != null) { l.qte += qte; l.avecQte = true }
    parAliment.set(al.id, l)
  }
  const fois = new Map()
  for (const j of menu.jours) for (const c of CRENEAU_IDS) if (j[c]) fois.set(j[c], (fois.get(j[c]) ?? 0) + portionDe(j, c))
  for (const [id, n] of fois) {
    const r = recetteParId(id)
    if (!r) continue
    for (const { al, q, u } of r.ingredients) {
      if (al.placard) { placard.add(al.nom); continue }
      ajouter(al, u === al.u ? (q * n) / r.portions : null)
    }
  }
  for (const j of menu.jours) {
    for (const [id, q] of j.extras ?? []) {
      const al = alimentParId(id)
      if (al) ajouter(al, q)
    }
  }
  const articles = [...parAliment.values()].map(({ al, qte, avecQte }) => {
    if (!avecQte) return { al, qte: null, unite: null }
    const arrondie = al.u === 'pc' ? Math.ceil(qte - 1e-9) : Math.ceil(qte / 10 - 1e-9) * 10
    return { al, qte: Math.max(al.u === 'pc' ? 1 : 10, arrondie), unite: al.u }
  })
  return { articles, placard: [...placard] }
}

// Date (AAAA-MM-JJ) du jour d du menu.
export function dateDuJourMenu(debut, d) {
  const [a, m, j] = debut.split('-').map(Number)
  const x = new Date(a, m - 1, j + d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}
