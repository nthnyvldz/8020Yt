-- Add topic column to channels table (if missing)
alter table if exists public.channels
  add column if not exists topic text;
