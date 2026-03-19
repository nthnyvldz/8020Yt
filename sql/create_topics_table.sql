-- Create topics table for categorizing channels and videos
create extension if not exists pgcrypto;

create table if not exists public.topics (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  inserted_at timestamptz default now()
);

create unique index if not exists idx_topics_name on public.topics(name);

-- Sample insert (commented out)
-- insert into public.topics(name) values ('Productivity');
