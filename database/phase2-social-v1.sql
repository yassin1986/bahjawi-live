-- ================================================================
-- BAHJAWI LIVE — Phase 2 server SQL (ONE merged file)
-- ================================================================
-- IMPORTANT / HOW TO APPLY (by Yassine himself, never by chat):
--   1) Open Supabase Dashboard -> SQL Editor.
--   2) Paste this ENTIRE file and press Run once.
--   3) This single file replaces pasting the older wallet/admin
--      files separately for Phase 2. It is wrapped in one
--      transaction: if anything errors, nothing is applied.
--   4) After it runs, add yourself as first site owner with YOUR
--      auth user UUID from Authentication -> Users:
--        insert into public.admin_members (user_id, role)
--        values ('PUT-YOUR-UUID-HERE', 'owner')
--        on conflict (user_id) do update set role = 'owner';
--      Ordinary users/moderators are then managed with the
--      existing admin role RPCs and the Phase-2 admin queue.
--   5) Existing balances are not changed. New profiles start at
--      500 coins. Guests (anonymous Supabase sign-ins) keep working;
--      email accounts are additional and persist server-side.
--   6) No password or secret belongs in chat or in this file.
--
-- Contents:
--   * Server wallet v3: coin_ledger, wallet_get_mine,
--     claim_daily_reward (10/15/20/25/30/40/100), send_gift,
--     server-drawn casino_play (wheel/slot/roulette/dice).
--   * Admin members: owner/general/room/member roles.
--   * Phase 2: friendships, direct messages, notifications,
--     reports/support, persistent game_results, solo_scores,
--     XP/levels/activity/achievements, leaderboards, bans.
--   * Anti-tamper: coin/stat/ban fields can only change through
--     security-definer RPCs; ledger writes award XP server-side
--     and are blocked for effectively banned accounts.
--   * Blackjack/bingo remain local/session games in this phase;
--     no server coin settlement is claimed for them here.
-- ================================================================

begin;

-- 1) Daily-reward columns on profiles --------------------------------
alter table public.profiles
  add column if not exists last_daily_bonus timestamptz,
  add column if not exists daily_streak int not null default 0,
  add column if not exists daily_last_date date;

alter table public.profiles alter column coins set default 500;

-- 2) Coin ledger (append-only audit trail) ---------------------------
create table if not exists public.coin_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  delta int not null,
  balance_after int not null,
  kind text not null,
  ref text,
  created_at timestamptz not null default now()
);
create index if not exists coin_ledger_user_created_idx
  on public.coin_ledger (user_id, created_at desc);

alter table public.coin_ledger enable row level security;
drop policy if exists coin_ledger_select_own on public.coin_ledger;
create policy coin_ledger_select_own on public.coin_ledger
  for select to authenticated using (auth.uid() = user_id);
revoke all on public.coin_ledger from public, anon;
grant select on public.coin_ledger to authenticated;

-- 3) Protect coins: trigger forces 500 on insert, reverts direct edits
create or replace function public.protect_coins()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    new.coins := 500;
    return new;
  end if;
  if tg_op = 'UPDATE'
     and new.coins is distinct from old.coins
     and coalesce(current_setting('bahjawi.internal_coin_tx', true), '') <> '1' then
    new.coins := old.coins;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_coins on public.profiles;
drop trigger if exists protect_coins_trigger on public.profiles;
drop trigger if exists trg_profiles_protect_coins on public.profiles;
drop trigger if exists profiles_protect_coins on public.profiles;
create trigger trg_protect_coins
  before insert or update of coins on public.profiles
  for each row execute function public.protect_coins();

-- 4) The ONLY way coins move server-side (internal, never exposed) ---
drop function if exists public._internal_add_coins(uuid, int);
create or replace function public._internal_add_coins(
  p_user_id uuid,
  p_delta int,
  p_kind text default 'adjust',
  p_ref text default null
)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old int;
  v_new int;
begin
  perform set_config('bahjawi.internal_coin_tx', '1', true);
  select coins into v_old from public.profiles where id = p_user_id for update;
  if not found then
    perform set_config('bahjawi.internal_coin_tx', '0', true);
    raise exception 'profile not found';
  end if;
  v_new := greatest(0, v_old + p_delta);
  update public.profiles set coins = v_new where id = p_user_id;
  perform set_config('bahjawi.internal_coin_tx', '0', true);
  insert into public.coin_ledger (user_id, delta, balance_after, kind, ref)
  values (p_user_id, v_new - v_old, v_new, coalesce(p_kind, 'adjust'), p_ref);
  return v_new;
end;
$$;
revoke all on function public._internal_add_coins(uuid, int, text, text)
  from public, anon, authenticated;

-- 5) My wallet (balance + daily state) --------------------------------
create or replace function public.wallet_get_mine()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_coins int;
  v_streak int;
  v_last date;
  v_last_bonus timestamptz;
begin
  if v_uid is null then raise exception 'login required'; end if;
  select coins, daily_streak, daily_last_date, last_daily_bonus
    into v_coins, v_streak, v_last, v_last_bonus
    from public.profiles where id = v_uid;
  if not found then raise exception 'profile not found'; end if;
  return jsonb_build_object(
    'ok', true,
    'coins', v_coins,
    'balance', v_coins,
    'daily_streak', coalesce(v_streak, 0),
    'daily_last_date', v_last,
    'last_daily_bonus', v_last_bonus
  );
end;
$$;
revoke all on function public.wallet_get_mine() from public, anon;
grant execute on function public.wallet_get_mine() to authenticated;

-- 6) Daily reward: 10/15/20/25/30/40/100, Morocco day, once per day --
create or replace function public.claim_daily_reward()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rewards int[] := array[10, 15, 20, 25, 30, 40, 100];
  v_uid uuid := auth.uid();
  v_coins int;
  v_streak int;
  v_last date;
  v_today date;
  v_reward int;
  v_new int;
begin
  if v_uid is null then raise exception 'login required'; end if;
  select coins, coalesce(daily_streak, 0), daily_last_date
    into v_coins, v_streak, v_last
    from public.profiles where id = v_uid for update;
  if not found then raise exception 'profile not found'; end if;

  v_today := (now() at time zone 'Africa/Casablanca')::date;

  if v_last = v_today then
    return jsonb_build_object(
      'ok', true, 'awarded', 0, 'already_claimed_today', true,
      'streak', v_streak, 'reward', 0, 'coins', v_coins, 'balance', v_coins,
      'next_reward', v_rewards[(v_streak % 7) + 1]
    );
  end if;

  if v_last = v_today - 1 then
    v_streak := v_streak + 1;
  else
    v_streak := 1;
  end if;
  v_reward := v_rewards[((v_streak - 1) % 7) + 1];

  update public.profiles
     set daily_streak = v_streak,
         daily_last_date = v_today,
         last_daily_bonus = now()
   where id = v_uid;

  v_new := public._internal_add_coins(
    v_uid, v_reward, 'daily_reward', 'streak:' || v_streak);

  return jsonb_build_object(
    'ok', true, 'awarded', v_reward, 'already_claimed_today', false,
    'streak', v_streak, 'reward', v_reward, 'coins', v_new, 'balance', v_new,
    'next_reward', v_rewards[(v_streak % 7) + 1]
  );
end;
$$;
revoke all on function public.claim_daily_reward() from public, anon;
grant execute on function public.claim_daily_reward() to authenticated;

-- Old production name: delegate to the fixed implementation.
drop function if exists public.claim_daily_bonus();
create function public.claim_daily_bonus()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  return public.claim_daily_reward();
end;
$$;
revoke all on function public.claim_daily_bonus() from public, anon;
grant execute on function public.claim_daily_bonus() to authenticated;

