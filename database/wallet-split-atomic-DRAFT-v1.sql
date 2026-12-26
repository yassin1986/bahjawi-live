-- =========================================================
-- Bahjawi Live - Wallet split balances + atomic gift (DRAFT v1)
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
--   1) تصدير أجسام وتواريخ (signatures) الإنتاج الحالية:
--      wallet_get_mine, my_ledger, claim_daily_reward,
--      claim_daily_bonus, send_gift, _internal_add_coins.
--      إلا رجع wallet_get_mine/my_ledger بنوع مختلف على jsonb،
--      خاص يتعدل هاد الملف قبل التطبيق (CREATE OR REPLACE
--      كيرفض تبديل نوع الرجوع).
--   2) تأكيد أعمدة profiles: coins, daily_streak, daily_last_date,
--      last_daily_bonus. وتأكيد coin_ledger: user_id, delta,
--      balance_after, kind, ref, created_at (+ idempotency_key إلا
--      كان FINAL-T830 مطبق).
--   3) بحث مستدعين send_gift بالشكل القديم (3/4 معاملات) فإي
--      كلاينت/Worker آخر. الصيغة الجديدة عندها defaults، فالنداء
--      المسمى القديم (p_idempotency_key بلا p_qty) كيبقى خدام qty=1.
--   4) نسخة احتياطية إنتاجية متحقق منها (pg_dump + تجربة restore
--      محلية) قبل أي تطبيق.
--
-- خطة التراجع (rollback) الإنتاجية:
--   * الملف كامل فـBEGIN/COMMIT: خطأ أثناء التطبيق = rollback كامل.
--   * إلا التطبيق نجح ووقع انحدار: رجع أجسام الدوال القديمة
--     المصدرة فالخطوة 1، وdrop gift_config، وعمودا earnings_coins
--     وbalance_kind كيبقاو بلا ضرر حتى تتصدر بيانات الأرباح
--     ويتقرر حذفهم بموافقة منفصلة. ما كاين حتى حذف بيانات فهاد الملف.
-- =========================================================

begin;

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
-- PRECHECK: إلا كان الجسم الإنتاجي كيرجع نوع آخر، عدّل هاد القسم
-- بعد تصديرو (شوف الراس).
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

-- القسم 6: my_ledger (صفوف المستخدم نفسه، بbalance_kind ظاهر)
-- PRECHECK: نفس ملاحظة النوع فالقسم 5.
create or replace function public.my_ledger()
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_rows jsonb;
begin
  if v_uid is null then raise exception 'login required'; end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]'::jsonb)
    into v_rows
  from (
    select * from public.coin_ledger
     where user_id = v_uid
     order by created_at desc
     limit 50
  ) x;
  return v_rows;
end;
$function$;
revoke all on function public.my_ledger() from public, anon, service_role;
grant execute on function public.my_ledger() to authenticated;

-- القسم 7: send_gift ذرية (p_qty كاملة فعملية وحدة)
-- سلوك الـreplay: نفس المفتاح كيرجع نفس cost/credited بلا خصم جديد.
-- ترتيب الفحوص: مصادقة -> ذاتي/غائب -> مفتاح -> replay -> إعداد ->
-- قفل الصفين -> وجود المستلم والمرسل -> كفاية الرصيد -> خصم/ائتمان.
-- أي raise قبل COMMIT كيلغي كلشي (بما فيه الخصم إلا وقع خطأ فالائتمان).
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
-- الجسم القديم ما كاينش فالريبو (غير ACL فـFINAL-T830)، فهادا
-- جسم جديد صريح. PRECHECK: قارنوه مع الجسم الإنتاجي المصدر
-- (طريقة حساب السلسلة وحقل last_daily_bonus) قبل التطبيق؛
-- إلا اختلف، عدّلو هاد القسم باش يطابق السلوك المقبول.
-- الحماية: قفل صف البروفايل + فحص التاريخ + مفتاح سجل فريد
-- (daily:<Africa/Casablanca date>) — الثانية فالنهار كترجع
-- already بلا ائتمان.
create or replace function public.claim_daily_reward()
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_today date := (now() at time zone 'Africa/Casablanca')::date;
  v_rewards int[] := array[10, 15, 20, 25, 30, 40, 100];
  v_row record;
  v_streak int;
  v_reward int;
  v_new int;
