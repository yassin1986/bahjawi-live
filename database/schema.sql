-- Bahjawi Live — Secure Supabase Schema (v2)
-- Run in: Supabase Dashboard > SQL Editor. Then enable Anonymous sign-ins & Realtime.

-- 1) Tables ---------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  coins int not null default 50,
  last_daily_bonus timestamptz,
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

create table if not exists public.gift_transactions (
  id uuid primary key default gen_random_uuid(),
  room_id text not null,
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  gift_key text not null,
  cost int not null check (cost > 0),
  created_at timestamptz not null default now()
);

-- 2) Protect coins (clients can never set coins directly via table UPDATE) -
create or replace function public.protect_coins()
returns trigger language plpgsql as $$
begin
  if current_setting('bahjawi.internal_coin_tx', true) = '1' then
    return new;
  end if;
  if tg_op = 'INSERT' then new.coins := 50; end if;
  if tg_op = 'UPDATE' then new.coins := old.coins; end if;
  return new;
end $$;

drop trigger if exists trg_protect_coins on public.profiles;
create trigger trg_protect_coins
  before insert or update on public.profiles
  for each row execute function public.protect_coins();

-- 3) Internal coin helper (NOT exposed to clients) -------------------------
create or replace function public._internal_add_coins(p_user_id uuid, p_delta int)
returns int language plpgsql security definer set search_path = public as $$
declare v int;
begin
  perform set_config('bahjawi.internal_coin_tx', '1', true);
  update public.profiles
     set coins = greatest(0, least(coins + p_delta, 1000000))
   where id = p_user_id
   returning coins into v;
  return v;
end $$;

revoke all on function public._internal_add_coins(uuid, int) from public, anon, authenticated;

-- 4) Server-Authoritative Coin & Economy RPCs ------------------------------
-- Daily bonus: +50 coins once every 24 hours
create or replace function public.claim_daily_bonus()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_last timestamptz;
  v_coins int;
begin
  if auth.uid() is null then raise exception 'يجب تسجيل الدخول'; end if;
  select last_daily_bonus, coins into v_last, v_coins
    from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'الملف الشخصي غير موجود'; end if;
  if v_last is not null and v_last > now() - interval '24 hours' then
    return jsonb_build_object('ok', false, 'reason', 'تم استلام المكافأة اليومية مسبقاً', 'coins', v_coins);
  end if;
  perform set_config('bahjawi.internal_coin_tx', '1', true);
  update public.profiles
     set coins = least(coins + 50, 1000000),
         last_daily_bonus = now()
   where id = auth.uid()
   returning coins into v_coins;
  return jsonb_build_object('ok', true, 'added', 50, 'coins', v_coins);
end $$;

