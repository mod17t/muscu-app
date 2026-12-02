// Vitamines, minéraux, oméga-3 et fibres des aliments du catalogue.
// Valeurs indicatives (tables Ciqual / USDA arrondies) : pour 100 g ou 100 ml,
// ou pour 1 pièce (boîte, œuf, fruit) quand l'aliment est compté à la pièce.
// Repères par jour : ANSES (adultes), arrondis.

export const NUTRIMENTS = [
  { id: 'fer', nom: 'Fer', unite: 'mg', role: 'energie', utile: 'Transporte l’oxygène : contribue à réduire la fatigue', cibles: { kader: 11, morgane: 11 } },
  { id: 'mg', nom: 'Magnésium', unite: 'mg', role: 'energie', utile: 'Muscles, nerfs : contribue à réduire la fatigue', cibles: { kader: 420, morgane: 360 } },
  { id: 'zinc', nom: 'Zinc', unite: 'mg', role: 'peau', utile: 'Peau, cheveux et ongles, défenses', cibles: { kader: 11, morgane: 9 } },
  { id: 'vitD', nom: 'Vitamine D', unite: 'µg', role: 'energie', utile: 'Muscles, os, défenses (vient surtout du soleil)', cibles: { kader: 15, morgane: 15 }, assiette: 5 },
  { id: 'b12', nom: 'Vitamine B12', unite: 'µg', role: 'energie', utile: 'Globules rouges : contribue à réduire la fatigue', cibles: { kader: 4, morgane: 4 } },
  { id: 'b9', nom: 'Vitamine B9', unite: 'µg', role: 'energie', utile: 'Renouvellement des cellules, réduit la fatigue', cibles: { kader: 330, morgane: 330 } },
  { id: 'vitC', nom: 'Vitamine C', unite: 'mg', role: 'peau', utile: 'Collagène de la peau, absorption du fer, fatigue', cibles: { kader: 110, morgane: 110 } },
  { id: 'vitA', nom: 'Vitamine A', unite: 'µg', role: 'peau', utile: 'Peau et vue', cibles: { kader: 750, morgane: 650 } },
  { id: 'vitE', nom: 'Vitamine E', unite: 'mg', role: 'peau', utile: 'Protège les cellules de la peau', cibles: { kader: 10.5, morgane: 9.9 } },
  { id: 'se', nom: 'Sélénium', unite: 'µg', role: 'peau', utile: 'Cheveux et ongles, protège les cellules', cibles: { kader: 70, morgane: 70 } },
  { id: 'o3', nom: 'Oméga-3', unite: 'g', role: 'peau', utile: 'Peau souple, cœur, cerveau', cibles: { kader: 2.5, morgane: 2 } },
  { id: 'fibres', nom: 'Fibres', unite: 'g', role: 'energie', utile: 'Digestion, énergie stable', cibles: { kader: 30, morgane: 30 } },
]
export const NB_MICROS = NUTRIMENTS.length
export const ROLES = {
  energie: 'Énergie et fatigue',
  peau: 'Peau et cheveux',
}
const IDX = Object.fromEntries(NUTRIMENTS.map((n, i) => [n.id, i]))
export const indexMicro = (id) => IDX[id]

// Repère du jour pour un profil. assiette : part réaliste par l'alimentation
// (la vitamine D vient surtout du soleil) — c'est elle que vise le menu.
export const cibleMicro = (n, profilId) => n.cibles[profilId] ?? n.cibles.kader
export const cibleAssiette = (n, profilId) => n.assiette ?? cibleMicro(n, profilId)

