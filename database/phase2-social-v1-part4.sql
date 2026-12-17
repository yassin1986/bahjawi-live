-- BAHJAWI LIVE - Phase 2 server SQL, PART 4 of 4 (phone-friendly split)
-- Run parts 1..4 IN ORDER in Supabase SQL Editor (one part at a time).
-- Each part is its own transaction and is safe to re-run in order.
-- Same statements, same order as database/phase2-social-v1.sql (merged file).
-- Do NOT run a selected fragment: paste the WHOLE part, then press Run.

begin;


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
