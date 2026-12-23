import { CALI_EX, MOBILITE_EX } from './calisthenics'
import { db, lireMeta, ecrireMeta } from './db'

// Plannings prêts à l'emploi. Chaque compte reçoit tous les plannings et choisit
// le sien (planning actif) : seules ses séances tournent sur l'accueil.
// Les id sont fixes : si l'appli est installée sur deux appareils, la synchro
// fusionne les mêmes lignes au lieu de créer des doublons.

export const PLANNINGS = {
  v4: {
    id: 'v4',
    nom: 'V-Taper 4 jours',
    objectif: 'Prendre du muscle pour un physique en V : haut des pecs plein, dos large, épaules et bras, sans oublier les jambes.',
    jours: 4,
    resume: 'Haut / Bas deux fois par semaine, fait pour ton physique en V : haut des pecs en premier, ton dos (tractions, rowing barre, dips), épaules à la machine et bras à chaque séance du haut. Séances de 70 à 85 min.',
    semaine: 'Lun. Haut A · Mar. Bas A · Jeu. Haut B · Ven. Bas B',
    conseil: 'Ectomorphe en prise de muscle : charges qui montent chaque semaine, 2 à 3 min de repos sur les gros exercices, peu de cardio, et mange tes 3 300 kcal même les jours sans salle.',
    objectifPoids: { min: 0.5, max: 1 }, // prise de muscle (kg par mois)
    bonus: [], // ses propres bonus bras et abdos (planning v4)
    recommande: true,
    pour: 'kader',
    etiquette: 'Physique en V · 4 jours',
  },
  ulf2: {
    id: 'ulf2',
    nom: '✦ Upper Lower Full + bonus',
    objectif: 'Prendre du muscle en 3 séances (Upper, Lower + abdos, Full body), avec un bonus bras et épaules le jeudi.',
    jours: 3,
    resume: 'Nouveau programme de décembre 2026, à ne pas confondre avec « Upper Lower Full » (ta page Notion). Lundi Upper, mercredi Lower + abdos, vendredi Full body. Jeudi : bonus de 30 à 40 min, optionnel. Supersets : enchaîne une série de chaque exercice (repos court entre les deux), en passant de l’un à l’autre.',
    semaine: 'Lun. Upper · Mer. Lower + abdos · Ven. Full body · Jeu. bonus optionnel',
    conseil: 'Échauffement 5 à 8 min, mobilité du haut du dos et séries légères. Repos 2 à 3 min sur les gros exercices, 60 à 90 s sur les autres. Garde 1 à 3 répétitions en réserve. Quand toutes les séries atteignent le haut de la fourchette, monte de la plus petite charge possible. Toutes les 6 à 8 semaines, fais une semaine allégée avec environ moitié moins de séries. Une séance bonus manquée ne compte pas comme un échec. Arrête l’exercice en cas de douleur.',
    objectifPoids: { min: 0.5, max: 1 },
    bonus: ['ulf2-bonus'],
    pour: 'kader',
    etiquette: 'Nouveau · déc. 2026 · 3 jours + bonus du jeudi',
  },
  ulf: {
    id: 'ulf',
    nom: 'Upper Lower Full',
    objectif: 'Prendre du muscle pour un physique en V en 3 séances, avec ton programme Notion.',
    jours: 3,
    resume: 'Ton programme « Physique en V » de ta page Notion : Upper, Lower, Full body, plus les bonus bras et abdos.',
    semaine: 'Lun. Upper · Mer. Lower · Ven. Full body',
    objectifPoids: { min: 0.5, max: 1 },
    bonus: ['prog-bonus-bras', 'prog-bonus-abdos'],
    pour: 'kader',
    etiquette: 'Ta page Notion · 3 jours',
  },
  morgane: {
    id: 'morgane',
    nom: 'Morgane',
    objectif: 'Une silhouette tonique et une belle posture, en apprenant les bons mouvements.',
    jours: 3,
    resume: 'Fessiers et jambes, haut du corps et dos droit, gainage. Technique d’abord, charges qui montent petit à petit.',
    semaine: 'Lun. Séance A · Mer. Séance B · Ven. Séance C',
    conseil: 'Commence léger et soigne la technique. Mange à ta faim avec des protéines à chaque repas et dors bien : c’est ce qui fait progresser.',
    objectifPoids: null, // pas d'objectif de poids : on suit la force et la régularité
    bonus: ['morgane-bonus'],
    pour: 'morgane',
    etiquette: 'Débutante · salle complète',
  },
  kley: {
    id: 'kley',
    nom: 'Morgane Gym Kley',
    objectif: 'Une silhouette tonique et une belle posture avec seulement des haltères, et réussir ta première pompe.',
    jours: 3,
    resume: 'Pensé pour la salle Kley : seulement des haltères, le tapis de course et ton poids du corps. Pas de machine ni de poulie. Fessiers, jambes, posture et gainage, pour une débutante.',
    semaine: 'Lun. Séance A · Mer. Séance B · Ven. Séance C',
    conseil: 'Haltères légers au début (2 à 6 kg). Quand tu fais le haut de la fourchette sur toutes les séries, prends 1 à 2 kg de plus. Pompes : contre le mur, puis mains sur un support plus bas, puis sur les genoux. La descente lente te mène à ta première vraie pompe en quelques semaines.',
    objectifPoids: null,
    bonus: ['kley-bonus'],
    pour: 'morgane',
    etiquette: 'Débutante · haltères seulement',
  },
  morgane4: {
    id: 'morgane4',
    nom: 'Morgane 4 jours',
    objectif: 'Une silhouette tonique et harmonieuse : bas du corps renforcé, épaules et dos dessinés, ventre gainé.',
    jours: 4,
    resume: 'Le bas du corps revient à chaque séance, les épaules et le dos sont dessinés pour une belle posture, avec du gainage. Seulement des haltères, le tapis et ton poids du corps : tu peux commencer dès maintenant.',
    semaine: 'Lun. Séance 1 · Mar. Séance 2 · Jeu. Séance 3 · Sam. Séance 4',
    conseil: 'Haltères légers au début (2 à 6 kg) et un mouvement bien contrôlé. Quand tu fais le haut de la fourchette sur toutes les séries, prends 1 à 2 kg de plus. Pas le temps de faire 4 séances ? Fais les séances 1, 2 et 3. Mange à ta faim avec des protéines à chaque repas (onglet Nutrition) : pas de régime.',
    objectifPoids: null,
    bonus: [],
    pour: 'morgane',
    etiquette: 'Débutante · haltères · 4 jours',
  },
  chambre: {
    id: 'chambre',
    nom: 'Morgane Chambre',
    objectif: 'Garder la forme pendant les vacances, dans ta chambre, sans matériel et en 40 minutes maximum.',
    jours: 3,
    resume: 'Pour les vacances de Noël : tout se fait au poids du corps, sur un tapis ou une serviette, avec le lit ou une chaise. Bas du corps, haut du corps et posture, gainage. Pas de saut : rien qui fasse du bruit.',
    semaine: 'Lun. Séance A · Mer. Séance B · Ven. Séance C',
    conseil: 'Sans charge, on progresse avec une descente lente (3 secondes) et quelques répétitions de plus chaque semaine. Vérifie que le lit ou la chaise ne glisse pas. Pompes : mains sur le lit, puis sur une marche plus basse quand c’est facile. Une séance tient en 30 à 40 minutes, échauffement compris.',
    objectifPoids: null,
    bonus: [],
    pour: 'morgane',
    etiquette: 'Vacances · chambre · 40 min max',
  },
  ppl: {
    id: 'ppl',
    nom: 'Push Pull Legs',
    objectif: 'Ajouter du volume pour continuer à prendre du muscle quand le V-Taper ne suffit plus.',
    jours: 6,
    seances: 3,
    resume: 'Pour plus tard, quand le V-Taper ne suffira plus : poussée (haut des pecs en premier, dips), tirage (tractions, rowing barre) et jambes, deux fois par semaine. Plus de volume pour les pecs, le dos et les bras.',
    semaine: 'Push · Pull · Legs, deux fois, 1 jour de repos',
    conseil: 'Six séances, ça brûle beaucoup pour un ectomorphe : ajoute 200 à 300 kcal par jour et dors 8 h. Si tu stagnes ou récupères mal, reviens au V-Taper 4 jours.',
    objectifPoids: { min: 0.5, max: 1 },
    bonus: ['prog-bonus-bras', 'prog-bonus-abdos'],
    pour: 'kader',
    etiquette: 'Avancé · 6 jours',
  },
  express: {
    id: 'express',
    nom: 'Express 45 min',
    objectif: 'Garder ton muscle et ta force quand tu manques de temps.',
    jours: 3,
    resume: 'Pour les semaines chargées (alternance, partiels) : trois full body de 45 min sur tes exercices clés (incliné, tractions, rowing barre, dips, squat) pour garder ton muscle et ta force.',
    semaine: 'Lun. Express A · Mer. Express B · Ven. Express C',
    conseil: 'Moins d’exercices mais même intensité : garde tes charges, pas de téléphone entre les séries. Reviens au V-Taper dès que tu as plus de temps.',
    objectifPoids: null,
    bonus: [],
    pour: 'kader',
    etiquette: 'Semaine chargée · 45 min',
  },
  maison: {
    id: 'maison',
    nom: 'Sans matériel',
    objectif: 'Ne rien perdre en vacances ou sans salle, au poids du corps.',
    jours: 3,
    resume: 'En vacances ou sans salle : pompes pieds surélevés pour le haut des pecs, dips sur chaises, rowing sous une table, pompes serrées pour les bras, squats et fentes.',
    semaine: 'Lun. Haut du corps · Mer. Jambes & abdos · Ven. Full body',
    conseil: 'Sans charge, progresse avec plus de répétitions et une descente lente (3 secondes). Vérifie que la table et les chaises sont bien stables. Garde tes calories pour ne pas perdre ce que tu as pris.',
    objectifPoids: null,
    bonus: [],
    pour: 'kader',
    etiquette: 'Maison ou vacances',
  },
}

