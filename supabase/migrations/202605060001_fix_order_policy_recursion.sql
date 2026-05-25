create or replace function public.current_user_owns_order(target_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.orders o
    where o.id = target_order_id
      and o.user_id = auth.uid()
  );
$$;

create or replace function public.current_user_sells_product(target_product_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.products p
    where p.id = target_product_id
      and p.seller_id = auth.uid()
  );
$$;

create or replace function public.current_user_sells_order(target_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.order_items oi
    join public.products p on p.id = oi.product_id
    where oi.order_id = target_order_id
      and p.seller_id = auth.uid()
  );
$$;

grant execute on function public.current_user_owns_order(uuid) to authenticated;
grant execute on function public.current_user_sells_product(uuid) to authenticated;
grant execute on function public.current_user_sells_order(uuid) to authenticated;

drop policy if exists "Users can view own order items" on public.order_items;
drop policy if exists "Users can create own order items" on public.order_items;
drop policy if exists "Seller can view related orders" on public.orders;
drop policy if exists "Seller can update related orders" on public.orders;
drop policy if exists "Seller can view related order items" on public.order_items;

create policy "Users can view own order items"
  on public.order_items
  for select
  to authenticated
  using (public.current_user_owns_order(order_id));

create policy "Users can create own order items"
  on public.order_items
  for insert
  to authenticated
  with check (public.current_user_owns_order(order_id));

create policy "Seller can view related orders"
  on public.orders
  for select
  to authenticated
  using (public.current_user_sells_order(id));

create policy "Seller can update related orders"
  on public.orders
  for update
  to authenticated
  using (public.current_user_sells_order(id))
  with check (public.current_user_sells_order(id));

create policy "Seller can view related order items"
  on public.order_items
  for select
  to authenticated
  using (public.current_user_sells_product(product_id));