begin
  if v_uid is null then raise exception 'login required'; end if;
  select coins, daily_streak, daily_last_date into v_row
    from public.profiles where id = v_uid for update;
  if not found then raise exception 'profile not found'; end if;

  if v_row.daily_last_date is not distinct from v_today then
    return jsonb_build_object(
      'ok', true, 'awarded', 0,
      'already_claimed_today', true, 'already', true,
      'streak', coalesce(v_row.daily_streak, 0),
      'coins', v_row.coins, 'balance', v_row.coins,
      'next_reward', v_rewards[(coalesce(v_row.daily_streak, 0) % 7) + 1],
      'date', v_today
    );
  end if;

  if v_row.daily_last_date = v_today - 1 then
    v_streak := coalesce(v_row.daily_streak, 0) + 1;
  else
    v_streak := 1;
  end if;
  v_reward := v_rewards[((v_streak - 1) % 7) + 1];

  update public.profiles
     set daily_streak = v_streak,
         daily_last_date = v_today,
         last_daily_bonus = v_reward
   where id = v_uid;

  v_new := public._internal_add_coins(
    v_uid, v_reward, 'daily_reward',
    'daily:' || v_today::text, 'daily:' || v_today::text);

  return jsonb_build_object(
    'ok', true, 'awarded', v_reward,
    'already_claimed_today', false, 'already', false,
    'streak', v_streak,
    'coins', v_new, 'balance', v_new,
    'next_reward', v_rewards[(v_streak % 7) + 1],
    'date', v_today
  );
end;
$function$;
revoke all on function public.claim_daily_reward() from public, anon, service_role;
grant execute on function public.claim_daily_reward() to authenticated;
-- ملاحظة: claim_daily_bonus (الغلاف القديم) ما كنعاودوش نكتبوه هنا؛
-- إلا كان موجود فالإنتاج كينادي claim_daily_reward، كيبقى خدام.
-- PRECHECK خاصو يأكد الجسم ديالو.

-- القسم 10: شد ACL دوال Ludo (الأجسام كتشترط auth.uid أصلاً،
-- فـanon/service_role ما عندهم حتى استعمال شرعي هنا)
revoke all on function public.start_ludo_session(uuid) from public, anon, service_role;
grant execute on function public.start_ludo_session(uuid) to authenticated;
revoke all on function public.roll_ludo_turn(uuid) from public, anon, service_role;
grant execute on function public.roll_ludo_turn(uuid) to authenticated;

commit;

-- =========================================================
-- خطة الإنتاج (STOP — ما تنفذ حتى خطوة بلا موافقة ياسين):
--   1) PRECHECK الراس (تصدير الأجسام/التواريخ + بحث المستدعين +
--      تأكيد الأعمدة). إلا اختلف أي توقيع، عدّل المسودة أولاً.
--   2) pg_dump إنتاجي + restore تجريبي محلي ناجح (SHA + عدّ الصفوف).
--   3) تطبيق هاد الملف على نسخة محلية/مرآة من قاعدة الإنتاج
--      واختبار: هدية ناقصة/غائب/مكررة/متزامنة/فشل منتصف + يومية
--      مزدوجة + مطابقة الرصيدين مع مجموع السجل.
--   4) نافذة تطبيق قصيرة بموافقة ياسين (الملف ذري BEGIN/COMMIT).
--   5) نشر الكلاينت الجديد (المعاينة الحالية) بعد التطبيق أو قبله:
--      الكلاينت كيجرب الذرية أولاً، وكيطيح للوحدات غير إلا رد
--      الخادم صراحة "الدالة ما موجوداش/p_qty" (قبل SQL) — بلا
--      طياح فالأخطاء الغامضة باش ما يتوقعش خصم مزدوج.
--   6) اختبار حقيقي بهاتفين: رصيد قبل/بعد لوردة 10 وطاجين 70،
--      وصول الهدية للمستلم، وقراءة آخر 20 عملية.
-- =========================================================
