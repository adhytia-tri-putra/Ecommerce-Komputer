create table if not exists public.seller_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  store_name text,
  avatar_url text,
  store_open_time time,
  store_close_time time,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.seller_profiles (user_id, store_name, avatar_url, store_open_time, store_close_time)
select id, full_name, avatar_url, store_open_time, store_close_time
from public.profiles
where not exists (
  select 1
  from public.seller_profiles sp
  where sp.user_id = profiles.id
);

alter table public.seller_profiles enable row level security;

drop policy if exists "Public can view seller profiles" on public.seller_profiles;
drop policy if exists "Users can manage own seller profile" on public.seller_profiles;

create policy "Public can view seller profiles"
  on public.seller_profiles
  for select
  to anon, authenticated
  using (true);

create policy "Users can manage own seller profile"
  on public.seller_profiles
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

alter publication supabase_realtime add table public.seller_profiles;