// Ordre : fer, mg, zinc, vitD, b12, b9, vitC, vitA, vitE, se, o3, fibres
export const MICROS = {
  poulet: [0.4, 28, 0.8, 0.1, 0.3, 5, 0, 10, 0.2, 20, 0.02, 0],
  dinde: [0.7, 28, 1.3, 0.1, 0.4, 7, 0, 5, 0.1, 25, 0.02, 0],
  'cuisse-poulet': [0.9, 22, 1.8, 0.2, 0.5, 8, 0, 15, 0.2, 20, 0.05, 0],
  'steak-5': [2.2, 21, 4.8, 0.2, 2.2, 7, 0, 3, 0.2, 15, 0.03, 0],
  'steak-15': [2, 19, 4.3, 0.2, 2, 7, 0, 10, 0.3, 14, 0.05, 0],
  boeuf: [2.3, 23, 4.5, 0.2, 1.8, 8, 0, 3, 0.2, 16, 0.03, 0],
  porc: [0.9, 25, 2, 0.5, 0.6, 3, 0, 2, 0.2, 30, 0.02, 0],
  jambon: [0.6, 22, 1.8, 0.4, 0.5, 3, 0, 0, 0.1, 25, 0.02, 0],
  'blanc-dinde': [0.6, 25, 1.2, 0.1, 0.4, 7, 0, 0, 0.1, 20, 0.02, 0],
  'foie-volaille': [9, 20, 2.7, 0.2, 17, 560, 18, 3300, 0.7, 55, 0.1, 0],
  saumon: [0.3, 27, 0.4, 9, 3.2, 25, 0, 40, 2, 30, 2.3, 0],
  'saumon-fume': [0.6, 25, 0.4, 14, 3, 10, 0, 25, 1.4, 35, 1.5, 0],
  thon: [1.4, 32, 0.7, 2.6, 2.6, 5, 0, 16, 0.5, 84, 0.3, 0],
  sardines: [2.3, 36, 1.4, 6.3, 8.1, 9, 0, 27, 1.8, 45, 1.6, 0],
  maquereau: [1.2, 28, 0.7, 7.6, 8.6, 2, 0, 48, 1.4, 43, 2.4, 0],
  colin: [0.3, 25, 0.4, 1, 1.5, 8, 0, 10, 0.5, 30, 0.2, 0],
  crevettes: [0.5, 35, 1.3, 0.1, 1.2, 3, 0, 0, 1.3, 35, 0.3, 0],
  oeufs: [0.9, 6, 0.65, 1, 0.55, 24, 0, 80, 0.5, 15, 0.05, 0],
  'blancs-oeufs': [0.1, 11, 0.03, 0, 0.1, 4, 0, 0, 0, 20, 0, 0],
  skyr: [0.1, 12, 0.5, 0, 0.5, 15, 0, 5, 0, 3, 0, 0],
  'fb-0': [0.1, 11, 0.4, 0, 0.4, 15, 0, 2, 0, 3, 0, 0],
  'fb-3': [0.1, 11, 0.4, 0.05, 0.4, 15, 0, 30, 0.1, 3, 0.02, 0],
  yaourt: [0.1, 15, 0.6, 0.06, 0.4, 12, 1, 19, 0.06, 2.5, 0.01, 0],
  cottage: [0.1, 8, 0.4, 0.05, 0.4, 12, 0, 40, 0.1, 9, 0.02, 0],
  emmental: [0.2, 35, 4, 0.3, 2.5, 10, 0, 280, 0.5, 15, 0.2, 0],
  mozzarella: [0.3, 20, 2.9, 0.4, 2, 7, 0, 180, 0.2, 17, 0.1, 0],
  feta: [0.6, 19, 2.9, 0.4, 1.7, 32, 0, 125, 0.2, 15, 0.2, 0],
  parmesan: [0.8, 44, 2.8, 0.5, 1.2, 7, 0, 210, 0.3, 22, 0.3, 0],
  creme: [0.1, 10, 0.3, 0.1, 0.3, 5, 0, 150, 0.4, 2, 0.1, 0],
  'lait-demi': [0.03, 11, 0.4, 0.03, 0.4, 5, 1, 20, 0.04, 2, 0.01, 0],
  'lait-entier': [0.03, 11, 0.4, 0.07, 0.4, 5, 1, 45, 0.07, 2, 0.03, 0],
  lentilles: [6.5, 70, 3.3, 0, 0, 250, 2, 3, 0.5, 8, 0.1, 14],
  'lentilles-corail': [7, 60, 3.5, 0, 0, 200, 2, 3, 0.5, 8, 0.1, 10],
  'pois-chiches': [4, 80, 2.9, 0, 0, 110, 1, 5, 0.8, 8, 0.13, 16],
  'haricots-rouges': [5, 88, 2.3, 0, 0, 150, 1, 0, 0.1, 3, 0.25, 16],
  tofu: [2.5, 60, 1.5, 0, 0, 25, 0, 0, 0.1, 15, 0.5, 1.5],
  edamame: [2.3, 60, 1.4, 0, 0, 300, 6, 15, 0.7, 1, 0.4, 5],
  houmous: [2.4, 70, 1.8, 0, 0, 60, 0, 1, 0.8, 2, 0.3, 6],
  'boisson-soja': [0.4, 15, 0.2, 0, 0, 10, 0, 0, 0.1, 1, 0.1, 0.5],
  avoine: [4.5, 130, 3.6, 0, 0, 50, 0, 0, 0.7, 10, 0.1, 10],
  muesli: [4, 100, 2.5, 0, 0, 40, 1, 0, 1, 8, 0.2, 9],
  granola: [3, 90, 2, 0, 0, 30, 0, 0, 3, 8, 0.2, 7],
  riz: [0.8, 25, 1.1, 0, 0, 10, 0, 0, 0.1, 8, 0.02, 1.3],
  'riz-complet': [1.5, 110, 2, 0, 0, 20, 0, 0, 0.6, 15, 0.03, 3.5],
  pates: [1.3, 50, 1.2, 0, 0, 20, 0, 0, 0.1, 25, 0.03, 3],
  'pates-completes': [3.5, 130, 2.8, 0, 0, 40, 0, 0, 0.4, 50, 0.05, 8],
  semoule: [1.3, 45, 0.9, 0, 0, 20, 0, 0, 0.1, 25, 0.02, 4],
  quinoa: [4.6, 200, 3.1, 0, 0, 180, 0, 1, 2.4, 8, 0.25, 7],
  gnocchi: [0.5, 15, 0.3, 0, 0, 10, 3, 0, 0.1, 3, 0.02, 1.5],
  pdt: [0.4, 22, 0.3, 0, 0, 15, 15, 0, 0, 0.5, 0.02, 1.8],
  'patate-douce': [0.6, 25, 0.3, 0, 0, 11, 2.4, 700, 0.3, 0.6, 0.01, 3],
  'pain-complet': [2.2, 70, 1.8, 0, 0, 40, 0, 0, 0.5, 25, 0.05, 7],
  'pain-mie': [2, 60, 1.5, 0, 0, 30, 0, 0, 0.4, 20, 0.05, 6],
  tortillas: [0.9, 12, 0.4, 0, 0, 18, 0, 0, 0.2, 10, 0.02, 1.5],
  'galettes-riz': [0.12, 10, 0.2, 0, 0, 1.6, 0, 0, 0.05, 1.4, 0, 0.3],
  banane: [0.4, 32, 0.2, 0, 0, 24, 11, 4, 0.1, 1, 0.03, 3.1],
  pomme: [0.15, 7, 0.06, 0, 0, 5, 7, 5, 0.3, 0, 0.01, 3.6],
  orange: [0.15, 15, 0.1, 0, 0, 45, 80, 16, 0.3, 0.7, 0.01, 3.6],
  kiwi: [0.2, 13, 0.1, 0, 0, 19, 68, 3, 1.1, 0.2, 0.03, 2.3],
  clementine: [0.06, 6, 0.04, 0, 0, 14, 29, 20, 0.1, 0, 0, 1],
  poire: [0.3, 11, 0.16, 0, 0, 11, 6, 2, 0.2, 0.2, 0, 5],
  'fruits-rouges': [0.6, 15, 0.2, 0, 0, 25, 25, 3, 0.9, 0.3, 0.1, 5],
  fraises: [0.4, 13, 0.14, 0, 0, 24, 59, 1, 0.3, 0.4, 0.07, 2],
  raisin: [0.4, 7, 0.07, 0, 0, 2, 3, 3, 0.2, 0.1, 0.01, 0.9],
  mangue: [0.16, 10, 0.1, 0, 0, 43, 36, 54, 0.9, 0.6, 0.04, 1.6],
  ananas: [0.3, 12, 0.1, 0, 0, 18, 48, 3, 0.02, 0.1, 0.02, 1.4],
  citron: [0.6, 8, 0.06, 0, 0, 11, 53, 1, 0.15, 0.4, 0.03, 2.8],
  dattes: [1, 54, 0.4, 0, 0, 15, 0, 7, 0.05, 3, 0.01, 7],
  'raisins-secs': [1.9, 32, 0.2, 0, 0, 5, 2, 0, 0.1, 0.6, 0.01, 4],
  compote: [0.2, 4, 0.03, 0, 0, 1, 5, 2, 0.2, 0, 0, 1.5],
  brocoli: [0.7, 21, 0.4, 0, 0, 63, 60, 31, 0.8, 2.5, 0.1, 2.6],
  epinards: [2.1, 70, 0.5, 0, 0, 120, 10, 470, 2, 1, 0.1, 2.5],
  'haricots-verts': [0.9, 20, 0.2, 0, 0, 33, 10, 35, 0.4, 0.2, 0.05, 3.4],
  poelee: [0.6, 15, 0.3, 0, 0, 25, 15, 200, 0.6, 0.5, 0.05, 2.5],
  'petits-pois': [1.5, 33, 1.2, 0, 0, 60, 25, 35, 0.1, 1.8, 0.03, 5.5],
  courgette: [0.4, 18, 0.3, 0, 0, 24, 17, 10, 0.1, 0.2, 0.05, 1],
  carotte: [0.3, 12, 0.24, 0, 0, 19, 6, 835, 0.7, 0.1, 0, 2.8],
  tomate: [0.3, 11, 0.17, 0, 0, 15, 14, 42, 0.5, 0, 0, 1.2],
  concombre: [0.3, 13, 0.2, 0, 0, 7, 3, 5, 0.03, 0.3, 0, 0.5],
  poivron: [0.4, 12, 0.25, 0, 0, 46, 120, 120, 1.6, 0.1, 0.03, 2.1],
  salade: [0.9, 13, 0.2, 0, 0, 38, 9, 370, 0.3, 0.6, 0.06, 1.3],
  champignons: [0.5, 9, 0.5, 0.2, 0.04, 17, 2, 0, 0, 9, 0, 1],
  oignon: [0.2, 10, 0.17, 0, 0, 19, 7, 0, 0, 0.5, 0, 1.7],
  ail: [0.09, 1.3, 0.06, 0, 0, 0.2, 1.5, 0, 0, 0.7, 0, 0.1],
  'chou-fleur': [0.4, 15, 0.3, 0, 0, 57, 48, 0, 0.1, 0.6, 0.04, 2],
  betterave: [0.8, 23, 0.35, 0, 0, 80, 4, 2, 0.04, 0.7, 0, 2],
  mais: [0.8, 28, 0.7, 0, 0, 56, 4, 14, 0.1, 1, 0.03, 3.5],
  'tomates-concassees': [2.4, 48, 0.8, 0, 0, 32, 40, 160, 2.8, 1, 0.01, 5],
  avocat: [0.9, 44, 0.9, 0, 0, 120, 15, 10, 3, 0.6, 0.15, 10],
  'huile-olive': [0.5, 0, 0, 0, 0, 0, 0, 0, 14, 0, 0.7, 0],
  'huile-colza': [0, 0, 0, 0, 0, 0, 0, 0, 18, 0, 9, 0],
  amandes: [3.7, 270, 3.1, 0, 0, 44, 0, 1, 25, 4, 0, 12.5],
  noix: [2.9, 160, 3.1, 0, 0, 98, 1, 1, 0.7, 5, 9, 6.7],
  cajou: [6.7, 290, 5.8, 0, 0, 25, 0.5, 0, 0.9, 20, 0.06, 3.3],
  cacahuetes: [2, 170, 3.3, 0, 0, 240, 0, 0, 8, 7, 0, 8.5],
  'beurre-cacahuete': [1.9, 160, 2.9, 0, 0, 90, 0, 0, 9, 4, 0.03, 6],
  chia: [7.7, 335, 4.6, 0, 0, 49, 1.6, 2, 0.5, 55, 17.8, 34],
  sesame: [14.6, 350, 7.8, 0, 0, 97, 0, 0, 0.25, 34, 0.4, 12],
  'graines-courge': [8.8, 550, 7.8, 0, 0, 58, 2, 1, 2.2, 9, 0.1, 6],
  'chocolat-noir': [11, 230, 3.3, 0, 0, 10, 0, 2, 0.6, 7, 0.04, 11],
  miel: [0.4, 2, 0.2, 0, 0, 2, 0.5, 0, 0, 0.8, 0, 0],
  cacao: [13.9, 500, 6.8, 0, 0, 32, 0, 0, 0.1, 14, 0.01, 33],
  whey: [1, 100, 1.5, 0, 1, 20, 0, 0, 0.5, 15, 0, 0],
  'sauce-soja': [2.4, 40, 0.4, 0, 0, 18, 0, 0, 0, 0.5, 0, 0.8],
  epices: [30, 200, 3, 0, 0, 50, 10, 300, 10, 5, 0.5, 30],
  pesto: [1, 60, 0.6, 0, 0, 20, 1, 100, 8, 2, 0.2, 2],
  'lait-coco': [0.8, 15, 0.2, 0, 0, 5, 0.5, 0, 0.1, 2, 0, 0],
  'jus-orange': [0.1, 10, 0.05, 0, 0, 25, 40, 5, 0.1, 0.1, 0.01, 0.2],
}

const ZERO = Object.freeze(new Array(NUTRIMENTS.length).fill(0))
export const microsVides = () => new Array(NUTRIMENTS.length).fill(0)

// Micros pour une quantité dans l'unité de base de l'aliment.
export function microsDe(al, qBase) {
  const v = MICROS[al.id] ?? ZERO
  const f = al.u === 'pc' ? qBase : qBase / 100
  return v.map((x) => x * f)
}

export function ajouterMicros(total, m, f = 1) {
  for (let i = 0; i < total.length; i++) total[i] += (m[i] ?? 0) * f
  return total
}

// Nutriments dont une portion apporte au moins 30 % du repère du jour.
export function richeEn(micros, profilId = 'kader', seuil = 0.3) {
  return NUTRIMENTS.filter((n, i) => n.id !== 'fibres' && micros[i] >= cibleAssiette(n, profilId) * seuil)
}
