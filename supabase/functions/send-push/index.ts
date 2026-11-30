// Edge function : envoie les notifications de fin de repos arrivées à échéance.
// Appelée par le cron Postgres (voir supabase/migrations/*_cron_notifs.sql).
import webpush from 'npm:web-push@3.6.7'
import { createClient } from 'npm:@supabase/supabase-js@2'

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

webpush.setVapidDetails(
  Deno.env.get('VAPID_SUBJECT') ?? 'mailto:contact@example.com',
  Deno.env.get('VAPID_PUBLIC_KEY')!,
  Deno.env.get('VAPID_PRIVATE_KEY')!,
)

Deno.serve(async (req) => {
  if (req.headers.get('x-cron-secret') !== Deno.env.get('CRON_SECRET')) {
    return new Response('Non autorisé', { status: 401 })
  }

  // On "réserve" les notifs dues en les marquant envoyées : pas de doublon
  // si deux appels se chevauchent.
  const { data: notifs, error } = await supabase
    .from('notifs_repos')
    .update({ envoyee: true })
    .eq('envoyee', false)
    .lte('envoi_prevu', new Date().toISOString())
    .select()
  if (error) return new Response(error.message, { status: 500 })

  let envoyees = 0
  for (const n of notifs ?? []) {
    const { data: abonnements } = await supabase.from('abonnements_push').select('*').eq('user_id', n.user_id)
    for (const a of abonnements ?? []) {
      try {
        await webpush.sendNotification(
          { endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } },
          JSON.stringify({ titre: n.titre, corps: n.corps }),
          { TTL: 120, urgency: 'high' },
        )
        envoyees++
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode
        // Abonnement expiré (appli supprimée, notifs désactivées…) : on le retire.
        if (code === 404 || code === 410) await supabase.from('abonnements_push').delete().eq('endpoint', a.endpoint)
        else console.error('Push échoué', code, (e as Error).message)
      }
    }
  }

  return Response.json({ notifs: notifs?.length ?? 0, envoyees })
})
