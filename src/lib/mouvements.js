// Échauffements et étirements guidés. Chaque mouvement : nom, ce qu'il travaille,
// comment le faire, s'il se fait d'un côté puis de l'autre (le minuteur prévient
// à la moitié), et la recherche YouTube pour voir une démonstration.

const m = (nom, travail, consigne, video, extra = {}) => ({ nom, travail, consigne, video, ...extra })

export const MOUVEMENTS = {
  // ——— Échauffement ———
  'montees-genoux': m('Montées de genoux', 'Cœur et hanches',
    'Sur place, monte un genou puis l’autre à hauteur de hanche. Les bras suivent, comme pour courir.', 'montées de genoux sur place échauffement'),
  'jumping-jacks': m('Jumping jacks', 'Cœur, tout le corps',
    'Écarte bras et jambes en même temps, puis ramène. Sans sauter si tu préfères : un pied sur le côté à la fois.', 'jumping jacks débutant'),
  'cercles-bras': m('Cercles de bras', 'Épaules',
    'Bras tendus sur les côtés, fais de grands cercles lents vers l’arrière. À la moitié, change de sens.', 'cercles de bras échauffement épaules'),
  'ouvertures-bras': m('Ouvertures de bras', 'Pectoraux et haut du dos',
    'Croise les bras devant toi, puis ouvre-les grand en serrant les omoplates. Garde un rythme souple.', 'ouverture des bras échauffement pectoraux'),
  inclinaisons: m('Inclinaisons sur le côté', 'Flancs et dos',
    'Pieds écartés, passe un bras au-dessus de la tête et penche-toi doucement sur le côté. Alterne.', 'inclinaison latérale debout échauffement'),
  'chat-vache': m('Chat-vache', 'Colonne et dos',
    'À quatre pattes, arrondis le dos en rentrant le menton, puis creuse-le en regardant devant. Lentement, avec la respiration.', 'exercice chat vache dos'),
  squat: m('Squats au poids du corps', 'Cuisses et fessiers',
    'Pieds largeur d’épaules, descends les fesses en arrière comme pour t’asseoir, dos droit, puis remonte.', 'squat poids du corps débutant'),
  'fentes-arriere': m('Fentes arrière', 'Cuisses et fessiers',
    'Recule une jambe et descends le genou arrière près du sol, buste droit. Remonte et alterne les jambes.', 'fente arrière poids du corps'),
  'balancier-jambe': m('Balancier de jambe', 'Hanches et arrière des cuisses',
    'En équilibre sur une jambe (une main sur un mur si besoin), balance l’autre jambe d’avant en arrière, sans forcer.', 'balancier de jambe échauffement hanche', { cotes: true }),
  'pont-fessier': m('Pont fessier', 'Fessiers',
    'Sur le dos, pieds au sol, monte les hanches en serrant les fessiers. Tiens 1 seconde en haut, puis redescends.', 'pont fessier au sol'),

  // ——— Étirements ———
  'pectoraux-mur': m('Pectoraux au mur', 'Pectoraux et avant des épaules',
    'Main posée sur un mur derrière toi, bras tendu à hauteur d’épaule. Tourne doucement le buste de l’autre côté jusqu’à sentir l’étirement dans la poitrine.', 'étirement pectoraux contre un mur', { cotes: true }),
  'epaule-croise': m('Épaule, bras croisé', 'Arrière de l’épaule',
    'Passe un bras tendu devant ta poitrine et tire-le doucement vers toi avec l’autre bras, au niveau du coude.', 'étirement épaule bras croisé', { cotes: true }),
  triceps: m('Triceps', 'Arrière du bras',
    'Lève un bras, plie le coude pour poser la main dans le dos. Avec l’autre main, pousse doucement le coude vers l’arrière.', 'étirement triceps derrière la tête', { cotes: true }),
  enfant: m('Posture de l’enfant', 'Dos et épaules',
    'À genoux, les fesses sur les talons, allonge le buste vers l’avant, bras tendus au sol. Respire lentement dans le dos.', 'posture de l’enfant étirement dos'),
  quadriceps: m('Avant des cuisses', 'Quadriceps',
    'Debout, attrape ta cheville et ramène le talon vers les fesses, genoux serrés. Tiens-toi à un mur si besoin.', 'étirement quadriceps debout', { cotes: true }),
  ischios: m('Arrière des cuisses', 'Ischios',
    'Au sol, jambes tendues devant toi, penche-toi en avant dos droit, mains vers les pieds. Sans à-coups.', 'étirement ischio jambiers assis'),
  'genou-poitrine': m('Genou vers la poitrine', 'Fessiers et bas du dos',
    'Sur le dos, ramène un genou vers ta poitrine avec les deux mains. L’autre jambe reste tendue au sol.', 'étirement genou poitrine allongé', { cotes: true }),
  'fente-basse': m('Fente basse', 'Avant de la hanche',
    'Un genou au sol, l’autre pied devant. Avance doucement le bassin et lève les bras : l’étirement se sent devant la hanche arrière.', 'étirement fléchisseurs de hanche fente basse', { cotes: true }),
  sphinx: m('Sphinx', 'Abdos et bas du dos',
    'Sur le ventre, pose les avant-bras au sol, coudes sous les épaules, et redresse doucement le buste.', 'posture du sphinx étirement'),
}

