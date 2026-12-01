// Conseils de nutrition par profil. Les chiffres sont des repères de départ
// (calculés à partir de la taille, du poids, de l'âge et de l'activité de chacun),
// à ajuster selon la balance et la faim. Aucune donnée personnelle n'est écrite
// ici : le site est public, seuls les repères le sont.

import { alimentParId, apports, formatQte } from './aliments'
import { recetteParId } from './recettes'

export const PROFILS_NUTRITION = {
  kader: {
    id: 'kader',
    nom: 'Kader',
    objectif: 'Prendre du muscle pour un physique en V : pecs pleins, dos large, gros bras, abdos visibles.',
    reperes: [
      { libelle: 'Calories', valeur: '3 300 – 3 500 kcal', detail: 'Ton maintien est d’environ 3 000 kcal. On ajoute 300 à 500 kcal pour construire du muscle.' },
      { libelle: 'Protéines', valeur: '150 – 180 g', detail: 'Environ 2 g par kilo de poids de corps. Soit 40 à 45 g à chacun de tes 4 repas.' },
      { libelle: 'Glucides', valeur: '400 – 450 g', detail: 'Le carburant de tes séances : riz, pâtes, avoine, pommes de terre, pain, fruits.' },
      { libelle: 'Lipides', valeur: '80 – 100 g', detail: 'Huile d’olive, œufs, beurre de cacahuète, amandes, avocat.' },
      { libelle: 'Eau', valeur: '2,5 – 3 L', detail: 'Plus les jours de salle et quand il fait chaud.' },
    ],
    regles: [
      'Mange 4 fois par jour, sans sauter de repas : petit-déjeuner, déjeuner, collation, dîner.',
      'Une source de protéines à chaque repas (viande, poisson, œufs, skyr, lentilles).',
      'Après la séance : un repas avec protéines + glucides dans les 2 heures.',
      'Tu as du mal à manger autant ? Bois une partie des calories (smoothie) et ajoute huile, beurre de cacahuète ou fromage dans tes plats.',
      'Pèse-toi une fois par semaine, le matin. Objectif : +0,5 à 1 kg par mois. Poids stable 2 semaines de suite : ajoute environ 200 kcal par jour (un bol de flocons d’avoine).',
      'Dors 7 h 30 à 9 h : le muscle se construit pendant le sommeil.',
    ],
    // Aliments mis en avant dans l'onglet Aliments.
    indispensables: ['poulet', 'steak-5', 'oeufs', 'thon', 'skyr', 'fb-0', 'avoine', 'riz', 'pates', 'pdt', 'pain-complet', 'banane', 'lait-entier', 'beurre-cacahuete', 'amandes', 'huile-olive', 'poelee', 'brocoli'],
    // Journée type : recettes de l'onglet Recettes (+ un petit extra).
    journee: [
      { repas: 'Petit-déjeuner', recette: 'overnight-oats' },
      { repas: 'Déjeuner', recette: 'bowl-poulet-riz' },
      { repas: 'Collation (avant ou après la salle)', recette: 'smoothie-masse' },
      { repas: 'Dîner', recette: 'bolognaise', plus: [['yaourt', 1, '1 yaourt']] },
    ],
    // « Mes basiques de la semaine » : ajoutés d'un coup à la liste de courses.
    basiques: [
      ['avoine', 1000], ['oeufs', 18], ['poulet', 1000], ['steak-5', 500], ['thon', 4], ['skyr', 1000],
      ['fb-0', 1000], ['lait-entier', 4000], ['riz', 1000], ['pates', 1000], ['pdt', 2000], ['pain-complet', 500],
      ['banane', 10], ['pomme', 6], ['poelee', 1000], ['brocoli', 600], ['tomates-concassees', 2],
      ['beurre-cacahuete', 350], ['amandes', 200], ['yaourt', 8],
    ],
    bonASavoir: [
      'Complément utile mais pas obligatoire : la créatine (3 à 5 g par jour, tous les jours). Elle aide un peu à gagner en force. La whey sert seulement à compléter si tu n’atteins pas tes protéines avec la nourriture.',
      'Pas besoin de « manger propre » à 100 % : 80 % d’aliments simples, le reste pour le plaisir.',
      'Petit budget : œufs, flocons d’avoine, riz, pâtes, lentilles, thon en boîte, poulet en grand format et légumes surgelés. Trie les recettes par prix pour les moins chères.',
    ],
  },

  morgane: {
    id: 'morgane',
    nom: 'Morgane',
    objectif: 'Une silhouette tonique, de l’énergie et un vrai « glow up » : peau, cheveux, posture et bien-être.',
    reperes: [
      { libelle: 'Calories', valeur: 'au moins 2 100 – 2 300 kcal', detail: 'Ce qu’il faut pour tes séances, ta croissance et ton énergie. Pas de régime : si tu as faim, mange plus.' },
      { libelle: 'Protéines', valeur: '80 g ou plus', detail: 'Environ 1,5 g par kilo de poids de corps, pour des muscles toniques. Soit 20 à 35 g à chaque repas et à la collation. Un peu plus, ce n’est pas un problème.' },
      { libelle: 'Glucides', valeur: 'à chaque repas', detail: 'Riz, pâtes, pain complet, flocons d’avoine, fruits : c’est l’énergie de tes séances.' },
      { libelle: 'Bons gras', valeur: 'tous les jours', detail: 'Avocat, huile d’olive, noix, saumon : bons pour la peau, les cheveux et les hormones.' },
      { libelle: 'Eau', valeur: '1,5 – 2 L', detail: 'Plus les jours de salle. Ta peau te dira merci.' },
    ],
    regles: [
      '3 repas + 1 ou 2 collations, sans en sauter : le muscle se construit avec assez d’énergie.',
      'Une source de protéines à chaque repas (œufs, poulet, poisson, yaourt, skyr, lentilles).',
      'Après la séance : un repas ou une collation avec protéines + glucides.',
      'Fer : viande rouge 1 à 2 fois par semaine, lentilles, épinards. Avec un fruit riche en vitamine C (orange, kiwi) pour mieux l’absorber.',
      'Calcium et vitamine D pour des os solides : yaourts, fromage, lait, et un peu de soleil.',
      'Dors 8 à 9 h : c’est le meilleur soin pour la peau, l’énergie et les muscles.',
    ],
    indispensables: ['oeufs', 'saumon', 'sardines', 'poulet', 'boeuf', 'lentilles', 'skyr', 'yaourt', 'avoine', 'patate-douce', 'quinoa', 'pain-complet', 'avocat', 'noix', 'amandes', 'fruits-rouges', 'kiwi', 'orange', 'epinards', 'brocoli', 'chocolat-noir', 'huile-colza'],
    journee: [
      { repas: 'Petit-déjeuner', recette: 'bowl-skyr' },
      { repas: 'Déjeuner', recette: 'wrap-poulet-houmous', plus: [['pomme', 1, '1 fruit']] },
      { repas: 'Collation', recette: 'smoothie-banane-cacahuete' },
      { repas: 'Dîner', recette: 'poke-saumon', plus: [['yaourt', 1, '1 yaourt']] },
    ],
    basiques: [
      ['oeufs', 12], ['skyr', 750], ['yaourt', 8], ['poulet', 600], ['saumon', 240], ['lentilles', 500],
      ['avoine', 500], ['riz', 500], ['pates-completes', 500], ['patate-douce', 1000], ['pain-complet', 500],
      ['avocat', 3], ['banane', 6], ['kiwi', 6], ['orange', 4], ['fruits-rouges', 500], ['epinards', 600],
      ['poelee', 600], ['amandes', 150], ['lait-demi', 2000], ['chocolat-noir', 100],
    ],
    bonASavoir: [
      'Pas de régime, pas de « brûle-graisses », pas de jeûne : à ton âge le corps a besoin de carburant pour se construire.',
      'Un corps tonique vient des séances et de la régularité, pas de manger moins.',
      'Fatigue inhabituelle, règles qui deviennent irrégulières, ou questions sur l’alimentation : parles-en à un médecin ou une diététicienne.',
    ],
  },
}

// Profil proposé par défaut selon le planning actif.
export const profilPourPlanning = (planningId) => (planningId?.startsWith('morgane') || planningId === 'kley' ? 'morgane' : 'kader')

// Journée type avec ses totaux, calculés depuis les recettes.
export function journeeType(profil) {
  return profil.journee.map((j) => {
    const rec = recetteParId(j.recette)
    const plus = (j.plus ?? []).map(([id, q, texte]) => {
      const al = alimentParId(id)
      return { al, q, texte: texte ?? `${formatQte(q, al.u, al)} ${al.nom.toLowerCase()}`, ...apports(al, q) }
    })
    const menu = [rec.nom, ...plus.map((p) => p.texte)].join(' + ')
    return {
      repas: j.repas, recette: rec, menu,
      kcal: Math.round((rec.kcal + plus.reduce((t, p) => t + p.kcal, 0)) / 10) * 10,
      prot: Math.round(rec.prot + plus.reduce((t, p) => t + p.prot, 0)),
    }
  })
}
