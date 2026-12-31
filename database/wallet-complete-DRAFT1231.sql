-- =========================================================
-- wallet-complete-DRAFT1231 (31 Dec 2026): هذا الملف = مسودة
-- wallet-split-atomic-DRAFT-v1 (walletfix4، 26-27 Dec) مدمجة
-- على أحدث main، مع أقسام 12-14 مضافة داخل نفس BEGIN/COMMIT:
-- الجواهر (ملف مستقل يلي هذا)، كازينو FINAL-T830،
-- XP/الأهداف، والأرباح/السحب كتجهيز مسودة فقط.
-- ⚠️ DRAFT / NOT APPLIED — لا SQL على الإنتاج في هذه المرحلة.
-- التكلفة الإضافية: 0 درهم. انظر خطة الإنتاج أسفل الملف الأصلي.
-- =========================================================
-- =========================================================
-- Bahjawi Live - Wallet split balances + atomic gift (DRAFT v1, corrected 26 Dec 2026 after folk prod export)
-- مسودة معاينة فقط: هاد الملف ما تطبقش على الإنتاج وما خاصوش يتطبق
-- بلا موافقة ياسين الصريحة المنفصلة + خطة الإنتاج لتحت (STOP).
-- =========================================================
-- الهدف:
--   * فصل رصيد الشراء/اللعب (profiles.coins، spendable) عن أرباح
--     الهدايا المستلمة (profiles.earnings_coins، earnings).
--   * send_gift: عملية ذرية وحدة للهدية كاملة (p_qty) بلا حلقة
--     وحدات فالكلاينت: ناقص المرسل / غائب المستلم / أي فشل =
--     حتى خصم (= rollback كامل).
--   * أثمنة الهدايا ونسبة المستلم قابلة للتعديل من الإدارة
--     (gift_config) بصلاحية خادمية (owner بوحدو، بحال admin_set_role).
--   * المكافأة اليومية مرة وحدة فالنهار بتوقيت Africa/Casablanca،
--     مفروضة فالخادم (الجسم القديم ما كاينش فالريبو — غير ACL فـ
--     FINAL-T830 — فهاد المسودة كنعاودو نكتبوه بصراحة).
--   * بلا شراء حقيقي وبلا سحب MAD فهاد المرحلة.
--
-- PRECHECK إلزامي قبل أي تطبيق إنتاجي (يوقف بلا هاد الأدلة):
--   1) توقيعات الإنتاج تتبتات بتصدير folk للقراءة فقط (26 Dec 2026):
--      wallet_get_mine() jsonb (وlast_daily_bonus timestamptz)،
--      my_ledger(p_limit integer DEFAULT 30) RETURNS TABLE،
--      claim_daily_reward() بمرجع streak:N وlast_daily_bonus=now()،
--      send_gift(text,uuid,text,text). هاد المسودة المصححة كتحترم
--      هاد التواقيع: القسم 0 كيوقف بلا تطبيق إلا الأعمدة ما مطابقةش،
--      وmy_ledger كيدار بـDROP صريح حيت نوع الرجوع كيتبدل
--      (كيزيد balance_kind) — CREATE OR REPLACE بوحدو ما كيكفيش.
--   2) تأكيد أعمدة profiles: coins, daily_streak, daily_last_date,
--      last_daily_bonus (timestamptz، ماشي عدد). وتأكيد coin_ledger:
--      user_id, delta, balance_after, kind, ref, created_at,
--      idempotency_key. earnings_coins/balance_kind: إلا موجودين
--      بنوع غلط كيوقف التطبيق؛ إلا غايبين كيتزادو فالقسم 1.
--   3) بحث مستدعين send_gift: فالريبو (HEAD) المستدعي الوحيد
--      js/wallet-server.js كيستعمل أجسام JSON مسماة (named)، بلا
--      حتى نداء SQL موضعي بـ4 معاملات. النداء المسمى القديم
--      (p_idempotency_key بلا p_qty) كيبقى خدام qty=1. المستدعين
--      الخارجيين (Worker/نسخ قديمة) ما كيتأكدوش من الريبو: PRECHECK
--      إنتاجي منفصل ضروري قبل أي تطبيق.
--   4) Step 0 تجاوب SELECT-only فـ26 Dec 2026 (folk، بلا نداء
--      وبلا تغيير إنتاج): adjust_my_coins صيغة وحدة وservice_role
--      فقط (PASS)، دوال المحفظة الأساسية authenticated فقط (PASS)،
--      آخر 20 عملية/192 سجل متطابقة، وlast_daily_bonus timestamptz بلا
--      earnings_coins/balance_kind. باقي BLOCKED قبل التطبيق: مخاطر
--      pg_default_acl وrelacl الواسع وanon EXECUTE على Ludo/الرتب
--      (القسم 11 فهاد المسودة غير كيعالج دوال الرتب وصلاحيات الجداول
--      الخطيرة TRUNCATE/TRIGGER/REFERENCES)، وقرارات
--      FORCE RLS وقراءة profiles (qual true) والافتراضيات العالمية
--      خاصين موافقة ياسين منفصلة.
--   5) نسخة احتياطية إنتاجية متحقق منها (pg_dump + تجربة restore
--      محلية) قبل أي تطبيق.
--
-- خطة التراجع (rollback) الإنتاجية:
--   * الملف كامل فـBEGIN/COMMIT: خطأ أثناء التطبيق = rollback كامل
--     (بما فيه DROP ديال my_ledger القديمة إلا فشل الـCREATE).
--   * إلا التطبيق نجح ووقع انحدار: رجع أجسام الدوال القديمة
--     المصدرة (خصوصاً my_ledger(p_limit int DEFAULT 30) ب7 أعمدة
--     وclaim_daily_reward بnow() ومرجع streak:N)، وdrop gift_config،
--     وعمودا earnings_coins وbalance_kind كيبقاو بلا ضرر حتى تتصدر
--     بيانات الأرباح ويتقرر حذفهم بموافقة منفصلة. ما كاين حتى حذف
--     بيانات فهاد الملف.
-- =========================================================

begin;

-- القسم 0: فحوص أعمدة إلزامية قبل أي ALTER (توقف التطبيق كامل إلا ما مطابقش)
do $$
declare
  v_table text;
  v_col text;
  v_expected text;
  v_required boolean;
  v_type text;
begin
  for v_table, v_col, v_expected, v_required in
    select * from (values
      ('profiles',   'coins',           'integer', true),
      ('profiles',   'daily_streak',    'integer', true),
      ('profiles',   'daily_last_date', 'date',    true),
      ('profiles',   'earnings_coins',  'integer', false),
      ('coin_ledger','user_id',         'uuid',    true),
      ('coin_ledger','delta',           'integer', true),
      ('coin_ledger','balance_after',   'integer', true),
      ('coin_ledger','kind',            'text',    true),
      ('coin_ledger','balance_kind',    'text',    false),
      ('coin_ledger','idempotency_key', 'text',    false)
    ) as t(table_name, column_name, expected, required)
  loop
    select data_type into v_type
      from information_schema.columns
     where table_schema = 'public' and table_name = v_table and column_name = v_col;
    if v_type is null then
      if v_required then
        raise exception 'wallet-split aborted: %.% missing (required prod column)', v_table, v_col;
      end if;
    elsif v_type <> v_expected then
      raise exception 'wallet-split aborted: %.% has type % expected % - check prod shape first (Step 0)', v_table, v_col, v_type, v_expected;
    end if;
  end loop;
  -- last_daily_bonus: الإنتاج timestamptz (claim_daily_reward كيدير now()).
  -- نرفض صراحة الأنواع العددية/النصية حيت القسم 9 غادي يكتب now() فيه.
  select data_type into v_type
    from information_schema.columns
   where table_schema = 'public' and table_name = 'profiles' and column_name = 'last_daily_bonus';
  if v_type is null then
    raise exception 'wallet-split aborted: profiles.last_daily_bonus missing (required prod column)';
  elsif v_type not in ('timestamp with time zone', 'timestamp without time zone') then
    raise exception 'wallet-split aborted: profiles.last_daily_bonus has type % expected timestamp - check prod shape first (Step 0)', v_type;
  end if;
  -- coin_ledger.id وcreated_at/ref/cardinality ديال my_ledger الإنتاجية:
  -- خاصهم يكونو موجودين (أنواعهم مثبوتة من جسم my_ledger المصدر).
  if not exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'coin_ledger' and column_name = 'id') then
    raise exception 'wallet-split aborted: coin_ledger.id missing (required by prod my_ledger)';
  end if;
  if not exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'coin_ledger' and column_name = 'created_at') then
    raise exception 'wallet-split aborted: coin_ledger.created_at missing (required by prod my_ledger)';
  end if;
  if not exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'coin_ledger' and column_name = 'ref') then
    raise exception 'wallet-split aborted: coin_ledger.ref missing (required by prod my_ledger)';
  end if;
