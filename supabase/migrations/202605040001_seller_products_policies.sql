drop policy if exists "Authenticated can create products" on public.products;
drop policy if exists "Authenticated can update products" on public.products;
drop policy if exists "Authenticated can delete products" on public.products;
drop policy if exists "Authenticated can view all products" on public.products;

drop policy if exists "Authenticated can read categories" on public.categories;

do $$
begin
  if exists (
    select 1
    from pg_tables
    where schemaname = 'public' and tablename = 'categories'
  ) then
    alter table public.categories enable row level security;
  end if;
end $$;

create policy "Authenticated can read categories"
  on public.categories
  for select
  to authenticated
  using (true);

create policy "Authenticated can view all products"
  on public.products
  for select
  to authenticated
  using (true);

create policy "Authenticated can create products"
  on public.products
  for insert
  to authenticated
  with check (true);

create policy "Authenticated can update products"
  on public.products
  for update
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated can delete products"
  on public.products
  for delete
  to authenticated
  using (true);
