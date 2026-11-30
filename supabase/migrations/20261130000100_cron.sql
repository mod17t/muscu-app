-- =====================================================================
-- Envoi des notifications de fin de repos
-- À exécuter APRÈS avoir déployé l'edge function send-push.
-- Remplace VOTRE-PROJET par l'identifiant du projet Supabase.
--
-- Le secret partagé entre le cron et l'edge function est généré ici,
-- au hasard, et rangé dans le Vault : personne n'a à le taper ni à le voir.
-- =====================================================================

create extension if not exists pg_cron;
create extension if not exists pg_net;

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'project_url') then
    perform vault.create_secret('https://VOTRE-PROJET.supabase.co', 'project_url');
  end if;
  if not exists (select 1 from vault.secrets where name = 'cron_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'cron_secret');
  end if;
end $$;

-- Utilisée par l'edge function (rôle service uniquement) pour vérifier l'appel du cron.
create or replace function public.verifier_secret_cron(secret text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(secret = (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret'), false)
$$;
revoke all on function public.verifier_secret_cron(text) from public, anon, authenticated;
grant execute on function public.verifier_secret_cron(text) to service_role;

-- Appelée toutes les 5 secondes. Ne fait qu'une petite requête SQL ;
-- l'edge function n'est appelée que s'il y a vraiment une notif à envoyer.
create or replace function public.declencher_notifs() returns void
language plpgsql security definer set search_path = '' as $$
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
revoke all on function public.declencher_notifs() from public, anon, authenticated;

select cron.schedule('notifs-repos', '5 seconds', 'select public.declencher_notifs()');

-- Ménage : anciennes notifs et historique du cron (sinon il grossit vite avec un job toutes les 5 s).
select cron.schedule('menage-notifs', '17 * * * *', $$
  delete from public.notifs_repos where created_at < now() - interval '2 days';
  delete from cron.job_run_details where end_time < now() - interval '1 day';
$$);
