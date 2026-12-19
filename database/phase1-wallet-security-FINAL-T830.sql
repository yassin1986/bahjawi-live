-- T830 CANDIDATE (2026-12-18): FINAL + fixes, REVIEW ONLY.
-- Based on FINAL SQL sha256 453731a8aeb7707326365fd7788509b16c61d374cc9d374cc9d842e80f54def307701f9.
-- S3 send_gift: recipient rejected before debit. S10 Ludo fee=20/no-40-fallback.
-- S11 RLS helpers. S12 drop admin_remove_member (Q3).
-- NOT APPLIED. No production SQL, no GitHub publish, no live change, no Phase 2.
-- =========================================================
-- Bahjawi Live - Phase 1 wallet + admin security migration v3 (DRAFT)
-- =========================================================
-- REVIEW ONLY - NOT APPLIED
-- FINAL candidate 2026-12-18: هذا الملف = SQL v3 (sha256 93ef8fec...a1ddb9)
-- + القسم 9 فالأخير (admin_set_role ACL من مسودة B6 A1828781 مطوية هنا).
-- التغيير الوحيد على v3: هاد الترويسة + القسم 9 قبل commit.
-- مبني على النسخة النهائية المراجعة v2 (sha256 ab2917000b0e9a54c161f2cbdf2e197554a6322c835efc99413aa37121411e40)
-- مع إغلاق نواقص HIGH ديال المراجعة الأمنية A1819026:
-- (ا) play_instant_game: رفض null/0/سالب، سقف 100 (كان 500)،
--     وp_idempotency_key بحال send_gift/casino_play. ما كاين
--     حتى مستدعي ليها فالكلاينت الحالي (repo d48846e) - هي
--     callable بالAPI مباشرة، ودابا حتى هي مقيدة ومحمية بالمفتاح.
-- (ب) صلاحيات EXECUTE صريحة نهائية لكل دالة بما فيها service_role:
--     REVOKE من اللي ما خاصوش + GRANT للي خاصو بوحدو. بلا
--     ALTER DEFAULT PRIVILEGES - الـACL لكل دالة كيتكتب بعد
--     إنشائها، فهو حاسم مهما كان pg_default_acl فالإنتاج.
-- (ج) ربط هوية الأدمن في الغرف بـauth.uid(): admin_actor_role
--     كترفض فاعل ماشي هو المتصل، وadmin_request_proof /
--     admin_verify_proof إثبات مرة وحدة من الخادم بجلسة المرسل
--     الحقيقية - نسخ UID مشرف ما بقاش كافي للمضيف.
-- ترتيب النشر بعد موافقة ياسين المنفصلة: هاد SQL أولا، عاد باتش
-- الكلاينت المحضر محليا (wallet-server.js, casino-core.js,
-- engine.js, admin.js). SQL بوحدو = نفس نافذة v2 المعروفة
-- (الكلاينت القديم خدام بلا مفاتيح). Phase 2 ما كتبداش.
-- =========================================================
-- =========================================================
-- Bahjawi Live — Phase 1 wallet + admin security migration v2
-- =========================================================
-- ⚠️ REVIEW ONLY — NOT APPLIED. ما تطبق حتى شي منه على الإنتاج
-- ق1 (حد الرهان) وق2 (سد adjust_my_coins) وق3 (حذف admin_remove_member)
-- وق4 (هوية الإنتاج) تحسّمو كاملين فـ18 ديسمبر 2026 (شوف قسم القرارات لتحت).
-- باقي قبل أي تطبيق: النسخة الاحتياطية (7)، استعلامات التحقق 0،
-- وموافقة ياسين الصريحة المنفصلة.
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
--   * admin_remove_member: تحذفت كاملة من النسخة النهائية (ق3، موافقة
--     ياسين 18 ديسمبر 2026): ما كاين حتى مستدعي ليها فالكود العمومي،
--     والكلاينت الحالي ما كيستعملهاش.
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
-- وadmin_remove_member (كان بلوك مقترح فهاديك المسودة، تحذف دابا بق3)
-- كترفض لغير المالك وكتخدم للمالك قبل الحذف؛
-- claim_daily_reward بقى محمي (مرة وحدة فاليوم).
-- ⚠️ هادا اختبار mock محلي فقط: ما كيعنيش نجاح على إنتاج
-- Supabase (PG 17) ولا على هاتف حقيقي. هوية الإنتاج (ق4)
-- تحسمات لاحقاً بمطابقة دومين الكود (شوف ق4 لتحت)،
-- واستعلامات التحقق 0 لتحت باقيين قبل أي تطبيق.
-- =========================================================
-- قرارات قبل التطبيق (موثقة هنا بلا تخمين)
-- تحديث 18 ديسمبر 2026: ق1 وق2 وق3 وق4 تحسّمو كاملين بموافقة ياسين؛ ما بقاش حتى قرار مفتوح فهاد الملف.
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
-- [ق2] ✅ تحسم فـ18 ديسمبر 2026 بموافقة ياسين: الـREVOKE كيتطبق (القسم 6).
--   ياسين قبل بلي 37 صفحة trial*.html المنشورة اللي كتستدعي
--   rpc("adjust_my_coins") غادي يتوقف ليها النداء؛ الموقع الحي
--   والكود الرئيسي ما كيستعملوهش، وتوقف صفحات trial مقبول.
--   adjust_my_coins:
--   الجسم المصدر كيخلي أي مستخدم مسجل يزيد/ينقص رصيدو ±1000
--   مباشرة من الكلاينت، وبلا حتى سطر فـcoin_ledger (بلا أثر/تدقيق)،
--   وبلا رفع علم internal_coin_tx. هاد المسودة كتسدها بـREVOKE.
--   إلا كان عند فلوكي/لوحة خارج الريبو كيستعملها فعلاً، خاص
--   يتأكد قبل التطبيق — ماكاين حتى استعمال ليها فالريبو الحالي.
--   بديل مستقبلي (مرحلة لاحقة): نسخة للمالك بوحدو مع سجل تدقيق.
-- [ق3] ✅ تحسم فـ18 ديسمبر 2026 بموافقة ياسين الصريحة: البلوك تحذف
--   كاملاً من النسخة النهائية (التعريف + GRANT/REVOKE ديالو).
--   السبب: كاينة فـrepo v1/admin-members-v1.sql، ما كايناش فتصدير
--   الإنتاج (22 دالة)، وما كاين حتى مستدعي ليها فالكود العمومي،
--   وما محتاجينش هاد الـRPC دابا. يعني ما كتزادش فالإنتاج.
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
--   admin_role_of (جديد فهاد الهجرة). admin_remove_member (كانت فv1)
--   تحذفت من النسخة النهائية بق3 (شوف تحت).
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
revoke all on function public._internal_add_coins(uuid, integer, text, text, text) from public, anon, authenticated, service_role;
-- v3: داخلية فقط - حتى service_role ما كيناديهاش مباشرة. الدوال
-- الداخلية SECURITY DEFINER كيخدمو كمالك الدالة. عامل خادمي
-- موثوق كيناديها بـservice_role خاص يتأكد قبل التطبيق.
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
  if p_recipient_id is null then
    raise exception 'recipient not found' using errcode = '22023';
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
  if not exists (select 1 from public.profiles where id = p_recipient_id) then
    raise exception 'recipient not found' using errcode = '22023';
  end if;
  if (select coins from public.profiles where id = v_uid) < v_cost then
    raise exception 'insufficient coins';
  end if;

  v_sender_new := public._internal_add_coins(
    v_uid, -v_cost, 'gift_send',
    'room:' || coalesce(p_room_id, '') || ':gift:' || p_gift_key, p_idempotency_key);

  -- Recipient existence verified above under lock, before debit:
  v_credit := floor(v_cost * 0.7)::int;
  v_recip_new := public._internal_add_coins(
    p_recipient_id, v_credit, 'gift_receive',
    'room:' || coalesce(p_room_id, '') || ':gift:' || p_gift_key || ':from:' || v_uid, p_idempotency_key);

  return jsonb_build_object(
    'ok', true, 'cost', v_cost, 'credited', v_credit,
    'coins', v_sender_new, 'balance', v_sender_new,
    'recipient_coins', v_recip_new
  );
