# Bahjawi Live — Games model round (0102, preview only)

Branch: preview/games0102-model (from main dcaf69b). No live publish, no production SQL,
no sound/wallet/permission change. LiveKit untouched.

Model received (7 screenshots): in-room sheet "ألعاب ترفيهية" with 4-column glossy
game tiles (art + English name below), and a Fruit Machine wheel game (8 food houses
with multipliers ×5/×10/×15/×25/×45 HOT, centre countdown, red bottom panel with
winner/record cards, Result history, bet chips 500/2k/10k/100k/500k, balance,
today's profit, green auto button).

Bahjawi adaptation (original assets only, no third-party art/names copied):
- Room games sheet, casino hub, solo hub and Games tab now render glossy square
  tiles in a 4-column grid with gold framing, gradient art per game and the game
  name under the tile (English like the model, Arabic sub-name below).
- New real playable game "طاولة بهجاوي / Bahjawi Table" (js/casino-fruitwheel.js):
  8 Moroccan-food houses around a wheel (tajine ×45 HOT, couscous ×25, harira ×15,
  mint tea ×10, dates/orange/olives/honey ×5), weighted sectors, tap houses to bet
  chips (10/25/50/100, server casino max), spin deducts total once from the same
  Bahjawi balance, winning house pays its multiplier, Result history, today's
  profit, balance, auto-repeat button. Settles locally in-browser at this stage
  like blackjack/bingo, labelled in its rules (no server RPC, no production SQL).
- All previously existing games preserved and reachable from the new tiles:
  7 room group games, 8 solo games, 7 casino games (wheel, fruitwheel, slot,
  roulette, blackjack, dice, bingo).

Checks: node --check on all edited JS. Browser simulation screenshots pending in
the task report (hub + fruitwheel). Real-phone verdict remains Yassine's.

## تحقق المتصفح (محاكاة فقط) — 2 Jan 2027
- المعاينة تفتح على sha 9691975 (branch preview/games0102-model): CasinoCore يسجل [wheel, fruitwheel, slot, roulette, blackjack, dice, bingo].
- مركز الكازينو: 7 بلاطات بنفس شكل النموذج (مربعة ملونة، اسم EN تحتها + اسم عربي) — لقطة games0102-casino-hub.png.
- طاولة بهجاوي: 8 بيوت مغربية ×45/×25/×15/×10/×5 (طاجين HOT، كسكس، حريرة، أتاي، تمر، برتقال، زيتون، عسل) — لقطة games0102-fruitwheel.png.
- جولة محاكاة كاملة: رهانات tajine 50 + tea 50 + dates 25 = 125، دوّر → زيتون ×5 خسارة −125، الرصيد 500→375 مرة وحدة، أربح اليوم −125، السجل تسجل الجولة. PASS في المحاكاة.
- صفحة الألعاب: 8 ألعاب فردية ببلاطات ظاهرة (بعد إصلاح قاعدة CSS كانت تخفيها)، 7 ألعاب جماعية، قسم كازينو 7 بلاطات قابل للفتح — لقطة games0102-games-tab2.png.
- ملحوظة كاش: روابط githack بالفرع قد تعرض نسخة قديمة مدة؛ الرابط المثبّت بالـ SHA هو المضمون.
- الدخول الحقيقي بحساب وتلفون ياسين لم يُجرَّب هنا (بوابة الدخول)؛ الحكم النهائي بتلفونه. طاولة بهجاوي تسوّى محلياً فالمتصفح بحال blackjack/bingo فهاد المرحلة.

## جولة تقريب الجرافيك من النموذج (v2-v5) — 2 Jan 2027
- شكوى ياسين: «فرق كبير بين الصور لي وريتك وهد الالعاب» + «حسن الجرافيك وكلشي بجودة النموذج». السبب كان واضح فاللقطات: بلاطات عملاقة فارغة على الشاشة الكبيرة (إيموجي ≈ 40px فبلاطة 267px)، بيوت عجلة مستطيلة صغيرة، ماسكوت إيموجي صغير، بلا غيوم ولا أذرع عجلة.
- v2: البلاطات كتعمّر بالرسم (62cqw + أشعة شمس conic + لمعة قطرية + إطار ذهبي)، والشبكات محدودة بـ 620px بحال مقاس الهاتف؛ طاولة بهجاوي: 8 أذرع SVG خشبية دوّارة، غيوم، بيوت مقببة ببصمات 🐾 وشارات ×، شرائح مقوسة.
- v3-v5 إصلاحات بصرية: الغيوم ما كتغطيش اللوحة، العجلة أكبر (430px)، البيوت بفراغات وأبواب مقوسة، ماسكوت أسد SVG أصلي بغترة وعقال وميدالية العدد الذهبية أصغر تحت الذقن. الكود المثبت: 1954f4a (a055100 ثم 7e293d6 ثم 0a44931 ثم 1954f4a).
- التحقق فالمتصفح (محاكاة فقط، بوابة الدخول مخفية للتجربة المحلية فقط): مركز الكازينو 7 بلاطات مملوءة (148×148، إيموجي 87px) — لقطة games0102v2-casino-hub.png؛ صفحة الألعاب 8 بلاطات فردية ظاهرة وكبيرة — لقطة games0102v5-games-tab.png؛ طاولة بهجاوي 8 بيوت + 8 أذرع + أسد SVG — لقطة games0102v5-fruitwheel.png.
- جولة كاملة نجحات: رهانات طاجين 25 + أتاي 25 + تمر 25 = 75، دوّر → أتاي ×10 ربح +250، الرصيد 500→675 مرة وحدة (خصم 75 + دفع 250)، أربح اليوم +175، الجولة 1، السجل تسجل. الشرائح بقات 10/25/50/100 بحال باقي ألعاب الكازينو (ما نسخناش قيم النموذج 500-500k حيث ما كتناسبش رصيد بهجاوي الحالي).
- بلا دمج فـ main، بلا نشر حي، بلا SQL إنتاج، بلا مساس بالصوت. الدخول الحقيقي وتلفون ياسين ما تجربوش هنا؛ الحكم النهائي بتلفونه. طاولة بهجاوي كتسوى محلياً فالمتصفح فهذه المرحلة.