-- 7) Gifts: full catalog (mirrors GIFT_CATALOG in js/engine.js) -------
drop function if exists public.send_gift(text, uuid, text);
create function public.send_gift(
  p_room_id text,
  p_recipient_id uuid,
  p_gift_key text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_cost int;
  v_credit int;
  v_sender_new int;
  v_recip_new int := null;
begin
  if v_uid is null then raise exception 'login required'; end if;
  if p_recipient_id is not null and p_recipient_id = v_uid then
    raise exception 'cannot gift yourself';
  end if;

  v_cost := case p_gift_key
    when 'rose' then 10
    when 'teapot' then 15
    when 'tea' then 20
    when 'honey' then 25
    when 'dice' then 30
    when 'tray' then 40
    when 'drum' then 50
    when 'star' then 60
    when 'tajine' then 70
    when 'horse' then 80
    when 'zellige' then 90
    when 'crown' then 120
    when 'oud' then 150
    when 'palace' then 200
    when 'kaftan' then 250
    when 'babouche' then 300
    when 'babmk' then 400
    when 'car' then 500
    else null
  end;
  if v_cost is null then raise exception 'unknown gift'; end if;

  -- lock sender (and recipient if known) in a stable order
  perform 1 from public.profiles
   where id in (v_uid, p_recipient_id)
   order by id for update;

  if not exists (select 1 from public.profiles where id = v_uid) then
    raise exception 'profile not found';
  end if;
  if (select coins from public.profiles where id = v_uid) < v_cost then
    raise exception 'insufficient coins';
  end if;

  v_sender_new := public._internal_add_coins(
    v_uid, -v_cost, 'gift_send',
    'room:' || coalesce(p_room_id, '') || ':gift:' || p_gift_key);

  v_credit := 0;
  if p_recipient_id is not null
     and exists (select 1 from public.profiles where id = p_recipient_id) then
    v_credit := floor(v_cost * 0.7)::int;
    v_recip_new := public._internal_add_coins(
      p_recipient_id, v_credit, 'gift_receive',
      'room:' || coalesce(p_room_id, '') || ':gift:' || p_gift_key || ':from:' || v_uid);
  end if;

  return jsonb_build_object(
    'ok', true, 'cost', v_cost, 'credited', v_credit,
    'coins', v_sender_new, 'balance', v_sender_new,
    'recipient_coins', v_recip_new
  );
end;
$$;
revoke all on function public.send_gift(text, uuid, text) from public, anon;
grant execute on function public.send_gift(text, uuid, text) to authenticated;

-- 8) Casino (server-authoritative for wheel/slot/roulette/dice) -------
-- One atomic call: check balance, draw server-side, pay out, ledger.
-- Payout rules mirror the client files exactly:
--   wheel:   sectors [0,1.2,0,0,2,0,1.5,0,0,1.2,3,0], payout = round(bet*m)
--   slot:    weighted bag 6/5/4/3/2/1, p3/p2 tables in casino-slot.js
--   roulette: straight x36 total, dozen x3 total, outside x2 total
--   dice:    over/under pay 1, seven/double pay 4 (profit)
-- Blackjack and bingo stay local/demo in this phase (session state).
create or replace function public.casino_play(
  p_game text,
  p_bet int,
  p_choice text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_bal int;
  v_payout int := 0;
  v_delta int;
  v_new int;
  v_sector int := null;
  v_mult numeric := null;
  v_win int := null;
  v_num int := null;
  v_r1 int := null;
  v_r2 int := null;
  v_sym text[] := null;
  v_bag text[] := array[
    'coffee','coffee','coffee','coffee','coffee','coffee',
    'pot','pot','pot','pot','pot',
    'cheb','cheb','cheb','cheb',
    'star','star','star',
    'moon','moon',
    'khamsa'
  ];
  v_won boolean := false;
  v_is_red boolean := false;
  v_reds int[] := array[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
  v_pair text := null;
  v_sum int;
begin
  if v_uid is null then raise exception 'login required'; end if;
  if p_bet is null or p_bet < 1 or p_bet > 100000 then
    raise exception 'invalid bet';
  end if;

  select coins into v_bal from public.profiles where id = v_uid for update;
  if not found then raise exception 'profile not found'; end if;
  if v_bal < p_bet then raise exception 'insufficient coins'; end if;

  if p_game = 'wheel' then
    v_sector := floor(random() * 12)::int;
    v_mult := (array[0,1.2,0,0,2,0,1.5,0,0,1.2,3,0]::numeric[])[v_sector + 1];
    v_payout := round(p_bet * v_mult)::int;

  elsif p_game = 'slot' then
    v_sym := array[
      v_bag[1 + floor(random() * 21)::int],
      v_bag[1 + floor(random() * 21)::int],
      v_bag[1 + floor(random() * 21)::int]
    ];
    if v_sym[1] = v_sym[2] and v_sym[2] = v_sym[3] then
      v_payout := round(p_bet * (case v_sym[1]
        when 'coffee' then 5 when 'pot' then 6 when 'cheb' then 8
        when 'star' then 12 when 'moon' then 20 when 'khamsa' then 40
        else 0 end))::int;
    else
      if v_sym[1] = v_sym[2] then v_pair := v_sym[1];
      elsif v_sym[2] = v_sym[3] then v_pair := v_sym[2];
      elsif v_sym[1] = v_sym[3] then v_pair := v_sym[1]; end if;
      if v_pair is not null then
        v_payout := round(p_bet * (case v_pair
          when 'coffee' then 0.4 when 'pot' then 0.5
          when 'cheb' then 0.6 when 'star' then 0.8
          else 0 end))::int;
      end if;
    end if;

  elsif p_game = 'roulette' then
    if p_choice is null then raise exception 'bet choice required'; end if;
    v_win := floor(random() * 37)::int;
    v_is_red := v_win = any (v_reds);
    if p_choice like 'num:%' then
      v_num := nullif(substring(p_choice from 5), '')::int;
      if v_num < 0 or v_num > 36 then raise exception 'invalid bet choice'; end if;
      v_won := (v_win = v_num);
      v_payout := case when v_won then p_bet * 36 else 0 end;
    else
      if v_win = 0 then
        v_won := false;
      elsif p_choice = 'red' then v_won := v_is_red;
      elsif p_choice = 'black' then v_won := not v_is_red;
      elsif p_choice = 'odd' then v_won := (v_win % 2 = 1);
      elsif p_choice = 'even' then v_won := (v_win % 2 = 0);
      elsif p_choice = 'low' then v_won := (v_win between 1 and 18);
      elsif p_choice = 'high' then v_won := (v_win between 19 and 36);
      elsif p_choice = 'd1' then v_won := (v_win between 1 and 12);
      elsif p_choice = 'd2' then v_won := (v_win between 13 and 24);
      elsif p_choice = 'd3' then v_won := (v_win between 25 and 36);
      else raise exception 'invalid bet choice';
      end if;
      if v_won then
        v_payout := p_bet * (case when p_choice in ('d1','d2','d3') then 3 else 2 end);
      end if;
    end if;

  elsif p_game = 'dice' then
    if p_choice is null then raise exception 'bet choice required'; end if;
    v_r1 := 1 + floor(random() * 6)::int;
    v_r2 := 1 + floor(random() * 6)::int;
    v_sum := v_r1 + v_r2;
    if p_choice = 'over' then
      v_won := v_sum > 7; v_payout := case when v_won then p_bet * 2 else 0 end;
    elsif p_choice = 'under' then
      v_won := v_sum < 7; v_payout := case when v_won then p_bet * 2 else 0 end;
    elsif p_choice = 'seven' then
      v_won := v_sum = 7; v_payout := case when v_won then p_bet * 5 else 0 end;
    elsif p_choice = 'dbl' then
      v_won := v_r1 = v_r2; v_payout := case when v_won then p_bet * 5 else 0 end;
    else raise exception 'invalid bet choice';
    end if;

  else
    raise exception 'unknown game';
  end if;

  v_delta := v_payout - p_bet;
  v_new := public._internal_add_coins(
    v_uid, v_delta, 'casino_' || p_game, p_choice);

  insert into public.game_results (user_id, game, bet, payout, delta, meta)
  values (v_uid, p_game, p_bet, v_payout, v_delta,
          jsonb_build_object('choice', p_choice, 'source', 'casino_play'));

  return jsonb_build_object(
    'ok', true, 'game', p_game, 'bet', p_bet,
    'payout', v_payout, 'delta', v_delta,
    'coins', v_new, 'balance', v_new,
    'sector', v_sector, 'multiplier', v_mult,
    'symbols', v_sym, 'win', v_win, 'r1', v_r1, 'r2', v_r2,
    'choice', p_choice
  );
end;
$$;
revoke all on function public.casino_play(text, int, text) from public, anon;
grant execute on function public.casino_play(text, int, text) to authenticated;

create table if not exists public.admin_members (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  role        text not null check (role in ('owner','general','room','member')),
  created_by  uuid references auth.users (id),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.admin_members enable row level security;

-- ---------- دوال الرتبة (security definer باش نتفاداو RLS recursion) ----------
create or replace function public.my_admin_role()
returns text
language sql stable security definer set search_path = public
as $$
  select coalesce(
    (select role from public.admin_members where user_id = auth.uid()),
    'member'
  );
$$;

create or replace function public.is_site_owner()
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.my_admin_role() = 'owner';
$$;

create or replace function public.is_site_moderator()
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.my_admin_role() in ('owner','general','room');
$$;

create or replace function public.can_moderate_rooms()
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.my_admin_role() in ('owner','general','room');
$$;

revoke all on function public.my_admin_role() from public;
revoke all on function public.is_site_owner() from public;
revoke all on function public.is_site_moderator() from public;
revoke all on function public.can_moderate_rooms() from public;
grant execute on function public.my_admin_role() to authenticated;
grant execute on function public.is_site_owner() to authenticated;
grant execute on function public.is_site_moderator() to authenticated;
grant execute on function public.can_moderate_rooms() to authenticated;

-- ---------- سياسات RLS ----------
drop policy if exists admin_members_read_own_or_mods on public.admin_members;
drop policy if exists admin_members_insert_owner on public.admin_members;
drop policy if exists admin_members_update_owner on public.admin_members;
drop policy if exists admin_members_delete_owner on public.admin_members;

create policy admin_members_read_own_or_mods
  on public.admin_members for select to authenticated
  using (auth.uid() = user_id or public.is_site_moderator());

create policy admin_members_insert_owner
  on public.admin_members for insert to authenticated
  with check (public.is_site_owner());

create policy admin_members_update_owner
  on public.admin_members for update to authenticated
  using (public.is_site_owner())
  with check (public.is_site_owner());

create policy admin_members_delete_owner
  on public.admin_members for delete to authenticated
  using (public.is_site_owner());

-- ---------- حماية آخر مالك ----------
create or replace function public.protect_last_owner()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    if old.role = 'owner'
       and (select count(*) from public.admin_members where role = 'owner') <= 1 then
      raise exception 'Bahjawi: cannot remove the last site owner' using errcode = 'check_violation';
    end if;
    return old;
  end if;
  if tg_op = 'UPDATE' then
    if old.role = 'owner' and new.role <> 'owner'
       and (select count(*) from public.admin_members where role = 'owner') <= 1 then
      raise exception 'Bahjawi: cannot demote the last site owner' using errcode = 'check_violation';
    end if;
    new.updated_at = now();
    return new;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_last_owner on public.admin_members;
create trigger trg_protect_last_owner
  before update or delete on public.admin_members
  for each row execute function public.protect_last_owner();

-- ---------- RPCs: تبديل الرتبة / حذف عضو (للمالك بوحدو) ----------
create or replace function public.admin_set_role(p_user uuid, p_role text)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_role text := lower(coalesce(p_role, ''));
begin
  if public.my_admin_role() <> 'owner' then
    raise exception 'Bahjawi admin: only the site owner can change roles' using errcode = '42501';
  end if;
  if v_role not in ('owner','general','room','member') then
    raise exception 'Bahjawi admin: invalid role %', p_role using errcode = '22023';
  end if;
  if not exists (select 1 from auth.users where id = p_user) then
    raise exception 'Bahjawi admin: unknown user %', p_user using errcode = '22023';
  end if;
  insert into public.admin_members (user_id, role, created_by)
  values (p_user, v_role, auth.uid())
  on conflict (user_id) do update
    set role = excluded.role, updated_at = now();
  return jsonb_build_object('ok', true, 'user_id', p_user, 'role', v_role);
end;
$$;

create or replace function public.admin_remove_member(p_user uuid)
returns jsonb
language plpgsql security definer set search_path = public
as $$
begin
  if public.my_admin_role() <> 'owner' then
    raise exception 'Bahjawi admin: only the site owner can remove members' using errcode = '42501';
  end if;
  delete from public.admin_members where user_id = p_user;
  return jsonb_build_object('ok', true, 'user_id', p_user);
end;
$$;

create or replace function public.admin_my_role()
returns text
language sql stable security definer set search_path = public
as $$
  select public.my_admin_role();
$$;

revoke all on function public.admin_set_role(uuid, text) from public;
revoke all on function public.admin_remove_member(uuid) from public;
revoke all on function public.admin_my_role() from public;
grant execute on function public.admin_set_role(uuid, text) to authenticated;
grant execute on function public.admin_remove_member(uuid) to authenticated;
grant execute on function public.admin_my_role() to authenticated;

-- ============================================================
-- PHASE 2 SECTION — real accounts data, social graph, levels,
-- achievements, leaderboards, reports/support, admin queue.
-- This section runs after the server-wallet and admin-members
-- sections inside the same transaction.
-- ============================================================

-- 1) Profile fields for levels / activity / bans ----------------
alter table public.profiles
  add column if not exists xp int not null default 0,
  add column if not exists activity_points int not null default 0,
  add column if not exists activity_date date,
  add column if not exists display_name text,
  add column if not exists bio text,
  add column if not exists avatar_url text,
  add column if not exists is_banned boolean not null default false,
  add column if not exists ban_reason text,
  add column if not exists banned_until timestamptz,
  add column if not exists last_seen_at timestamptz not null default now();

create or replace function public.level_from_xp(p_xp int)
returns int
language sql immutable
set search_path = ''
as $$
  select least(50, greatest(1,
    1 + floor(sqrt(greatest(coalesce(p_xp, 0), 0)::double precision / 100.0))::int));
$$;

create or replace function public.is_effectively_banned(p_user uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = p_user
      and (p.is_banned or (p.banned_until is not null and p.banned_until > now()))
  );
$$;

create or replace function public.bh2_require_not_banned(p_user uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if public.is_effectively_banned(p_user) then
    raise exception 'account is banned' using errcode = '42501';
  end if;
end;
$$;
revoke all on function public.level_from_xp(int) from public, anon;
revoke all on function public.is_effectively_banned(uuid) from public, anon;
revoke all on function public.bh2_require_not_banned(uuid) from public, anon, authenticated;

-- Client-side edits to stats/ban fields are reverted. Server code
-- sets bahjawi.internal_coin_tx='1' inside its own transaction.
create or replace function public.protect_profile_stats()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.xp := 0;
    new.activity_points := 0;
    new.activity_date := null;
    new.is_banned := false;
    new.ban_reason := null;
    new.banned_until := null;
    new.last_seen_at := coalesce(new.last_seen_at, now());
    return new;
  end if;
  if coalesce(current_setting('bahjawi.internal_coin_tx', true), '') <> '1' then
    new.xp := old.xp;
    new.activity_points := old.activity_points;
    new.activity_date := old.activity_date;
    new.is_banned := old.is_banned;
    new.ban_reason := old.ban_reason;
    new.banned_until := old.banned_until;
    new.last_seen_at := old.last_seen_at;
  end if;
  return new;
end;
$$;
drop trigger if exists trg_protect_profile_stats on public.profiles;
create trigger trg_protect_profile_stats
  before insert or update on public.profiles
  for each row execute function public.protect_profile_stats();
revoke all on function public.protect_profile_stats() from public, anon, authenticated;

-- 2) Social tables -------------------------------------------------
create table if not exists public.friendships (
  id bigint generated always as identity primary key,
  requester_id uuid not null references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'blocked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint friendships_not_self check (requester_id <> addressee_id),
  constraint friendships_pair_unique unique (requester_id, addressee_id)
);
create index if not exists friendships_addressee_status_idx
  on public.friendships (addressee_id, status, created_at desc);
create index if not exists friendships_requester_status_idx
  on public.friendships (requester_id, status, created_at desc);

create table if not exists public.direct_messages (
  id bigint generated always as identity primary key,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint direct_messages_not_self check (sender_id <> recipient_id)
);
create index if not exists direct_messages_recipient_idx
  on public.direct_messages (recipient_id, read_at, created_at desc);
create index if not exists direct_messages_pair_idx
  on public.direct_messages (sender_id, recipient_id, created_at desc);
create index if not exists direct_messages_pair_rev_idx
  on public.direct_messages (recipient_id, sender_id, created_at desc);

create table if not exists public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  title text,
  body text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx
  on public.notifications (user_id, created_at desc);
create index if not exists notifications_user_unread_idx
  on public.notifications (user_id, read_at, created_at desc);

create table if not exists public.reports (
  id bigint generated always as identity primary key,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_user uuid references public.profiles (id) on delete set null,
  target_room text,
  reason text not null check (reason in ('abuse', 'spam', 'scam', 'cheating', 'other')),
  details text check (details is null or char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles (id) on delete set null
);
create index if not exists reports_status_created_idx
  on public.reports (status, created_at desc);

create table if not exists public.support_tickets (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  subject text not null check (char_length(btrim(subject)) between 1 and 120),
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  email text check (email is null or char_length(email) <= 254),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index if not exists support_tickets_status_idx
  on public.support_tickets (status, created_at desc);

create table if not exists public.game_results (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  game text not null,
  bet int,
  payout int,
  delta int not null,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists game_results_user_created_idx
  on public.game_results (user_id, created_at desc);

create table if not exists public.solo_scores (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  game text not null check (game in ('escape','fruit','colors','parking','bubbles','treasure','basket','kingdom')),
  best_score int not null default 0 check (best_score >= 0),
  best_level int not null default 1 check (best_level between 1 and 50),
  plays int not null default 0 check (plays >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, game)
);

create table if not exists public.achievements (
  code text primary key,
  title text not null,
  description text,
  created_at timestamptz not null default now()
);
create table if not exists public.user_achievements (
  user_id uuid not null references public.profiles (id) on delete cascade,
  code text not null references public.achievements (code) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (user_id, code)
);
insert into public.achievements (code, title, description) values
  ('first_daily', 'أول مكافأة يومية', 'استلم أول مكافأة دخول'),
  ('streak_7', 'سلسلة 7 أيام', 'كمّل 7 أيام متتالية'),
  ('gift_sender_10', 'صديق الهدايا', 'صيفط 10 هدايا'),
  ('gift_receiver_10', 'نجم الهدايا', 'استلم 10 هدايا'),
  ('games_25', 'اللاعب', 'لعب 25 جولة كازينو'),
  ('rich_1000', 'غني بالكوينز', 'وصل لرصيد 1000 كوينز'),
  ('rich_5000', 'ملك الكوينز', 'وصل لرصيد 5000 كوينز'),
  ('level_5', 'المستوى 5', 'وصل للمستوى 5'),
  ('level_10', 'المستوى 10', 'وصل للمستوى 10'),
  ('friends_5', 'اجتماعي', 'عندو 5 أصدقاء'),
  ('solo_8', 'بطل الألعاب الفردية', 'سجّل نتيجة فالألعاب الفردية الثمانية')
on conflict (code) do nothing;

-- 3) RLS: reads are scoped; writes go through RPCs only -----------
alter table public.friendships enable row level security;
alter table public.direct_messages enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.support_tickets enable row level security;
alter table public.game_results enable row level security;
alter table public.solo_scores enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;

drop policy if exists friendships_select_own on public.friendships;
drop policy if exists direct_messages_select_own on public.direct_messages;
drop policy if exists notifications_select_own on public.notifications;
drop policy if exists reports_select_own_or_mods on public.reports;
drop policy if exists support_select_own_or_mods on public.support_tickets;
drop policy if exists game_results_select_own on public.game_results;
drop policy if exists solo_scores_select_own on public.solo_scores;
drop policy if exists achievements_select_auth on public.achievements;
drop policy if exists user_achievements_select_own_or_mods on public.user_achievements;

create policy friendships_select_own on public.friendships
  for select to authenticated
  using (auth.uid() = requester_id or auth.uid() = addressee_id);
create policy direct_messages_select_own on public.direct_messages
  for select to authenticated
  using (auth.uid() = sender_id or auth.uid() = recipient_id);
create policy notifications_select_own on public.notifications
  for select to authenticated
  using (auth.uid() = user_id);
create policy reports_select_own_or_mods on public.reports
  for select to authenticated
  using (auth.uid() = reporter_id or public.is_site_moderator());
create policy support_select_own_or_mods on public.support_tickets
  for select to authenticated
  using (auth.uid() = user_id or public.is_site_moderator());
create policy game_results_select_own on public.game_results
  for select to authenticated
  using (auth.uid() = user_id);
create policy solo_scores_select_own on public.solo_scores
  for select to authenticated
  using (auth.uid() = user_id);
create policy achievements_select_auth on public.achievements
  for select to authenticated using (true);
create policy user_achievements_select_own_or_mods on public.user_achievements
  for select to authenticated
  using (auth.uid() = user_id or public.is_site_moderator());

revoke all on public.friendships, public.direct_messages, public.notifications,
  public.reports, public.support_tickets, public.game_results,
  public.solo_scores, public.achievements, public.user_achievements
  from public, anon;
grant select on public.friendships, public.direct_messages, public.notifications,
  public.reports, public.support_tickets, public.game_results,
  public.solo_scores, public.achievements, public.user_achievements
  to authenticated;

-- 4) Internal helpers: notifications + achievements ---------------
create or replace function public.bh2_notify(
  p_user uuid, p_kind text, p_title text, p_body text default null
)
returns bigint
language plpgsql security definer
set search_path = ''
as $$
declare v_id bigint;
begin
  insert into public.notifications (user_id, kind, title, body)
  values (p_user, p_kind, p_title, p_body)
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.bh2_award_achievement(p_user uuid, p_code text)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
declare
  v_rows int;
  v_title text;
begin
  insert into public.user_achievements (user_id, code)
  values (p_user, p_code)
  on conflict (user_id, code) do nothing;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then return false; end if;
  select a.title into v_title from public.achievements a where a.code = p_code;
  perform public.bh2_notify(
    p_user, 'achievement', 'إنجاز جديد 🏅', coalesce(v_title, p_code));
  return true;
end;
$$;
revoke all on function public.bh2_notify(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.bh2_award_achievement(uuid, text) from public, anon, authenticated;

-- 5) Ban guard + XP/activity awards, driven by coin_ledger -------
-- Banned accounts cannot receive ledger entries, so every coin RPC
-- that writes a ledger row fails atomically for banned users.
create or replace function public.guard_banned_coin_ledger()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if public.is_effectively_banned(new.user_id) then
    raise exception 'account is banned' using errcode = '42501';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_guard_banned_coin_ledger on public.coin_ledger;
create trigger trg_guard_banned_coin_ledger
  before insert on public.coin_ledger
  for each row execute function public.guard_banned_coin_ledger();
revoke all on function public.guard_banned_coin_ledger() from public, anon, authenticated;

create or replace function public.award_activity_from_ledger()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := new.user_id;
  v_today date := (now() at time zone 'Africa/Casablanca')::date;
  v_xp int := 0;
  v_act int := 0;
  v_old_xp int;
  v_old_points int;
  v_old_date date;
  v_base_points int;
  v_allowed int;
  v_new_xp int;
  v_new_coins int;
  v_level int;
  v_streak int;
  v_count int;
begin
  if new.kind = 'daily_reward' then
    v_xp := 15; v_act := 5;
  elsif new.kind like 'casino_%' then
    v_xp := case when new.delta > 0 then 10 else 4 end;
    v_act := 3;
  elsif new.kind = 'gift_send' then
    v_xp := 2; v_act := 2;
  elsif new.kind = 'gift_receive' then
    v_xp := 3; v_act := 1;
  else
    return new;
  end if;

  perform set_config('bahjawi.internal_coin_tx', '1', true);
  select p.xp, p.activity_points, p.activity_date, p.coins, coalesce(p.daily_streak, 0)
    into v_old_xp, v_old_points, v_old_date, v_new_coins, v_streak
    from public.profiles p where p.id = v_uid for update;
  if not found then
    perform set_config('bahjawi.internal_coin_tx', '0', true);
    return new;
  end if;

  v_base_points := case when v_old_date = v_today then v_old_points else 0 end;
  v_allowed := greatest(0, least(v_act, 100 - v_base_points));
  v_new_xp := v_old_xp + v_xp;
  update public.profiles
     set xp = v_new_xp,
         activity_points = v_base_points + v_allowed,
         activity_date = v_today
   where id = v_uid;
  perform set_config('bahjawi.internal_coin_tx', '0', true);

  v_level := public.level_from_xp(v_new_xp);
  if new.kind = 'daily_reward' then
    perform public.bh2_award_achievement(v_uid, 'first_daily');
    if v_streak >= 7 then
      perform public.bh2_award_achievement(v_uid, 'streak_7');
    end if;
  elsif new.kind = 'gift_send' then
    select count(*)::int into v_count from public.coin_ledger
     where user_id = v_uid and kind = 'gift_send';
    if v_count >= 10 then perform public.bh2_award_achievement(v_uid, 'gift_sender_10'); end if;
  elsif new.kind = 'gift_receive' then
    select count(*)::int into v_count from public.coin_ledger
     where user_id = v_uid and kind = 'gift_receive';
    if v_count >= 10 then perform public.bh2_award_achievement(v_uid, 'gift_receiver_10'); end if;
  elsif new.kind like 'casino_%' then
    select count(*)::int into v_count from public.coin_ledger
     where user_id = v_uid and kind like 'casino_%';
    if v_count >= 25 then perform public.bh2_award_achievement(v_uid, 'games_25'); end if;
  end if;

  if v_new_coins >= 1000 then perform public.bh2_award_achievement(v_uid, 'rich_1000'); end if;
  if v_new_coins >= 5000 then perform public.bh2_award_achievement(v_uid, 'rich_5000'); end if;
  if v_level >= 5 then perform public.bh2_award_achievement(v_uid, 'level_5'); end if;
  if v_level >= 10 then perform public.bh2_award_achievement(v_uid, 'level_10'); end if;
  return new;
end;
$$;
drop trigger if exists trg_award_activity_from_ledger on public.coin_ledger;
create trigger trg_award_activity_from_ledger
  after insert on public.coin_ledger
  for each row execute function public.award_activity_from_ledger();
revoke all on function public.award_activity_from_ledger() from public, anon, authenticated;

-- friends_5 is awarded when a friendship becomes accepted.
create or replace function public.award_friends_achievement()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_count int;
begin
  if new.status <> 'accepted' then return new; end if;
  foreach v_user in array array[new.requester_id, new.addressee_id] loop
    select count(*)::int into v_count from public.friendships f
     where f.status = 'accepted'
       and (f.requester_id = v_user or f.addressee_id = v_user);
    if v_count >= 5 then
      perform public.bh2_award_achievement(v_user, 'friends_5');
    end if;
  end loop;
  return new;
end;
$$;
drop trigger if exists trg_award_friends_achievement on public.friendships;
create trigger trg_award_friends_achievement
  after insert or update of status on public.friendships
  for each row execute function public.award_friends_achievement();
revoke all on function public.award_friends_achievement() from public, anon, authenticated;

-- 6) Identity / presence -------------------------------------------
create or replace function public.phase2_me()
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  p public.profiles%rowtype;
  v_friends int;
  v_unread_notifs int;
  v_unread_dms int;
  v_ach jsonb;
begin
  if v_uid is null then raise exception 'login required'; end if;
  select * into p from public.profiles where id = v_uid;
  if not found then raise exception 'profile not found'; end if;
  select count(*)::int into v_friends from public.friendships f
   where f.status = 'accepted' and (f.requester_id = v_uid or f.addressee_id = v_uid);
  select count(*)::int into v_unread_notifs from public.notifications n
   where n.user_id = v_uid and n.read_at is null;
  select count(*)::int into v_unread_dms from public.direct_messages m
   where m.recipient_id = v_uid and m.read_at is null;
  select coalesce(jsonb_agg(ua.code order by ua.earned_at), '[]'::jsonb)
    into v_ach from public.user_achievements ua where ua.user_id = v_uid;
  return jsonb_build_object(
    'id', p.id,
    'user_id', p.id,
    'username', p.username,
    'coins', p.coins,
    'xp', p.xp,
    'level', public.level_from_xp(p.xp),
    'activity_points', p.activity_points,
    'activity_date', p.activity_date,
    'daily_streak', coalesce(p.daily_streak, 0),
    'daily_last_date', p.daily_last_date,
    'last_daily_bonus', p.last_daily_bonus,
    'display_name', p.display_name,
    'bio', p.bio,
    'avatar_url', p.avatar_url,
    'is_banned', p.is_banned or (p.banned_until is not null and p.banned_until > now()),
    'ban_reason', p.ban_reason,
    'banned_until', p.banned_until,
    'last_seen_at', p.last_seen_at,
    'admin_role', public.my_admin_role(),
    'friends_count', v_friends,
    'unread_notifications', v_unread_notifs,
    'unread_messages', v_unread_dms,
    'achievements', v_ach
  );
end;
$$;
revoke all on function public.phase2_me() from public, anon;
grant execute on function public.phase2_me() to authenticated;

create or replace function public.phase2_touch()
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_today date := (now() at time zone 'Africa/Casablanca')::date;
  v_old_points int;
  v_old_date date;
  v_base int;
  v_new_points int;
begin
  if v_uid is null then raise exception 'login required'; end if;
  select p.activity_points, p.activity_date into v_old_points, v_old_date
    from public.profiles p where p.id = v_uid for update;
  if not found then raise exception 'profile not found'; end if;
  v_base := case when v_old_date = v_today then v_old_points else 0 end;
  v_new_points := v_base;
  if not public.is_effectively_banned(v_uid) then
    v_new_points := least(100, v_base + 1);
  end if;
  perform set_config('bahjawi.internal_coin_tx', '1', true);
  update public.profiles
     set last_seen_at = now(),
         activity_points = v_new_points,
         activity_date = v_today
   where id = v_uid;
  perform set_config('bahjawi.internal_coin_tx', '0', true);
  return jsonb_build_object('ok', true, 'activity_points', v_new_points, 'last_seen_at', now());
end;
$$;
revoke all on function public.phase2_touch() from public, anon;
grant execute on function public.phase2_touch() to authenticated;

-- 7) Friends ---------------------------------------------------------
create or replace function public.user_search(p_q text)
returns table (user_id uuid, username text)
language plpgsql security definer
set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'login required'; end if;
  perform public.bh2_require_not_banned(v_uid);
  if p_q is null or char_length(btrim(p_q)) = 0 then return; end if;
  return query
    select p.id, p.username
      from public.profiles p
     where p.id <> v_uid
       and position(lower(btrim(p_q)) in lower(coalesce(p.username, ''))) > 0
       and not p.is_banned
       and (p.banned_until is null or p.banned_until <= now())
     order by p.username
     limit 10;
end;
$$;
revoke all on function public.user_search(text) from public, anon;
grant execute on function public.user_search(text) to authenticated;

create or replace function public.friends_list()
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_friends jsonb;
  v_in jsonb;
  v_out jsonb;
begin
  if v_uid is null then raise exception 'login required'; end if;
  select coalesce(jsonb_agg(
      jsonb_build_object('user_id', o.id, 'username', o.username)
      order by o.username), '[]'::jsonb)
    into v_friends
    from public.friendships f
    join public.profiles o
      on o.id = case when f.requester_id = v_uid then f.addressee_id else f.requester_id end
   where f.status = 'accepted' and (f.requester_id = v_uid or f.addressee_id = v_uid);
  select coalesce(jsonb_agg(
      jsonb_build_object('user_id', o.id, 'username', o.username)
      order by f.created_at), '[]'::jsonb)
    into v_in
    from public.friendships f
    join public.profiles o on o.id = f.requester_id
   where f.status = 'pending' and f.addressee_id = v_uid;
  select coalesce(jsonb_agg(
      jsonb_build_object('user_id', o.id, 'username', o.username)
      order by f.created_at), '[]'::jsonb)
    into v_out
    from public.friendships f
    join public.profiles o on o.id = f.addressee_id
   where f.status = 'pending' and f.requester_id = v_uid;
  return jsonb_build_object(
    'friends', v_friends, 'pending_in', v_in, 'pending_out', v_out);
end;
$$;
revoke all on function public.friends_list() from public, anon;
grant execute on function public.friends_list() to authenticated;

create or replace function public.friend_request(p_user uuid)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_low uuid;
  v_high uuid;
  v_row public.friendships%rowtype;
  v_name text;
begin
  if v_uid is null then raise exception 'login required'; end if;
  if p_user is null or p_user = v_uid then raise exception 'invalid user'; end if;
  perform public.bh2_require_not_banned(v_uid);
  if not exists (select 1 from public.profiles p where p.id = p_user)
     or public.is_effectively_banned(p_user) then
    raise exception 'user unavailable';
  end if;
  v_low := least(v_uid, p_user);
  v_high := greatest(v_uid, p_user);
  select * into v_row from public.friendships f
   where f.requester_id = v_low and f.addressee_id = v_high for update;
  if found then
    if v_row.status = 'accepted' then
      return jsonb_build_object('ok', true, 'status', 'accepted');
    end if;
    if v_row.status = 'blocked' then
      raise exception 'user unavailable';
    end if;
    if v_row.requester_id = v_uid then
      return jsonb_build_object('ok', true, 'status', 'pending');
    end if;
    -- Reverse pending request: accepting it is the friendly answer.
    update public.friendships set status = 'accepted', updated_at = now()
     where id = v_row.id;
    select p.username into v_name from public.profiles p where p.id = v_uid;
    perform public.bh2_notify(p_user, 'friend_accepted', 'صديق جديد ✓',
      '@' || coalesce(v_name, '') || ' قبل طلب الصداقة ديالك');
    return jsonb_build_object('ok', true, 'status', 'accepted');
  end if;
  insert into public.friendships (requester_id, addressee_id, status)
  values (v_low, v_high, 'pending');
  select p.username into v_name from public.profiles p where p.id = v_uid;
  perform public.bh2_notify(p_user, 'friend_request', 'طلب صداقة جديد',
    '@' || coalesce(v_name, '') || ' بغا يزيدك صديق');
  return jsonb_build_object('ok', true, 'status', 'pending');
end;
$$;
revoke all on function public.friend_request(uuid) from public, anon;
grant execute on function public.friend_request(uuid) to authenticated;

create or replace function public.friend_respond(p_user uuid, p_accept boolean)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.friendships%rowtype;
  v_name text;
begin
  if v_uid is null then raise exception 'login required'; end if;
  if p_user is null or p_accept is null then raise exception 'invalid request'; end if;
  perform public.bh2_require_not_banned(v_uid);
  select * into v_row from public.friendships f
   where f.requester_id = p_user and f.addressee_id = v_uid and f.status = 'pending'
   for update;
  if not found then raise exception 'friend request not found'; end if;
  select p.username into v_name from public.profiles p where p.id = v_uid;
  if p_accept then
    update public.friendships set status = 'accepted', updated_at = now()
     where id = v_row.id;
    perform public.bh2_notify(p_user, 'friend_accepted', 'صديق جديد ✓',
      '@' || coalesce(v_name, '') || ' قبل طلب الصداقة ديالك');
    return jsonb_build_object('ok', true, 'status', 'accepted');
  end if;
  delete from public.friendships where id = v_row.id;
  return jsonb_build_object('ok', true, 'status', 'declined');
end;
$$;
revoke all on function public.friend_respond(uuid, boolean) from public, anon;
grant execute on function public.friend_respond(uuid, boolean) to authenticated;

-- 8) Private messages ----------------------------------------------
create or replace function public.dm_send(p_to uuid, p_body text)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_text text := btrim(coalesce(p_body, ''));
  v_name text;
  v_id bigint;
