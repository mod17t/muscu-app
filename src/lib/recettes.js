// Recettes simples et rapides. Chaque ingrédient renvoie au catalogue (aliments.js),
// ce qui permet de calculer calories, protéines et prix par portion, de filtrer par
// aliment et d'envoyer les ingrédients dans la liste de courses.
// pour : 'kader', 'morgane' ou 'tous'. moment : 'matin', 'repas' ou 'collation'.
// Ingrédient : [aliment, quantité, unité?] — unité par défaut = celle de l'aliment ;
// 'cs' / 'cc' = cuillère à soupe / à café.

import { alimentParId, enUniteDeBase, apports, cout } from './aliments'
import { microsVides, ajouterMicros } from './micros'

export const MOMENTS = [
  { id: 'matin', nom: 'Petit-déj' },
  { id: 'repas', nom: 'Repas' },
  { id: 'collation', nom: 'Collation' },
]

export const PRIX_PETIT_BUDGET = 2 // € par portion

const r = (id, nom, pour, moment, minutes, portions, ingredients, etapes, extra = {}) =>
  ({ id, nom, pour, moment, minutes, portions, ingredients, etapes, ...extra })

const BRUTES = [
  // ---------- Kader : prise de muscle ----------
  r('bowl-poulet-riz', 'Bowl poulet, riz, légumes', 'kader', 'repas', 15, 1,
    [['poulet', 160], ['riz', 140], ['poelee', 150], ['huile-olive', 1, 'cs'], ['sauce-soja', 1, 'cs'], ['epices', 1, 'cc']],
    ['Fais cuire le riz.', 'Coupe le poulet en morceaux et fais-le dorer 6 à 8 min dans l’huile avec les épices.', 'Ajoute les légumes 4 min, puis la sauce soja.', 'Sers sur le riz. Fais-en 3 d’un coup pour la semaine.']),
  r('overnight-oats', 'Overnight oats protéinés', 'kader', 'matin', 5, 1,
    [['avoine', 90], ['lait-entier', 250], ['skyr', 100], ['beurre-cacahuete', 1, 'cs'], ['banane', 1], ['miel', 1, 'cc']],
    ['Mélange flocons, lait et skyr dans une boîte.', 'Ajoute le beurre de cacahuète et le miel.', 'Ferme et laisse au frigo toute la nuit.', 'Le matin, ajoute la banane en rondelles.'],
    { tempsTxt: '5 min la veille' }),
  r('smoothie-masse', 'Smoothie prise de muscle', 'kader', 'collation', 3, 1,
    [['lait-entier', 400], ['banane', 1], ['avoine', 50], ['skyr', 100], ['beurre-cacahuete', 1, 'cs'], ['cacao', 1, 'cc']],
    ['Mets tout dans le blender.', 'Mixe 30 secondes.', 'Bois-le dans l’heure qui suit la séance, ou en collation.']),
  r('bolognaise', 'Pâtes bolognaise express', 'kader', 'repas', 15, 1,
    [['pates', 140], ['steak-5', 110], ['tomates-concassees', 0.5], ['oignon', 0.5], ['emmental', 30], ['huile-olive', 1, 'cs'], ['epices', 1, 'cc']],
    ['Fais cuire les pâtes.', 'Fais revenir l’oignon dans l’huile, puis la viande 5 min.', 'Ajoute les tomates et les herbes, laisse 5 min.', 'Mélange avec les pâtes et ajoute le fromage.']),
  r('wrap-thon', 'Wraps thon express', 'kader', 'repas', 5, 1,
    [['tortillas', 2], ['thon', 1], ['fb-0', 60], ['salade', 30], ['tomate', 100], ['mais', 0.5], ['citron', 0.5]],
    ['Mélange le thon, le fromage blanc, le jus de citron et du poivre.', 'Étale sur les tortillas.', 'Ajoute salade, tomate et maïs, puis roule.']),
  r('chili-con-carne', 'Chili con carne (3 portions)', 'kader', 'repas', 30, 3,
    [['steak-5', 450], ['haricots-rouges', 1], ['tomates-concassees', 2], ['oignon', 1], ['poivron', 150], ['epices', 2, 'cc'], ['riz', 360], ['huile-colza', 1, 'cs']],
    ['Fais revenir l’oignon et le poivron coupés dans l’huile.', 'Ajoute la viande et fais-la dorer 5 min.', 'Ajoute tomates, haricots égouttés et épices (cumin, paprika). Laisse mijoter 15 min.', 'Sers avec le riz. Se garde 3 jours au frigo.']),
  r('poulet-curry', 'Poulet curry coco', 'kader', 'repas', 20, 1,
    [['poulet', 170], ['lait-coco', 100], ['oignon', 0.5], ['epices', 1, 'cc'], ['riz', 110], ['petits-pois', 100], ['huile-colza', 1, 'cc']],
    ['Fais cuire le riz.', 'Fais dorer l’oignon puis le poulet en morceaux avec le curry.', 'Ajoute le lait de coco et les petits pois, laisse 8 min.', 'Sers sur le riz.']),
  r('gratin-pates-dinde', 'Gratin de pâtes au blanc de dinde', 'kader', 'repas', 25, 1,
    [['pates', 130], ['blanc-dinde', 100], ['creme', 30], ['emmental', 40], ['haricots-verts', 150]],
    ['Fais cuire les pâtes, garde-les un peu fermes.', 'Mélange pâtes, blanc de dinde en dés et crème dans un plat.', 'Couvre d’emmental, 10 min au four à 200 °C.', 'Sers avec les haricots verts.']),
  r('hachis-parmentier', 'Hachis parmentier (4 portions)', 'kader', 'repas', 45, 4,
    [['pdt', 1200], ['steak-5', 500], ['lait-demi', 200], ['emmental', 80], ['oignon', 1], ['epices', 1, 'cc']],
    ['Fais cuire les pommes de terre épluchées 20 min dans l’eau.', 'Pendant ce temps, fais revenir l’oignon et la viande avec les herbes.', 'Écrase les pommes de terre avec le lait chaud.', 'Viande dans le plat, purée dessus, emmental, 15 min au four à 200 °C.']),
  r('gnocchi-poulet-epinards', 'Gnocchis poulet épinards', 'kader', 'repas', 15, 1,
    [['gnocchi', 300], ['poulet', 150], ['epinards', 150], ['creme', 30], ['parmesan', 15], ['huile-olive', 1, 'cc']],
    ['Fais dorer les gnocchis 5 min à la poêle avec l’huile, réserve.', 'Fais cuire le poulet en morceaux.', 'Ajoute les épinards et la crème, laisse 3 min.', 'Remets les gnocchis, parsème de parmesan.']),
  r('pates-pesto-poulet', 'Pâtes pesto et poulet', 'kader', 'repas', 15, 1,
    [['pates', 130], ['poulet', 150], ['pesto', 2, 'cs'], ['tomate', 150], ['parmesan', 10]],
    ['Fais cuire les pâtes.', 'Fais dorer le poulet en morceaux.', 'Mélange pâtes, poulet et pesto.', 'Ajoute les tomates coupées et le parmesan.']),
  r('couscous-poulet', 'Couscous poulet express', 'kader', 'repas', 30, 1,
    [['semoule', 110], ['cuisse-poulet', 180], ['pois-chiches', 0.5], ['carotte', 100], ['courgette', 150], ['epices', 2, 'cc'], ['huile-olive', 1, 'cs']],
    ['Fais dorer le poulet avec l’huile et les épices (ras el hanout, cumin).', 'Ajoute carotte et courgette en morceaux, 1 verre d’eau, laisse 15 min.', 'Ajoute les pois chiches 5 min.', 'Prépare la semoule avec de l’eau bouillante (5 min) et sers.']),

  // ---------- Morgane : tonique et glow up ----------
  r('bowl-skyr', 'Bowl skyr, fruits rouges, granola', 'morgane', 'matin', 3, 1,
    [['skyr', 200], ['fruits-rouges', 100], ['granola', 40], ['miel', 1, 'cc'], ['amandes', 15]],
    ['Verse le skyr dans un bol.', 'Ajoute les fruits rouges, le granola et les amandes.', 'Termine avec le miel.']),
  r('poke-saumon', 'Poke bowl saumon', 'morgane', 'repas', 15, 1,
    [['riz', 70], ['saumon', 120], ['edamame', 60], ['avocat', 0.5], ['concombre', 80], ['carotte', 60], ['sauce-soja', 1, 'cs'], ['sesame', 1, 'cc']],
    ['Fais cuire le riz et le saumon (10 min à la poêle), laisse tiédir.', 'Coupe les légumes et l’avocat.', 'Dispose tout sur le riz.', 'Ajoute la sauce soja et le sésame.']),
  r('wrap-poulet-houmous', 'Wrap poulet, crudités, houmous', 'morgane', 'repas', 10, 1,
    [['tortillas', 1], ['poulet', 120], ['houmous', 2, 'cs'], ['salade', 30], ['tomate', 80], ['carotte', 50], ['huile-olive', 1, 'cc']],
    ['Fais cuire le poulet en lamelles avec l’huile.', 'Étale le houmous sur la tortilla.', 'Ajoute le poulet et les crudités.', 'Roule bien serré et coupe en deux.']),
  r('smoothie-banane-cacahuete', 'Smoothie banane et beurre de cacahuète', 'morgane', 'collation', 3, 1,
    [['lait-demi', 250], ['banane', 1], ['skyr', 100], ['beurre-cacahuete', 1, 'cs'], ['cacao', 1, 'cc']],
    ['Mets tout dans le blender.', 'Mixe 30 secondes.', 'Parfait après la séance.']),
  r('salade-lentilles-feta', 'Salade lentilles, œufs, feta', 'morgane', 'repas', 20, 1,
    [['lentilles', 60], ['oeufs', 2], ['feta', 30], ['tomate', 150], ['concombre', 100], ['huile-olive', 1, 'cs']],
    ['Fais cuire les lentilles 20 min, rince-les à l’eau froide.', 'Fais cuire les œufs durs (9 min).', 'Coupe tomate, concombre et feta.', 'Mélange avec l’huile, du sel et du poivre.']),
  r('buddha-bowl', 'Buddha bowl pois chiches rôtis', 'morgane', 'repas', 25, 1,
    [['quinoa', 60], ['pois-chiches', 0.5], ['carotte', 100], ['avocat', 0.5], ['salade', 40], ['houmous', 1, 'cs'], ['epices', 1, 'cc'], ['huile-olive', 1, 'cc']],
    ['Fais cuire le quinoa 12 min.', 'Fais rôtir les pois chiches égouttés à la poêle avec l’huile et le paprika.', 'Râpe la carotte, coupe l’avocat.', 'Dispose tout dans un bol avec le houmous.']),
  r('overnight-chia', 'Overnight oats chia et fruits rouges', 'morgane', 'matin', 5, 1,
    [['avoine', 50], ['lait-demi', 200], ['skyr', 100], ['chia', 1, 'cs'], ['fruits-rouges', 100], ['miel', 1, 'cc']],
    ['Mélange flocons, chia, lait et skyr dans un pot.', 'Ajoute les fruits rouges (surgelés, ils décongèlent la nuit).', 'Laisse au frigo toute la nuit.', 'Le matin, ajoute le miel.'],
    { tempsTxt: '5 min la veille' }),
  r('tofu-saute', 'Tofu sauté, légumes et riz', 'morgane', 'repas', 15, 1,
    [['tofu', 150], ['poelee', 200], ['riz', 70], ['sauce-soja', 1, 'cs'], ['sesame', 1, 'cc'], ['huile-colza', 1, 'cc']],
    ['Fais cuire le riz.', 'Coupe le tofu en cubes et fais-le dorer 5 min dans l’huile.', 'Ajoute les légumes 6 min, puis la sauce soja.', 'Sers sur le riz avec le sésame.']),
  r('smoothie-fruits-rouges', 'Smoothie fruits rouges et skyr', 'morgane', 'collation', 3, 1,
    [['skyr', 150], ['fruits-rouges', 100], ['banane', 1], ['lait-demi', 150]],
    ['Mets tout dans le blender.', 'Mixe 30 secondes.', 'Ajoute un peu de lait s’il est trop épais.']),
  r('colin-riz-haricots', 'Colin, riz et haricots verts', 'morgane', 'repas', 20, 1,
    [['colin', 150], ['riz', 70], ['haricots-verts', 200], ['citron', 0.5], ['huile-olive', 1, 'cs']],
    ['Fais cuire le riz et les haricots verts.', 'Fais cuire le colin 4 min de chaque côté dans l’huile.', 'Arrose de jus de citron, sale et poivre.']),
  r('crevettes-riz-saute', 'Riz sauté aux crevettes', 'morgane', 'repas', 15, 1,
    [['crevettes', 120], ['riz', 70], ['poivron', 100], ['petits-pois', 80], ['ail', 1], ['sauce-soja', 1, 'cs'], ['huile-colza', 1, 'cc']],
    ['Fais cuire le riz (la veille, c’est encore mieux).', 'Fais revenir l’ail et le poivron 3 min dans l’huile.', 'Ajoute petits pois, crevettes et riz, 4 min à feu vif.', 'Termine avec la sauce soja.']),

  // ---------- Pour tous ----------
  r('omelette-complete', 'Omelette complète', 'tous', 'repas', 10, 1,
    [['oeufs', 3], ['champignons', 100], ['emmental', 20], ['pain-complet', 60], ['avocat', 0.5], ['huile-olive', 1, 'cc']],
    ['Bats les œufs avec du sel et du poivre.', 'Fais revenir les champignons 2 min dans l’huile, verse les œufs.', 'Ajoute le fromage, plie l’omelette.', 'Sers avec le pain et l’avocat.']),
  r('toasts-avocat-oeuf', 'Toasts avocat et œufs', 'tous', 'matin', 10, 1,
    [['pain-complet', 60], ['avocat', 0.5], ['oeufs', 2], ['citron', 0.25]],
    ['Fais griller le pain.', 'Écrase l’avocat avec un peu de citron et de sel.', 'Fais cuire les œufs au plat ou mollets (6 min).', 'Pose les œufs sur les toasts.']),
  r('pates-lentilles-corail', 'Pâtes aux lentilles corail', 'tous', 'repas', 20, 1,
    [['pates', 80], ['lentilles-corail', 50], ['tomates-concassees', 0.5], ['oignon', 0.5], ['ail', 1], ['parmesan', 15], ['epinards', 100]],
    ['Fais revenir l’oignon et l’ail.', 'Ajoute lentilles, tomates et un verre d’eau, laisse 15 min.', 'Pendant ce temps, fais cuire les pâtes.', 'Mélange, ajoute les épinards et le parmesan.']),
  r('dahl-lentilles', 'Dahl de lentilles corail', 'tous', 'repas', 25, 1,
    [['lentilles-corail', 70], ['lait-coco', 80], ['tomates-concassees', 0.5], ['oignon', 0.5], ['epices', 2, 'cc'], ['riz', 70], ['huile-colza', 1, 'cc']],
    ['Fais revenir l’oignon dans l’huile avec le curry.', 'Ajoute lentilles, tomates, lait de coco et 1 verre d’eau.', 'Laisse cuire 15 min en remuant.', 'Sers avec le riz.']),
  r('chili-sin-carne', 'Chili sin carne (3 portions)', 'tous', 'repas', 30, 3,
    [['haricots-rouges', 2], ['mais', 1], ['tomates-concassees', 2], ['oignon', 1], ['poivron', 150], ['epices', 2, 'cc'], ['riz', 210], ['huile-colza', 1, 'cs']],
    ['Fais revenir oignon et poivron dans l’huile.', 'Ajoute haricots, maïs, tomates et épices.', 'Laisse mijoter 15 min.', 'Sers avec le riz. Se garde 3 jours au frigo.']),
  r('riz-cantonais', 'Riz cantonais maison', 'tous', 'repas', 15, 1,
    [['riz', 80], ['oeufs', 2], ['petits-pois', 100], ['blanc-dinde', 60], ['oignon', 0.5], ['sauce-soja', 1, 'cs'], ['huile-colza', 1, 'cs']],
    ['Fais cuire le riz (la veille, c’est encore mieux).', 'Fais une omelette fine, coupe-la en lanières.', 'Fais revenir oignon, petits pois et blanc de dinde en dés, ajoute le riz.', 'Ajoute l’omelette et la sauce soja.']),
  r('pancakes-proteines', 'Pancakes protéinés', 'tous', 'matin', 15, 1,
    [['avoine', 60], ['oeufs', 2], ['banane', 1], ['fb-0', 100], ['huile-colza', 1, 'cc'], ['miel', 1, 'cc']],
    ['Mixe flocons, œufs, banane et fromage blanc.', 'Huile légèrement une poêle chaude.', 'Verse de petites louches, 2 min de chaque côté.', 'Sers avec le miel.']),
  r('porridge-banane', 'Porridge banane et cacahuète', 'tous', 'matin', 5, 1,
    [['avoine', 70], ['lait-demi', 250], ['banane', 1], ['beurre-cacahuete', 1, 'cs']],
    ['Mets flocons et lait dans un bol.', '2 min au micro-ondes, remue, encore 1 min.', 'Ajoute la banane et le beurre de cacahuète.']),
  r('oeufs-brouilles', 'Œufs brouillés sur toasts', 'tous', 'matin', 8, 1,
    [['oeufs', 3], ['pain-complet', 60], ['emmental', 20], ['tomate', 100]],
    ['Bats les œufs avec sel et poivre.', 'Cuis-les à feu doux en remuant sans arrêt.', 'Ajoute le fromage à la fin.', 'Sers sur le pain grillé avec la tomate.']),
  r('pates-thon-tomate', 'Pâtes thon et tomate', 'tous', 'repas', 15, 1,
    [['pates', 100], ['thon', 1], ['tomates-concassees', 0.5], ['ail', 1], ['huile-olive', 1, 'cs'], ['epices', 1, 'cc']],
    ['Fais cuire les pâtes.', 'Fais revenir l’ail dans l’huile, ajoute les tomates et les herbes, 5 min.', 'Ajoute le thon émietté.', 'Mélange avec les pâtes.']),
  r('tortilla-espagnole', 'Tortilla de pommes de terre (2 portions)', 'tous', 'repas', 25, 2,
    [['pdt', 500], ['oeufs', 6], ['oignon', 1], ['huile-olive', 2, 'cs'], ['salade', 60]],
    ['Coupe les pommes de terre en fines rondelles, fais-les cuire 12 min à la poêle avec l’oignon et l’huile.', 'Bats les œufs, ajoute les pommes de terre.', 'Remets dans la poêle, 5 min à feu doux, retourne avec une assiette, 3 min.', 'Sers avec la salade.']),
  r('saumon-patate-douce', 'Saumon, patate douce, brocoli', 'tous', 'repas', 30, 1,
    [['saumon', 120], ['patate-douce', 250], ['brocoli', 150], ['huile-olive', 1, 'cs'], ['citron', 0.5]],
    ['Coupe la patate douce en cubes, 25 min au four à 200 °C avec la moitié de l’huile.', 'Fais cuire le brocoli 6 min à la vapeur ou à l’eau.', 'Fais cuire le saumon 4 min de chaque côté.', 'Arrose de citron et du reste d’huile.']),
  r('tartines-sardines', 'Tartines sardines et tomate', 'tous', 'repas', 5, 1,
    [['sardines', 1], ['pain-complet', 80], ['tomate', 150], ['citron', 0.5], ['salade', 30]],
    ['Fais griller le pain.', 'Écrase les sardines avec le jus de citron et du poivre.', 'Tartine, ajoute la tomate en rondelles.', 'Sers avec la salade.']),
  r('shakshuka', 'Shakshuka (œufs à la tomate)', 'tous', 'repas', 20, 1,
    [['oeufs', 3], ['tomates-concassees', 0.5], ['poivron', 150], ['oignon', 0.5], ['epices', 1, 'cc'], ['pain-complet', 60], ['huile-olive', 1, 'cc']],
    ['Fais revenir oignon et poivron 5 min dans l’huile.', 'Ajoute tomates et épices (cumin, paprika), 5 min.', 'Creuse 3 trous, casse les œufs dedans, couvre 6 min.', 'Sers avec le pain.']),
  r('bol-fromage-blanc', 'Bol fromage blanc, avoine, banane', 'tous', 'collation', 3, 1,
    [['fb-0', 250], ['avoine', 40], ['banane', 1], ['miel', 1, 'cc']],
    ['Verse le fromage blanc dans un bol.', 'Ajoute les flocons et la banane en rondelles.', 'Termine avec le miel.']),
  r('wrap-oeufs-epinards', 'Wrap œufs et épinards', 'tous', 'repas', 10, 1,
    [['tortillas', 1], ['oeufs', 2], ['epinards', 100], ['emmental', 20], ['tomate', 80]],
    ['Fais revenir les épinards 3 min.', 'Ajoute les œufs battus, remue comme des œufs brouillés.', 'Mets le tout dans la tortilla avec le fromage et la tomate.', 'Roule et coupe en deux.']),
  r('soupe-lentilles', 'Soupe lentilles et légumes (4 portions)', 'tous', 'repas', 35, 4,
    [['lentilles-corail', 200], ['carotte', 400], ['pdt', 400], ['oignon', 1], ['tomates-concassees', 1], ['epices', 2, 'cc'], ['huile-olive', 1, 'cs'], ['pain-complet', 240]],
    ['Fais revenir l’oignon dans l’huile.', 'Ajoute carottes et pommes de terre en dés, lentilles, tomates, épices et 1,2 L d’eau.', 'Laisse cuire 25 min puis mixe.', 'Sers avec le pain. Se congèle très bien.']),
  r('galettes-cacahuete', 'Galettes de riz, cacahuète, banane', 'tous', 'collation', 2, 1,
    [['galettes-riz', 3], ['beurre-cacahuete', 1, 'cs'], ['banane', 1]],
    ['Tartine les galettes de beurre de cacahuète.', 'Ajoute la banane en rondelles.']),
  r('salade-pates-mozza', 'Salade de pâtes, poulet, mozzarella', 'tous', 'repas', 15, 1,
    [['pates-completes', 80], ['poulet', 100], ['tomate', 150], ['mozzarella', 60], ['salade', 30], ['huile-olive', 1, 'cs']],
    ['Fais cuire les pâtes et le poulet, laisse refroidir.', 'Coupe tomates et mozzarella.', 'Mélange tout avec l’huile, sel et poivre.', 'Parfait en boîte pour le lendemain.']),

  // ---------- Petits prix, gros apports (menus à 50 € la semaine) ----------
  r('cuisses-poulet-riz', 'Hauts de cuisse rôtis, riz et haricots verts', 'tous', 'repas', 35, 1,
    [['cuisse-poulet', 200], ['riz', 110], ['haricots-verts', 150], ['huile-olive', 1, 'cc'], ['epices', 1, 'cc']],
    ['Assaisonne les hauts de cuisse (épices, un filet d’huile).', 'Au four 30 min à 200 °C.', 'Pendant ce temps, fais cuire le riz et les haricots verts.', 'Sers ensemble. Moins cher que le blanc, plus moelleux.']),
  r('pates-oeufs-epinards', 'Pâtes aux œufs, épinards et emmental', 'tous', 'repas', 15, 1,
    [['pates', 140], ['oeufs', 3], ['epinards', 150], ['emmental', 25], ['epices', 1, 'cc']],
    ['Fais cuire les pâtes.', 'Bats les œufs avec l’emmental et du poivre.', 'Égoutte les pâtes, remets-les dans la casserole hors du feu avec les épinards.', 'Verse les œufs et mélange vite : ils cuisent avec la chaleur des pâtes.']),
  r('riz-lentilles-oeuf', 'Riz, lentilles et œufs au plat', 'tous', 'repas', 25, 1,
    [['riz', 90], ['lentilles', 70], ['oeufs', 2], ['oignon', 0.5], ['carotte', 100], ['huile-colza', 1, 'cs'], ['epices', 1, 'cc']],
    ['Fais cuire lentilles et riz ensemble 20 min dans l’eau salée (ou séparément).', 'Fais revenir l’oignon et la carotte en dés dans l’huile avec les épices.', 'Mélange avec le riz et les lentilles.', 'Ajoute deux œufs au plat sur le dessus.']),
  r('porridge-proteine', 'Porridge protéiné au fromage blanc', 'kader', 'matin', 7, 1,
    [['avoine', 100], ['lait-entier', 300], ['fb-0', 150], ['banane', 1]],
    ['Fais chauffer les flocons dans le lait 4 à 5 min en remuant.', 'Hors du feu, ajoute le fromage blanc.', 'Coupe la banane par-dessus.']),
  r('tartines-cacahuete-lait', 'Tartines beurre de cacahuète et verre de lait', 'kader', 'collation', 3, 1,
    [['pain-complet', 80], ['beurre-cacahuete', 30], ['lait-entier', 300]],
    ['Tartine le pain de beurre de cacahuète.', 'Avec un grand verre de lait : simple, pas cher, efficace.']),

  // ---------- Kader : riches en fer, magnésium, B9, B12, zinc, oméga-3, vitamines A, C, E ----------
  r('pates-sardines-epinards', 'Pâtes complètes, sardines et épinards', 'kader', 'repas', 15, 1,
    [['pates-completes', 130], ['sardines', 1], ['epinards', 150], ['tomates-concassees', 0.5], ['ail', 1], ['huile-colza', 1, 'cs'], ['citron', 0.5]],
    ['Fais cuire les pâtes.', 'Dans une poêle, fais revenir l’ail dans l’huile, ajoute les tomates et les épinards 5 min.', 'Ajoute les sardines égouttées en morceaux, juste pour les chauffer.', 'Mélange avec les pâtes et un filet de citron (le citron aide à absorber le fer).']),
  r('boeuf-patate-douce-brocoli', 'Bœuf haché, patate douce et brocoli', 'kader', 'repas', 30, 1,
    [['steak-5', 150], ['patate-douce', 300], ['brocoli', 200], ['huile-colza', 1, 'cs'], ['epices', 1, 'cc']],
    ['Coupe la patate douce en cubes et fais-la rôtir 25 min à 200 °C avec la moitié de l’huile et les épices.', 'Fais cuire le brocoli 8 min à la vapeur ou à l’eau.', 'Fais cuire la viande hachée à la poêle.', 'Sers le tout avec le reste de l’huile sur le brocoli.']),
  r('foies-volaille-lentilles', 'Foies de volaille, lentilles et carottes', 'kader', 'repas', 25, 1,
    [['foie-volaille', 100], ['lentilles', 80], ['carotte', 150], ['oignon', 0.5], ['huile-colza', 1, 'cs'], ['epices', 1, 'cc']],
    ['Fais cuire les lentilles 20 min avec les carottes en rondelles.', 'Fais revenir l’oignon dans l’huile, puis les foies 3 min de chaque côté (rosés au centre).', 'Sers les foies sur les lentilles et les carottes, avec les épices.', 'Une fois par semaine suffit : les foies sont très riches en vitamine A.'],
    { unParSemaine: true }),
  r('maquereau-riz-carottes', 'Maquereau, riz complet et carottes râpées', 'kader', 'repas', 25, 1,
    [['maquereau', 1], ['riz-complet', 120], ['carotte', 150], ['citron', 0.5], ['huile-colza', 1, 'cs']],
    ['Fais cuire le riz complet (environ 20 min).', 'Râpe les carottes et assaisonne-les avec l’huile et le citron.', 'Sers avec les filets de maquereau émiettés sur le riz.']),
  r('salade-pois-chiches-thon', 'Salade pois chiches, thon, poivron et carotte', 'kader', 'repas', 10, 1,
    [['pois-chiches', 0.5], ['thon', 1], ['poivron', 150], ['carotte', 100], ['huile-colza', 1, 'cs'], ['citron', 0.5], ['pain-complet', 100]],
    ['Rince les pois chiches.', 'Coupe le poivron en dés et râpe la carotte.', 'Mélange avec le thon, l’huile et le citron.', 'Avec le pain complet à côté.']),
  r('porridge-noix-kiwi', 'Porridge noix, graines de courge et kiwi', 'kader', 'matin', 7, 1,
    [['avoine', 100], ['lait-entier', 300], ['noix', 20], ['graines-courge', 15], ['kiwi', 2]],
    ['Fais chauffer les flocons dans le lait 4 à 5 min en remuant.', 'Ajoute les noix et les graines de courge.', 'Coupe les kiwis par-dessus.']),
  r('omelette-epinards-champignons', 'Omelette épinards, champignons et pain complet', 'kader', 'matin', 12, 1,
    [['oeufs', 4], ['epinards', 100], ['champignons', 100], ['emmental', 20], ['pain-complet', 100], ['orange', 1]],
    ['Fais revenir les champignons émincés, puis les épinards 3 min.', 'Verse les œufs battus et l’emmental, laisse cuire à feu doux.', 'Avec le pain complet et une orange (sa vitamine C aide à absorber le fer).']),
  r('skyr-noix-kiwi-chocolat', 'Skyr, kiwi, noix, graines de courge et chocolat noir', 'kader', 'collation', 3, 1,
    [['skyr', 200], ['noix', 20], ['kiwi', 2], ['graines-courge', 10], ['chocolat-noir', 15]],
    ['Verse le skyr dans un bol.', 'Ajoute les kiwis en morceaux, les noix, les graines de courge et le chocolat en copeaux.']),
  r('smoothie-fruits-rouges-avoine', 'Smoothie fruits rouges, banane, avoine et chia', 'kader', 'collation', 3, 1,
    [['lait-entier', 300], ['banane', 1], ['fruits-rouges', 100], ['avoine', 40], ['chia', 10]],
    ['Mets tout dans le blender.', 'Mixe 1 minute et bois tout de suite.']),
]

