-- =========================================================
-- Bahjawi Live — Phase 1 wallet + admin security migration
-- =========================================================
-- ⚠️ NOT APPLIED — بانتظار موافقة ياسين وتطبيق فلوكي في الداشبورد.
-- هاد الملف محفوظ داخل المشروع للمراجعة فقط. ما تطبق حتى شي منه
-- على Supabase الإنتاج قبل موافقة صريحة وتصدير أجسام الدوال الحالية
-- (شوف القسم 3 لتحت).
--
-- =========================================================
-- القسم 0: شنو توثق بالأدلة (Repo + probes قراءة فقط، QA/anon)
-- =========================================================
-- من الريبو (database/admin-members-v1.sql، كاين فالمشروع من قبل):
--   * public.admin_members(user_id uuid pk, role, created_by, ...)
--   * my_admin_role() / is_site_owner() / is_site_moderator() /
--     can_moderate_rooms() / admin_my_role() / admin_set_role() /
--     admin_remove_member() + سياسات RLS + حماية آخر مالك.
-- من probes الإنتاج (2026-12-18، بلا أسرار):
--   * admin_my_role موجود وخدّام: anon كيرجع "member"، وحساب QA
--     كيرجع "member" — الواجهة كتستعملو للرتبة الموثقة ديال النفس.
--   * admin_role_of ما كاينش (404 PGRST202) — هاد الملف كيزيدو (قسم 1).
--   * wallet_get_mine() كيرجع {ok,coins,balance,daily_streak,
--     daily_last_date,last_daily_bonus} (موثق بـ QA).
--   * my_ledger() كيرجع صفوف coin_ledger: {id,user_id,delta,
--     balance_after,kind,ref,created_at} — مثال موثق QA:
--     kind='daily_reward', ref='streak:1', delta=+10.
--   * phase2_me() موجود وكيرجع admin_role من بين الحقول (موثق QA).
--   * تواقيع الـRPC كيما كتصيفطها الواجهة الحالية (js/wallet-server.js):
--       send_gift(p_room_id text, p_recipient_id uuid, p_gift_key text)
--       casino_play(p_game text, p_bet int, p_choice text)
--       claim_daily_reward()
--     أجسام هاد الدوال ما كاينينش فالريبو — ما كنخترعهمش هنا (قسم 3).
--
-- =========================================================
-- القسم 1: الأدمن — الأساس + admin_role_of (جديد، كامل)
-- =========================================================
-- نفس تعريفات database/admin-members-v1.sql (المطبقة/الموثقة)،
-- زائد admin_role_of اللي كيحتاجو مضيف الغرفة للتحقق من رتبة
-- مرسِل بـ auth.uid ديالو قبل تنفيذ طرد/تفريغ مقعد.

