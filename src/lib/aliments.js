// Catalogue des aliments : apports et prix indicatifs.
// - u = unité de base : 'g', 'ml' ou 'pc' (pièce, boîte, pot…).
// - kcal et prot : pour 100 g / 100 ml, ou pour 1 pièce quand u = 'pc'.
// - prix : € le kilo, € le litre, ou € la pièce (marque distributeur, fin 2026, à titre de repère).
// - portion : une portion courante, dans l'unité de base.
// - cs : grammes dans une cuillère à soupe (pour les recettes en cuillères).
// - placard : produit qu'on a souvent déjà (huile, épices…), pas ajouté aux courses avec une recette.
// Viandes et poissons : poids crus.

import { RAYONS } from './rayons'
import { microsDe } from './micros'

export { RAYONS }

export const CATEGORIES = [
  { id: 'viandes', nom: 'Viandes, poissons, œufs' },
  { id: 'laitiers', nom: 'Produits laitiers' },
  { id: 'vegetal', nom: 'Protéines végétales' },
  { id: 'feculents', nom: 'Féculents' },
  { id: 'fruits', nom: 'Fruits' },
  { id: 'legumes', nom: 'Légumes' },
  { id: 'gras', nom: 'Bons gras' },
  { id: 'extras', nom: 'Petits plus' },
]

const a = (id, nom, cat, rayon, u, kcal, prot, portion, prix, atout, extra = {}) =>
  ({ id, nom, cat, rayon, u, kcal, prot, portion, prix, atout, ...extra })

