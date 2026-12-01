import { db, TABLES_SYNC, lireMeta, ecrireMeta, effacerDonneesLocales } from './db'
import { supabase, utilisateurConnecte } from './supabase'
import { valider, preparerEnvoi } from './validation'

// Valeurs de "dirty" : 0 = synchronisée, 1 = à envoyer, 2 = refusée par le cloud (données invalides).
// Une ligne refusée n'est plus renvoyée à chaque synchro (elle bloquerait les autres) ;
// elle repart si on la modifie, ou avec le bouton "Synchroniser" des réglages.
export const A_ENVOYER = 1
export const REFUSEE = 2

// camelCase (local) <-> snake_case (Postgres)
const versSnake = (s) => s.replace(/[A-Z]/g, (m) => '_' + m.toLowerCase())
const versCamel = (s) => s.replace(/_([a-z])/g, (_, c) => c.toUpperCase())

// Colonnes purement locales ou gérées par le serveur.
const LOCAL_SEUL = ['dirty', 'auteurId']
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
    // Lignes partagées (recettes) : on garde qui les a créées, pour savoir si on peut les modifier.
    if (k === 'user_id') { r.auteurId = v; continue }
    if (SERVEUR_SEUL.includes(k)) continue
    const c = versCamel(k)
    // Postgres "numeric" peut arriver en texte : on le remet en nombre.
    r[c] = k === 'deleted' ? (v ? 1 : 0) : (c.endsWith('Kg') || c === 'qte') && typeof v === 'string' ? Number(v) : v
  }
  return r
}

// Erreur due au contenu d'une ligne (contrainte, type, colonne inconnue…), pas au réseau ni à la session.
// Codes Postgres 22xxx (donnée invalide), 23xxx (contrainte), P0001 (trigger), colonne inconnue.
const erreurDeDonnees = (e) => /^(22|23)[0-9A-Z]{3}$/.test(e?.code ?? '') || ['P0001', '42703', 'PGRST204'].includes(e?.code)

let enCours = null
let pause = false
let generation = 0

// Récupère les modifications du cloud puis envoie celles du téléphone.
// Dernière modification gagnante (updatedAt).
export function synchroniser(options = {}) {
  if (pause) return Promise.resolve({ ok: false, raison: 'pause' })
  if (!enCours) enCours = faireSynchro(options).finally(() => { enCours = null })
  return enCours
}

// Déconnexion : plus aucune nouvelle synchro, et celle en cours s'arrête avant sa prochaine
// écriture locale. Sinon elle pourrait réécrire les données du compte juste après l'effacement.
export async function suspendreSynchro() {
  pause = true
  generation++
  clearTimeout(minuterie)
  try { await enCours } catch { /* synchro interrompue : normal */ }
}
export function reprendreSynchro() { pause = false }

async function faireSynchro({ reessayerRefusees = false } = {}) {
  if (!supabase || !navigator.onLine) return { ok: false, raison: 'hors-ligne' }
  const gen = generation
  const toujoursValide = () => { if (gen !== generation) throw new Error('Synchro interrompue.') }

  const user = await utilisateurConnecte()
  if (!user) return { ok: false, raison: 'non-connecte' }
  toujoursValide()

  // Ce téléphone a déjà été synchronisé avec un AUTRE compte : on repart de zéro
  // pour ne jamais mélanger les données de deux comptes.
  const proprietaire = await lireMeta('proprietaire')
  if (proprietaire && proprietaire !== user.id) await effacerDonneesLocales()
  if (proprietaire !== user.id) await ecrireMeta('proprietaire', user.id)

  // Une table en erreur ne bloque pas les suivantes : on note l'erreur et on continue.
  const erreurs = []
  let refusees = 0
  for (const [local, { distant, cle }] of Object.entries(TABLES_SYNC)) {
    try {
      await recevoir(local, distant, cle, toujoursValide)
      refusees += await envoyer(local, distant, cle, toujoursValide, reessayerRefusees, user.id)
    } catch (e) {
      if (gen !== generation) throw e
      erreurs.push(`${distant} : ${e.message}`)
    }
  }
  if (erreurs.length) throw new Error(erreurs.join(' ; '))
  await ecrireMeta('derniereSynchro', Date.now())
  return refusees ? { ok: true, refusees } : { ok: true }
}

