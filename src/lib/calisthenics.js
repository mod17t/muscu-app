// Route calisthenics : du débutant aux skills les plus impressionnants.
// - Bloquée tant qu'il n'y a pas 4 semaines avec au moins 2 séances terminées (choix validé).
// - Un palier est acquis s'il a été validé par un test, ou si une séance le montre
//   (ex. 3 séries de 8 tractions ou plus dans la même séance). Un palier acquis valide
//   aussi les précédents de sa branche : la route démarre donc au niveau réel.
// - « Séance du jour » : les paliers en cours, travaillés comme une séance normale.
// Séances de mobilité : hors planning, sans matériel, à faire dans sa chambre.

// ---------- Exercices ajoutés au catalogue (nom, muscle, type) ----------
export const CALI_EX = {
  'cali-suspension': ['Suspension active à la barre', 'Dos', 'duree'],
  'cali-australiennes': ['Tractions australiennes (rowing inversé)', 'Dos', 'corps'],
  'cali-tractions-negatives': ['Tractions négatives (descente 5 s)', 'Dos', 'corps'],
  'cali-tractions-explosives': ['Tractions explosives (poitrine à la barre)', 'Dos', 'corps'],
  'cali-tractions-archer': ['Tractions archer', 'Dos', 'corps'],
  'cali-muscle-up': ['Muscle-up', 'Dos', 'corps'],
  'cali-traction-un-bras': ['Traction à un bras', 'Dos', 'corps'],
  'cali-pompes-diamant': ['Pompes diamant', 'Triceps', 'corps'],
  'cali-pompes-archer': ['Pompes archer', 'Pecs', 'corps'],
  'cali-pompe-un-bras': ['Pompe à un bras', 'Pecs', 'corps'],
  'cali-hollow': ['Hollow body (position creuse)', 'Abdos', 'duree'],
  'cali-releves-genoux': ['Relevés de genoux suspendu', 'Abdos', 'corps'],
  'cali-l-sit-groupe': ['L-sit groupé', 'Abdos', 'duree'],
  'cali-l-sit': ['L-sit', 'Abdos', 'duree'],
  'cali-toes-to-bar': ['Relevés de jambes tendues jusqu’à la barre', 'Abdos', 'corps'],
  'cali-dragon-flag': ['Dragon flag', 'Abdos', 'corps'],
  'cali-drapeau': ['Drapeau humain', 'Obliques', 'duree'],
  'cali-pike-sureleves': ['Pompes piquées pieds surélevés', 'Épaules', 'corps'],
  'cali-equilibre-mur': ['Équilibre ventre face au mur', 'Épaules', 'duree'],
  'cali-hspu-mur': ['Pompes en équilibre contre le mur', 'Épaules', 'corps'],
  'cali-equilibre-libre': ['Équilibre sur les mains', 'Épaules', 'duree'],
  'cali-fl-groupe': ['Front lever groupé', 'Dos', 'duree'],
  'cali-fl-groupe-avance': ['Front lever groupé avancé', 'Dos', 'duree'],
  'cali-fl-une-jambe': ['Front lever une jambe', 'Dos', 'duree'],
  'cali-front-lever': ['Front lever', 'Dos', 'duree'],
  'cali-planche-lean': ['Planche lean (penché en avant)', 'Épaules', 'duree'],
  'cali-planche-groupee': ['Planche groupée', 'Épaules', 'duree'],
  'cali-planche-groupee-avancee': ['Planche groupée avancée', 'Épaules', 'duree'],
  'cali-planche-ecartee': ['Planche jambes écartées', 'Épaules', 'duree'],
  'cali-bulgares': ['Fentes bulgares au poids du corps', 'Quadriceps', 'corps'],
  'cali-nordic': ['Nordic curl (descente lente)', 'Ischios', 'corps'],
  'cali-pistol-assiste': ['Pistol squat assisté', 'Quadriceps', 'corps'],
  'cali-pistol': ['Pistol squat', 'Quadriceps', 'corps'],
  'cali-shrimp': ['Shrimp squat', 'Quadriceps', 'corps'],
}