export const ALIMENTS = [
  // --- Viandes, poissons, œufs ---
  a('poulet', 'Blanc de poulet', 'viandes', 'boucherie', 'g', 115, 24, 150, 12, 'Le plus de protéines pour le prix', { mots: ['poulet', 'filet de poulet', 'escalope de poulet'], portionTxt: '150 g (cru)' }),
  a('dinde', 'Escalope de dinde', 'viandes', 'boucherie', 'g', 110, 24, 150, 12, 'Très maigre, très protéinée', { mots: ['dinde'], portionTxt: '150 g (cru)' }),
  a('cuisse-poulet', 'Hauts de cuisse de poulet', 'viandes', 'boucherie', 'g', 125, 20, 150, 8, 'Moins cher que le blanc, plus moelleux', { mots: ['cuisse de poulet'], portionTxt: '150 g (cru, sans peau)' }),
  a('steak-5', 'Steak haché 5 %', 'viandes', 'boucherie', 'g', 125, 21, 100, 11, 'Fer et protéines, cuit en 4 min', { mots: ['steak hache', 'viande hachee', 'steak'], portionTxt: '1 steak (100 g)' }),
  a('steak-15', 'Steak haché 15 %', 'viandes', 'boucherie', 'g', 210, 18, 100, 9, 'Plus de calories pour la prise de masse', { portionTxt: '1 steak (100 g)' }),
  a('boeuf', 'Bœuf à griller (rumsteck)', 'viandes', 'boucherie', 'g', 125, 22, 150, 22, 'Riche en fer et en zinc', { mots: ['boeuf', 'rumsteck'], portionTxt: '150 g (cru)' }),
  // porc : jamais utilisé dans les recettes ni les menus (Kader ne mange pas de porc).
  a('porc', 'Filet mignon de porc', 'viandes', 'boucherie', 'g', 120, 21, 150, 14, 'Maigre, souvent en promo', { mots: ['porc'], portionTxt: '150 g (cru)', porc: true }),
  a('jambon', 'Jambon blanc dégraissé (porc)', 'viandes', 'boucherie', 'g', 110, 21, 80, 14, 'Des protéines sans cuisson', { mots: ['jambon'], portionTxt: '2 tranches (80 g)', porc: true }),
  a('blanc-dinde', 'Blanc de dinde en tranches', 'viandes', 'boucherie', 'g', 105, 22, 80, 14, 'Comme le jambon, sans porc', { mots: ['blanc de dinde', 'blanc de poulet', 'jambon de dinde', 'jambon de poulet'], portionTxt: '2 tranches (80 g)' }),
  a('foie-volaille', 'Foies de volaille', 'viandes', 'boucherie', 'g', 120, 18, 100, 7, 'Champion du fer et de la B12 (une fois par semaine suffit)', { mots: ['foie', 'foies de volaille', 'foie de poulet'], portionTxt: '100 g (cru)' }),
  a('saumon', 'Pavé de saumon', 'viandes', 'boucherie', 'g', 200, 20, 120, 24, 'Oméga-3 pour la peau et le cœur', { mots: ['saumon'], portionTxt: '1 pavé (120 g)' }),
  a('saumon-fume', 'Saumon fumé', 'viandes', 'frais', 'g', 180, 22, 50, 35, 'Oméga-3, prêt à manger', { portionTxt: '2 tranches (50 g)' }),
  a('thon', 'Thon au naturel', 'viandes', 'epicerie', 'pc', 120, 27, 1, 1.8, 'Pas cher, se garde des mois', { mots: ['thon'], pc: ['boîte', 'boîtes'], portionTxt: '1 boîte (≈ 105 g égouttés)' }),
  a('sardines', 'Sardines à l’huile', 'viandes', 'epicerie', 'pc', 190, 22, 1, 1.5, 'Oméga-3 et calcium (les arêtes)', { mots: ['sardine'], pc: ['boîte', 'boîtes'], portionTxt: '1 boîte (≈ 90 g égouttés)' }),
  a('maquereau', 'Filets de maquereau', 'viandes', 'epicerie', 'pc', 190, 18, 1, 1.8, 'Oméga-3 à petit prix', { mots: ['maquereau'], pc: ['boîte', 'boîtes'], portionTxt: '1 boîte (≈ 100 g)' }),
  a('colin', 'Filets de colin surgelés', 'viandes', 'surgeles', 'g', 80, 18, 150, 10, 'Poisson maigre, facile à cuire', { mots: ['colin', 'cabillaud', 'poisson blanc'] }),
  a('crevettes', 'Crevettes cuites décortiquées', 'viandes', 'surgeles', 'g', 95, 21, 100, 22, 'Protéines, presque pas de gras', { mots: ['crevette'] }),
  a('oeufs', 'Œufs', 'viandes', 'frais', 'pc', 75, 6.5, 2, 0.32, 'Complets, pas chers, se cuisinent partout', { mots: ['oeuf'], portionTxt: '2 œufs' }),
  a('blancs-oeufs', 'Blancs d’œufs en brique', 'viandes', 'frais', 'ml', 48, 11, 150, 6, 'Des protéines presque pures', { portionTxt: '150 ml (≈ 5 blancs)' }),

  // --- Produits laitiers ---
  a('skyr', 'Skyr nature', 'laitiers', 'frais', 'g', 60, 10, 150, 4, 'Très protéiné, pas cher', { portionTxt: '1 pot (150 g)' }),
  a('fb-0', 'Fromage blanc 0 %', 'laitiers', 'frais', 'g', 46, 7.5, 200, 2.8, 'Les protéines les moins chères du frais', { mots: ['fromage blanc'] }),
  a('fb-3', 'Fromage blanc 3 %', 'laitiers', 'frais', 'g', 75, 7, 200, 3, 'Plus onctueux'),
  a('yaourt', 'Yaourts nature', 'laitiers', 'frais', 'pc', 70, 5, 1, 0.2, 'Calcium et ferments', { mots: ['yaourt', 'yogourt'], pc: ['pot', 'pots'] }),
  a('cottage', 'Cottage cheese', 'laitiers', 'frais', 'g', 98, 11, 100, 8, 'Protéines, salé ou sucré'),
  a('emmental', 'Emmental râpé', 'laitiers', 'frais', 'g', 380, 28, 30, 10, 'Calcium et goût', { mots: ['emmental', 'gruyere', 'fromage rape'], cs: 7 }),
  a('mozzarella', 'Mozzarella', 'laitiers', 'frais', 'g', 250, 18, 60, 9, 'Calcium et protéines', { portionTxt: '½ boule (60 g)' }),
  a('feta', 'Feta', 'laitiers', 'frais', 'g', 270, 16, 30, 12, 'Du goût dans les salades'),
  a('parmesan', 'Parmesan', 'laitiers', 'frais', 'g', 390, 35, 15, 22, 'Très riche en calcium', { cs: 5 }),
  a('creme', 'Crème fraîche légère', 'laitiers', 'frais', 'g', 160, 2.5, 30, 5, 'Pour lier les sauces', { cs: 15, portionTxt: '2 c. à soupe' }),
  a('lait-demi', 'Lait demi-écrémé', 'laitiers', 'boissons', 'ml', 46, 3.3, 250, 1.05, 'Calcium, se boit facilement', { mots: ['lait'], portionTxt: '1 grand verre (250 ml)' }),
  a('lait-entier', 'Lait entier', 'laitiers', 'boissons', 'ml', 65, 3.3, 250, 1.25, 'Plus de calories pour la prise de masse', { portionTxt: '1 grand verre (250 ml)' }),

  // --- Protéines végétales ---
  a('lentilles', 'Lentilles vertes', 'vegetal', 'epicerie', 'g', 340, 24, 70, 3.5, 'Protéines, fer et fibres pour presque rien', { mots: ['lentille'], portionTxt: '70 g secs (≈ 200 g cuits)' }),
  a('lentilles-corail', 'Lentilles corail', 'vegetal', 'epicerie', 'g', 340, 24, 60, 4, 'Cuisent en 10 min, sans trempage', { portionTxt: '60 g secs' }),
  a('pois-chiches', 'Pois chiches', 'vegetal', 'epicerie', 'pc', 345, 18.5, 0.5, 0.9, 'Fibres et protéines, prêts à l’emploi', { mots: ['pois chiche'], pc: ['boîte', 'boîtes'], portionTxt: '½ boîte (≈ 130 g égouttés)' }),
  a('haricots-rouges', 'Haricots rouges', 'vegetal', 'epicerie', 'pc', 275, 20, 0.5, 0.9, 'Parfaits dans un chili', { mots: ['haricot rouge'], pc: ['boîte', 'boîtes'], portionTxt: '½ boîte (≈ 125 g égouttés)' }),
  a('tofu', 'Tofu ferme', 'vegetal', 'frais', 'g', 125, 13, 100, 10, 'Prend le goût de la sauce'),
  a('edamame', 'Edamame surgelés', 'vegetal', 'surgeles', 'g', 120, 11, 100, 9, 'Protéines et fibres, prêts en 4 min', { mots: ['edamame'] }),
  a('houmous', 'Houmous', 'vegetal', 'frais', 'g', 300, 7, 30, 9, 'À tartiner, bons gras', { cs: 15, portionTxt: '2 c. à soupe (30 g)' }),
  a('boisson-soja', 'Boisson soja nature', 'vegetal', 'boissons', 'ml', 33, 3.3, 250, 1.8, 'Autant de protéines que le lait', { mots: ['lait de soja'], portionTxt: '1 grand verre (250 ml)' }),

  // --- Féculents ---
  a('avoine', 'Flocons d’avoine', 'feculents', 'petit-dej', 'g', 370, 13.5, 60, 2, 'Énergie durable, le moins cher', { mots: ['flocon', 'avoine'], cs: 8 }),
  a('muesli', 'Muesli sans sucres ajoutés', 'feculents', 'petit-dej', 'g', 370, 10, 50, 5, 'Petit-déj prêt en 1 min'),
  a('granola', 'Granola', 'feculents', 'petit-dej', 'g', 450, 9, 40, 6, 'Du croquant sur les yaourts'),
  a('riz', 'Riz basmati', 'feculents', 'epicerie', 'g', 350, 7.5, 80, 3.5, 'L’énergie de base', { mots: ['riz'], portionTxt: '80 g cru' }),
  a('riz-complet', 'Riz complet', 'feculents', 'epicerie', 'g', 350, 7.5, 80, 3, 'Plus de fibres', { portionTxt: '80 g cru' }),
  a('pates', 'Pâtes', 'feculents', 'epicerie', 'g', 355, 12, 100, 1.6, 'Pas chères, prêtes en 10 min', { mots: ['pate', 'spaghetti', 'penne'], portionTxt: '100 g crues' }),
  a('pates-completes', 'Pâtes complètes', 'feculents', 'epicerie', 'g', 345, 13, 100, 2.5, 'Rassasient plus longtemps', { portionTxt: '100 g crues' }),
  a('semoule', 'Semoule de couscous', 'feculents', 'epicerie', 'g', 360, 12.5, 70, 2, 'Prête en 5 min', { mots: ['semoule', 'couscous'] }),
  a('quinoa', 'Quinoa', 'feculents', 'epicerie', 'g', 370, 14, 70, 8, 'Protéines complètes'),
  a('gnocchi', 'Gnocchis', 'feculents', 'epicerie', 'g', 150, 3.5, 200, 4, 'Prêts en 3 min à la poêle', { mots: ['gnocchi'] }),
  a('pdt', 'Pommes de terre', 'feculents', 'fruits-legumes', 'g', 80, 2, 300, 1.5, 'Énergie et potassium, très pas chères', { mots: ['pomme de terre', 'patate'] }),
  a('patate-douce', 'Patates douces', 'feculents', 'fruits-legumes', 'g', 86, 1.6, 250, 3, 'Vitamine A, bonne pour la peau', { mots: ['patate douce'] }),
  a('pain-complet', 'Pain complet', 'feculents', 'boulangerie', 'g', 240, 9, 60, 4.5, 'Fibres, rassasie', { mots: ['pain'], portionTxt: '2 tranches (60 g)' }),
  a('pain-mie', 'Pain de mie complet', 'feculents', 'boulangerie', 'g', 250, 9, 50, 3.5, 'Se garde une semaine', { portionTxt: '2 tranches (50 g)' }),
  a('tortillas', 'Tortillas (wraps)', 'feculents', 'boulangerie', 'pc', 180, 5, 1, 0.3, 'Un repas à emporter en 5 min', { mots: ['wrap', 'tortilla'], pc: ['wrap', 'wraps'] }),
  a('galettes-riz', 'Galettes de riz', 'feculents', 'petit-dej', 'pc', 30, 0.7, 3, 0.08, 'Collation croustillante', { mots: ['galette de riz'], pc: ['galette', 'galettes'] }),

  // --- Fruits ---
  a('banane', 'Bananes', 'fruits', 'fruits-legumes', 'pc', 105, 1.3, 1, 0.25, 'Énergie rapide avant la séance'),
  a('pomme', 'Pommes', 'fruits', 'fruits-legumes', 'pc', 80, 0.4, 1, 0.4, 'Se transporte partout'),
  a('orange', 'Oranges', 'fruits', 'fruits-legumes', 'pc', 70, 1.4, 1, 0.4, 'Vitamine C : aide à absorber le fer'),
  a('kiwi', 'Kiwis', 'fruits', 'fruits-legumes', 'pc', 45, 0.8, 2, 0.35, 'Champion de la vitamine C'),
  a('clementine', 'Clémentines', 'fruits', 'fruits-legumes', 'pc', 35, 0.6, 2, 0.2, 'Pratiques en hiver'),
  a('poire', 'Poires', 'fruits', 'fruits-legumes', 'pc', 95, 0.6, 1, 0.5, 'Fibres et douceur'),
  a('fruits-rouges', 'Fruits rouges surgelés', 'fruits', 'surgeles', 'g', 45, 1, 100, 7, 'Antioxydants pour la peau', { mots: ['fruits rouges', 'myrtille', 'framboise'] }),
  a('fraises', 'Fraises', 'fruits', 'fruits-legumes', 'g', 33, 0.7, 150, 7, 'Vitamine C (au printemps)'),
  a('raisin', 'Raisin', 'fruits', 'fruits-legumes', 'g', 70, 0.7, 100, 4, 'Énergie'),
  a('mangue', 'Mangue', 'fruits', 'fruits-legumes', 'g', 60, 0.8, 150, 5, 'Vitamines A et C'),
  a('ananas', 'Ananas', 'fruits', 'fruits-legumes', 'g', 50, 0.5, 150, 3, 'Frais et léger'),
  a('citron', 'Citrons', 'fruits', 'fruits-legumes', 'pc', 20, 0.5, 1, 0.4, 'Assaisonne sans calories'),
  a('dattes', 'Dattes', 'fruits', 'petit-dej', 'g', 280, 2.5, 25, 8, 'Sucre naturel avant la séance', { portionTxt: '3 dattes (25 g)' }),
  a('raisins-secs', 'Raisins secs', 'fruits', 'petit-dej', 'g', 300, 2.5, 30, 7, 'Énergie concentrée'),
  a('compote', 'Compotes sans sucres ajoutés', 'fruits', 'petit-dej', 'pc', 60, 0.3, 1, 0.3, 'Collation facile', { mots: ['compote'], pc: ['gourde', 'gourdes'] }),

  // --- Légumes ---
  a('brocoli', 'Brocoli', 'legumes', 'fruits-legumes', 'g', 34, 2.8, 200, 3.5, 'Vitamine C et fibres'),
  a('epinards', 'Épinards surgelés', 'legumes', 'surgeles', 'g', 25, 3, 200, 2.5, 'Fer et magnésium', { mots: ['epinard'] }),
  a('haricots-verts', 'Haricots verts surgelés', 'legumes', 'surgeles', 'g', 30, 1.8, 200, 2.5, 'Légers, prêts en 8 min', { mots: ['haricot vert'] }),
  a('poelee', 'Poêlée de légumes surgelée', 'legumes', 'surgeles', 'g', 45, 1.5, 200, 3, 'Des légumes prêts en 8 min', { mots: ['legumes surgeles', 'poelee'] }),
  a('petits-pois', 'Petits pois surgelés', 'legumes', 'surgeles', 'g', 80, 5.4, 150, 3, 'Le légume le plus protéiné', { mots: ['petit pois'] }),
  a('courgette', 'Courgettes', 'legumes', 'fruits-legumes', 'g', 16, 1.2, 250, 2.5, 'Se cuisinent en 5 min', { portionTxt: '1 courgette (250 g)' }),
  a('carotte', 'Carottes', 'legumes', 'fruits-legumes', 'g', 40, 0.9, 150, 1.3, 'Bonnes pour la peau'),
  a('tomate', 'Tomates', 'legumes', 'fruits-legumes', 'g', 18, 0.9, 150, 3, 'Fraîcheur et vitamines', { portionTxt: '1 grosse tomate (150 g)' }),
  a('concombre', 'Concombre', 'legumes', 'fruits-legumes', 'g', 15, 0.7, 150, 2.5, 'Très hydratant'),
  a('poivron', 'Poivrons', 'legumes', 'fruits-legumes', 'g', 30, 1, 150, 4, 'Vitamine C', { portionTxt: '1 poivron (150 g)' }),
  a('salade', 'Salade verte', 'legumes', 'fruits-legumes', 'g', 15, 1.3, 50, 8, 'Du volume sans calories', { mots: ['salade', 'mache', 'roquette'], portionTxt: '1 assiette (50 g)' }),
  a('champignons', 'Champignons de Paris', 'legumes', 'fruits-legumes', 'g', 22, 3, 150, 5, 'Parfaits dans les omelettes', { mots: ['champignon'] }),
  a('oignon', 'Oignons', 'legumes', 'fruits-legumes', 'pc', 40, 1, 1, 0.2, 'La base du goût'),
  a('ail', 'Ail', 'legumes', 'fruits-legumes', 'pc', 4, 0.2, 1, 0.1, 'Du goût sans calories', { pc: ['gousse', 'gousses'], placard: true }),
  a('chou-fleur', 'Chou-fleur', 'legumes', 'fruits-legumes', 'g', 25, 1.9, 200, 3, 'Léger, délicieux rôti'),
  a('betterave', 'Betteraves cuites', 'legumes', 'frais', 'g', 44, 1.7, 150, 3, 'Fer et énergie', { mots: ['betterave'] }),
  a('mais', 'Maïs', 'legumes', 'epicerie', 'pc', 120, 3.8, 0.5, 0.8, 'Doux et croquant', { pc: ['petite boîte', 'petites boîtes'], portionTxt: '½ petite boîte (70 g)' }),
  a('tomates-concassees', 'Tomates concassées', 'legumes', 'epicerie', 'pc', 120, 5, 0.5, 0.9, 'La base des sauces', { mots: ['sauce tomate', 'coulis', 'tomates pelees'], pc: ['boîte', 'boîtes'], portionTxt: '½ boîte (200 g)' }),

  // --- Bons gras ---
  a('avocat', 'Avocats', 'gras', 'fruits-legumes', 'pc', 240, 3, 0.5, 1.1, 'Bons gras pour la peau et les cheveux', { portionTxt: '½ avocat' }),
  a('huile-olive', 'Huile d’olive', 'gras', 'epicerie', 'g', 900, 0, 10, 9, 'Bons gras pour le cœur', { cs: 10, placard: true, mots: ['huile'], portionTxt: '1 c. à soupe' }),
  a('huile-colza', 'Huile de colza', 'gras', 'epicerie', 'g', 900, 0, 10, 3, 'Oméga-3 à petit prix', { cs: 10, placard: true, portionTxt: '1 c. à soupe' }),
  a('amandes', 'Amandes', 'gras', 'petit-dej', 'g', 600, 21, 30, 15, 'Magnésium et vitamine E', { portionTxt: '1 poignée (30 g)' }),
  a('noix', 'Cerneaux de noix', 'gras', 'petit-dej', 'g', 690, 15, 30, 18, 'Oméga-3 végétaux', { portionTxt: '1 poignée (30 g)' }),
  a('cajou', 'Noix de cajou', 'gras', 'petit-dej', 'g', 590, 18, 30, 16, 'Magnésium, se grignote', { portionTxt: '1 poignée (30 g)' }),
  a('cacahuetes', 'Cacahuètes nature', 'gras', 'petit-dej', 'g', 590, 25, 30, 6, 'Le plus de protéines des oléagineux', { portionTxt: '1 poignée (30 g)' }),
  a('beurre-cacahuete', 'Beurre de cacahuète', 'gras', 'petit-dej', 'g', 600, 25, 15, 9, 'Des calories faciles et de bons gras', { cs: 15, portionTxt: '1 c. à soupe' }),
  a('chia', 'Graines de chia', 'gras', 'petit-dej', 'g', 490, 17, 12, 12, 'Oméga-3 et fibres', { cs: 12, portionTxt: '1 c. à soupe' }),
  a('graines-courge', 'Graines de courge', 'gras', 'petit-dej', 'g', 560, 30, 15, 16, 'Magnésium, zinc et fer en une poignée', { mots: ['graines de courge', 'pepins de courge'], portionTxt: '1 c. à soupe (15 g)', cs: 10 }),
  a('sesame', 'Graines de sésame', 'gras', 'epicerie', 'g', 600, 18, 8, 10, 'Calcium et croquant', { cs: 8, portionTxt: '1 c. à soupe' }),

  // --- Petits plus ---
  a('chocolat-noir', 'Chocolat noir 70 %', 'extras', 'petit-dej', 'g', 580, 8, 20, 12, 'Magnésium et plaisir', { mots: ['chocolat'], portionTxt: '2 carrés (20 g)' }),
  a('miel', 'Miel', 'extras', 'petit-dej', 'g', 320, 0.4, 7, 12, 'Sucre naturel', { cs: 20, placard: true, portionTxt: '1 c. à café' }),
  a('cacao', 'Cacao en poudre non sucré', 'extras', 'petit-dej', 'g', 380, 20, 6, 15, 'Goût chocolat sans sucre', { cs: 6, placard: true, portionTxt: '1 c. à soupe' }),
  a('whey', 'Protéine en poudre (whey)', 'extras', 'autre', 'g', 390, 78, 30, 28, 'Optionnelle : seulement pour compléter', { mots: ['whey', 'proteine'], portionTxt: '1 dose (30 g)' }),
  a('sauce-soja', 'Sauce soja', 'extras', 'epicerie', 'g', 60, 8, 15, 8, 'Du goût salé sans gras', { cs: 15, placard: true, portionTxt: '1 c. à soupe' }),
  a('epices', 'Épices et herbes', 'extras', 'epicerie', 'g', 300, 12, 2, 30, 'Du goût sans calories', { cs: 6, placard: true, mots: ['epice', 'curry', 'paprika', 'cumin', 'herbes'], portionTxt: '1 c. à café' }),
  a('pesto', 'Pesto', 'extras', 'epicerie', 'g', 450, 5, 15, 15, 'Une sauce express', { cs: 15, portionTxt: '1 c. à soupe' }),
  a('lait-coco', 'Lait de coco léger', 'extras', 'epicerie', 'ml', 75, 0.7, 100, 5, 'Des sauces curry onctueuses'),
  a('jus-orange', 'Jus d’orange 100 % pur jus', 'extras', 'boissons', 'ml', 45, 0.7, 200, 2.2, 'Vitamine C (1 verre par jour suffit)', { mots: ['jus'], portionTxt: '1 verre (200 ml)' }),
]