-- Send gift: server validates cost, deducts sender, credits 70% to recipient
create or replace function public.send_gift(p_room_id text, p_recipient_id uuid, p_gift_key text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_cost int;
  v_sender_coins int;
  v_reward int;
begin
  if auth.uid() is null then raise exception 'يجب تسجيل الدخول'; end if;
  if p_recipient_id = auth.uid() then raise exception 'لا يمكنك إرسال هدية لنفسك'; end if;
  v_cost := case p_gift_key
    when 'rose' then 5
    when 'tea' then 10
    when 'crown' then 50
    when 'rocket' then 100
    else null
  end;
  if v_cost is null then raise exception 'هدية غير صالحة'; end if;

  select coins into v_sender_coins from public.profiles where id = auth.uid() for update;
  if not found or v_sender_coins < v_cost then
    raise exception 'رصيد الكوينز غير كافٍ';
  end if;

  v_sender_coins := public._internal_add_coins(auth.uid(), -v_cost);
  v_reward := greatest(1, floor(v_cost * 0.7)::int);
  perform public._internal_add_coins(p_recipient_id, v_reward);

  insert into public.gift_transactions(room_id, sender_id, recipient_id, gift_key, cost)
  values (left(coalesce(p_room_id, 'r1'), 80), auth.uid(), p_recipient_id, p_gift_key, v_cost);

  return jsonb_build_object('ok', true, 'coins', v_sender_coins, 'cost', v_cost, 'gift', p_gift_key);
end $$;

-- Server-side instant game (dice / slot) with server RNG
create or replace function public.play_instant_game(p_game text, p_bet int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_coins int;
  v_roll1 int;
  v_roll2 int;
  v_win int := 0;
begin
  if auth.uid() is null then raise exception 'يجب تسجيل الدخول'; end if;
  if p_bet < 5 or p_bet > 500 then raise exception 'الرهان خاصو يكون بين 5 و 500'; end if;

  select coins into v_coins from public.profiles where id = auth.uid() for update;
  if not found or v_coins < p_bet then raise exception 'رصيد الكوينز غير كافٍ'; end if;

  perform public._internal_add_coins(auth.uid(), -p_bet);

  v_roll1 := 1 + floor(random() * 6)::int;
  v_roll2 := 1 + floor(random() * 6)::int;

  if p_game = 'dice' then
    if v_roll1 = v_roll2 then
      v_win := p_bet * 3;
    elsif (v_roll1 + v_roll2) >= 9 then
      v_win := floor(p_bet * 1.5)::int;
    end if;
  else
    -- Slot / wheel
    if v_roll1 = v_roll2 and v_roll1 = 6 then
      v_win := p_bet * 5;
    elsif v_roll1 = v_roll2 then
      v_win := p_bet * 2;
    elsif v_roll1 >= 5 then
      v_win := p_bet;
    end if;
  end if;

  if v_win > 0 then
    v_coins := public._internal_add_coins(auth.uid(), v_win);
  else
    select coins into v_coins from public.profiles where id = auth.uid();
  end if;

  return jsonb_build_object('ok', true, 'r1', v_roll1, 'r2', v_roll2, 'win', v_win, 'coins', v_coins);
end $$;

revoke all on function public.claim_daily_bonus() from public;
revoke all on function public.send_gift(text, uuid, text) from public;
revoke all on function public.play_instant_game(text, int) from public;
grant execute on function public.claim_daily_bonus() to authenticated;
grant execute on function public.send_gift(text, uuid, text) to authenticated;
grant execute on function public.play_instant_game(text, int) to authenticated;

-- 5) Agency RPCs -----------------------------------------------------------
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

-- 6) Row Level Security ----------------------------------------------------
alter table public.profiles enable row level security;
alter table public.agencies enable row level security;
alter table public.agency_members enable row level security;
alter table public.room_messages enable row level security;
alter table public.gift_transactions enable row level security;

drop policy if exists "profiles read"   on public.profiles;
drop policy if exists "profiles insert" on public.profiles;
drop policy if exists "profiles update" on public.profiles;
create policy "profiles read"   on public.profiles for select using (true);
create policy "profiles insert" on public.profiles for insert with check (id = auth.uid());
create policy "profiles update" on public.profiles for update using (id = auth.uid());

drop policy if exists "agencies read"   on public.agencies;
drop policy if exists "agencies insert" on public.agencies;
create policy "agencies read"   on public.agencies for select using (true);
create policy "agencies insert" on public.agencies for insert with check (owner_id = auth.uid());

drop policy if exists "members read"   on public.agency_members;
drop policy if exists "members delete" on public.agency_members;
create policy "members read"   on public.agency_members for select using (true);
create policy "members delete" on public.agency_members for delete using (user_id = auth.uid());

drop policy if exists "room_messages read"   on public.room_messages;
drop policy if exists "room_messages insert" on public.room_messages;
create policy "room_messages read"   on public.room_messages for select using (true);
create policy "room_messages insert" on public.room_messages for insert with check (true);

drop policy if exists "gift_tx read" on public.gift_transactions;
create policy "gift_tx read" on public.gift_transactions for select using (true);

-- 7) Enable Realtime for instant chat & gifts ------------------------------
do $$ begin
  alter publication supabase_realtime add table public.room_messages;
exception when duplicate_object then null;
end $$;
do $$ begin
  alter publication supabase_realtime add table public.gift_transactions;
exception when duplicate_object then null;
end $$;
