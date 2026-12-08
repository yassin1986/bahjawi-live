-- Bahjawi Live: multiplayer session/lobby foundation
-- This creates synchronized game lobbies only. It does NOT implement
-- authoritative Ludo/Quiz turns or rewards; those require game-specific RPCs.
-- Run AFTER schema.sql in Supabase SQL Editor.

create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  room_id text not null,
  game_key text not null check (game_key in ('ludo','quiz','snakes')),
  status text not null default 'waiting' check (status in ('waiting','playing','finished')),
  host_id uuid not null references auth.users(id) on delete cascade,
  max_players int not null default 4 check (max_players between 2 and 4),
  state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.game_session_players (
  session_id uuid not null references public.game_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default 'لاعب',
  seat int not null check (seat between 1 and 4),
  joined_at timestamptz not null default now(),
  primary key (session_id, user_id),
  unique (session_id, seat)
);

create index if not exists game_sessions_waiting_idx
  on public.game_sessions (room_id, game_key, created_at desc)
  where status = 'waiting';
create index if not exists game_session_players_user_idx
  on public.game_session_players (user_id, joined_at desc);

alter table public.game_sessions enable row level security;
alter table public.game_session_players enable row level security;

drop policy if exists "game sessions visible to room members" on public.game_sessions;
create policy "game sessions visible to room members"
  on public.game_sessions for select to authenticated
  using (
    status = 'waiting' or exists (
      select 1 from public.game_session_players p
      where p.session_id = game_sessions.id and p.user_id = auth.uid()
    )
  );

drop policy if exists "game players visible to session members" on public.game_session_players;
create policy "game players visible to session members"
  on public.game_session_players for select to authenticated
  using (
    exists (
      select 1 from public.game_session_players mine
      where mine.session_id = game_session_players.session_id and mine.user_id = auth.uid()
    )
  );

-- All mutations go through these functions; clients receive no direct write policies.
create or replace function public.create_game_session(
  p_room_id text, p_game_key text, p_max_players int default 4, p_display_name text default 'لاعب'
) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'يجب تسجيل الدخول'; end if;
  if p_game_key not in ('ludo','quiz','snakes') then raise exception 'لعبة غير مدعومة'; end if;
  if p_max_players < 2 or p_max_players > 4 then raise exception 'عدد اللاعبين غير صالح'; end if;
  if length(trim(coalesce(p_room_id,''))) = 0 or length(p_room_id) > 80 then raise exception 'الغرفة غير صالحة'; end if;
  insert into public.game_sessions(room_id, game_key, host_id, max_players)
  values (p_room_id, p_game_key, auth.uid(), p_max_players) returning id into v_id;
  insert into public.game_session_players(session_id,user_id,display_name,seat)
  values (v_id,auth.uid(),left(coalesce(nullif(trim(p_display_name),''),'لاعب'),40),1);
  return v_id;
end $$;

create or replace function public.join_game_session(p_session_id uuid, p_display_name text default 'لاعب')
returns uuid
language plpgsql security definer set search_path = public as $$
declare v_session public.game_sessions%rowtype; v_seat int;
begin
  if auth.uid() is null then raise exception 'يجب تسجيل الدخول'; end if;
  select * into v_session from public.game_sessions where id=p_session_id for update;
  if not found or v_session.status <> 'waiting' then raise exception 'اللعبة لم تعد متاحة'; end if;
  if exists(select 1 from public.game_session_players where session_id=p_session_id and user_id=auth.uid()) then
    return p_session_id;
  end if;
  if (select count(*) from public.game_session_players where session_id=p_session_id) >= v_session.max_players then
    raise exception 'اللعبة عامرة';
  end if;
  select s into v_seat from generate_series(1,v_session.max_players) s
   where not exists(select 1 from public.game_session_players p where p.session_id=p_session_id and p.seat=s)
   order by s limit 1;
  insert into public.game_session_players(session_id,user_id,display_name,seat)
  values(p_session_id,auth.uid(),left(coalesce(nullif(trim(p_display_name),''),'لاعب'),40),v_seat);
  return p_session_id;
end $$;

create or replace function public.leave_game_session(p_session_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_host uuid; v_next uuid;
begin
  if auth.uid() is null then raise exception 'يجب تسجيل الدخول'; end if;
  select host_id into v_host from public.game_sessions where id=p_session_id for update;
  delete from public.game_session_players where session_id=p_session_id and user_id=auth.uid();
  if not exists(select 1 from public.game_session_players where session_id=p_session_id) then
    delete from public.game_sessions where id=p_session_id;
  elsif v_host = auth.uid() then
    select user_id into v_next from public.game_session_players where session_id=p_session_id order by seat limit 1;
    update public.game_sessions set host_id=v_next, updated_at=now() where id=p_session_id;
  end if;
end $$;

revoke all on function public.create_game_session(text,text,int,text) from public;
revoke all on function public.join_game_session(uuid,text) from public;
revoke all on function public.leave_game_session(uuid) from public;
grant execute on function public.create_game_session(text,text,int,text) to authenticated;
grant execute on function public.join_game_session(uuid,text) to authenticated;
grant execute on function public.leave_game_session(uuid) to authenticated;

-- Enable Realtime for lobby/player changes. If already published, ignore duplicate_object.
do $$ begin
  alter publication supabase_realtime add table public.game_sessions;
exception when duplicate_object then null;
end $$;
do $$ begin
  alter publication supabase_realtime add table public.game_session_players;
exception when duplicate_object then null;
end $$;

-- ====================================================================
-- trial40 (documented, NOT yet run): Games Hub scores/winners.
-- The hub plays over the LiveKit room data channel and saves points
-- through the EXISTING adjust_my_coins RPC (no new table needed).
-- This block is optional, for when the owner wants a dedicated
-- per-game leaderboard. Run in Supabase SQL Editor by hand:
--
-- create table if not exists public.game_scores (
--   user_id uuid not null references auth.users(id) on delete cascade,
--   game_key text not null check (game_key in ('ludo','xo','quiz','domino','speed','cards')),
--   points int not null default 0,
--   updated_at timestamptz not null default now(),
--   primary key (user_id, game_key)
-- );
-- alter table public.game_scores enable row level security;
-- create policy "own scores" on public.game_scores
--   for select to authenticated using (auth.uid() = user_id or true);
-- create policy "insert own scores" on public.game_scores
--   for insert to authenticated with check (auth.uid() = user_id);
-- create policy "update own scores" on public.game_scores
--   for update to authenticated using (auth.uid() = user_id)
--   with check (auth.uid() = user_id);
--
-- Until this is run, hub points persist via adjust_my_coins only.
-- ====================================================================
