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

-- 4. Match Result History (persists finished online & campaign matches per user)
create table if not exists public.matches (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null default 'online',
  ruleset text not null default 'classic',
  outcome text not null check (outcome in ('win', 'loss', 'draw')),
  reason text default '',
  opponent text default 'Opponent',
  plies integer not null default 0,
  elo_after integer not null default 1000,
  platform text default 'web',
  created_at timestamptz not null default now()
);

create index if not exists idx_matches_user on public.matches (user_id, created_at desc);
alter table public.matches enable row level security;

create policy "Users read own matches"
  on public.matches for select using (auth.uid() = user_id);

create policy "Users insert own matches"
  on public.matches for insert with check (auth.uid() = user_id);

-- 5. Optional Public Open Rooms Lobby (auto-expires client-side after 15 min)
create table if not exists public.open_rooms (
  code text primary key,
  host_id uuid not null references auth.users(id) on delete cascade,
  host_name text not null default 'Player',
  play_class text not null default 'classic',
  created_at timestamptz not null default now()
);

alter table public.open_rooms enable row level security;

create policy "Anyone can list open rooms"
  on public.open_rooms for select using (true);

create policy "Hosts publish own rooms"
  on public.open_rooms for insert with check (auth.uid() = host_id);

create policy "Hosts update own rooms"
  on public.open_rooms for update using (auth.uid() = host_id);

create policy "Hosts delete own rooms"
  on public.open_rooms for delete using (auth.uid() = host_id);

-- 6. Anonymous APK Download Tracker (no personal data stored — counts web APK clicks)
create table if not exists public.apk_downloads (
  id bigint generated always as identity primary key,
  app_version text not null default '7.1.0',
  source text not null default 'web',
  platform text not null default 'web',
  created_at timestamptz not null default now()
);

alter table public.apk_downloads enable row level security;

create policy "Anyone can log apk download"
  on public.apk_downloads for insert with check (true);

create policy "Anyone can count apk downloads"
  on public.apk_downloads for select using (true);

-- Least-privilege table grants (RLS enforces row-level ownership)
grant usage on schema public to anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant select on public.app_releases to anon, authenticated;
grant select on public.announcements to anon, authenticated;
grant select, insert on public.matches to authenticated;
grant select on public.open_rooms to anon, authenticated;
grant insert, update, delete on public.open_rooms to authenticated;
grant select, insert on public.apk_downloads to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- Owner Dashboard Quick Queries (run anytime in SQL Editor):
--   Total signed-in players:       select count(*) from public.profiles;
--   Players online (last 5 min):   select count(*) from public.profiles where last_seen_at > now() - interval '5 minutes';
--   Breakdown by platform:         select platform, count(*) from public.profiles group by platform;
--   Total APK button clicks:       select count(*) from public.apk_downloads;
--
-- Android OAuth deep-link redirect URI to add in Supabase Dashboard:
--   Authentication → URL Configuration → Redirect URLs:
--   bloodline://auth
--   https://bloodline-checkers.pages.dev/
