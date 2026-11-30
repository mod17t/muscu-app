-- =====================================================================
-- Envoi des notifications de fin de repos
-- À exécuter APRÈS avoir déployé l'edge function send-push
-- et créé les deux secrets du Vault (voir README, étape 4).
-- =====================================================================

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Appelée toutes les 5 secondes. Ne fait qu'une petite requête SQL ;
-- l'edge function n'est appelée que s'il y a vraiment une notif à envoyer
-- (ça reste dans les quotas gratuits).
create or replace function public.declencher_notifs() returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.notifs_repos where not envoyee and envoi_prevu <= now()) then
    perform net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/send-push',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 10000
    );
  end if;
end $$;

revoke execute on function public.declencher_notifs() from public, anon, authenticated;

select cron.schedule('notifs-repos', '5 seconds', 'select public.declencher_notifs()');

-- Ménage : anciennes notifs et historique du cron (sinon il grossit vite avec un job toutes les 5 s).
select cron.schedule('menage-notifs', '17 * * * *', $$
  delete from public.notifs_repos where created_at < now() - interval '2 days';
  delete from cron.job_run_details where end_time < now() - interval '1 day';
$$);