export const MOBILITE_EX = {
  'mob-chat-vache': ['Chat-vache', 'Mobilité', 'duree'],
  'mob-90-90': ['Rotations de hanches 90/90', 'Mobilité', 'duree'],
  'mob-pigeon': ['Pigeon au sol', 'Mobilité', 'duree'],
  'mob-fente-basse': ['Fente basse (avant de la hanche)', 'Mobilité', 'duree'],
  'mob-fente-rotation': ['Fente avec rotation du buste', 'Mobilité', 'duree'],
  'mob-squat-profond': ['Squat profond tenu', 'Mobilité', 'duree'],
  'mob-papillon': ['Papillon (intérieur des cuisses)', 'Mobilité', 'duree'],
  'mob-cobra': ['Cobra', 'Mobilité', 'duree'],
  'mob-enfant': ['Posture de l’enfant', 'Mobilité', 'duree'],
  'mob-livre-ouvert': ['Livre ouvert (rotation du haut du dos)', 'Mobilité', 'duree'],
  'mob-glisses-mur': ['Glissés de bras contre le mur', 'Mobilité', 'duree'],
  'mob-serviette': ['Passages d’épaules avec une serviette', 'Mobilité', 'duree'],
  'mob-ischios': ['Arrière des cuisses allongé', 'Mobilité', 'duree'],
  'mob-chevilles': ['Chevilles : genou vers le mur', 'Mobilité', 'duree'],
  'mob-cou': ['Mobilité douce du cou', 'Mobilité', 'duree'],
}

// ---------- Route ----------
export const BRANCHES = [
  { id: 'tirage', nom: 'Tirage', but: 'Vers le muscle-up et la traction à un bras' },
  { id: 'poussee', nom: 'Poussée', but: 'Vers la pompe à un bras' },
  { id: 'gainage', nom: 'Gainage', but: 'Vers le dragon flag et le drapeau humain' },
  { id: 'equilibre', nom: 'Équilibre', but: 'Vers l’équilibre libre sur les mains' },
  { id: 'front-lever', nom: 'Front lever', but: 'Corps à l’horizontale sous la barre' },
  { id: 'planche', nom: 'Planche', but: 'Corps à l’horizontale sur les mains' },
  { id: 'jambes', nom: 'Jambes', but: 'Vers le pistol squat et le shrimp squat' },
]

// p(id, branche, nom, exercice, séries, cible, type, { prerequis, skill, parCote })
// type : 'reps' (répétitions) ou 'duree' (secondes).
const p = (id, branche, nom, ex, series, cible, type = 'reps', o = {}) => ({ id, branche, nom, ex, series, cible, type, prerequis: [], skill: false, parCote: false, ...o })

