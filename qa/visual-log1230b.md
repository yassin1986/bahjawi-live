# Bahjawi Live — visual phase 1230B log (preview only, NOT published)

Date: 30 Dec 2026 (Africa/Casablanca)
Branch: `preview/visual1230b`
Base: `971c47f132f051168d51c3418a375789fc6f27e4` (`preview/comp1230a`, marker comp1230a)
Live untouched: `main` / published site at `75904dba2b548470b218715aa7c1cd15f5e53731`
Marker for this phase: `visual1230b`
Reference image: A2553569 (design reference only; its displayed counts, balances and Google/Facebook/Apple buttons are NOT product facts and were not copied).

## What changed (presentation only)

Files changed in this commit:

- `css/ux-simple.css` (+150 lines): appended one `VISUAL1230B` block at the end.
- `index.html` (3 lines changed):
  - stylesheet query `css/ux-simple.css?v=comp1230a` → `?v=visual1230b`;
  - `#walletPill` gained `data-tab="me"`;
  - `#homeCoinsChip` gained `data-tab="me" role="button" aria-label="المحفظة"`.
- `qa/visual-log1230b.md`: this log.

No JavaScript file was changed. No gift data, price or quantity was changed.

### CSS effects

- Seats (≤900px): avatars forced square (`width = height = min(70px,100%)`, aspect-ratio 1/1) in normal state; keyboard state forced square `min(54px,100%)` for both width and height. Free-seat label is font-size 0 with only the `No.N` counter showing, in both states (fixes the 54×42 ovals and the duplicate faint label seen before). Crown/host badge, moderator shield and speaking mic badge are pinned to the avatar perimeter by `calc(50% - size/2)` offsets. `seatGift` is static in-flow with ellipsis so it cannot cover the neighbouring seat. Short phones (`max-height:700px`, not keyboard-open) use `min(60px,100%)` avatars with matching badge offsets.
- Chat: message bubbles `max-width:84%` with `overflow-wrap:anywhere`; `#chatInput` `min-width:0`; send button fixed `min-width:54px`. Chat placement and send logic unchanged.
- Top bar (≤430px): brand/compaction so the brand text no longer runs under the wide wallet pill; wallet pill and `#walletModeBadge` shrunk and `nowrap`; connection text visually hidden (sr-only) while the status dot and DOM text remain.
- Unified hub: `#hubSheet` becomes a compact 3-column tile grid (title row, three section tiles ≥56px, full-width close). `#toolsSheet` becomes a 2-column grid with full-width close. Opening/closing behaviour and delegation to the original gift/game/tools buttons are unchanged.
- Gift/games sheets: `.gsCard` `max-height:74vh`; gift grid shrinks to content (`flex:0 1 auto`, `max-height:40vh`, scrolls inside) instead of stretching one row across a tall empty card; games body `max-height:54vh`; the duplicate single-item `#roomHubTabs` “الألعاب” repaint button is hidden (the real `gsTop` title/tab remains); gift tabs and quantity buttons get ≥40px/≥36px touch heights.
- حسابي / login: `#bhAuthCard` gold border + shadow + padding (`!important`, because `js/auth.js` injects its own styles at runtime after the stylesheets); brand crown `::before` inline; inputs ≥46px at 16px (no iOS zoom), sign-in ≥48px, mini buttons ≥40px. Me rows ≥48px with 34px gold-ring icon circles. Messages simulation card gets a gold border, rounder bubbles and a ≥44px composer input. Auth remains email/password only — no social-login buttons were added, because none exist in the product.

### Deliberately unchanged

- Seat shape, distribution (default 20, 5 columns × 4 rows), and host choice 5–30 (step 5). No seat logic touched.
- Chat position in the room and the chat send handler.
- Unified hub (`#hubBtn`) and its delegation to the original gift/game/tools handlers; realistic Moroccan gifts with the same names, prices and quantities.
- LiveKit / microphone / sound code. Account backend calls (Supabase Auth email/password, recover, set-new-password). Wallet logic and balances. No SQL was created or applied in this phase. No paid service or new key.
- `main` and the published site: untouched. Nothing in this phase is published live.

## Button audit (visible controls checked against real handlers)

- `#walletPill` and `#homeCoinsChip` previously had no handler in any loaded script (the only click handler lived in unloaded `js/v4.js`). They now carry `data-tab="me"`, so the existing engine `[data-tab]` binding opens the real Me page where the wallet card lives. No wallet logic changed.
- Hub tiles delegate by clicking the original buttons (`giftOpen`, `gameToggle`, `toolsBtn`) — handlers intact. Tools-sheet buttons delegate to the original mic/hand/share/leave-seat handlers.
- `#roomHubTabs` was a duplicate repaint of the same games tab; hidden rather than given a fake function.
- Me rows (`أصدقائي`, `الرسائل والإشعارات`, `محفظتي`, `الموسيقى والإذاعة`, `إعدادات الغرفة`, …) are anchors/buttons to real cards/sections already on the Me page or `data-tab` targets. Messages/follow remain explicitly labelled local simulation.
- Home friend rail: chips/counts are derived in code from live presence (`online()` in `js/social.js`), not a confirmed friend graph; no friend numbers were added in this phase.
- Casino/solo home buttons route to the existing casino tab (`data-tab="casino"`, `TABS` extended by `js/casino-core.js`) and solo handler respectively. Blackjack/Bingo remain labelled local simulation per the comp1230a review; wheel/slot/roulette/dice are server-backed only with a session.
- Admin panel UI remains a labelled local demo (unchanged in this phase).

