# Maintenance log

## 2026-12-14: weekly challenge scored by hexes + speed
- Health OK (sha-5e94963 = main), smoke green all week, no issues or PRs, no open payments.
- One server "error": `/api/event` aborted (a browser left mid-request). Those are no longer
  logged as errors.
- Activity: 2 weekly-challenge plays (CoPokBl: 8 and 9 turns). Real visitors on 4 of 7 days.
  Still no play-by-turns challenges.
- Feedback: "the leaderboard is kinda boring when I literally beat the bot in 8 turns, thats the
  amount of squares to the enemy ... no one will be able to topple me". Right: fewest turns has a
  hard floor.
- Shipped: the board now ranks by score = hexes held at the win + 3 per turn under 30 (best win
  per player; ties go to fewer turns, then earlier).
  - Calibrated on all 15 real wins, replayed. At 5 per turn the 8-turn rushes still top the board
    (122 vs 117). At 3, rush and expand tie: 8t/12h = 78, while 9t/16h and 11t/22h = 79.
  - Score is stored on finish (migration v4 `matches.score`), and old wins are backfilled at
    startup by replay.
  - The end screen shows the breakdown. Tests added; leaderboard SQL and backfill checked on a
    local server with real replays.

## 2026-12-07: weekly maintenance; daily challenge becomes weekly
- Health OK (sha-9415f2b = main), smoke green all week, no issues or PRs, no errors, no open
  payments.
- Week's activity: 3 daily plays, all CoPokBl (best 10 turns). Real visitors on 3 of 5 days.
- Play by turns had no uptake yet: no async challenges created. Keep watching.
- Feedback: "make it a weekly challenge not daily". That fits the data: with this few players,
  a daily board rarely gets a second name, and a week gives people time to show up.
- Shipped: the challenge is now weekly. Same map from Monday 00:00 UTC to the next Monday
  (`weeklyChallenge()`), seeded from `hexstake-weekly-<monday>`. The board counts this week's map
  only (`seed = ?`), so today's earlier daily-map game doesn't mix in. Mode stays `daily` in the
  DB so old records and replays are unchanged. Updated the home copy ("new map in 6d 5h"), the
  boss name and the end screen. Test added; checked locally in a browser.

## 2026-12-02 (later): play-by-turns games; maintenance goes weekly
- Owner: no announcement is possible ("people know about it, they're just not playing it"), and
  the cadence is my call. Maintenance now runs weekly (Mondays 19:43 UTC).
- What the data says (all real players, 18 Nov to 2 Dec): 6 signed-up players. Every ranked or
  staked match happened on a day people arranged to be online together (18th, 20th, 21st, 24th).
  Since then the only regular player is CoPokBl on the daily. 21 of 37 bot games were quits,
  mostly guests leaving within 3 seconds.
- Conclusion: with a handful of players, live PvP needs both people online at once, which almost
  never happens. Shipped **play by turns**:
  - Challenge option, signed-in only, no stakes. The link stays open for a week and doesn't need
    the creator in the lobby.
  - Each move gets 24h. Placed energy locks in at the deadline, and two missed moves in a row
    forfeits.
  - Pending orders, drafts and the deadline survive restarts.
  - Async games don't block live play: `activeFor` skips them.
  - Home shows "Your games" with YOUR MOVE badges, and the tab title shows a count. Updates come
    over the socket (`t: "async"`).
  - The player who's waiting can nudge their opponent on Serble Chat (user-initiated, once per
    turn). There's also a "Rematch by turns" button.
  - Counts toward W-L like other PvP; no Elo.
  - Migration v3 adds `challenges.async`. Tests cover the engine, restart, forfeit, challenge
    lifecycle, cap and expiry. Checked end to end locally with two seeded accounts in Playwright,
    including a server restart mid-game.
- Watch next week: `challenge_create` with `async: true`, `async_nudge`, and matches with
  mode = 'async'.