begin
  if v_uid is null then raise exception 'login required'; end if;
  if p_to is null or p_to = v_uid then raise exception 'invalid recipient'; end if;
  if char_length(v_text) < 1 or char_length(v_text) > 1000 then
    raise exception 'invalid message';
  end if;
  perform public.bh2_require_not_banned(v_uid);
  if not exists (select 1 from public.profiles p where p.id = p_to)
     or public.is_effectively_banned(p_to) then
    raise exception 'user unavailable';
  end if;
  if exists (
    select 1 from public.friendships f
     where f.status = 'blocked'
       and ((f.requester_id = v_uid and f.addressee_id = p_to)
         or (f.requester_id = p_to and f.addressee_id = v_uid))
  ) then
    raise exception 'user unavailable';
  end if;
  insert into public.direct_messages (sender_id, recipient_id, body)
  values (v_uid, p_to, v_text)
  returning id into v_id;
  select p.username into v_name from public.profiles p where p.id = v_uid;
  perform public.bh2_notify(p_to, 'dm', 'رسالة خاصة جديدة',
    '@' || coalesce(v_name, '') || ': ' || left(v_text, 120));
  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;
revoke all on function public.dm_send(uuid, text) from public, anon;
grant execute on function public.dm_send(uuid, text) to authenticated;