end;
$function$;
revoke all on function public.send_gift(text, uuid, text, text) from public, anon, service_role;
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
revoke all on function public.casino_play(text, integer, text, text) from public, anon, service_role;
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

revoke all on function public.admin_role_of(uuid) from public, anon, service_role;
grant execute on function public.admin_role_of(uuid) to authenticated;

-- القسم 6: سد adjust_my_coins (ق2)
-- الجسم كيبقى موجود فالقاعدة، ولكن ما غاديش يقدر حتى مستخدم
-- مسجل (ولا anon) يناديه بالـAPI. المالك يقدر يرجعو لاحقاً
-- بـGRANT إلا احتاجتو لوحة إدارة — ويفضل ديك الساعة بنسخة
-- فيها سجل تدقيق فـcoin_ledger.
revoke all on function public.adjust_my_coins(integer) from public, anon, authenticated;
-- v3: صراحة - كتبقى مسموحة غير لـservice_role (عامل خادمي موثوق)،
-- بلا اعتماد على pg_default_acl.
grant execute on function public.adjust_my_coins(integer) to service_role;

-- =========================================================
-- القسم 4ب (v3): play_instant_game — سقف 100 + رفض null + مفتاح
-- =========================================================
-- الجسم القديم (إنتاج): الشرط p_bet < 5 or p_bet > 500 كيمرّر null
-- بلا خطأ (مقارنة null)، وعاد _internal_add_coins كتحسب
-- greatest(0, null) = 0 — يعني رهان null كيمسح رصيد المستخدم.
-- والسقف 500 كيتجاوز حد الواجهة 100 والكازينو 100.
-- الإصلاح: رفض صريح لـnull و<1 و>100، توقيع جديد بمعامل
-- p_idempotency_key اختياري (نفس نمط القسمين 3 و4: drop القديم
-- والجديد فمعاملة وحدة، والنداءات بـ2 معاملات كتبقى خدامة
-- بالـdefault)، وتسوية صافية وحدة (payout-bet) بصف سجل واحد
-- kind='instant_<game>' + صف game_results بنفس meta outcome
-- ديال casino_play باش الـreplay يرجع نفس الرميات.
-- ما كاين حتى مستدعي فالكلاينت الحالي؛ التغيير كيسد ثغرة API
-- مباشرة بلا ما يكسر حتى لعبة خدامة. إلا الواجهة احتاجتو،
-- باتش الكلاينت كيوفر instantPlay() جاهز بالمفتاح.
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
-- القسم 5ب (v3): ربط هوية الأدمن في الغرف بـauth.uid()
-- =========================================================
-- المشكل (مراجعة A1819026): wu اللي كيعلن بيه peer فالغرفة هو
-- claim جاي من المتصفح؛ المضيف كيتحقق من الرتبة ديالو بـ
-- admin_role_of، ولكن مهاجم ينسخ UID المالك المشاهد فالغرفة
-- وينتحلو. الإصلاح على مستويين:
-- 1) admin_actor_role(p_actor): الخادم كيرفض أي فاعل ماشي هو
--    auth.uid() ديال المتصل فعلياً (fail-closed بلا جلسة).
-- 2) إثبات مرة وحدة (proof): المرسل كيطلب admin_request_proof()
--    بجلسّتو — الخادم كيخزن nonce مربوط بـauth.uid() والرتبة
--    الحقيقية، صالح 120 ثانية. المضيف كيتحقق بـ
--    admin_verify_proof(nonce, claimed) اللي كيستهلك الصف فأول
--    محاولة. مهاجم مزوّر UID المالك ما يقدرش يخلق إثبات
--    للمالك حيت auth.uid() ديالو ماشي المالك، ونonce مخترع
--    ما كاينش فالجدول. وكيبقى فحص admin_role_of كطبقة ثانية.
create table if not exists public.admin_action_proofs (
  nonce uuid primary key default gen_random_uuid(),
  actor uuid not null,
  role text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '120 seconds')
);
alter table public.admin_action_proofs enable row level security;
revoke all on table public.admin_action_proofs from public, anon, authenticated, service_role;