const PAR_ID = new Map(ALIMENTS.map((x) => [x.id, x]))
export const alimentParId = (id) => PAR_ID.get(id) ?? null

// Quantité dans l'unité de base de l'aliment (g, ml ou pièces), ou null si impossible.
export function enUniteDeBase(al, q, u = al.u) {
  if (u === al.u) return q
  if (u === 'cs' && al.cs) return q * al.cs
  if (u === 'cc' && al.cs) return (q * al.cs) / 3
  return null
}

export function apports(al, qBase) {
  const f = al.u === 'pc' ? qBase : qBase / 100
  return { kcal: al.kcal * f, prot: al.prot * f, micros: microsDe(al, qBase) }
}

export function cout(al, qBase) {
  return al.u === 'pc' ? qBase * al.prix : (qBase / 1000) * al.prix
}

// Texte comparable : minuscules, sans accents ni ponctuation, sans « s » du pluriel.
export function normaliserTexte(s) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/œ/g, 'oe').replace(/æ/g, 'ae')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ').filter(Boolean)
    .map((m) => (m.length > 3 ? m.replace(/[sx]$/, '') : m))
    .join(' ')
}

const CLES = ALIMENTS.map((al) => ({ al, cles: [al.nom, ...(al.mots ?? [])].map(normaliserTexte) }))

