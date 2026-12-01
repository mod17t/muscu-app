import { supabase, utilisateurConnecte } from './supabase'
import { SUPABASE_URL } from '../config'

export const pushSupporte = () =>
  Boolean(supabase) && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

function base64VersUint8(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const brut = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from([...brut].map((c) => c.charCodeAt(0)))
}

// Clé publique VAPID = point P-256 non compressé : 65 octets commençant par 0x04 (87 caractères base64url).
function clePushValide(c) {
  if (typeof c !== 'string' || !/^[A-Za-z0-9_-]{80,100}$/.test(c)) return false
  try {
    const o = base64VersUint8(c)
    return o.length === 65 && o[0] === 4
  } catch { return false }
}

const CLE_CACHE = 'clePush'

// Clé publique VAPID : fournie par l'edge function (générée côté serveur), vérifiée puis gardée en cache.
// rafraichir : redemande au serveur (si la clé a changé), avec repli sur le cache hors ligne.
async function clePubliquePush({ rafraichir = false } = {}) {
  const enCache = localStorage.getItem(CLE_CACHE)
  if (!rafraichir && clePushValide(enCache)) return enCache
  let clePublique
  try {
    const r = await fetch(`${SUPABASE_URL}/functions/v1/send-push`, {
      method: 'GET', credentials: 'omit', redirect: 'error', cache: 'no-cache', referrerPolicy: 'no-referrer',
    })
    if (!r.ok) throw new Error()
    clePublique = (await r.json())?.clePublique
  } catch {
    if (clePushValide(enCache)) return enCache
    throw new Error('Service de notifications indisponible.')
  }
  if (!clePushValide(clePublique)) throw new Error('Clé de notification invalide.')
  localStorage.setItem(CLE_CACHE, clePublique)
  return clePublique
}

// L'abonnement existant a-t-il été créé avec cette clé ? (inconnu -> on suppose que oui)
function memeCle(abo, cle) {
  const k = abo.options?.applicationServerKey
  if (!k) return true
  const a = new Uint8Array(k)
  return a.length === cle.length && a.every((x, i) => x === cle[i])
}

// Sur iPhone : il faut iOS 16.4+ et que l'appli soit ouverte depuis l'écran d'accueil.
export const estInstallee = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true

export async function etatPush() {
  if (!pushSupporte()) return 'indisponible'
  if (Notification.permission === 'denied') return 'refuse'
  const reg = await navigator.serviceWorker.ready
  const abo = await reg.pushManager.getSubscription()
  return abo ? 'actif' : 'inactif'
}

// Doit être appelé depuis un appui sur un bouton (exigence iOS).
export async function activerPush() {
  if (!pushSupporte()) throw new Error("Les notifications ne sont pas disponibles ici. Ouvre l'appli depuis l'écran d'accueil (iOS 16.4 ou plus).")
  const user = await utilisateurConnecte()
  if (!user) throw new Error("Connecte-toi d'abord pour activer les notifications.")
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') throw new Error('Notifications refusées. Autorise-les dans Réglages > Notifications > Muscu.')
  const reg = await navigator.serviceWorker.ready
  const cle = base64VersUint8(await clePubliquePush({ rafraichir: true }))
  let abo = await reg.pushManager.getSubscription()
  // Clé du serveur changée : l'ancien abonnement ne recevrait plus rien.
  if (abo && !memeCle(abo, cle)) { await abo.unsubscribe().catch(() => {}); abo = null }
  if (!abo) abo = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cle })
  const j = abo.toJSON()
  const { error } = await supabase.from('abonnements_push').upsert(
    { endpoint: j.endpoint, p256dh: j.keys?.p256dh, auth: j.keys?.auth },
    { onConflict: 'endpoint' },
  )
  if (error) throw new Error("Impossible d'enregistrer cet appareil pour les notifications.")
}

export async function desactiverPush() {
  const reg = await navigator.serviceWorker.ready
  const abo = await reg.pushManager.getSubscription()
  if (!abo) return
  await supabase?.from('abonnements_push').delete().eq('endpoint', abo.endpoint)
  await abo.unsubscribe()
}

// --- Notification de fin de repos (classe NotifRepos) ---

// Limites du serveur (table notifs_repos) : titre ≤ 80, corps ≤ 200, envoi dans l'heure qui vient.
const TITRE_NOTIF = 'Repos terminé 💪'
const DELAI_MAX_MS = 59 * 60 * 1000
const couper = (t, max) => Array.from(String(t ?? '').replaceAll('\u0000', '')).slice(0, max).join('')

// Gardée dans localStorage pour survivre à un rechargement de l'appli.
const lireNotif = () => localStorage.getItem('notifRepos')
const ecrireNotif = (id) => (id ? localStorage.setItem('notifRepos', id) : localStorage.removeItem('notifRepos'))

// Une opération à la fois : deux repos lancés vite ne laissent pas de notification orpheline.
let file = Promise.resolve()
function enFile(f) {
  const p = file.then(() => f())
  file = p.catch(() => {})
  return p
}

async function annulerMaintenant() {
  const id = lireNotif()
  ecrireNotif(null)
  if (!id || !supabase) return
  await supabase.from('notifs_repos').delete().eq('id', id).eq('envoyee', false)
}

export const programmerNotifRepos = (finMs, corps, titre = TITRE_NOTIF) => enFile(async () => {
  await annulerMaintenant()
  const delai = finMs - Date.now()
  // Repos très long (> 59 min) : le serveur refuserait, seul le bip sonnera.
  if (!Number.isFinite(finMs) || delai < 1000 || delai > DELAI_MAX_MS) return false
  if (!supabase || !navigator.onLine || (await etatPush()) !== 'actif') return false
  const id = crypto.randomUUID()
  const { error } = await supabase.from('notifs_repos').insert({
    id, envoi_prevu: new Date(finMs).toISOString(), titre: couper(titre, 80), corps: couper(corps, 200) || null,
  })
  if (error) return false
  ecrireNotif(id)
  return true
})

export const decalerNotifRepos = (finMs) => enFile(async () => {
  if (!lireNotif() || !supabase) return
  // Trop loin pour le serveur : on annule plutôt que de laisser sonner à l'ancienne heure.
  if (!Number.isFinite(finMs) || finMs - Date.now() > DELAI_MAX_MS) return annulerMaintenant()
  const { error } = await supabase.from('notifs_repos')
    .update({ envoi_prevu: new Date(Math.max(finMs, Date.now())).toISOString() })
    .eq('id', lireNotif()).eq('envoyee', false)
  if (error) await annulerMaintenant().catch(() => {})
})

export const annulerNotifRepos = () => enFile(annulerMaintenant)
