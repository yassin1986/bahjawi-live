-- BAHJAWI LIVE - Phase 2 server SQL, PART 3 of 4 (phone-friendly split)
-- Run parts 1..4 IN ORDER in Supabase SQL Editor (one part at a time).
-- Each part is its own transaction and is safe to re-run in order.
-- Same statements, same order as database/phase2-social-v1.sql (merged file).
-- Do NOT run a selected fragment: paste the WHOLE part, then press Run.

begin;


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
commit;
