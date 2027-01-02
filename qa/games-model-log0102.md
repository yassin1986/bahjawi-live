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
