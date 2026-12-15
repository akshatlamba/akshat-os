-- ============================================================================
-- AKSHAT OS — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Run this SQL in your Supabase Dashboard -> SQL Editor.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. User Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default 'Akshat',
  email text,
  subtitle text default 'B.Tech CSE · Personal Command Center',
  github_username text default 'akshatlamba',
  sprint_21_start_date date default current_date,
  polity_daily_target_minutes integer default 45,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Unified State Sync Snapshot (for fast client-to-cloud hydration)
create table if not exists public.os_state_snapshots (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null check (pg_column_size(state) <= 2097152),
  updated_at timestamptz not null default now()
);

-- 3. Normalized Core Tables
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  description text default '',
  category text not null check (category in ('Academics','Coding','Fitness','Personal','Projects','Other')),
  priority text not null check (priority in ('High','Medium','Low')),
  due_date date,
  scope text not null check (scope in ('daily','weekly','upcoming')),
  completed boolean not null default false,
  completed_at timestamptz,
  goal_id text,
  project_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  pillar text not null check (pillar in ('Career','Programming','Competitions','Personal')),
  priority text not null check (priority in ('P0','P1','P2')),
  horizon text not null check (horizon in ('Long-Term','Short-Term')),
  description text default '',
  deadline date,
  milestones jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  description text default '',
  technologies text[] not null default '{}',
  status text not null check (status in ('Planning','In Progress','Shipped','Paused')),
  start_date date,
  deadline date,
  github_url text default '',
  notes text default '',
  sprint_21_day boolean not null default false,
  milestones jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.study_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  domain text not null check (domain in ('coding','learning','polity','sih','gsoc','academics')),
  topic_id text,
  title text not null,
  hours numeric(5,2) not null check (hours > 0),
  log_date date not null default current_date,
  notes text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  session_date date not null default current_date,
  split_day text not null,
  duration_min integer not null default 45,
  exercises jsonb not null default '[]'::jsonb,
  notes text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  measured_date date not null default current_date,
  weight_kg numeric(5,2) not null,
  chest_cm numeric(5,2),
  shoulders_cm numeric(5,2),
  waist_cm numeric(5,2),
  arms_cm numeric(5,2),
  notes text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.finance_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('expense','income')),
  title text not null,
  amount numeric(12,2) not null check (amount > 0),
  category text not null,
  tx_date date not null default current_date,
  unnecessary boolean not null default false,
  notes text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  category text not null default 'Discipline',
  completed_dates text[] not null default '{}',
  best_streak integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.sleep_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  sleep_date date not null default current_date,
  bed_time text not null,
  wake_time text not null,
  hours numeric(4,2) not null,
  quality integer not null check (quality between 1 and 5),
  created_at timestamptz not null default now()
);

create table if not exists public.weekly_reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  week_start date not null,
  wins text default '',
  time_wasted text default '',
  next_week_focus text default '',
  rating integer not null default 7 check (rating between 1 and 10),
  updated_at timestamptz not null default now(),
  unique (user_id, week_start)
);

-- ============================================================================
-- Enable Row Level Security (RLS) on every user-owned table
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.os_state_snapshots enable row level security;
alter table public.tasks enable row level security;
alter table public.goals enable row level security;
alter table public.projects enable row level security;
alter table public.study_logs enable row level security;
alter table public.workouts enable row level security;
alter table public.body_measurements enable row level security;
alter table public.finance_transactions enable row level security;
alter table public.habits enable row level security;
alter table public.sleep_logs enable row level security;
alter table public.weekly_reflections enable row level security;

-- Grant authenticated users DML privileges (RLS enforces per-user ownership)
grant select, insert, update, delete on
  public.profiles,
  public.os_state_snapshots,
  public.tasks,
  public.goals,
  public.projects,
  public.study_logs,
  public.workouts,
  public.body_measurements,
  public.finance_transactions,
  public.habits,
  public.sleep_logs,
  public.weekly_reflections
to authenticated;

-- Indexes on user_id foreign keys
create index if not exists tasks_user_id_idx on public.tasks (user_id);
create index if not exists goals_user_id_idx on public.goals (user_id);
create index if not exists projects_user_id_idx on public.projects (user_id);
create index if not exists study_logs_user_id_idx on public.study_logs (user_id);
create index if not exists workouts_user_id_idx on public.workouts (user_id);
create index if not exists body_measurements_user_id_idx on public.body_measurements (user_id);
create index if not exists finance_transactions_user_id_idx on public.finance_transactions (user_id);
create index if not exists habits_user_id_idx on public.habits (user_id);
create index if not exists sleep_logs_user_id_idx on public.sleep_logs (user_id);

-- Profiles policy (uses id = (select auth.uid()))
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- User-owned policies (user_id = (select auth.uid()))
create policy "snapshots_own" on public.os_state_snapshots
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "tasks_own" on public.tasks
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "goals_own" on public.goals
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "projects_own" on public.projects
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "study_logs_own" on public.study_logs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "workouts_own" on public.workouts
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "measurements_own" on public.body_measurements
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "finance_own" on public.finance_transactions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "habits_own" on public.habits
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "sleep_logs_own" on public.sleep_logs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "reflections_own" on public.weekly_reflections
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
