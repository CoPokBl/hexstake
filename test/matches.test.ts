import { test } from "node:test";
import assert from "node:assert/strict";
import { openDb } from "../server/db";
import { MatchManager } from "../server/matches";
import { targetable } from "../shared/game";

function setup() {
  const db = openDb(":memory:");
  const mm = new MatchManager(db);
  const m = mm.create("casual", [{ id: "a", name: "A", elo: 1000 }, { id: "b", name: "B", elo: 1000 }], 0, { swap: false });
  return { mm, m };
}

test("draft orders are locked in when the turn times out", () => {
  const { m } = setup();
  const t = [...targetable(m.state, 0)].find((i) => m.state.cells[i].owner === null)!;
  assert.equal(m.setDraft(0, { [t]: 2 }), null);
  (m as any).resolve(); // simulate the deadline passing with nobody locked in
  assert.equal(m.history.length, 1);
  assert.deepEqual(m.history[0][0], { [t]: 2 });
  assert.equal(m.state.cells[t].owner, 0);
  assert.deepEqual(m.missed, [0, 1]); // A had a draft, B placed nothing
  m.stop();
});

test("invalid drafts are rejected and drafts reset each turn", () => {
  const { m } = setup();
  assert.match(m.setDraft(0, { [m.state.homes[1]]: 1 }) ?? "", /reachable/);
  const t = [...targetable(m.state, 0)][0];
  m.setDraft(0, { [t]: 1 });
  (m as any).resolve();
  assert.deepEqual(m.drafts, [null, null]);
  m.stop();
});

test("a locked-in submission wins over the draft", () => {
  const { m } = setup();
  const ts = [...targetable(m.state, 0)];
  m.setDraft(0, { [ts[0]]: 1 });
  assert.equal(m.submit(0, { [ts[1]]: 1 }), null);
  assert.equal(m.setDraft(0, { [ts[0]]: 3 }), null); // ignored after lock-in
  (m as any).resolve();
  assert.deepEqual(m.history[0][0], { [ts[1]]: 1 });
  m.stop();
});

test("weekly challenge runs Monday to Monday UTC with one map", async () => {
  const { weeklyChallenge } = await import("../server/matches");
  const mon = weeklyChallenge(new Date("2026-12-07T00:00:00Z"));
  const sun = weeklyChallenge(new Date("2026-12-13T23:59:59Z"));
  const wed = weeklyChallenge(new Date("2026-12-09T12:00:00Z"));
  const next = weeklyChallenge(new Date("2026-12-14T00:00:01Z"));
  const prevSun = weeklyChallenge(new Date("2026-12-06T23:59:00Z"));
  assert.equal(mon.week, "2026-12-07");
  assert.equal(mon.start, Date.parse("2026-12-07T00:00:00Z"));
  assert.equal(mon.end, Date.parse("2026-12-14T00:00:00Z"));
  assert.deepEqual([sun.week, wed.week], [mon.week, mon.week]);
  assert.equal(sun.seed, mon.seed);
  assert.equal(next.week, "2026-12-14");
  assert.notEqual(next.seed, mon.seed);
  assert.equal(prevSun.week, "2026-11-30");
});

test("daily seed is stable within a UTC day and changes the next day", async () => {
  const { dailySeed } = await import("../server/matches");
  const a = dailySeed(new Date("2026-11-23T00:05:00Z"));
  const b = dailySeed(new Date("2026-11-23T23:55:00Z"));
  const c = dailySeed(new Date("2026-11-24T00:05:00Z"));
  assert.equal(a.seed, b.seed);
  assert.equal(a.day, "2026-11-23");
  assert.notEqual(a.seed, c.seed);
});