end $$;

-- القسم 1: الأعمدة + قيد المفتاح + نوع الرصيد فالسجل
alter table public.profiles
  add column if not exists earnings_coins integer not null default 0;

do $$
begin
  if not exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'coin_ledger'
       and column_name = 'user_id'
  ) then
    raise exception 'wallet-split aborted: coin_ledger.user_id missing - check table shape first';
  end if;
  execute 'alter table public.coin_ledger add column if not exists idempotency_key text';
  execute 'alter table public.coin_ledger add column if not exists balance_kind text not null default ''spendable''';
  execute 'create unique index if not exists coin_ledger_user_idempotency_uidx
           on public.coin_ledger (user_id, idempotency_key)
           where idempotency_key is not null';
  if not exists (
    select 1 from pg_constraint where conname = 'coin_ledger_balance_kind_check'
  ) then
    execute 'alter table public.coin_ledger add constraint coin_ledger_balance_kind_check
             check (balance_kind in (''spendable'', ''earnings''))';
  end if;
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_earnings_nonneg'
  ) then
    execute 'alter table public.profiles add constraint profiles_earnings_nonneg
             check (earnings_coins >= 0)';
  end if;
end $$;

-- القسم 2: إعداد الهدايا (أثمنة + نسبة المستلم) — الخادم بوحدو كيقراها
-- RLS مفعلة وبلا حتى policy: حتى حد ما كيقراها مباشرة بـPostgREST،
-- غير الدوال SECURITY DEFINER (send_gift / admin_set_gift_config).
create table if not exists public.gift_config (
  gift_key           text primary key,
  cost_coins         integer not null check (cost_coins > 0),
  receiver_share_bps integer not null default 7000
                     check (receiver_share_bps >= 0 and receiver_share_bps <= 10000),
  enabled            boolean not null default true,
  updated_at         timestamptz not null default now(),
  updated_by         uuid
);
alter table public.gift_config enable row level security;
-- الجداول العامة الجديدة تقدر تاخد صلاحيات افتراضية كاملة لـanon/authenticated
-- (تحذير folk فـPRECHECK): كنحيدوها صراحة. غير الدوال SECURITY DEFINER كتقرا هاد الجدول.
revoke all on table public.gift_config from public, anon, authenticated, service_role;

insert into public.gift_config (gift_key, cost_coins, receiver_share_bps) values
  ('rose', 10, 7000), ('teapot', 15, 7000), ('tea', 20, 7000),
  ('honey', 25, 7000), ('dice', 30, 7000), ('tray', 40, 7000),
  ('drum', 50, 7000), ('tajine', 70, 7000), ('star', 60, 7000),
  ('horse', 80, 7000), ('zellige', 90, 7000), ('crown', 120, 7000),
  ('oud', 150, 7000), ('palace', 200, 7000), ('kaftan', 250, 7000),
  ('babouche', 300, 7000), ('babmk', 400, 7000), ('car', 500, 7000)
on conflict (gift_key) do nothing;

-- القسم 3: _internal_add_coins (نفس التوقيع، balance_kind صريح،
-- ورفض النتيجة السالبة بدل clamp الصامت ديال greatest(0,...):
-- أي مستدعي بلا فحص رصيد كيطيح بخطأ وrollback كامل، ماشي خصم
-- جزئي مخبي. كل المستدعين المعروفين (send_gift/casino/ludo/daily)
-- كيفحصو الرصيد قبل.)
create or replace function public._internal_add_coins(
  p_user_id uuid,
  p_delta integer,
  p_kind text default 'adjust'::text,
  p_ref text default null::text,
  p_idempotency_key text default null)
 returns integer
 language plpgsql
 security definer
 set search_path to ''
as $function$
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
  v_new := v_old + p_delta;
  if v_new < 0 then
    perform set_config('bahjawi.internal_coin_tx', '0', true);
    raise exception 'insufficient coins' using errcode = '22023';
  end if;
  update public.profiles set coins = v_new where id = p_user_id;
  perform set_config('bahjawi.internal_coin_tx', '0', true);
  insert into public.coin_ledger (user_id, delta, balance_after, kind, ref, idempotency_key, balance_kind)
  values (p_user_id, v_new - v_old, v_new, coalesce(p_kind, 'adjust'), p_ref, p_idempotency_key, 'spendable');
  return v_new;
end;
$function$;
revoke all on function public._internal_add_coins(uuid, integer, text, text, text) from public, anon, authenticated, service_role;

-- القسم 4: _internal_add_earnings (نفس النمط، على رصيد الأرباح)
create or replace function public._internal_add_earnings(
  p_user_id uuid,
  p_delta integer,
  p_kind text default 'adjust'::text,
  p_ref text default null::text,
  p_idempotency_key text default null)
 returns integer
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  v_old int;
  v_new int;
begin
  perform set_config('bahjawi.internal_coin_tx', '1', true);
  select earnings_coins into v_old from public.profiles where id = p_user_id for update;
  if not found then
    perform set_config('bahjawi.internal_coin_tx', '0', true);
    raise exception 'profile not found';
  end if;
  v_new := v_old + p_delta;
  if v_new < 0 then
    perform set_config('bahjawi.internal_coin_tx', '0', true);
    raise exception 'insufficient coins' using errcode = '22023';
  end if;
  update public.profiles set earnings_coins = v_new where id = p_user_id;
  perform set_config('bahjawi.internal_coin_tx', '0', true);
  insert into public.coin_ledger (user_id, delta, balance_after, kind, ref, idempotency_key, balance_kind)
  values (p_user_id, v_new - v_old, v_new, coalesce(p_kind, 'adjust'), p_ref, p_idempotency_key, 'earnings');
  return v_new;
end;
$function$;
revoke all on function public._internal_add_earnings(uuid, integer, text, text, text) from public, anon, authenticated, service_role;

-- القسم 5: wallet_get_mine (يرجع الرصيدين بجوج + بيانات اليومية)
-- تصدير الإنتاج كيأكد نفس التوقيع () RETURNS jsonb (وlast_daily_bonus timestamptz)،
-- فـCREATE OR REPLACE متوافق؛ كنزيدو غير حقول earnings_coins/earnings_balance/spendable_coins.
create or replace function public.wallet_get_mine()
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_row record;
begin
  if v_uid is null then raise exception 'login required'; end if;
  select coins, earnings_coins, daily_streak, daily_last_date, last_daily_bonus
    into v_row from public.profiles where id = v_uid;
  if not found then raise exception 'profile not found'; end if;
  return jsonb_build_object(
    'ok', true,
    'coins', v_row.coins,
    'balance', v_row.coins,
    'spendable_coins', v_row.coins,
    'earnings_coins', v_row.earnings_coins,
    'earnings_balance', v_row.earnings_coins,
    'daily_streak', coalesce(v_row.daily_streak, 0),
    'daily_last_date', v_row.daily_last_date,
    'last_daily_bonus', v_row.last_daily_bonus
  );
end;
$function$;
revoke all on function public.wallet_get_mine() from public, anon, service_role;
grant execute on function public.wallet_get_mine() to authenticated;