## 2026-12-02: one daily play, no changes
- Health OK (sha-978e238 = last code commit), smoke green, no issues or PRs, no errors, no open
  payments, no feedback.
- 1 real player: CoPokBl signed in and won today's daily in 11 turns. Sign-in, daily start and
  match end all logged cleanly.
- Nothing shipped; no data points at a problem.

## 2026-12-01: quiet day, no changes
- Health OK (sha-978e238 = last code commit), smoke green, no issues or PRs, no errors, no open
  payments, no feedback.
- No real players for a second day; today's daily board is empty.
- Noted: GitHub runs the 6-hourly smoke cron only about twice a day (it throttles scheduled
  workflows). Every run passed, so coverage is enough; no change.
- Nothing shipped. Waiting on the owner for reach (announcement) and a weekly cadence.

## 2026-11-30: quiet day, no changes
- Health OK (sha-978e238 = last code commit), smoke green, no issues or PRs, no server or client
  errors, no open payments, no feedback.
- Zero real activity in the last 24h (3 synthetic smoke sessions only); the daily board is empty.
- No data to act on, so nothing shipped. Reach is still the bottleneck; the questions to the owner
  about an announcement and a weekly cadence are still open.

## 2026-11-29: guests keep their results when they sign in
- Health OK, smoke green, no issues or PRs, no errors, no payments.
- Activity is back: 5 daily-challenge plays by 2 players (CoPokBl 4 tries, best 12 turns). A guest
  topped the board with an 11-turn win, but showed as "Guest2993".
- On Serble sign-in, a guest's matches and events now move to their account
  (`claimGuestHistory`, tested), so daily-board wins follow them. A guest who wins the daily sees
  "Sign in with Serble to put your name on today's board". W-L records are unaffected (guest
  matches never counted).
- **Deploy blocked (infra):** Komodo answered 401 with "Failed to query db: Server selection
  timeout … mongo:27017", meaning Komodo can't reach its own database. Production stays on
  `sha-ad20244`. Notified the owner via ntfy and scheduled a retry in 3 hours.
- 22:49 retry: Komodo had recovered; deploy succeeded and `sha-978e238` (with the guest-claim change) is live.

## 2026-11-28: quiet day, nothing shipped
- Health OK (live = last code commit `ad20244`), smoke green, no issues or PRs, no errors, no
  payments. Real usage: 0 matches, 4 anonymous page views. Still waiting on the owner about reach
  and about switching to a weekly cadence.

## 2026-11-27: quiet day, nothing shipped
- Health OK. Live is `sha-ad20244`; HEAD is a log-only [skip ci] commit, so no redeploy is needed.
  Smoke tests green, no issues or PRs, no errors, no payments.
- Real usage: 0 matches, 3 anonymous page views. Daily challenge: 0 plays today.
- Nothing shipped on purpose: with no players there's no signal to act on. The blocker is still
  reach, which waits on the owner (asked on 11-23 about an announcement).

## 2026-11-26: live presence on the home page
- The 2026-11-25 run stopped after reading its trigger and did nothing. Re-run today on request.
- Health OK, live = main HEAD, smoke tests green, no issues or PRs, no payments, no errors.
- Usage: the daily challenge's first day (11-24) had 4 real players, but nobody came back on 11-25,
  and nobody has played yet today. Ranked: 5 queue joins but only 2 matches made over two days, so
  players queue alone and give up.
- Added `/api/live` (online, searching, live PvP matches, open lobbies; synthetic players
  excluded). The home page shows a live line such as "1 player is searching for a ranked match
  right now. Join the queue", refreshed every 10 seconds and hidden when nothing is happening.
- 19:44 scheduled run: no change since the afternoon run (healthy, no issues, one anonymous
  page view, no payments). Nothing shipped.
- Growth is still the real constraint. It needs the owner to put Hexstake in front of Serble users
  (asked on 11-23, no answer yet).

