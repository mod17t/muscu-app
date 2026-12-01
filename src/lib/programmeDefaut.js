import { db, lireMeta, ecrireMeta } from './db'

// Plannings prêts à l'emploi. Chaque compte reçoit tous les plannings et choisit
// le sien (planning actif) : seules ses séances tournent sur l'accueil.
// Les id sont fixes : si l'appli est installée sur deux appareils, la synchro
// fusionne les mêmes lignes au lieu de créer des doublons.

export const PLANNINGS = {
  v4: {
    id: 'v4',
    nom: 'V-Taper 4 jours',
    jours: 4,
    resume: 'Haut / Bas deux fois par semaine : pecs pleins, dos large, épaules, gros bras et abdos, sans oublier les jambes.',
    semaine: 'Lun. Haut A · Mar. Bas A · Jeu. Haut B · Ven. Bas B',
    objectifPoids: { min: 0.5, max: 1 }, // prise de muscle (kg par mois)
    bonus: ['prog-bonus-bras', 'prog-bonus-abdos'],
    recommande: true,
  },
  ulf: {
    id: 'ulf',
    nom: 'Upper Lower Full',
    jours: 3,
    resume: 'Le programme « Physique en V » de ta page Notion : Upper, Lower, Full body, plus les bonus bras et abdos.',
    semaine: 'Lun. Upper · Mer. Lower · Ven. Full body',
    objectifPoids: { min: 0.5, max: 1 },
    bonus: ['prog-bonus-bras', 'prog-bonus-abdos'],
  },
  morgane: {
    id: 'morgane',
    nom: 'Morgane',
    jours: 3,
    resume: 'Silhouette tonique et posture : fessiers et jambes, haut du corps et dos droit, gainage. Technique d’abord, charges qui montent petit à petit.',
    semaine: 'Lun. Séance A · Mer. Séance B · Ven. Séance C',
    conseil: 'Commence léger et soigne la technique. Mange à ta faim avec des protéines à chaque repas et dors bien : c’est ce qui fait progresser.',
    objectifPoids: null, // pas d'objectif de poids : on suit la force et la régularité
    bonus: ['morgane-bonus'],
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
}

// [idExercice, séries, reps visées, repos en secondes]
const PROGS = [
  // ---------- V-Taper 4 jours ----------
  {
    id: 'v4-haut-a', nom: 'Haut A — Pecs & dos', planning: 'v4', categorie: 'principal', ordre: 1, duree: '≈ 80 min',
    lignes: [
      ['inc-halteres', 4, '6-10', 150],
      ['tractions', 4, '6-10', 150],
      ['dc-barre', 3, '6-8', 180],
      ['rowing-appuye', 3, '8-10', 120],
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
      ['ext-tri-poulie', 3, '10-15', 60],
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
]

const VERSION_PROGRAMMES = 2

// Installe (ou complète) les plannings fournis avec l'appli.
// Ne touche jamais à un programme ou un exercice déjà présent : ceux que tu as
// modifiés restent comme tu les as laissés.
export async function installerProgrammeDefaut() {
  const version = (await lireMeta('versionProgrammes')) ?? ((await lireMeta('programmeDefautInstalle')) ? 1 : 0)
  if (version >= VERSION_PROGRAMMES) return
  // updatedAt = 0 : toute version déjà modifiée dans le cloud passe devant.
  const base = { updatedAt: 0, dirty: 1, deleted: 0 }
  await db.transaction('rw', db.exercices, db.programmes, db.lignes, db.meta, async () => {
    for (const [id, [nom, muscle, type]] of Object.entries(EX)) {
      if (!(await db.exercices.get(id))) await db.exercices.put({ id, nom, muscle, type, ...base })
    }
    for (const p of PROGS) {
      const existant = await db.programmes.get(p.id)
      if (existant) {
        // v1 → v2 : les programmes Notion déjà installés rejoignent le planning « Upper Lower Full ».
        if (existant.planning == null) await db.programmes.put({ ...existant, planning: p.planning, ordre: p.ordre, dirty: 1 })
        continue
      }
      await db.programmes.put({ id: p.id, nom: p.nom, planning: p.planning, categorie: p.categorie, ordre: p.ordre, duree: p.duree, ...base })
      await db.lignes.bulkPut(
        p.lignes.map(([exerciceId, seriesCibles, repsCibles, reposSecondes], i) => ({
          id: `${p.id}-${i + 1}`, programmeId: p.id, exerciceId, ordre: i + 1,
          seriesCibles, repsCibles, reposSecondes, ...base,
        })),
      )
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
