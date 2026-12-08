# Bahjawi Live - game_sessions (trial40)
- Run schema.sql then game_sessions.sql. Do NOT run multiplayer-foundation.sql together (different columns, conflict).
- multiplayer-foundation.sql is lobby-only alternative from Drive (room_id+seat, no Ludo turns/rewards).
- adjust_my_coins(p_delta) allows client-chosen delta - do not treat coins as withdrawable until server-verified.
- Never put LIVEKIT_API_SECRET or service_role in HTML/GitHub.
