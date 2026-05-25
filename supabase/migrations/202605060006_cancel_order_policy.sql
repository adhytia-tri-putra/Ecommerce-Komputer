drop policy if exists "Users can cancel own unpaid orders" on public.orders;

create policy "Users can cancel own unpaid orders"
  on public.orders
  for update
  to authenticated
  using (
    auth.uid() = user_id
    and payment_status in ('pending', 'unpaid')
    and status <> 'cancelled'
  )
  with check (
    auth.uid() = user_id
    and status = 'cancelled'
    and payment_status = 'failed'
  );
