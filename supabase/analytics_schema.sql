-- Run this SQL in Supabase SQL Editor to enable real backend analytics for Kvali...Graph.
create table if not exists public.user_analytics (
  user_id text primary key,
  full_name text not null,
  email text not null,
  role text not null default 'analyst',
  auth_provider text not null default 'local',
  registered_at timestamptz not null default now(),
  last_login_at timestamptz,
  login_count integer not null default 0,
  total_time_seconds integer not null default 0,
  last_source text not null default 'Direct',
  last_device text not null default 'Unknown',
  last_timezone text not null default 'UTC',
  tool_usage jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists idx_user_analytics_last_login
  on public.user_analytics (last_login_at desc nulls last);

alter table public.user_analytics enable row level security;
-- No public anon policies: accessed strictly server-side via /api/analytics using SUPABASE_SERVICE_ROLE_KEY.