export const PLANNING_PAR_DEFAUT = 'v4'

const EX = {
  'inc-halteres': ['Développé incliné haltères (30°)', 'Pecs (haut)', 'charge'],
  tractions: ['Tractions', 'Dos', 'corps'],
  'dc-barre': ['Développé couché barre', 'Pecs', 'charge'],
  'rowing-barre': ['Rowing barre ou machine', 'Dos', 'charge'],
  'ecartes-bas-haut': ['Écartés poulie bas vers haut', 'Pecs (haut)', 'charge'],
  'elev-lat-poulie': ['Élévations latérales poulie', 'Épaules', 'charge'],
  'ext-tri-tete': ['Extension triceps au-dessus de la tête', 'Triceps', 'charge'],
  'face-pull': ['Face pull', 'Épaules (arrière)', 'charge'],
  squat: ['Squat', 'Quadriceps', 'charge'],
  'sdt-roumain': ['Soulevé de terre roumain', 'Ischios', 'charge'],
  'fentes-bulgares': ['Fentes bulgares', 'Quadriceps', 'charge'],
  'leg-curl': ['Leg curl assis', 'Ischios', 'charge'],
  'leg-ext': ['Leg extension', 'Quadriceps', 'charge'],
  'releves-jambes': ['Relevés de jambes suspendu', 'Abdos', 'corps'],
  'inc-machine': ['Développé incliné machine ou barre (30°)', 'Pecs (haut)', 'charge'],
  'tirage-vertical': ['Tirage vertical prise large', 'Dos', 'charge'],
  'tirage-vertical-neutre': ['Tirage vertical prise neutre', 'Dos', 'charge'],
  'dc-halteres': ['Développé couché haltères', 'Pecs', 'charge'],
  presse: ['Presse à cuisses', 'Quadriceps', 'charge'],
  'dev-epaules-machine': ['Développé épaules machine', 'Épaules', 'charge'],
  'ecartes-poitrine': ['Écartés poulie hauteur poitrine', 'Pecs', 'charge'],
  'rowing-poulie': ['Rowing poulie basse', 'Dos', 'charge'],
  'elev-lat-halteres': ['Élévations latérales haltères', 'Épaules', 'charge'],
  'curl-incline': ['Curl incliné haltères', 'Biceps', 'charge'],
  'ext-tri-poulie': ['Extension triceps poulie haute', 'Triceps', 'charge'],
  'curl-marteau': ['Curl marteau', 'Biceps', 'charge'],
  'crunch-poulie': ['Crunch à la poulie', 'Abdos', 'charge'],
  gainage: ['Gainage', 'Abdos', 'duree'],
  'gainage-lat': ['Gainage latéral', 'Obliques', 'duree'],
  // Ajoutés pour V-Taper 4 jours et Morgane
  'rowing-appuye': ['Rowing poitrine appuyée', 'Dos', 'charge'],
  'curl-ez': ['Curl barre EZ', 'Biceps', 'charge'],
  'mollets-debout': ['Mollets debout', 'Mollets', 'charge'],
  'hip-thrust': ['Hip thrust barre', 'Fessiers', 'charge'],
  'roue-abdos': ['Roue abdominale', 'Abdos', 'corps'],
  'squat-gobelet': ['Squat gobelet', 'Quadriceps', 'charge'],
  'sdt-roumain-halteres': ['Soulevé de terre roumain haltères', 'Ischios', 'charge'],
  'fentes-arriere': ['Fentes arrière haltères', 'Fessiers', 'charge'],
  abduction: ['Abduction machine', 'Fessiers', 'charge'],
  pompes: ['Pompes (sur les genoux si besoin)', 'Pecs', 'corps'],
  'dead-bug': ['Dead bug', 'Abdos', 'corps'],
  'kickback-poulie': ['Kickback fessier à la poulie', 'Fessiers', 'charge'],
  'step-up': ['Step-up sur banc', 'Fessiers', 'charge'],
  'rowing-un-bras': ['Rowing haltère un bras', 'Dos', 'charge'],
  // Ajoutés pour Morgane Gym Kley (haltères seulement) et Sans matériel
  'tapis-marche': ['Marche inclinée sur tapis', 'Cardio', 'duree'],
  'tapis-cardio': ['Cardio sur tapis (fin de séance)', 'Cardio', 'duree'],
  'pont-fessier-haltere': ['Pont fessier au sol avec haltère', 'Fessiers', 'charge'],
  'squat-sumo-haltere': ['Squat sumo haltère', 'Fessiers', 'charge'],
  'pompes-inclinees': ['Pompes inclinées (mur, puis support plus bas)', 'Pecs', 'corps'],
  'pompes-negatives': ['Pompe en descente lente (5 s)', 'Pecs', 'corps'],
  'rowing-penche-halteres': ['Rowing haltères buste penché', 'Dos', 'charge'],
  'floor-press': ['Développé au sol haltères', 'Pecs', 'charge'],
  'dev-epaules-halteres': ['Développé épaules haltères', 'Épaules', 'charge'],
  'curl-halteres': ['Curl haltères', 'Biceps', 'charge'],
  'dips-chaise': ['Dips entre deux chaises', 'Triceps', 'corps'],
  'rowing-table': ['Rowing inversé sous une table', 'Dos', 'corps'],
  'pompes-piquees': ['Pompes piquées (épaules)', 'Épaules', 'corps'],
  'squat-pdc': ['Squat au poids du corps (descente 3 s)', 'Quadriceps', 'corps'],
  'pont-fessier-1j': ['Pont fessier une jambe', 'Fessiers', 'corps'],
  burpees: ['Burpees', 'Cardio', 'corps'],
  // Ajoutés pour les séances de Kader (dips, haut des pecs et bras sans matériel)
  dips: ['Dips (barres parallèles)', 'Pecs / triceps', 'corps'],
  'pompes-declinees': ['Pompes pieds surélevés (haut des pecs)', 'Pecs', 'corps'],
  'pompes-serrees': ['Pompes serrées (triceps)', 'Triceps', 'corps'],
  // Ajoutés pour Morgane 4 jours (haltères et poids du corps)
  'abduction-sol': ['Abduction couchée sur le côté', 'Fessiers', 'corps'],
  'kickback-sol': ['Kickback à quatre pattes', 'Fessiers', 'corps'],
  superman: ['Superman (dos, allongée sur le ventre)', 'Dos', 'corps'],
  'ytw-sol': ['Y-T-W allongée sur le ventre', 'Épaules', 'corps'],
  'dips-lit': ['Dips au bord du lit ou d’une chaise', 'Triceps', 'corps'],
  'fentes-arriere-pdc': ['Fentes arrière au poids du corps', 'Fessiers', 'corps'],
  'frog-pump': ['Pont fessier pieds joints (frog pump)', 'Fessiers', 'corps'],
  'fentes-laterales': ['Fentes latérales haltère', 'Fessiers', 'charge'],
  'oiseau-halteres': ['Oiseau haltères (arrière d’épaule)', 'Épaules', 'charge'],
  'pullover-sol': ['Pull-over haltère au sol', 'Dos', 'charge'],
  // Ajoutés pour les bonus du V-Taper (poids libres et poulie, aucune machine)
  'barre-front': ['Barre au front (EZ)', 'Triceps', 'charge'],
  'curl-poulie': ['Curl à la poulie basse', 'Biceps', 'charge'],
  'crunch-leste': ['Crunch lesté (disque ou haltère)', 'Abdos', 'charge'],
  pallof: ['Pallof press à la poulie', 'Abdos', 'charge'],
}

