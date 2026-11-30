import { db, lireMeta, ecrireMeta } from './db'

// Programme "Physique en V" repris de la page Notion de Modibo.
// Les id sont fixes : si l'appli est installée sur deux appareils,
// la synchro fusionne les mêmes lignes au lieu de créer des doublons.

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
}

// [idExercice, séries, reps visées, repos en secondes]
const PROGS = [
  {
    id: 'prog-upper', nom: 'Upper body', categorie: 'principal', ordre: 1, duree: '≈ 85 min',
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
    id: 'prog-lower', nom: 'Lower body', categorie: 'principal', ordre: 2, duree: '≈ 80 min',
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
    id: 'prog-full', nom: 'Full body', categorie: 'principal', ordre: 3, duree: '≈ 90 min',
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
    id: 'prog-bonus-bras', nom: 'Bonus bras', categorie: 'bonus', ordre: 4, duree: '≈ 35 min',
    lignes: [
      ['ext-tri-tete', 4, '10-12', 90],
      ['curl-incline', 3, '10-12', 90],
      ['ext-tri-poulie', 3, '12-15', 60],
      ['curl-marteau', 3, '10-12', 60],
    ],
  },
  {
    id: 'prog-bonus-abdos', nom: 'Bonus abdos', categorie: 'bonus', ordre: 5, duree: '≈ 20 min',
    lignes: [
      ['crunch-poulie', 3, '12-15', 60],
      ['releves-jambes', 3, '10-15', 60],
      ['gainage', 3, '30-60 s', 60],
      ['gainage-lat', 3, '30 s / côté', 60],
    ],
  },
]

export async function installerProgrammeDefaut() {
  if (await lireMeta('programmeDefautInstalle')) return
  // updatedAt = 0 : toute version déjà modifiée dans le cloud passe devant.
  const base = { updatedAt: 0, dirty: 1, deleted: 0 }
  await db.transaction('rw', db.exercices, db.programmes, db.lignes, db.meta, async () => {
    for (const [id, [nom, muscle, type]] of Object.entries(EX)) {
      if (!(await db.exercices.get(id))) await db.exercices.put({ id, nom, muscle, type, ...base })
    }
    for (const p of PROGS) {
      if (await db.programmes.get(p.id)) continue
      await db.programmes.put({ id: p.id, nom: p.nom, categorie: p.categorie, ordre: p.ordre, duree: p.duree, ...base })
      await db.lignes.bulkPut(
        p.lignes.map(([exerciceId, seriesCibles, repsCibles, reposSecondes], i) => ({
          id: `${p.id}-${i + 1}`, programmeId: p.id, exerciceId, ordre: i + 1,
          seriesCibles, repsCibles, reposSecondes, ...base,
        })),
      )
    }
    await ecrireMeta('programmeDefautInstalle', true)
  })
}
