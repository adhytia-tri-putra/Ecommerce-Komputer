drop policy if exists "Authenticated can view all orders" on public.orders;
drop policy if exists "Authenticated can update all orders" on public.orders;
drop policy if exists "Authenticated can view all order items" on public.order_items;

create policy "Authenticated can view all orders"
  on public.orders
  for select
  to authenticated
  using (true);

create policy "Authenticated can update all orders"
  on public.orders
  for update
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated can view all order items"
  on public.order_items
  for select
  to authenticated
  using (true);

alter publication supabase_realtime add table public.orders;
alter publication supabase_realtime add table public.order_items;