// [idExercice, séries, reps visées, repos en secondes]
// Ce que travaille chaque séance fournie, affiché sous son titre (les titres restent courts).
export const OBJECTIFS_SEANCES = {
  'v4-haut-a': 'Haut des pecs, épaisseur du dos et bras.',
  'v4-bas-a': 'Quadriceps et abdos : des jambes solides.',
  'v4-haut-b': 'Largeur des épaules et du dos, haut des pecs, bras.',
  'v4-bas-b': 'Arrière des cuisses, fessiers et gainage.',
  'v4-bonus-bras': 'Plus de volume pour les biceps et les triceps.',
  'v4-bonus-abdos': 'Abdos dessinés et gainage, sans élargir la taille.',
  'ulf2-upper': 'Tout le haut du corps : haut des pecs, dos, épaules et bras (2 supersets).',
  'ulf2-lower': 'Des jambes complètes, les mollets et les abdos.',
  'ulf2-full': 'Tout le corps, puis épaules et bras en supersets.',
  'ulf2-bonus': 'Bras, épaules et gainage en 30 à 40 min. Optionnel : la manquer n’est pas un échec.',
  'prog-upper': 'Tout le haut du corps : pecs, dos, épaules et bras.',
  'prog-lower': 'Des jambes complètes et du gainage.',
  'prog-full': 'Tout le corps en une séance, surtout aux machines.',
  'prog-bonus-bras': 'Biceps et triceps en plus.',
  'prog-bonus-abdos': 'Abdos et gainage.',
  'morgane-a': 'Bas du corps tonique et bonne technique des mouvements de base.',
  'morgane-b': 'Haut du corps et posture : dos droit, épaules ouvertes.',
  'morgane-c': 'Tout le corps, avec un accent sur le bas du corps.',
  'morgane-bonus': 'Un petit plus pour le bas du corps et le ventre.',
  'kley-a': 'Bas du corps tonique, avec des haltères et le tapis.',
  'kley-b': 'Haut du corps et posture ; les pompes progressent pas à pas.',
  'kley-c': 'Tout le corps, puis un peu de cardio sur le tapis.',
  'kley-bonus': 'Un petit plus pour le bas du corps et le ventre, sans machine.',
  'morgane4-1': 'Bas du corps (arrière des cuisses) et ventre gainé.',
  'morgane4-2': 'Épaules et dos pour une belle posture, bras toniques.',
  'morgane4-3': 'Bas du corps (cuisses et hanches) et gainage.',
  'morgane4-4': 'Tout le corps, puis un peu de cardio sur le tapis.',
  'ppl-push': 'Haut des pecs, épaules et triceps.',
  'ppl-pull': 'Largeur et épaisseur du dos, biceps.',
  'ppl-legs': 'Des jambes complètes et des abdos.',
  'express-a': 'Haut des pecs, dos et jambes en 45 min.',
  'express-b': 'Pecs, dos épais et arrière des cuisses en 45 min.',
  'express-c': 'Épaules, largeur du dos et jambes en 45 min.',
  'chambre-a': 'Bas du corps et ventre, sans matériel, dans ta chambre.',
  'chambre-b': 'Haut du corps et posture : dos droit, épaules ouvertes, vers la première pompe.',
  'chambre-c': 'Tout le corps en douceur, avec un accent sur les fessiers.',
  'maison-a': 'Haut du corps sans matériel : pecs, dos, épaules et bras.',
  'maison-b': 'Jambes et abdos sans matériel.',
  'maison-c': 'Tout le corps sans matériel.',
}
export const objectifSeance = (programmeId) => OBJECTIFS_SEANCES[programmeId] ?? null

