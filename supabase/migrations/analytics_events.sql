-- First-party analytics for vaktraparts.com
-- Run once in Supabase SQL Editor (project ref: nxp... see README).
-- The server route uses the service-role key, so no anon/authenticated
-- grants or RLS policies are needed: only server-side code can write/read.

create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  event text not null,
  path text not null,
  referrer text,
  country text,
  user_agent text,
  props jsonb not null default '{}'::jsonb
);

create index if not exists analytics_events_created_at_idx
  on public.analytics_events (created_at desc);

create index if not exists analytics_events_event_idx
  on public.analytics_events (event, created_at desc);

alter table public.analytics_events enable row level security;

-- Quick checks after a few days:
--   select path, count(*) from public.analytics_events
--     where event = 'page_view' group by path order by 2 desc;
--   select created_at, path, props from public.analytics_events
--     where event = 'generate_lead' order by created_at desc limit 20;
