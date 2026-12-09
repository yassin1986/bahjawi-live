-- Bahjawi Live: Multiplayer Session & Server-Authoritative Ludo RPCs
-- Run AFTER schema.sql in Supabase SQL Editor.

create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  room_id text not null,
  game_key text not null check (game_key in ('ludo','quiz','snakes')),
  status text not null default 'waiting' check (status in ('waiting','playing','finished')),
  host_id uuid not null references auth.users(id) on delete cascade,
  max_players int not null default 4 check (max_players between 2 and 4),
  entry_fee int not null default 20 check (entry_fee >= 0),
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
  where status in ('waiting','playing');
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
    or exists (
      select 1 from public.game_sessions s
      where s.id = game_session_players.session_id and s.status = 'waiting'
    )
  );

-- 1) Create session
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

  insert into public.game_sessions(room_id, game_key, host_id, max_players, entry_fee)
  values (p_room_id, p_game_key, auth.uid(), p_max_players, 20) returning id into v_id;

  insert into public.game_session_players(session_id, user_id, display_name, seat)
  values (v_id, auth.uid(), left(coalesce(nullif(trim(p_display_name),''),'لاعب'),40), 1);

  return v_id;
end $$;

-- 2) Join session
create or replace function public.join_game_session(p_session_id uuid, p_display_name text default 'لاعب')
returns uuid
language plpgsql security definer set search_path = public as $$
declare v_session public.game_sessions%rowtype; v_seat int;
begin
  if auth.uid() is null then raise exception 'يجب تسجيل الدخول'; end if;
  select * into v_session from public.game_sessions where id = p_session_id for update;
  if not found or v_session.status <> 'waiting' then raise exception 'اللعبة لم تعد متاحة'; end if;

  if exists(select 1 from public.game_session_players where session_id = p_session_id and user_id = auth.uid()) then
    return p_session_id;
  end if;
  if (select count(*) from public.game_session_players where session_id = p_session_id) >= v_session.max_players then
    raise exception 'اللعبة عامرة';
  end if;

  select s into v_seat from generate_series(1, v_session.max_players) s
   where not exists(select 1 from public.game_session_players p where p.session_id = p_session_id and p.seat = s)
   order by s limit 1;

  insert into public.game_session_players(session_id, user_id, display_name, seat)
  values(p_session_id, auth.uid(), left(coalesce(nullif(trim(p_display_name),''),'لاعب'), 40), v_seat);

  return p_session_id;
end $$;

