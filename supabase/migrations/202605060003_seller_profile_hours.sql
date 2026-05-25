alter table public.profiles
  add column if not exists store_open_time time,
  add column if not exists store_close_time time;