test("only player-vs-player matches count towards win/loss records", async () => {
  const { openDb } = await import("../server/db");
  const { MatchManager } = await import("../server/matches");
  const db = openDb(":memory:");
  for (const u of ["a", "b"]) db.prepare("INSERT INTO users (id, username, created_at, last_seen) VALUES (?, ?, 0, 0)").run(u, u);
  const mm = new MatchManager(db);
  const bot = mm.create("bot", [{ id: "a", name: "A", elo: 1000 }, { id: "bot:easy", name: "Bot", elo: 800, bot: "easy" }], 0, { swap: false });
  bot.resign(1); // a wins vs bot
  const pvp = mm.create("casual", [{ id: "a", name: "A", elo: 1000 }, { id: "b", name: "B", elo: 1000 }], 0, { swap: false });
  pvp.resign(1); // a beats b
  await new Promise((r) => setTimeout(r, 10));
  const a = db.prepare("SELECT games, wins, losses FROM users WHERE id = 'a'").get() as any;
  const b = db.prepare("SELECT games, wins, losses FROM users WHERE id = 'b'").get() as any;
  assert.deepEqual({ ...a }, { games: 1, wins: 1, losses: 0 });
  assert.deepEqual({ ...b }, { games: 1, wins: 0, losses: 1 });
  for (const m of mm.live.values()) m.stop();
});

test("play-by-turns: orders and deadline survive a restart, two missed days forfeit", () => {
  const db = openDb(":memory:");
  const mm = new MatchManager(db);
  const m = mm.create("async", [{ id: "a", name: "A", elo: 1000 }, { id: "b", name: "B", elo: 1000 }], 0, { swap: false });
  assert.ok(m.deadline - Date.now() > 23 * 3600_000);
  assert.equal(mm.activeFor("a"), undefined);
  const t = [...targetable(m.state, 0)].find((i) => m.state.cells[i].owner === null)!;
  assert.equal(m.submit(0, { [t]: 2 }), null);
  const deadline = m.deadline;
  mm.shutdown();

  const mm2 = new MatchManager(db);
  mm2.resumeAll();
  const r = mm2.get(m.id)!;
  assert.equal(r.mode, "async");
  assert.equal(r.deadline, deadline);
  assert.deepEqual(r.pending, [{ [t]: 2 }, null]);
  assert.equal(r.view("a").async, true);
  // B never moves: the first timeout is a miss, the second forfeits.
  (r as any).resolve();
  assert.equal(r.state.over, false);
  assert.equal(r.history[0][0][t], 2, "A's orders from before the restart were played");
  (r as any).resolve();
  assert.equal(r.state.over, true);
  assert.equal(r.state.winner, 0);
  assert.equal(r.state.endReason, "abandon");
  for (const x of mm2.live.values()) x.stop();
});

test("weekly challenge score: hexes at the win plus 3 per turn saved; stored on finish and backfilled", async () => {
  const { weeklyScore, score: hexScore, newGame: fresh, resolveTurn: step } = await import("../shared/game");
  const { botOrders } = await import("../shared/bot");
  // Play the hard bot against the easy bot on a fixed map until the hard side wins.
  let st = fresh(4242);
  const hist: [any, any][] = [];
  while (!st.over) {
    const a = botOrders(st, 0, "hard", 7);
    const b = botOrders(st, 1, "easy", 9);
    hist.push([a, b]);
    st = step(st, a, b).state;
  }
  assert.equal(st.winner, 0, "fixture: the hard bot should win this map");
  const expected = hexScore(st, 0).hexes + 3 * (st.config.maxTurns - hist.length);
  assert.equal(weeklyScore(st, 0, hist.length), expected);
  assert.equal(weeklyScore(st, 0, 99), hexScore(st, 0).hexes, "no negative speed bonus");

  // A finished weekly-challenge match stores its score; an old one without a score gets backfilled.
  const db = openDb(":memory:");
  db.prepare(`INSERT INTO matches (id, mode, p0, p1, p0_name, p1_name, seed, status, winner, end_reason, turns, history, created_at, ended_at)
              VALUES ('old', 'daily', 'u', 'bot:hard', 'U', 'Boss', 4242, 'finished', 0, 'home', ?, ?, 0, 0)`)
    .run(hist.length, JSON.stringify(hist));
  const mm = new MatchManager(db);
  mm.backfillScores();
  assert.equal((db.prepare("SELECT score FROM matches WHERE id = 'old'").get() as any).score, expected);

  const m = mm.create("daily", [{ id: "u", name: "U", elo: 1000 }, { id: "bot:hard", name: "Boss", elo: 1200, bot: "hard" }], 0, { seed: 4242, swap: false });
  m.stop();
  m.state = st;
  m.history = hist;
  mm.recordFinish(m);
  assert.equal((db.prepare("SELECT score FROM matches WHERE id = ?").get(m.id) as any).score, expected);
});
