Bahjawi Live — trial45: games rebuild (2026-12-09)
=================================================
Main build: trial45.html (single file, same as trial44 + rebuilt games section)
Live (unchanged): index.html on main = trial44. Do NOT publish trial45 until Yassine says "انشر".

What changed in trial45 (games section only, voice/chat/seats/gifts/friends/coins/Supabase/LiveKit preserved):
- New hub: 9 games, one card each, unified size/color/icon, 4 categories (ذكاء، حظ، ألواح، مزرعة) with filter tabs.
  quiz, mpquiz, dice, slots, roulette, ludo, mpludo, snakes, farm.
- Each card opens its own game room modal: players present (presence/live count), connection status, invite + copy-room-code + go-to-chat buttons.
- Results stored locally (bahjawi.gameStats.v1) and shown under the hub (plays/wins/last).
- Sound on open + win jingle via existing WebAudio (mute toggle in hub). No audio files.
- Removed from hub: recharge (fake coin packs), slotTab duplicates, goGifts/goFriends/goDMs inside games card. No game engine deleted; all open their real engines.
- Ludo solo opponents labeled "(كمبيوتر)" = AI, not fake humans. Multiplayer quiz/ludo need a real 2nd person in the room (LiveKit) — else they show the waiting message instead of a fake game.
- Daily bonus button calls Supabase RPC claim_daily_bonus (+50/24h, server-side). Needs the RPC active in Supabase.
- Moroccan modern look: green #0a6b4a / red #c8323e / gold #e9bd58 / cream, responsive 2-col cards on phone.

Not rebuilt in this pass: modular js/app.js + css/styles.css (older than single-file). trial45.html is the deliverable; keep it as-is for testing.
Test checklist: open trial45.html, enter room, open each of 9 cards, play one round each, test filter tabs, mute, bonus (logged-in), invite/copy buttons. Then test mpquiz/mpludo with 2 phones.