-- 3) Leave session
create or replace function public.leave_game_session(p_session_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_host uuid; v_next uuid;
begin
  if auth.uid() is null then raise exception 'يجب تسجيل الدخول'; end if;
  select host_id into v_host from public.game_sessions where id = p_session_id for update;
  delete from public.game_session_players where session_id = p_session_id and user_id = auth.uid();

  if not exists(select 1 from public.game_session_players where session_id = p_session_id) then
    delete from public.game_sessions where id = p_session_id;
  elsif v_host = auth.uid() then
    select user_id into v_next from public.game_session_players where session_id = p_session_id order by seat limit 1;
    update public.game_sessions set host_id = v_next, updated_at = now() where id = p_session_id;
  end if;
end $$;

-- 4) Start multiplayer Ludo session (host only)
create or replace function public.start_ludo_session(p_session_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_session public.game_sessions%rowtype;
  v_count int;
  v_positions jsonb := '{}'::jsonb;
  v_p record;
  v_first_seat int;
begin
  if auth.uid() is null then raise exception 'يجب تسجيل الدخول'; end if;
  select * into v_session from public.game_sessions where id = p_session_id for update;
  if not found then raise exception 'الجلسة غير موجودة'; end if;
  if v_session.host_id <> auth.uid() then raise exception 'غير المضيف لي يقدر يبدا اللعبة'; end if;
  if v_session.status <> 'waiting' then raise exception 'اللعبة بدات أصلاً'; end if;

  select count(*) into v_count from public.game_session_players where session_id = p_session_id;
  if v_count < 2 then raise exception 'خاص على الأقل 2 لاعبين'; end if;

  for v_p in select user_id, seat from public.game_session_players where session_id = p_session_id order by seat loop
    if v_first_seat is null then v_first_seat := v_p.seat; end if;
    if v_session.entry_fee > 0 then
      if (select coins from public.profiles where id = v_p.user_id) < v_session.entry_fee then
        raise exception 'أحد اللاعبين ما عندوش كوينز كافية';
      end if;
      perform public._internal_add_coins(v_p.user_id, -v_session.entry_fee);
    end if;
    v_positions := jsonb_set(v_positions, array[v_p.seat::text], '0'::jsonb);
  end loop;

  update public.game_sessions
     set status = 'playing',
         state = jsonb_build_object(
           'turn_seat', v_first_seat,
           'positions', v_positions,
           'last_dice', null,
           'last_seat', null,
           'prize', v_session.entry_fee * v_count,
           'winner_seat', null
         ),
         updated_at = now()
   where id = p_session_id;

  return (select state from public.game_sessions where id = p_session_id);
end $$;

-- 5) Server-Authoritative Ludo Turn
create or replace function public.roll_ludo_turn(p_session_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_session public.game_sessions%rowtype;
  v_my_seat int;
  v_turn_seat int;
  v_dice int;
  v_pos int;
  v_new_pos int;
  v_next_seat int;
  v_prize int;
  v_state jsonb;
begin
  if auth.uid() is null then raise exception 'يجب تسجيل الدخول'; end if;
  select * into v_session from public.game_sessions where id = p_session_id for update;
  if not found or v_session.status <> 'playing' then raise exception 'اللعبة ما خداماش دابا'; end if;

  select seat into v_my_seat from public.game_session_players
   where session_id = p_session_id and user_id = auth.uid();
  if v_my_seat is null then raise exception 'نتا ماشي مشارك فهاد الجلسة'; end if;

  v_turn_seat := (v_session.state->>'turn_seat')::int;
  if v_turn_seat <> v_my_seat then raise exception 'مازال ما جا دورك'; end if;

  v_dice := 1 + floor(random() * 6)::int;
  v_pos := coalesce((v_session.state->'positions'->>(v_my_seat::text))::int, 0);
  v_new_pos := least(30, v_pos + v_dice);

  v_state := jsonb_set(v_session.state, array['positions', v_my_seat::text], to_jsonb(v_new_pos));
  v_state := jsonb_set(v_state, array['last_dice'], to_jsonb(v_dice));
  v_state := jsonb_set(v_state, array['last_seat'], to_jsonb(v_my_seat));

  if v_new_pos >= 30 then
    v_prize := coalesce((v_session.state->>'prize')::int, 40);
    perform public._internal_add_coins(auth.uid(), v_prize);
    v_state := jsonb_set(v_state, array['winner_seat'], to_jsonb(v_my_seat));
    update public.game_sessions set status = 'finished', state = v_state, updated_at = now() where id = p_session_id;
  else
    -- Advance to next occupied seat
    select seat into v_next_seat from public.game_session_players
     where session_id = p_session_id and seat > v_my_seat
     order by seat limit 1;
    if v_next_seat is null then
      select seat into v_next_seat from public.game_session_players
       where session_id = p_session_id order by seat limit 1;
    end if;
    v_state := jsonb_set(v_state, array['turn_seat'], to_jsonb(v_next_seat));
    update public.game_sessions set state = v_state, updated_at = now() where id = p_session_id;
  end if;

  return v_state;
end $$;

revoke all on function public.create_game_session(text,text,int,text) from public;
revoke all on function public.join_game_session(uuid,text) from public;
revoke all on function public.leave_game_session(uuid) from public;
revoke all on function public.start_ludo_session(uuid) from public;
revoke all on function public.roll_ludo_turn(uuid) from public;
grant execute on function public.create_game_session(text,text,int,text) to authenticated;
grant execute on function public.join_game_session(uuid,text) to authenticated;
grant execute on function public.leave_game_session(uuid) to authenticated;
grant execute on function public.start_ludo_session(uuid) to authenticated;
grant execute on function public.roll_ludo_turn(uuid) to authenticated;

do $$ begin
  alter publication supabase_realtime add table public.game_sessions;
exception when duplicate_object then null;
end $$;
do $$ begin
  alter publication supabase_realtime add table public.game_session_players;
exception when duplicate_object then null;
end $$;
