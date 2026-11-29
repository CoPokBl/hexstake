import { test } from "node:test";
import assert from "node:assert/strict";
import { openDb } from "../server/db";
import { adminAnalytics, publicStats } from "../server/analytics";

test("synthetic guests are excluded from stats", () => {
  const db = openDb(":memory:");
  const t = Date.now();
  const ins = db.prepare(`INSERT INTO matches (id, mode, p0, p1, p0_name, p1_name, seed, status, winner, turns, created_at, ended_at)
                          VALUES (?, 'bot', ?, 'bot:easy', 'x', 'Bot', 1, 'finished', 1, 3, ?, ?)`);
  ins.run("real", "guest:abc", t, t);
  ins.run("smoke", "guest:synth-xyz", t, t);
  db.prepare("INSERT INTO events (ts, user_id, type) VALUES (?, ?, 'ui_page')").run(t, "guest:abc");
  db.prepare("INSERT INTO events (ts, user_id, type) VALUES (?, ?, 'ui_page')").run(t, "guest:synth-xyz");
  assert.equal(publicStats(db).matchesPlayed, 1);
  const a = adminAnalytics(db, 1);
  assert.equal((a.eventsByType as any[]).find((e) => e.type === "ui_page").n, 1);
  assert.equal((a.botResults as any[])[0].n, 1);
  assert.equal(a.synthetic, 1);
});

test("signing in claims a guest's matches", async () => {
  const { claimGuestHistory } = await import("../server/auth");
  const db = openDb(":memory:");
  const t = Date.now();
  db.prepare(`INSERT INTO matches (id, mode, p0, p1, p0_name, p1_name, seed, status, winner, turns, created_at, ended_at)
              VALUES ('d1', 'daily', 'guest:abc', 'bot:hard', 'Guest1234', 'Boss', 1, 'finished', 0, 11, ?, ?)`).run(t, t);
  db.prepare(`INSERT INTO matches (id, mode, p0, p1, p0_name, p1_name, seed, status, winner, turns, created_at, ended_at)
              VALUES ('o1', 'daily', 'guest:other', 'bot:hard', 'Guest9', 'Boss', 1, 'finished', 0, 9, ?, ?)`).run(t, t);
  claimGuestHistory(db, "guest:abc", "u1", "Alice");
  const m = db.prepare("SELECT p0, p0_name FROM matches WHERE id = 'd1'").get() as any;
  assert.deepEqual({ ...m }, { p0: "u1", p0_name: "Alice" });
  const other = db.prepare("SELECT p0 FROM matches WHERE id = 'o1'").get() as any;
  assert.equal(other.p0, "guest:other");
  claimGuestHistory(db, "u1", "u2", "Bob"); // non-guest ids are never reassigned
  assert.equal((db.prepare("SELECT p0 FROM matches WHERE id = 'd1'").get() as any).p0, "u1");
});
