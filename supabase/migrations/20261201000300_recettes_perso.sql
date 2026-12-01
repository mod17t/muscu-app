-- =====================================================================
-- v6 : recettes créées dans l'appli, PARTAGÉES entre les comptes invités
-- (choix validé par Kader : « recettes communes »).
-- Lecture : tout compte connecté (l'inscription est sur invitation : Kader et Morgane).
-- Écriture : seulement l'auteur, sur ses propres recettes. Rien pour "anon".
-- Le reste des données (séances, poids, courses, menus…) reste strictement privé.
-- =====================================================================

create table public.recettes_perso (
  id          text not null primary key check (char_length(id) between 1 and 64),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  nom         text not null check (char_length(btrim(nom)) between 2 and 80),
  moment      text not null check (moment in ('matin', 'repas', 'collation')),
  pour        text not null check (pour in ('tous', 'kader', 'morgane')),
  minutes     integer not null check (minutes between 1 and 600),
  portions    integer not null check (portions between 1 and 12),
  -- 1 à 25 ingrédients [aliment, quantité, unité ?] ; 0 à 15 étapes de texte.
  ingredients jsonb not null check (
                jsonb_typeof(ingredients) = 'array'
                and jsonb_array_length(ingredients) between 1 and 25
                and octet_length(ingredients::text) <= 3000
                and not jsonb_path_exists(ingredients, 'strict $[*] ? (@.type() != "array")')
              ),
  etapes      jsonb not null default '[]' check (
                jsonb_typeof(etapes) = 'array'
                and jsonb_array_length(etapes) <= 15
                and octet_length(etapes::text) <= 8000
                and not jsonb_path_exists(etapes, 'strict $[*] ? (@.type() != "string")')
              ),
  auteur      text check (auteur is null or char_length(auteur) <= 30),
  updated_at  bigint not null check (updated_at >= 0),
  deleted     boolean not null default false,
  synced_at   timestamptz not null default now(),
  unique (user_id, id)
);

create trigger recettes_perso_quota before insert on public.recettes_perso for each row execute function public.quota_lignes();
create trigger recettes_perso_synced_at before insert or update on public.recettes_perso for each row execute function public.maj_synced_at();
create index recettes_perso_sync_idx on public.recettes_perso (synced_at);

alter table public.recettes_perso enable row level security;
-- Tout compte connecté lit toutes les recettes (partage) ...
create policy recettes_perso_lecture on public.recettes_perso for select to authenticated using (true);
-- ... mais chacun n'écrit, ne modifie et ne supprime que les siennes.
create policy recettes_perso_ajout on public.recettes_perso for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy recettes_perso_modif on public.recettes_perso for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy recettes_perso_suppression on public.recettes_perso for delete to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.recettes_perso from anon, authenticated;
grant select, insert, update, delete on public.recettes_perso to authenticated;
