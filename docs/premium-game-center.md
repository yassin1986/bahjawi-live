# BAHJAWI LIVE — Moroccan Premium Game Center (Preview plan)

Status: preview branch `preview-room-ui-t887` only. Live `main` untouched.
Nothing here is published. Virtual coins only. No wallet/DB/permission changes.

## Analysis of the current system (from the actual files, head 3bf00e8)

- Solo games (8, canvas 400x500, `js/solo-core.js`): escape, fruit (a);
  colors (match-3 swap/cascade, 7x8), parking (b); bubbles (bubble shooter),
  treasure (maze + key/door/guard) (c); basket, kingdom (tower defence) (d).
  Framework: registry/order, `localStorage bj_solo_v1` best+level per game,
  WebAudio sfx + optional music, overlay with pause/restart/sound/music/back,
  `?solo=<id>` deep link, no coins, no room, no second player.
- Casino games (6, `js/casino-core.js` + `bj_casino_v1` history):
  wheel, slot, roulette, blackjack, dice, bingo. Unified coin balance
  (`bh_coins_v1` shared with rooms/gifts). Free-trial (demo) mode exists.
  Server games (wheel/slot/roulette/dice) settle via `casino_play` RPC with
  idempotency keys; blackjack/bingo stay local demo. Server failure = error
  message, no charge, no silent local fallback (Phase 1 rule).
  Server `casino_play` accepts ONLY wheel/slot/roulette/dice, bet 1..100,
  known paytables. Any brand-new server-settled game needs a separate SQL
  decision — not done in this round.
- In-room group games (7): xo, quiz, dom, draw, ludo, hc, sp
  (`APP_GAMES` in shell.js, engine in engine.js, picker in social.js).
  Real sync via room presence; spectator layout fixed in T915.
- Gaps for a premium center: no global leaderboards/achievements backend
  (only local best/history), no accounts-based progression, slot variety is
  presentation-level (same server math), group versions of new games would
  need engine work + two-profile sync proof per game.

## Pilots implemented this round (actually playable, tested)

1. كنوز مراكش (solo adventure) — new maze game on the solo framework with
   Moroccan themes per level and verified historical notes
   (Marrakech founded 1070 by the Almoravids; medina UNESCO-listed 1985;
   El Badi Palace begun 1578 under Ahmad al-Mansur; Koutoubia, Almohad era).
   Key → arched door → treasure chest; coins; guard from level 2; 3 lives.
2. تحدي الزليج (solo pattern puzzle) — original canvas zellij motifs
   (8-point star, diamond, cross, four-point star, hexagon). Swap any two
   tiles until the board matches the target pattern; correct cells marked ✓.
3. Super Slot 777 (casino) — original golden-777 presentation (🍒🍋🔔⭐💎7️⃣)
   reusing the existing server "slot" contract exactly (same weighted bag,
   paytable ×5…×40, stakes 10–100, idempotency, no silent local fallback).

## Phased plan for all 21 named games (grouped by reusable mechanic)

How each phase ships: preview branch only → play-tested → Yassine real-phone
test → separate «انشر» decision. No DB/SQL change without his approval.

### Phase 1 (this round) — 3 pilots above. ✅ preview

### Phase 2 — match-3 family (reuse the `colors` swap/cascade engine)
- DJ Live Match 3 — music-stage reskin (tiles = instruments/notes, WebAudio
  arpeggio sfx). Solo first; group version later only with sync proof.
- Yummy Match — food reskin (tajine, msemen, chebakia shapes drawn originally).
- Delicious — dessert/café reskin of the same engine.
Each is a presentation+theme variant of one proven engine; levels/targets tuned per theme.

### Phase 3 — Moroccan solo family (reuse maze / quiz / runner engines)
- سر القصبة — maze variant of كنوز مراكش with kasbah theme (Aït Benhaddou-type
  rammed-earth architecture; verify every fact before shipping).
- فرسان المرابطين — adventure variant: maze/runner with Almoravid cavalry
  theme (11th-century empire; Sahara crossing routes — verify facts).
- قافلة الصحراء — runner variant of the `escape` engine (caravan crossing,
  wells/oases checkpoints — verify facts).
- سوق البهجة — trading mini-game (buy/sell goods between cities with price
  movement; virtual coins stay local-score only unless server contract decided).
- أمثال وحجايات مغربية — quiz engine solo mode (proverbs completion + explanations).
- تحدي الدارجة المغربية — quiz engine solo mode (Darija vocabulary/meanings).
- رحلة المدن المغربية — quiz/map journey (city landmarks; verify each fact).
- لغز السلطان — logic/riddle puzzle (deduction board; original riddles or
  public-domain style, no copied collections verbatim).

### Phase 4 — global chance family (existing server contracts only)
- Fortune Slot / Lava Slot / Jackpot Super — slot-engine reskins on the same
  server "slot" contract (distinct original themes; same math until/unless
  Yassine approves a separate server paytable migration).
- Treasure Box / Golden Egg — reveal/pick mini-games. Solo free version first
  (no coins); coin version needs its own server-contract decision.
- Greedy Lion — risk-ladder choice game; solo free first, coin version needs
  a server-contract decision (choice-based, not covered by current RPC games).
- Ludo Guess — dice-guessing; investigate reuse of server "dice" contract
  (choice format) before any coin mode; solo free dice-guess can ship earlier.

### Phase 5 — group/sync + progression (only after solo proofs)
- In-room versions of quiz/match games using the existing room engine,
  each proven between two real profiles before being called multiplayer.
- Levels/achievements: extend local solo best/level store first;
  global leaderboards need a DB design + Yassine approval (separate SQL).

## Hard rules kept in every phase
Original or licensed assets only (never copy competitor art/designs);
virtual coins only, no wagering/cash-out; wallet tamper-protection stays
server-side via existing RPCs; preview branch only until tested + approved.
