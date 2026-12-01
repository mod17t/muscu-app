-- =====================================================================
-- v5 : menu de la semaine (un par profil nutrition), synchronisé comme le reste.
-- Mêmes règles : RLS (chacun ses lignes), aucun droit pour "anon", contraintes
-- de forme et de taille, quota de lignes.
-- =====================================================================

create table public.menus (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  id         text not null check (id in ('kader', 'morgane')),
  debut      date not null check (debut between '2000-01-01' and '2100-12-31'),
  -- 1 à 7 jours, chacun un objet ; taille bornée (l'appli vérifie aussi le détail).
  jours      jsonb not null check (
               jsonb_typeof(jours) = 'array'
               and jsonb_array_length(jours) between 1 and 7
               and octet_length(jours::text) <= 4096
               and not jsonb_path_exists(jours, '$[*] ? (@.type() != "object")')
             ),
  graine     bigint not null default 0 check (graine between 0 and 4294967295),
  updated_at bigint not null check (updated_at >= 0),
  deleted    boolean not null default false,
  synced_at  timestamptz not null default now(),
  primary key (user_id, id)
);

create trigger menus_quota before insert on public.menus for each row execute function public.quota_lignes();
create trigger menus_synced_at before insert or update on public.menus for each row execute function public.maj_synced_at();
create index menus_sync_idx on public.menus (user_id, synced_at);

alter table public.menus enable row level security;
create policy menus_proprietaire on public.menus for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.menus from anon, authenticated;
grant select, insert, update, delete on public.menus to authenticated;
