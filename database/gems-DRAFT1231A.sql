-- =========================================================
-- gems-DRAFT1231A.sql · نظام الجواهر — مسودة للمراجعة فقط
-- ⚠️ لم تُطبَّق. لا تُشغَّل في الإنتاج قبل: (1) موافقة ياسين
--    المنفصلة على المعدلات المقترحة أسفله، (2) نسخة احتياطية
--    مختبرة بالاستعادة، (3) مراجعة مستقلة لصلاحيات RPCs.
-- المعدلات المقترحة (قرار ياسين مطلوب):
--    * كسب: 1 جوهرة على كل 10 كوينز توصلاتك كهدية
--      (floor(gift_receive.delta / 10)) عند وصول هدية.
--    * تحويل: 1 جوهرة = 10 كوينز (gems_convert_in).
-- الجواهر والكوينز عملات افتراضية فقط في هذه المرحلة:
-- لا شراء حقيقي، لا سحب، لا نقود حقيقية.
-- =========================================================

create table if not exists public.gem_balances (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  gems int not null default 0 check (gems >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.gem_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  delta int not null check (delta <> 0),
  balance_after int not null check (balance_after >= 0),
  kind text not null check (kind in ('gift_receive','gems_convert_out','admin_adjust')),
  ref text,
  idempotency_key text,
  created_at timestamptz not null default now()
);
create unique index if not exists gem_ledger_user_idempotency_uidx
  on public.gem_ledger (user_id, idempotency_key) where idempotency_key is not null;

alter table public.gem_balances enable row level security;
alter table public.gem_ledger enable row level security;
drop policy if exists gem_balances_select_own on public.gem_balances;
create policy gem_balances_select_own on public.gem_balances
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists gem_ledger_select_own on public.gem_ledger;
create policy gem_ledger_select_own on public.gem_ledger
  for select to authenticated using (auth.uid() = user_id);
revoke all on public.gem_balances, public.gem_ledger from public, anon, authenticated;

-- داخلي: يضيف/ينقص الجواهر مقفلاً على صف الرصيد، مع سجل ومفتاح منع التكرار
create or replace function public._internal_add_gems(
  p_user_id uuid, p_delta int, p_kind text, p_ref text, p_idempotency_key text)
returns int language plpgsql security definer set search_path = public as $$
declare v_old int; v_new int; v_prev int;
begin
  if p_delta is null or p_delta = 0 then return null; end if;
  select gems into v_old from public.gem_balances where user_id = p_user_id for update;
  if v_old is null then
    insert into public.gem_balances(user_id, gems) values (p_user_id, 0)
    on conflict (user_id) do nothing;
    select gems into v_old from public.gem_balances where user_id = p_user_id for update;
  end if;
  if p_idempotency_key is not null then
    select balance_after into v_prev from public.gem_ledger
     where user_id = p_user_id and idempotency_key = p_idempotency_key;
    if v_prev is not null then return v_prev; end if;
  end if;
  v_new := v_old + p_delta;
  if v_new < 0 then raise exception 'insufficient gems'; end if;
  update public.gem_balances set gems = v_new, updated_at = now() where user_id = p_user_id;
  insert into public.gem_ledger(user_id, delta, balance_after, kind, ref, idempotency_key)
  values (p_user_id, p_delta, v_new, p_kind, p_ref, p_idempotency_key);
  return v_new;
end $$;
revoke all on function public._internal_add_gems(uuid,int,text,text,text)
  from public, anon, authenticated, service_role;

-- كسب الجواهر عند وصول هدية: trigger على سجل الكوينز الحقيقي
create or replace function public.gems_gift_ledger_after()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_gems int;
begin
  if NEW.kind is distinct from 'gift_receive' or NEW.delta is null or NEW.delta <= 0 then
    return NEW;
  end if;
  v_gems := floor(NEW.delta / 10)::int;  -- معدل مقترح: 1 جوهرة / 10 كوينز وصلاتك
  if v_gems > 0 then
    perform public._internal_add_gems(NEW.user_id, v_gems, 'gift_receive', NEW.ref,
      'gems:' || coalesce(NEW.idempotency_key, NEW.id::text));
  end if;
  return NEW;
end $$;
revoke all on function public.gems_gift_ledger_after() from public, anon, authenticated;
drop trigger if exists gems_gift_ledger_after_trg on public.coin_ledger;
create trigger gems_gift_ledger_after_trg
  after insert on public.coin_ledger
  for each row execute function public.gems_gift_ledger_after();

-- قراءة رصيدي فقط
create or replace function public.gems_get_mine()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_gems int;
begin
  if v_uid is null then raise exception 'not signed in'; end if;
  select gems into v_gems from public.gem_balances where user_id = v_uid;
  return jsonb_build_object('ok', true, 'gems', coalesce(v_gems, 0));
end $$;
revoke all on function public.gems_get_mine() from public, anon;
grant execute on function public.gems_get_mine() to authenticated;

-- تحويل جواهر لعملات: قفل + سجل + منع تكرار بالمفتاح
create or replace function public.gems_convert(p_gems int, p_idempotency_key text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_bal int; v_coins int; v_prev int;
begin
  if v_uid is null then raise exception 'not signed in'; end if;
  if p_gems is null or p_gems <= 0 then raise exception 'invalid gems amount'; end if;
  if p_idempotency_key is null or p_idempotency_key = '' then raise exception 'idempotency key required'; end if;
  perform pg_advisory_xact_lock(hashtext('gems_convert:' || v_uid::text || ':' || p_idempotency_key));
  select balance_after into v_prev from public.gem_ledger
   where user_id = v_uid and idempotency_key = p_idempotency_key and kind = 'gems_convert_out';
  if v_prev is not null then
    select coins into v_coins from public.profiles where id = v_uid;
    return jsonb_build_object('ok', true, 'gems', v_prev, 'coins', v_coins, 'idempotent_replay', true);
  end if;
  select gems into v_bal from public.gem_balances where user_id = v_uid for update;
  if coalesce(v_bal, 0) < p_gems then raise exception 'insufficient gems'; end if;
  perform public._internal_add_gems(v_uid, -p_gems, 'gems_convert_out',
    'gems_convert', p_idempotency_key);
  v_coins := public._internal_add_coins(v_uid, p_gems * 10, 'gems_convert_in',
    'gems_convert', 'gems_coins:' || p_idempotency_key);  -- معدل مقترح: 1 جوهرة = 10 كوينز
  select gems into v_bal from public.gem_balances where user_id = v_uid;
  return jsonb_build_object('ok', true, 'gems', coalesce(v_bal,0), 'coins', v_coins);
end $$;
revoke all on function public.gems_convert(int,text) from public, anon;
grant execute on function public.gems_convert(int,text) to authenticated;
