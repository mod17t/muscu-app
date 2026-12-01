-- =====================================================================
-- v4 : liste de courses et recettes favorites (synchronisées comme le reste).
-- Mêmes règles que les autres tables : RLS (chacun ses lignes), aucun droit
-- pour "anon", contraintes de taille, plus un quota de lignes par compte.
-- =====================================================================

create table public.courses (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  id         text not null check (id ~ '^[a-z0-9-]{1,64}$'),
  nom        text not null check (char_length(nom) between 1 and 80),
  rayon      text not null default 'autre'
             check (rayon in ('fruits-legumes', 'boulangerie', 'boucherie', 'frais', 'epicerie', 'petit-dej', 'surgeles', 'boissons', 'autre')),
  qte        numeric(10, 2) check (qte between 0 and 100000),
  unite      text check (unite in ('g', 'ml', 'pc')),
  coche      boolean not null default false,
  updated_at bigint not null check (updated_at >= 0),
  deleted    boolean not null default false,
  synced_at  timestamptz not null default now(),
  primary key (user_id, id),
  -- Une quantité a toujours une unité, et inversement.
  check ((qte is null) = (unite is null))
);

create table public.recettes_favorites (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  id         text not null check (id ~ '^[a-z0-9-]{1,64}$'),
  updated_at bigint not null check (updated_at >= 0),
  deleted    boolean not null default false,
  synced_at  timestamptz not null default now(),
  primary key (user_id, id)
);

-- Quota anti-abus : 2 000 lignes max par compte et par table. Les id sont fixes
-- (un article = une ligne, réutilisée), donc on n'en approche jamais en usage normal.
-- Mettre à jour une ligne existante (upsert de la synchro) est toujours permis.
create or replace function public.quota_lignes() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n bigint;
begin
  perform pg_advisory_xact_lock(hashtextextended('muscu:quota:' || tg_table_name || ':' || new.user_id::text, 0));
  execute format('select count(*) from public.%I where user_id = $1 and id = $2', tg_table_name) into n using new.user_id, new.id;
  if n > 0 then return new; end if;
  execute format('select count(*) from public.%I where user_id = $1', tg_table_name) into n using new.user_id;
  if n >= 2000 then
    raise exception 'Trop de lignes dans %.', tg_table_name;
  end if;
  return new;
end $$;
revoke all on function public.quota_lignes() from public, anon, authenticated;

create trigger courses_quota before insert on public.courses for each row execute function public.quota_lignes();
create trigger recettes_favorites_quota before insert on public.recettes_favorites for each row execute function public.quota_lignes();

-- Triggers, index, RLS et droits, comme les 7 premières tables synchronisées.
do $$
declare t text;
begin
  foreach t in array array['courses', 'recettes_favorites'] loop
    execute format('create trigger %I before insert or update on public.%I for each row execute function public.maj_synced_at()', t || '_synced_at', t);
    execute format('create index %I on public.%I (user_id, synced_at)', t || '_sync_idx', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t || '_proprietaire', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
