-- =====================================================================
-- App Muscu — schéma Supabase (diagramme de classes validé + Pesee)
-- À exécuter une fois dans Supabase > SQL Editor.
--
-- Sécurité :
--   * RLS sur toutes les tables : chacun ne voit que ses lignes.
--   * Le rôle "anon" (visiteur non connecté) n'a aucun droit sur les tables.
--   * Contraintes de taille et de bornes sur chaque colonne.
--   * Un seul compte peut exister (appli personnelle).
--   * Notifications : endpoints limités aux services de push officiels
--     (pas de requête vers une adresse arbitraire), quotas par utilisateur.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- Un seul compte : le premier inscrit ----------
create or replace function public.un_seul_compte() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from auth.users) then
    raise exception 'Inscriptions fermées : appli réservée à son propriétaire.';
  end if;
  return new;
end $$;
revoke all on function public.un_seul_compte() from public, anon, authenticated;
create trigger un_seul_compte before insert on auth.users
  for each row execute function public.un_seul_compte();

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
create index notifs_repos_user on public.notifs_repos (user_id);

-- Quotas : 10 appareils max, 5 notifs en attente max, envoi dans l'heure qui vient.
create or replace function public.quotas_push() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'abonnements_push' and tg_op = 'INSERT' then
    if (select count(*) from public.abonnements_push where user_id = new.user_id) >= 10 then
      raise exception 'Trop d''appareils abonnés aux notifications.';
    end if;
  elsif tg_table_name = 'notifs_repos' then
    if new.envoi_prevu > now() + interval '1 hour' or new.envoi_prevu < now() - interval '1 minute' then
      raise exception 'Heure de notification invalide.';
    end if;
    if tg_op = 'INSERT' and (select count(*) from public.notifs_repos where user_id = new.user_id and not envoyee) >= 5 then
      raise exception 'Trop de notifications en attente.';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.quotas_push() from public, anon, authenticated;
create trigger quotas_abonnements before insert on public.abonnements_push for each row execute function public.quotas_push();
create trigger quotas_notifs before insert or update on public.notifs_repos for each row execute function public.quotas_push();

alter table public.abonnements_push enable row level security;
alter table public.notifs_repos enable row level security;
create policy abonnements_proprietaire on public.abonnements_push for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy notifs_proprietaire on public.notifs_repos for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Droits colonne par colonne : le téléphone ne peut pas toucher user_id ni "envoyee".
revoke all on public.abonnements_push, public.notifs_repos from anon, authenticated;
grant select, delete on public.abonnements_push to authenticated;
grant insert (endpoint, p256dh, auth) on public.abonnements_push to authenticated;
grant update (endpoint, p256dh, auth) on public.abonnements_push to authenticated;
grant select, delete on public.notifs_repos to authenticated;
grant insert (id, envoi_prevu, titre, corps) on public.notifs_repos to authenticated;
grant update (envoi_prevu) on public.notifs_repos to authenticated;

-- ---------- Clés VAPID (générées par l'edge function, jamais visibles côté téléphone) ----------
create table public.config_push (
  id            integer primary key default 1 check (id = 1),
  vapid_public  text not null,
  vapid_private text not null,
  created_at    timestamptz not null default now()
);
alter table public.config_push enable row level security;
revoke all on public.config_push from anon, authenticated;
-- Aucune policy : seul le rôle service (edge function) y accède.