// Démonstration en vidéo : recherche YouTube (rien d'intégré, la CSP reste stricte).
export const lienVideoMouvement = (mouvement) => `https://www.youtube.com/results?search_query=${encodeURIComponent(mouvement.video ?? mouvement.nom)}`

export const mouvementParId = (id) => MOUVEMENTS[id] ?? null

// Étapes : [mouvement, durée en secondes]. Les mouvements « cotes » se font d'un côté
// puis de l'autre : la durée compte les deux côtés.
const ECHAUFFEMENT = {
  haut: [['montees-genoux', 40], ['jumping-jacks', 40], ['cercles-bras', 30], ['ouvertures-bras', 30], ['inclinaisons', 30], ['chat-vache', 30]],
  bas: [['montees-genoux', 40], ['jumping-jacks', 40], ['squat', 40], ['fentes-arriere', 40], ['balancier-jambe', 40], ['pont-fessier', 40]],
  complet: [['montees-genoux', 40], ['jumping-jacks', 40], ['cercles-bras', 30], ['ouvertures-bras', 30], ['squat', 40], ['fentes-arriere', 40]],
  tronc: [['montees-genoux', 40], ['jumping-jacks', 40], ['chat-vache', 40], ['inclinaisons', 30], ['pont-fessier', 40], ['squat', 30]],
}
const ETIREMENTS = {
  haut: [['pectoraux-mur', 60], ['epaule-croise', 60], ['triceps', 60], ['enfant', 40]],
  bas: [['quadriceps', 60], ['ischios', 40], ['genou-poitrine', 60], ['fente-basse', 60]],
  complet: [['pectoraux-mur', 60], ['quadriceps', 60], ['ischios', 40], ['enfant', 40]],
  tronc: [['sphinx', 30], ['enfant', 40], ['genou-poitrine', 60], ['ischios', 40]],
}

export const ZONES = {
  haut: 'le haut du corps',
  bas: 'le bas du corps',
  complet: 'tout le corps',
  tronc: 'les abdos',
}

const HAUT = /pec|\bdos\b|[ée]paule|triceps|biceps|bras|tirage|rowing/i
const BAS = /quadri|ischio|fess|mollet|jambe|cuisse|hanche/i
const TRONC = /abdo|oblique|gainage|ventre/i

// Zone travaillée par la séance, d'après le muscle de ses exercices.
export function zoneDeSeance(muscles = []) {
  let h = 0; let b = 0; let t = 0
  for (const m of muscles) {
    if (!m) continue
    if (TRONC.test(m)) t++
    else if (HAUT.test(m)) h++
    else if (BAS.test(m)) b++
  }
  if (h + b === 0) return t > 0 ? 'tronc' : 'complet'
  // Un exercice isolé de l'autre zone ne change pas l'échauffement ; au-delà, tout le corps.
  if (b / (h + b) < 0.2) return 'haut'
  if (h / (h + b) < 0.2) return 'bas'
  return 'complet'
}

const etapes = (liste) => liste.map(([id, duree]) => ({ id, duree, ...MOUVEMENTS[id] }))
export const routineEchauffement = (zone) => etapes(ECHAUFFEMENT[zone] ?? ECHAUFFEMENT.complet)
export const routineEtirements = (zone) => etapes(ETIREMENTS[zone] ?? ETIREMENTS.complet)
export const dureeRoutine = (routine) => routine.reduce((s, e) => s + e.duree, 0)

// Réglage : guidage proposé au début et à la fin des séances (oui par défaut).
const CLE = 'guidageActif'
export function guidageActif() {
  try { return localStorage.getItem(CLE) !== '0' } catch { return true }
}
export function activerGuidage(oui) {
  try { localStorage.setItem(CLE, oui ? '1' : '0') } catch { /* stockage indisponible */ }
}
