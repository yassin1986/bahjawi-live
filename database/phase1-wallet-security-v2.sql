-- =========================================================
-- Bahjawi Live — Phase 1 wallet + admin security migration v2
-- =========================================================
-- ⚠️ REVIEW ONLY — NOT APPLIED. ما تطبق حتى شي منه على الإنتاج
-- ق1 (حد الرهان) وق4 (هوية الإنتاج) تحسّمو فـ18 ديسمبر 2026
-- (شوف قسم القرارات لتحت). باقي قبل أي تطبيق: ق2 وق3،
-- استعلامات التحقق 0 + النسخة الاحتياطية، وموافقة ياسين الصريحة المنفصلة.
-- هاد الملف مبني على الأجسام الحقيقية المصدرة من فلوكي قراءة فقط:
--   bahjawi_prod_functions_phase1.sql (Telegram 102616)
--   sha256: 2270ad65aade791253ebcd7852c3c12292d77ee07ae418f1d62ec1ef75619517
--   22 دالة، مقتطعة بـ pg_get_functiondef بتاريخ 2026-12-18.
-- الـbase ديال الريبو المتحقق وقت البناء: origin/main = dddc14c
-- (نفس نتيجة نشر المرحلة الأولى). الملف السابق v1 بقى فالريبو
-- للمراجعة التاريخية؛ هاد v2 كيعوض القسم 3/القالب ديالو بأجسام حقيقية.
--
-- شنو كتبدل v2 (وما كتبدلش):
--   * admin_role_of: دالة جديدة (من v1، بلا تغيير) — الرتبة من الخادم.
--   * coin_ledger.idempotency_key + قيد فريد (user_id, المفتاح).
--   * _internal_add_coins: كتستقبل المفتاح وكتحفظو فالسجل.
--   * send_gift / casino_play: توقيع جديد بـ p_idempotency_key
--     اختياري (default null) + حماية من التكرار (advisory lock +
--     بحث فالسجل + القيد الفريد). بلا مفتاح = نفس السلوك القديم.
--   * casino_play: الحد الأقصى للرهان من 100000 المصدر إلى 100
--     (تحسم فـ18 ديسمبر 2026 — هو حد الواجهة الحقيقي).
--   * adjust_my_coins: REVOKE كامل من public/anon/authenticated
--     (شوف قسم القرارات) — الدالة كتبقى موجودة، غير ما غاديش
--     يقدر حتى مستخدم يناديها بالـAPI. الكلاينت الحالي ما كيستعملها
--     فحتى مرة وحدة (تحقق فالريبو dddc14c).
--   * ما كيتقاس حتى جسم آخر: wallet_get_mine, my_ledger,
--     claim_daily_reward, claim_daily_bonus, protect_coins*,
--     play_instant_game, record_solo وباقي دوال الأدمن بقاو
--     كيفما هما فالإنتاج (قائمة التحقق فالقسم 0).
-- =========================================================
-- تحقق تنفيذي محلي (2026-12-18، قبل التسليم للمراجعة)
-- =========================================================
-- تشغّلات v2 كاملة على PostgreSQL محلي مؤقت (PG 15، بيانات وهمية
-- صغيرة، حمّلنا فيه أولاً دوال التصدير القديمة كما هي) — ماشي
-- الإنتاج. النتائج: التطبيق داز بلا أي خطأ، وقدر يتعاود مرة ثانية
-- بلا خطأ؛ هدية وكازينو بنفس المفتاح (متسلسل ومتزامن بجوج عمليات
-- فدقة وحدة) = عملية وحدة مع idempotent_replay، صف سجل وصف
-- game_results واحد؛ مفتاح جديد ومفاتيح وحدات الهدية (:u0/:u1)
-- كتخصم عادي؛ الشكل القديم بلا مفتاح (3 معاملات) باقي خدام؛
-- رهان 1001 ترفض بالحد المسودة 1000؛ adjust_my_coins
-- و_internal_add_coins كـauthenticated كترجع permission denied
-- (42501) بعد ما كانت adjust كتزيد +100 بلا سجل قبل الهجرة فهاد
-- الـmock؛ admin_role_of كيرجع owner/member صحيح،
-- وadmin_remove_member كترفض لغير المالك وكتخدم للمالك؛
-- claim_daily_reward بقى محمي (مرة وحدة فاليوم).
-- ⚠️ هادا اختبار mock محلي فقط: ما كيعنيش نجاح على إنتاج
-- Supabase (PG 17) ولا على هاتف حقيقي. هوية الإنتاج (ق4)
-- تحسمات لاحقاً بمطابقة دومين الكود (شوف ق4 لتحت)،
-- واستعلامات التحقق 0 لتحت باقيين قبل أي تطبيق.
-- =========================================================
-- قرارات قبل التطبيق (موثقة هنا بلا تخمين)
-- تحديث 18 ديسمبر 2026: ق1 وق4 تحسّمو (بأمر ياسين: «شوفو الأنسب للموقع وديروه»)؛ ق2 وق3 باقيين مفتوحين.
-- =========================================================
-- [ق1] ✅ تحسم فـ18 ديسمبر 2026: حد رهان casino_play الأقصى فالخادم = 100.
--   الدليل: كل ألعاب الكازينو فالواجهة عندها STAKES = [10, 25, 50, 100]
--   (js/casino-bingo.js:15، js/casino-blackjack.js:14،
--   js/casino-dice.js:10، js/casino-roulette.js:12،
--   js/casino-slot.js:20، js/casino-wheel.js:25)، والحد وقع عليه
--   ياسين بمقولة «شوفو الأنسب للموقع وديروه» بعد الشرح.
--   السبب: 100 هو أكبر رهان كتعرضو الواجهة اليوم، فهو كيسد
--   أي رهان خفي أكبر من الواجهة بلا ما يكسر حتى لعبة.
--   الإنتاج المصدر تاريخياً كان 100000 (فالتعليقات فقط دابا)؛
--   وفحص الرصيد كاين أصلاً، ولكن الحد الأصغر كيحمي توازن
--   العملات الافتراضية (مكافآت يومية 10..100). إلا الواجهة
--   تزادت رهانات أكبر فالمستقبل، خاص يتبدل الرقم فجسم
--   casino_play لتحت بهجرة مقصودة.
-- [ق2] adjust_my_coins:
--   الجسم المصدر كيخلي أي مستخدم مسجل يزيد/ينقص رصيدو ±1000
--   مباشرة من الكلاينت، وبلا حتى سطر فـcoin_ledger (بلا أثر/تدقيق)،
--   وبلا رفع علم internal_coin_tx. هاد المسودة كتسدها بـREVOKE.
--   إلا كان عند فلوكي/لوحة خارج الريبو كيستعملها فعلاً، خاص
--   يتأكد قبل التطبيق — ماكاين حتى استعمال ليها فالريبو الحالي.
--   بديل مستقبلي (مرحلة لاحقة): نسخة للمالك بوحدو مع سجل تدقيق.
-- [ق3] admin_remove_member:
--   كاينة فـrepo v1/admin-members-v1.sql وما كايناش فتصدير
--   الإنتاج (22). هاد المسودة خليتها كيفما فv1 وموسومة بوضوح
--   لتحت: إلا ياسين ما بغاش RPC جديد دابا، يحذف البلوك ديالها.
-- [ق4] ✅ تحسم فـ18 ديسمبر 2026: هوية الإنتاج مطابقة (PASS).
--   الدليل من كود الموقع الحي: الدومين الوحيد *.supabase.co
--   فـindex.html + js/* هو dymjhbuudfmgxedzqtbs.supabase.co
--   (موجود فـjs/engine.js:6؛ ما تنسخ حتى مفتاح فهاد التحقق).
--   هاد الـref كيطابق ترويسة تصدير فلوكي:
--   project ref dymjhbuudfmgxedzqtbs، الاسم "bahjawi-liv"،
--   region eu-west-1. يعني التصدير جاي من نفس مشروع الكود.
--   هاد التحقق ما كيعنيش تطبيق الهجرة: استعلامات التحقق 0
--   والنسخة الاحتياطية وموافقة ياسين المنفصلة باقيين قبل أي تطبيق.
-- =========================================================
-- القسم 0: المقارنة دالة بدالة (تصدير فلوكي × ملفات الريبو)
-- =========================================================
-- تحقق مستقل (هذا الحجر، 2026-12-18):
--   * التصدير فيه 22 CREATE OR REPLACE، sha256 مطابق للملف الواصل.
--   * admin_role_of: غائب تماماً (0 ظهور). p_idempotency_key: 0.
--   * فحص أسرار مستقل على الملف كامل (service_role/secret/api-key/
--     password/JWT/AKIA/Bearer/long-hex): صفر نتائج.
--   * md5s فترويسة التصدير: 22 سطر، كتغطي نفس الـ22 دالة.
-- مشترك بين الإنتاج والريبو (admin-members + phase1-v1) ومتطابق
-- بعد التطبيع (فرق الصياغة $function$ مقابل $$ ونحو search_path فقط):
--   my_admin_role, admin_my_role, is_site_owner, is_site_moderator,
--   can_moderate_rooms, admin_set_role, protect_last_owner  (7)
-- فالريبو بوحدو (ما كايناش فالإنتاج):
--   admin_role_of (جديد فهاد الهجرة)، admin_remove_member (ق3)
-- فالإنتاج بوحدو (15 — الأجسام ديالهم ما كانتش فالريبو قبل):
--   bh2_require_not_banned, _internal_add_coins, adjust_my_coins,
--   protect_coins, protect_coins_insert, protect_coins_update,
--   guard_banned_coin_ledger, wallet_get_mine, my_ledger,
--   claim_daily_reward, claim_daily_bonus, send_gift, casino_play,
--   play_instant_game, record_solo
-- دوال المرحلة 1 المطلوبة وكاينة فعلاً فالتصدير:
--   send_gift, casino_play, claim_daily_reward (+claim_daily_bonus
--   كغلاف ليها), my_ledger, wallet_get_mine, adjust_my_coins,
--   admin_my_role (+my_admin_role وباقي عائلة الرتب).
-- حدود التصدير (مهمة): فيه أجسام دوال فقط — بلا GRANT/REVOKE،
-- بلا triggers مربوطة، بلا تعريفات جداول. ما يمكنش نأكد منو بوحدو:
-- اشمن grants حالية، واش protect_coins* مربوطة على profiles،
-- أعمدة coin_ledger/game_results كاملة. أسئلة التحقق لتحت خاصة
-- بهاد النقاط بالضبط، وتتشغل قراءة فقط قبل أي تطبيق.
-- ملاحظات على أجسام الإنتاج (بلا تغيير خارج نطاق v2):
--   * claim_daily_reward عندو حماية يومية أصلاً (+ قفل صف) —
--     بقى كيفما هو فهاد الهجرة.
--   * play_instant_game (رهان 5..500) بلا حتى مستدعي فالكلاينت
--     الحالي فالريبو — بقى كيفما هو؛ إلا تأكد بلي ميت، REVOKE
--     ديالو قرار مرحلة لاحقة.
--   * protect_coins/protect_coins_insert/protect_coins_update
--     كتبان أجيال مختلفة مركبة فالإنتاج؛ ما كنقيسوش الربط ديالهم
--     من التصدير — التحقق 3 لتحت كيجاوب عليه.
-- =========================================================
-- التحقق 0: استعلامات قراءة فقط — تُشغَّل قبل التطبيق (فلوكي)
-- =========================================================
-- (0) هوية المشروع: قارن ref التصدير مع Project URL ديال الموقع.
-- (1) بصمة 3 دوال حساسة، قارن مع md5s ترويسة التصدير:
--   select proname, md5(pg_get_functiondef(oid))
--     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
--    where n.nspname = 'public'
--      and p.proname in ('send_gift','casino_play','_internal_add_coins');
-- (2) grants الحالية على الدوال الحساسة:
--   select routine_name, grantee, privilege_type
--     from information_schema.routine_privileges
--    where routine_schema = 'public'
--      and routine_name in ('adjust_my_coins','_internal_add_coins',
--                           'send_gift','casino_play');
-- (3) triggers على profiles و coin_ledger:
--   select event_object_table, trigger_name, event_manipulation,
--          action_timing, action_statement
--     from information_schema.triggers
--    where event_object_schema = 'public'
--      and event_object_table in ('profiles','coin_ledger');
-- (4) أعمدة coin_ledger المتوقعة + أي مفتاح موجود مسبقاً:
--   select column_name, data_type from information_schema.columns
--    where table_schema = 'public' and table_name = 'coin_ledger'
--    order by ordinal_position;
-- (5) جدول admin_members وفيه مالك واحد على الأقل:
--   select role, count(*) from public.admin_members group by role;
-- (6) أي دالة إنتاج أخرى كتستعمل الدوال المالية (نص prosrc):
--   select p.proname from pg_proc p
--     join pg_namespace n on n.oid = p.pronamespace
--    where n.nspname = 'public'
--      and p.prosrc ~ '_internal_add_coins|send_gift|casino_play'
--      and p.proname not in ('_internal_add_coins','send_gift','casino_play');
-- (7) احتياطي: snapshot/backup ديال القاعدة قبل التطبيق، والتطبيق
--     فـBEGIN/COMMIT (الملف كامل كيمشي فمعاملة وحدة — إلا وقع خطأ،
--     حتى شي حاجة ما كتطبق).
-- =========================================================
begin;

-- القسم 1: عمود المفتاح + القيد الفريد على coin_ledger
do $$
begin
  if not exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'coin_ledger'
       and column_name = 'user_id'
  ) then
    raise exception 'Phase1 v2 aborted: coin_ledger.user_id missing — check table shape first';
  end if;
  execute 'alter table public.coin_ledger add column if not exists idempotency_key text';
  execute 'create unique index if not exists coin_ledger_user_idempotency_uidx
           on public.coin_ledger (user_id, idempotency_key)
           where idempotency_key is not null';
end $$;

-- القسم 2: _internal_add_coins (الجسم المصدر + عمود المفتاح)
-- كنحذفو التوقيع القديم والجديد (إلا وجدو) مرة وحدة باش تبقى
-- نسخة وحدة بالتوقيع الجديد مع default null — النداءات القديمة
-- بـ2/3/4 معاملات كتبقى خدامة.
drop function if exists public._internal_add_coins(uuid, integer, text, text, text);
drop function if exists public._internal_add_coins(uuid, integer, text, text);
CREATE OR REPLACE FUNCTION public._internal_add_coins(
  p_user_id uuid,
  p_delta integer,
  p_kind text DEFAULT 'adjust'::text,
  p_ref text DEFAULT NULL::text,
  p_idempotency_key text DEFAULT NULL)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  v_new := greatest(0, v_old + p_delta);
  update public.profiles set coins = v_new where id = p_user_id;
  perform set_config('bahjawi.internal_coin_tx', '0', true);
  insert into public.coin_ledger (user_id, delta, balance_after, kind, ref, idempotency_key)
  values (p_user_id, v_new - v_old, v_new, coalesce(p_kind, 'adjust'), p_ref, p_idempotency_key);
  return v_new;
end;
$function$;
revoke all on function public._internal_add_coins(uuid, integer, text, text, text) from public, anon, authenticated;
-- داخلية فقط: الدوال المعرّفة من الخادم (SECURITY DEFINER) كتناديها
-- كمالك، ولكن حتى مستخدم ما خاصو يناديها مباشرة بالـAPI.

-- القسم 3: send_gift (الجسم المصدر + p_idempotency_key + replay)
-- سلوك الـreplay: كيرجع نفس شكل الرد الأصلي (cost/credited من
-- صفوف السجل الأصلية، الرصيد الحالي من profiles) وبلا أي خصم
-- جديد. المفتاح نفسه لهدية جديدة مقصودة = عملية جديدة عادية.
drop function if exists public.send_gift(text, uuid, text, text);
drop function if exists public.send_gift(text, uuid, text);
CREATE OR REPLACE FUNCTION public.send_gift(p_room_id text, p_recipient_id uuid, p_gift_key text,
  p_idempotency_key text DEFAULT NULL)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
  v_cost int;
  v_credit int;
  v_sender_new int;
  v_recip_new int := null;
  v_prev record;
  v_prev_recip record;
  v_cur int;
begin
  if v_uid is null then raise exception 'login required'; end if;
  if p_recipient_id is not null and p_recipient_id = v_uid then
    raise exception 'cannot gift yourself';
  end if;

  -- Phase 1 v2: idempotency — نفس المفتاح = نفس العملية، بلا خصم مزدوج.
  if p_idempotency_key is not null then
    if length(p_idempotency_key) < 8 or length(p_idempotency_key) > 200 then
      raise exception 'invalid idempotency key' using errcode = '22023';
    end if;
    perform pg_advisory_xact_lock(20261218, hashtext('send_gift:' || v_uid::text || ':' || p_idempotency_key));
    select * into v_prev from public.coin_ledger
     where user_id = v_uid and idempotency_key = p_idempotency_key and kind = 'gift_send'
     limit 1;
    if found then
      select * into v_prev_recip from public.coin_ledger
       where idempotency_key = p_idempotency_key and kind = 'gift_receive'
         and user_id <> v_uid
       limit 1;
      select coins into v_cur from public.profiles where id = v_uid;
      return jsonb_build_object(
        'ok', true,
        'cost', -v_prev.delta,
        'credited', coalesce(v_prev_recip.delta, 0),
        'coins', v_cur, 'balance', v_cur,
        'recipient_coins', v_prev_recip.balance_after,
        'idempotent_replay', true
      );
    end if;
  end if;

  v_cost := case p_gift_key
    when 'rose' then 10
    when 'teapot' then 15
    when 'tea' then 20
    when 'honey' then 25
    when 'dice' then 30
    when 'tray' then 40
    when 'drum' then 50
    when 'star' then 60
    when 'tajine' then 70
    when 'horse' then 80
    when 'zellige' then 90
    when 'crown' then 120
    when 'oud' then 150
    when 'palace' then 200
    when 'kaftan' then 250
    when 'babouche' then 300
    when 'babmk' then 400
    when 'car' then 500
    else null
  end;
  if v_cost is null then raise exception 'unknown gift'; end if;

  -- lock sender (and recipient if known) in a stable order
  perform 1 from public.profiles
   where id in (v_uid, p_recipient_id)
   order by id for update;

  if not exists (select 1 from public.profiles where id = v_uid) then
    raise exception 'profile not found';
  end if;
  if (select coins from public.profiles where id = v_uid) < v_cost then
    raise exception 'insufficient coins';
  end if;

  v_sender_new := public._internal_add_coins(
    v_uid, -v_cost, 'gift_send',
    'room:' || coalesce(p_room_id, '') || ':gift:' || p_gift_key, p_idempotency_key);

  v_credit := 0;
  if p_recipient_id is not null
     and exists (select 1 from public.profiles where id = p_recipient_id) then
    v_credit := floor(v_cost * 0.7)::int;
    v_recip_new := public._internal_add_coins(
      p_recipient_id, v_credit, 'gift_receive',
      'room:' || coalesce(p_room_id, '') || ':gift:' || p_gift_key || ':from:' || v_uid, p_idempotency_key);
  end if;

  return jsonb_build_object(
    'ok', true, 'cost', v_cost, 'credited', v_credit,
    'coins', v_sender_new, 'balance', v_sender_new,
    'recipient_coins', v_recip_new
  );
end;
$function$;
revoke all on function public.send_gift(text, uuid, text, text) from public, anon;
grant execute on function public.send_gift(text, uuid, text, text) to authenticated;

-- القسم 4: casino_play (الجسم المصدر + المفتاح + حد الرهان ق1 محلول: 100)
-- الـreplay كيقرا نتيجة الجولة الأصلية من game_results.meta
-- (outcome كتحفظ دابا مع كل جولة جديدة) وكيرجعها بلا جولة جديدة.
-- الجولات القديمة قبل v2 ما عندهاش outcome محفوظ — مفتاحها أصلاً
-- ما كانش كيصيفط، فما كاين حتى replay ليها.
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
revoke all on function public.casino_play(text, integer, text, text) from public, anon;
grant execute on function public.casino_play(text, integer, text, text) to authenticated;

-- القسم 5: admin_role_of (جديد — من repo v1 بلا تغيير)
-- كيرجع رتبة أي مستخدم بـuid. المضيف كيستعملو خادمياً قبل تنفيذ
-- طرد/تفريغ مقعد، وكيعوض ادعاء adminRole الجاي من المتصفح.
-- ملحوظة أمان باقية (موثقة فتقرير المرحلة 1): الـuid الجاي من
-- الغرفة باقي claim حتى يت绑定 peerId بـauth.uid فمرحلة جاية.
create or replace function public.admin_role_of(p_user uuid)
returns text
language sql stable security definer set search_path = public
as $$
  select coalesce(
    (select role from public.admin_members where user_id = p_user),
    'member'
  );
$$;

revoke all on function public.admin_role_of(uuid) from public;
revoke all on function public.admin_role_of(uuid) from anon;
grant execute on function public.admin_role_of(uuid) to authenticated;

-- ⚠️ [ق3] admin_remove_member: كاينة فrepo v1 وما كايناش فتصدير
-- الإنتاج. خليتها هنا باش v2 تبقى كاملة مقابل v1، ولكنها RPC
-- جديدة للمالك بوحدو والكلاينت الحالي ما كيستعملهاش.
-- إلا ياسين ما بغاش دابا، يحذف هاد البلوك قبل التطبيق.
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

revoke all on function public.admin_remove_member(uuid) from public;
revoke all on function public.admin_remove_member(uuid) from anon;
grant execute on function public.admin_remove_member(uuid) to authenticated;

-- القسم 6: سد adjust_my_coins (ق2)
-- الجسم كيبقى موجود فالقاعدة، ولكن ما غاديش يقدر حتى مستخدم
-- مسجل (ولا anon) يناديه بالـAPI. المالك يقدر يرجعو لاحقاً
-- بـGRANT إلا احتاجتو لوحة إدارة — ويفضل ديك الساعة بنسخة
-- فيها سجل تدقيق فـcoin_ledger.
revoke all on function public.adjust_my_coins(integer) from public, anon, authenticated;

-- =========================================================
-- القسم 7: تعديل الكلاينت بعد تطبيق الـSQL (بموافقة منفصلة)
-- =========================================================
-- الترتيب إلزامي: SQL أولاً، عاد الكلاينت. إلا تصيفط المفتاح
-- قبل تطبيق v2، PostgREST كيرجع 404 (التوقيع القديم ما فيهش
-- المعامل). الكلاينت القديم بلا مفتاح كيبقى خدام بعد v2
-- (default null = سلوك اليوم)، ولكن بلا حماية خادمية من التكرار.
-- الملف المقصود: js/wallet-server.js (فرع معاينة مستقل أولاً،
-- بلا نشر للحي حتى يقول ياسين "انشر"):
--   1) فـsendGift، داخل step():
--      body = {p_room_id:..., p_recipient_id:recip,
--              p_gift_key:giftKey,
--              p_idempotency_key: (_idem ? (_idem + ":u" + doneN) : null)}
--      ⚠️ المفتاح لكل وحدة هدية بوحدها (:u0, :u1...) — نفس المفتاح
--      للوحدات كاملة غادي يدوز وحدة وحدة ويوقف الباقي كـreplay.
--   2) فـcasinoPlay:
--      body = {p_game:..., p_bet:..., p_choice:...,
--              p_idempotency_key: idempotencyKey || null}
--      (casino-core.js كيولّد مفتاح جديد لكل إيماءة أصلاً).
--   3) claim_daily_reward: بلا تغيير (حماية يومية خادمية أصلاً
--      + busy guard فالواجهة، ومختبرة فالمرحلة 1).
-- حدود صادقة: المفاتيح كتولد فالذاكرة لكل إيماءة؛ إعادة محاولة
-- يدوية بعد ضياع الرد (crash/انقطاع) بمفتاح جديد يقدر يعاود
-- العملية — الحماية الكاملة ضد هاد الحالة كتحتاج مفتاح محفوظ
-- فـlocalStorage (تحسين مرحلة لاحقة، ماشي مفاجأة).
-- =========================================================
-- القسم 8: خطة الاختبار بعد التطبيق (بلا ادعاء قبل التنفيذ)
-- =========================================================
-- أ) بلا مفتاح (توافق رجعي): send_gift وcasino_play بالشكل
--    القديم (3 معاملات) كيخدمو كيفما قبل.
-- ب) نفس المفتاح مرتين متزامنتين (QA): هدية وحدة (صف مرسل واحد
--    + صف مستلم واحد)، جولة كازينو وحدة (صف سجل + صف game_results
--    واحد) ونفس الناتج. مفتاح جديد = عملية جديدة.
-- ج) adjust_my_coins بنداء API مسجل: خاص يترفض (permission denied).
-- د) admin_role_of: مستخدم عادي كيرجع 'member'. مسار المشرف
--    الحقيقي الكامل (كتابة فـadmin_members + فعل إشراف من الغرفة)
--    كيحتاج إذن إنتاجي صريح وخطة اختبار separate — ما تدارش هنا.
-- هـ) الكلاينت بعد الباتش: هدية ×3 بوحداتها، Dice/Wheel/Slot/
--    Roulette برمية واجهة، سجل المستلم فالواجهة ديالو.
-- و) تلفون حقيقي: نفس الاختبارات على هاتف ياسين فالمعاينة —
--    نجاح المتصفح ما كيعنيش نجاح الهاتف.
-- ز) إلا بان خطأ فالتطبيق: BEGIN/COMMIT كيعني rollback كامل؛
--    الـbackup ديال التحقق 7 هو طريق الرجوع.
-- بلا مرحلة ثانية: هاد الملف كيسالي عند حدود المرحلة 1.
-- =========================================================
commit;
