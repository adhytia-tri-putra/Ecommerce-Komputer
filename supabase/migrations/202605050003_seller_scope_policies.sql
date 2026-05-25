-- Add seller ownership to products
alter table public.products
  add column if not exists seller_id uuid references auth.users(id) on delete set null;

-- Replace broad product policies with seller-scoped policies
drop policy if exists "Authenticated can view all products" on public.products;
drop policy if exists "Authenticated can create products" on public.products;
drop policy if exists "Authenticated can update products" on public.products;
drop policy if exists "Authenticated can delete products" on public.products;

create policy "Seller can view own products"
  on public.products
  for select
  to authenticated
  using (seller_id = auth.uid());

create policy "Seller can create own products"
  on public.products
  for insert
  to authenticated
  with check (seller_id = auth.uid());

create policy "Seller can update own products"
  on public.products
  for update
  to authenticated
  using (seller_id = auth.uid())
  with check (seller_id = auth.uid());

create policy "Seller can delete own products"
  on public.products
  for delete
  to authenticated
  using (seller_id = auth.uid());

-- Replace broad order policies with seller-scoped order visibility
-- Buyer policies from initial migration are kept as-is.
drop policy if exists "Authenticated can view all orders" on public.orders;
drop policy if exists "Authenticated can update all orders" on public.orders;
drop policy if exists "Authenticated can view all order items" on public.order_items;

create policy "Seller can view related orders"
  on public.orders
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.order_items oi
      join public.products p on p.id = oi.product_id
      where oi.order_id = orders.id
        and p.seller_id = auth.uid()
    )
  );

create policy "Seller can update related orders"
  on public.orders
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.order_items oi
      join public.products p on p.id = oi.product_id
      where oi.order_id = orders.id
        and p.seller_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.order_items oi
      join public.products p on p.id = oi.product_id
      where oi.order_id = orders.id
        and p.seller_id = auth.uid()
    )
  );

create policy "Seller can view related order items"
  on public.order_items
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.products p
      where p.id = order_items.product_id
        and p.seller_id = auth.uid()
    )
  );
