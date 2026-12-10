-- Bahjawi Live — trial57 server fixes (preview only; main stays unchanged until Yassine runs this)
-- Run in: Supabase Dashboard > SQL Editor. Then keep Anonymous sign-ins ON and Realtime ON.

-- 1) room_messages: bind inserts to the authenticated user (stops impersonation / spam as someone else)
drop policy if exists "room_messages insert" on public.room_messages;
create policy "room_messages insert" on public.room_messages
  for insert to authenticated
  with check (user_id = auth.uid());

-- 2) keep room chat readable (trial57 loads the last 50 messages per room)
drop policy if exists "room_messages read" on public.room_messages;
create policy "room_messages read" on public.room_messages
  for select using (true);

-- 3) Realtime publication for instant chat (trial57 subscribes with postgres_changes)
do $$ begin
  alter publication supabase_realtime add table public.room_messages;
exception when duplicate_object then null;
end $$;

-- 4) Coins: trial57 client uses send_gift / play_instant_game / claim_daily_bonus only.
--    If the deployed project still has the old any-delta helpers, drop them (cheat vector):
-- drop function if exists public.adjust_my_coins(int, int);
-- drop function if exists public.adjust_coins(int, int);
-- After dropping, trial57 probes once, detects the missing function and runs coins in honest
-- local-only mode with a visible notice (no silent failures, no double deduction).

-- 5) NOT done server-side yet (see report): local-only games (farm, solo ludo, snakes,
--    hub +15 wins) still settle as local deltas. A settle_local_game(p_game, p_bet, p_win)
--    RPC is needed before those balances can be trusted as real.
