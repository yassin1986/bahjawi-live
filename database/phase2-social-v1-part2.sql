-- BAHJAWI LIVE - Phase 2 server SQL, PART 2 of 4 (phone-friendly split)
-- Run parts 1..4 IN ORDER in Supabase SQL Editor (one part at a time).
-- Each part is its own transaction and is safe to re-run in order.
-- Same statements, same order as database/phase2-social-v1.sql (merged file).
-- Do NOT run a selected fragment: paste the WHOLE part, then press Run.

begin;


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
commit;
