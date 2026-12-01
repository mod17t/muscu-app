// Edge function "send-push"
//
//  GET  -> renvoie la clé publique VAPID (la crée au premier appel).
//          Information publique : le téléphone en a besoin pour s'abonner.
//  POST -> appelé par le cron Postgres, signé avec un secret du Vault
//          (en-têtes x-cron-horodatage + x-cron-signature, valables 60 s) :
//          envoie les notifications de fin de repos arrivées à échéance.
//
// Aucun secret à configurer à la main : les clés VAPID sont générées ici et
// rangées dans une table que seul le rôle service peut lire.
import webpush from 'npm:web-push@3.6.7'
import { createClient } from 'npm:@supabase/supabase-js@2'

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const SUJET_VAPID = 'https://github.com/mod17t'
const MAX_NOTIFS_PAR_APPEL = 50
// Même règle que la migration cron : une notif en retard de plus de 10 min ne sert plus.
const RETARD_MAX_MS = 10 * 60 * 1000

// Mêmes services autorisés que la contrainte SQL : pas de requête vers une adresse arbitraire (SSRF).
const HOTES_AUTORISES = /^(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)$/
const ENDPOINT_AUTORISE = /^https:\/\/(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)\//

// Double contrôle : le texte ET l'adresse telle qu'elle sera vraiment appelée.
function endpointAutorise(e: unknown): e is string {
  if (typeof e !== 'string' || e.length > 1000 || !ENDPOINT_AUTORISE.test(e)) return false
  try {
    const u = new URL(e)
    return u.protocol === 'https:' && u.port === '' && u.username === '' && u.password === '' && HOTES_AUTORISES.test(u.hostname)
  } catch {
    return false
  }
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'apikey, authorization, content-type, x-client-info',
  'Access-Control-Max-Age': '86400',
}

type ClesVapid = { vapid_public: string; vapid_private: string }

// Gardées en mémoire : un GET répété ne relit pas la base à chaque fois.
let clesEnCache: ClesVapid | null = null

async function clesVapid(): Promise<ClesVapid> {
  if (clesEnCache) return clesEnCache
  const { data, error } = await supabase.from('config_push').select('vapid_public, vapid_private').eq('id', 1).maybeSingle()
  if (error) throw error
  if (data) return (clesEnCache = data)
  // Premier appel : on génère la paire. "ignoreDuplicates" évite d'écraser
  // une paire créée au même moment par un autre appel ; on relit ensuite
  // la paire gagnante pour que tout le monde utilise la même.
  const k = webpush.generateVAPIDKeys()
  const ins = await supabase.from('config_push')
    .upsert({ id: 1, vapid_public: k.publicKey, vapid_private: k.privateKey }, { onConflict: 'id', ignoreDuplicates: true })
  if (ins.error) throw ins.error
  const relu = await supabase.from('config_push').select('vapid_public, vapid_private').eq('id', 1).single()
  if (relu.error) throw relu.error
  return (clesEnCache = relu.data)
}

async function envoyerNotifs(): Promise<Response> {
  const cles = await clesVapid()
  webpush.setVapidDetails(SUJET_VAPID, cles.vapid_public, cles.vapid_private)

  const maintenant = Date.now()
  const limite = new Date(maintenant).toISOString()
  const plancher = new Date(maintenant - RETARD_MAX_MS).toISOString()

  const { data: dues, error: e1 } = await supabase.from('notifs_repos')
    .select('id').eq('envoyee', false).lte('envoi_prevu', limite).gt('envoi_prevu', plancher)
    .order('envoi_prevu').limit(MAX_NOTIFS_PAR_APPEL)
  if (e1) throw e1
  if (!dues?.length) return Response.json({ notifs: 0, envoyees: 0 })

  // On "réserve" les notifs dues en les marquant envoyées : pas de doublon
  // si deux appels se chevauchent. On revérifie l'heure : une notif décalée
  // entre-temps par le téléphone n'est pas envoyée en avance.
  const { data: notifs, error: e2 } = await supabase.from('notifs_repos')
    .update({ envoyee: true }).in('id', dues.map((n) => n.id)).eq('envoyee', false).lte('envoi_prevu', limite)
    .select('id, user_id, titre, corps')
  if (e2) throw e2

  const abonnementsParCompte = new Map<string, { endpoint: string; p256dh: string; auth: string }[]>()
  let envoyees = 0
  for (const n of notifs ?? []) {
    if (!abonnementsParCompte.has(n.user_id)) {
      const { data, error } = await supabase.from('abonnements_push')
        .select('endpoint, p256dh, auth').eq('user_id', n.user_id).limit(10)
      if (error) console.error('Lecture des abonnements échouée')
      abonnementsParCompte.set(n.user_id, data ?? [])
    }
    const message = JSON.stringify({ titre: String(n.titre).slice(0, 80), corps: String(n.corps ?? '').slice(0, 200) })
    for (const a of abonnementsParCompte.get(n.user_id)!) {
      if (!endpointAutorise(a.endpoint)) continue
      try {
        await webpush.sendNotification(
          { endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } },
          message,
          { TTL: 120, urgency: 'high', timeout: 10000 },
        )
        envoyees++
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode
        // Abonnement expiré (appli supprimée, notifs désactivées…) : on le retire.
        if (code === 404 || code === 410) await supabase.from('abonnements_push').delete().eq('endpoint', a.endpoint)
        else console.error('Push échoué', code ?? 'réseau')
      }
    }
  }
  return Response.json({ notifs: notifs?.length ?? 0, envoyees })
}

Deno.serve(async (req) => {
  try {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })

    if (req.method === 'GET') {
      const { vapid_public } = await clesVapid()
      return Response.json({ clePublique: vapid_public }, { headers: { ...CORS, 'Cache-Control': 'public, max-age=3600' } })
    }

    if (req.method === 'POST') {
      const horodatage = req.headers.get('x-cron-horodatage') ?? ''
      const signature = req.headers.get('x-cron-signature') ?? ''
      // Format vérifié avant toute requête en base.
      if (!/^[0-9]{10,12}$/.test(horodatage) || !/^[0-9a-f]{64}$/.test(signature)) {
        return new Response('Non autorisé', { status: 401 })
      }
      const { data: ok, error } = await supabase.rpc('verifier_appel_cron', { horodatage: Number(horodatage), signature })
      if (error || ok !== true) return new Response('Non autorisé', { status: 401 })
      return await envoyerNotifs()
    }

    return new Response('Méthode non autorisée', { status: 405, headers: { Allow: 'GET, POST, OPTIONS' } })
  } catch (e) {
    // Détail dans les logs seulement, jamais dans la réponse.
    console.error('send-push', (e as Error).message)
    return new Response('Erreur interne', { status: 500 })
  }
})