// 1. Réception d'abord (par date de passage sur le serveur, pas l'horloge du téléphone).
// Ainsi, sur un nouveau téléphone, le programme modifié dans le cloud remplace le programme par défaut.
async function recevoir(local, distant, cle, toujoursValide) {
  const cleMeta = `derniereReception:${local}`
  let depuis = await lireMeta(cleMeta, '1970-01-01T00:00:00Z')
  for (;;) {
    const { data, error } = await supabase
      .from(distant)
      .select('*')
      .gt('synced_at', depuis)
      .order('synced_at', { ascending: true })
      .limit(1000)
    if (error) throw new Error(error.message)
    if (!data.length) break
    toujoursValide()
    await db.transaction('rw', db.table(local), async () => {
      for (const ligne of data) {
        // Même contrôle qu'à l'import : une ligne mal formée est ignorée au lieu de casser l'affichage.
        const r = valider(local, versLocal(ligne))
        if (!r) continue
        const actuel = await db.table(local).get(r[cle])
        if (!actuel || !actuel.dirty || (r.updatedAt ?? 0) >= (actuel.updatedAt ?? 0)) {
          await db.table(local).put({ ...r, dirty: 0 })
        }
      }
    })
    depuis = data[data.length - 1].synced_at
    await ecrireMeta(cleMeta, depuis)
    if (data.length < 1000) break
  }
}

// Change "dirty" seulement si la ligne n'a pas bougé pendant l'envoi.
async function marquer(local, cle, lignes, dirty, toujoursValide) {
  toujoursValide()
  await db.transaction('rw', db.table(local), async () => {
    for (const o of lignes) {
      const actuel = await db.table(local).get(o[cle])
      if (actuel && actuel.updatedAt === o.updatedAt && actuel.dirty === o.dirty) await db.table(local).update(o[cle], { dirty })
    }
  })
}

// 2. Envoi des modifications locales. Renvoie le nombre de lignes refusées.
async function envoyer(local, distant, cle, toujoursValide, reessayerRefusees, moi) {
  if (reessayerRefusees) {
    toujoursValide()
    await db.table(local).where('dirty').equals(REFUSEE).modify({ dirty: A_ENVOYER })
  }
  const lues = await db.table(local).where('dirty').equals(A_ENVOYER).toArray()
  // Ligne partagée créée par un autre compte (ex. recette de Morgane) : jamais renvoyée en notre nom.
  const dAutrui = lues.filter((o) => o.auteurId && o.auteurId !== moi)
  if (dAutrui.length) await marquer(local, cle, dAutrui, 0, toujoursValide)
  const aEnvoyer = lues.filter((o) => !o.auteurId || o.auteurId === moi)
  // Une ligne que Postgres refuserait (contrainte, date impossible…) n'est pas envoyée.
  const prets = []
  const invalides = []
  for (const o of aEnvoyer) {
    const v = preparerEnvoi(local, o)
    if (v) prets.push({ o, d: versDistant(v) })
    else invalides.push(o)
  }
  if (invalides.length) await marquer(local, cle, invalides, REFUSEE, toujoursValide)
  let refusees = invalides.length

  const options = { onConflict: `user_id,${cle}` }
  for (let i = 0; i < prets.length; i += 200) {
    const paquet = prets.slice(i, i + 200)
    toujoursValide()
    const { error } = await supabase.from(distant).upsert(paquet.map((p) => p.d), options)
    if (!error) {
      await marquer(local, cle, paquet.map((p) => p.o), 0, toujoursValide)
      continue
    }
    if (!erreurDeDonnees(error)) throw new Error(error.message)
    // Le serveur refuse une ligne du paquet : on renvoie une par une pour que les autres passent.
    for (const p of paquet) {
      toujoursValide()
      const { error: e } = await supabase.from(distant).upsert([p.d], options)
      if (!e) await marquer(local, cle, [p.o], 0, toujoursValide)
      else if (erreurDeDonnees(e)) { await marquer(local, cle, [p.o], REFUSEE, toujoursValide); refusees++ }
      else throw new Error(e.message)
    }
  }
  return refusees
}

// Pour les réglages : modifications pas encore envoyées, et lignes refusées par le cloud.
export async function compterNonEnvoyees() {
  let enAttente = 0
  let refusees = 0
  for (const t of Object.keys(TABLES_SYNC)) {
    enAttente += await db.table(t).where('dirty').equals(A_ENVOYER).count()
    refusees += await db.table(t).where('dirty').equals(REFUSEE).count()
  }
  return { enAttente, refusees }
}

// Synchro automatique : au démarrage, au retour du réseau, au retour sur l'appli, et toutes les 2 min.
export function demarrerSynchroAuto(surErreur) {
  const lancer = () => synchroniser().catch((e) => surErreur?.(e))
  lancer()
  window.addEventListener('online', lancer)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') lancer() })
  setInterval(lancer, 120000)
  supabase?.auth.onAuthStateChange((evt) => { if (evt === 'SIGNED_IN') setTimeout(lancer, 0) })
}

// Après une modification : synchro un peu plus tard pour regrouper les envois.
let minuterie = null
export function synchroBientot() {
  clearTimeout(minuterie)
  minuterie = setTimeout(() => synchroniser().catch(() => {}), 3000)
}
