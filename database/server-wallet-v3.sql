-- ================================================================
-- Bahjawi Live - Server Wallet v3
-- Paste this WHOLE file in: Supabase Dashboard > SQL Editor > Run
-- Safe to re-run: it is additive/idempotent and does NOT change
-- existing balances.
--
-- Decisions baked in (approved earlier):
--   * NEW profiles start with 500 coins (matches the live UI).
--     EXISTING profiles keep whatever balance they already have.
--   * Gift receiver gets 70% of the cost, 30% is burned.
--   * Daily reward streak cycle: 10, 15, 20, 25, 30, 40, 100
--     (Morocco date, once per day, a missed day resets the streak).
--   * Coins can only move through the functions below; direct
--     client updates to profiles.coins are reverted by trigger,
--     and every server-side move is written to coin_ledger.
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

commit;

-- ================================================================
-- After running: the site needs NO restart. New profiles start
-- at 500. The old play_instant_game() RPC is left untouched.
-- ================================================================
