import { db, TABLES_SYNC, lireMeta, ecrireMeta, effacerDonneesLocales } from './db'
import { supabase, utilisateurConnecte } from './supabase'

// camelCase (local) <-> snake_case (Postgres)
const versSnake = (s) => s.replace(/[A-Z]/g, (m) => '_' + m.toLowerCase())
const versCamel = (s) => s.replace(/_([a-z])/g, (_, c) => c.toUpperCase())

// Colonnes purement locales ou gérées par le serveur.
const LOCAL_SEUL = ['dirty']
const SERVEUR_SEUL = ['user_id', 'synced_at']

function versDistant(o) {
  const r = {}
  for (const [k, v] of Object.entries(o)) {
    if (LOCAL_SEUL.includes(k)) continue
    r[versSnake(k)] = k === 'deleted' ? Boolean(v) : v
  }
  return r
}

function versLocal(o) {
  const r = {}
  for (const [k, v] of Object.entries(o)) {
    if (SERVEUR_SEUL.includes(k)) continue
    const c = versCamel(k)
    // Postgres "numeric" peut arriver en texte : on le remet en nombre.
    r[c] = k === 'deleted' ? (v ? 1 : 0) : c.endsWith('Kg') && typeof v === 'string' ? Number(v) : v
  }
  r.dirty = 0
  return r
}

let enCours = null

// Récupère les modifications du cloud puis envoie celles du téléphone.
// Dernière modification gagnante (updatedAt).
export function synchroniser() {
  if (!enCours) enCours = faireSynchro().finally(() => { enCours = null })
  return enCours
}

async function faireSynchro() {
  if (!supabase || !navigator.onLine) return { ok: false, raison: 'hors-ligne' }
  const user = await utilisateurConnecte()
  if (!user) return { ok: false, raison: 'non-connecte' }

  // Ce téléphone a déjà été synchronisé avec un AUTRE compte : on repart de zéro
  // pour ne jamais mélanger les données de deux comptes.
  const proprietaire = await lireMeta('proprietaire')
  if (proprietaire && proprietaire !== user.id) await effacerDonneesLocales()
  if (proprietaire !== user.id) await ecrireMeta('proprietaire', user.id)

  for (const [local, { distant, cle }] of Object.entries(TABLES_SYNC)) {
    // 1. Réception d'abord (par date de passage sur le serveur, pas l'horloge du téléphone).
    // Ainsi, sur un nouveau téléphone, le programme modifié dans le cloud remplace le programme par défaut.
    const cleMeta = `derniereReception:${local}`
    let depuis = await lireMeta(cleMeta, '1970-01-01T00:00:00Z')
    for (;;) {
      const { data, error } = await supabase
        .from(distant)
        .select('*')
        .gt('synced_at', depuis)
        .order('synced_at', { ascending: true })
        .limit(1000)
      if (error) throw new Error(`${distant} : ${error.message}`)
      if (!data.length) break
      await db.transaction('rw', db.table(local), async () => {
        for (const ligne of data) {
          const r = versLocal(ligne)
          const actuel = await db.table(local).get(r[cle])
          if (!actuel || !actuel.dirty || (r.updatedAt ?? 0) >= (actuel.updatedAt ?? 0)) {
            await db.table(local).put(r)
          }
        }
      })
      depuis = data[data.length - 1].synced_at
      await ecrireMeta(cleMeta, depuis)
      if (data.length < 1000) break
    }
    // 2. Envoi des modifications locales
    const aEnvoyer = await db.table(local).where('dirty').equals(1).toArray()
    for (let i = 0; i < aEnvoyer.length; i += 200) {
      const paquet = aEnvoyer.slice(i, i + 200)
      const { error } = await supabase
        .from(distant)
        .upsert(paquet.map(versDistant), { onConflict: `user_id,${cle}` })
      if (error) throw new Error(`${distant} : ${error.message}`)
      await db.transaction('rw', db.table(local), async () => {
        for (const o of paquet) {
          const actuel = await db.table(local).get(o[cle])
          // Ne pas effacer le drapeau si la ligne a changé pendant l'envoi.
          if (actuel && actuel.updatedAt === o.updatedAt) await db.table(local).update(o[cle], { dirty: 0 })
        }
      })
    }
  }
  await ecrireMeta('derniereSynchro', Date.now())
  return { ok: true }
}

// Synchro automatique : au démarrage, au retour du réseau, au retour sur l'appli, et toutes les 2 min.
export function demarrerSynchroAuto(surErreur) {
  const lancer = () => synchroniser().catch((e) => surErreur?.(e))
  lancer()
  window.addEventListener('online', lancer)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') lancer() })
  setInterval(lancer, 120000)
  supabase?.auth.onAuthStateChange((evt) => { if (evt === 'SIGNED_IN') lancer() })
}

// Après une modification : synchro un peu plus tard pour regrouper les envois.
let minuterie = null
export function synchroBientot() {
  clearTimeout(minuterie)
  minuterie = setTimeout(() => synchroniser().catch(() => {}), 3000)
}