create or replace function public.dm_list(p_user uuid default null)
returns table (
  id bigint, sender_id uuid, recipient_id uuid, body text,
  read_at timestamptz, created_at timestamptz,
  sender_username text, recipient_username text
)
language plpgsql security definer
set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'login required'; end if;
  if p_user is not null then
    if p_user = v_uid then raise exception 'invalid user'; end if;
    return query
      select m.id, m.sender_id, m.recipient_id, m.body, m.read_at, m.created_at,
             sp.username, rp.username
        from public.direct_messages m
        join public.profiles sp on sp.id = m.sender_id
        join public.profiles rp on rp.id = m.recipient_id
       where (m.sender_id = v_uid and m.recipient_id = p_user)
          or (m.sender_id = p_user and m.recipient_id = v_uid)
       order by m.created_at asc, m.id asc
       limit 200;
  else
    return query
      select m.id, m.sender_id, m.recipient_id, m.body, m.read_at, m.created_at,
             sp.username, rp.username
        from public.direct_messages m
        join public.profiles sp on sp.id = m.sender_id
        join public.profiles rp on rp.id = m.recipient_id
       where m.sender_id = v_uid or m.recipient_id = v_uid
       order by m.created_at desc, m.id desc
       limit 100;
  end if;
end;
$$;
revoke all on function public.dm_list(uuid) from public, anon;
grant execute on function public.dm_list(uuid) to authenticated;

