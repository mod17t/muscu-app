-- =====================================================================
-- v2 : suivi du poids de corps (classe Pesee)
-- =====================================================================

create table public.pesees (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  date       date not null,
  poids_kg   numeric(5, 2) not null,
  updated_at bigint not null,
  deleted    boolean not null default false,
  synced_at  timestamptz not null default now(),
  primary key (user_id, date)
);

create trigger pesees_synced_at before insert or update on public.pesees
  for each row execute function public.maj_synced_at();
create index pesees_sync_idx on public.pesees (user_id, synced_at);
alter table public.pesees enable row level security;
create policy pesees_proprietaire on public.pesees for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