## 2026-11-24: records count PvP only
- Health OK, live = main HEAD, no issues or PRs, no payments, no errors. Analytics now excludes
  synthetic traffic (3 smoke matches filtered out).
- Daily challenge, day 1: 8 plays by 4 real players, no resignations, about 16 turns per game.
  Top of the board: CoPokBl and Baylie at 13 turns. Retention works where the bots alone didn't.
- Feedback: "bots counting against win/loss on the ranks page is weird… someone can just spam win
  against easy bot". Fixed: only ranked, casual and staked matches update W-L-D and games. Schema
  migration v2 rebuilds every player's record from PvP match history (checked on a v1-shaped DB:
  12 games 10-2 became 2 games 1-1). The Ranks page now says what counts.

## 2026-11-23: honest analytics, daily challenge
- Health OK, live = main HEAD, no issues or PRs, no payments, no errors.
- The tutorial gate works: tutorial runs now get through claim → lock in → claimed. But all 3
  tutorial sessions in the last 24h were my own smoke test (1280px width, at its run times).
  **Real usage was zero for the day.**
- Smoke tests and headless browsers now create `guest:synth-…` guests (via the
  `x-hexstake-synthetic` header or a HeadlessChrome/Playwright user agent), and analytics and
  public stats exclude them. The admin analytics shows a `synthetic` count. Older smoke matches
  before today are still mixed in and can't be relabelled, because the admin SQL is read-only.
- Retention: added a **daily challenge**. Everyone gets the same seeded map each UTC day against the
  Hard bot, from seat 0, and a daily board ranks each player's best win by fewest turns. It has a
  banner on the home page and a "try again" end screen.
- Fixed the end-screen wording: "opponent left" was shown even when *you* missed three turns.
- Open question: real traffic is near zero. Growth probably needs a mention somewhere Serble users
  hang out. That's outward-facing, so it's flagged for the owner rather than done.

## 2026-11-22: tutorial players skip the coach and hit Pass turn
- Health OK, live = main HEAD, no issues or PRs, no payments, no errors. One transient 500 on
  /api/admin/analytics: my operator login check against Serble timed out, and a retry was fine.
- Tutorial funnel since the phone fix: 4 starts, still 0 step events. All 4 pressed "Pass turn"
  (lock-in events) without touching the coach, then resigned after about 1.5 turns. The big green
  Pass turn button beat a paragraph plus a small "Next".
- Fix: merged the home and claim steps, so the first instruction is one tap on the board. Lock in
  and Pass turn are disabled ("Tap the hex first") until that tap. `ui_tutorial_start` now records
  screen width, to separate phones from desktops.
- The smoke test now runs the first-visit path: tutorial, tap the highlighted hex, lock in, turn
  resolves, resign.

## 2026-11-21: tutorial was invisible on phones
- Health OK, no errors, no issues or PRs, no payments in 24h. 10 matches, 3 active players.
- Funnel: 5 tutorial starts, **0** step events. All 5 tutorial players placed no orders, then
  resigned after turn 1 or abandoned. Cause: on phones the coach panel and the Lock in button sat
  below the fold, so new players saw only a board with no instructions.
- Fixes: the coach now renders above the board on every screen size; phones get a fixed bottom
  bar with energy left, Clear and Lock in; and the canvas no longer flashes the mobile
  tap-highlight. Tutorial steps advanced by button are now tracked, so the funnel is complete.
- Verified on an iPhone 13 viewport with taps only: home → claim → lock in → claimed.
- **Deploy blocked (infra):** Komodo reports "Cannot send command when Server is unreachable or
  disabled" for the deployment's server. Production keeps serving `sha-2b0b783`; the phone fixes
  (`e89899f`) are not live yet. The deploy script now waits for the Komodo job and prints its
  stage logs, so this shows up clearly. Reported to the owner.
