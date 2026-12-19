-- ============================================================
-- Bahjawi Live — Room UI T887: avatar + room background (prep only)
-- ⚠️ NOT APPLIED. Prepared in-project only, per Yassine's rule.
-- Do NOT run on production Supabase without a separate explicit
-- approval, after a fresh verified backup of production.
--
-- Why: current code has NO avatar field (seats/chat show initials)
-- and room backgrounds are broadcast state, not a DB table.
-- This migration adds the minimum server-side persistence:
--   1) profiles.avatar_url (text, data the user chose / storage URL)
--   2) a public-read storage bucket "bahjawi-avatars" where a
--      signed-in user can write only under their own uid folder.
-- Room backgrounds: built-in presets already travel in the room
-- broadcast state (st.bg) and need no DB. Custom uploaded room
-- backgrounds would reuse this bucket under room-bg/<room>/…
-- (client support for that upload path is a separate step;
--  the preview keeps custom backgrounds on the host device).
-- It does not touch coins/wallet/ledger or any Phase-1 function.
-- ============================================================

-- 1) Avatar URL on the existing profile row (id = auth user id).
alter table public.profiles
  add column if not exists avatar_url text;

comment on column public.profiles.avatar_url is
  'Bahjawi avatar: storage URL or preset key chosen by the user (room-ui v1, not yet applied in prod).';

-- Guard against abuse: keep values short (URL or preset key), never base64 dumps.
alter table public.profiles
  drop constraint if exists profiles_avatar_url_len;
alter table public.profiles
  add constraint profiles_avatar_url_len
  check (avatar_url is null or char_length(avatar_url) <= 2048);

-- 2) Storage bucket for avatar images (public read, owner write).
insert into storage.buckets (id, name, public)
values ('bahjawi-avatars', 'bahjawi-avatars', true)
on conflict (id) do nothing;

drop policy if exists "bahjawi avatars public read" on storage.objects;
create policy "bahjawi avatars public read"
  on storage.objects for select
  using (bucket_id = 'bahjawi-avatars');

drop policy if exists "bahjawi avatars owner insert" on storage.objects;
create policy "bahjawi avatars owner insert"
  on storage.objects for insert
  with check (
    bucket_id = 'bahjawi-avatars'
    and auth.uid() is not null
    and (string_to_array(name, '/'))[1] = auth.uid()::text
  );

drop policy if exists "bahjawi avatars owner update" on storage.objects;
create policy "bahjawi avatars owner update"
  on storage.objects for update
  using (
    bucket_id = 'bahjawi-avatars'
    and auth.uid() is not null
    and (string_to_array(name, '/'))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'bahjawi-avatars'
    and auth.uid() is not null
    and (string_to_array(name, '/'))[1] = auth.uid()::text
  );

drop policy if exists "bahjawi avatars owner delete" on storage.objects;
create policy "bahjawi avatars owner delete"
  on storage.objects for delete
  using (
    bucket_id = 'bahjawi-avatars'
    and auth.uid() is not null
    and (string_to_array(name, '/'))[1] = auth.uid()::text
  );

-- ============================================================
-- Rollback (only if this file were ever applied, with approval):
--   drop policy … on storage.objects;  (the four policies above)
--   delete from storage.buckets where id = 'bahjawi-avatars';
--   alter table public.profiles drop constraint profiles_avatar_url_len;
--   alter table public.profiles drop column if exists avatar_url;
-- ============================================================