-- القسم 6: my_ledger — نفس توقيع الإنتاج (p_limit int DEFAULT 30)
-- تصدير folk كيأكد: my_ledger(p_limit integer DEFAULT 30) RETURNS TABLE
-- ب7 أعمدة (id,user_id,delta,balance_after,kind,ref,created_at).
-- هاد المسودة كتزيد balance_kind كعمود ثامن، فنوع الرجوع كيتبدل:
-- CREATE OR REPLACE مرفوض فهاد الحالة، وبلا DROP غادي تولي عندنا
-- صيغة قديمة خدامة كتغطي على الجديدة (overload غامض). الحل: DROP
-- صريح للصيغتين ثم CREATE بنفس التوقيع. الملف كامل فBEGIN/COMMIT،
-- فأي خطأ فالـCREATE كيرجع الـDROP (rollback كامل).
-- الكلاينت كيصيفط {p_limit} المسمى، خدام قبل التطبيق وبعدو.
drop function if exists public.my_ledger();
drop function if exists public.my_ledger(integer);
create or replace function public.my_ledger(p_limit integer default 30)
 returns table(id bigint, user_id uuid, delta integer, balance_after integer,
               kind text, ref text, created_at timestamp with time zone,
               balance_kind text)
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'login required'; end if;
  return query
    select l.id, l.user_id, l.delta, l.balance_after, l.kind, l.ref, l.created_at, l.balance_kind
      from public.coin_ledger l
     where l.user_id = v_uid
     order by l.created_at desc, l.id desc
     limit least(100, greatest(1, coalesce(p_limit, 30)));
end;
$function$;
revoke all on function public.my_ledger(integer) from public, anon, service_role;
grant execute on function public.my_ledger(integer) to authenticated;

-- القسم 7: send_gift ذرية (p_qty كاملة فعملية وحدة)
-- سلوك الـreplay: نفس المفتاح كيرجع نفس cost/credited بلا خصم جديد.
-- ترتيب الفحوص: مصادقة -> ذاتي/غائب -> مفتاح -> replay -> إعداد ->
-- قفل الصفين -> وجود المستلم والمرسل -> كفاية الرصيد -> خصم/ائتمان.
-- أي raise قبل COMMIT كيلغي كلشي (بما فيه الخصم إلا وقع خطأ فالائتمان).
-- تدقيق المستدعين (ريبو HEAD، 26 Dec): ما كاين حتى نداء SQL موضعي
-- (positional) بـ4 معاملات. المستدعي الوحيد هو js/wallet-server.js
-- بأجسام JSON مسماة عبر PostgREST: المحاولة الذرية فيها p_qty، وحلقة
-- الطوارئ القديمة فيها p_idempotency_key بلا p_qty (الافتراضي = 1،
-- خدامة مع التوقيع الجديد حيت الربط بالاسم ماشي بالموضع). النداء
-- الموضعي القديم بـ4 نصوص غادي يفشل صراحة (text ما كيتحولش لـint)
-- وما غاديش يخصم بصمت، ولكن أي مستدعٍ خارجي موضعي خاصو يتأكد
-- فـPRECHECK إنتاجي قبل التطبيق (Worker/نسخ قديمة).
drop function if exists public.send_gift(text, uuid, text, text);
drop function if exists public.send_gift(text, uuid, text);
create or replace function public.send_gift(
  p_room_id text,
  p_recipient_id uuid,
  p_gift_key text,
  p_qty integer default 1,
  p_idempotency_key text default null)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_cfg record;
  v_total bigint;
  v_credit int;
  v_sender_new int;
  v_sender_earn int;
  v_recip_spend int;
  v_recip_new int;
  v_prev record;
  v_prev_recip record;
  v_cur int;
  v_ref text;
begin
  if v_uid is null then raise exception 'login required'; end if;
  if p_recipient_id is not null and p_recipient_id = v_uid then
    raise exception 'cannot gift yourself';
  end if;
  if p_recipient_id is null then
    raise exception 'recipient not found' using errcode = '22023';
  end if;
  if p_qty is null or p_qty < 1 or p_qty > 100 then
    raise exception 'invalid quantity' using errcode = '22023';
  end if;

  if p_idempotency_key is not null then
    if length(p_idempotency_key) < 8 or length(p_idempotency_key) > 200 then
      raise exception 'invalid idempotency key' using errcode = '22023';
    end if;
    perform pg_advisory_xact_lock(20261218, hashtext('send_gift:' || v_uid::text || ':' || p_idempotency_key));
    select * into v_prev from public.coin_ledger
     where user_id = v_uid and idempotency_key = p_idempotency_key
       and kind = 'gift_send' and balance_kind = 'spendable'
     limit 1;
    if found then
      select * into v_prev_recip from public.coin_ledger
       where idempotency_key = p_idempotency_key and kind = 'gift_receive'
         and balance_kind = 'earnings' and user_id <> v_uid
       limit 1;
      select coins, earnings_coins into v_cur, v_sender_earn
        from public.profiles where id = v_uid;
      return jsonb_build_object(
        'ok', true,
        'cost', -v_prev.delta,
        'credited', coalesce(v_prev_recip.delta, 0),
        'qty', coalesce(nullif(substring(v_prev.ref from ':qty:([0-9]+)'), '')::int, 1),
        'gift_key', p_gift_key,
        'coins', v_cur, 'balance', v_cur, 'spendable_coins', v_cur,
        'earnings_coins', v_sender_earn, 'earnings_balance', v_sender_earn,
        'recipient_coins', (select coins from public.profiles where id = p_recipient_id),
        'recipient_earnings_coins', v_prev_recip.balance_after,
        'recipient_earnings_balance', v_prev_recip.balance_after,
        'idempotent_replay', true
      );
    end if;
  end if;

  select cost_coins, receiver_share_bps, enabled into v_cfg
    from public.gift_config where gift_key = p_gift_key;
  if not found or not v_cfg.enabled then raise exception 'unknown gift'; end if;

  v_total := v_cfg.cost_coins::bigint * p_qty::bigint;
  if v_total > 2147483647 then raise exception 'invalid quantity' using errcode = '22023'; end if;
  v_credit := floor(v_total * v_cfg.receiver_share_bps / 10000.0)::int;

  -- قفل الصفين بترتيب ثابت، ثم التحقق من الوجود قبل أي خصم
  perform 1 from public.profiles
   where id in (v_uid, p_recipient_id)
   order by id for update;
  select coins, earnings_coins into v_cur, v_sender_earn
    from public.profiles where id = v_uid;
  if not found then raise exception 'profile not found'; end if;
  select coins, earnings_coins into v_recip_spend, v_recip_new
    from public.profiles where id = p_recipient_id;
  if not found then
    raise exception 'recipient not found' using errcode = '22023';
  end if;
  if v_cur < v_total then
    raise exception 'insufficient coins';
  end if;

  v_ref := 'room:' || coalesce(p_room_id, '') || ':gift:' || p_gift_key || ':qty:' || p_qty;
  v_sender_new := public._internal_add_coins(
    v_uid, -v_total::int, 'gift_send', v_ref, p_idempotency_key);
  v_recip_new := public._internal_add_earnings(
    p_recipient_id, v_credit, 'gift_receive',
    v_ref || ':from:' || v_uid, p_idempotency_key);
  select earnings_coins into v_sender_earn from public.profiles where id = v_uid;

  return jsonb_build_object(
    'ok', true,
    'cost', v_total::int, 'credited', v_credit, 'qty', p_qty,
    'gift_key', p_gift_key,
    'coins', v_sender_new, 'balance', v_sender_new, 'spendable_coins', v_sender_new,
    'earnings_coins', v_sender_earn, 'earnings_balance', v_sender_earn,
    'recipient_coins', v_recip_spend,
    'recipient_earnings_coins', v_recip_new,
    'recipient_earnings_balance', v_recip_new
  );
end;
$function$;
revoke all on function public.send_gift(text, uuid, text, int, text) from public, anon, service_role;
grant execute on function public.send_gift(text, uuid, text, int, text) to authenticated;

-- القسم 8: تعديل إعداد الهدايا من الإدارة (owner بوحدو، خادمياً)
-- نفس نمط admin_set_role: الفحص كيوقع فالخادم عبر my_admin_role()
-- من admin_members، ماشي من الواجهة.
create or replace function public.admin_set_gift_config(
  p_gift_key text,
  p_cost_coins integer,
  p_receiver_share_bps integer)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  v_row record;
