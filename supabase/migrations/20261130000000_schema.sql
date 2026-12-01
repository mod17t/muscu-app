-- =====================================================================
-- App Muscu — schéma Supabase (diagramme de classes validé + Pesee)
-- À exécuter une fois dans Supabase > SQL Editor.
--
-- Sécurité :
--   * RLS sur toutes les tables : chacun ne voit que ses lignes.
--   * Le rôle "anon" (visiteur non connecté) n'a aucun droit sur les tables.
--   * Contraintes de taille et de bornes sur chaque colonne.
--   * Inscriptions sur invitation : le propriétaire, puis les emails autorisés.
--   * Notifications : endpoints limités aux services de push officiels
--     (pas de requête vers une adresse arbitraire), quotas par utilisateur.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- Inscriptions sur invitation ----------
-- Le premier compte (le propriétaire) peut toujours se créer.
-- Ensuite, seuls les emails ajoutés à public.emails_autorises peuvent s'inscrire.
-- Ajouter quelqu'un (SQL Editor) :
--   insert into public.emails_autorises (email) values ('prenom@exemple.fr');
create table public.emails_autorises (
  email      text primary key check (email = lower(email) and char_length(email) between 3 and 254 and email like '%_@_%'),
  ajoute_le  timestamptz not null default now()
);
alter table public.emails_autorises enable row level security;
revoke all on public.emails_autorises from anon, authenticated;
-- Aucune policy : la liste n'est lisible ni modifiable depuis l'appli.

create or replace function public.inscription_sur_invitation() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Verrou : deux inscriptions au même moment sont traitées l'une après l'autre.
  perform pg_advisory_xact_lock(hashtextextended('muscu:inscription', 0));
  if exists (select 1 from auth.users)
     and not exists (select 1 from public.emails_autorises where email = lower(coalesce(new.email, ''))) then
    raise exception 'Inscriptions fermées : demande une invitation au propriétaire de l''appli.';
  end if;
  return new;
end $$;
revoke all on function public.inscription_sur_invitation() from public, anon, authenticated;
create trigger inscription_sur_invitation before insert on auth.users
  for each row execute function public.inscription_sur_invitation();

-- ---------- synced_at mis à jour par le serveur à chaque écriture ----------
create or replace function public.maj_synced_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.synced_at := clock_timestamp();
  return new;
end $$;

-- ---------- Tables synchronisées avec le téléphone ----------

