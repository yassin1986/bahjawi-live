# Trial40 - Bahjawi Live
Base: trial39 (mp-games, real multiplayer Ludo/Quiz via game_sessions RPC) + Drive CSS identity refresh.
Changes vs trial39:
- Title/description/theme: "بهجاوي لايف 🇲🇦 | لمّة مغربية بالصوت واللعب", theme #075c3b
- Full Moroccan green/red/gold CSS (hero, cards, tabs, buttons, gold borders, pattern)
- Kept: mpBox, لودو جماعي, كويز جماعي, bot disclosure, LiveKit + Supabase wiring
Drive comparison:
- Drive index.html = main a8f71f1 + identity CSS only, NO multiplayer UI, only lobby SQL. trial40 superset.
- Drive DEVELOPMENT-STATUS security note kept in repo + DATABASE-NOTES.md
- Do NOT run both game_sessions.sql and multiplayer-foundation.sql - columns conflict. Use game_sessions.sql.
