-- ============================================================
-- Momentum Notes — Supabase Schema
-- Run this in: Supabase Dashboard → SQL Editor → New query
-- ============================================================

-- Notes
create table if not exists public.notes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users(id) on delete cascade not null,
  title      text not null default '',
  body       text not null default '',
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

alter table public.notes enable row level security;

create policy "Users can view own notes"   on public.notes for select using (auth.uid() = user_id);
create policy "Users can insert own notes" on public.notes for insert with check (auth.uid() = user_id);
create policy "Users can update own notes" on public.notes for update using (auth.uid() = user_id);
create policy "Users can delete own notes" on public.notes for delete using (auth.uid() = user_id);

-- Calendar Events
create table if not exists public.events (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users(id) on delete cascade not null,
  title      text not null,
  date       date not null,
  time       text,
  color      text not null default 'blue' check (color in ('blue','green','red','purple','yellow')),
  created_at timestamptz default now() not null
);

alter table public.events enable row level security;

create policy "Users can view own events"   on public.events for select using (auth.uid() = user_id);
create policy "Users can insert own events" on public.events for insert with check (auth.uid() = user_id);
create policy "Users can update own events" on public.events for update using (auth.uid() = user_id);
create policy "Users can delete own events" on public.events for delete using (auth.uid() = user_id);

-- Business / Work Tasks
create table if not exists public.business_items (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users(id) on delete cascade not null,
  title      text not null default '',
  body       text not null default '',
  priority   text not null default 'medium' check (priority in ('high','medium','low')),
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

alter table public.business_items enable row level security;

create policy "Users can view own biz items"   on public.business_items for select using (auth.uid() = user_id);
create policy "Users can insert own biz items" on public.business_items for insert with check (auth.uid() = user_id);
create policy "Users can update own biz items" on public.business_items for update using (auth.uid() = user_id);
create policy "Users can delete own biz items" on public.business_items for delete using (auth.uid() = user_id);
