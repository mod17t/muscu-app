import { TECHNIQUES_CALI } from './techniquesCali'
// Démonstration de chaque exercice fourni avec l'appli : 3 points clés, l'erreur
// la plus courante, et une recherche vidéo (YouTube) pour voir le mouvement.
// Les exercices créés à la main ont seulement le lien vidéo.

export const TECHNIQUES = {
  // ---------- Pecs ----------
  'inc-halteres': {
    etapes: ['Banc incliné à 30°, omoplates serrées et collées au banc.', 'Descends les haltères sur les côtés du haut des pecs, coudes à 45° du corps.', 'Pousse en rapprochant les haltères au-dessus du haut de la poitrine.'],
    erreur: 'Banc trop incliné : ce sont alors les épaules qui travaillent.',
  },
  'dc-barre': {
    etapes: ['Allongé, yeux sous la barre, pieds bien à plat, omoplates serrées.', 'Descends la barre sur le bas des pecs en contrôlant (2 s).', 'Pousse fort, la barre remonte un peu vers les yeux.'],
    erreur: 'Rebondir sur la poitrine ou décoller les fesses du banc.',
  },
  'inc-machine': {
    etapes: ['Règle le siège : les poignées arrivent au niveau du haut des pecs.', 'Dos et omoplates collés au dossier.', 'Pousse sans verrouiller les coudes, reviens lentement.'],
    erreur: 'Hausser les épaules pendant la poussée.',
  },
  'ecartes-bas-haut': {
    etapes: ['Poulies en bas, un pas en avant, buste légèrement penché.', 'Bras presque tendus, ramène les mains vers le haut, devant le visage.', 'Serre les pecs 1 s en haut, redescends lentement.'],
    erreur: 'Plier les coudes et transformer le mouvement en développé.',
  },
  'ecartes-poitrine': {
    etapes: ['Poulies à hauteur de poitrine, un pas en avant.', 'Coudes légèrement pliés et fixes, ouvre les bras en grand.', 'Ramène les mains devant toi en serrant les pecs.'],
    erreur: 'Aller trop loin en arrière et tirer sur les épaules.',
  },
  pompes: {
    etapes: ['Mains un peu plus larges que les épaules, corps gainé en planche.', 'Descends la poitrine près du sol, coudes à 45° du corps.', 'Pousse en gardant le corps droit. Trop dur : sur les genoux.'],
    erreur: 'Laisser tomber le bassin ou relever les fesses.',
  },
  'pompes-inclinees': {
    etapes: ['Mains sur un mur, un banc ou une table stable, corps droit.', 'Descends la poitrine vers le support en 2 s, coudes à 45°.', 'Pousse. Quand 12 répétitions sont faciles, prends un support plus bas.'],
    erreur: 'Plier les hanches : le corps doit rester une planche.',
  },
  'pompes-declinees': {
    etapes: ['Pieds sur une chaise ou un lit, mains au sol un peu plus larges que les épaules.', 'Descends le haut de la poitrine vers le sol, corps bien droit.', 'Pousse fort. Plus les pieds sont hauts, plus le haut des pecs travaille.'],
    erreur: 'Laisser le bassin tomber : serre les fessiers et le ventre.',
  },
  'pompes-serrees': {
    etapes: ['Mains sous les épaules, presque collées, coudes le long du corps.', 'Descends en gardant les coudes serrés contre toi.', 'Pousse en tendant les bras : ce sont les triceps qui travaillent.'],
    erreur: 'Écarter les coudes : la poitrine reprend le travail.',
  },
  dips: {
    etapes: ['Bras tendus sur les barres, épaules basses, buste un peu penché en avant.', 'Descends jusqu’à ce que les coudes fassent 90°.', 'Pousse pour remonter. Trop facile : ajoute une ceinture lestée.'],
    erreur: 'Descendre trop bas ou hausser les épaules : ça tire sur l’avant de l’épaule.',
  },
  'pompes-negatives': {
    etapes: ['Pars en haut d’une pompe (sur les pieds ou les genoux), corps gainé.', 'Descends le plus lentement possible : compte 5 secondes.', 'Arrivée au sol, pose les genoux et remonte comme tu peux, puis recommence.'],
    erreur: 'Se laisser tomber à la fin : contrôle jusqu’au bout.',
  },
  'floor-press': {
    etapes: ['Allongée au sol, genoux pliés, un haltère dans chaque main.', 'Descends jusqu’à ce que les coudes touchent doucement le sol.', 'Pousse les haltères au-dessus de la poitrine.'],
    erreur: 'Laisser les coudes partir à 90° du corps : garde-les à 45°.',
  },

  // ---------- Dos ----------
  tractions: {
    etapes: ['Prise un peu plus large que les épaules, bras tendus.', 'Tire les coudes vers les hanches jusqu’au menton au-dessus de la barre.', 'Redescends lentement jusqu’en bas.'],
    erreur: 'Se balancer ou faire des demi-répétitions. Trop dur : avec élastique ou machine.',
  },
  'tirage-vertical': {
    etapes: ['Cuisses calées, buste légèrement penché en arrière.', 'Tire la barre vers le haut de la poitrine en abaissant les épaules.', 'Remonte lentement, bras tendus en haut.'],
    erreur: 'Tirer derrière la nuque ou se pencher très loin en arrière.',
  },
  'rowing-barre': {
    etapes: ['Buste penché à 45°, dos plat, genoux un peu pliés.', 'Tire la barre vers le nombril en serrant les omoplates.', 'Redescends en contrôlant, sans arrondir le dos.'],
    erreur: 'Arrondir le bas du dos ou se redresser à chaque répétition.',
  },
  'rowing-appuye': {
    etapes: ['Poitrine appuyée sur le banc incliné ou la machine.', 'Tire les coudes vers l’arrière en serrant les omoplates.', 'Tends les bras complètement en bas.'],
    erreur: 'Décoller la poitrine du support pour tricher.',
  },
  'rowing-poulie': {
    etapes: ['Assis, pieds calés, dos droit, légère flexion des genoux.', 'Tire la poignée vers le nombril, coudes près du corps.', 'Laisse revenir lentement en étirant le dos.'],
    erreur: 'Balancer le buste d’avant en arrière.',
  },
  'rowing-un-bras': {
    etapes: ['Une main et un genou sur un banc (ou main sur la cuisse, buste penché).', 'Tire l’haltère vers la hanche, coude près du corps.', 'Redescends bras tendu, sans tourner le buste.'],
    erreur: 'Tourner les épaules pour monter plus lourd.',
  },
  'rowing-penche-halteres': {
    etapes: ['Debout, genoux un peu pliés, buste penché à 45°, dos plat.', 'Tire les deux haltères vers les hanches en serrant les omoplates.', 'Redescends lentement, bras tendus.'],
    erreur: 'Arrondir le dos : regarde le sol un peu devant toi.',
  },
  'rowing-table': {
    etapes: ['Allongé sous une table solide, mains sur le bord, corps droit.', 'Tire la poitrine vers la table en serrant les omoplates.', 'Redescends lentement. Plus facile : genoux pliés.'],
    erreur: 'Utiliser une table qui bouge : vérifie qu’elle est bien stable.',
  },

  // ---------- Épaules ----------
  'elev-lat-poulie': {
    etapes: ['Poulie en bas, de côté, poignée dans la main opposée.', 'Monte le bras sur le côté jusqu’à l’épaule, coude légèrement plié.', 'Redescends lentement (2 s).'],
    erreur: 'Hausser l’épaule vers l’oreille.',
  },
  'elev-lat-halteres': {
    etapes: ['Debout, légère flexion des genoux, haltères le long du corps.', 'Monte les bras sur les côtés jusqu’à hauteur d’épaules.', 'Redescends lentement, sans élan.'],
    erreur: 'Prendre trop lourd et balancer le buste.',
  },
  'face-pull': {
    etapes: ['Poulie à hauteur du visage, corde en main, pouces vers toi.', 'Tire la corde vers le front en écartant les mains.', 'Tiens 1 s, coudes hauts, puis reviens lentement.'],
    erreur: 'Tirer avec le dos en se penchant en arrière.',
  },
  'dev-epaules-machine': {
    etapes: ['Siège réglé : poignées au niveau des épaules.', 'Pousse vers le haut sans verrouiller les coudes.', 'Redescends jusqu’au niveau des oreilles.'],
    erreur: 'Cambrer fort le bas du dos.',
  },
  'dev-epaules-halteres': {
    etapes: ['Debout ou assise, haltères à hauteur des épaules, abdos serrés.', 'Pousse au-dessus de la tête en rapprochant les haltères.', 'Redescends lentement jusqu’aux oreilles.'],
    erreur: 'Cambrer le dos : serre les fessiers et le ventre.',
  },
  'pompes-piquees': {
    etapes: ['Position de pompe, fesses hautes : le corps fait un V à l’envers.', 'Descends la tête vers le sol entre les mains.', 'Pousse pour revenir. Les épaules font le travail.'],
    erreur: 'Descendre la poitrine au lieu de la tête.',
  },

  // ---------- Bras ----------
  'ext-tri-tete': {
    etapes: ['Haltère ou corde tenu à deux mains au-dessus de la tête.', 'Descends derrière la tête en gardant les coudes serrés et fixes.', 'Remonte en tendant les bras.'],
    erreur: 'Écarter les coudes vers l’extérieur.',
  },
  'ext-tri-poulie': {
    etapes: ['Face à la poulie haute, coudes collés au corps.', 'Pousse vers le bas jusqu’aux bras tendus.', 'Remonte jusqu’à 90° sans bouger les coudes.'],
    erreur: 'Avancer les coudes et pousser avec les épaules.',
  },
  'dips-chaise': {
    etapes: ['Mains sur deux chaises stables (ou une seule derrière toi), jambes devant.', 'Descends en pliant les coudes jusqu’à 90°.', 'Pousse pour remonter. Plus facile : genoux pliés.'],
    erreur: 'Descendre trop bas et forcer sur les épaules.',
  },
  'curl-incline': {
    etapes: ['Banc incliné à 45°, bras pendants derrière le corps.', 'Monte les haltères en tournant les paumes vers le haut.', 'Redescends lentement jusqu’en bas.'],
    erreur: 'Avancer les coudes en montant.',
  },
  'curl-ez': {
    etapes: ['Debout, barre EZ en main, coudes collés au corps.', 'Monte la barre vers les épaules en serrant les biceps.', 'Redescends en 2 s.'],
    erreur: 'Balancer le buste pour monter la barre.',
  },
  'barre-front': {
    etapes: ['Allongé sur un banc plat, barre EZ tenue au-dessus des yeux, bras légèrement inclinés vers la tête.', 'Plie seulement les coudes pour descendre la barre vers le front (ou juste derrière la tête).', 'Tends les bras sans bouger les coudes.'],
    erreur: 'Écarter les coudes ou les faire avancer : ils restent fixes et serrés.',
  },
  'curl-poulie': {
    etapes: ['Face à la poulie basse, barre droite ou corde, coudes collés au corps.', 'Monte en serrant les biceps : la poulie garde la tension tout le long.', 'Redescends lentement jusqu’aux bras tendus.'],
    erreur: 'Reculer le buste pour tirer : reste droit.',
  },
  'curl-marteau': {
    etapes: ['Haltères tenus comme des marteaux, paumes face au corps.', 'Monte en gardant les coudes fixes.', 'Redescends lentement.'],
    erreur: 'Monter trop vite avec l’élan du dos.',
  },
  'curl-halteres': {
    etapes: ['Debout, haltères le long du corps, paumes vers l’avant.', 'Plie les coudes pour monter les haltères vers les épaules.', 'Redescends lentement, coudes collés au corps.'],
    erreur: 'Balancer le dos : prends plus léger.',
  },

  // ---------- Jambes ----------
  squat: {
    etapes: ['Barre sur le haut du dos, pieds largeur d’épaules, pointes un peu ouvertes.', 'Descends en poussant les fesses en arrière, genoux dans l’axe des pieds.', 'Remonte en poussant dans tout le pied, dos droit.'],
    erreur: 'Genoux qui rentrent vers l’intérieur ou talons qui décollent.',
  },
  'squat-gobelet': {
    etapes: ['Un haltère tenu contre la poitrine, pieds largeur d’épaules.', 'Descends entre tes jambes, buste droit, coudes entre les genoux.', 'Remonte en poussant dans les talons.'],
    erreur: 'Pencher le buste en avant : regarde devant toi.',
  },
  'squat-sumo-haltere': {
    etapes: ['Pieds très écartés, pointes vers l’extérieur, haltère tenu entre les jambes.', 'Descends droit vers le bas, genoux qui suivent les pieds.', 'Remonte en serrant les fessiers.'],
    erreur: 'Laisser les genoux rentrer vers l’intérieur.',
  },
  'squat-pdc': {
    etapes: ['Pieds largeur d’épaules, bras devant pour l’équilibre.', 'Descends en 3 secondes, cuisses au moins parallèles au sol.', 'Remonte plus vite, en poussant dans les talons.'],
    erreur: 'Aller trop vite : la lenteur remplace la charge.',
  },
  presse: {
    etapes: ['Pieds largeur d’épaules au milieu du plateau, dos bien collé.', 'Descends jusqu’à 90° aux genoux, sans décoller le bas du dos.', 'Pousse sans verrouiller les genoux en haut.'],
    erreur: 'Descendre si bas que les fesses décollent du siège.',
  },
  'sdt-roumain': {
    etapes: ['Debout, barre contre les cuisses, genoux légèrement pliés.', 'Pousse les fesses en arrière, la barre glisse le long des jambes.', 'Remonte en serrant les fessiers quand tu sens l’étirement.'],
    erreur: 'Arrondir le dos : il reste plat du début à la fin.',
  },
  'sdt-roumain-halteres': {
    etapes: ['Debout, haltères devant les cuisses, genoux légèrement pliés.', 'Pousse les fesses en arrière en gardant le dos plat.', 'Descends jusqu’aux genoux ou un peu plus bas, puis remonte en serrant les fessiers.'],
    erreur: 'Plier les genoux comme un squat : c’est la hanche qui bouge.',
  },
  'fentes-bulgares': {
    etapes: ['Pied arrière posé sur un banc ou une chaise, pied avant loin devant.', 'Descends droit vers le bas, genou avant au-dessus du pied.', 'Remonte en poussant dans le talon avant.'],
    erreur: 'Pied avant trop près du banc : le genou part trop en avant.',
  },
  'fentes-arriere': {
    etapes: ['Debout, haltères en main (ou sans poids au début).', 'Fais un grand pas en arrière, descends le genou arrière près du sol.', 'Reviens en poussant sur la jambe avant.'],
    erreur: 'Buste qui bascule en avant : reste droite.',
  },
  'step-up': {
    etapes: ['Face à un banc stable, un pied posé dessus en entier.', 'Monte en poussant sur la jambe du haut, sans t’aider de l’autre.', 'Redescends lentement.'],
    erreur: 'Pousser avec le pied qui est au sol.',
  },
  'leg-curl': {
    etapes: ['Règle la machine : genoux alignés avec l’axe.', 'Plie les jambes en ramenant les talons sous le siège.', 'Reviens lentement sans laisser tomber la charge.'],
    erreur: 'Décoller les hanches du siège.',
  },
  'leg-ext': {
    etapes: ['Dos collé au dossier, rouleau sur le bas des tibias.', 'Tends les jambes et serre les cuisses 1 s en haut.', 'Redescends en 2 s.'],
    erreur: 'Lancer la charge avec l’élan.',
  },
  'mollets-debout': {
    etapes: ['Pointes de pieds sur une marche, talons dans le vide.', 'Monte sur la pointe le plus haut possible, tiens 1 s.', 'Descends les talons sous la marche pour étirer.'],
    erreur: 'Faire des petits rebonds rapides.',
  },

  // ---------- Fessiers ----------
  'hip-thrust': {
    etapes: ['Haut du dos sur un banc, barre (avec mousse) sur les hanches.', 'Pousse les hanches vers le haut jusqu’à ce que le corps soit droit.', 'Serre fort les fessiers 1 s, puis redescends.'],
    erreur: 'Cambrer le bas du dos en haut : regarde devant toi, menton rentré.',
  },
  'pont-fessier-haltere': {
    etapes: ['Allongée au sol, genoux pliés, haltère posé sur les hanches.', 'Pousse dans les talons et monte les hanches.', 'Serre les fessiers 2 s en haut, redescends lentement.'],
    erreur: 'Pousser avec le dos : ce sont les fessiers qui montent les hanches.',
  },
  'pont-fessier-1j': {
    etapes: ['Allongé au sol, un pied posé, l’autre jambe tendue en l’air.', 'Monte les hanches en poussant dans le talon au sol.', 'Tiens 1 s en haut, garde le bassin bien à plat.'],
    erreur: 'Laisser le bassin pencher d’un côté.',
  },
  'abduction-sol': {
    etapes: ['Allongée sur le côté, jambes tendues l’une sur l’autre, tête posée sur le bras.', 'Monte la jambe du dessus d’environ 40 cm, pointe de pied vers l’avant.', 'Redescends lentement sans poser la jambe. Plus dur : un petit haltère posé sur la cuisse.'],
    erreur: 'Basculer le bassin en arrière ou tourner la pointe de pied vers le plafond.',
  },
  'kickback-sol': {
    etapes: ['À quatre pattes, mains sous les épaules, genoux sous les hanches.', 'Pousse une jambe vers l’arrière et vers le haut, genou plié à 90°, comme pour pousser le plafond avec le talon.', 'Serre 1 s en haut, redescends sans poser le genou.'],
    erreur: 'Cambrer le bas du dos pour monter plus haut : garde le ventre serré.',
  },
  'frog-pump': {
    etapes: ['Allongée sur le dos, plantes des pieds collées, genoux ouverts vers l’extérieur.', 'Monte les hanches en serrant fort les fessiers.', 'Redescends sans poser complètement, et enchaîne vite.'],
    erreur: 'Pousser avec le bas du dos : le mouvement est petit, ce sont les fessiers qui montent.',
  },
  'fentes-laterales': {
    etapes: ['Debout, pieds serrés, haltère tenu contre la poitrine.', 'Fais un grand pas sur le côté et descends sur cette jambe, l’autre reste tendue.', 'Pousse dans le talon pour revenir au centre.'],
    erreur: 'Laisser le genou rentrer vers l’intérieur : il suit la pointe du pied.',
  },
  'oiseau-halteres': {
    etapes: ['Buste penché vers l’avant, dos plat, haltères légers sous la poitrine.', 'Ouvre les bras sur les côtés, coudes légèrement pliés, en serrant les omoplates.', 'Redescends lentement.'],
    erreur: 'Prendre trop lourd et donner de l’élan avec le dos.',
  },
  'pullover-sol': {
    etapes: ['Allongée au sol, genoux pliés, un haltère tenu à deux mains au-dessus de la poitrine.', 'Descends l’haltère derrière la tête, bras presque tendus, jusqu’à frôler le sol.', 'Ramène-le au-dessus de la poitrine en gardant le bas du dos collé au sol.'],
    erreur: 'Plier les coudes : le mouvement devient un exercice de triceps.',
  },
  abduction: {
    etapes: ['Assise, dos droit ou légèrement penché en avant.', 'Écarte les jambes en poussant avec l’extérieur des cuisses.', 'Reviens lentement sans laisser claquer la charge.'],
    erreur: 'Aller trop vite et utiliser l’élan.',
  },
  'kickback-poulie': {
    etapes: ['Sangle à la cheville, mains sur la machine, buste penché.', 'Pousse la jambe vers l’arrière en serrant le fessier.', 'Reviens lentement sans toucher la pile.'],
    erreur: 'Cambrer le dos pour monter la jambe plus haut.',
  },

  // ---------- Abdos ----------
  gainage: {
    etapes: ['Sur les avant-bras et les pointes de pieds, coudes sous les épaules.', 'Serre les fessiers et le ventre, corps bien droit.', 'Respire calmement pendant tout le temps.'],
    erreur: 'Fesses trop hautes ou bassin qui tombe.',
  },
  'gainage-lat': {
    etapes: ['Sur un avant-bras, coude sous l’épaule, jambes l’une sur l’autre.', 'Monte les hanches : le corps forme une ligne droite.', 'Tiens sans laisser descendre la hanche. Plus facile : genoux au sol.'],
    erreur: 'Laisser les hanches partir en arrière.',
  },
  'dead-bug': {
    etapes: ['Allongé sur le dos, bras vers le plafond, genoux pliés à 90°.', 'Descends un bras et la jambe opposée en gardant le bas du dos collé au sol.', 'Reviens et change de côté, lentement.'],
    erreur: 'Le bas du dos qui décolle : descends moins loin.',
  },
  'releves-jambes': {
    etapes: ['Suspendu à la barre, corps immobile.', 'Monte les genoux (ou les jambes tendues) vers la poitrine en enroulant le bassin.', 'Redescends lentement sans te balancer.'],
    erreur: 'Se balancer pour monter les jambes.',
  },
  'crunch-poulie': {
    etapes: ['À genoux face à la poulie haute, corde derrière la tête.', 'Enroule le dos pour amener les coudes vers les cuisses.', 'Reviens lentement en gardant les hanches fixes.'],
    erreur: 'Tirer avec les bras au lieu d’enrouler le ventre.',
  },
  'crunch-leste': {
    etapes: ['Allongé sur le dos, genoux pliés, un disque ou un haltère tenu contre la poitrine.', 'Enroule le haut du dos pour décoller les épaules, souffle en montant.', 'Redescends lentement sans reposer complètement la tête.'],
    erreur: 'Tirer sur la nuque ou monter avec l’élan : le bas du dos reste au sol.',
  },
  pallof: {
    etapes: ['De côté par rapport à la poulie (à hauteur de poitrine), poignée tenue à deux mains contre le sternum.', 'Pousse les bras droit devant toi sans laisser la poulie te faire tourner.', 'Tiens 2 s, ramène les mains, puis change de côté.'],
    erreur: 'Laisser le buste pivoter : tout le travail est de résister à la rotation.',
  },
  'roue-abdos': {
    etapes: ['À genoux, mains sur la roue sous les épaules, dos rond.', 'Roule vers l’avant aussi loin que tu peux sans creuser le dos.', 'Reviens en contractant les abdos.'],
    erreur: 'Creuser le bas du dos : réduis l’amplitude.',
  },

  // ---------- Cardio ----------
  'tapis-marche': {
    etapes: ['Tapis incliné entre 5 et 10 %, vitesse de marche rapide (5 à 6 km/h).', 'Ne te tiens pas aux barres, bras qui balancent.', 'Tu dois pouvoir parler mais avoir un peu chaud.'],
    erreur: 'S’accrocher aux poignées : ça enlève l’effort.',
    video: 'marche inclinée tapis de course',
  },
  'tapis-cardio': {
    etapes: ['Marche inclinée ou course lente, à ton rythme.', 'Effort modéré : tu peux encore parler.', 'Termine par 2 min de marche lente.'],
    erreur: 'Partir trop vite et s’arrêter au bout de 3 min.',
    video: 'cardio tapis de course débutant',
  },
  burpees: {
    etapes: ['Debout, accroupis-toi et pose les mains au sol.', 'Saute les pieds en arrière en planche, puis ramène-les.', 'Relève-toi en sautant. Plus facile : sans saut, en marchant les pieds.'],
    erreur: 'Laisser le bassin tomber en position de planche.',
  },
  'dc-halteres': {
    etapes: ['Allongé sur le banc, pieds au sol, omoplates serrées et basses.', 'Descends les haltères sur les côtés de la poitrine, coudes à 45° du corps.', 'Pousse vers le haut en rapprochant un peu les haltères, sans les cogner.'],
    erreur: 'Coudes ouverts à 90° : ça charge les épaules.',
    video: 'dumbbell bench press form',
  },
  'tirage-vertical-neutre': {
    etapes: ['Poignée prise neutre (paumes face à face), cuisses bloquées sous les boudins.', 'Buste un peu penché en arrière, tire la poignée vers le haut de la poitrine.', 'Remonte lentement jusqu’aux bras tendus, épaules hautes en fin de mouvement.'],
    erreur: 'Tirer avec les bras en se balançant : pense « coudes vers les poches ».',
    video: 'neutral grip lat pulldown',
  },
  superman: {
    etapes: ['Allongée sur le ventre, bras tendus devant toi.', 'Décolle en même temps bras, poitrine et jambes de quelques centimètres.', 'Tiens 2 secondes en haut, regard vers le sol, puis redescends doucement.'],
    erreur: 'Lever la tête vers le haut et se tordre le cou.',
  },
  'ytw-sol': {
    etapes: ['Allongée sur le ventre, front sur une serviette.', 'Bras en Y, décolle-les du sol en serrant les omoplates, puis redescends.', 'Même chose bras en T (sur les côtés), puis en W (coudes pliés). 8 de chaque.'],
    erreur: 'Monter les épaules vers les oreilles : garde-les basses.',
  },
  'dips-lit': {
    etapes: ['Dos au lit (ou à une chaise calée contre le mur), mains au bord, doigts vers l’avant.', 'Genoux pliés pour commencer, plie les coudes vers l’arrière jusqu’à 90°.', 'Pousse pour remonter. Plus dur : jambes plus tendues.'],
    erreur: 'Écarter les coudes sur les côtés ou descendre trop bas.',
  },
  'fentes-arriere-pdc': {
    etapes: ['Debout, pieds largeur de hanches, mains sur les hanches.', 'Fais un grand pas en arrière et descends le genou arrière près du sol.', 'Pousse sur le talon de devant pour revenir. Alterne ou fais une jambe puis l’autre.'],
    erreur: 'Genou avant qui rentre vers l’intérieur.',
  },
  ...TECHNIQUES_CALI,
}

export const techniqueDe = (exerciceId) => TECHNIQUES[exerciceId] ?? null

// Recherche vidéo de démonstration (ouvre YouTube dans le navigateur).
export function lienVideo(exercice) {
  const t = TECHNIQUES[exercice.id]?.video ?? `${exercice.nom.replace(/\(.*?\)/g, '').trim()} exercice technique`
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(t)}`
}