create or replace function public.admin_actor_role(p_actor uuid)
returns text
language plpgsql stable security definer set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'login required' using errcode = '42501'; end if;
  if p_actor is distinct from v_uid then
    raise exception 'actor mismatch' using errcode = '42501';
  end if;
  return coalesce(
    (select role from public.admin_members where user_id = v_uid),
    'member');
end;
$function$;
revoke all on function public.admin_actor_role(uuid) from public, anon, service_role;
grant execute on function public.admin_actor_role(uuid) to authenticated;

create or replace function public.admin_request_proof()
returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_row record;
begin
  if v_uid is null then raise exception 'login required' using errcode = '42501'; end if;
  v_role := coalesce(
    (select role from public.admin_members where user_id = v_uid), 'member');
  if v_role not in ('owner', 'general', 'room') then
    raise exception 'not a moderator' using errcode = '42501';
  end if;
  delete from public.admin_action_proofs
   where expires_at < now() - interval '1 day';
  insert into public.admin_action_proofs (actor, role)
  values (v_uid, v_role)
  returning nonce, actor, role, expires_at into v_row;
  return jsonb_build_object(
    'nonce', v_row.nonce, 'actor', v_row.actor, 'role', v_row.role,
    'expires_at', v_row.expires_at);
end;
$function$;
revoke all on function public.admin_request_proof() from public, anon, service_role;
grant execute on function public.admin_request_proof() to authenticated;

