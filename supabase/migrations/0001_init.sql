-- Dolap: sunucu şeması. Yerel SQLite şemasıyla (src/db/database.ts) aynı alanları taşır.
-- Henüz hiçbir Supabase projesine UYGULANMADI.

create table public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  category text not null check (category in ('top','bottom','dress','outerwear','shoes','bag','accessory')),
  color text not null,
  pattern text not null default 'duz' check (pattern in ('duz','cizgili','kareli','cicekli','desenli')),
  style text not null default 'gunluk' check (style in ('spor','gunluk','is','sik')),
  warmth smallint not null default 2 check (warmth between 1 and 5),
  seasons text[] not null default '{}',
  fit text check (fit in ('dar','normal','bol')),
  garment_length text check (garment_length in ('kisa','orta','uzun')),
  sleeve text check (sleeve in ('kolsuz','kisa','uzun')),
  fabric text check (fabric in ('pamuk','keten','yun','triko','denim','deri','saten','sentetik')),
  -- Fotoğraftan ölçülen silüet/desen sayıları (piksel değil); yeni kıyafet nesnesi bunlardan çizilir
  art jsonb,
  status text not null default 'clean' check (status in ('clean','dirty','ironed','needs_ironing')),
  photo_path text,
  favorite boolean not null default false,
  worn_count integer not null default 0,
  worn_since_wash integer not null default 0,
  last_worn_at timestamptz,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index items_user_idx on public.items(user_id);
create index items_user_status_idx on public.items(user_id, status);

create table public.saved_outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  item_ids uuid[] not null,
  created_at timestamptz not null default now()
);
create index saved_outfits_user_idx on public.saved_outfits(user_id);

create table public.wear_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  worn_on date not null,
  item_ids uuid[] not null
);
create index wear_log_user_idx on public.wear_log(user_id, worn_on);

create table public.settings (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  key text not null,
  value text not null,
  primary key (user_id, key)
);

-- Satır düzeyi güvenlik: herkes yalnızca kendi verisini görür ve değiştirir.
alter table public.items enable row level security;
alter table public.saved_outfits enable row level security;
alter table public.wear_log enable row level security;
alter table public.settings enable row level security;

create policy "own items" on public.items for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own outfits" on public.saved_outfits for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own wear log" on public.wear_log for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own settings" on public.settings for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Fotoğraflar: özel kova; her kullanıcı yalnızca "<user_id>/..." yoluna erişir.
insert into storage.buckets (id, name, public) values ('garments', 'garments', false)
  on conflict (id) do nothing;

create policy "own garment photos read" on storage.objects for select to authenticated
  using (bucket_id = 'garments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own garment photos write" on storage.objects for insert to authenticated
  with check (bucket_id = 'garments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own garment photos update" on storage.objects for update to authenticated
  using (bucket_id = 'garments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own garment photos delete" on storage.objects for delete to authenticated
  using (bucket_id = 'garments' and (storage.foldername(name))[1] = (select auth.uid())::text);
