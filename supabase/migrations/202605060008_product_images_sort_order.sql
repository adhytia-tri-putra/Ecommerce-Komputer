alter table public.product_images
  add column if not exists sort_order int not null default 0;

update public.product_images
set sort_order = ranked.row_number - 1
from (
  select
    id,
    row_number() over (
      partition by product_id
      order by is_primary desc, created_at asc, id asc
    ) as row_number
  from public.product_images
) as ranked
where ranked.id = product_images.id;
