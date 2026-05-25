alter table public.orders
  add column if not exists payment_status text not null default 'unpaid',
  add column if not exists payment_provider text,
  add column if not exists midtrans_order_id text unique,
  add column if not exists midtrans_transaction_id text,
  add column if not exists midtrans_payment_type text,
  add column if not exists midtrans_token text,
  add column if not exists midtrans_redirect_url text,
  add column if not exists payment_updated_at timestamptz,
  add column if not exists paid_at timestamptz;

drop policy if exists "Users can create own order items" on public.order_items;

create policy "Users can create own order items"
  on public.order_items
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.orders
      where orders.id = order_items.order_id and orders.user_id = auth.uid()
    )
  );

create or replace function public.fulfill_paid_order(
  target_order_id uuid,
  p_midtrans_transaction_id text default null,
  p_midtrans_payment_type text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  order_record public.orders%rowtype;
  item_record record;
begin
  select *
    into order_record
    from public.orders
    where id = target_order_id
    for update;

  if not found then
    raise exception 'Order % not found', target_order_id;
  end if;

  if order_record.payment_status = 'paid' then
    update public.orders
      set midtrans_transaction_id = coalesce(p_midtrans_transaction_id, orders.midtrans_transaction_id),
          midtrans_payment_type = coalesce(p_midtrans_payment_type, orders.midtrans_payment_type),
          payment_updated_at = now()
      where id = target_order_id;
    return;
  end if;

  for item_record in
    select product_id, quantity
    from public.order_items
    where order_id = target_order_id
  loop
    update public.products
      set stock = stock - item_record.quantity,
          updated_at = now()
      where id = item_record.product_id
        and stock >= item_record.quantity;

    if not found then
      raise exception 'Insufficient stock for product %', item_record.product_id;
    end if;
  end loop;

  update public.orders
    set status = 'paid',
        payment_status = 'paid',
        midtrans_transaction_id = coalesce(p_midtrans_transaction_id, orders.midtrans_transaction_id),
        midtrans_payment_type = coalesce(p_midtrans_payment_type, orders.midtrans_payment_type),
        paid_at = coalesce(paid_at, now()),
        payment_updated_at = now(),
        updated_at = now()
    where id = target_order_id;
end;
$$;