// Calcul des apports et du prix d'une recette, par portion.
function enrichir(rec) {
  let kcal = 0, prot = 0, prix = 0
  const micros = microsVides()
  // Aliment inconnu (recette créée avec une ancienne version du catalogue) : ignoré.
  const ingredients = rec.ingredients.filter(([id]) => alimentParId(id)).map(([id, q, unite]) => {
    const al = alimentParId(id)
    const u = unite ?? al.u
    const qBase = enUniteDeBase(al, q, u)
    const ap = apports(al, qBase)
    kcal += ap.kcal; prot += ap.prot; prix += cout(al, qBase)
    ajouterMicros(micros, ap.micros)
    return { al, q, u, qBase }
  })
  const n = rec.portions
  return {
    ...rec,
    ingredients,
    alimentIds: [...new Set(ingredients.map((i) => i.al.id))],
    kcal: Math.round(kcal / n / 10) * 10,
    prot: Math.round(prot / n),
    prix: Math.round((prix / n) * 100) / 100,
    micros: micros.map((x) => x / n),
  }
}

// Aucune recette avec du porc (Kader n'en mange pas) : vérifié par les tests.
export const RECETTES = BRUTES.map(enrichir)
const PAR_ID = new Map(RECETTES.map((x) => [x.id, x]))
// Recettes renommées : les menus et favoris déjà enregistrés les retrouvent.
const ANCIENS_IDS = { 'gratin-pates-jambon': 'gratin-pates-dinde' }
export const idRecetteActuel = (id) => ANCIENS_IDS[id] ?? id