create or replace function public.dm_mark_read(p_user uuid)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_rows int;
begin
  if v_uid is null then raise exception 'login required'; end if;
  if p_user is null then raise exception 'invalid user'; end if;
  update public.direct_messages
     set read_at = now()
   where recipient_id = v_uid and sender_id = p_user and read_at is null;
  get diagnostics v_rows = row_count;
  return jsonb_build_object('ok', true, 'marked', v_rows);
end;
$$;
revoke all on function public.dm_mark_read(uuid) from public, anon;
grant execute on function public.dm_mark_read(uuid) to authenticated;

-- 9) Notifications + ledger + leaderboard + solo results ----------
create or replace function public.notifications_list()
returns table (
  id bigint, user_id uuid, kind text, title text, body text,
  read_at timestamptz, created_at timestamptz
)
language plpgsql security definer
set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'login required'; end if;
  return query
    select n.id, n.user_id, n.kind, n.title, n.body, n.read_at, n.created_at
      from public.notifications n
     where n.user_id = v_uid
     order by n.created_at desc, n.id desc
     limit 50;
end;
$$;
revoke all on function public.notifications_list() from public, anon;
grant execute on function public.notifications_list() to authenticated;

create or replace function public.notifications_mark_read()
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_rows int;
begin
  if v_uid is null then raise exception 'login required'; end if;
  update public.notifications set read_at = now()
   where user_id = v_uid and read_at is null;
  get diagnostics v_rows = row_count;
  return jsonb_build_object('ok', true, 'marked', v_rows);