export const PALIERS = [
  p('tirage-1', 'tirage', 'Suspension active', 'cali-suspension', 3, 30, 'duree'),
  p('tirage-2', 'tirage', 'Tractions australiennes', 'cali-australiennes', 3, 12),
  p('tirage-3', 'tirage', 'Tractions négatives', 'cali-tractions-negatives', 3, 5),
  p('tirage-4', 'tirage', 'Premières tractions', 'tractions', 3, 5),
  p('tirage-5', 'tirage', 'Tractions solides', 'tractions', 3, 10),
  p('tirage-6', 'tirage', 'Tractions explosives', 'cali-tractions-explosives', 3, 5),
  p('tirage-7', 'tirage', 'Tractions archer', 'cali-tractions-archer', 3, 4, 'reps', { parCote: true }),
  p('tirage-8', 'tirage', 'Muscle-up', 'cali-muscle-up', 1, 1, 'reps', { skill: true, prerequis: ['poussee-4'] }),
  p('tirage-9', 'tirage', 'Traction à un bras', 'cali-traction-un-bras', 1, 1, 'reps', { skill: true, parCote: true, prerequis: ['tirage-7'] }),

  p('poussee-1', 'poussee', 'Pompes inclinées', 'pompes-inclinees', 3, 12),
  p('poussee-2', 'poussee', 'Pompes', 'pompes', 3, 10),
  p('poussee-3', 'poussee', 'Pompes en série', 'pompes', 3, 20),
  p('poussee-4', 'poussee', 'Dips', 'dips', 3, 10),
  p('poussee-5', 'poussee', 'Pompes diamant', 'cali-pompes-diamant', 3, 12),
  p('poussee-6', 'poussee', 'Dips en série', 'dips', 3, 20),
  p('poussee-7', 'poussee', 'Pompes archer', 'cali-pompes-archer', 3, 6, 'reps', { parCote: true }),
  p('poussee-8', 'poussee', 'Pompe à un bras', 'cali-pompe-un-bras', 3, 3, 'reps', { skill: true, parCote: true, prerequis: ['gainage-2'] }),

  p('gainage-1', 'gainage', 'Gainage', 'gainage', 3, 45, 'duree'),
  p('gainage-2', 'gainage', 'Position creuse', 'cali-hollow', 3, 30, 'duree'),
  p('gainage-3', 'gainage', 'Relevés de genoux suspendu', 'cali-releves-genoux', 3, 12, 'reps', { prerequis: ['tirage-1'] }),
  p('gainage-4', 'gainage', 'L-sit groupé', 'cali-l-sit-groupe', 3, 15, 'duree'),
  p('gainage-5', 'gainage', 'L-sit', 'cali-l-sit', 3, 15, 'duree'),
  p('gainage-6', 'gainage', 'Jambes tendues jusqu’à la barre', 'cali-toes-to-bar', 3, 8, 'reps', { prerequis: ['tirage-4'] }),
  p('gainage-7', 'gainage', 'Dragon flag', 'cali-dragon-flag', 3, 5, 'reps', { skill: true }),
  p('gainage-8', 'gainage', 'Drapeau humain', 'cali-drapeau', 1, 5, 'duree', { skill: true, prerequis: ['tirage-5'] }),

  p('equilibre-1', 'equilibre', 'Pompes piquées', 'pompes-piquees', 3, 10),
  p('equilibre-2', 'equilibre', 'Pompes piquées pieds surélevés', 'cali-pike-sureleves', 3, 8),
  p('equilibre-3', 'equilibre', 'Équilibre face au mur', 'cali-equilibre-mur', 3, 30, 'duree'),
  p('equilibre-4', 'equilibre', 'Équilibre au mur tenu', 'cali-equilibre-mur', 3, 45, 'duree'),
  p('equilibre-5', 'equilibre', 'Pompes en équilibre au mur', 'cali-hspu-mur', 3, 5),
  p('equilibre-6', 'equilibre', 'Premiers équilibres libres', 'cali-equilibre-libre', 3, 10, 'duree'),
  p('equilibre-7', 'equilibre', 'Équilibre libre 30 s', 'cali-equilibre-libre', 1, 30, 'duree', { skill: true }),

  p('front-lever-1', 'front-lever', 'Front lever groupé', 'cali-fl-groupe', 3, 10, 'duree', { prerequis: ['tirage-5', 'gainage-2'] }),
  p('front-lever-2', 'front-lever', 'Front lever groupé avancé', 'cali-fl-groupe-avance', 3, 10, 'duree'),
  p('front-lever-3', 'front-lever', 'Front lever une jambe', 'cali-fl-une-jambe', 3, 8, 'duree'),
  p('front-lever-4', 'front-lever', 'Front lever', 'cali-front-lever', 1, 5, 'duree', { skill: true }),

  p('planche-1', 'planche', 'Planche lean', 'cali-planche-lean', 3, 20, 'duree', { prerequis: ['poussee-3', 'gainage-2'] }),
  p('planche-2', 'planche', 'Planche groupée', 'cali-planche-groupee', 3, 10, 'duree'),
  p('planche-3', 'planche', 'Planche groupée avancée', 'cali-planche-groupee-avancee', 3, 8, 'duree'),
  p('planche-4', 'planche', 'Planche jambes écartées', 'cali-planche-ecartee', 1, 5, 'duree', { skill: true }),

  p('jambes-1', 'jambes', 'Squats', 'squat-pdc', 3, 20),
  p('jambes-2', 'jambes', 'Fentes bulgares', 'cali-bulgares', 3, 10, 'reps', { parCote: true }),
  p('jambes-3', 'jambes', 'Nordic curl', 'cali-nordic', 3, 5),
  p('jambes-4', 'jambes', 'Pistol squat assisté', 'cali-pistol-assiste', 3, 6, 'reps', { parCote: true }),
  p('jambes-5', 'jambes', 'Pistol squat', 'cali-pistol', 3, 5, 'reps', { skill: true, parCote: true }),
  p('jambes-6', 'jambes', 'Shrimp squat', 'cali-shrimp', 3, 5, 'reps', { skill: true, parCote: true }),
]
export const PALIER_PAR_ID = new Map(PALIERS.map((x) => [x.id, x]))
export const paliersDe = (brancheId) => PALIERS.filter((x) => x.branche === brancheId)
export const SKILLS = PALIERS.filter((x) => x.skill)

