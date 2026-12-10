Bahjawi Live — trial57 (preview only)
======================================
Comprehensive fix on top of trial56. Moroccan identity, design and all
features preserved. Main site is UNCHANGED until Yassine says «انشر».

Backup kept before edits: trial56-backup-keep.html (and /tmp/trial56-backup.html).

What was fixed in trial57.html
- JS: global error handler + visible toast (no more silent stops); node --check clean.
- Coins: single server deduction per action (queued sync, rollback on error);
  no more triple-write (local + adjust_my_coins + adjust_coins + profiles update).
  Recharge is local demo only and never synced as real coins.
- Gifts: real receiver picker (from live presence), no self-gifts, server RPC
  send_gift (rose/tea/crown). Gift log now reads gift_transactions (was: gifts).
- Mic: locked on room entry; request -> host approve/deny by stable user id;
  60s request timeout; clear permission errors (NotAllowedError etc.).
- Chat: fixed broken token fetch (was POST /auth/v1/signup with empty body);
  now uses the real Supabase session. Messages carry user_id. Realtime
  postgres_changes subscription + 5s poll fallback. Cloud errors visible.
- Presence: counts distinct users (not channel keys); 30s re-track heartbeat.
- Voice notes: chunk reassembly capped (300 chunks) against runaway packets.
- Dice: double-click guard (no double bets). Ad banner deferred 4s.
- Speed: preconnect to CDNs.

Server SQL (needs Yassine to run in Supabase SQL Editor):
- trial57-server-fixes.sql — hardens room_messages RLS + Realtime publication.

NOT tested here / still needs Yassine (two phones):
- Real voice (LiveKit) between 2 devices, mic approve flow end-to-end,
  gift delivery animation on the receiver's phone, realtime chat latency.
- Local-only games (farm, solo ludo, snakes, hub +15) still settle locally;
  a settle_local_game RPC is needed server-side (see SQL file note 5).
- Gifts lion/heart/car need a server price table (schema.sql only has
  rose/tea/crown/rocket) — buttons now say so instead of failing silently.
