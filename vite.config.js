import { readFileSync } from 'node:fs'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// Garde-fou : tout ce qui commence par VITE_ (et src/config.js) finit en clair dans le site.
// On refuse de construire si une clé secrète Supabase (secret / service_role) s'y trouve.
function verifierSecrets(mode) {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const sources = { ...env, 'src/config.js': readFileSync(new URL('./src/config.js', import.meta.url), 'utf8') }
  const roleJwt = (jwt) => {
    try { return JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString()).role } catch { return null }
  }
  for (const [nom, valeur] of Object.entries(sources)) {
    if (/sb_secret_[A-Za-z0-9_-]{8,}/.test(valeur)) throw new Error(`${nom} contient une clé secrète Supabase (sb_secret_…) : elle serait publique.`)
    for (const jwt of valeur.match(/eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g) ?? []) {
      if (roleJwt(jwt) !== 'anon') throw new Error(`${nom} contient une clé Supabase qui n'est pas la clé publique "anon".`)
    }
    if (/^VITE_.*(SECRET|SERVICE|PRIVATE|PASSWORD)/i.test(nom) && valeur) throw new Error(`${nom} : une variable VITE_ est publique, n'y mets pas de secret.`)
  }
  // L'URL Supabase utilisée doit être autorisée par la CSP (connect-src) de vercel.json,
  // sinon le site déployé ne pourrait pas joindre le cloud.
  const url = env.VITE_SUPABASE_URL || sources['src/config.js'].match(/'(https:\/\/[^']+)'/)?.[1] || ''
  if (url) {
    if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)) throw new Error(`URL Supabase invalide : ${url} (attendu : https://<projet>.supabase.co).`)
    const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'))
    const csp = vercel.headers.flatMap((h) => h.headers).find((h) => h.key === 'Content-Security-Policy')?.value ?? ''
    const connect = csp.split(';').map((d) => d.trim()).find((d) => d.startsWith('connect-src')) ?? ''
    if (!connect.split(/\s+/).includes(new URL(url).origin)) {
      throw new Error(`Ajoute ${new URL(url).origin} à connect-src dans la CSP de vercel.json.`)
    }
  }
}

export default defineConfig(({ mode }) => {
  verifierSecrets(mode)
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.js',
        registerType: 'autoUpdate',
        injectManifest: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'] },
        manifest: {
          name: 'Muscu',
          short_name: 'Muscu',
          description: 'Suivi de mes entraînements',
          lang: 'fr',
          start_url: '/',
          display: 'standalone',
          orientation: 'portrait',
          background_color: '#0F1012',
          theme_color: '#0F1012',
          icons: [
            { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
      }),
    ],
  }
})