const secondes = (n) => (n < 60 ? `${n} s` : n % 60 ? `${Math.floor(n / 60)} min ${n % 60} s` : `${n / 60} min`)

export function texteObjectif(pl) {
  const cote = pl.parCote ? ' par côté' : ''
  const valeur = pl.type === 'duree' ? secondes(pl.cible) : pl.series > 1 ? String(pl.cible) : `${pl.cible} répétition${pl.cible > 1 ? 's' : ''}`
  return pl.series > 1 ? `${pl.series} × ${valeur}${cote}` : `${valeur}${cote}`
}

// Test d'un palier : ses séries à la cible, lancé comme une séance normale.
export function planTest(pl) {
  const cote = pl.parCote ? ' / côté' : ''
  return [{ exerciceId: pl.ex, seriesCibles: pl.series, repsCibles: `${pl.type === 'duree' ? `${pl.cible} s` : pl.cible}${cote}`, reposSecondes: 120 }]
}

// ---------- Déblocage : 4 semaines avec au moins 2 séances terminées ----------
export const SEMAINES_REQUISES = 4
export const SEANCES_PAR_SEMAINE = 2

export function lundiDe(dateIso) {
  const [a, m, j] = dateIso.split('-').map(Number)
  const d = new Date(Date.UTC(a, m - 1, j))
  const decalage = (d.getUTCDay() + 6) % 7
  d.setUTCDate(d.getUTCDate() - decalage)
  return d.toISOString().slice(0, 10)
}

// seances : toutes les séances (vivantes). Retourne les semaines (lundi) et leur nombre de séances.
export function semainesEntrainement(seances) {
  const parSemaine = new Map()
  for (const s of seances) {
    if (s.deleted || !s.fin || !s.date) continue
    const l = lundiDe(s.date)
    parSemaine.set(l, (parSemaine.get(l) ?? 0) + 1)
  }
  const semaines = [...parSemaine.entries()].map(([lundi, n]) => ({ lundi, n, valide: n >= SEANCES_PAR_SEMAINE })).sort((a, b) => a.lundi.localeCompare(b.lundi))
  return { semaines, valides: semaines.filter((s) => s.valide).length }
}

// ---------- Paliers acquis ----------
// Un palier est montré par une séance si, dans une même séance, il y a au moins
// « séries » séries de son exercice à la cible (répétitions ou secondes).
export function paliersMontres(series) {
  const parSeanceEx = new Map()
  for (const s of series) {
    if (s.deleted) continue
    const k = `${s.seanceId}|${s.exerciceId}`
    if (!parSeanceEx.has(k)) parSeanceEx.set(k, [])
    parSeanceEx.get(k).push(s)
  }
  const montres = new Set()
  for (const pl of PALIERS) {
    for (const [k, liste] of parSeanceEx) {
      if (!k.endsWith(`|${pl.ex}`)) continue
      const ok = liste.filter((s) => (pl.type === 'duree' ? (s.dureeS ?? 0) >= pl.cible : (s.reps ?? 0) >= pl.cible)).length
      if (ok >= pl.series) { montres.add(pl.id); break }
    }
  }
  return montres
}

// valides : identifiants validés par un test. Retourne l'état de chaque palier.
export function etatRoute({ seances = [], series = [], valides = new Set() }) {
  const { semaines, valides: nbSemaines } = semainesEntrainement(seances)
  const montres = paliersMontres(series)
  const acquis = new Set()
  const source = new Map()
  for (const b of BRANCHES) {
    const liste = paliersDe(b.id)
    // Le palier le plus haut acquis (test ou séance) valide tous les précédents de la branche.
    let haut = -1
    liste.forEach((pl, i) => { if (valides.has(pl.id) || montres.has(pl.id)) haut = i })
    liste.forEach((pl, i) => {
      if (i <= haut) {
        acquis.add(pl.id)
        source.set(pl.id, valides.has(pl.id) ? 'test' : montres.has(pl.id) ? 'seance' : 'deduit')
      }
    })
  }
  const prerequisOk = (pl) => pl.prerequis.every((id) => acquis.has(id))
  const statut = new Map()
  const enCours = []
  for (const b of BRANCHES) {
    let premier = true
    for (const pl of paliersDe(b.id)) {
      if (acquis.has(pl.id)) { statut.set(pl.id, 'acquis'); continue }
      if (premier && prerequisOk(pl)) { statut.set(pl.id, 'en-cours'); enCours.push(pl) } else statut.set(pl.id, 'verrouille')
      premier = false
    }
  }
  return {
    debloque: nbSemaines >= SEMAINES_REQUISES,
    semaines, nbSemaines, acquis, source, statut, enCours,
    nbAcquis: acquis.size, nbSkills: SKILLS.filter((s) => acquis.has(s.id)).length,
  }
}

