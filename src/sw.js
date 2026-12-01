/* Service worker : met l'appli en cache (hors ligne) et affiche les notifications de fin de repos. */
import { precacheAndRoute, cleanupOutdatedCaches, createHandlerBoundToURL } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

self.skipWaiting()
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

// Cache : uniquement les fichiers de l'appli (aucune réponse de Supabase n'est mise en cache).
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
// Navigation dans l'appli -> index.html (marche hors ligne), sauf vers un fichier (ex. /icon-192.png),
// comme la règle de réécriture de vercel.json.
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html'), { denylist: [/\/[^/?]+\.[^/?]+$/] }))

// Texte de notification : chaîne simple, sans caractères de contrôle, longueur bornée.
function texteNotif(v, max, defaut) {
  if (typeof v !== 'string') return defaut
  // eslint-disable-next-line no-control-regex
  const t = Array.from(v.replace(/[\u0000-\u001F\u007F]+/g, ' ').trim()).slice(0, max).join('')
  return t || defaut
}

self.addEventListener('push', (event) => {
  let data = {}
  try { data = event.data ? event.data.json() : {} } catch { data = { corps: event.data?.text() } }
  if (!data || typeof data !== 'object') data = {}
  event.waitUntil(
    self.registration.showNotification(texteNotif(data.titre, 80, 'Repos terminé'), {
      body: texteNotif(data.corps, 200, 'Prochaine série !'),
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: 'repos',
      renotify: true,
      // Adresse fixe : on ne prend jamais une adresse venue du message.
      data: { url: '/seance' },
    }),
  )
})

// Ouvre uniquement une page de l'appli (même origine, chemin connu), jamais une adresse extérieure.
const PAGES_AUTORISEES = ['/seance', '/']
function adresseSure(u) {
  try {
    const url = new URL(u, self.location.origin)
    if (url.origin === self.location.origin && PAGES_AUTORISEES.includes(url.pathname)) return url.pathname
  } catch { /* adresse illisible */ }
  return '/'
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const cible = adresseSure(event.notification.data?.url)
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((liste) => {
      const fenetre = liste.find((c) => c.url.startsWith(self.location.origin + '/') && 'focus' in c)
      if (fenetre) return fenetre.focus()
      return self.clients.openWindow(cible)
    }),
  )
})