create or replace function public.admin_verify_proof(p_nonce uuid, p_actor uuid)
returns text
language sql security definer set search_path = ''
as $function$
  with d as (
    delete from public.admin_action_proofs
     where nonce = p_nonce
    returning actor, role, expires_at
  )
  select case
           when actor is distinct from p_actor then null
           when expires_at <= now() then null
           else role
         end
    from d;
$function$;
revoke all on function public.admin_verify_proof(uuid, uuid) from public, anon, service_role;
grant execute on function public.admin_verify_proof(uuid, uuid) to authenticated;

-- =========================================================
-- القسم 5ج (v3): ACL صريحة للمكافأة اليومية (بلا تبديل أجسام)
-- =========================================================
-- claim_daily_reward كتحمي راسها (مرة فاليوم + قفل صف) وكتنادي
-- _internal_add_coins داخلياً. كنحسمو غير الـACL ديالها وديال
-- الغلاف claim_daily_bonus: authenticated بوحدها.
-- الحالة قبل v3 (prestate) ما توثقاتش لهاد الجوج فالتصدير —
-- حزمة الفحص القراءة-فقط كتجيبها من الإنتاج قبل أي تطبيق،
-- والـrollback كيرجع ACL الافترضية الموثقة فتعليقو.
revoke all on function public.claim_daily_reward() from public, anon, service_role;
grant execute on function public.claim_daily_reward() to authenticated;
revoke all on function public.claim_daily_bonus() from public, anon, service_role;
grant execute on function public.claim_daily_bonus() to authenticated;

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

