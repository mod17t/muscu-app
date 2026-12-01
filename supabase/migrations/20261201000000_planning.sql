-- v3 : plusieurs plannings au choix (V-Taper 4 jours, Upper Lower Full, Morgane…)
-- null = programme commun à tous les plannings (entraînements perso).
alter table public.programmes
  add column planning text check (planning is null or planning ~ '^[a-z0-9-]{1,40}$');
