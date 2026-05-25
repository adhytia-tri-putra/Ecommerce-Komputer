drop policy if exists "Authenticated can read categories" on public.categories;
drop policy if exists "Public can read categories" on public.categories;

create policy "Public can read categories"
  on public.categories
  for select
  to anon, authenticated
  using (true);
