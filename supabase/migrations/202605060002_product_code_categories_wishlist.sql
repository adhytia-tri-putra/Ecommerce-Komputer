alter table public.products
  add column if not exists product_code text;

update public.products
set product_code = 'PCV-' || upper(substr(replace(id::text, '-', ''), 1, 8))
where product_code is null;

alter table public.products
  alter column product_code set not null;

create unique index if not exists products_product_code_key
  on public.products (product_code);

insert into public.categories (name, slug)
values
  ('CPU / Processor', 'cpu-processor'),
  ('GPU / VGA Card', 'gpu-vga-card'),
  ('RAM / Memory', 'ram-memory'),
  ('PSU / Power Supply', 'psu-power-supply'),
  ('Motherboard', 'motherboard'),
  ('Storage SSD / HDD', 'storage-ssd-hdd'),
  ('Casing PC', 'casing-pc'),
  ('Cooling Fan / Cooler', 'cooling-fan-cooler'),
  ('Monitor', 'monitor'),
  ('Keyboard & Mouse', 'keyboard-mouse')
on conflict (slug) do update set name = excluded.name;

create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

alter table public.wishlists enable row level security;

drop policy if exists "Users can manage own wishlist" on public.wishlists;

create policy "Users can manage own wishlist"
  on public.wishlists
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

alter publication supabase_realtime add table public.wishlists;