// L'aliment qui porte exactement ce nom (ou un de ses autres noms).
export function trouverAliment(nom) {
  const n = normaliserTexte(nom)
  if (!n) return null
  return CLES.find(({ cles }) => cles.includes(n))?.al ?? null
}

// Aliments dont le nom contient le texte tapé (les noms qui commencent par lui d'abord).
export function chercherAliments(texte, max = 6) {
  const n = normaliserTexte(texte)
  if (n.length < 2) return []
  const score = ({ cles }) => {
    if (cles.some((c) => c.startsWith(n))) return 2
    if (cles.some((c) => c.includes(n))) return 1
    return 0
  }
  return CLES.map((c) => ({ al: c.al, s: score(c) }))
    .filter((x) => x.s > 0)
    .sort((x, y) => y.s - x.s || x.al.nom.localeCompare(y.al.nom, 'fr'))
    .slice(0, max)
    .map((x) => x.al)
}

// --- Affichage des quantités ---
const nombreFr = (n, dec = 1) => (Math.round(n * 10 ** dec) / 10 ** dec).toLocaleString('fr-FR')
const FRACTIONS = { 0.25: '¼', 0.5: '½', 0.75: '¾' }

function pieces(q) {
  const entier = Math.floor(q + 1e-9)
  const reste = Math.round((q - entier) * 100) / 100
  if (reste === 0) return String(entier)
  if (FRACTIONS[reste]) return entier ? `${entier} ${FRACTIONS[reste]}` : FRACTIONS[reste]
  return nombreFr(q, 2)
}

export function formatQte(q, u, al = null) {
  if (q == null || u == null) return ''
  switch (u) {
    case 'g': return q >= 1000 ? `${nombreFr(q / 1000, 2)} kg` : `${Math.round(q)} g`
    case 'ml': return q >= 1000 ? `${nombreFr(q / 1000, 2)} L` : `${Math.round(q)} ml`
    case 'cs': return `${pieces(q)} c. à soupe`
    case 'cc': return `${pieces(q)} c. à café`
    case 'pc': {
      const mot = al?.pc ? ` ${q > 1 ? al.pc[1] : al.pc[0]}` : ''
      return `${pieces(q)}${mot}`
    }
    default: return ''
  }
}

export const formatPrix = (p) => `${p.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`

// Portion courante : texte, apports et prix.
export function infosPortion(al) {
  const { kcal, prot } = apports(al, al.portion)
  return {
    texte: al.portionTxt ?? formatQte(al.portion, al.u, al),
    kcal: Math.round(kcal),
    prot: Math.round(prot * 10) / 10,
    prix: cout(al, al.portion),
  }
}
