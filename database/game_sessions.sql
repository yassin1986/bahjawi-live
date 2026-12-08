-- Bahjawi Live — multiplayer game sessions (trial39)
-- Run in: Supabase Dashboard > SQL Editor
-- Purpose: real Ludo/Quiz between users, state changes only via RPC.
-- NOTE: This file is new for trial39. It intentionally has NO direct client
-- write policies for these tables: browsers must use the RPC functions below.

create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  room_id text not null,
  game_type text not null check (game_type in ('ludo','quiz')),
  status text not null default 'waiting' check (status in ('waiting','playing','finished')),
  host_id uuid not null references auth.users(id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.game_session_players (
  session_id uuid not null references public.game_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default 'زائر',
  joined_at timestamptz not null default now(),
  primary key (session_id, user_id)
);

create index if not exists game_sessions_code_idx on public.game_sessions(code);
create index if not exists game_session_players_session_idx on public.game_session_players(session_id);

alter table public.game_sessions enable row level security;
alter table public.game_session_players enable row level security;
-- (no policies: direct browser read/write stays blocked; RPCs below are the only way)

create or replace function public._game_display_name()
returns text language plpgsql security definer set search_path = public as $$
declare v text;
begin
  select username into v from public.profiles where id = auth.uid();
  return coalesce(nullif(v,''), 'زائر');
end $$;

create or replace function public.get_game_session(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s public.game_sessions;
begin
  select * into s from public.game_sessions where code = upper(trim(p_code)) limit 1;
  if not found then return null; end if;
  return jsonb_build_object(
    'id', s.id,
    'code', s.code,
    'room_id', s.room_id,
    'game_type', s.game_type,
    'status', s.status,
    'host_id', s.host_id,
    'state', s.state,
    'updated_at', s.updated_at,
    'players', coalesce((
      select jsonb_agg(jsonb_build_object('user_id', p.user_id, 'display_name', p.display_name) order by p.joined_at)
      from public.game_session_players p where p.session_id = s.id
    ), '[]'::jsonb)
  );
end $$;

create or replace function public.create_game_session(p_room_id text, p_game_type text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_code text;
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  i int;
  s public.game_sessions;
begin
  if auth.uid() is null then raise exception 'sign-in required'; end if;
  if p_game_type not in ('ludo','quiz') then raise exception 'bad game type'; end if;

  loop
    v_code := '';
    for i in 1..6 loop
      v_code := v_code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.game_sessions where code = v_code);
  end loop;

  insert into public.game_sessions (code, room_id, game_type, status, host_id, state)
  values (v_code, coalesce(p_room_id,'r1'), p_game_type, 'waiting', auth.uid(), '{}'::jsonb)
  returning * into s;

  insert into public.game_session_players (session_id, user_id, display_name)
  values (s.id, auth.uid(), public._game_display_name())
  on conflict (session_id, user_id) do nothing;

  return public.get_game_session(v_code);
end $$;

create or replace function public.join_game_session(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s public.game_sessions;
begin
  if auth.uid() is null then raise exception 'sign-in required'; end if;
  select * into s from public.game_sessions where code = upper(trim(p_code)) limit 1;
  if not found then return null; end if;
  if s.status = 'finished' then return public.get_game_session(s.code); end if;

  insert into public.game_session_players (session_id, user_id, display_name)
  values (s.id, auth.uid(), public._game_display_name())
  on conflict (session_id, user_id) do nothing;

  return public.get_game_session(s.code);
end $$;

create or replace function public.set_game_state(p_code text, p_state jsonb, p_status text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s public.game_sessions;
begin
  if auth.uid() is null then raise exception 'sign-in required'; end if;
  select * into s from public.game_sessions where code = upper(trim(p_code)) limit 1;
  if not found then return null; end if;
  if not exists (select 1 from public.game_session_players where session_id = s.id and user_id = auth.uid()) then
    raise exception 'not a player in this session';
  end if;

  update public.game_sessions
     set state = coalesce(p_state, state),
         status = coalesce(nullif(p_status,''), status),
         updated_at = now()
   where id = s.id;

  return public.get_game_session(s.code);
end $$;

create or replace function public.finish_game_session(p_code text, p_winner_user_id uuid, p_reward int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s public.game_sessions;
begin
  if auth.uid() is null then raise exception 'sign-in required'; end if;
  select * into s from public.game_sessions where code = upper(trim(p_code)) limit 1;
  if not found then return null; end if;
  if not exists (select 1 from public.game_session_players where session_id = s.id and user_id = auth.uid()) then
    raise exception 'not a player in this session';
  end if;

  if p_winner_user_id is not null then
    update public.profiles
       set coins = least(coins + coalesce(p_reward,0), 1000000)
     where id = p_winner_user_id;
  end if;

  update public.game_sessions
     set status = 'finished',
         state = state || jsonb_build_object('winner', p_winner_user_id, 'reward', coalesce(p_reward,0)),
         updated_at = now()
   where id = s.id;

  return public.get_game_session(s.code);
end $$;

grant execute on function public.create_game_session(text,text) to anon, authenticated;
grant execute on function public.join_game_session(text) to anon, authenticated;
grant execute on function public.get_game_session(text) to anon, authenticated;
grant execute on function public.set_game_state(text,jsonb,text) to anon, authenticated;
grant execute on function public.finish_game_session(text,uuid,int) to anon, authenticated;
