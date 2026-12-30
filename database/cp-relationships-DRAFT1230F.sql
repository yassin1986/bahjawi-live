-- Bahjawi Live — CP relationships (DRAFT 1230F, 30 Dec 2026)
-- =========================================================
-- REVIEW ONLY — NOT APPLIED. Nothing here has run against production.
-- Gates before applying: (1) Yassine's separate explicit approval for
-- production SQL, (2) restore-tested backup, (3) verify in production:
-- profiles PK (draft references auth.users(id); the current client
-- inserts profiles.id = auth uid), coin_ledger columns (id, user_id,
-- delta, kind, ref), and the live send_gift ref format
-- 'room:<room>:gift:<key>:from:<recipient uuid>' that the gift
-- trigger parses. (4) Isolated-project test of RLS + RPCs + trigger.
-- Client: js/cp.js (preview/cp1230f). Until this draft is applied with
-- approval, cp_* RPCs return 404 and the preview shows an honest
-- "server not enabled yet" state with no demo data.
-- =========================================================

create table if not exists public.cp_relationships (
  id                uuid primary key default gen_random_uuid(),
  initiator_id      uuid not null references auth.users(id) on delete cascade,
  partner_id        uuid not null references auth.users(id) on delete cascade,
  status            text not null default 'pending'
                      check (status in ('pending','accepted','declined','ended','cancelled')),
  intimacy_points   int  not null default 0 check (intimacy_points >= 0),
  gifts_exchanged   int  not null default 0 check (gifts_exchanged >= 0),
  interactions_count int not null default 0 check (interactions_count >= 0),
  created_at        timestamptz not null default now(),
  responded_at      timestamptz,
  accepted_at       timestamptz,
  ended_at          timestamptz,
  ended_by          uuid references auth.users(id) on delete set null,
  check (initiator_id <> partner_id)
);
-- One live (pending or accepted) relationship per unordered pair.
create unique index if not exists cp_one_live_per_pair
  on public.cp_relationships
     (least(initiator_id, partner_id), greatest(initiator_id, partner_id))
  where status in ('pending', 'accepted');
create index if not exists cp_rel_initiator_idx on public.cp_relationships (initiator_id, status);
create index if not exists cp_rel_partner_idx   on public.cp_relationships (partner_id, status);

create table if not exists public.cp_interactions (
  id              uuid primary key default gen_random_uuid(),
  relationship_id uuid not null references public.cp_relationships(id) on delete cascade,
  actor_id        uuid not null references auth.users(id) on delete cascade,
  kind            text not null check (kind in ('gift','room_together','message','game')),
  points          int  not null default 0 check (points >= 0),
  gift_key        text,
  source_key      text unique,
  created_at      timestamptz not null default now()
);
create index if not exists cp_interactions_rel_idx
  on public.cp_interactions (relationship_id, created_at desc);

create table if not exists public.cp_notifications (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  relationship_id uuid references public.cp_relationships(id) on delete cascade,
  kind            text not null check (kind in
                    ('request_received','request_accepted','request_declined',
                     'request_cancelled','relationship_ended','points_milestone')),
  body            text not null,
  is_read         boolean not null default false,
  created_at      timestamptz not null default now()
);
create index if not exists cp_notifications_inbox_idx
  on public.cp_notifications (user_id, created_at desc);

alter table public.cp_relationships enable row level security;
alter table public.cp_interactions  enable row level security;
alter table public.cp_notifications enable row level security;

revoke all on public.cp_relationships, public.cp_interactions, public.cp_notifications from anon;
-- Direct client access is read-only for participants; every write goes
-- through the SECURITY DEFINER RPCs below (no direct insert/update grants).
grant select on public.cp_relationships to authenticated;
grant select on public.cp_interactions  to authenticated;
grant select, update on public.cp_notifications to authenticated;

drop policy if exists cp_rel_read_participants on public.cp_relationships;
create policy cp_rel_read_participants on public.cp_relationships
  for select to authenticated
  using (initiator_id = auth.uid() or partner_id = auth.uid());
drop policy if exists cp_inter_read_participants on public.cp_interactions;
create policy cp_inter_read_participants on public.cp_interactions
  for select to authenticated
  using (exists (select 1 from public.cp_relationships r
                 where r.id = relationship_id
                   and (r.initiator_id = auth.uid() or r.partner_id = auth.uid())));
