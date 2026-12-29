# Bahjawi Live — comprehensive inventory (comp1229j, 29 Dec 2026)

Base: preview f300ed6 (orghub1229i) on branch preview/comp1229j.
Live main unchanged: 75904db. No production SQL applied. No sound/LiveKit change.
Labels: complete-in-code / incomplete / simulation / broken / needs real-phone test.
"Complete" means the code path exists and was checked in code or simulation;
real-phone verdicts remain Yassine's.

## Classified inventory

| Area | Classification | Evidence |
|---|---|---|
| Moroccan identity / purple-gold room design | complete-in-code, needs real-phone test | css/ux-simple.css, css/base.css; seats unchanged by this phase |
| Fusha app writing | incomplete (converted: auth card, admin warning; legacy game strings in casino/solo still mix Darija) | js/auth.js, js/admin.js changed in comp1229j; js/casino-*.js strings pending |
| Login / signup / session | complete-in-code, needs real-phone test (email confirm flow) | js/auth.js signIn/signUp/refresh/verify via Supabase Auth REST; js/wallet-server.js email session |
| Password recovery | fixed in comp1229j (was missing), needs email test | js/auth.js recover() -> POST /auth/v1/recover, setNewPassword() -> PUT /auth/v1/user; redirect allow-list in Supabase dashboard NOT changed by us |
| Home rooms, search, categories | complete-in-code, needs real-phone test (live counts) | js/social.js refreshAll + homeSearch input handler; categories chat/meet/music/night/quiz; counts from Realtime lobby |
| Bottom navigation (5 fixed) | complete-in-code | js/shell.js goTab/paintNav; index.html nav |
| Room create/join/manage | complete-in-code, needs two-phone test | js/shell.js doCreateRoom/doJoinByCode; js/engine.js room net |
| Seats 5-30 host choice | fixed in comp1229j (was 20/30 toggle only), simulation-verified only | js/engine.js seatLimitOf clamp 5..30 default 20; seatCountBtn cycles +5 |
| Host crown / moderators / speakers | incomplete-needs-test | host seat auto-seat in js/social.js autoSeat; moderator display partial |
| Mic request queue, accept/reject, mute | complete-in-code, needs real-phone test | js/engine.js seatReq/seatAns, mic policy; seat tap fix in f300ed6 (simulation) |
| Move member between seats | incomplete (kick exists hostSeatClear; explicit move not found in code search) | js/engine.js shKick |
| Kick / vacate seat | complete-in-code | js/engine.js hostSeatClear, kickedIds |
| Duplicate seat occupation prevention | complete-in-code (host arbitrates) | js/engine.js seatIsGhost, host seatReq handling |
| Unified hub gifts/games/tools | complete in preview (simulation), improved comp1229j | #hubBtn/#hubSheet delegation; Escape close, aria-expanded, kbOpen hide added |
| Gifts realistic catalog | complete-in-code, needs real-phone send test | same names/prices/quantities carried from f300ed6; js/engine.js gifts + js/social.js gift sheet |
| Wallet server mode | complete-in-code, needs real-phone test | js/wallet-server.js sendGift/casinoPlay/claimDaily/my_ledger RPCs; local demo mode labelled when no server session |
| Daily reward | complete-in-code | wallet-server claimDaily with streak table nextRewardFor |
| Profile photo/name/id | complete-in-code | Me tab in index.html + js/features.js |
| Level/XP/badges | simulation/local only (labelled on device) | js/features.js points/levels stored on this device |
| Friends list (in-room/lobby) | complete-in-code for online lobby people | js/social.js paintFriends from lobby presence |
| Private messages + follow | SIMULATION only (orgsim1229e), draft SQL not applied | js/shell.js SIM_PEOPLE_1229E localStorage; database/social-follow-messages-DRAFT1229E.sql header: REVIEW ONLY |
| Room games (XO/quiz/domino/draw/ludo/hc/sp) | complete-in-code, needs two-phone test | APP_GAMES in js/shell.js; engine room games broadcast |
| Solo games (8) | complete-in-code (simulation tested previously) | js/solo-core.js + solo-games-a..d |
| Casino games | wheel/slot/roulette/dice server-settled; blackjack/bingo local demo (labelled) | js/casino-core.js serverNote; js/wallet-server.js casinoPlay |
| Radio stations | streams verified HTTP 200 by curl HEAD on 29 Dec 2026; playback needs real-phone test | APP_RADIOS 6 URLs in js/shell.js; radios live in Me settings per organisation |
| Admin panel | simulation/local demo + server role check attempt; not fully server-enforced in UI | js/admin.js localStorage demo warning (converted to Fusha in comp1229j); admin_my_role RPC attempt |
| Phone quality / overflow | needs test each round | base.css overflow-x hidden; comp1229j simulation at 390px in harness log |

## Priority order (dependencies first)

1. Real-phone verdicts on already-published/preview items (keyboard send live, seat tap + hub preview f300ed6) — blocks any publish.
2. Password recovery email test (needs Supabase redirect allow-list check by owner in dashboard; we changed no settings).
3. Fusha conversion remainder (casino/solo/engine legacy strings).
4. Seat move between seats + moderator distinctions.
5. Server-connected messages/follow (draft SQL exists; needs separate approval before any production application).
6. Admin panel server enforcement review.

## comp1229j changes (this phase, preview only)

- js/auth.js: password recovery (request link + set new password from recovery redirect), Fusha auth texts, neutral recovery reply.
- js/shell.js: hub Escape close + aria-expanded sync.
- css/ux-simple.css: hub sheet hidden while keyboard open.
- js/admin.js: Fusha admin warning without technical filenames.
- js/engine.js: host seat-count choice extended 20/30 toggle -> 5..30 step 5 (default stays 20).
- index.html: cache-bust versions comp1229j for changed assets.
Unchanged: live main, production SQL, LiveKit sound, wallet/login backends, seats shape/default 20, chat placement, realistic gifts, radio placement in Me settings.