const PROGS = [
  // ---------- V-Taper 4 jours ----------
  {
    id: 'v4-haut-a', nom: 'Haut A — Pecs & dos', planning: 'v4', categorie: 'principal', ordre: 1, duree: '≈ 80 min',
    lignes: [
      ['inc-halteres', 4, '6-10', 150],
      ['tractions', 4, '6-10', 150],
      ['dc-barre', 3, '6-8', 180],
      ['rowing-barre', 3, '8-10', 150],
      ['elev-lat-poulie', 4, '12-15', 75],
      ['curl-incline', 3, '8-12', 90],
      ['ext-tri-tete', 3, '10-12', 90],
    ],
  },
  {
    id: 'v4-bas-a', nom: 'Bas A — Quadriceps & abdos', planning: 'v4', categorie: 'principal', ordre: 2, duree: '≈ 70 min',
    lignes: [
      ['squat', 4, '6-10', 180],
      ['sdt-roumain', 3, '8-10', 150],
      ['leg-ext', 3, '12-15', 90],
      ['leg-curl', 3, '10-12', 90],
      ['mollets-debout', 4, '10-15', 60],
      ['releves-jambes', 3, '10-15', 60],
      ['crunch-poulie', 3, '12-15', 60],
    ],
  },
  {
    id: 'v4-haut-b', nom: 'Haut B — Épaules, largeur & bras', planning: 'v4', categorie: 'principal', ordre: 3, duree: '≈ 85 min',
    lignes: [
      ['dev-epaules-machine', 3, '8-10', 120],
      ['tirage-vertical', 4, '8-12', 120],
      ['inc-machine', 3, '8-12', 120],
      ['ecartes-bas-haut', 3, '12-15', 90],
      ['rowing-poulie', 3, '10-12', 90],
      ['elev-lat-halteres', 4, '12-20', 60],
      ['face-pull', 3, '15', 60],
      ['curl-ez', 3, '8-12', 75],
      ['dips', 3, '8-12', 90],
    ],
  },
  {
    id: 'v4-bas-b', nom: 'Bas B — Ischios, fessiers & abdos', planning: 'v4', categorie: 'principal', ordre: 4, duree: '≈ 70 min',
    lignes: [
      ['presse', 4, '10-12', 150],
      ['hip-thrust', 3, '8-12', 120],
      ['fentes-bulgares', 3, '10 / jambe', 120],
      ['leg-curl', 3, '12-15', 90],
      ['mollets-debout', 3, '12-15', 60],
      ['roue-abdos', 3, '8-12', 60],
      ['gainage', 3, '45-60 s', 60],
    ],
  },

  {
    id: 'v4-bonus-bras', nom: 'Bonus bras', planning: 'v4', categorie: 'bonus', ordre: 5, duree: '≈ 40 min',
    lignes: [
      ['curl-ez', 3, '8-10', 75],
      ['barre-front', 3, '8-12', 75],
      ['curl-incline', 3, '10-12', 60],
      ['ext-tri-tete', 3, '10-12', 60],
      ['curl-poulie', 2, '12-15', 45],
      ['ext-tri-poulie', 2, '12-15', 45],
    ],
  },
  {
    id: 'v4-bonus-abdos', nom: 'Bonus abdos', planning: 'v4', categorie: 'bonus', ordre: 6, duree: '≈ 20 min',
    lignes: [
      ['crunch-poulie', 4, '12-15', 60],
      ['crunch-leste', 3, '15-20', 45],
      ['pallof', 3, '12 / côté', 45],
      ['releves-jambes', 3, '10-15', 60],
    ],
  },

  // ---------- Upper Lower Full + bonus (programme de Kader, déc. 2026) ----------
  // Supersets : 15 s de repos après le 1er exercice (le temps de passer au 2e), repos complet après le 2e.
  {
    id: 'ulf2-upper', nom: 'Lundi — Upper', planning: 'ulf2', categorie: 'principal', ordre: 91, duree: '≈ 75 min',
    lignes: [
      ['inc-halteres', 4, '6-10', 150],
      ['tractions', 4, '6-10', 150],
      ['dev-epaules-machine', 3, '8-12', 90],
      ['rowing-barre', 3, '8-10', 150],
      ['elev-lat-poulie', 4, '12-20', 15],
      ['face-pull', 3, '12-15', 75],
      ['curl-incline', 3, '10-12', 15],
      ['ext-tri-tete', 3, '10-15', 75],
    ],
  },
  {
    id: 'ulf2-lower', nom: 'Mercredi — Lower + abdos', planning: 'ulf2', categorie: 'principal', ordre: 92, duree: '≈ 75 min',
    lignes: [
      ['squat', 4, '6-10', 180],
      ['sdt-roumain', 3, '8-10', 150],
      ['presse', 3, '10-12', 120],
      ['leg-curl', 3, '10-15', 90],
      ['leg-ext', 2, '12-15', 75],
      ['mollets-debout', 4, '10-15', 60],
      ['crunch-poulie', 3, '10-15', 60],
      ['releves-jambes', 3, '10-15', 60],
    ],
  },
  {
    id: 'ulf2-full', nom: 'Vendredi — Full body', planning: 'ulf2', categorie: 'principal', ordre: 93, duree: '≈ 80 min',
    lignes: [
      ['dc-halteres', 3, '8-12', 150],
      ['tirage-vertical-neutre', 3, '8-12', 120],
      ['fentes-bulgares', 3, '8-12 / jambe', 120],
      ['rowing-poulie', 3, '10-12', 90],
      ['dips', 2, '8-12', 90],
      ['leg-curl', 2, '10-15', 90],
      ['elev-lat-halteres', 4, '12-20', 15],
      ['face-pull', 2, '12-15', 75],
      ['curl-marteau', 2, '10-12', 15],
      ['ext-tri-poulie', 2, '10-15', 75],
    ],
  },
  {
    id: 'ulf2-bonus', nom: 'Jeudi — Bonus (optionnel)', planning: 'ulf2', categorie: 'bonus', ordre: 94, duree: '≈ 35 min',
    lignes: [
      ['curl-incline', 3, '10-12', 75],
      ['ext-tri-tete', 3, '10-15', 75],
      ['curl-marteau', 2, '10-12', 60],
      ['elev-lat-halteres', 3, '12-20', 60],
      ['gainage', 3, '30-60 s', 60],
    ],
  },

  // ---------- Upper Lower Full (page Notion « Physique en V ») ----------
  {
    id: 'prog-upper', nom: 'Upper body', planning: 'ulf', categorie: 'principal', ordre: 11, duree: '≈ 85 min',
    lignes: [
      ['inc-halteres', 4, '6-10', 150],
      ['tractions', 3, '6-10', 150],
      ['dc-barre', 3, '6-8', 180],
      ['rowing-barre', 3, '8-10', 150],
      ['ecartes-bas-haut', 3, '12-15', 90],
      ['elev-lat-poulie', 4, '12-15', 75],
      ['ext-tri-tete', 3, '10-12', 90],
      ['face-pull', 2, '15', 60],
    ],
  },
  {
    id: 'prog-lower', nom: 'Lower body', planning: 'ulf', categorie: 'principal', ordre: 12, duree: '≈ 80 min',
    lignes: [
      ['squat', 4, '6-10', 180],
      ['sdt-roumain', 3, '8-10', 150],
      ['fentes-bulgares', 3, '10 / jambe', 120],
      ['leg-curl', 3, '10-12', 105],
      ['leg-ext', 3, '12-15', 90],
      ['releves-jambes', 3, '10-15', 60],
      ['face-pull', 2, '15', 60],
    ],
  },
  {
    id: 'prog-full', nom: 'Full body', planning: 'ulf', categorie: 'principal', ordre: 13, duree: '≈ 90 min',
    lignes: [
      ['inc-machine', 3, '8-12', 120],
      ['tirage-vertical', 3, '8-12', 120],
      ['presse', 3, '10-12', 120],
      ['dev-epaules-machine', 3, '8-10', 120],
      ['ecartes-poitrine', 3, '12-15', 90],
      ['rowing-poulie', 3, '10-12', 120],
      ['leg-curl', 3, '10-12', 90],
      ['elev-lat-halteres', 4, '12-15', 75],
      ['curl-incline', 3, '10-12', 90],
    ],
  },
  {
    id: 'prog-bonus-bras', nom: 'Bonus bras', planning: 'ulf', categorie: 'bonus', ordre: 14, duree: '≈ 35 min',
    lignes: [
      ['ext-tri-tete', 4, '10-12', 90],
      ['curl-incline', 3, '10-12', 90],
      ['ext-tri-poulie', 3, '12-15', 60],
      ['curl-marteau', 3, '10-12', 60],
    ],
  },
  {
    id: 'prog-bonus-abdos', nom: 'Bonus abdos', planning: 'ulf', categorie: 'bonus', ordre: 15, duree: '≈ 20 min',
    lignes: [
      ['crunch-poulie', 3, '12-15', 60],
      ['releves-jambes', 3, '10-15', 60],
      ['gainage', 3, '30-60 s', 60],
      ['gainage-lat', 3, '30 s / côté', 60],
    ],
  },

  // ---------- Morgane ----------
  {
    id: 'morgane-a', nom: 'Séance A — Fessiers & jambes', planning: 'morgane', categorie: 'principal', ordre: 21, duree: '≈ 60 min',
    lignes: [
      ['hip-thrust', 4, '8-12', 120],
      ['squat-gobelet', 3, '10-12', 90],
      ['sdt-roumain-halteres', 3, '10-12', 90],
      ['fentes-arriere', 3, '10 / jambe', 90],
      ['abduction', 3, '15-20', 60],
      ['gainage', 3, '30-45 s', 60],
    ],
  },
  {
    id: 'morgane-b', nom: 'Séance B — Haut du corps & posture', planning: 'morgane', categorie: 'principal', ordre: 22, duree: '≈ 60 min',
    lignes: [
      ['tirage-vertical', 3, '10-12', 90],
      ['inc-halteres', 3, '10-12', 90],
      ['rowing-poulie', 3, '10-12', 90],
      ['elev-lat-halteres', 3, '12-15', 60],
      ['face-pull', 3, '15', 60],
      ['pompes', 3, '8-12', 90],
      ['dead-bug', 3, '10 / côté', 60],
    ],
  },
  {
    id: 'morgane-c', nom: 'Séance C — Full body fessiers', planning: 'morgane', categorie: 'principal', ordre: 23, duree: '≈ 60 min',
    lignes: [
      ['presse', 3, '10-12', 120],
      ['kickback-poulie', 3, '12-15 / jambe', 60],
      ['leg-curl', 3, '10-12', 90],
      ['step-up', 3, '10 / jambe', 90],
      ['rowing-un-bras', 3, '10-12 / bras', 90],
      ['gainage-lat', 3, '30 s / côté', 60],
    ],
  },
  {
    id: 'morgane-bonus', nom: 'Bonus fessiers & abdos', planning: 'morgane', categorie: 'bonus', ordre: 24, duree: '≈ 30 min',
    lignes: [
      ['hip-thrust', 3, '15', 90],
      ['abduction', 3, '20', 60],
      ['kickback-poulie', 3, '15 / jambe', 60],
      ['crunch-poulie', 3, '15', 60],
      ['dead-bug', 3, '12 / côté', 60],
    ],
  },

  // ---------- Morgane Gym Kley : haltères, tapis, poids du corps ----------
  {
    id: 'kley-a', nom: 'Séance A — Fessiers & jambes', planning: 'kley', categorie: 'principal', ordre: 31, duree: '≈ 50 min',
    lignes: [
      ['tapis-marche', 1, '8 min', 30],
      ['squat-gobelet', 3, '10-12', 90],
      ['pont-fessier-haltere', 3, '12-15', 75],
      ['sdt-roumain-halteres', 3, '10-12', 90],
      ['fentes-arriere', 2, '8 / jambe', 90],
      ['squat-sumo-haltere', 2, '12', 75],
      ['gainage', 3, '20-30 s', 45],
    ],
  },
  {
    id: 'kley-b', nom: 'Séance B — Haut du corps & posture', planning: 'kley', categorie: 'principal', ordre: 32, duree: '≈ 50 min',
    lignes: [
      ['tapis-marche', 1, '8 min', 30],
      ['pompes-inclinees', 3, '6-10', 75],
      ['rowing-penche-halteres', 3, '10-12', 90],
      ['floor-press', 3, '10-12', 90],
      ['dev-epaules-halteres', 3, '10-12', 90],
      ['elev-lat-halteres', 2, '12-15', 60],
      ['dead-bug', 3, '8 / côté', 45],
    ],
  },
  {
    id: 'kley-c', nom: 'Séance C — Full body & cardio', planning: 'kley', categorie: 'principal', ordre: 33, duree: '≈ 55 min',
    lignes: [
      ['tapis-marche', 1, '8 min', 30],
      ['fentes-arriere', 3, '10 / jambe', 90],
      ['pont-fessier-haltere', 3, '15', 75],
      ['rowing-un-bras', 3, '10-12 / bras', 75],
      ['pompes-negatives', 3, '3-5', 90],
      ['curl-halteres', 2, '12', 60],
      ['gainage-lat', 2, '20 s / côté', 45],
      ['tapis-cardio', 1, '15 min', 0],
    ],
  },
  {
    id: 'kley-bonus', nom: 'Bonus fessiers & abdos (sans machine)', planning: 'kley', categorie: 'bonus', ordre: 34, duree: '≈ 30 min',
    lignes: [
      ['pont-fessier-haltere', 3, '15', 60],
      ['squat-sumo-haltere', 3, '15', 60],
      ['fentes-arriere', 2, '10 / jambe', 60],
      ['dead-bug', 3, '10 / côté', 45],
      ['gainage', 3, '30 s', 45],
    ],
  },

  // ---------- Morgane 4 jours : haltères, tapis, poids du corps ----------
  {
    id: 'morgane4-1', nom: 'Séance 1', planning: 'morgane4', categorie: 'principal', ordre: 71, duree: '≈ 50 min',
    lignes: [
      ['tapis-marche', 1, '6 min', 30],
      ['pont-fessier-haltere', 4, '10-15', 90],
      ['sdt-roumain-halteres', 3, '10-12', 90],
      ['fentes-arriere', 3, '10 / jambe', 90],
      ['abduction-sol', 3, '15 / côté', 45],
      ['frog-pump', 2, '20-30', 45],
      ['dead-bug', 3, '8 / côté', 45],
    ],
  },
  {
    id: 'morgane4-2', nom: 'Séance 2', planning: 'morgane4', categorie: 'principal', ordre: 72, duree: '≈ 55 min',
    lignes: [
      ['tapis-marche', 1, '6 min', 30],
      ['elev-lat-halteres', 3, '12-15', 60],
      ['rowing-penche-halteres', 3, '10-12', 90],
      ['dev-epaules-halteres', 3, '10-12', 90],
      ['pompes-inclinees', 3, '6-10', 75],
      ['oiseau-halteres', 3, '12-15', 60],
      ['pullover-sol', 2, '12', 60],
      ['frog-pump', 2, '20-30', 45],
      ['gainage-lat', 2, '20 s / côté', 45],
    ],
  },
  {
    id: 'morgane4-3', nom: 'Séance 3', planning: 'morgane4', categorie: 'principal', ordre: 73, duree: '≈ 50 min',
    lignes: [
      ['tapis-marche', 1, '6 min', 30],
      ['squat-gobelet', 3, '10-12', 90],
      ['pont-fessier-1j', 3, '10-12 / jambe', 75],
      ['fentes-laterales', 3, '8-10 / côté', 75],
      ['squat-sumo-haltere', 3, '12-15', 75],
      ['kickback-sol', 3, '15 / jambe', 45],
      ['gainage', 3, '20-40 s', 45],
    ],
  },
  {
    id: 'morgane4-4', nom: 'Séance 4', planning: 'morgane4', categorie: 'principal', ordre: 74, duree: '≈ 55 min',
    lignes: [
      ['tapis-marche', 1, '6 min', 30],
      ['pont-fessier-haltere', 3, '12-15', 75],
      ['rowing-un-bras', 3, '10-12 / bras', 75],
      ['sdt-roumain-halteres', 3, '12', 90],
      ['elev-lat-halteres', 3, '15', 45],
      ['pompes-negatives', 3, '3-5', 90],
      ['abduction-sol', 2, '20 / côté', 45],
      ['tapis-cardio', 1, '15 min', 0],
    ],
  },

  // ---------- Push Pull Legs ----------
  {
    id: 'ppl-push', nom: 'Push — Haut des pecs, épaules, triceps', planning: 'ppl', categorie: 'principal', ordre: 41, duree: '≈ 80 min',
    lignes: [
      ['inc-halteres', 4, '6-10', 150],
      ['dc-barre', 3, '6-8', 180],
      ['dev-epaules-machine', 3, '8-10', 120],
      ['ecartes-bas-haut', 3, '12-15', 75],
      ['dips', 3, '8-12', 90],
      ['elev-lat-poulie', 4, '12-15', 60],
      ['ext-tri-tete', 3, '10-12', 60],
    ],
  },
  {
    id: 'ppl-pull', nom: 'Pull — Dos & biceps', planning: 'ppl', categorie: 'principal', ordre: 42, duree: '≈ 75 min',
    lignes: [
      ['tractions', 4, '6-10', 150],
      ['rowing-barre', 3, '8-10', 120],
      ['tirage-vertical', 3, '10-12', 90],
      ['rowing-poulie', 3, '10-12', 90],
      ['face-pull', 3, '15', 60],
      ['curl-incline', 3, '8-12', 75],
      ['curl-marteau', 3, '10-12', 60],
    ],
  },
  {
    id: 'ppl-legs', nom: 'Legs — Jambes & abdos', planning: 'ppl', categorie: 'principal', ordre: 43, duree: '≈ 70 min',
    lignes: [
      ['squat', 4, '6-10', 180],
      ['sdt-roumain', 3, '8-10', 150],
      ['presse', 3, '10-12', 120],
      ['leg-curl', 3, '10-12', 90],
      ['mollets-debout', 4, '10-15', 60],
      ['releves-jambes', 3, '10-15', 60],
    ],
  },

  // ---------- Express 45 min ----------
  {
    id: 'express-a', nom: 'Express A — Haut des pecs & dos', planning: 'express', categorie: 'principal', ordre: 51, duree: '≈ 45 min',
    lignes: [
      ['inc-halteres', 3, '6-10', 120],
      ['tractions', 3, '6-10', 120],
      ['squat', 3, '6-8', 150],
      ['elev-lat-poulie', 3, '12-15', 45],
      ['curl-incline', 2, '10-12', 45],
    ],
  },
  {
    id: 'express-b', nom: 'Express B — Pecs, dos épais & ischios', planning: 'express', categorie: 'principal', ordre: 52, duree: '≈ 45 min',
    lignes: [
      ['dc-barre', 3, '6-8', 120],
      ['rowing-barre', 3, '8-10', 120],
      ['sdt-roumain', 3, '8-10', 120],
      ['dips', 2, '8-12', 60],
      ['curl-marteau', 2, '10-12', 45],
    ],
  },
  {
    id: 'express-c', nom: 'Express C — Épaules, largeur & jambes', planning: 'express', categorie: 'principal', ordre: 53, duree: '≈ 45 min',
    lignes: [
      ['inc-machine', 3, '8-12', 90],
      ['tirage-vertical', 3, '8-12', 90],
      ['presse', 3, '10-12', 90],
      ['dev-epaules-machine', 3, '8-10', 90],
      ['ext-tri-poulie', 2, '10-12', 45],
    ],
  },

  // ---------- Sans matériel ----------
  // ---------- Morgane Chambre : vacances, poids du corps, 40 min maximum ----------
  {
    id: 'chambre-a', nom: 'Séance A — Jambes & ventre', planning: 'chambre', categorie: 'principal', ordre: 81, duree: '≈ 35 min',
    lignes: [
      ['squat-pdc', 4, '15-20', 60],
      ['cali-bulgares', 3, '8-12 / jambe', 60],
      ['pont-fessier-1j', 3, '10-15 / jambe', 45],
      ['abduction-sol', 3, '15-20 / côté', 30],
      ['dead-bug', 3, '8-10 / côté', 45],
      ['gainage', 3, '30 s', 30],
    ],
  },
  {
    id: 'chambre-b', nom: 'Séance B — Haut du corps & posture', planning: 'chambre', categorie: 'principal', ordre: 82, duree: '≈ 30 min',
    lignes: [
      ['pompes-inclinees', 4, '8-12', 60],
      ['superman', 3, '10-12', 45],
      ['dips-lit', 3, '8-12', 60],
      ['ytw-sol', 3, '8 de chaque', 45],
      ['pompes-negatives', 3, '3-5', 60],
      ['gainage-lat', 3, '20 s / côté', 30],
    ],
  },
  {
    id: 'chambre-c', nom: 'Séance C — Tout le corps', planning: 'chambre', categorie: 'principal', ordre: 83, duree: '≈ 35 min',
    lignes: [
      ['frog-pump', 3, '20-25', 45],
      ['fentes-arriere-pdc', 3, '10-12 / jambe', 60],
      ['pompes-inclinees', 3, '8-12', 60],
      ['kickback-sol', 3, '12-15 / jambe', 30],
      ['superman', 3, '10-12', 45],
      ['cali-hollow', 3, '20 s', 30],
    ],
  },
  {
    id: 'maison-a', nom: 'Maison A — Haut du corps', planning: 'maison', categorie: 'principal', ordre: 61, duree: '≈ 45 min',
    lignes: [
      ['pompes-declinees', 4, 'max - 2', 90],
      ['rowing-table', 4, '8-12', 90],
      ['dips-chaise', 3, '10-15', 75],
      ['pompes-piquees', 3, '6-10', 75],
      ['pompes-serrees', 3, 'max - 2', 60],
      ['gainage', 3, '45 s', 45],
    ],
  },
  {
    id: 'maison-b', nom: 'Maison B — Jambes & abdos', planning: 'maison', categorie: 'principal', ordre: 62, duree: '≈ 40 min',
    lignes: [
      ['squat-pdc', 4, '15-20', 75],
      ['fentes-bulgares', 3, '10-12 / jambe', 75],
      ['pont-fessier-1j', 3, '12 / jambe', 60],
      ['mollets-debout', 3, '20', 45],
      ['dead-bug', 3, '10 / côté', 45],
      ['gainage-lat', 3, '30 s / côté', 45],
    ],
  },
  {
    id: 'maison-c', nom: 'Maison C — Full body', planning: 'maison', categorie: 'principal', ordre: 63, duree: '≈ 35 min',
    lignes: [
      ['pompes-declinees', 3, 'max - 2', 75],
      ['rowing-table', 3, '10-12', 75],
      ['squat-pdc', 3, '20', 60],
      ['dips-chaise', 3, '10-15', 60],
      ['burpees', 3, '10', 60],
      ['gainage', 3, '45 s', 45],
    ],
  },
]