end;
$$;
revoke all on function public.notifications_mark_read() from public, anon;
grant execute on function public.notifications_mark_read() to authenticated;

create or replace function public.my_ledger(p_limit int default 30)
returns table (
  id bigint, user_id uuid, delta int, balance_after int,
  kind text, ref text, created_at timestamptz
)
language plpgsql security definer
set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'login required'; end if;
  return query
    select l.id, l.user_id, l.delta, l.balance_after, l.kind, l.ref, l.created_at
      from public.coin_ledger l
     where l.user_id = v_uid
     order by l.created_at desc, l.id desc
     limit least(100, greatest(1, coalesce(p_limit, 30)));
end;
$$;
revoke all on function public.my_ledger(int) from public, anon;
grant execute on function public.my_ledger(int) to authenticated;

create or replace function public.leaderboard(p_kind text, p_limit int default 20)
returns table (
  user_id uuid, username text, coins int, xp int,
  level int, activity_points int
)
language plpgsql security definer
set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_limit int := least(100, greatest(1, coalesce(p_limit, 20)));
begin
  if v_uid is null then raise exception 'login required'; end if;
  if p_kind = 'coins' then
    return query
      select p.id, p.username, p.coins, p.xp,
             public.level_from_xp(p.xp), p.activity_points
        from public.profiles p
       where not p.is_banned and (p.banned_until is null or p.banned_until <= now())
       order by p.coins desc, p.xp desc, p.username asc
       limit v_limit;
  elsif p_kind = 'level' then
    return query
      select p.id, p.username, p.coins, p.xp,
             public.level_from_xp(p.xp), p.activity_points
        from public.profiles p
       where not p.is_banned and (p.banned_until is null or p.banned_until <= now())
       order by p.xp desc, p.coins desc, p.username asc
       limit v_limit;
  elsif p_kind = 'activity' then
    return query
      select p.id, p.username, p.coins, p.xp,
             public.level_from_xp(p.xp), p.activity_points
        from public.profiles p
       where not p.is_banned and (p.banned_until is null or p.banned_until <= now())
       order by p.activity_points desc, p.xp desc, p.username asc
       limit v_limit;
  else
    raise exception 'invalid leaderboard kind';
  end if;
