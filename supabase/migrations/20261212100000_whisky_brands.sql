-- Whisky catalog for the stamp rally. Lives in the same Supabase project ("drinks") as wine_brands and sake_brands.
-- Applied to the project on 2026-12-12 as migration create_whisky_brands; seeded from supabase/seed/whisky_brands.sql (156 brands).
create extension if not exists pg_trgm with schema extensions;

create table public.whisky_brands (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 120),
  name_en text check (char_length(name_en) <= 120),
  producer text not null check (char_length(producer) between 1 and 120),
  country text not null check (country = any (array['scotland','ireland','usa','canada','japan','australia','england','wales','france','sweden','taiwan','india','south_africa','new_zealand','other'])),
  area text check (area ~ '^[a-z_]{2,40}$'),
  region text check (char_length(region) <= 60),
  type text not null check (type = any (array['single_malt','blended_malt','blended','grain','pot_still','bourbon','rye','tennessee','american'])),
  styles text[] not null default '{}',
  description text check (char_length(description) <= 400),
  url text check (url ~ '^https?://'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (name, producer)
);
comment on column public.whisky_brands.area is 'Whisky area id used by the whisky app map (data/geo.js), e.g. islay, kentucky. Null when the brand has no mapped area.';
comment on column public.whisky_brands.styles is 'Short tags such as cask types or peat (e.g. シェリー樽, ピーテッド).';

create index whisky_brands_country_idx on public.whisky_brands (country);
create index whisky_brands_type_idx on public.whisky_brands (type);
create index whisky_brands_area_idx on public.whisky_brands (area);
create index whisky_brands_name_trgm_idx on public.whisky_brands using gin (name extensions.gin_trgm_ops);
create index whisky_brands_producer_trgm_idx on public.whisky_brands using gin (producer extensions.gin_trgm_ops);

create or replace function public.whisky_brands_touch() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger whisky_brands_touch before update on public.whisky_brands
for each row execute function public.whisky_brands_touch();

-- Anyone can read; nobody can write through the API (changes go through SQL).
alter table public.whisky_brands enable row level security;
create policy "Anyone can read the whisky catalog" on public.whisky_brands for select to anon, authenticated using (true);
revoke all on public.whisky_brands from anon, authenticated;
grant select on public.whisky_brands to anon, authenticated;