// Recettes créées dans l'appli (par Kader ou Morgane), partagées entre les comptes.
// Elles passent par le même calcul que les recettes fournies.
let PERSO = []
let PERSO_PAR_ID = new Map()
export function definirRecettesPerso(lignes = []) {
  PERSO = lignes
    .filter((l) => !l.deleted && Array.isArray(l.ingredients))
    .map((l) => enrichir(r(l.id, l.nom, l.pour, l.moment, l.minutes, l.portions, l.ingredients, l.etapes ?? [],
      { perso: true, auteur: l.auteur ?? null, auteurId: l.auteurId ?? null, brute: l })))
    .filter((x) => x.ingredients.length > 0)
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
  PERSO_PAR_ID = new Map(PERSO.map((x) => [x.id, x]))
  return PERSO
}
export const recettesPerso = () => PERSO
export const toutesLesRecettes = () => [...RECETTES, ...PERSO]
export const recetteParId = (id) => PAR_ID.get(idRecetteActuel(id)) ?? PERSO_PAR_ID.get(id) ?? null
export const recettesPour = (profilId) => toutesLesRecettes().filter((x) => x.pour === 'tous' || x.pour === profilId)
// Calcul d'une recette en cours de création (aperçu des apports et de la note).
export const apercuRecette = (b) => enrichir(r(b.id ?? 'brouillon', b.nom ?? '', b.pour ?? 'tous', b.moment ?? 'repas',
  b.minutes ?? 15, Math.max(1, b.portions ?? 1), b.ingredients ?? [], b.etapes ?? []))