const VERSION_PROGRAMMES = 8 // v8 : Upper Lower Full + bonus ; v7 : Morgane Chambre (vacances) ; v6 : exercices calisthenics et mobilité ; v5 : Morgane 4 jours, bonus bras et abdos du V-Taper

// Programmes revus dans une version : ils remplacent l'ancienne version installée,
// seulement si tu n'y as jamais touché.
// v4 : séances adaptées à Kader (ton dos d'origine, dips, haut des pecs, bras).
const REVISIONS = {
  4: ['v4-haut-a', 'v4-haut-b', 'ppl-push', 'ppl-pull', 'express-a', 'express-b', 'express-c', 'maison-a', 'maison-c'],
}
const revisionDe = (id) => Math.max(0, ...Object.entries(REVISIONS).filter(([, ids]) => ids.includes(id)).map(([v]) => Number(v)))

// updatedAt sous ce seuil = posé par l'appli (0, ou le numéro de la version qui l'a revu).
// Une modification faite par toi porte l'heure (Date.now()) : elle n'est jamais écrasée.
// Le numéro de version fait aussi gagner la version revue sur l'ancienne pendant la synchro.
const POSE_PAR_L_APPLI = 1000

async function ecrireProgramme(p, updatedAt, anciennesLignes = []) {
  const base = { updatedAt, dirty: 1, deleted: 0 }
  await db.programmes.put({ id: p.id, nom: p.nom, planning: p.planning, categorie: p.categorie, ordre: p.ordre, duree: p.duree, ...base })
  const lignes = p.lignes.map(([exerciceId, seriesCibles, repsCibles, reposSecondes], i) => ({
    id: `${p.id}-${i + 1}`, programmeId: p.id, exerciceId, ordre: i + 1, seriesCibles, repsCibles, reposSecondes, ...base,
  }))
  const gardees = new Set(lignes.map((l) => l.id))
  const retirees = anciennesLignes.filter((l) => !gardees.has(l.id) && !l.deleted).map((l) => ({ ...l, ...base, deleted: 1 }))
  await db.lignes.bulkPut([...lignes, ...retirees])
}

