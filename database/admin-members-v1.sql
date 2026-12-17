-- =========================================================
-- Bahjawi Live — Site admin members (معاينة خاصة، ما مطبق حتى شي)
-- =========================================================
-- اشنو كيدير هاد الملف:
--   * جدول public.admin_members: رتبة كل مشرف مربوطة بـ auth user id.
--     الرتب: owner (المالك) / general (مشرف عام) / room (مشرف غرفة) / member (عضو)
--   * RLS: القراءة للعضو نفسه ولا لأي مشرف؛ تبديل/حذف الرتب للمالك بوحدو.
--   * دوال: my_admin_role() / is_site_owner() / is_site_moderator()
--           admin_set_role(p_user, p_role) / admin_remove_member(p_user)
--           admin_my_role() — هادي هي اللي غادي تستعملها الواجهة.
--   * حماية: آخر مالك ما يقدرش يتحيّد ولا تنزل رتبتو (trigger).
--
-- اشنو ما كيديرش:
--   * ما كيمسّش profiles ولا coins ولا coin_ledger (المحفظة الخادمية منفصلة).
--   * ما كيطبقش راسو على قاعدة البيانات الحقيقية: ياسين هو اللي كيلصقو
--     في Supabase SQL Editor بنفسو، بلا مشاركة حتى مفتاح سري فالشات.
--   * ما كيبدّلش سلوك الغرف الحالية: حالة الغرفة دابا فوق Realtime
--     بـ peerId عشوائي، ماشي auth.uid. حتى تتوجد هوية موحدة (نفس
--     anonymous auth ديال server-wallet)، إشراف الغرفة من الخادم
--     خاصو يمرّ عبر RPCs جديدة — هاد الملف كيحضّر غير أساس الرتب.
--
-- كيفاش يتطبق (من عند ياسين، فـ Supabase SQL Editor):
--   1) الصق هاد الملف كامل وشغّلو.
--   2) زيد راسو كأول مالك (بدّل الـ UUID بقيمة من Authentication -> Users):
--        insert into public.admin_members (user_id, role)
--        values ('aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee', 'owner')
--        on conflict (user_id) do update set role = 'owner';
--      (الاستثناء ضد "آخر مالك" كيبدا يخدم من بعد ما يكون كاين مالك واحد.)
--   3) من بعد، أي تبديل رتبة كيتم من اللوحة (RPC) ولا بـ SQL مباشر.
-- =========================================================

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

-- =========================================================
-- بعد التشغيل: الواجهة ما كتبدل والو بوحدها. الخطوة الجاية
-- (مرحلة منفصلة، بموافقة ياسين) هي ربط نفس جلسة تسجيل الدخول
-- الموحدة باللوحة، وتمرين إجراءات الغرفة عبر RPCs (ماشي غير
-- أزرار فالواجهة). حتى يتحققو هادو، اللوحة تبقى Local demo.
-- =========================================================