drop policy if exists cp_notif_read_own on public.cp_notifications;
create policy cp_notif_read_own on public.cp_notifications
  for select to authenticated using (user_id = auth.uid());
drop policy if exists cp_notif_update_own on public.cp_notifications;
create policy cp_notif_update_own on public.cp_notifications
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- helpers ----------
create or replace function public.cp_level_of(p_points int)
returns int language sql immutable set search_path = ''
as $$
  select case
    when coalesce(p_points,0) >= 10000 then 12
    when coalesce(p_points,0) >= 7500  then 11
    when coalesce(p_points,0) >= 5500  then 10
    when coalesce(p_points,0) >= 4000  then 9
    when coalesce(p_points,0) >= 3000  then 8
    when coalesce(p_points,0) >= 2200  then 7
    when coalesce(p_points,0) >= 1500  then 6
    when coalesce(p_points,0) >= 1000  then 5
    when coalesce(p_points,0) >= 600   then 4
    when coalesce(p_points,0) >= 300   then 3
    when coalesce(p_points,0) >= 100   then 2
    else 1 end;
$$;
revoke all on function public.cp_level_of(int) from public, anon;
grant execute on function public.cp_level_of(int) to authenticated;

create or replace function public.cp_notify(p_user uuid, p_rel uuid, p_kind text, p_body text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.cp_notifications (user_id, relationship_id, kind, body)
  values (p_user, p_rel, p_kind, p_body);
end;
$$;
revoke all on function public.cp_notify(uuid, uuid, text, text) from public, anon, authenticated;

-- ---------- send request ----------
create or replace function public.cp_send_request(p_target_id uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_id uuid;
begin
  if v_uid is null then raise exception 'login required'; end if;
  if p_target_id is null or p_target_id = v_uid then
    raise exception 'invalid partner' using errcode = '22023'; end if;
  if not exists (select 1 from public.profiles where id = p_target_id) then
    raise exception 'partner not found' using errcode = '22023'; end if;
  if exists (select 1 from public.cp_relationships
             where status in ('pending','accepted')
               and least(initiator_id, partner_id) = least(v_uid, p_target_id)
               and greatest(initiator_id, partner_id) = greatest(v_uid, p_target_id)) then
    raise exception 'relationship or request already exists' using errcode = '23505';
  end if;
  insert into public.cp_relationships (initiator_id, partner_id)
  values (v_uid, p_target_id) returning id into v_id;
  perform public.cp_notify(p_target_id, v_id, 'request_received',
    'وصلتك طلب ارتباط CP جديد في بهجاوي لايف.');
  return jsonb_build_object('ok', true, 'relationship_id', v_id, 'status', 'pending');
end;
$$;
revoke all on function public.cp_send_request(uuid) from public, anon;
grant execute on function public.cp_send_request(uuid) to authenticated;

-- ---------- respond (accept / decline), receiver only ----------
create or replace function public.cp_respond_request(p_relationship_id uuid, p_accept boolean)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_rel record;
begin
  if v_uid is null then raise exception 'login required'; end if;
  select * into v_rel from public.cp_relationships where id = p_relationship_id for update;
  if not found then raise exception 'request not found' using errcode = '22023'; end if;
  if v_rel.partner_id <> v_uid then raise exception 'only the receiver can respond'; end if;
  if v_rel.status <> 'pending' then raise exception 'request already handled' using errcode = '22023'; end if;
  if coalesce(p_accept, false) then
    update public.cp_relationships
       set status = 'accepted', responded_at = now(), accepted_at = now()
     where id = p_relationship_id;
    perform public.cp_notify(v_rel.initiator_id, p_relationship_id, 'request_accepted',
      'قبل شريكك طلب الارتباط. مرحبا بكما في فضاء CP.');
    return jsonb_build_object('ok', true, 'status', 'accepted');
  end if;
  update public.cp_relationships
     set status = 'declined', responded_at = now()
   where id = p_relationship_id;
  perform public.cp_notify(v_rel.initiator_id, p_relationship_id, 'request_declined',
    'رفض شريكك طلب الارتباط هذه المرة.');
  return jsonb_build_object('ok', true, 'status', 'declined');
end;
$$;
revoke all on function public.cp_respond_request(uuid, boolean) from public, anon;
grant execute on function public.cp_respond_request(uuid, boolean) to authenticated;

-- ---------- cancel outgoing pending request, initiator only ----------
create or replace function public.cp_cancel_request(p_relationship_id uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_rel record;
begin
  if v_uid is null then raise exception 'login required'; end if;
  select * into v_rel from public.cp_relationships where id = p_relationship_id for update;
  if not found then raise exception 'request not found' using errcode = '22023'; end if;
  if v_rel.initiator_id <> v_uid then raise exception 'only the sender can cancel'; end if;
  if v_rel.status <> 'pending' then raise exception 'request already handled' using errcode = '22023'; end if;
  update public.cp_relationships set status = 'cancelled', responded_at = now()
   where id = p_relationship_id;
  perform public.cp_notify(v_rel.partner_id, p_relationship_id, 'request_cancelled',
    'سُحب طلب الارتباط الذي وصلك.');
  return jsonb_build_object('ok', true, 'status', 'cancelled');
end;
$$;
revoke all on function public.cp_cancel_request(uuid) from public, anon;
grant execute on function public.cp_cancel_request(uuid) to authenticated;

-- ---------- dissolve an accepted relationship, either party ----------
create or replace function public.cp_dissolve(p_relationship_id uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_rel record; v_other uuid;
begin
  if v_uid is null then raise exception 'login required'; end if;
  select * into v_rel from public.cp_relationships where id = p_relationship_id for update;
  if not found then raise exception 'relationship not found' using errcode = '22023'; end if;
  if v_uid not in (v_rel.initiator_id, v_rel.partner_id) then raise exception 'not your relationship'; end if;
  if v_rel.status <> 'accepted' then raise exception 'relationship is not active' using errcode = '22023'; end if;
  v_other := case when v_uid = v_rel.initiator_id then v_rel.partner_id else v_rel.initiator_id end;
  update public.cp_relationships
     set status = 'ended', ended_at = now(), ended_by = v_uid
   where id = p_relationship_id;
  perform public.cp_notify(v_other, p_relationship_id, 'relationship_ended',
    'انتهى ارتباط CP. شكرا على الوقت الجميل معا.');
  return jsonb_build_object('ok', true, 'status', 'ended');
end;
$$;
revoke all on function public.cp_dissolve(uuid) from public, anon;
grant execute on function public.cp_dissolve(uuid) to authenticated;

-- ---------- shared-interaction points (client-reported kinds) ----------
-- Fixed server-side points per kind; 'gift' points come only from the
-- coin_ledger trigger below, never from the client.
create or replace function public.cp_touch(p_kind text, p_partner_id uuid, p_ref text default null)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_rel record; v_points int; v_before int; v_after int;
        v_level_before int; v_level_after int;
begin
  if v_uid is null then raise exception 'login required'; end if;
  v_points := case coalesce(p_kind, '')
    when 'room_together' then 2
    when 'message' then 1
    when 'game' then 5
    else null end;
  if v_points is null then raise exception 'invalid interaction kind' using errcode = '22023'; end if;
  select * into v_rel from public.cp_relationships
   where status = 'accepted'
     and least(initiator_id, partner_id) = least(v_uid, p_partner_id)
     and greatest(initiator_id, partner_id) = greatest(v_uid, p_partner_id)
   for update;
  if not found then raise exception 'no active CP relationship' using errcode = '22023'; end if;
  if p_kind = 'room_together' and exists (
       select 1 from public.cp_interactions
        where relationship_id = v_rel.id and actor_id = v_uid and kind = 'room_together'
          and created_at > now() - interval '50 seconds') then
    return jsonb_build_object('ok', false, 'reason', 'cooldown');
  end if;
  v_before := v_rel.intimacy_points;
  insert into public.cp_interactions (relationship_id, actor_id, kind, points, source_key)
  values (v_rel.id, v_uid, p_kind, v_points,
          'touch:' || v_uid::text || ':' || p_kind || ':' || coalesce(nullif(p_ref,''), gen_random_uuid()::text));
  update public.cp_relationships
     set intimacy_points = intimacy_points + v_points,
         interactions_count = interactions_count + 1
   where id = v_rel.id
   returning intimacy_points into v_after;
  v_level_before := public.cp_level_of(v_before);
  v_level_after  := public.cp_level_of(v_after);
  if v_level_after > v_level_before then
    perform public.cp_notify(v_rel.initiator_id, v_rel.id, 'points_milestone',
      'وصلت علاقتكما CP إلى المستوى ' || v_level_after::text || '.');
    perform public.cp_notify(v_rel.partner_id, v_rel.id, 'points_milestone',
      'وصلت علاقتكما CP إلى المستوى ' || v_level_after::text || '.');
  end if;
  return jsonb_build_object('ok', true, 'points', v_after,
    'level', v_level_after, 'added', v_points);
end;
$$;
revoke all on function public.cp_touch(text, uuid, text) from public, anon;
grant execute on function public.cp_touch(text, uuid, text) to authenticated;

-- ---------- gift points: trigger on the real gift ledger ----------
create or replace function public.cp_gift_ledger_after()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_ref text; v_recip uuid; v_cost int; v_rel record; v_new_id uuid;
        v_before int; v_after int;
begin
  if NEW.kind is distinct from 'gift_send' then return NEW; end if;
  v_ref := coalesce(NEW.ref, '');
  if v_ref not like '%:from:%' then return NEW; end if;
  begin
    v_recip := split_part(v_ref, ':from:', 2)::uuid;
  exception when others then
    return NEW;
  end;
  v_cost := -coalesce(NEW.delta, 0);
  if v_cost <= 0 then return NEW; end if;
  select * into v_rel from public.cp_relationships
   where status = 'accepted'
     and least(initiator_id, partner_id) = least(NEW.user_id, v_recip)
     and greatest(initiator_id, partner_id) = greatest(NEW.user_id, v_recip)
   for update;
  if not found then return NEW; end if;
  v_before := v_rel.intimacy_points;
  insert into public.cp_interactions (relationship_id, actor_id, kind, points, gift_key, source_key)
  values (v_rel.id, NEW.user_id, 'gift', v_cost,
          split_part(split_part(v_ref, ':gift:', 2), ':from:', 1),
          'ledger:' || NEW.id::text)
  on conflict (source_key) do nothing
  returning id into v_new_id;
  if v_new_id is null then return NEW; end if; -- idempotent replay already counted
  update public.cp_relationships
     set intimacy_points = intimacy_points + v_cost,
         gifts_exchanged = gifts_exchanged + 1,
         interactions_count = interactions_count + 1
   where id = v_rel.id
   returning intimacy_points into v_after;
  if public.cp_level_of(v_after) > public.cp_level_of(v_before) then
    perform public.cp_notify(v_rel.initiator_id, v_rel.id, 'points_milestone',
      'وصلت علاقتكما CP إلى المستوى ' || public.cp_level_of(v_after)::text || '.');
    perform public.cp_notify(v_rel.partner_id, v_rel.id, 'points_milestone',
      'وصلت علاقتكما CP إلى المستوى ' || public.cp_level_of(v_after)::text || '.');
  end if;
  return NEW;
end;
$$;
revoke all on function public.cp_gift_ledger_after() from public, anon, authenticated;
drop trigger if exists cp_gift_ledger_after_trg on public.coin_ledger;
create trigger cp_gift_ledger_after_trg
  after insert on public.coin_ledger
  for each row execute function public.cp_gift_ledger_after();

-- ---------- my CP space (one pull for the Me tab) ----------
create or replace function public.cp_my_space()
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_out jsonb;
begin
  if v_uid is null then raise exception 'login required'; end if;
  select jsonb_build_object(
    'relationships', coalesce((select jsonb_agg(x order by x->>'accepted_at' desc)
      from (select jsonb_build_object(
        'id', r.id, 'partner_id', case when r.initiator_id = v_uid then r.partner_id else r.initiator_id end,
        'partner_name', coalesce((select p.username from public.profiles p
          where p.id = case when r.initiator_id = v_uid then r.partner_id else r.initiator_id end),
          'عضو بهجاوي'),
        'i_am_initiator', r.initiator_id = v_uid,
        'points', r.intimacy_points, 'level', public.cp_level_of(r.intimacy_points),
        'gifts_exchanged', r.gifts_exchanged,
        'interactions_count', r.interactions_count,
        'created_at', r.created_at, 'accepted_at', r.accepted_at
      ) as x from public.cp_relationships r
      where r.status = 'accepted' and v_uid in (r.initiator_id, r.partner_id)) s), '[]'::jsonb),
    'incoming', coalesce((select jsonb_agg(x order by x->>'created_at' desc)
      from (select jsonb_build_object(
        'id', r.id, 'partner_id', r.initiator_id,
        'partner_name', coalesce((select p.username from public.profiles p where p.id = r.initiator_id), 'عضو بهجاوي'),
        'created_at', r.created_at
      ) as x from public.cp_relationships r
      where r.status = 'pending' and r.partner_id = v_uid) s), '[]'::jsonb),
    'outgoing', coalesce((select jsonb_agg(x order by x->>'created_at' desc)
      from (select jsonb_build_object(
        'id', r.id, 'partner_id', r.partner_id,
        'partner_name', coalesce((select p.username from public.profiles p where p.id = r.partner_id), 'عضو بهجاوي'),
        'created_at', r.created_at
      ) as x from public.cp_relationships r
      where r.status = 'pending' and r.initiator_id = v_uid) s), '[]'::jsonb),
    'history', coalesce((select jsonb_agg(x order by x->>'created_at' desc)
      from (select jsonb_build_object(
        'id', r.id, 'partner_id', case when r.initiator_id = v_uid then r.partner_id else r.initiator_id end,
        'partner_name', coalesce((select p.username from public.profiles p
          where p.id = case when r.initiator_id = v_uid then r.partner_id else r.initiator_id end),
          'عضو بهجاوي'),
        'status', r.status, 'points', r.intimacy_points,
        'level', public.cp_level_of(r.intimacy_points),
        'created_at', r.created_at, 'accepted_at', r.accepted_at, 'ended_at', r.ended_at
      ) as x from public.cp_relationships r
      where r.status in ('ended','declined','cancelled')
        and v_uid in (r.initiator_id, r.partner_id)
      order by coalesce(r.ended_at, r.responded_at, r.created_at) desc limit 10) s), '[]'::jsonb),
    'notifications', coalesce((select jsonb_agg(x order by x->>'created_at' desc)
      from (select jsonb_build_object(
        'id', n.id, 'kind', n.kind, 'body', n.body,
        'is_read', n.is_read, 'created_at', n.created_at
      ) as x from public.cp_notifications n
      where n.user_id = v_uid
      order by n.created_at desc limit 20) s), '[]'::jsonb),
    'unread', coalesce((select count(*) from public.cp_notifications n
      where n.user_id = v_uid and not n.is_read), 0)
  ) into v_out;
  return v_out;
end;
$$;
revoke all on function public.cp_my_space() from public, anon;
grant execute on function public.cp_my_space() to authenticated;

create or replace function public.cp_search_profiles(p_query text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_q text := trim(coalesce(p_query, ''));
begin
  if v_uid is null then raise exception 'login required'; end if;
  if char_length(v_q) < 2 then return
    jsonb_build_object('ok', true, 'results', '[]'::jsonb); end if;
  return jsonb_build_object('ok', true, 'results', coalesce((
    select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.username)
                     order by p.username)
      from (select id, username from public.profiles
             where id <> v_uid and username ilike '%' || v_q || '%'
             order by username limit 10) p), '[]'::jsonb));
end;
$$;
revoke all on function public.cp_search_profiles(text) from public, anon;
grant execute on function public.cp_search_profiles(text) to authenticated;

create or replace function public.cp_mark_notifications_read()
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_n int;
begin
  if v_uid is null then raise exception 'login required'; end if;
  update public.cp_notifications set is_read = true
   where user_id = v_uid and not is_read;
  get diagnostics v_n = row_count;
  return jsonb_build_object('ok', true, 'marked', v_n);
end;
$$;
revoke all on function public.cp_mark_notifications_read() from public, anon;
grant execute on function public.cp_mark_notifications_read() to authenticated;

-- =========================================================
-- Open decisions (do not guess at apply time):
--  a) Realtime push for requests/notifications: not in this draft.
--     The client pulls cp_my_space when Me opens and polls while
--     visible; push is a later approved phase.
--  b) Blocking: no block table yet. CP requests from a blocked member
--     are not filtered until Yassine decides blocking in this phase.
--  c) Multiple simultaneous CP relationships: allowed by design
--     (one live relationship per pair, not per person). If Yassine
--     wants a one-partner rule, add it before applying.
--  d) Dissolve keeps the row as 'ended' history with its points;
--     a fresh request between the same pair is allowed afterwards.
--  e) Rate limiting beyond the room_together cooldown: none yet.
-- =========================================================