create table if not exists public.admin_members (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  role        text not null check (role in ('owner','general','room','member')),
  created_by  uuid references auth.users (id),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.admin_members enable row level security;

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

create or replace function public.admin_my_role()
returns text
language sql stable security definer set search_path = public
as $$
  select public.my_admin_role();
$$;

-- جديد Phase 1: رتبة مستخدم آخر بـ uid — كيستعملها المضيف باش
-- يتحقق خادمياً من مرسِل طلب إشراف جاي من الغرفة. كيرجع غير
-- الرتبة (ما كيفتح حتى بيانات خاصة). ملحوظة أمان موثقة فالتقرير:
-- الـuid اللي كيجي من الغرفة باقي claim حتى يت绑定 peerId بـ
-- auth.uid فمرحلة جاية؛ هاد الدالة كتلغي قيمة ادعاء adminRole
-- المزور، ماشي كل انتحال ممكن.
create or replace function public.admin_role_of(p_user uuid)
returns text
language sql stable security definer set search_path = public
as $$
  select coalesce(
    (select role from public.admin_members where user_id = p_user),
    'member'
  );
$$;

revoke all on function public.my_admin_role() from public;
revoke all on function public.is_site_owner() from public;
revoke all on function public.is_site_moderator() from public;
revoke all on function public.can_moderate_rooms() from public;
revoke all on function public.admin_my_role() from public;
revoke all on function public.admin_role_of(uuid) from public;
grant execute on function public.my_admin_role() to authenticated;
grant execute on function public.is_site_owner() to authenticated;
grant execute on function public.is_site_moderator() to authenticated;
grant execute on function public.can_moderate_rooms() to authenticated;
grant execute on function public.admin_my_role() to authenticated;
grant execute on function public.admin_role_of(uuid) to authenticated;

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

create or replace function public.protect_last_owner()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    if old.role = 'owner'
       and (select count(*) from public.admin_members where role = 'owner')  <= 1 then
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

revoke all on function public.admin_set_role(uuid, text) from public;
revoke all on function public.admin_remove_member(uuid) from public;
grant execute on function public.admin_set_role(uuid, text) to authenticated;
grant execute on function public.admin_remove_member(uuid) to authenticated;

-- =========================================================
-- القسم 2: Idempotency — DDL آمن مشروط (بلا تخمين الأجسام)
-- =========================================================
-- كيزيد عمود idempotency_key + قيد فريد (user_id, idempotency_key)
-- على coin_ledger، غير إلا كانت الأعمدة المتوقعة كاينة فعلاً.
-- إلا ما كانتش user_id، كيوقف بـ NOTICE بلا ما يبدل شي حاجة.

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'coin_ledger'
      and column_name = 'user_id'
  ) then
    execute 'alter table public.coin_ledger
             add column if not exists idempotency_key text';
    execute 'create unique index if not exists coin_ledger_user_idempotency_uidx
             on public.coin_ledger (user_id, idempotency_key)
             where idempotency_key is not null';
  else
    raise notice 'Phase1: coin_ledger.user_id ما كاينش — تخطات إضافة idempotency (راجع بنية الجدول يدوياً)';
  end if;
end $$;

-- =========================================================
-- القسم 3: دوال المحفظة المالية — قالب تعبئة من فلوكي
-- =========================================================
-- ⚠️ أجسام send_gift / casino_play / claim_daily_reward الحالية
-- ما كاينينش فالريبو، وهاد الملف ما كيخترعهمش. قبل أي تعديل:
--   1) صدّر الأجسام الحالية من الداشبورد (SQL Editor):
--        select pg_get_functiondef(oid)
--        from pg_proc p
--        join pg_namespace n on n.oid = p.pronamespace
--        where n.nspname = 'public'
--          and p.proname in ('send_gift','casino_play',
--                            'claim_daily_reward','my_ledger',
--                            'wallet_get_mine');
--   2) فكل دالة مالية، زيد المعامل p_idempotency_key text default null
--      (overload جديد — خلي التوقيع القديم بلا حذف حتى تتحدث الواجهة)،
--      وفالبداية، قبل أي خصم/إضافة:
--        if p_idempotency_key is not null then
--          if exists (select 1 from public.coin_ledger
--                     where user_id = auth.uid()
--                       and idempotency_key = p_idempotency_key) then
--            -- رجّع نتيجة العملية السابقة بلا تكرار:
--            -- coins من profiles ديال auth.uid()، ونفس شكل الرد
--            -- اللي كيرجعو الجسم الأصلي فحالة النجاح.
--          end if;
--        end if;
--   3) فكل INSERT لـ coin_ledger داخل الجسم الأصلي، زيد
--      idempotency_key = p_idempotency_key.
--      فـ send_gift: الصف ديال المُرسِل هو اللي كيحمل المفتاح
--      الأساسي؛ صف المستلم يقدر يحمل نفس المفتاح حيت القيد
--      مركّب (user_id, idempotency_key) وكل مستخدم بوحدو.
--   4) claim_daily_reward عندو حماية يومية أصلاً (already_claimed)؛
--      المفتاح اختياري فيه، والأساس هو نفس منطق البحث أعلاه.
--   5) بعد التطبيق: حدّث الواجهة (js/wallet-server.js opTrack)
--      باش تصيفط p_idempotency_key فالـbody ديال send_gift و
--      casino_play — حتى لذاك الوقت الواجهة ما كتصيفطوش، حيت
--      الـRPC الحالي بلا هاد المعامل غادي يرجع 404.
--
-- بعد التطبيق والاختبار بموافقة ياسين:
--   * نفس الإيماءة (نقر مزدوج/إعادة محاولة بنفس المفتاح) = عملية وحدة.
--   * هدية مقصودة جديدة = مفتاح جديد = عملية جديدة.
-- =========================================================