// Installe (ou complète) les plannings fournis avec l'appli.
// Ne touche jamais à un programme ou un exercice que tu as modifié :
// il reste comme tu l'as laissé.
export async function installerProgrammeDefaut() {
  const version = (await lireMeta('versionProgrammes')) ?? ((await lireMeta('programmeDefautInstalle')) ? 1 : 0)
  if (version >= VERSION_PROGRAMMES) return
  await db.transaction('rw', db.exercices, db.programmes, db.lignes, db.meta, async () => {
    for (const [id, [nom, muscle, type]] of Object.entries({ ...EX, ...CALI_EX, ...MOBILITE_EX })) {
      // updatedAt = 0 : toute version déjà modifiée dans le cloud passe devant.
      if (!(await db.exercices.get(id))) await db.exercices.put({ id, nom, muscle, type, updatedAt: 0, dirty: 1, deleted: 0 })
    }
    for (const p of PROGS) {
      const existant = await db.programmes.get(p.id)
      const revision = revisionDe(p.id)
      if (!existant) {
        await ecrireProgramme(p, revision)
        continue
      }
      // v1 → v2 : les programmes Notion déjà installés rejoignent le planning « Upper Lower Full ».
      if (existant.planning == null) await db.programmes.put({ ...existant, planning: p.planning, ordre: p.ordre, dirty: 1 })
      // Programme revu depuis ta dernière installation et jamais modifié : on le met à jour.
      if (revision > version && (existant.updatedAt ?? 0) < POSE_PAR_L_APPLI) {
        const anciennes = await db.lignes.where('programmeId').equals(p.id).toArray()
        if (anciennes.every((l) => (l.updatedAt ?? 0) < POSE_PAR_L_APPLI)) await ecrireProgramme(p, revision, anciennes)
      }
    }
    await ecrireMeta('programmeDefautInstalle', true)
    await ecrireMeta('versionProgrammes', VERSION_PROGRAMMES)
  })
}

// ---------- Planning actif (choisi sur ce téléphone) ----------

export async function lirePlanningActif() {
  const id = await lireMeta('planningActif')
  return PLANNINGS[id] ? id : null
}

export async function choisirPlanning(id) {
  if (!PLANNINGS[id]) throw new Error('Planning inconnu.')
  await ecrireMeta('planningActif', id)
}

// Un programme est visible dans un planning s'il en fait partie, s'il est un de
// ses bonus, ou s'il n'appartient à aucun planning (tes entraînements perso).
export function programmeDuPlanning(programme, planningId) {
  const pl = PLANNINGS[planningId]
  if (!programme.planning) return true
  return programme.planning === planningId || Boolean(pl?.bonus?.includes(programme.id))
}