// ---------- Séance du jour ----------
// Paliers en cours (au plus 6), skills et statiques d'abord, puis force, gainage et jambes.
// Travail : 3 à 4 séries un peu sous l'objectif, pour s'en rapprocher séance après séance.
const ORDRE = ['equilibre', 'front-lever', 'planche', 'tirage', 'poussee', 'gainage', 'jambes']
export function seanceDuJour(etat, rotation = 0) {
  let liste = [...etat.enCours].sort((a, b) => ORDRE.indexOf(a.branche) - ORDRE.indexOf(b.branche))
  if (liste.length > 6) {
    // Alterne les branches d'une séance à l'autre pour tout travailler.
    const debut = (rotation * 3) % liste.length
    liste = [...liste.slice(debut), ...liste.slice(0, debut)].slice(0, 6).sort((a, b) => ORDRE.indexOf(a.branche) - ORDRE.indexOf(b.branche))
  }
  return liste.map((pl) => {
    const cote = pl.parCote ? ' / côté' : ''
    if (pl.type === 'duree') {
      const bas = Math.max(5, Math.round(pl.cible * 0.6 / 5) * 5)
      return { exerciceId: pl.ex, seriesCibles: pl.skill ? 4 : 3, repsCibles: `${bas}-${pl.cible} s${cote}`, reposSecondes: pl.skill ? 120 : 90, palier: pl.id }
    }
    const bas = Math.max(1, pl.cible - (pl.cible >= 8 ? 3 : 1))
    return { exerciceId: pl.ex, seriesCibles: pl.series === 1 ? 5 : 4, repsCibles: bas === pl.cible ? `${pl.cible}${cote}` : `${bas}-${pl.cible}${cote}`, reposSecondes: pl.skill ? 180 : 120, palier: pl.id }
  })
}

// ---------- Mobilité (hors planning, à la maison) ----------
const m = (exerciceId, series, s) => ({ exerciceId, seriesCibles: series, repsCibles: secondes(s), reposSecondes: 15 })
export const SEANCES_MOBILITE = [
  {
    id: 'mobilite-hanches', nom: 'Hanches et bas du dos', minutes: 15,
    but: 'Pour les hanches raides, le bas du dos et mieux descendre en squat.',
    plan: [m('mob-chat-vache', 1, 60), m('mob-90-90', 2, 60), m('mob-pigeon', 2, 60), m('mob-fente-basse', 2, 60), m('mob-papillon', 1, 60), m('mob-enfant', 1, 60)],
  },
  {
    id: 'mobilite-epaules', nom: 'Épaules et haut du dos', minutes: 12,
    but: 'Contre le dos rond (écran, téléphone) et pour des épaules libres.',
    plan: [m('mob-cou', 1, 60), m('mob-serviette', 2, 45), m('mob-livre-ouvert', 2, 60), m('mob-glisses-mur', 2, 45), m('mob-cobra', 1, 45), m('mob-enfant', 1, 60)],
  },
  {
    id: 'mobilite-complete', nom: 'Corps entier', minutes: 20,
    but: 'Une séance complète, idéale les jours de repos.',
    plan: [m('mob-chat-vache', 1, 60), m('mob-fente-rotation', 2, 60), m('mob-squat-profond', 2, 60), m('mob-chevilles', 2, 45), m('mob-ischios', 2, 60), m('mob-livre-ouvert', 2, 45), m('mob-enfant', 1, 60)],
  },
  {
    id: 'mobilite-reveil', nom: 'Réveil express', minutes: 8,
    but: 'Le matin au lever, pour se dérouiller en douceur.',
    plan: [m('mob-chat-vache', 1, 45), m('mob-fente-rotation', 1, 60), m('mob-squat-profond', 1, 45), m('mob-livre-ouvert', 1, 60), m('mob-serviette', 1, 45)],
  },
]
