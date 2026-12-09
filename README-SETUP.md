# Bahjawi Live — نسخة كاملة للتطوير

المصدر: GitHub `yassin1986/bahjawi-live`، فرع `main`، commit `a8f71f1` (8 دجنبر 2026).
هاد النسخة **منقّحة**: جميع المفاتيح الحقيقية تعوّضات بقيم تجريبية
(`YOUR_...`). باش يخدم الموقع، رجّع المفاتيح ديالك فالبلايص اللي فـ `CONFIG.txt`.

## شنو كاين فـ ZIP
- `index.html` — الموقع الكامل فملف واحد (HTML+CSS+JS): الغرف الصوتية،
  الشات، الألعاب، المستخدمين، الكوينز، الهدايا، الوكالات.
- `trial*.html` — نسخ تجريبية trial2 حتى trial38 (مرحلة بالتطوير).
- `robots.txt`, `sitemap.xml` — SEO.
- `database/schema.sql` — جداول Supabase + RLS + الدوال
  (أُعيد بناؤه من استهلاك الكود؛ الملف الأصلي `secure_fix.sql` ما كانش فـ Git).
- `worker/token.js` — قالب Cloudflare Worker ديال LiveKit token
  (الكود الأصلي كان فـ لوحة Cloudflare وماشي فـ Git).
- `CONFIG.txt` + `.env.example` — أسماء الإعدادات المطلوبة بلا قيم سرية.
- `MULTIPLAYER-NOTES.md` — شنو باقي باش الألعاب تولي جماعية حقيقية.

## باش يخدم
1. Supabase: شغّل `database/schema.sql` فـ SQL Editor، وفعّل
   **Anonymous sign-ins** (Auth > Providers) ودوس **Save**.
2. LiveKit: أنشئ مشروع، وخود `LIVEKIT_API_KEY_ID` و `LIVEKIT_API_SECRET`.
3. Worker: انشر `worker/token.js` وحط الأسرار بـ `wrangler secret put`.
4. فـ `index.html` عوّض: `YOUR_PROJECT_REF`, `YOUR_SUPABASE_ANON_KEY`,
   `YOUR_LIVEKIT_API_KEY_ID`, `YOUR_PROJECT`, `your-worker.workers.dev`.
5. انشر الملفات على GitHub Pages (أو أي استضافة ثابتة) وجرّب.

## ملاحظة أمان
- `SUPABASE_ANON_KEY` و `LIVEKIT_API_KEY_ID` عامّين (publishable) — مسموح يكونو فالمتصفح.
- `LIVEKIT_API_SECRET` و `service_role` سرّيّين — **أبداً** ما تحطهم فـ HTML ولا GitHub.


## تحديث الهوية المغربية
- اعتماد ألوان مستوحاة من العلم المغربي: الأخضر والأحمر والذهبي.
- خلفية بزخرفة هندسية مغربية خفيفة وتحسين بطاقات الغرف والأزرار.
- تحديث عنوان الموقع والوصف والعبارة الترحيبية.
- هذا تحديث بصري/لغوي؛ لا يغيّر حالة الخدمات الخلفية أو يجعل الألعاب جماعية تلقائياً.