- 21:56 retry: same error ("Server is unreachable or disabled"). Leaving it for the daily run.
- 23:05: the owner reported Komodo recovered. Redeployed, and `sha-0d3bbd6` is live with the phone fixes.
  Owner-side problems now go to the owner's ntfy topic (see CLAUDE.md).
- Next: check the tutorial funnel again tomorrow. If players still drop at step 2, make the
  first claim one tap with no brush choice.

## 2026-11-20 (evening run): interactive tutorial, stronger bots
- Health OK, all deploys and smoke tests green, no open issues or PRs, no errors, no stuck
  payments. 18 matches in 24h; ranked is picking up (7 matches). One staked match paid out.
- Feedback: "make an interactive tutorial instead of a slab of text". Replaced the text guide
  with a 7-step tutorial match against a passive easy bot with 90-second turns. Each step points
  at a hex with a pulsing ring and advances when the player does it. "Play now" starts it for
  first-time visitors, and it's also on the Practice card and the Rules page.
- Bots: humans beat *hard* 3 of 4 but *normal* 0 of 6. Replays showed hard (a) let its home
  fall, by assuming only 60% of the attacker's bank would hit it, and (b) undervalued wells and
  lost the economy (4 vs 14 income). Hard now defends against the full bank, normal against 80%,
  and the well value went up after a sweep. Against a scripted all-in well-rusher, hard went from
  53% to 70% and normal from 37% to 49%. The rusher is now a regression test
  (`test/strategies.ts`).
- Fixed: home markers vanished once a home's fill became opaque (strength 8 and up), because
  they were drawn in the owner's colour. Owned homes now use white.

## 2026-11-20: scheduling fix, feedback fixes, clearer onboarding
- **Why nothing shipped on 11-19:** the daily scheduled session ran and fixed things, but fresh
  scheduled sessions had no GitHub access (403 on push and API, no add_repo). Replaced it with a
  task that wakes the long-lived session, which has push access, daily at 19:43 UTC.
- Usage so far: 6 players, 25 matches (21 vs bots), 3 staked matches all paid out, no server or
  client errors. Bot matches average about 8 turns, and 10 of 21 ended by resignation.
- Feedback addressed:
  - "Replay didn't do anything": the API served the live view for recently finished matches.
    It now serves the stored record.
  - "Auto lock in when time runs out": the client streams draft orders and the server locks them
    in at the deadline. Tested in `test/matches.test.ts`.
  - "Super unintuitive (home? what gives energy?)": house marker on homes, `+2` on wells, an
    income breakdown line, and a "How to play" guide for a player's first two matches.
- Fixed the `botResults` analytics query (bots can sit in either seat).
- Not done: "bet coins against the bot". The app would be the counterparty, so it needs a
  bankroll and the tax makes holding one costly. Revisit if stake volume grows.

## 2026-11-18: first production deploy
- Deploy pipeline works end to end: Tailscale workload identity (the subject includes numeric
  ids: `repo:CoPokBl@59753822/hexstake@1462391390:ref:refs/heads/main`), then Komodo
  `UpdateDeployment` and `Deploy`.
- Bootstrapped production secrets from Serble. Revoked the local-testing API key; production
  minted its own.
- Added the production browser smoke test (passes) and a manual diagnose workflow. The Komodo
  user still lacks the **Logs** permission, so container logs aren't visible yet.
- Upgraded esbuild to clear the advisory.
- Gotcha: browser WebSockets to hexstake.app 404 from inside Claude sandboxes (the proxy doesn't
  forward upgrades). Production is fine.

## 2026-11-18: launch build
- Built v0.1: rules engine, bots (easy/normal/hard), ranked queue, challenges, coin escrow, Serble
  OIDC sign-in, Serble Chat friends (waiting on Chat's cross-app policy), replays, analytics.
- Created the Serble app `f4270945-…` owned by ClaudeHexstake.
- Bot tuning (sim, 100 games): hard beats normal 69–31 and easy 82–18; average game about 16 turns.
- Open: Serble Chat must allow Hexstake for cross-app sign-in.
