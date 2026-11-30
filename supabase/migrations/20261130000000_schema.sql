-- =====================================================================
-- App Muscu — schéma Supabase (reprend le diagramme de classes validé)
-- À exécuter une fois dans Supabase > SQL Editor.
-- =====================================================================

-- Met à jour synced_at à chaque écriture : la synchro récupère
-- tout ce qui a changé depuis la dernière réception.
create or replace function public.maj_synced_at() returns trigger
language plpgsql as $$
begin
  new.synced_at := clock_timestamp();
  return new;
end $$;

-- ---------- Tables synchronisées avec le téléphone ----------

create table public.exercices (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  id         text not null,
  nom        text not null,
  muscle     text,
  type       text not null default 'charge' check (type in ('charge', 'corps', 'duree')),
  updated_at bigint not null,
  deleted    boolean not null default false,
  synced_at  timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.programmes (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  id         text not null,
  nom        text not null,
  categorie  text not null default 'perso' check (categorie in ('principal', 'bonus', 'perso')),
  ordre      integer not null default 0,
  duree      text,
  updated_at bigint not null,
  deleted    boolean not null default false,
  synced_at  timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.lignes_programme (
  user_id        uuid not null default auth.uid() references auth.users on delete cascade,
  id             text not null,
  programme_id   text not null,
  exercice_id    text not null,
  ordre          integer not null default 0,
  series_cibles  integer not null default 3,
  reps_cibles    text,
  repos_secondes integer not null default 90,
  updated_at     bigint not null,
  deleted        boolean not null default false,
  synced_at      timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.seances (
  user_id        uuid not null default auth.uid() references auth.users on delete cascade,
  id             text not null,
  date           date not null,
  programme_id   text,
  nom_programme  text,
  debut          bigint not null,
  fin            bigint,
  note           text,
  updated_at     bigint not null,
  deleted        boolean not null default false,
  synced_at      timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.series (
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  id          text not null,
  seance_id   text not null,
  exercice_id text not null,
  numero      integer not null,
  poids_kg    numeric(6, 2),
  reps        integer,
  duree_s     integer,
  faite_a     bigint not null,
  updated_at  bigint not null,
  deleted     boolean not null default false,
  synced_at   timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.jours_presence (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  date       date not null,
  statut     text not null check (statut in ('PRESENT', 'ABSENT', 'REPOS', 'MALADE')),
  source     text not null default 'MANUEL' check (source in ('AUTO', 'MANUEL')),
  updated_at bigint not null,
  deleted    boolean not null default false,
  synced_at  timestamptz not null default now(),
  primary key (user_id, date)
);

-- Triggers synced_at + index de synchro + sécurité (chacun ne voit que ses lignes)
do $$
declare t text;
begin
  foreach t in array array['exercices', 'programmes', 'lignes_programme', 'seances', 'series', 'jours_presence'] loop
    execute format('create trigger %I before insert or update on public.%I for each row execute function public.maj_synced_at()', t || '_synced_at', t);
    execute format('create index %I on public.%I (user_id, synced_at)', t || '_sync_idx', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t || '_proprietaire', t);
  end loop;
end $$;

-- ---------- Notifications de fin de repos (cloud uniquement) ----------

create table public.abonnements_push (
  endpoint   text primary key,
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);

create table public.notifs_repos (
  id          uuid primary key,
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  envoi_prevu timestamptz not null,
  titre       text not null,
  corps       text,
  envoyee     boolean not null default false,
  created_at  timestamptz not null default now()
);
create index notifs_repos_a_envoyer on public.notifs_repos (envoi_prevu) where not envoyee;

alter table public.abonnements_push enable row level security;
alter table public.notifs_repos enable row level security;
create policy abonnements_proprietaire on public.abonnements_push for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notifs_proprietaire on public.notifs_repos for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