begin
  if public.my_admin_role() <> 'owner' then
    raise exception 'Bahjawi admin: only the site owner can change gift config' using errcode = '42501';
  end if;
  if p_cost_coins is null or p_cost_coins < 1 or p_cost_coins > 100000 then
    raise exception 'invalid gift cost' using errcode = '22023';
  end if;
  if p_receiver_share_bps is null or p_receiver_share_bps < 0 or p_receiver_share_bps > 10000 then
    raise exception 'invalid receiver share' using errcode = '22023';
  end if;
  update public.gift_config
     set cost_coins = p_cost_coins,
         receiver_share_bps = p_receiver_share_bps,
         updated_at = now(),
         updated_by = auth.uid()
   where gift_key = p_gift_key
   returning * into v_row;
  if not found then raise exception 'unknown gift' using errcode = '22023'; end if;
  return to_jsonb(v_row);
end;
$function$;
revoke all on function public.admin_set_gift_config(text, integer, integer) from public, anon, service_role;
grant execute on function public.admin_set_gift_config(text, integer, integer) to authenticated;

-- القسم 9: المكافأة اليومية — مرة وحدة فالنهار بتوقيت المغرب
-- تصدير folk كيأكد جسم الإنتاج: last_daily_bonus timestamptz وكيتكتب
-- بـnow() (ماشي قيمة المكافأة)، سجل الائتمان ref='streak:N' بلا مفتاح
-- idempotency، والحماية من التكرار كتجي من daily_last_date + قفل الصف.
-- هاد التصميم كيحترم داك السلوك بالحرف (now() وref streak:N) وكيزيد
-- غير مفتاح idempotency داخلي 'daily:<Africa/Casablanca date>' على
-- سطر الائتمان، محمي بقيد فريد جزئي: اليومية الثانية كترجع already
-- قبل أي ائتمان، والمفتاح غير طبقة حماية زايدة ضد السباق.
create or replace function public.claim_daily_reward()
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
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
      'ok', true, 'awarded', 0, 'already_claimed_today', true, 'already', true,
      'streak', v_streak, 'reward', 0, 'coins', v_coins, 'balance', v_coins,
      'next_reward', v_rewards[(v_streak % 7) + 1], 'date', v_today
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
    v_uid, v_reward, 'daily_reward',
    'streak:' || v_streak, 'daily:' || v_today::text);

  return jsonb_build_object(
    'ok', true, 'awarded', v_reward, 'already_claimed_today', false, 'already', false,
    'streak', v_streak, 'reward', v_reward, 'coins', v_new, 'balance', v_new,
    'next_reward', v_rewards[(v_streak % 7) + 1], 'date', v_today
  );
end;
$function$;
revoke all on function public.claim_daily_reward() from public, anon, service_role;
grant execute on function public.claim_daily_reward() to authenticated;

-- الغلاف القديم claim_daily_bonus: تصدير الإنتاج كيأكد أنه كينادي
-- claim_daily_reward() مباشرة. كنعاودو نكتبوه صراحة بنفس التوقيع
-- باش التطبيق يكون حتمي وبلا اعتماد على جسم ما معروفش.
create or replace function public.claim_daily_bonus()
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
begin
  return public.claim_daily_reward();
end;
$function$;
revoke all on function public.claim_daily_bonus() from public, anon, service_role;
grant execute on function public.claim_daily_bonus() to authenticated;

-- القسم 10: شد ACL دوال Ludo (الأجسام كتشترط auth.uid أصلاً،
-- فـanon/service_role ما عندهم حتى استعمال شرعي هنا)
revoke all on function public.start_ludo_session(uuid) from public, anon, service_role;
grant execute on function public.start_ludo_session(uuid) to authenticated;
revoke all on function public.roll_ludo_turn(uuid) from public, anon, service_role;
grant execute on function public.roll_ludo_turn(uuid) to authenticated;

-- القسم 11: تصلب Step 0 المحروس (26 Dec 2026) — غير كينقص صلاحيات
-- زايدة/خطيرة، بلا تغيير أجسام ولا بيانات، وبلا لمس FORCE RLS ولا
-- سياسات RLS ولا pg_default_acl العالمية (هاديك قرار منفصل ديال ياسين).
-- 11أ) دوال الرتب: الإنتاج كيعطي EXECUTE لـanon على
-- my_admin_role()/admin_my_role() (Step 0)؛ مجهول بلا JWT بلا استعمال
-- شرعي، فكنحيدو PUBLIC+anon عليها ونرجعو authenticated/service_role (نفس نمط Ludo فالقسم 10).
-- محروس بـto_regprocedure: إلا الدالة غايبة ما كيوقع حتى خطأ.
do $$
begin
  if to_regprocedure('public.my_admin_role()') is not null then
    execute 'revoke all on function public.my_admin_role() from public, anon';
    execute 'grant execute on function public.my_admin_role() to authenticated, service_role';
  end if;
  if to_regprocedure('public.admin_my_role()') is not null then
    execute 'revoke all on function public.admin_my_role() from public, anon';
    execute 'grant execute on function public.admin_my_role() to authenticated, service_role';
  end if;
end $$;
-- 11ب) صلاحيات الجداول اللي كتدوز RLS أو ما كيحتاجها حتى كلاينت:
-- TRUNCATE (كيمسح الجدول بلا RLS)، TRIGGER، REFERENCES.
-- (MAINTAIN privilege ما كاينش فـPG15 — تحقق محلياً؛ زدنا غير اللي كاين.)
-- الإنتاج (Step 0): profiles/game_sessions بـrelacl كامل لـanon/
-- authenticated، وcoin_ledger authenticated كامل بما فيه TRUNCATE.
-- كنحيدو غير هاد الربعة على الثلاث جداول، محروسة بوجود الجدول؛
-- INSERT/SELECT/UPDATE/DELETE كيبقاو كما هما (RLS هي الحاكمة).
do $$
declare v_tbl text;
begin
  for v_tbl in select unnest(array['profiles','coin_ledger','game_sessions']) loop
    if to_regclass('public.' || v_tbl) is not null then
      execute format('revoke truncate, trigger, references on table public.%I from anon, authenticated', v_tbl);
    end if;
  end loop;
end $$;

-- =========================================================
-- القسم 12: الجواهر (gems) — مصدرها ملف مستقل قائم
-- * جداول/دوال الجواهر معرفة في database/gems-DRAFT1231A.sql
--   (gem_balances/gem_ledger/_internal_add_gems/gems_get_mine/
--   gems_convert) وتُطبق لهذا الملف (ترتيب التطبيق: هذا الملف ثم
--   ملف الجواهر). المحفز هناك يقرأ صفوف coin_ledger من نوع
--   gift_receive (رصيد earnings هنا) ويمنح 1 جوهرة على كل 10
--   كوينز مستلمة، مرة واحدة بمفتاح idempotency الهدية نفسه.
-- * فصل الأدوار: coins = رصيد الشراء/اللعب، earnings_coins =
--   أرباح هدايا افتراضية قابلة لتتبع السحب لاحقاً، gems =
--   نقاط ولاء غير قابلة للسحب (تحويلها لكوينز عبر gems_convert
--   المسودة فقط). جوائز ألعاب الحظ تذهب لـcoins فقط، أبداً
--   لـearnings أو الجواهر القابلة للسحب.
-- =========================================================
create table if not exists public.game_results (
  id         bigint generated by default as identity primary key,
  user_id    uuid not null,
  game       text,
  bet        integer,
  payout     integer,
  delta      integer,
  meta       jsonb,
  created_at timestamptz not null default now()
);

