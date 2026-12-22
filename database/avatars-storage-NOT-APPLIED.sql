-- ============================================================
-- اقتراح مرحلة لاحقة: صور المشاركين في التخزين (Storage)
-- الحالة: NOT APPLIED — مكتوب غير كملف مقترح داخل المشروع.
-- لا يُشغَّل في الإنتاج إلا بموافقة صريحة و منفصلة من ياسين،
-- وبعد التحقق من أسماء الجداول الحقيقية (profiles) ونسخة احتياطية.
-- المرحلة الحالية (معاينة): صورة محلية فالجهاز + صورة حساب
-- Supabase/Google من user_metadata، بلا أي تغيير فالإنتاج.
-- ============================================================

-- 1) عمود رابط الصورة فالبروفايل (يُتحقق من اسم الجدول قبل التشغيل)
alter table public.profiles
  add column if not exists avatar_url text;

-- 2) حاوية تخزين عامة القراءة، محدودة الحجم والنوع
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars', 'avatars', true, 2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

-- 3) سياسات: القراءة عامة، والكتابة/الحذف لصاحب المجلد فقط (uid/…)
drop policy if exists avatars_public_read on storage.objects;
create policy avatars_public_read
  on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists avatars_own_insert on storage.objects;
create policy avatars_own_insert
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists avatars_own_update on storage.objects;
create policy avatars_own_update
  on storage.objects for update
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists avatars_own_delete on storage.objects;
create policy avatars_own_delete
  on storage.objects for delete
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
