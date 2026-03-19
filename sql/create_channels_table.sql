-- Create channels table for managing YouTube channels
create extension if not exists pgcrypto;

create table if not exists public.channels (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  channel_id text not null,
  inserted_at timestamptz default now()
);

create unique index if not exists idx_channels_channel_id on public.channels(channel_id);

-- Sample insert (commented out)
-- insert into public.channels(name, channel_id) values ('Example Channel','UC_x5XG1OV2P6uZZ5FSM9Ttw');