-- القسم 13أ: casino_play / play_instant_game — نفس أجسام FINAL-T830
-- (عملية واحدة بمبلغ delta واحد + replay من game_results،
-- وحد رهان 100، ورفض صريح بلا لعب محلي عند الفشل). تُدرج هنا
-- حرفياً من phase1-wallet-security-FINAL-T830.sql حتى تكون
-- المسودة كاملة بلا اعتماد على ملف آخر وقت التطبيق.
drop function if exists public.casino_play(text, integer, text, text);
drop function if exists public.casino_play(text, integer, text);
CREATE OR REPLACE FUNCTION public.casino_play(p_game text, p_bet integer, p_choice text DEFAULT NULL::text,
  p_idempotency_key text DEFAULT NULL)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  v_prev record;
  v_prev_result record;
  v_cur int;
  v_outcome jsonb;
begin
  if v_uid is null then raise exception 'login required'; end if;
  -- ق1 RESOLVED 18 Dec 2026: server max bet = 100 (exported prod historically 100000; UI STAKES max 100 in all casino games).
  if p_bet is null or p_bet < 1 or p_bet > 100 then
    raise exception 'invalid bet';
  end if;
  -- Phase 1 v2: idempotency - same key = same round, no double charge.
  if p_idempotency_key is not null then
    if length(p_idempotency_key) < 8 or length(p_idempotency_key) > 200 then
      raise exception 'invalid idempotency key' using errcode = '22023';
    end if;
    perform pg_advisory_xact_lock(20261218, hashtext('casino_play:' || v_uid::text || ':' || p_idempotency_key));
    select * into v_prev from public.coin_ledger
     where user_id = v_uid and idempotency_key = p_idempotency_key
       and kind like 'casino_%'
     limit 1;
    if found then
      select * into v_prev_result from public.game_results
       where user_id = v_uid and meta->>'idempotency_key' = p_idempotency_key
       limit 1;
      v_outcome := coalesce(v_prev_result.meta->'outcome', '{}'::jsonb);
      select coins into v_cur from public.profiles where id = v_uid;
      return jsonb_build_object(
        'ok', true, 'game', p_game, 'bet', coalesce(v_prev_result.bet, p_bet),
        'payout', coalesce(v_prev_result.payout, v_prev.delta + coalesce(v_prev_result.bet, p_bet)),
        'delta', coalesce(v_prev_result.delta, v_prev.delta),
        'coins', v_cur, 'balance', v_cur,
        'sector', nullif(v_outcome->>'sector','')::int,
        'multiplier', nullif(v_outcome->>'multiplier','')::numeric,
        'symbols', v_outcome->'symbols',
        'win', nullif(v_outcome->>'win','')::int,
        'r1', nullif(v_outcome->>'r1','')::int,
        'r2', nullif(v_outcome->>'r2','')::int,
        'choice', coalesce(v_prev_result.meta->>'choice', p_choice),
        'idempotent_replay', true
      );
    end if;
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
    v_uid, v_delta, 'casino_' || p_game, p_choice, p_idempotency_key);

  insert into public.game_results (user_id, game, bet, payout, delta, meta)
  values (v_uid, p_game, p_bet, v_payout, v_delta,
          jsonb_build_object('choice', p_choice, 'source', 'casino_play', 'idempotency_key', p_idempotency_key, 'outcome', jsonb_build_object('sector', v_sector, 'multiplier', v_mult, 'symbols', v_sym, 'win', v_win, 'r1', v_r1, 'r2', v_r2, 'choice', p_choice)));

  return jsonb_build_object(
    'ok', true, 'game', p_game, 'bet', p_bet,
    'payout', v_payout, 'delta', v_delta,
    'coins', v_new, 'balance', v_new,
    'sector', v_sector, 'multiplier', v_mult,
    'symbols', v_sym, 'win', v_win, 'r1', v_r1, 'r2', v_r2,
    'choice', p_choice
  );
end;
$function$;
revoke all on function public.casino_play(text, integer, text, text) from public, anon, service_role;
grant execute on function public.casino_play(text, integer, text, text) to authenticated;

drop function if exists public.play_instant_game(text, integer, text);
drop function if exists public.play_instant_game(text, integer);
CREATE OR REPLACE FUNCTION public.play_instant_game(p_game text, p_bet integer,
  p_idempotency_key text DEFAULT NULL)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
  v_coins int;
  v_roll1 int;
  v_roll2 int;
  v_win int := 0;
  v_delta int;
  v_prev record;
  v_prev_result record;
  v_cur int;
begin
  if v_uid is null then raise exception 'login required'; end if;
  if p_bet is null or p_bet < 1 or p_bet > 100 then
    raise exception 'invalid bet' using errcode = '22023';
  end if;
  if p_idempotency_key is not null then
    if length(p_idempotency_key) < 8 or length(p_idempotency_key) > 200 then
      raise exception 'invalid idempotency key' using errcode = '22023';
    end if;
    perform pg_advisory_xact_lock(20261218, hashtext('play_instant_game:' || v_uid::text || ':' || p_idempotency_key));
    select * into v_prev from public.coin_ledger
     where user_id = v_uid and idempotency_key = p_idempotency_key and kind like 'instant_%'
     limit 1;
    if found then
      select * into v_prev_result from public.game_results
       where user_id = v_uid and meta->>'idempotency_key' = p_idempotency_key
       limit 1;
      select coins into v_cur from public.profiles where id = v_uid;
      return jsonb_build_object(
        'ok', true,
        'r1', nullif(v_prev_result.meta->'outcome'->>'r1','')::int,
        'r2', nullif(v_prev_result.meta->'outcome'->>'r2','')::int,
        'win', coalesce(v_prev_result.payout, 0),
        'coins', v_cur, 'balance', v_cur,
        'idempotent_replay', true
      );
    end if;
  end if;

  select coins into v_coins from public.profiles where id = v_uid for update;
  if not found or v_coins < p_bet then raise exception 'insufficient coins'; end if;

  v_roll1 := 1 + floor(random() * 6)::int;
  v_roll2 := 1 + floor(random() * 6)::int;

  if p_game = 'dice' then
    if v_roll1 = v_roll2 then
      v_win := p_bet * 3;
    elsif (v_roll1 + v_roll2) >= 9 then
      v_win := floor(p_bet * 1.5)::int;
    end if;
  else
    -- Slot / wheel (نفس منطق الإنتاج القديم)
    if v_roll1 = v_roll2 and v_roll1 = 6 then
      v_win := p_bet * 5;
    elsif v_roll1 = v_roll2 then
      v_win := p_bet * 2;
    elsif v_roll1 >= 5 then
      v_win := p_bet;
    end if;
  end if;

  v_delta := v_win - p_bet;
  v_coins := public._internal_add_coins(
    v_uid, v_delta, 'instant_' || coalesce(nullif(p_game, ''), 'game'),
    'r1:' || v_roll1 || ',r2:' || v_roll2, p_idempotency_key);

  insert into public.game_results (user_id, game, bet, payout, delta, meta)
  values (v_uid, coalesce(nullif(p_game, ''), 'instant'), p_bet, v_win, v_delta,
          jsonb_build_object('source', 'play_instant_game', 'idempotency_key', p_idempotency_key,
            'outcome', jsonb_build_object('r1', v_roll1, 'r2', v_roll2, 'win', v_win)));

  return jsonb_build_object('ok', true, 'r1', v_roll1, 'r2', v_roll2,
    'win', v_win, 'coins', v_coins, 'balance', v_coins);
end;
$function$;
revoke all on function public.play_instant_game(text, integer, text) from public, anon, service_role;
grant execute on function public.play_instant_game(text, integer, text) to authenticated;

-- =========================================================
-- القسم 13ب: XP والمستويات والأهداف (Targets) — مسودة
-- * XP يُمنح فقط من نهايات حقيقية مسجلة في coin_ledger
--   (هدية مرسلة/مستلمة، مكافأة يومية، جولة كازينو) عبر محفز،
--   أو من record_activity الخادمي بمقاييس مقيدة وسقف يومي.
-- * الأهداف: progress يتراكم خادمياً لكل فترة
--   (يوم/أسبوع بتوقيت Africa/Casablanca)، والمطالبة مرة واحدة
--   (claimed_at + مفتاح فريد في السجل). المكافآت كوينز شراء
--   وXP فقط — ليست أرباحاً قابلة للسحب.
-- =========================================================
create table if not exists public.user_xp (
  user_id    uuid primary key references public.profiles(id) on delete cascade,
  xp         integer not null default 0 check (xp >= 0),
  level      integer not null default 1 check (level >= 1),
  updated_at timestamptz not null default now()
);
create table if not exists public.xp_ledger (
  id              bigint generated by default as identity primary key,
  user_id         uuid not null references public.profiles(id) on delete cascade,
  delta           integer not null,
  balance_after   integer not null check (balance_after >= 0),
  reason          text not null,
  ref             text,
  idempotency_key text,
  created_at      timestamptz not null default now()
);
create unique index if not exists xp_ledger_user_idem_uidx
  on public.xp_ledger (user_id, idempotency_key) where idempotency_key is not null;