end;
$$;
revoke all on function public.leaderboard(text, int) from public, anon;
grant execute on function public.leaderboard(text, int) to authenticated;

create or replace function public.record_solo(p_game text, p_score int, p_level int)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_today date := (now() at time zone 'Africa/Casablanca')::date;
  v_row public.solo_scores%rowtype;
  v_is_best boolean := false;
  v_games int;
  v_old_points int;
  v_old_date date;
  v_base int;
  v_xp_add int := 0;
begin
  if v_uid is null then raise exception 'login required'; end if;
  perform public.bh2_require_not_banned(v_uid);
  if p_game not in ('escape','fruit','colors','parking','bubbles','treasure','basket','kingdom') then
    raise exception 'invalid game';
  end if;
  if p_score is null or p_score < 0 or p_score > 10000000 then
    raise exception 'invalid score';
  end if;
  if p_level is null or p_level < 1 or p_level > 50 then
    raise exception 'invalid level';
  end if;

  select * into v_row from public.solo_scores s
   where s.user_id = v_uid and s.game = p_game for update;
  if not found then
    v_is_best := true;
    insert into public.solo_scores (user_id, game, best_score, best_level, plays)
    values (v_uid, p_game, p_score, p_level, 1)
    returning * into v_row;
  else
    v_is_best := p_score > v_row.best_score;
    update public.solo_scores
       set best_score = greatest(best_score, p_score),
           best_level = case when p_score > best_score then p_level else best_level end,
           plays = plays + 1,
           updated_at = now()
     where user_id = v_uid and game = p_game
     returning * into v_row;
  end if;

  if v_is_best then
    v_xp_add := least(20, 2 + floor(p_score / 1000)::int);
    select p.activity_points, p.activity_date into v_old_points, v_old_date
      from public.profiles p where p.id = v_uid for update;
    if found then
      v_base := case when v_old_date = v_today then v_old_points else 0 end;
      perform set_config('bahjawi.internal_coin_tx', '1', true);
      update public.profiles
         set xp = xp + v_xp_add,
             activity_points = least(100, v_base + 1),
             activity_date = v_today
       where id = v_uid;
      perform set_config('bahjawi.internal_coin_tx', '0', true);
    end if;
  end if;

  select count(distinct s.game)::int into v_games
    from public.solo_scores s where s.user_id = v_uid;
  if v_games >= 8 then
    perform public.bh2_award_achievement(v_uid, 'solo_8');
  end if;

  return jsonb_build_object(
    'ok', true, 'game', p_game, 'score', p_score, 'level', p_level,
    'best_score', v_row.best_score, 'best_level', v_row.best_level,
    'is_best', v_is_best, 'plays', v_row.plays, 'xp_added', v_xp_add);
end;
$$;
revoke all on function public.record_solo(text, int, int) from public, anon;
grant execute on function public.record_solo(text, int, int) to authenticated;

-- 10) Reports / support / admin queue ------------------------------
create or replace function public.bh2_notify_moderators(
  p_kind text, p_title text, p_body text default null
)
returns int
language plpgsql security definer
set search_path = ''
as $$
declare v_mod record; v_count int := 0;
begin
  for v_mod in
    select am.user_id from public.admin_members am
     where am.role in ('owner', 'general', 'room')
  loop
    perform public.bh2_notify(v_mod.user_id, p_kind, p_title, p_body);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.bh2_notify_moderators(text, text, text) from public, anon, authenticated;

create or replace function public.report_create(
  p_target uuid default null,
  p_room text default null,
  p_reason text default 'other',
  p_details text default null
)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id bigint;
  v_name text;
