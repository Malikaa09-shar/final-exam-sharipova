-- GreenPulse database for the Habit and Streak Tracker.
-- Run once in Supabase SQL Editor. This classroom demo uses nickname-only,
-- anonymous access; do not store real personal information.

create extension if not exists pgcrypto;

create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  nickname text not null check (char_length(nickname) between 2 and 20),
  name text not null check (char_length(name) between 2 and 40),
  category text not null default 'Sport',
  goal_per_week integer not null check (goal_per_week between 1 and 7),
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.checkins (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references public.habits(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 2 and 20),
  checkin_date date not null default current_date check (checkin_date <= current_date),
  xp_earned integer not null default 10 check (xp_earned = 10),
  created_at timestamptz not null default now(),
  unique (habit_id, checkin_date)
);

alter table public.habits enable row level security;
alter table public.checkins enable row level security;

drop policy if exists "Public can read habits" on public.habits;
create policy "Public can read habits" on public.habits for select to anon using (true);
drop policy if exists "Public can create habits" on public.habits;
create policy "Public can create habits" on public.habits for insert to anon with check (true);
drop policy if exists "Public can update habits" on public.habits;
create policy "Public can update habits" on public.habits for update to anon using (true) with check (true);

drop policy if exists "Public can read checkins" on public.checkins;
create policy "Public can read checkins" on public.checkins for select to anon using (true);
drop policy if exists "Public can create checkins" on public.checkins;
create policy "Public can create checkins" on public.checkins for insert to anon with check (true);