create table if not exists public.targets_def (
  id           text primary key,
  period       text not null check (period in ('daily','weekly')),
  metric       text not null,
  goal         integer not null check (goal > 0),
  reward_coins integer not null default 0 check (reward_coins >= 0),
  reward_xp    integer not null default 0 check (reward_xp >= 0),
  badge        text,
  enabled      boolean not null default true
);
create table if not exists public.target_progress (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  target_id  text not null references public.targets_def(id) on delete cascade,
  period_key text not null,
  progress   integer not null default 0 check (progress >= 0),
  claimed_at timestamptz,
  primary key (user_id, target_id, period_key)
);
alter table public.user_xp enable row level security;
alter table public.xp_ledger enable row level security;
alter table public.targets_def enable row level security;
alter table public.target_progress enable row level security;
revoke all on table public.user_xp, public.xp_ledger, public.targets_def,
  public.target_progress from public, anon, authenticated, service_role;

insert into public.targets_def (id, period, metric, goal, reward_coins, reward_xp, badge) values
  ('daily_gift_value',  'daily',  'gift_sent_value',     100, 10, 20, 'كريم اليوم'),
  ('daily_gift_one',    'daily',  'gift_sent_count',     1,   5,  10, null),
  ('daily_game_one',    'daily',  'games_played',        1,   5,  10, null),
  ('daily_games_5',     'daily',  'games_played',        5,   15, 30, null),
  ('daily_claim',       'daily',  'daily_claims',        1,   5,  10, null),
  ('weekly_received',   'weekly', 'gift_received_value', 200, 30, 60, 'مضيف الأسبوع'),
  ('weekly_claims_5',   'weekly', 'daily_claims',        5,   20, 40, null)
on conflict (id) do nothing;

create or replace function public._internal_add_xp(
  p_user_id uuid, p_delta integer, p_reason text, p_ref text, p_idempotency_key text)
 returns integer
 language plpgsql security definer set search_path to ''
as $function$
declare
  v_old int; v_new int; v_prev int; v_today int;
begin
  if p_delta is null or p_delta = 0 then return null; end if;
  if p_delta <= 0 then raise exception 'invalid xp delta' using errcode = '22023'; end if;
  insert into public.user_xp (user_id, xp, level) values (p_user_id, 0, 1)
    on conflict (user_id) do nothing;
  select xp into v_old from public.user_xp where user_id = p_user_id for update;
  if not found then raise exception 'profile not found'; end if;
  if p_idempotency_key is not null then
    select balance_after into v_prev from public.xp_ledger
     where user_id = p_user_id and idempotency_key = p_idempotency_key;
    if v_prev is not null then return v_prev; end if;
  end if;
  select coalesce(sum(delta), 0) into v_today from public.xp_ledger
   where user_id = p_user_id
     and created_at >= (date_trunc('day', now() at time zone 'Africa/Casablanca') at time zone 'Africa/Casablanca');
  if v_today + p_delta > 1000 then
    raise exception 'daily xp cap exceeded' using errcode = '22023';
  end if;
  v_new := v_old + p_delta;
  update public.user_xp
     set xp = v_new, level = 1 + floor(sqrt(v_new::double precision / 100.0))::int,
         updated_at = now()
   where user_id = p_user_id;
  insert into public.xp_ledger (user_id, delta, balance_after, reason, ref, idempotency_key)
  values (p_user_id, p_delta, v_new, coalesce(p_reason, 'activity'), p_ref, p_idempotency_key);
  return v_new;
end;
$function$;
revoke all on function public._internal_add_xp(uuid, integer, text, text, text) from public, anon, authenticated, service_role;

create or replace function public._internal_record_activity(
  p_user_id uuid, p_metric text, p_amount integer, p_xp integer, p_idempotency_key text)
 returns void
 language plpgsql security definer set search_path to ''
as $function$
declare
  v_day_key text := (now() at time zone 'Africa/Casablanca')::date::text;
  v_week_key text := date_trunc('week', now() at time zone 'Africa/Casablanca')::date::text;
  v_t record;
begin
  if p_amount is null or p_amount <= 0 then return; end if;
  if p_metric not in ('gift_sent_value','gift_sent_count','gift_received_value','daily_claims','games_played') then
    raise exception 'unknown metric' using errcode = '22023';
  end if;
  for v_t in select id, period from public.targets_def
              where enabled and metric = p_metric loop
    insert into public.target_progress (user_id, target_id, period_key, progress)
    values (p_user_id, v_t.id, case when v_t.period = 'daily' then v_day_key else v_week_key end,
            least(p_amount, 100000))
    on conflict (user_id, target_id, period_key)
    do update set progress = public.target_progress.progress + least(p_amount, 100000);
  end loop;
  if p_xp is not null and p_xp > 0 then
    perform public._internal_add_xp(p_user_id, least(p_xp, 100), p_metric,
      'activity:' || p_metric, p_idempotency_key);
  end if;
end;
$function$;
revoke all on function public._internal_record_activity(uuid, text, integer, integer, text) from public, anon, authenticated, service_role;

-- المحفز: الأهداف وXP من سجل coin_ledger الحقيقي فقط.
-- أي استثناء في الآثار الجانبية لا يكسر العملية المالية نفسها.
create or replace function public.bh_coin_ledger_activity()
 returns trigger
 language plpgsql security definer set search_path to ''
as $function$
begin
  begin
    if NEW.kind = 'gift_send' then
      perform public._internal_record_activity(NEW.user_id, 'gift_sent_value', abs(NEW.delta), 0, null);
      perform public._internal_record_activity(NEW.user_id, 'gift_sent_count', 1, 0, null);
    elsif NEW.kind = 'gift_receive' and NEW.balance_kind = 'earnings' then
      perform public._internal_record_activity(NEW.user_id, 'gift_received_value', NEW.delta,
        least(10, greatest(1, NEW.delta / 10)), 'tgt:gift:' || NEW.id);
    elsif NEW.kind = 'daily_reward' then
      perform public._internal_record_activity(NEW.user_id, 'daily_claims', 1, 5, 'tgt:daily:' || NEW.id);
    elsif NEW.kind like 'casino_%' or NEW.kind like 'instant_%' then
      perform public._internal_record_activity(NEW.user_id, 'games_played', 1, 5, 'tgt:game:' || NEW.id);
    end if;
  exception when others then
    null;
  end;
  return NEW;
end;
$function$;
revoke all on function public.bh_coin_ledger_activity() from public, anon, authenticated, service_role;
drop trigger if exists coin_ledger_activity_trg on public.coin_ledger;
create trigger coin_ledger_activity_trg
  after insert on public.coin_ledger
  for each row execute function public.bh_coin_ledger_activity();

create or replace function public.record_activity(
  p_metric text, p_amount integer, p_idempotency_key text)
 returns jsonb
 language plpgsql security definer set search_path to ''
as $function$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'login required'; end if;
  if p_idempotency_key is null or length(p_idempotency_key) < 8 then
    raise exception 'idempotency key required' using errcode = '22023';
  end if;
  perform public._internal_record_activity(v_uid, p_metric, p_amount, 0, null);
  return jsonb_build_object('ok', true, 'metric', p_metric, 'amount', p_amount);
end;
$function$;
revoke all on function public.record_activity(text, integer, text) from public, anon, service_role;
grant execute on function public.record_activity(text, integer, text) to authenticated;