begin
  if v_uid is null then raise exception 'login required'; end if;
  perform public.bh2_require_not_banned(v_uid);
  if coalesce(p_reason, '') not in ('abuse', 'spam', 'scam', 'cheating', 'other') then
    raise exception 'invalid reason';
  end if;
  if p_target is not null then
    if p_target = v_uid then raise exception 'invalid target'; end if;
    if not exists (select 1 from public.profiles p where p.id = p_target) then
      raise exception 'invalid target';
    end if;
  end if;
  if p_room is not null and char_length(btrim(p_room)) = 0 then p_room := null; end if;
  if p_room is not null and char_length(p_room) > 120 then
    raise exception 'invalid room';
  end if;
  if p_details is not null and char_length(p_details) > 1000 then
    raise exception 'details too long';
  end if;
  insert into public.reports (reporter_id, target_user, target_room, reason, details)
  values (v_uid, p_target, p_room, p_reason, p_details)
  returning id into v_id;
  select p.username into v_name from public.profiles p where p.id = v_uid;
  perform public.bh2_notify_moderators(
    'report', 'تبليغ جديد 🚩',
    '@' || coalesce(v_name, '') || ' · ' || p_reason ||
    coalesce(' · ' || p_details, ''));
  return jsonb_build_object('ok', true, 'id', v_id, 'status', 'open');
end;
$$;
revoke all on function public.report_create(uuid, text, text, text) from public, anon;
grant execute on function public.report_create(uuid, text, text, text) to authenticated;

create or replace function public.support_create(
  p_subject text,
  p_body text,
  p_email text default null
)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_subject text := btrim(coalesce(p_subject, ''));
  v_body text := btrim(coalesce(p_body, ''));
  v_id bigint;
begin
  if v_uid is null then raise exception 'login required'; end if;
  perform public.bh2_require_not_banned(v_uid);
  if char_length(v_subject) < 1 or char_length(v_subject) > 120 then
    raise exception 'invalid subject';
  end if;
  if char_length(v_body) < 1 or char_length(v_body) > 2000 then
    raise exception 'invalid message';
  end if;
  if p_email is not null and (char_length(p_email) > 254 or position('@' in p_email) = 0) then
    raise exception 'invalid email';
  end if;
  insert into public.support_tickets (user_id, subject, body, email)
  values (v_uid, v_subject, v_body, nullif(btrim(coalesce(p_email, '')), ''))
  returning id into v_id;
  perform public.bh2_notify_moderators(
    'support', 'رسالة دعم جديدة 🛟', v_subject || ': ' || left(v_body, 120));
  return jsonb_build_object('ok', true, 'id', v_id, 'status', 'open');
end;
$$;
revoke all on function public.support_create(text, text, text) from public, anon;
grant execute on function public.support_create(text, text, text) to authenticated;

create or replace function public.admin_queue()
returns table (
  id bigint, reporter_id uuid, target_user uuid, target_room text,
  reason text, details text, status text, created_at timestamptz,
  resolved_at timestamptz, resolved_by uuid,
  target_username text, reporter_username text
)
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.is_site_moderator() then
    raise exception 'moderator required' using errcode = '42501';
  end if;
  return query
    select r.id, r.reporter_id, r.target_user, r.target_room,
           r.reason, r.details, r.status, r.created_at,
           r.resolved_at, r.resolved_by,
           tp.username, rp.username
      from public.reports r
      left join public.profiles tp on tp.id = r.target_user
      join public.profiles rp on rp.id = r.reporter_id
     order by (r.status = 'open') desc, r.created_at desc
     limit 100;
end;
$$;
revoke all on function public.admin_queue() from public, anon;
grant execute on function public.admin_queue() to authenticated;

create or replace function public.admin_resolve_report(p_id bigint)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_row public.reports%rowtype;
begin
  if v_uid is null then raise exception 'login required'; end if;
  if not public.is_site_moderator() then
    raise exception 'moderator required' using errcode = '42501';
  end if;
  select * into v_row from public.reports r where r.id = p_id for update;
  if not found then raise exception 'report not found'; end if;
  if v_row.status <> 'open' then
    return jsonb_build_object('ok', true, 'id', p_id, 'status', v_row.status);
  end if;
  update public.reports
     set status = 'resolved', resolved_at = now(), resolved_by = v_uid
   where id = p_id;
  perform public.bh2_notify(v_row.reporter_id, 'report_resolved',
    'تبليغك تعالج ✓', 'شكرا على الإبلاغ. الإدارة راجعت التبليغ ديالك.');
  return jsonb_build_object('ok', true, 'id', p_id, 'status', 'resolved');
end;
$$;
revoke all on function public.admin_resolve_report(bigint) from public, anon;
grant execute on function public.admin_resolve_report(bigint) to authenticated;

create or replace function public.admin_ban_user(
  p_user uuid,
  p_reason text default null,
  p_hours int default null
)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_role text := public.my_admin_role();
  v_reason text := left(btrim(coalesce(p_reason, 'قرار إدارة')), 500);
  v_until timestamptz := null;
begin
  if v_uid is null then raise exception 'login required'; end if;
  if v_role not in ('owner', 'general', 'room') then
    raise exception 'moderator required' using errcode = '42501';
  end if;
  if p_user is null or p_user = v_uid then raise exception 'invalid user'; end if;
  if not exists (select 1 from public.profiles p where p.id = p_user) then
    raise exception 'user not found';
  end if;
  if exists (
    select 1 from public.admin_members am
     where am.user_id = p_user and am.role = 'owner'
  ) and v_role <> 'owner' then
    raise exception 'cannot ban the site owner' using errcode = '42501';
  end if;
  if p_hours is null then
    if v_role = 'room' then
      raise exception 'permanent ban needs owner/general role' using errcode = '42501';
    end if;
  else
    if p_hours < 1 or p_hours > 87600 then raise exception 'invalid ban duration'; end if;
    v_until := now() + make_interval(hours => p_hours);
  end if;
  perform set_config('bahjawi.internal_coin_tx', '1', true);
  update public.profiles
     set is_banned = true, ban_reason = v_reason, banned_until = v_until
   where id = p_user;
  perform set_config('bahjawi.internal_coin_tx', '0', true);
  perform public.bh2_notify(p_user, 'banned', 'حسابك محظور من الإدارة',
    v_reason || case when v_until is null then ' (حظر دائم)' else ' حتى ' || v_until::text end);
  return jsonb_build_object(
    'ok', true, 'user_id', p_user, 'banned_until', v_until,
    'permanent', p_hours is null);
end;
$$;
revoke all on function public.admin_ban_user(uuid, text, int) from public, anon;
grant execute on function public.admin_ban_user(uuid, text, int) to authenticated;

create or replace function public.admin_unban_user(p_user uuid)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'login required'; end if;
  if not public.is_site_moderator() then
    raise exception 'moderator required' using errcode = '42501';
  end if;
  if p_user is null then raise exception 'invalid user'; end if;
  if not exists (select 1 from public.profiles p where p.id = p_user) then
    raise exception 'user not found';
  end if;
  perform set_config('bahjawi.internal_coin_tx', '1', true);
  update public.profiles
     set is_banned = false, ban_reason = null, banned_until = null
   where id = p_user;
  perform set_config('bahjawi.internal_coin_tx', '0', true);
  perform public.bh2_notify(p_user, 'unbanned', 'تفك الحظر ✓',
    'حسابك رجع خدام. مرحبا بيك مرة أخرى فبهجاوي.');
  return jsonb_build_object('ok', true, 'user_id', p_user);
end;
$$;
revoke all on function public.admin_unban_user(uuid) from public, anon;
grant execute on function public.admin_unban_user(uuid) to authenticated;

-- 11) Realtime (defensive: only if the publication exists) -------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table
        public.friendships, public.direct_messages, public.notifications,
        public.reports, public.support_tickets;
    exception when duplicate_object then null;
              when others then null;
    end;
  end if;
end;
$$;

commit;

-- ================================================================
-- After Run: no site restart code is needed for the SQL itself.
-- Preview/live code only becomes "on" when it calls these RPCs.
-- Do NOT publish the Phase-2 preview to live main without
-- Yassine's separate explicit approval («انشر»).
-- ================================================================
