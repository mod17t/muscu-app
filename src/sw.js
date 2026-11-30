/* Service worker : met l'appli en cache (hors ligne) et affiche les notifications de fin de repos. */
import { precacheAndRoute, cleanupOutdatedCaches, createHandlerBoundToURL } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

self.skipWaiting()
self.addEventListener('activate', () => self.clients.claim())

cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html')))

self.addEventListener('push', (event) => {
  let data = {}
  try { data = event.data ? event.data.json() : {} } catch { data = { corps: event.data?.text() } }
  event.waitUntil(
    self.registration.showNotification(data.titre || 'Repos terminé', {
      body: data.corps || 'Prochaine série !',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: 'repos',
      renotify: true,
      data: { url: '/seance' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((liste) => {
      for (const c of liste) if ('focus' in c) return c.focus()
      return self.clients.openWindow(event.notification.data?.url || '/')
    }),
  )
})
