import Dexie from 'dexie'
import { normaliser } from './validation'

// Base locale (IndexedDB) — reprend le diagramme de classes validé.
// Chaque ligne porte : updatedAt (ms), dirty (1 = à envoyer au cloud), deleted (1 = supprimée).
export const db = new Dexie('muscu')

db.version(1).stores({
  exercices: 'id, nom, dirty',
  programmes: 'id, ordre, dirty',
  lignes: 'id, programmeId, exerciceId, dirty',
  seances: 'id, date, programmeId, dirty',
  series: 'id, seanceId, exerciceId, faiteA, dirty',
  presences: 'date, dirty',
  meta: 'cle',
})

// v2 : suivi du poids de corps (classe Pesee)
db.version(2).stores({
  pesees: 'date, dirty',
})

// v3 : liste de courses et recettes favorites
db.version(3).stores({
  courses: 'id, dirty',
  favoris: 'id, dirty',
})

// v4 : menu de la semaine (un par profil : kader, morgane)
db.version(4).stores({
  menus: 'id, dirty',
})

// v5 : recettes créées dans l'appli, partagées entre les comptes invités
db.version(5).stores({
  recettesPerso: 'id, dirty',
})

// Tables synchronisées avec Supabase : nom local -> nom distant + clé primaire.
export const TABLES_SYNC = {
  exercices: { distant: 'exercices', cle: 'id' },
  programmes: { distant: 'programmes', cle: 'id' },
  lignes: { distant: 'lignes_programme', cle: 'id' },
  seances: { distant: 'seances', cle: 'id' },
  series: { distant: 'series', cle: 'id' },
  presences: { distant: 'jours_presence', cle: 'date' },
  pesees: { distant: 'pesees', cle: 'date' },
  courses: { distant: 'courses', cle: 'id' },
  favoris: { distant: 'recettes_favorites', cle: 'id' },
  menus: { distant: 'menus', cle: 'id' },
  recettesPerso: { distant: 'recettes_perso', cle: 'id' },
}

export const nouvelId = () => crypto.randomUUID()

// Enregistre (création ou modification) en marquant la ligne à synchroniser.
// normaliser : les valeurs restent dans les limites de la base (sinon la synchro les refuserait).
export function enregistrer(table, objet) {
  return db.table(table).put(normaliser(table, { ...objet, updatedAt: Date.now(), dirty: 1, deleted: 0 }))
}

export function enregistrerTout(table, objets) {
  const t = Date.now()
  return db.table(table).bulkPut(objets.map((o) => normaliser(table, { ...o, updatedAt: t, dirty: 1, deleted: 0 })))
}

// Suppression "douce" pour que la suppression se propage aussi au cloud.
export async function supprimer(table, cle) {
  const o = await db.table(table).get(cle)
  if (o) await db.table(table).put({ ...o, updatedAt: Date.now(), dirty: 1, deleted: 1 })
}

export const vivants = (liste) => liste.filter((o) => !o.deleted)

export async function lireMeta(cle, defaut = null) {
  const m = await db.meta.get(cle)
  return m ? m.valeur : defaut
}

export function ecrireMeta(cle, valeur) {
  return db.meta.put({ cle, valeur })
}

// Date locale au format AAAA-MM-JJ (pas d'UTC : sinon décalage le soir).
export function dateDuJour(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

// Efface tout ce qui est stocké sur ce téléphone (séances, programmes, réglages de synchro).
// Utilisé à la déconnexion : les données restent dans le cloud.
export async function effacerDonneesLocales() {
  await db.transaction('rw', [...Object.keys(TABLES_SYNC).map((t) => db.table(t)), db.meta], async () => {
    for (const t of Object.keys(TABLES_SYNC)) await db.table(t).clear()
    await db.meta.clear()
  })
  for (const cle of ['seanceActive', 'minuteurRepos', 'notifRepos', 'clePush']) localStorage.removeItem(cle)
}
