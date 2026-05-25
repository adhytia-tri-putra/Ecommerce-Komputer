alter table public.products
  add column if not exists product_condition text not null default 'new';

alter table public.products
  drop constraint if exists products_product_condition_check;

alter table public.products
  add constraint products_product_condition_check
  check (product_condition in ('new', 'used'));