## Tests actually executed

- `node --check` passed for every `js/*.js` (no JS changed; run to prove no accidental breakage of the tree).
- `git diff --check` passed.
- Multi-session browser harness (`visual1230b-harness.js`, Puppeteer-core + local Chromium, Android Pixel UA, touch viewport) ran **before** (on base 971c47f) and **after** (on this branch) at 360×640, 390×844 and 430×932. Each run: host context creates a room, guest context joins the same room code; 39 screenshots per run.
  - `PAGEERRORS before []` and `PAGEERRORS after []`.
  - Host and guest entered the room at all three sizes in both runs (`HOST-INROOM-OK`, `GUEST-INROOM-OK`); host saw the guest seated; 20 seats in 4 rows; host crown present; `ovfX=0` and `bodyOvfX=0` at every measured step in both runs.
  - Unified hub opened gifts, then games, then tools via the original handlers, exactly one sheet unhidden at a time, before and after.
  - Guest tap on a visibly occupied seat (host) gave only «هذا المقعد مشغول، اختر مقعداً آخر.»; tap on a free seat opened the mic-request sheet and the guest became seated, seen by the host — before and after.
  - Chat: with the simulated keyboard/focus state (`kbOpen=true`, hub hidden), one tap on send delivered the message (`chatHas=true`) at all three sizes — before and after, in simulation only.
  - Before-screenshot defects confirmed by inspection and fixed in the after screenshots: keyboard-state seat ovals (54×42) and duplicate free-seat label; tall stacked hub sheet; stretched gift sheet with a large empty area and cropped prices; duplicate games tab; top-bar brand running under the wallet pill at 360px; auth card unpolished. After screenshots show square seats in keyboard state, perimeter badges, compact hub/tools grids, shrink-to-content gift/games sheets, and a non-overlapping top bar.
  - Moderator badge count was 0 in these harness sessions because no moderator was seated; the badge presentation rules are in place, but a seated-moderator sighting on a real phone is still pending (see below).

## Simulation vs real phone — honest split

- **Executed here:** repo/code inspection, the CSS/HTML edits, `node --check`, `git diff --check`, and the two multi-session browser harness runs above (local Chromium, simulated touch viewports and simulated keyboard/focus). These are simulations, not real-phone tests.
- **Not done / still Yassine's step:** two-real-phone entry and sound audibility; real Android keyboard first-tap send; microphone permission flow; speaking-frame/mic-state truth on a real device; one realistic 10-coin gift send and wallet deduction from this preview on a phone; seated moderator badge sighting; radio audibility/continuity; landscape and desktop layouts; weak-network and background-return behaviour; password recovery end-to-end with a real mailbox (Supabase Redirect Allow-list unchanged — his own dashboard step if a recovery link lands on the wrong URL, per `qa/realphone-test1230A.md`).
- Nothing in this phase is claimed successful on a real phone. Live keyboard verdict for 75904db also remains pending separately.

## Publish readiness (prepared, NOT published)

State: **ready for Yassine's review of the preview — not published, and not to be published from this log alone.**

Before any live publish, all of these must hold:

1. Yassine tests this preview on his real phone(s) (checklist in `qa/realphone-test1230A.md`, plus the visual points above: square seats with the real keyboard open, badges, compact hub, top bar at his phone width) and gives a separate publish approval.
2. The full diff since live `75904db` is presented and verified as one chain (this branch is **not** a one-commit child of live): `ddca41f → f300ed6 → f534a13 → 971c47f →` this visual commit. Changed files vs live, simulation results and the unproven real-phone items must be shown with the publish request.
3. No production SQL, no Supabase redirect change, and no LiveKit/sound change are bundled into a visual publish unless separately approved and evidenced.
4. After an approved publish: verify the live site serves the new files (marker check on live CSS/HTML), keep this preview commit as the rollback reference, and record the new live SHA here/in the release log.

Rollback for this phase: do not merge `preview/visual1230b`; or revert this commit to return exactly to `971c47f`, whose pinned preview remains valid:
`https://rawcdn.githack.com/yassin1986/bahjawi-live/971c47f132f051168d51c3418a375789fc6f27e4/index.html`
Full chain rollback points: live `75904db` (rollback reference `3fadfdc` for the published keyboard fix), previews `ddca41f`, `f300ed6`, `f534a13`, `971c47f`, then this visual commit.