create or replace function public.targets_mine()
 returns jsonb
 language plpgsql stable security definer set search_path to ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_day_key text := (now() at time zone 'Africa/Casablanca')::date::text;
  v_week_key text := date_trunc('week', now() at time zone 'Africa/Casablanca')::date::text;
  v_xp int := 0; v_level int := 1;
begin
  if v_uid is null then raise exception 'login required'; end if;
  select coalesce(xp, 0), coalesce(level, 1) into v_xp, v_level
    from public.user_xp where user_id = v_uid;
  return jsonb_build_object(
    'ok', true, 'xp', v_xp, 'level', v_level,
    'targets', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', d.id, 'period', d.period, 'metric', d.metric, 'goal', d.goal,
        'reward_coins', d.reward_coins, 'reward_xp', d.reward_xp, 'badge', d.badge,
        'period_key', case when d.period = 'daily' then v_day_key else v_week_key end,
        'progress', coalesce(p.progress, 0),
        'claimed', p.claimed_at is not null,
        'reached', coalesce(p.progress, 0) >= d.goal))
      from public.targets_def d
      left join public.target_progress p
        on p.user_id = v_uid and p.target_id = d.id
       and p.period_key = case when d.period = 'daily' then v_day_key else v_week_key end
      where d.enabled), '[]'::jsonb));
end;
$function$;
revoke all on function public.targets_mine() from public, anon, service_role;
grant execute on function public.targets_mine() to authenticated;

create or replace function public.target_claim(p_target_id text, p_idempotency_key text)
 returns jsonb
 language plpgsql security definer set search_path to ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_day_key text := (now() at time zone 'Africa/Casablanca')::date::text;
  v_week_key text := date_trunc('week', now() at time zone 'Africa/Casablanca')::date::text;
  v_def record; v_prog record; v_key text; v_coins int;
begin
  if v_uid is null then raise exception 'login required'; end if;
  if p_idempotency_key is null or length(p_idempotency_key) < 8 then
    raise exception 'idempotency key required' using errcode = '22023';
  end if;
  select * into v_def from public.targets_def where id = p_target_id and enabled;
  if not found then raise exception 'unknown target' using errcode = '22023'; end if;
  v_key := case when v_def.period = 'daily' then v_day_key else v_week_key end;
  select * into v_prog from public.target_progress
   where user_id = v_uid and target_id = p_target_id and period_key = v_key for update;
  if not found then raise exception 'target not started' using errcode = '22023'; end if;
  if v_prog.claimed_at is not null then
    return jsonb_build_object('ok', true, 'target', p_target_id, 'period_key', v_key,
      'reward_coins', v_def.reward_coins, 'reward_xp', v_def.reward_xp,
      'idempotent_replay', true);
  end if;
  if v_prog.progress < v_def.goal then
    raise exception 'target not reached' using errcode = '22023';
  end if;
  update public.target_progress set claimed_at = now()
   where user_id = v_uid and target_id = p_target_id and period_key = v_key;
  if v_def.reward_coins > 0 then
    v_coins := public._internal_add_coins(v_uid, v_def.reward_coins, 'target_reward',
      'target:' || p_target_id || ':' || v_key,
      'tgtclaim:' || p_target_id || ':' || v_key);
  end if;
  begin
    if v_def.reward_xp > 0 then
      perform public._internal_add_xp(v_uid, v_def.reward_xp, 'target_reward',
        'target:' || p_target_id || ':' || v_key,
        'tgttxp:' || p_target_id || ':' || v_key);
    end if;
  exception when others then
    null;
  end;
  return jsonb_build_object('ok', true, 'target', p_target_id, 'period_key', v_key,
    'reward_coins', v_def.reward_coins, 'reward_xp', v_def.reward_xp,
    'coins', v_coins, 'idempotent_replay', false);
end;
$function$;
revoke all on function public.target_claim(text, text) from public, anon, service_role;
grant execute on function public.target_claim(text, text) to authenticated;

-- =========================================================
-- القسم 14: الأرباح والسحب — مسودة تجهيز فقط، بلا أي تحويل مالي
-- حقيقي. لا توجد أي دالة هنا تنقل نقوداً حقيقية.
-- * earnings_frozen_coins: المبلغ المجمّد أثناء معالجة طلب
--   السحب، منفصل عن earnings_coins المتاح.
-- * الحالات: requested -> approved -> paid، أو requested ->
--   rejected (يُفك التجميد). القرار من مالك الموقع فقط خادمياً.
-- * بيانات الدفع: يُحفظ آخر 4 أرقام فقط (rib_last4) في هذه
--   المسودة. الرقم الكامل لا يُحفظ هنا؛ يحتاج مخزناً آمناً
--   منفصلاً وقراراً قانونياً قبل أي تفعيل.
-- * الحد الأدنى للطلب: 100 كوينز أرباح (مسودة قابلة للتغيير).
-- =========================================================
alter table public.profiles
  add column if not exists earnings_frozen_coins integer not null default 0;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_frozen_nonneg') then
    alter table public.profiles add constraint profiles_frozen_nonneg
      check (earnings_frozen_coins >= 0);
  end if;
end $$;

create table if not exists public.payout_profiles (
  user_id    uuid primary key references public.profiles(id) on delete cascade,
  method     text not null check (method in ('rib','bank','cashplus')),
  rib_last4  text not null check (rib_last4 ~ '^[0-9]{4}$'),
  updated_at timestamptz not null default now()
);
create table if not exists public.withdrawal_requests (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles(id) on delete cascade,
  amount_coins    integer not null check (amount_coins > 0),
  status          text not null default 'requested'
                  check (status in ('requested','approved','rejected','paid','cancelled')),
  method          text,
  rib_last4       text,
  idempotency_key text,
  note            text,
  decided_by      uuid,
  decided_at      timestamptz,
  created_at      timestamptz not null default now()
);
create unique index if not exists withdrawal_user_idem_uidx
  on public.withdrawal_requests (user_id, idempotency_key) where idempotency_key is not null;
alter table public.payout_profiles enable row level security;
alter table public.withdrawal_requests enable row level security;
revoke all on table public.payout_profiles, public.withdrawal_requests
  from public, anon, authenticated, service_role;

create or replace function public.payout_set(p_method text, p_number text)
 returns jsonb
 language plpgsql security definer set search_path to ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_num text := regexp_replace(coalesce(p_number, ''), '\s+', '', 'g');
  v_last4 text;
begin
  if v_uid is null then raise exception 'login required'; end if;
  if p_method not in ('rib','bank','cashplus') then
    raise exception 'invalid payout method' using errcode = '22023';
  end if;
  if p_method in ('rib','bank') then
    if v_num !~ '^[0-9]{28}$' then raise exception 'invalid RIB' using errcode = '22023'; end if;
  else
    if v_num !~ '^0[0-9]{9}$' then raise exception 'invalid payout number' using errcode = '22023'; end if;
  end if;
  v_last4 := right(v_num, 4);
  insert into public.payout_profiles (user_id, method, rib_last4, updated_at)
  values (v_uid, p_method, v_last4, now())
  on conflict (user_id) do update
    set method = excluded.method, rib_last4 = excluded.rib_last4, updated_at = now();
  return jsonb_build_object('ok', true, 'method', p_method, 'rib_last4', v_last4);
end;
$function$;
revoke all on function public.payout_set(text, text) from public, anon, service_role;
grant execute on function public.payout_set(text, text) to authenticated;

create or replace function public.withdrawals_mine()
 returns table(id uuid, amount_coins integer, status text, method text, rib_last4 text,
               created_at timestamptz, decided_at timestamptz)
 language plpgsql stable security definer set search_path to ''
as $function$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'login required'; end if;
  return query
    select w.id, w.amount_coins, w.status, w.method, w.rib_last4, w.created_at, w.decided_at
      from public.withdrawal_requests w
     where w.user_id = v_uid
     order by w.created_at desc, w.id desc
     limit 20;
end;
$function$;
revoke all on function public.withdrawals_mine() from public, anon, service_role;
grant execute on function public.withdrawals_mine() to authenticated;