export const estPetitBudget = (rec) => rec.prix <= PRIX_PETIT_BUDGET

export const TRIS = [
  { id: 'prix', nom: 'Moins cher', comparer: (x, y) => x.prix - y.prix },
  { id: 'prot', nom: 'Plus de protéines', comparer: (x, y) => y.prot - x.prot },
  { id: 'temps', nom: 'Plus rapide', comparer: (x, y) => x.minutes - y.minutes },
  { id: 'kcal', nom: 'Plus de calories', comparer: (x, y) => y.kcal - x.kcal },
]

// Filtre + tri. aliments : toutes les recettes contenant TOUS ces aliments.
export function filtrerRecettes(liste, { moment = null, aliments = [], favoris = null, petitBudget = false, texte = '', tri = null } = {}, normaliser = (s) => s) {
  const t = normaliser(texte)
  const res = liste.filter((rec) =>
    (!moment || rec.moment === moment)
    && aliments.every((id) => rec.alimentIds.includes(id))
    && (!favoris || favoris.has(rec.id))
    && (!petitBudget || estPetitBudget(rec))
    && (!t || normaliser(rec.nom).includes(t) || rec.ingredients.some((i) => normaliser(i.al.nom).includes(t))))
  const trieur = TRIS.find((x) => x.id === tri)
  return trieur ? [...res].sort((x, y) => trieur.comparer(x, y) || x.nom.localeCompare(y.nom, 'fr')) : res
}

// Aliments présents dans ces recettes (pour les puces de filtre) : protéines et
// féculents d'abord, puis les plus fréquents.
const ORDRE_CAT = ['viandes', 'vegetal', 'laitiers', 'feculents', 'legumes', 'fruits', 'gras', 'extras']
export function alimentsDesRecettes(liste) {
  const compte = new Map()
  for (const rec of liste) for (const id of rec.alimentIds) compte.set(id, (compte.get(id) ?? 0) + 1)
  return [...compte.entries()]
    .map(([id, n]) => ({ al: alimentParId(id), n }))
    .filter((x) => !x.al.placard)
    .sort((x, y) => ORDRE_CAT.indexOf(x.al.cat) - ORDRE_CAT.indexOf(y.al.cat) || y.n - x.n || x.al.nom.localeCompare(y.al.nom, 'fr'))
}
