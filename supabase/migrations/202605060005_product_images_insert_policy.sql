drop policy if exists "Seller can create own product images" on public.product_images;

create policy "Seller can create own product images"
  on public.product_images
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.products
      where products.id = product_images.product_id
        and products.seller_id = auth.uid()
    )
  );
