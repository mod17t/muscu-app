import { supabase, utilisateurConnecte } from './supabase'

const CLE_VAPID = import.meta.env.VITE_VAPID_PUBLIC_KEY

export const pushSupporte = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && Boolean(CLE_VAPID)

// Sur iPhone : il faut iOS 16.4+ et que l'appli soit ouverte depuis l'écran d'accueil.
export const estInstallee = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true

function base64VersUint8(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const brut = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from([...brut].map((c) => c.charCodeAt(0)))
}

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
  let abo = await reg.pushManager.getSubscription()
  if (!abo) abo = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64VersUint8(CLE_VAPID) })
  const j = abo.toJSON()
  const { error } = await supabase.from('abonnements_push').upsert(
    { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth },
    { onConflict: 'endpoint' },
  )
  if (error) throw new Error(error.message)
}

export async function desactiverPush() {
  const reg = await navigator.serviceWorker.ready
  const abo = await reg.pushManager.getSubscription()
  if (!abo) return
  await supabase?.from('abonnements_push').delete().eq('endpoint', abo.endpoint)
  await abo.unsubscribe()
}

// --- Notification de fin de repos (classe NotifRepos) ---

// Gardée dans localStorage pour survivre à un rechargement de l'appli.
const lireNotif = () => localStorage.getItem('notifRepos')
const ecrireNotif = (id) => (id ? localStorage.setItem('notifRepos', id) : localStorage.removeItem('notifRepos'))

export async function programmerNotifRepos(finMs, corps) {
  await annulerNotifRepos()
  if (!supabase || !navigator.onLine || (await etatPush()) !== 'actif') return false
  const id = crypto.randomUUID()
  const { error } = await supabase.from('notifs_repos').insert({
    id, envoi_prevu: new Date(finMs).toISOString(), titre: 'Repos terminé 💪', corps,
  })
  if (error) return false
  ecrireNotif(id)
  return true
}

export async function decalerNotifRepos(finMs) {
  const notifActuelle = lireNotif()
  if (!notifActuelle || !supabase) return
  await supabase.from('notifs_repos').update({ envoi_prevu: new Date(finMs).toISOString() })
    .eq('id', notifActuelle).eq('envoyee', false)
}

export async function annulerNotifRepos() {
  const id = lireNotif()
  ecrireNotif(null)
  if (!id || !supabase) return
  await supabase.from('notifs_repos').delete().eq('id', id).eq('envoyee', false)
}
