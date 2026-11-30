// Edge function "send-push"
//
//  GET  -> renvoie la clé publique VAPID (la crée au premier appel).
//          Information publique : le téléphone en a besoin pour s'abonner.
//  POST -> appelé par le cron Postgres avec un secret généré dans le Vault :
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

// Mêmes services autorisés que la contrainte SQL : pas de requête vers une adresse arbitraire (SSRF).
const ENDPOINT_AUTORISE = /^https:\/\/(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)\//

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'apikey, authorization, content-type, x-client-info',
  'Access-Control-Max-Age': '86400',
}

type ClesVapid = { vapid_public: string; vapid_private: string }

async function clesVapid(): Promise<ClesVapid> {
  const { data, error } = await supabase.from('config_push').select('vapid_public, vapid_private').eq('id', 1).maybeSingle()
  if (error) throw error
  if (data) return data
  // Premier appel : on génère la paire. "ignoreDuplicates" évite d'écraser
  // une paire créée au même moment par un autre appel.
  const k = webpush.generateVAPIDKeys()
  const ins = await supabase.from('config_push')
    .upsert({ id: 1, vapid_public: k.publicKey, vapid_private: k.privateKey }, { onConflict: 'id', ignoreDuplicates: true })
  if (ins.error) throw ins.error
  const relu = await supabase.from('config_push').select('vapid_public, vapid_private').eq('id', 1).single()
  if (relu.error) throw relu.error
  return relu.data
}

async function envoyerNotifs(): Promise<Response> {
  const cles = await clesVapid()
  webpush.setVapidDetails(SUJET_VAPID, cles.vapid_public, cles.vapid_private)

  // On "réserve" les notifs dues en les marquant envoyées : pas de doublon
  // si deux appels se chevauchent.
  const { data: dues, error: e1 } = await supabase.from('notifs_repos')
    .select('id').eq('envoyee', false).lte('envoi_prevu', new Date().toISOString())
    .order('envoi_prevu').limit(MAX_NOTIFS_PAR_APPEL)
  if (e1) throw e1
  if (!dues?.length) return Response.json({ notifs: 0, envoyees: 0 })

  const { data: notifs, error: e2 } = await supabase.from('notifs_repos')
    .update({ envoyee: true }).in('id', dues.map((n) => n.id)).eq('envoyee', false)
    .select('id, user_id, titre, corps')
  if (e2) throw e2

  let envoyees = 0
  for (const n of notifs ?? []) {
    const { data: abonnements } = await supabase.from('abonnements_push')
      .select('endpoint, p256dh, auth').eq('user_id', n.user_id).limit(10)
    const message = JSON.stringify({ titre: String(n.titre).slice(0, 80), corps: String(n.corps ?? '').slice(0, 200) })
    for (const a of abonnements ?? []) {
      if (!ENDPOINT_AUTORISE.test(a.endpoint)) continue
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
      const secret = req.headers.get('x-cron-secret') ?? ''
      if (!/^[0-9a-f]{64}$/.test(secret)) return new Response('Non autorisé', { status: 401 })
      const { data: ok, error } = await supabase.rpc('verifier_secret_cron', { secret })
      if (error || ok !== true) return new Response('Non autorisé', { status: 401 })
      return await envoyerNotifs()
    }

    return new Response('Méthode non autorisée', { status: 405, headers: { Allow: 'GET, POST, OPTIONS' } })
  } catch (e) {
    console.error('send-push', (e as Error).message)
    return new Response('Erreur interne', { status: 500 })
  }
})