create or replace function public.withdrawal_request(p_amount integer, p_idempotency_key text)
 returns jsonb
 language plpgsql security definer set search_path to ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_prof record; v_pay record; v_req record; v_new_id uuid;
begin
  if v_uid is null then raise exception 'login required'; end if;
  if p_amount is null or p_amount < 100 then
    raise exception 'amount below minimum' using errcode = '22023';
  end if;
  if p_idempotency_key is null or length(p_idempotency_key) < 8 or length(p_idempotency_key) > 200 then
    raise exception 'invalid idempotency key' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(20261231, hashtext('withdrawal:' || v_uid::text || ':' || p_idempotency_key));
  select * into v_req from public.withdrawal_requests
   where user_id = v_uid and idempotency_key = p_idempotency_key limit 1;
  if found then
    select earnings_coins, earnings_frozen_coins into v_prof
      from public.profiles where id = v_uid;
    return jsonb_build_object('ok', true, 'request_id', v_req.id, 'status', v_req.status,
      'amount', v_req.amount_coins, 'earnings_coins', v_prof.earnings_coins,
      'frozen', v_prof.earnings_frozen_coins, 'idempotent_replay', true);
  end if;
  select * into v_pay from public.payout_profiles where user_id = v_uid;
  if not found then raise exception 'payout details required' using errcode = '22023'; end if;
  select earnings_coins, earnings_frozen_coins into v_prof
    from public.profiles where id = v_uid for update;
  if not found then raise exception 'profile not found'; end if;
  if v_prof.earnings_coins - v_prof.earnings_frozen_coins < p_amount then
    raise exception 'insufficient earnings' using errcode = '22023';
  end if;
  v_new_id := gen_random_uuid();
  insert into public.withdrawal_requests
    (id, user_id, amount_coins, status, method, rib_last4, idempotency_key)
  values (v_new_id, v_uid, p_amount, 'requested', v_pay.method, v_pay.rib_last4, p_idempotency_key)
  returning * into v_req;
  update public.profiles set earnings_frozen_coins = earnings_frozen_coins + p_amount
   where id = v_uid;
  insert into public.coin_ledger (user_id, delta, balance_after, kind, ref, idempotency_key, balance_kind)
  values (v_uid, 0, v_prof.earnings_coins, 'withdraw_freeze',
          'withdrawal:' || v_new_id, 'wdfreeze:' || p_idempotency_key, 'earnings');
  return jsonb_build_object('ok', true, 'request_id', v_new_id, 'status', 'requested',
    'amount', p_amount, 'earnings_coins', v_prof.earnings_coins,
    'frozen', v_prof.earnings_frozen_coins + p_amount, 'idempotent_replay', false);
end;
$function$;
revoke all on function public.withdrawal_request(integer, text) from public, anon, service_role;
grant execute on function public.withdrawal_request(integer, text) to authenticated;

create or replace function public.withdrawal_decide(
  p_request_id uuid, p_decision text, p_note text default null)
 returns jsonb
 language plpgsql security definer set search_path to ''
as $function$
declare
  v_req record; v_prof record;
begin
  if public.my_admin_role() <> 'owner' then
    raise exception 'only the site owner can decide withdrawals' using errcode = '42501';
  end if;
  if p_decision not in ('approved','rejected','paid') then
    raise exception 'invalid decision' using errcode = '22023';
  end if;
  select * into v_req from public.withdrawal_requests where id = p_request_id for update;
  if not found then raise exception 'request not found' using errcode = '22023'; end if;
  if v_req.status not in ('requested','approved') then
    raise exception 'withdrawal already decided' using errcode = '22023';
  end if;
  select earnings_coins, earnings_frozen_coins into v_prof
    from public.profiles where id = v_req.user_id for update;
  if not found then raise exception 'profile not found'; end if;
  if v_prof.earnings_frozen_coins < v_req.amount_coins then
    raise exception 'frozen balance inconsistent' using errcode = '22023';
  end if;
  if p_decision = 'paid' and v_req.status <> 'approved' then
    raise exception 'must approve before paid' using errcode = '22023';
  end if;
  if p_decision = 'approved' then
    update public.withdrawal_requests
       set status = 'approved', note = p_note, decided_by = auth.uid(), decided_at = now()
     where id = p_request_id;
  elsif p_decision = 'rejected' then
    update public.profiles set earnings_frozen_coins = earnings_frozen_coins - v_req.amount_coins
     where id = v_req.user_id;
    insert into public.coin_ledger (user_id, delta, balance_after, kind, ref, idempotency_key, balance_kind)
    values (v_req.user_id, 0, v_prof.earnings_coins, 'withdraw_unfreeze',
            'withdrawal:' || p_request_id, 'wdunfreeze:' || p_request_id, 'earnings');
    update public.withdrawal_requests
       set status = 'rejected', note = p_note, decided_by = auth.uid(), decided_at = now()
     where id = p_request_id;
  else -- paid: يُنقَص من الأرباح نفسها الآن؛ التحويل المالي الحقيقي خارج هذه الدالة كلياً
    update public.profiles set earnings_frozen_coins = earnings_frozen_coins - v_req.amount_coins
     where id = v_req.user_id;
    perform public._internal_add_earnings(v_req.user_id, -v_req.amount_coins, 'withdraw_paid',
      'withdrawal:' || p_request_id, 'wdpaid:' || p_request_id);
    update public.withdrawal_requests
       set status = 'paid', note = p_note, decided_by = auth.uid(), decided_at = now()
     where id = p_request_id;
  end if;
  select earnings_coins, earnings_frozen_coins into v_prof
    from public.profiles where id = v_req.user_id;
  return jsonb_build_object('ok', true, 'request_id', p_request_id, 'status', p_decision,
    'amount', v_req.amount_coins, 'earnings_coins', v_prof.earnings_coins,
    'frozen', v_prof.earnings_frozen_coins);
end;
$function$;
revoke all on function public.withdrawal_decide(uuid, text, text) from public, anon, service_role;
grant execute on function public.withdrawal_decide(uuid, text, text) to authenticated;
commit;

-- =========================================================
-- خطة الإنتاج (STOP — ما تنفذ حتى خطوة بلا موافقة ياسين):
--   1) Step 0 رجع فـ26 Dec 2026 قراءة فقط: adjust_my_coins مسدودة
--      service_role فقط، ودوال المحفظة الأساسية authenticated فقط،
--      والأعمدة/triggers/RLS تتبتات. باقي BLOCKED قبل التطبيق:
--      قرارات pg_default_acl العالمية، FORCE RLS، وسياسة قراءة
--      profiles (qual true) — خاصين موافقة ياسين منفصلة، والقسم 11
--      فهاد المسودة كيعالج غير EXECUTE الرتب لـanon وصلاحيات الجداول
--      الخطيرة.
--   2) pg_dump إنتاجي + restore تجريبي محلي ناجح (SHA + عدّ الصفوف).
--   3) تطبيق هاد الملف على نسخة محلية/مرآة من قاعدة الإنتاج
--      واختبار: هدية ناقصة/غائب/مكررة/متزامنة/فشل منتصف + يومية
--      مزدوجة + مطابقة الرصيدين مع مجموع السجل.
--   4) نافذة تطبيق قصيرة بموافقة ياسين (الملف ذري BEGIN/COMMIT).
--   5) نشر الكلاينت الجديد (المعاينة الحالية) بعد التطبيق أو قبله:
--      الكلاينت كيجرب الذرية أولاً، وكيطيح للوحدات غير إلا رد
--      الخادم صراحة "الدالة ما موجوداش/p_qty" (قبل SQL) — بلا
--      طياح فالأخطاء الغامضة باش ما يتوقعش خصم مزدوج. وmy_ledger
--      كيصيفط p_limit المسمى: خدام مع توقيع الإنتاج الحالي
--      (integer DEFAULT 30) ومع الصيغة المصححة (كيزيد balance_kind).
--   6) اختبار حقيقي بهاتفين: رصيد قبل/بعد لوردة 10 وطاجين 70،
--      وصول الهدية للمستلم، وقراءة آخر 20 عملية.
-- =========================================================
