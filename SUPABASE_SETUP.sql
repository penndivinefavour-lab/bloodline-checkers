-- Bloodline Checkers v5.0 — Supabase Setup SQL
-- Run this once in: Supabase Dashboard → SQL Editor → New Query → Run

-- 1. Players & Cloud Sync (tracks total signed-in users across Web & Android APK)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Player',
  elo integer not null default 1000,
  wins integer not null default 0,
  losses integer not null default 0,
  draws integer not null default 0,
  stars integer not null default 0,
  coins integer not null default 120,
  hints integer not null default 3,
  puzzles_solved integer not null default 0,
  app_version text default '5.0.0',
  platform text default 'web',
  last_seen_at timestamptz not null default now()
);

create index if not exists idx_profiles_elo on public.profiles (elo desc);

alter table public.profiles enable row level security;

create policy "Public leaderboard read"
  on public.profiles for select using (true);

create policy "Users upsert own profile"
  on public.profiles for insert with check (auth.uid() = id);

create policy "Users update own profile"
  on public.profiles for update using (auth.uid() = id);

-- 2. Remote App Updates (push a row here to notify BOTH Web & APK users immediately!)
create table if not exists public.app_releases (
  id bigint generated always as identity primary key,
  version text not null,
  notes text not null default 'Performance improvements and new puzzles.',
  apk_url text not null default 'https://bloodline-checkers.pages.dev/apk',
  created_at timestamptz not null default now()
);

alter table public.app_releases enable row level security;

create policy "Anyone can read releases"
  on public.app_releases for select using (true);

-- Example: push an update alert
-- insert into public.app_releases (version, notes) values ('5.1.0', 'New Halloween board skin & 30 new puzzles!');

-- 3. Live Announcements / Tournament Notices
create table if not exists public.announcements (
  id bigint generated always as identity primary key,
  title text not null,
  message text not null,
  cta_label text,
  cta_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.announcements enable row level security;

create policy "Anyone can read active announcements"
  on public.announcements for select using (active = true);

-- Example: post a tournament banner
-- insert into public.announcements (title, message) values ('Weekend Tournament', 'Saturday 8PM — winner gets featured on the leaderboard!');