-- =========================================================
-- القسم 9 (جولة B6 النهائية، 18 ديسمبر 2026): admin_set_role
-- =========================================================
-- الهدف: سد EXECUTE الزائد على admin_set_role من anon وservice_role.
-- خلفية B6: الإنتاج (REPORT-B6 sec.5) عندو {postgres, anon,
-- authenticated, service_role}، والجسم كيحمي (يرفض إلا
-- my_admin_role()='owner'). هاد القسم غير كيحيد EXECUTE اللي
-- ما عندو حتى مستدعي شرعي: المالك كينادي وهو authenticated،
-- وبدون JWT كيرفضه الجسم أصلاً. الشكل هنا determinant:
-- REVOKE ALL أولاً من الكل ثم GRANT لـauthenticated بوحدو،
-- باش النتيجة حاسمة مهما كان pg_default_acl فالإنتاج (نفس
-- نتيجة مسودة B6 A1828781 sha256 da3d7030...b0a4502bbb787b2
-- da96d، مختبرة محلياً فالجولة السابقة).
-- تراجع هاد القسم وحده: شوف rollback النهائي القسم 3.
revoke all on function public.admin_set_role(uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.admin_set_role(uuid, text) to authenticated;

-- Section 10 (T830): Ludo - remove 40 fallback, require fee=20.
-- Prod start: debit only if entry_fee>0 (null/0 skipped), prize may be null/0.
-- Prod roll: v_prize := coalesce((state->>'prize')::int, 40).
-- Fix keeps legitimate flow (fee 20, prize 40/60/80) unchanged.
CREATE OR REPLACE FUNCTION public.start_ludo_session(p_session_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare
  v_session public.game_sessions%rowtype;
  v_count int;
  v_positions jsonb := '{}'::jsonb;
  v_p record;
  v_first_seat int;
  v_profile_coins int;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  select * into v_session from public.game_sessions where id = p_session_id for update;
  if not found then raise exception 'session not found'; end if;
  if v_session.host_id is distinct from auth.uid() then raise exception 'only host can start'; end if;
  if v_session.status is distinct from 'waiting' then raise exception 'game already started'; end if;
  if v_session.entry_fee is distinct from 20 then
    raise exception 'invalid entry fee' using errcode = '22023';
  end if;
  select count(*) into v_count from public.game_session_players where session_id = p_session_id;
  if v_count < 2 or v_count > v_session.max_players then
    raise exception 'invalid player count' using errcode = '22023';
  end if;
  for v_p in select user_id, seat from public.game_session_players where session_id = p_session_id order by seat loop
    select coins into v_profile_coins from public.profiles where id = v_p.user_id;
    if not found then raise exception 'player profile not found' using errcode = '22023'; end if;
    if v_profile_coins < v_session.entry_fee then raise exception 'a player has insufficient coins'; end if;
  end loop;
  for v_p in select user_id, seat from public.game_session_players where session_id = p_session_id order by seat loop
    if v_first_seat is null then v_first_seat := v_p.seat; end if;
    perform public._internal_add_coins(v_p.user_id, -v_session.entry_fee);
    v_positions := jsonb_set(v_positions, array[v_p.seat::text], '0'::jsonb);
  end loop;
  update public.game_sessions
  set status = 'playing',
    state = jsonb_build_object(
      'turn_seat', v_first_seat, 'positions', v_positions,
      'last_dice', null, 'last_seat', null,
      'prize', v_session.entry_fee * v_count, 'winner_seat', null),
    updated_at = now()
  where id = p_session_id;
  return (select state from public.game_sessions where id = p_session_id);
end $function$;
-- ACL unchanged from production (bodies gate auth.uid()); deterministic set:
revoke all on function public.start_ludo_session(uuid) from public, anon, authenticated, service_role;
grant execute on function public.start_ludo_session(uuid) to anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.roll_ludo_turn(p_session_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare
  v_session public.game_sessions%rowtype;
  v_my_seat int;
  v_turn_seat int;
  v_dice int;
  v_pos int;
  v_new_pos int;
  v_next_seat int;
  v_prize int;
  v_state jsonb;
  v_starters int;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  select * into v_session from public.game_sessions where id = p_session_id for update;
  if not found or v_session.status is distinct from 'playing' then raise exception 'game not running'; end if;
  select seat into v_my_seat from public.game_session_players
   where session_id = p_session_id and user_id = auth.uid();
  if v_my_seat is null then raise exception 'you are not in this session'; end if;
  v_turn_seat := (v_session.state->>'turn_seat')::int;
  if v_turn_seat is distinct from v_my_seat then raise exception 'not your turn yet'; end if;
  v_dice := 1 + floor(random() * 6)::int;
  v_pos := coalesce((v_session.state->'positions'->>(v_my_seat::text))::int, 0);
  v_new_pos := least(30, v_pos + v_dice);
  v_state := jsonb_set(v_session.state, array['positions', v_my_seat::text], to_jsonb(v_new_pos));
  v_state := jsonb_set(v_state, array['last_dice'], to_jsonb(v_dice));
  v_state := jsonb_set(v_state, array['last_seat'], to_jsonb(v_my_seat));
  if v_new_pos >= 30 then
    if v_session.entry_fee is distinct from 20 then
      raise exception 'invalid entry fee' using errcode = '22023';
    end if;
    if v_session.state->>'prize' is null then
      raise exception 'invalid prize' using errcode = '22023';
    end if;
    v_prize := (v_session.state->>'prize')::int;
    select count(*) into v_starters
      from jsonb_object_keys(coalesce(v_session.state->'positions', '{}'::jsonb));
    if v_starters < 2 or v_starters > v_session.max_players
       or v_prize is distinct from v_session.entry_fee * v_starters then
      raise exception 'invalid prize' using errcode = '22023';
    end if;
    perform public._internal_add_coins(auth.uid(), v_prize);
    v_state := jsonb_set(v_state, array['winner_seat'], to_jsonb(v_my_seat));
    update public.game_sessions set status = 'finished', state = v_state, updated_at = now() where id = p_session_id;
  else
    select seat into v_next_seat from public.game_session_players
     where session_id = p_session_id and seat > v_my_seat order by seat limit 1;
    if v_next_seat is null then
      select seat into v_next_seat from public.game_session_players
       where session_id = p_session_id order by seat limit 1;
    end if;
    v_state := jsonb_set(v_state, array['turn_seat'], to_jsonb(v_next_seat));
    update public.game_sessions set state = v_state, updated_at = now() where id = p_session_id;
  end if;
  return v_state;
end $function$;
revoke all on function public.roll_ludo_turn(uuid) from public, anon, authenticated, service_role;
grant execute on function public.roll_ludo_turn(uuid) to anon, authenticated, service_role;

-- Section 11 (T830): game_sessions RLS recursion fix.
-- Prod policies query each other's tables (infinite recursion for
-- authenticated direct reads, proven in prior local round T11).
-- Helpers are SECURITY DEFINER (owner bypasses RLS on these tables,
-- which are RLS-enabled but not forced), same visibility semantics.
CREATE OR REPLACE FUNCTION public.bh_game_session_member(p_session_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
  select auth.uid() is not null and exists (
    select 1 from public.game_session_players
     where session_id = p_session_id and user_id = auth.uid());
$function$;
create or replace function public.bh_game_session_waiting(p_session_id uuid)
returns boolean language sql stable security definer set search_path to ''
as $function$
  select exists (
    select 1 from public.game_sessions
     where id = p_session_id and status = 'waiting');
$function$;
revoke all on function public.bh_game_session_member(uuid) from public, anon, authenticated, service_role;
revoke all on function public.bh_game_session_waiting(uuid) from public, anon, authenticated, service_role;
grant execute on function public.bh_game_session_member(uuid) to authenticated;
grant execute on function public.bh_game_session_waiting(uuid) to authenticated;
drop policy if exists "game sessions visible to room members" on public.game_sessions;
create policy "game sessions visible to room members" on public.game_sessions
  as permissive for select to authenticated
  using ((status = 'waiting'::text) or public.bh_game_session_member(id));
drop policy if exists "game players visible to session members" on public.game_session_players;
create policy "game players visible to session members" on public.game_session_players
  as permissive for select to authenticated
  using (public.bh_game_session_member(session_id) or public.bh_game_session_waiting(session_id));

-- Section 12 (T830): admin_remove_member - drop per decision Q3.
-- Verified zero RPC callers: repo main+trials have definitions/comments
-- only, client patch zero, other 56 snapshot bodies zero references.
-- Rollback recreates the exact production body and ACL.
drop function if exists public.admin_remove_member(uuid);

commit;
