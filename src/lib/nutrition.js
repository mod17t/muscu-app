// Conseils de nutrition par profil. Les chiffres sont des repères de départ
// (calculés à partir de la taille, du poids, de l'âge et de l'activité de chacun),
// à ajuster selon la balance et la faim. Aucune donnée personnelle n'est écrite
// ici : le site est public, seuls les repères le sont.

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
    aliments: [
      { groupe: 'Protéines', liste: 'Poulet, dinde, steak haché 5 %, œufs, thon, sardines, skyr ou fromage blanc, lentilles, pois chiches' },
      { groupe: 'Glucides', liste: 'Riz, pâtes, flocons d’avoine, pommes de terre, pain complet, semoule, bananes' },
      { groupe: 'Bons gras', liste: 'Huile d’olive, beurre de cacahuète, amandes, noix, avocat' },
      { groupe: 'Fruits et légumes', liste: 'Au moins 2 fruits et 2 portions de légumes par jour, surgelés ça marche très bien' },
      { groupe: 'Budget étudiant', liste: 'Œufs, flocons d’avoine, riz, lentilles, thon en boîte, poulet en gros format, légumes surgelés' },
    ],
    journee: [
      { repas: 'Petit-déjeuner', menu: 'Overnight oats protéinés + 1 banane', kcal: 750, prot: 40 },
      { repas: 'Déjeuner', menu: 'Bowl poulet, riz, légumes, huile d’olive', kcal: 900, prot: 55 },
      { repas: 'Collation (avant ou après la salle)', menu: 'Smoothie prise de muscle', kcal: 800, prot: 40 },
      { repas: 'Dîner', menu: 'Pâtes bolognaise express + 1 yaourt', kcal: 950, prot: 50 },
    ],
    bonASavoir: [
      'Complément utile mais pas obligatoire : la créatine (3 à 5 g par jour, tous les jours). Elle aide un peu à gagner en force. La whey sert seulement à compléter si tu n’atteins pas tes protéines avec la nourriture.',
      'Pas besoin de « manger propre » à 100 % : 80 % d’aliments simples, le reste pour le plaisir.',
    ],
    recettes: [
      {
        nom: 'Bowl poulet, riz, légumes', temps: '15 min', kcal: 900, prot: 55,
        ingredients: ['150 g de blanc de poulet', '120 g de riz (cru) ou 1 sachet de riz cuit', '1 poignée de légumes surgelés (poivrons, brocolis)', '1 c. à soupe d’huile d’olive', 'Sauce soja, épices'],
        etapes: ['Fais cuire le riz (ou réchauffe le sachet).', 'Coupe le poulet en morceaux et fais-le dorer 6 à 8 min dans l’huile avec les épices.', 'Ajoute les légumes 4 min, puis un trait de sauce soja.', 'Sers sur le riz. Astuce : fais-en 3 d’un coup pour la semaine.'],
      },
      {
        nom: 'Overnight oats protéinés', temps: '5 min la veille', kcal: 750, prot: 40,
        ingredients: ['80 g de flocons d’avoine', '250 ml de lait', '150 g de skyr', '1 c. à soupe de beurre de cacahuète', '1 banane', '1 c. à café de miel'],
        etapes: ['Mélange flocons, lait et skyr dans une boîte.', 'Ajoute le beurre de cacahuète et le miel.', 'Ferme et laisse au frigo toute la nuit.', 'Le matin, ajoute la banane en rondelles.'],
      },
      {
        nom: 'Smoothie prise de muscle', temps: '3 min', kcal: 800, prot: 40,
        ingredients: ['400 ml de lait', '1 banane', '50 g de flocons d’avoine', '150 g de skyr ou fromage blanc', '1 c. à soupe de beurre de cacahuète', '1 c. à café de cacao (option)'],
        etapes: ['Mets tout dans le blender.', 'Mixe 30 secondes.', 'Bois-le dans l’heure qui suit la séance, ou en collation.'],
      },
      {
        nom: 'Pâtes bolognaise express', temps: '15 min', kcal: 950, prot: 55,
        ingredients: ['125 g de pâtes (crues)', '150 g de steak haché 5 %', '200 g de sauce tomate', '1/2 oignon', 'Gruyère râpé', 'Herbes de Provence'],
        etapes: ['Fais cuire les pâtes.', 'Fais revenir l’oignon puis la viande 5 min.', 'Ajoute la sauce tomate et les herbes, laisse 5 min.', 'Mélange avec les pâtes et ajoute le fromage.'],
      },
      {
        nom: 'Omelette complète', temps: '10 min', kcal: 650, prot: 35,
        ingredients: ['4 œufs', '1 poignée d’épinards ou de champignons', '30 g de fromage râpé', '2 tranches de pain complet', '1/2 avocat'],
        etapes: ['Bats les œufs avec sel et poivre.', 'Fais revenir les légumes 2 min, verse les œufs.', 'Ajoute le fromage, plie l’omelette.', 'Sers avec le pain et l’avocat.'],
      },
      {
        nom: 'Wrap thon express', temps: '5 min', kcal: 600, prot: 40,
        ingredients: ['2 grandes tortillas', '1 boîte de thon (140 g égoutté)', '2 c. à soupe de fromage blanc', 'Salade, tomate, maïs', 'Citron, poivre'],
        etapes: ['Mélange le thon, le fromage blanc, le citron et le poivre.', 'Étale sur les tortillas.', 'Ajoute les crudités et roule.'],
      },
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
    aliments: [
      { groupe: 'Protéines', liste: 'Œufs, poulet, dinde, saumon, thon, skyr, yaourt grec, fromage blanc, lentilles, tofu' },
      { groupe: 'Glucides', liste: 'Flocons d’avoine, riz, pâtes, patate douce, pain complet, fruits' },
      { groupe: 'Glow up (peau, cheveux)', liste: 'Saumon, sardines, noix, avocat, œufs, fruits rouges, légumes colorés' },
      { groupe: 'Fer et calcium', liste: 'Lentilles, viande rouge, épinards, yaourts, fromage, lait, amandes' },
    ],
    journee: [
      { repas: 'Petit-déjeuner', menu: 'Bowl skyr, fruits rouges, granola', kcal: 450, prot: 25 },
      { repas: 'Déjeuner', menu: 'Wrap poulet, crudités, houmous + 1 fruit', kcal: 650, prot: 35 },
      { repas: 'Collation', menu: 'Smoothie banane et beurre de cacahuète', kcal: 400, prot: 20 },
      { repas: 'Dîner', menu: 'Poke bowl saumon + 1 yaourt', kcal: 750, prot: 40 },
    ],
    bonASavoir: [
      'Pas de régime, pas de « brûle-graisses », pas de jeûne : à ton âge le corps a besoin de carburant pour se construire.',
      'Un corps tonique vient des séances et de la régularité, pas de manger moins.',
      'Fatigue inhabituelle, règles qui deviennent irrégulières, ou questions sur l’alimentation : parles-en à un médecin ou une diététicienne.',
    ],
    recettes: [
      {
        nom: 'Bowl skyr, fruits rouges, granola', temps: '3 min', kcal: 450, prot: 25,
        ingredients: ['200 g de skyr ou yaourt grec', '1 poignée de fruits rouges (frais ou surgelés)', '40 g de granola', '1 c. à café de miel', 'Quelques amandes'],
        etapes: ['Verse le skyr dans un bol.', 'Ajoute fruits, granola et amandes.', 'Termine avec le miel.'],
      },
      {
        nom: 'Toasts avocat et œuf', temps: '10 min', kcal: 500, prot: 22,
        ingredients: ['2 tranches de pain complet', '1/2 avocat', '2 œufs', 'Citron, sel, piment doux'],
        etapes: ['Fais griller le pain.', 'Écrase l’avocat avec le citron et le sel.', 'Fais cuire les œufs au plat ou mollets (6 min).', 'Pose les œufs sur les toasts avocat.'],
      },
      {
        nom: 'Poke bowl saumon', temps: '15 min', kcal: 650, prot: 35,
        ingredients: ['100 g de riz (cru)', '120 g de saumon (cuit ou fumé)', '1 poignée d’edamame ou de petits pois', '1/2 avocat', 'Concombre, carotte', 'Sauce soja, graines de sésame'],
        etapes: ['Fais cuire le riz et laisse tiédir.', 'Coupe les légumes et l’avocat.', 'Dispose tout sur le riz avec le saumon.', 'Ajoute la sauce soja et le sésame.'],
      },
      {
        nom: 'Wrap poulet, crudités, houmous', temps: '10 min', kcal: 550, prot: 35,
        ingredients: ['1 grande tortilla complète', '120 g de poulet cuit', '2 c. à soupe de houmous', 'Salade, tomate, carotte râpée'],
        etapes: ['Étale le houmous sur la tortilla.', 'Ajoute le poulet en lamelles et les crudités.', 'Roule bien serré et coupe en deux.'],
      },
      {
        nom: 'Pâtes aux lentilles corail', temps: '20 min', kcal: 600, prot: 30,
        ingredients: ['80 g de pâtes', '50 g de lentilles corail', '200 g de sauce tomate', '1/2 oignon, ail', 'Parmesan', 'Épinards (option)'],
        etapes: ['Fais revenir oignon et ail.', 'Ajoute lentilles, sauce tomate et un verre d’eau, laisse cuire 15 min.', 'Pendant ce temps, cuis les pâtes.', 'Mélange, ajoute les épinards et le parmesan.'],
      },
      {
        nom: 'Smoothie banane et beurre de cacahuète', temps: '3 min', kcal: 400, prot: 20,
        ingredients: ['250 ml de lait', '1 banane', '100 g de skyr', '1 c. à soupe de beurre de cacahuète', '1 c. à café de cacao (option)'],
        etapes: ['Mets tout dans le blender.', 'Mixe 30 secondes.', 'Parfait après la séance.'],
      },
    ],
  },
}

// Profil proposé par défaut selon le planning actif.
export const profilPourPlanning = (planningId) => (planningId === 'morgane' ? 'morgane' : 'kader')
