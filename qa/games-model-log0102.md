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
