import test from "node:test";
import assert from "node:assert/strict";
import { wins, matchPoints } from "../public/shared/score.js";
import { musicMode } from "../public/js/music-mode.js";
import { game, tick } from "../server/game.js";
test("piłka meczowa i muzyka", () => {
  const s = game();
  s.phase = "play";
  s.score = [6, 6];
  assert.deepEqual(matchPoints(s), [true, true]);
  assert.equal(musicMode(s), "point");
  s.settings.advantage = true;
  assert.deepEqual(matchPoints(s), [false, false]);
  assert.equal(musicMode(s), "close");
  s.score = [12, 13];
  assert.deepEqual(matchPoints(s), [false, true]);
  assert.equal(musicMode(s), "point");
  s.score = [5, 5];
  s.round = { id: "gold" };
  assert.deepEqual(matchPoints(s), [true, true]);
});
test("przewaga bez limitu i Złota piłka", () => {
  const rules = { advantage: true, limit: 7 };
  assert.equal(wins(7, 6, rules), false);
  assert.equal(wins(8, 6, rules), true);
  assert.equal(wins(12, 12, rules), false);
  assert.equal(wins(7, 6, { ...rules, advantage: false }), true);
  const s = game(rules);
  s.phase = "play";
  s.score = [12, 12];
  s.round = { id: "gold" };
  s.balls[0].x = 820;
  tick(s, s.paddles, () => {});
  assert.deepEqual(s.score, [14, 12]);
  assert.equal(s.phase, "over");
});
import { emote } from "../server/lobby.js";
test("emotki, indeksy i limit na osobę", () => {
  const p = {};
  for (const i of [-1, 4, 1.5, "1", null]) assert.ok(!emote(p, i, 0));
  assert.ok(emote(p, 0, 0));
  assert.ok(!emote(p, 3, 2999));
  assert.ok(emote({}, 2, 1));
  assert.ok(emote(p, 3, 3000));
});
import { skipReplay } from "../server/game.js";
test("powtórka finału i ulti, wspólne pominięcie", () => {
  function goal(score, ulti, bot = false) {
    const s = game();
    s.phase = "play";
    s.score[0] = score;
    Object.assign(s.balls[0], { x: 820, last: 0, ulti });
    let e;
    tick(
      s,
      s.paddles,
      (type, b) => {
        if (type === "point") e = b;
      },
      bot,
    );
    assert.equal(e.replay, !!s.replay);
    return s;
  }
  assert.ok(!goal(0, false).replay);
  const s = goal(0, true);
  assert.equal(s.replay.reason, "ulti");
  const delay = s.ticks;
  skipReplay(s, -1);
  skipReplay(s, 0);
  tick(s, s.paddles, () => {});
  assert.equal(s.ticks, delay);
  assert.ok(s.replay);
  skipReplay(s, 1);
  tick(s, s.paddles, () => {});
  assert.equal(s.ticks, delay - 1);
  const end = goal(6, false, true);
  assert.equal(end.replay.reason, "final");
  skipReplay(end, 0);
  assert.ok(!end.replay);
});
import { START, ULTRA_MAX } from "../public/shared/config.js";
import { pitch } from "../public/shared/physics.js";
test("od tonu bazowego do oktawy", () => {
  assert.equal(pitch(START), 1);
  assert.equal(pitch(ULTRA_MAX), 2);
  assert.equal(pitch(2 * ULTRA_MAX), 2);
  assert.equal(pitch((START + ULTRA_MAX) / 2), Math.SQRT2);
});
import { createApp } from "../server/index.js";
test("CSP strony i ramki", async (t) => {
  const { http } = createApp();
  t.after(() => http.close());
  await new Promise((r) => http.listen(0, "127.0.0.1", r));
  const res = await fetch("http://127.0.0.1:" + http.address().port);
  const policy = res.headers.get("content-security-policy");
  assert.match(policy, /default-src 'self'/);
  assert.match(policy, /frame-ancestors 'none'/);
  assert.match(policy, /ws:\/\/127/);
  assert.ok(!policy.includes("unsafe-inline"));
});
import { grant } from "../server/bonuses.js";
import { transitions, project, remember } from "../server/visibility.js";
import {
  PLAYER_COLORS,
  HIDE_DELAY,
  HIDE_TIME,
} from "../public/shared/config.js";
test("dym właściciela, ukryte współrzędne i zegar dla rywala", () => {
  const s = game(),
    b = s.balls[0],
    p = s.paddles[0];
  b.last = 0;
  s.phase = "play";
  grant(s, b, "invisible");
  grant(s, b, "hide");
  const first = transitions(s);
  assert.deepEqual(first.events, [{ x: p.x, y: p.y, color: PLAYER_COLORS[0] }]);
  s.time += HIDE_DELAY;
  const next = transitions(s, first.active);
  assert.deepEqual(next.events, [{ x: b.x, y: b.y, color: PLAYER_COLORS[0] }]);
  const v = project(s, 1);
  assert.equal(v.balls.length, 0);
  assert.ok(!("x" in v.paddles[0]));
  assert.equal(
    v.effects.find((e) => e.id === "hide").expires - v.time,
    HIDE_TIME,
  );
  const room = {};
  s.serverNow = 1;
  assert.ok(remember(room, s));
  assert.equal(room.samples.get(1).balls[0].x, b.x);
  for (const i of [0, -1]) assert.equal(project(s, i).balls.length, 1);
  s.time += HIDE_TIME;
  assert.ok(transitions(s, next.active).events[0].flash);
});
