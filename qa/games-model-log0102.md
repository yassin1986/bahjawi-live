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

## واقعية الروليت (rou0102real) — 2 Jan 2027
- طلب ياسين: «تقدر تزيد الواقعية فالالعاب روليت» ثم «خلي الألعاب واقعية بزاف». نُفّذ فالمعاينة فقط على الفرع preview/games0102-model، الكود المثبت fd5ce8c (js/casino-roulette.js + css/games-model.css + نسخ كاش فـ index.html)، بلا دمج فـ main وبلا نشر حي وبلا SQL إنتاج وبلا مساس بالصوت.
- العجلة ولات واقعية: حافة خشبية بتدرج شعاعي، حلقة معدنية لمسار الكرة r113 مع لمعة وظل، مخروط داخلي، 37 جيبا r80-104 بأرقام أبيض مائلة مماسيا، 37 خط فاصل (frets)، عمود مركزي معدني بـ 4 أذرع ومقابض — كلها فـ SVG واحد داخل مجموعة دوّارة #rouRot.
- الكرة ولات فـ SVG (#rouBallG) بتدرج معدني وظل، كتدور على المسار المعدني مع عجلة دوّارة معاكسة (requestAnimationFrame، 4.8 ثواني)، فالـ 70% الأخيرة كتهبط من r113 لـ r92 مع ارتداد جيبي صغير، وكتستقر بالضبط فجيب الرقم الفائز. الاستمرارية بين الجولات محفوظة (curWheel/curPhi) بلا قفز بصري.
- الطاولة: فيلتر أخضر بتدرج مع إطار خشبي، خلايا أرقام حمراء/كحلة بالتمييز، زر الرهان الفائز كيتلألأ (winCell) والجيب الفائز كيتلألأ ذهبي (rouPocket.win)، شريط «آخر الأرقام» بكرات ملونة فالأسفل.
- الشرائح على مستوى الكازينو كامل ولات شرائح بوكر دائرية بحواف بيضاء متقطعة بألوان (زرقاء/خضراء/حمراء/كحلة)، والزر المختار عندو حلقة ذهبية.
- منطق اللعب ما تبدلش: نفس الدفعات (×36 رقم، ×3 دزينة، ×2 خارجي)، نفس الشرائح 10/25/50/100، نفس التسوية فالخادم/التجريبي. التحقق فالمتصفح (محاكاة، بوابة الدخول مخفية محليا للتصوير فقط): لقطة خاملة rou0102real-idle.png (37 جيبا + 37 رقم + كرة على المسار)؛ جولة أولى رهان أحمر 25 → 34 ربح +25 (500→525)؛ جولة ثانية من نفس الجلسة رهان أسود 25 → 31 ربح +25 (525→550)، الكرة استقرت فجيب 31 المتلألئ والخلية 31 تلألات وشريط آخر الأرقام فيه 31 — لقطة rou0102real-settled31.png. السجل (bj_casino_v1) سجل الجولتين بخصم/دفع مرة وحدة لكل جولة.
- الدخول الحقيقي بحساب وتلفون ياسين ما تجربوش هنا؛ الحكم النهائي بتلفونه.

## v7 better-graphics round (2027-01-02) — preview only, code a9aa318e19ea5210820f70c739eaf1c0f8e8c7ae
Base: live f90666e. Branch: preview/games0102-v7better. No live publish, no production SQL, no sound/wallet/price/balance changes. Stakes/payouts unchanged.
Changes: games-model.css v7 layer (felt texture + gold centre ring on dice/blackjack/roulette tables, tile float/glow, slot bulb row ::before); casino-wheel.js rim bulbs in draw(); casino-slot.js coin tray markup; index cache versions real0102v7/allreal0102v7 for changed files only.
Browser simulation on exact sha a9aa318 (login gate hidden locally in-browser only for screenshots, no product change; local/demo balance chain in one fresh browser profile, carried from earlier same-origin rounds):
- wheel PASS sim: 600->575, stake 25 lost (X), history shows X, one record.
- slot PASS sim: 575->560, pair x0.4 returned 10, net -15, tray+bulbs visible.
- dice PASS sim: 560->585, over-7 3+5=8 won +25 net, centre ring visible.
- blackjack PASS sim: 585->560, hit to 26 bust vs dealer 13, -25, emblem ellipse visible.
- bingo PASS sim: 560->605, full line at 34/50 draws, +45 net.
- roulette PASS sim (completed round): 560->585, red bet -> 9, win 50, net +25, history 9. (An earlier spin attempt was interrupted by navigating away mid-spin and is not counted as a completed round.)
- fruitwheel (Bahjawi Table) PASS sim: 585->560, tajine bet 25, orange x5 won, -25, round 1 recorded.
Phone-size screenshots (390x844, headless Chromium, local preview files): grid, wheel, slot, roulette, bj, dice, bingo, fw saved under v7shots/ on the working computer (not committed).
Preview link verified: sha-pinned raw.githack index+css sha256 exactly match git show a9aa318; markers allreal0102v7/real0102v7 present. Main/live remained f90666e throughout (verified after push: origin/main=f90666e).
Real-phone verdict by Yassine still pending; publishing needs his separate approval.

## v8 moving-graphics round (2027-01-02) — preview only, code 979543f
Base: v7 preview a9aa318 on branch preview/games0102-v7better (live/main f90666e unchanged). No live publish, no production SQL, no sound/wallet/price/balance/stake/payout changes.
Change: CSS-only layer appended to css/games-model.css (index version allreal0102v8), all inside @media (prefers-reduced-motion:no-preference), animating only transform/opacity/filter. Zero JS/logic changes. Motion: tile shine sweep + emoji bob staggered; wheel glow/pin sway/core pulse (spinning tick still wins); slot idle bulbs/marquee/reel bob/lever sway/tray coins on win; dice idle rock + shadow breathing (roll still wins); blackjack card flip-in .55s staggered (overrides .28s slide); bingo balls bob staggered (.latest pop still wins); roulette glow + history pop; fruitwheel cloud drift/food bob/medal/pin/HOT pulses; selected chip bob. JS-transformed elements (roulette ball, fruitwheel ring) deliberately not CSS-rotated.
Browser simulation on sha-pinned preview 979543f (login gate hidden locally in-browser only, no credentials/product change; fresh profile balance 500):
- wheel PASS: 500->513, x1.5 win 38 net +13 stake 25. Anim computed: bjWheelGlow/bjPinSway/bjCorePulse.
- slot PASS: 513->613, coffee x3 win 125 net +100 stake 25. Anim: bjReelBob/bjLeverSway, win marquee/bulbs keep faster pulse.
- dice PASS: 613->588, over-7 lost 2+4=6, -25. Anim: bjDieIdle/bjShadowBreathe.
- blackjack PASS: 588->613, stood 17, dealer bust 25, +25. Card anim bjCardFlip/0.55s computed at deal.
- roulette PASS round: red->7 win 50 recorded +25 in history; header/server balance stayed 613 in this offline sim (server credit not reflected; logic untouched by CSS diff).
- bingo PASS round: 50/50 draws no line, -25 (613->588). Ball anim bjBallBob.
- fruitwheel PASS: round 1 honey x5, -25 (588->563). Anim: bjCloudDrift/bjFoodBob/bjMedalPulse/bjFwPinSway/bjHotPulse all computed.
Phone-size screenshots 390x844 headless Chromium local preview copy: grid, wheel, slot, roulette, bj (settled + mid-flip frame), dice, bingo, fw.
Preview verified: sha-pinned raw.githack 979543f index/css sha256 exactly match git show; v8 marker present. origin/main still f90666e after push.
Real-phone verdict by Yassine still pending; publishing needs his separate approval.
