-- Bahjawi Live — member follows + direct messages (DRAFT 1230A, 29 Dec 2026)
-- =========================================================
-- REVIEW ONLY — NOT APPLIED. This file was prepared in the repo only,
-- alongside the orgsim1229e preview preview (its own preview branch). Nothing in
-- it has been run against production. Do not apply it without:
--   1. Yassine's separate explicit approval for production SQL.
--   2. A restore-tested backup (standing Phase 1 gate).
--   3. Verification of the profile/auth primary-key shape in production
--      (this draft references auth.users(id); if profiles use a
--      different key, change the FKs first — do not guess at apply time).
--   4. Yassine's decision on message permanence/deletion: the columns
--      deleted_by_sender_at / deleted_by_receiver_at support per-side
--      hiding, but whether that is the final policy (per-side hide vs
--      delete-for-both vs a retention period) is still OPEN.
--   5. A decision on whether follower/following counts may be shown to
--      other members (the draft policies below only let each member
--      read their own follow rows in both directions).
-- The preview build (orgsim1229e preview) is a local device simulation only and
-- does not use this SQL. Live stays unchanged until a later approved
-- server phase connects the client to these tables.
-- =========================================================

create table if not exists public.member_follows (
  follower_id  uuid not null references auth.users(id) on delete cascade,
  following_id uuid not null references auth.users(id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create table if not exists public.member_direct_messages (
  id                   uuid primary key default gen_random_uuid(),
  sender_id            uuid not null references auth.users(id) on delete cascade,
  receiver_id          uuid not null references auth.users(id) on delete cascade,
  body                 text not null check (char_length(body) between 1 and 2000),
  created_at           timestamptz not null default now(),
  read_at              timestamptz,
  deleted_by_sender_at   timestamptz,
  deleted_by_receiver_at timestamptz,
  check (sender_id <> receiver_id)
);

create index if not exists member_follows_following_idx
  on public.member_follows (following_id);
create index if not exists member_direct_messages_pair_idx
  on public.member_direct_messages (sender_id, receiver_id, created_at);
create index if not exists member_direct_messages_inbox_idx
  on public.member_direct_messages (receiver_id, created_at desc);

alter table public.member_follows enable row level security;
alter table public.member_direct_messages enable row level security;

revoke all on public.member_follows from anon;
revoke all on public.member_direct_messages from anon;
grant select, insert, delete on public.member_follows to authenticated;
grant select, insert, update on public.member_direct_messages to authenticated;

-- Follows: each member reads only their own rows (in both directions),
-- creates only as themselves, and removes only their own follow.
drop policy if exists member_follows_read_own on public.member_follows;
create policy member_follows_read_own on public.member_follows
  for select to authenticated
  using (follower_id = auth.uid() or following_id = auth.uid());
drop policy if exists member_follows_insert_own on public.member_follows;
create policy member_follows_insert_own on public.member_follows
  for insert to authenticated
  with check (follower_id = auth.uid() and follower_id <> following_id);
drop policy if exists member_follows_delete_own on public.member_follows;
create policy member_follows_delete_own on public.member_follows
  for delete to authenticated
  using (follower_id = auth.uid());

-- Direct messages: only the two participants read a message; only the
-- sender creates (never to self); updates are for the receiver marking
-- read_at and for either participant setting their own deletion column.
-- VERIFY this update shape and the final deletion policy at apply time.
drop policy if exists member_dm_read_participants on public.member_direct_messages;
create policy member_dm_read_participants on public.member_direct_messages
  for select to authenticated
  using (sender_id = auth.uid() or receiver_id = auth.uid());
drop policy if exists member_dm_insert_sender on public.member_direct_messages;
create policy member_dm_insert_sender on public.member_direct_messages
  for insert to authenticated
  with check (sender_id = auth.uid() and sender_id <> receiver_id);
-- 1230A improvement (REVIEW ONLY, NOT APPLIED): immutable-field guard.
-- The participant UPDATE policy below cannot by itself stop a participant
-- from rewriting body/sender/receiver. This trigger is the defence in depth:
-- only read_at (receiver, once, null -> set) and each side's own deletion
-- column may change. Verify auth.uid() availability under search_path='' in
-- the isolated test project before any production decision.
create or replace function public.member_dm_guard_update()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.sender_id is distinct from old.sender_id
     or new.receiver_id is distinct from old.receiver_id
     or new.body is distinct from old.body
     or new.created_at is distinct from old.created_at then
    raise exception 'member_direct_messages: immutable fields cannot change';
  end if;
  if new.read_at is distinct from old.read_at
     and not (auth.uid() = old.receiver_id and old.read_at is null and new.read_at is not null) then
    raise exception 'member_direct_messages: read_at guard';
  end if;
  if new.deleted_by_sender_at is distinct from old.deleted_by_sender_at
     and not (auth.uid() = old.sender_id) then
    raise exception 'member_direct_messages: sender delete guard';
  end if;
  if new.deleted_by_receiver_at is distinct from old.deleted_by_receiver_at
     and not (auth.uid() = old.receiver_id) then
    raise exception 'member_direct_messages: receiver delete guard';
  end if;
  return new;
end;
$$;
drop trigger if exists member_dm_guard_update_trg on public.member_direct_messages;
create trigger member_dm_guard_update_trg
  before update on public.member_direct_messages
  for each row execute function public.member_dm_guard_update();
revoke all on function public.member_dm_guard_update() from public, anon;

drop policy if exists member_dm_update_participants on public.member_direct_messages;
create policy member_dm_update_participants on public.member_direct_messages
  for update to authenticated
  using (sender_id = auth.uid() or receiver_id = auth.uid())
  with check (sender_id = auth.uid() or receiver_id = auth.uid());

-- =========================================================
-- 1230A open decisions (still unresolved, do not guess at apply time):
--  a) Retention/permanence: per-side hide columns exist here; final policy
--     (per-side hide vs delete-for-both vs retention period) is Yassine's.
--  b) Blocking: no block table yet. Private messages must not ship without
--     a block check (sender blocked by receiver => insert denied) or an
--     explicit Yassine decision to add it in the same phase.
--  c) Follower/following counts visibility to other members: OPEN.
--  d) Rate limiting / anti-spam for direct messages: not in this draft.
--  e) Realtime subscription policy for new messages: not in this draft.
--  f) PK shape: this draft references auth.users(id). Verify profiles PK
--     shape in production before any FK change; do not guess.
-- Gates before any production step (unchanged): Yassine separate explicit
-- approval, restore-tested backup, isolated-project test of RLS + trigger,
-- independent security review sign-off.
-- =========================================================
