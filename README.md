# بهجاوي لايف — Bahjawi Live 🇲🇦

تطبيق دردشة صوتية مباشرة مثل Veeki: غرف صوتية حقيقية، دردشة كتابية، ألعاب جماعية، هدايا وعملات — بهوية مغربية عصرية (بنفسجي غامق + أخضر + أحمر + ذهبي)، RTL عربية/دارجة، متوافق Android و iPhone.

> **الحالة:** trial42 على الفرع التجريبي `supabase-agencies` فقط. الرئيسي `main` (a8f71f1) ما تبدلش. لا نشر بدون موافقة Yassine.

## ما الجديد في trial42 (احترافي)

- **غرف صوتية حقيقية (LiveKit):** إنشاء غرفة، دخول بالكود 4 خانات، مغادرة، قائمة الأعضاء مع مؤشر يتحدث، رفع اليد ✋ (broadcast عبر LiveKit data)، يد بلا collision (identity + suffix عشوائي).
- **الميكروفون:** `getUserMedia` حقيقي، كتم/فتح، طلب الميك وموافقة المضيف، fallback مستمع إذا رفض الصلاحية، مع رسائل عربية واضحة.
- **الدردشة:** شات الغرفة + Supabase Realtime مع polling fallback، رسائل خاصة DMs (جدول `dms`) مع واجهة.
- **الأصدقاء:** متابعة/إلغاء (جدول `follows`)، بحث بالاسم، قوائم تابعين/متابعين.
- **الحسابات:** Supabase Auth بريد+كلمة سر + ضيف مجهول مستمر (قرار 5 ديسمبر: anonymous يبقى). `profiles` تُنشأ تلقائياً.
- **الهدايا والعملات:** كتالوج (وردة 5، قهوة 10، قلب 15، تاج 50، أسد 100، سيارة 200)، خصم عبر `adjust_coins` RPC، تسجيل `gifts`. الفوز فالألعاب = +15 للفائز فقط (مرة وحدة، مع `__hubGuestAwardKey` ضد التكرار).
- **الألعاب الجماعية:** Ludo / XO / Quiz / Domino / Speed / أوراق — نفس الغرفة، مضيف واحد ثابت (ترتيب id)، `hubState` broadcast، إصلاحات trial41 محفوظة (DataReceived route، domino by-value، host-local apply، winnerId، strip `_guestAwarded`).
- **الإدارة:** لوحة 🛡️ (is_admin): حظر/فك حظر، حذف غرفة، سجل الهدايا. حماية: حد 500 حرف، حد-معدل بسيط.
- **الجوال:** RTL، shell max-width 480، أزرار لمس كبيرة، safe-area.

## التشغيل السريع (Trial)

1. **افتح النسخة التجريبية:**  
   `https://rawcdn.githack.com/yassin1986/bahjawi-live/supabase-agencies/trial42.html`  
   أو `https://raw.githubusercontent.com/yassin1986/bahjawi-live/supabase-agencies/trial42.html` (قد يعرض كود خام).
2. **دخل كضيف** (🔐 حسابي) أو بريد/كلمة سر.
3. **React:** الرئيسية → أنشئ غرفة (➕) → دخول بالكود أو دخول مباشر.
4. **الصوت:** وافق على الميكروفون. مستمع/متحدث يبان بالمؤشر 🎤.
5. **اللعب:** فالغرفة → 🎮 مركز الألعاب الجماعية → XO/دومينو... المضيف يبدأ، الضيف يلعب.

## إعدادات ضرورية (مرة وحدة)

### 1. Supabase — الجداول
- Dashboard → SQL Editor → الصق `docs/migrations.sql` → Run.
- Authentication → Providers: فعّل **Email** و **Anonymous Sign-Ins** (ثم Save أسفل الصفحة).
- لجعلك مديراً: بعد إنشاء حسابك، شغل:  
  `UPDATE public.profiles SET is_admin=true WHERE id = '<your-uuid>';`
  (الـ uuid من Auth → Users)

### 2. Cloudflare Worker — توكن LiveKit (مهم للألعاب)
- File الصحيح هو `worker/token.js` فالريبو. السطر الحاسم **داخل `video`**:
  ```js
  video: { room, roomJoin: true, canPublish: true, canSubscribe: true, canPublishData: true }
  ```
  ❌ الغلط الشائع (اللي وقع): `canPublishData:true` على مستوى JWT الخارجي → LiveKit يتجاهله ويرجع `video.canPublishData:false` → `sendData` يفشل صامتاً → الألعاب ما تزامنش.
- طريقة النشر: Cloudflare Dashboard → Workers → Worker الخاص بك → Edit code → الصق محتوى `worker/token.js` كاملاً → Deploy (لا تحتاج Wrangler).
- **تحقق:** افتح التطبيق، افتح Console، انسخ التوكن وفك JWT: `video.canPublishData` خاصها تكون `true`. التطبيق الآن يعرض تحذير ⚠️ إذا كانت `false`.

### 3. LiveKit
- الرابط + المفتاح العام (publishable) + Token endpoint كيتحفظوا في إعدادات الغرفة (⚙️). السرّي يبقى فقط في Worker env (`LIVEKIT_API_KEY_ID`, `LIVEKIT_API_SECRET`).

### 4. GitHub Pages (للنشر)
- بعد موافقة Yassine: دمج `supabase-agencies` → `main`، ثم `trial42.html` → `index.html` (أو تحديث index الحالي) و Push. الموقع static 100% — لا يحتاج build.

## الملفات
- `trial42.html` — ملف واحد للنشر (GitHub Pages).
- `worker/token.js` — قالب Worker المصحح.
- `docs/migrations.sql` — جداول + RLS + RPC.
- `database/multiplayer-foundation.sql` — توثيق الأساس (موجود من قبل).
- `bahjawi-live-trial42.zip` — حزمة trial42 (html + README + migrations + worker).

## اختبارات سجّلت

- `node --check` للـ JS المستخرج — PASS.
- Secret scan: لا `service_role`، لا `LIVEKIT_API_SECRET`، لا `ghp_` — PASS.
- Hosted fetch: rawcdn 200 text/html + title 🇲🇦 + markers — PASS (بعد push).
- **ما تم تجربته:** صوت مجهزة/هاتفين حقيقيين + فوز كامل + فصل/إعادة وصل + Worker redeploy + canPublishData:true — ما زال معلقاً (يتطلب دخول Yassine في Cloudflare + هاتفان).

## لم يختبر بعد (معلق)

- [ ] إعادة نشر Worker من لوحة Yassine والتحقق `video.canPublishData=true`
- [ ] تجربة هاتفين حقيقيين: صوت + XO كاملة + نقاط فقط للفائز
- [ ] تجربة دومينو/سرعة/أوراق بين جلستين
- [ ] فحص إداري فعلي (is_admin) وحظر

## ملاحظة الأمان
- لا تنشر `service_role` أبداً في الواجهة. المفتاح المستخدم publishable فقط.
- لا تشارك أسرار API في الشات.
- Bahjawi Live يبقى منفصلاً عن بهجاوي القديم.

---
*آخر تحديث: trial42 — فرع تجريبي فقط، لم يُنشر في الرئيسي.*