create table public.exercices (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  id         text not null check (char_length(id) between 1 and 64),
  nom        text not null check (char_length(nom) between 1 and 100),
  muscle     text check (char_length(muscle) <= 60),
  type       text not null default 'charge' check (type in ('charge', 'corps', 'duree')),
  updated_at bigint not null check (updated_at >= 0),
  deleted    boolean not null default false,
  synced_at  timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.programmes (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  id         text not null check (char_length(id) between 1 and 64),
  nom        text not null check (char_length(nom) between 1 and 100),
  categorie  text not null default 'perso' check (categorie in ('principal', 'bonus', 'perso')),
  ordre      integer not null default 0 check (ordre between 0 and 100000),
  duree      text check (char_length(duree) <= 40),
  updated_at bigint not null check (updated_at >= 0),
  deleted    boolean not null default false,
  synced_at  timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.lignes_programme (
  user_id        uuid not null default auth.uid() references auth.users on delete cascade,
  id             text not null check (char_length(id) between 1 and 64),
  programme_id   text not null check (char_length(programme_id) between 1 and 64),
  exercice_id    text not null check (char_length(exercice_id) between 1 and 64),
  ordre          integer not null default 0 check (ordre between 0 and 100000),
  series_cibles  integer not null default 3 check (series_cibles between 1 and 50),
  reps_cibles    text check (char_length(reps_cibles) <= 30),
  repos_secondes integer not null default 90 check (repos_secondes between 0 and 3600),
  updated_at     bigint not null check (updated_at >= 0),
  deleted        boolean not null default false,
  synced_at      timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.seances (
  user_id        uuid not null default auth.uid() references auth.users on delete cascade,
  id             text not null check (char_length(id) between 1 and 64),
  date           date not null check (date between '2000-01-01' and '2100-12-31'),
  programme_id   text check (char_length(programme_id) <= 64),
  nom_programme  text check (char_length(nom_programme) <= 100),
  debut          bigint not null check (debut >= 0),
  fin            bigint check (fin >= 0),
  note           text check (char_length(note) <= 2000),
  updated_at     bigint not null check (updated_at >= 0),
  deleted        boolean not null default false,
  synced_at      timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.series (
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  id          text not null check (char_length(id) between 1 and 64),
  seance_id   text not null check (char_length(seance_id) between 1 and 64),
  exercice_id text not null check (char_length(exercice_id) between 1 and 64),
  numero      integer not null check (numero between 1 and 200),
  poids_kg    numeric(6, 2) check (poids_kg between 0 and 1000),
  reps        integer check (reps between 0 and 1000),
  duree_s     integer check (duree_s between 0 and 36000),
  faite_a     bigint not null check (faite_a >= 0),
  updated_at  bigint not null check (updated_at >= 0),
  deleted     boolean not null default false,
  synced_at   timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.jours_presence (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  date       date not null check (date between '2000-01-01' and '2100-12-31'),
  statut     text not null check (statut in ('PRESENT', 'ABSENT', 'REPOS', 'MALADE')),
  source     text not null default 'MANUEL' check (source in ('AUTO', 'MANUEL')),
  updated_at bigint not null check (updated_at >= 0),
  deleted    boolean not null default false,
  synced_at  timestamptz not null default now(),
  primary key (user_id, date)
);

create table public.pesees (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  date       date not null check (date between '2000-01-01' and '2100-12-31'),
  poids_kg   numeric(5, 2) not null check (poids_kg between 20 and 400),
  updated_at bigint not null check (updated_at >= 0),
  deleted    boolean not null default false,
  synced_at  timestamptz not null default now(),
  primary key (user_id, date)
);

-- Triggers, index, RLS et droits pour les 7 tables synchronisées
do $$
declare t text;
begin
  foreach t in array array['exercices', 'programmes', 'lignes_programme', 'seances', 'series', 'jours_presence', 'pesees'] loop
    execute format('create trigger %I before insert or update on public.%I for each row execute function public.maj_synced_at()', t || '_synced_at', t);
    execute format('create index %I on public.%I (user_id, synced_at)', t || '_sync_idx', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t || '_proprietaire', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- ---------- Notifications de fin de repos (cloud uniquement) ----------

-- Services de push officiels uniquement (Apple, Google, Mozilla, Microsoft).
create or replace function public.endpoint_push_valide(e text) returns boolean
language sql immutable set search_path = '' as $$
  select char_length(e) <= 1000 and e ~ '^https://(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)/[A-Za-z0-9._~:/?#@!$&''()*+,;=%-]+$'
$$;
-- Utile seulement à la contrainte ci-dessous (appelée avec les droits de l'utilisateur).
revoke all on function public.endpoint_push_valide(text) from public, anon;
grant execute on function public.endpoint_push_valide(text) to authenticated, service_role;

create table public.abonnements_push (
  endpoint   text primary key check (public.endpoint_push_valide(endpoint)),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  p256dh     text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}$'),
  auth       text not null check (auth ~ '^[A-Za-z0-9_-]{16,32}$'),
  created_at timestamptz not null default now()
);
create index abonnements_push_user on public.abonnements_push (user_id);

create table public.notifs_repos (
  id          uuid primary key,
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  envoi_prevu timestamptz not null,
  titre       text not null check (char_length(titre) between 1 and 80),
  corps       text check (char_length(corps) <= 200),
  envoyee     boolean not null default false,
  created_at  timestamptz not null default now()
);
create index notifs_repos_a_envoyer on public.notifs_repos (envoi_prevu) where not envoyee;
create index notifs_repos_user on public.notifs_repos (user_id, created_at);

-- Quotas (anti-abus) :
--   * 10 appareils max par compte ;
--   * 5 notifs en attente max, envoi prévu dans l'heure qui vient ;
--   * 120 notifs max créées par heure (une par série : c'est très large).
-- Une notif en retard de plus de 10 min n'est plus envoyée (voir migration cron).
create or replace function public.quotas_push() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Un verrou par compte : deux requêtes simultanées ne peuvent pas dépasser les quotas.
  perform pg_advisory_xact_lock(hashtextextended('muscu:quotas:' || new.user_id::text, 0));
  if tg_table_name = 'abonnements_push' then
    -- Ré-enregistrer un appareil déjà connu (upsert) n'en ajoute pas un nouveau.
    if not exists (select 1 from public.abonnements_push where endpoint = new.endpoint)
       and (select count(*) from public.abonnements_push where user_id = new.user_id) >= 10 then
      raise exception 'Trop d''appareils abonnés aux notifications.';
    end if;
  elsif tg_op = 'INSERT' then
    if new.envoi_prevu > now() + interval '1 hour' or new.envoi_prevu < now() - interval '1 minute' then
      raise exception 'Heure de notification invalide.';
    end if;
    if (select count(*) from public.notifs_repos
        where user_id = new.user_id and not envoyee and envoi_prevu > now() - interval '10 minutes') >= 5 then
      raise exception 'Trop de notifications en attente.';
    end if;
    if (select count(*) from public.notifs_repos
        where user_id = new.user_id and created_at > now() - interval '1 hour') >= 120 then
      raise exception 'Trop de notifications cette heure-ci.';
    end if;
  elsif new.envoi_prevu is distinct from old.envoi_prevu then
    -- Seule l'heure est contrôlée quand on la décale. Le passage à "envoyee"
    -- par l'edge function ne doit jamais être bloqué, même pour une notif en retard.
    if new.envoi_prevu > now() + interval '1 hour' or new.envoi_prevu < now() - interval '1 minute' then
      raise exception 'Heure de notification invalide.';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.quotas_push() from public, anon, authenticated;
create trigger quotas_abonnements before insert on public.abonnements_push for each row execute function public.quotas_push();
create trigger quotas_notifs before insert or update of envoi_prevu on public.notifs_repos for each row execute function public.quotas_push();

alter table public.abonnements_push enable row level security;
alter table public.notifs_repos enable row level security;
create policy abonnements_proprietaire on public.abonnements_push for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy notifs_lecture on public.notifs_repos for select to authenticated
  using (user_id = (select auth.uid()));
create policy notifs_ajout on public.notifs_repos for insert to authenticated
  with check (user_id = (select auth.uid()));
-- Une notif déjà envoyée ne peut plus être décalée ni effacée par le téléphone
-- (sinon on pourrait effacer l'historique et contourner le quota horaire).
create policy notifs_decalage on public.notifs_repos for update to authenticated
  using (user_id = (select auth.uid()) and not envoyee) with check (user_id = (select auth.uid()));
create policy notifs_annulation on public.notifs_repos for delete to authenticated
  using (user_id = (select auth.uid()) and not envoyee);

-- Droits colonne par colonne : le téléphone ne peut pas toucher user_id ni "envoyee".
revoke all on public.abonnements_push, public.notifs_repos from anon, authenticated;
grant select, delete on public.abonnements_push to authenticated;
grant insert (endpoint, p256dh, auth) on public.abonnements_push to authenticated;
grant update (endpoint, p256dh, auth) on public.abonnements_push to authenticated;
grant select, delete on public.notifs_repos to authenticated;
grant insert (id, envoi_prevu, titre, corps) on public.notifs_repos to authenticated;
grant update (envoi_prevu) on public.notifs_repos to authenticated;
-- Edge function (rôle service) : droits écrits noir sur blanc, sans dépendre
-- des droits par défaut du projet.
grant select, delete on public.abonnements_push to service_role;
grant select, update on public.notifs_repos to service_role;

-- ---------- Clés VAPID (générées par l'edge function, jamais visibles côté téléphone) ----------
create table public.config_push (
  id            integer primary key default 1 check (id = 1),
  vapid_public  text not null,
  vapid_private text not null,
  created_at    timestamptz not null default now()
);
alter table public.config_push enable row level security;
revoke all on public.config_push from anon, authenticated;
grant select, insert on public.config_push to service_role;
-- Aucune policy : seul le rôle service (edge function) y accède.
