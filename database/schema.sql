-- Bahjawi Live — Supabase schema (reconstructed from the app code usage)
-- NOTE: the original secure_fix.sql was never committed to git, so this file
-- was rebuilt from what index.html actually calls. Review before running.
-- Run in: Supabase Dashboard > SQL Editor. Then enable Anonymous sign-ins.

-- 1) Tables ---------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  coins int not null default 10,
  created_at timestamptz not null default now()
);

create table if not exists public.agencies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text unique not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.agency_members (
  agency_id uuid not null references public.agencies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (agency_id, user_id)
);

create table if not exists public.room_messages (
  id bigint generated always as identity primary key,
  room text not null,
  author_name text,
  text text,
  voice text,
  mime text,
  duration int,
  user_id uuid,
  created_at timestamptz not null default now()
);

-- 2) Protect coins (clients can never set coins directly) ------------------
create or replace function public.protect_coins()
returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then new.coins := 10; end if;
  if tg_op = 'UPDATE' then new.coins := old.coins; end if;
  return new;
end $$;

drop trigger if exists trg_protect_coins on public.profiles;
create trigger trg_protect_coins
  before insert or update on public.profiles
  for each row execute function public.protect_coins();

-- 3) Server functions the app calls via rpc() -------------------------------
create or replace function public.adjust_my_coins(p_delta int)
returns int language plpgsql security definer set search_path = public as $$
declare v int;
begin
  update public.profiles
     set coins = least(coins + p_delta, 1000000)
   where id = auth.uid()
   returning coins into v;
  return v;
end $$;

create or replace function public.create_my_agency(p_name text, p_code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  insert into public.agencies (name, code, owner_id)
  values (p_name, upper(p_code), auth.uid())
  returning id into v;
  insert into public.agency_members (agency_id, user_id)
  values (v, auth.uid())
  on conflict do nothing;
  return v;
end $$;

create or replace function public.join_agency_by_code(p_code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  select id into v from public.agencies where code = upper(p_code) limit 1;
  if v is null then return null; end if;
  insert into public.agency_members (agency_id, user_id)
  values (v, auth.uid())
  on conflict do nothing;
  return v;
end $$;

-- 4) Row Level Security ------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.agencies enable row level security;
alter table public.agency_members enable row level security;
alter table public.room_messages enable row level security;

-- profiles: read all (usernames/coins shown in agencies), write only own row
drop policy if exists "profiles read"   on public.profiles;
drop policy if exists "profiles insert" on public.profiles;
drop policy if exists "profiles update" on public.profiles;
create policy "profiles read"   on public.profiles for select using (true);
create policy "profiles insert" on public.profiles for insert with check (id = auth.uid());
create policy "profiles update" on public.profiles for update using (id = auth.uid());

-- agencies: read all (list of available agencies), insert only own
drop policy if exists "agencies read"   on public.agencies;
drop policy if exists "agencies insert" on public.agencies;
create policy "agencies read"   on public.agencies for select using (true);
create policy "agencies insert" on public.agencies for insert with check (owner_id = auth.uid());

-- agency_members: read all, insert only via functions, delete own row (leave agency)
drop policy if exists "members read"   on public.agency_members;
drop policy if exists "members delete" on public.agency_members;
create policy "members read"   on public.agency_members for select using (true);
create policy "members delete" on public.agency_members for delete using (user_id = auth.uid());

-- room_messages: read + insert for everyone, no client delete/update
drop policy if exists "room_messages read"   on public.room_messages;
drop policy if exists "room_messages insert" on public.room_messages;
create policy "room_messages read"   on public.room_messages for select using (true);
create policy "room_messages insert" on public.room_messages for insert with check (true);
