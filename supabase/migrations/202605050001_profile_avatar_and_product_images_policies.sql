-- Product image management for authenticated sellers
drop policy if exists "Authenticated can update product images" on public.product_images;
drop policy if exists "Authenticated can delete product images" on public.product_images;

create policy "Authenticated can update product images"
  on public.product_images
  for update
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated can delete product images"
  on public.product_images
  for delete
  to authenticated
  using (true);

-- Buyer/Seller avatar bucket
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "Public can view avatars" on storage.objects;
drop policy if exists "Authenticated can upload avatars" on storage.objects;
drop policy if exists "Authenticated can update avatars" on storage.objects;
drop policy if exists "Authenticated can delete avatars" on storage.objects;

create policy "Public can view avatars"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'avatars');

create policy "Authenticated can upload avatars"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'avatars');

create policy "Authenticated can update avatars"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'avatars')
  with check (bucket_id = 'avatars');

create policy "Authenticated can delete avatars"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'avatars');

alter publication supabase_realtime add table public.profiles;
