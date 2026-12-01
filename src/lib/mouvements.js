// Échauffements et étirements guidés, avec leur dessin animé (voir silhouette.js).
// Chaque mouvement : nom, ce qu'il travaille, comment le faire, durée, et s'il se
// fait d'un côté puis de l'autre (le minuteur prévient à la moitié).

const debout = { tronc: 180 }

export const MOUVEMENTS = {
  // ——— Échauffement ———
  'montees-genoux': {
    nom: 'Montées de genoux', travail: 'Cœur et hanches', vue: 'profil',
    consigne: 'Sur place, monte un genou puis l’autre à hauteur de hanche. Les bras suivent, comme pour courir.',
    anim: { transition: 0.36, tenue: 0.04, poses: [
      { bras: [[-40, 45], [40, 128]], jambes: [[95, 8], [0, 0]] },
      { bras: [[40, 128], [-40, 45]], jambes: [[0, 0], [95, 8]] },
    ] },
  },
  'jumping-jacks': {
    nom: 'Jumping jacks', travail: 'Cœur, tout le corps', vue: 'face',
    consigne: 'Écarte bras et jambes en même temps, puis ramène. Sans sauter si tu préfères : un pied sur le côté à la fois.',
    anim: { transition: 0.4, tenue: 0.06, poses: [
      { bras: [[10, 6], [-10, -6]], jambes: [[3, 2], [-3, -2]] },
      { bras: [[150, 166], [-150, -166]], jambes: [[16, 14], [-16, -14]] },
    ] },
  },
  'cercles-bras': {
    nom: 'Cercles de bras', travail: 'Épaules', vue: 'profil',
    consigne: 'Bras tendus, fais de grands cercles lents vers l’arrière. À la moitié, change de sens.',
    anim: { mode: 'boucle', transition: 0.38, tenue: 0, affiche: 1, poses: [0, 90, 180, 270, 360].map((a) => ({ bras: [[a, a], [a - 6, a - 6]] })) },
  },
  'ouvertures-bras': {
    nom: 'Ouvertures de bras', travail: 'Pectoraux et haut du dos', vue: 'face',
    consigne: 'Croise les bras devant toi, puis ouvre-les grand en serrant les omoplates. Garde un rythme souple.',
    anim: { transition: 0.5, tenue: 0.12, poses: [
      { bras: [[-30, -42], [30, 42]], jambes: [[4, 2], [-4, -2]] },
      { bras: [[96, 100], [-96, -100]], jambes: [[4, 2], [-4, -2]] },
    ] },
  },
  inclinaisons: {
    nom: 'Inclinaisons sur le côté', travail: 'Flancs et dos', vue: 'face',
    consigne: 'Pieds écartés, passe un bras au-dessus de la tête et penche-toi doucement sur le côté. Alterne.',
    anim: { transition: 1.0, tenue: 0.35, poses: [
      { tronc: 163, bras: [[8, 4], [188, 128]], jambes: [[6, 4], [-6, -4]] },
      { tronc: 197, bras: [[172, 232], [352, 356]], jambes: [[6, 4], [-6, -4]] },
    ] },
  },
  'chat-vache': {
    nom: 'Chat-vache', travail: 'Colonne et dos', vue: 'profil', decor: { tapis: [-64, 72] }, zoom: 1.3,
    consigne: 'À quatre pattes, arrondis le dos en rentrant le menton, puis creuse-le en regardant devant. Lentement, avec la respiration.',
    anim: { transition: 1.1, tenue: 0.5, poses: [
      { tronc: 102, dos: 1, tete: 28, bras: [[8, 8], [8, 8]], jambes: [[0, -90], [0, -90]], pieds: [-95, -95] },
      { tronc: 102, dos: -0.8, tete: 128, bras: [[8, 8], [8, 8]], jambes: [[0, -90], [0, -90]], pieds: [-95, -95] },
    ] },
  },
  squat: {
    nom: 'Squats au poids du corps', travail: 'Cuisses et fessiers', vue: 'profil', ancre: 'cheville0', ancreX: 10,
    consigne: 'Pieds largeur d’épaules, descends les fesses en arrière comme pour t’asseoir, dos droit, puis remonte.',
    anim: { transition: 0.85, tenue: 0.2, poses: [
      { bras: [[6, 6], [2, 2]] },
      { tronc: 150, bras: [[85, 90], [80, 85]], jambes: [[80, -28], [80, -28]], pieds: [90, 90] },
    ] },
  },
  'fentes-arriere': {
    nom: 'Fentes arrière', travail: 'Cuisses et fessiers', vue: 'profil', ancre: 'cheville0', ancreX: 28,
    consigne: 'Recule une jambe et descends le genou arrière près du sol, buste droit. Remonte et alterne les jambes.',
    anim: { transition: 0.85, tenue: 0.2, poses: [
      { bras: [[4, 4], [0, 0]] },
      { bras: [[12, 12], [-8, -8]], jambes: [[80, 0], [-20, -95]], pieds: [90, -5] },
    ] },
  },
  'balancier-jambe': {
    nom: 'Balancier de jambe', travail: 'Hanches et arrière des cuisses', vue: 'profil', ancre: 'cheville1', ancreX: 0, cotes: true,
    consigne: 'En équilibre sur une jambe (une main sur un mur si besoin), balance l’autre jambe d’avant en arrière, sans forcer.',
    anim: { transition: 0.55, tenue: 0.05, poses: [
      { bras: [[-30, -20], [70, 76]], jambes: [[65, 72], [0, 0]] },
      { bras: [[30, 40], [70, 76]], jambes: [[-30, -24], [0, 0]] },
    ] },
  },
  'pont-fessier': {
    nom: 'Pont fessier', travail: 'Fessiers', vue: 'profil', ancre: 'cheville0', ancreX: 42, decor: { tapis: [-96, 74] }, zoom: 1.25, centreX: -10,
    consigne: 'Sur le dos, pieds au sol, monte les hanches en serrant les fessiers. Tiens 1 seconde en haut, puis redescends.',
    surligne: ['cuisse0'],
    anim: { transition: 0.9, tenue: [0.25, 0.7], poses: [
      { tronc: -90, tete: -90, bras: [[95, 92], [95, 92]], jambes: [[132, 14], [132, 14]], pieds: [92, 92] },
      { tronc: -58, tete: -94, bras: [[90, 90], [90, 90]], jambes: [[110, 24], [110, 24]], pieds: [92, 92] },
    ] },
  },

  // ——— Étirements ———
  'pectoraux-mur': {
    nom: 'Pectoraux au mur', travail: 'Pectoraux et avant des épaules', vue: 'profil', ancre: 'main0', ancreX: -52, decor: { mur: -60 }, cotes: true,
    consigne: 'Main posée sur un mur derrière toi, bras tendu à hauteur d’épaule. Avance doucement jusqu’à sentir l’étirement dans la poitrine.',
    surligne: ['humerus0'],
    anim: { transition: 1.2, tenue: [0.6, 2.6], poses: [
      { bras: [[-90, -90], [5, 5]] },
      { tronc: 172, bras: [[-100, -98], [8, 8]], jambes: [[14, 0], [-8, -2]] },
    ] },
  },
  'epaule-croise': {
    nom: 'Épaule, bras croisé', travail: 'Arrière de l’épaule', vue: 'face', cotes: true,
    consigne: 'Passe un bras tendu devant ta poitrine et tire-le doucement vers toi avec l’autre bras, au niveau du coude.',
    surligne: ['humerus0'],
    anim: { transition: 1.1, tenue: [0.6, 2.6], poses: [
      { bras: [[6, 4], [-6, -4]] },
      { bras: [[-86, -88], [4, 172]] },
    ] },
  },
  triceps: {
    nom: 'Triceps', travail: 'Arrière du bras', vue: 'face', cotes: true,
    consigne: 'Lève un bras, plie le coude pour poser la main dans le dos. Avec l’autre main, pousse doucement le coude vers l’arrière.',
    surligne: ['humerus0'],
    anim: { transition: 1.2, tenue: [0.6, 2.6], poses: [
      { bras: [[6, 4], [-6, -4]] },
      { bras: [[178, 340], [-200, -255]] },
    ] },
  },
  enfant: {
    nom: 'Posture de l’enfant', travail: 'Dos et épaules', vue: 'profil', decor: { tapis: [-40, 104] }, ancre: 'genou0', ancreX: 10, zoom: 1.2, centreX: 26,
    consigne: 'À genoux, les fesses sur les talons, allonge le buste vers l’avant, bras tendus au sol. Respire lentement dans le dos.',
    surligne: ['tronc'],
    anim: { transition: 1.4, tenue: [0.6, 2.6], poses: [
      { tronc: 178, jambes: [[72, -90], [72, -90]], pieds: [-92, -92], bras: [[20, 70], [20, 70]] },
      { tronc: 83, dos: 0.45, tete: 92, jambes: [[72, -90], [72, -90]], pieds: [-92, -92], bras: [[86, 88], [88, 90]] },
    ] },
  },
  quadriceps: {
    nom: 'Avant des cuisses', travail: 'Quadriceps', vue: 'profil', ancre: 'cheville1', ancreX: 0, cotes: true,
    consigne: 'Debout, attrape ta cheville et ramène le talon vers les fesses, genoux serrés. Tiens-toi à un mur si besoin.',
    surligne: ['cuisse0'],
    anim: { transition: 1.1, tenue: [0.6, 2.6], poses: [
      { bras: [[0, 0], [0, 0]] },
      { bras: [[-20, -5], [80, 86]], jambes: [[-4, -168], [0, 0]], pieds: [-120, 90] },
    ] },
  },
  ischios: {
    nom: 'Arrière des cuisses', travail: 'Ischios', vue: 'profil', decor: { tapis: [-24, 104] }, ancre: 'hanche', ancreX: -14,
    consigne: 'Au sol, jambes tendues devant toi, penche-toi en avant dos droit, mains vers les pieds. Sans à-coups.',
    surligne: ['cuisse0'],
    anim: { transition: 1.3, tenue: [0.6, 2.6], poses: [
      { tronc: 175, jambes: [[90, 90], [90, 90]], pieds: [175, 175], bras: [[15, 35], [15, 35]] },
      { tronc: 118, dos: 0.4, tete: 112, jambes: [[90, 90], [90, 90]], pieds: [175, 175], bras: [[68, 70], [66, 68]] },
    ] },
  },
  'genou-poitrine': {
    nom: 'Genou vers la poitrine', travail: 'Fessiers et bas du dos', vue: 'profil', decor: { tapis: [-96, 98] }, ancre: 'hanche', ancreX: 6, cotes: true,
    consigne: 'Sur le dos, ramène un genou vers ta poitrine avec les deux mains. L’autre jambe reste tendue au sol.',
    surligne: ['cuisse0'],
    anim: { transition: 1.2, tenue: [0.6, 2.6], poses: [
      { tronc: -90, tete: -92, jambes: [[90, 90], [90, 90]], pieds: [178, 178], bras: [[92, 92], [92, 92]] },
      { tronc: -90, tete: -100, jambes: [[198, 75], [90, 90]], pieds: [165, 178], bras: [[135, 120], [92, 92]] },
    ] },
  },
  'fente-basse': {
    nom: 'Fente basse', travail: 'Avant de la hanche', vue: 'profil', ancre: 'cheville0', ancreX: 42, decor: { tapis: [-80, 70] }, cotes: true,
    consigne: 'Un genou au sol, l’autre pied devant. Avance doucement le bassin et lève les bras : l’étirement se sent devant la hanche arrière.',
    surligne: ['cuisse1'],
    anim: { transition: 1.3, tenue: [0.6, 2.6], poses: [
      { jambes: [[88, 0], [-8, -90]], pieds: [90, -95], bras: [[40, 60], [40, 60]] },
      { tronc: 185, jambes: [[95, -12], [-30, -90]], pieds: [90, -95], bras: [[175, 178], [172, 176]] },
    ] },
  },
  sphinx: {
    nom: 'Sphinx', travail: 'Abdos et bas du dos', vue: 'profil', decor: { tapis: [-100, 100] }, ancre: 'hanche', ancreX: -4,
    consigne: 'Sur le ventre, pose les avant-bras au sol, coudes sous les épaules, et redresse doucement le buste.',
    surligne: ['tronc'],
    anim: { transition: 1.3, tenue: [0.6, 2.6], poses: [
      { tronc: 90, tete: 85, jambes: [[-90, -90], [-90, -90]], pieds: [-92, -92], bras: [[92, 92], [92, 92]] },
      { tronc: 125, tete: 165, jambes: [[-90, -90], [-90, -90]], pieds: [-92, -92], bras: [[0, 90], [0, 90]] },
    ] },
  },
}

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
