# Bahjawi Live — login gate logingate1230c (preview only)

Base: `fbbef97` on `preview/visual1230b`. New branch: `preview/logingate1230c`.
Live `main` untouched (verified by ls-remote before/after). No production SQL.
No LiveKit/sound change. No account-backend, database, wallet or gift-data change.

## Request applied
From Yassine (C5785-T1908.M1, confirmed again as new-entrant gate): people who enter
new / unregistered see the sign-in page alone first — no friends, no tabs, no
Bahjawi content — and only after the existing account session succeeds does
Bahjawi and the tabs appear.

## What changed
- `index.html`: `<section id="bhGate">` (crown + `#bhGateSlot` + one Fusha note)
  as the first body element; tiny head script adds `bh-gated` to `<html>` before
  first paint so there is no Bahjawi flash; css query `logingate1230c`;
  auth.js query `authlogingate1230c`.
- `js/auth.js`: gate helpers `setGate`/`placeCard`. The existing auth card is
  built into `#bhGateSlot` while signed out / recovering / verifying; when the
  existing session paints signed-in, the same card moves back to `#bhAuthSlot`
  in «حسابي» and the gate unlocks. Sign-out, session-expired (401 on verify)
  and set-new-password completion lock the gate again via `paintSignedOut`.
  Sign-in, sign-up, password-recovery and set-new-password flows themselves
  are unchanged; the backend calls are untouched.
- `css/ux-simple.css`: `logingate1230c` block — while `bh-gated`, `#topbar`,
  `#app` and `.navbar` are hidden and the gate is the only visible surface;
  gold-bordered card, 46px+ inputs, full-width sign-in button.

## Honest behavior note
This is a real behavior change in this preview, as requested: before this
commit a visitor without an email session could browse Bahjawi as a guest;
now they see only the login gate until an existing-system session succeeds.
Engine guest identity, rooms, chat and wallet logic after unlocking are
unchanged. Recovery-token links open the gate on the recover pane (locked).

## Simulation evidence (browser only, not a real phone)
Harness: `/home/user/workspace/logingate1230c-harness.js`, logs
`logingate1230c-before.log` / `logingate1230c-after.log`, shots in
`logingate1230c-before-shots/` and `logingate1230c-after-shots/`.
PAGEERRORS [] in both runs.

Before (`fbbef97`, no session, 360x640 / 390x844 / 430x932): `gated=false`,
topbar/app/navbar/home all visible, auth card hidden inside «حسابي».

After, no session (all three sizes): `gated=true`, gate visible,
topbar/app/navbar/home hidden, card in `#bhGateSlot`, signed-out pane with
email/password, «دخول», recovery button and sign-up toggle visible, ovfX=0.
Toggle to sign-up changed the button to «سجّل جديد». The recovery button was
present; clicking it with an empty email was executed but its validation text
was cleared by the following toggle click in the same harness step, so that
message was not captured — the validation code path is unchanged.

After, simulated session: a clearly fake test session was seeded in
localStorage by the harness only (`test@example.com`, fake uid) and the
harness intercepted `GET /auth/v1/user` with a 200 for that fake user. This
is simulation plumbing, not app code and not a real sign-in. Result:
`gated=false`, home/topbar/navbar visible, card back in `#bhAuthSlot`,
signed-in pane with the fake uid visible in «حسابي» (390x844 and 360x640).
Tapping «خروج» re-locked the gate and returned the card to `#bhGateSlot`.

## Not proven / remaining
- Real sign-in with a real account on a real phone (Yassine's step; no
  password/code was requested or used in chat).
- Password-recovery mail end-to-end with a real mailbox; Supabase Redirect
  Allow-list unchanged by us.
- Room entry/sound after unlock was previously simulated on `fbbef97`; this
  commit only moves/hides UI around the existing session, but a real-phone
  verdict on this exact preview is still Yassine's.
- No publish to live. Publish-everything decision stays with Yassine after
  his real-phone verdict on the full chain.

## Rollback
Do not merge `preview/logingate1230c`, or revert this commit to return to
`fbbef97` (its pinned link remains valid). Chain:
`75904db (live) <- ddca41f <- f300ed6 <- f534a13 <- 971c47f <- fbbef97 <- logingate1230c`.
