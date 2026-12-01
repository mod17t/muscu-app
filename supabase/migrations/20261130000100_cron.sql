-- =====================================================================
-- Envoi des notifications de fin de repos
-- À exécuter APRÈS avoir déployé l'edge function send-push.
-- Adresse du projet : ligne "url_projet" ci-dessous (à changer si le projet
-- change). Le script refuse toute adresse qui n'a pas la forme
-- https://<identifiant de 20 caractères>.supabase.co ; relancé avec une
-- nouvelle adresse, il la met à jour sans changer le secret.
--
-- Le secret partagé entre le cron et l'edge function est généré ici,
-- au hasard, et rangé dans le Vault : personne n'a à le taper ni à le voir.
-- =====================================================================

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

do $$
declare
  url_projet constant text := 'https://ccmgwtggbjvajzzbvtwn.supabase.co';
  id_url uuid;
begin
  -- Garde-fou : le secret du cron ne part jamais vers une adresse mal recopiée.
  if url_projet !~ '^https://[a-z0-9]{20}\.supabase\.co$' then
    raise exception 'Adresse du projet invalide (%) : attendu https://<identifiant du projet>.supabase.co', url_projet;
  end if;
  select id into id_url from vault.secrets where name = 'project_url';
  if id_url is null then
    perform vault.create_secret(url_projet, 'project_url');
  else
    -- Script relancé (par exemple après une erreur d'adresse) : on met à jour.
    perform vault.update_secret(id_url, url_projet);
  end if;
  if not exists (select 1 from vault.secrets where name = 'cron_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'cron_secret');
  end if;
end $$;

-- Le secret ne quitte jamais la base. Le cron envoie seulement l'heure d'appel et
-- une signature HMAC de cette heure (valable 60 s). Les requêtes en attente de
-- pg_net sont lisibles par les rôles connectés à la base : une signature copiée
-- là ne sert qu'une minute, et seulement à déclencher un envoi déjà prévu.
drop function if exists public.verifier_secret_cron(text);

-- Utilisée par l'edge function (rôle service uniquement) pour vérifier l'appel du cron.
-- On compare des empreintes SHA-256 : la durée de la comparaison ne révèle rien.
create or replace function public.verifier_appel_cron(horodatage bigint, signature text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    abs(extract(epoch from now()) - horodatage) <= 60
    and extensions.digest(signature, 'sha256') = extensions.digest(encode(extensions.hmac(
          horodatage::text,
          (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret'),
          'sha256'), 'hex'), 'sha256'),
    false)
$$;
revoke all on function public.verifier_appel_cron(bigint, text) from public, anon, authenticated;
grant execute on function public.verifier_appel_cron(bigint, text) to service_role;

-- Appelée toutes les 5 secondes. Ne fait qu'une petite requête SQL ;
-- l'edge function n'est appelée que s'il y a vraiment une notif à envoyer.
-- Une notif en retard de plus de 10 min est ignorée : sinon, si l'envoi échoue,
-- l'edge function serait rappelée toutes les 5 s pendant des jours.
create or replace function public.declencher_notifs() returns void
language plpgsql security definer set search_path = '' as $$
declare
  horodatage text;
begin
  if exists (select 1 from public.notifs_repos
             where not envoyee and envoi_prevu <= now() and envoi_prevu > now() - interval '10 minutes') then
    horodatage := floor(extract(epoch from now()))::bigint::text;
    perform net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/send-push',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-cron-horodatage', horodatage,
        'x-cron-signature', encode(extensions.hmac(
          horodatage,
          (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret'),
          'sha256'), 'hex')
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 10000
    );
  end if;
end $$;
revoke all on function public.declencher_notifs() from public, anon, authenticated;

select cron.schedule('notifs-repos', '5 seconds', 'select public.declencher_notifs()');

-- Ménage : notifs périmées, anciennes notifs et historique du cron
-- (sinon il grossit vite avec un job toutes les 5 s).
select cron.schedule('menage-notifs', '17 * * * *', $$
  delete from public.notifs_repos where not envoyee and envoi_prevu < now() - interval '10 minutes';
  delete from public.notifs_repos where created_at < now() - interval '2 days';
  delete from cron.job_run_details where end_time < now() - interval '1 day';
$$);
