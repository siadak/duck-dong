import { test } from "node:test";
import assert from "node:assert/strict";
import { game, tick, arm } from "../server/game.js";
import { dash, move } from "../public/shared/physics.js";
import { HZ } from "../public/shared/config.js";
import { runBot, makeBot } from "../server/bot.js";
import { InputHistory, resetSwap } from "../public/js/input-history.js";
import { relativeCursor } from "../public/shared/cursor.js";
function match(mode) {
  const s = game({ mode, special: "swap", rounds: "off" });
  s.phase = "play";
  Object.assign(s.paddles[0], { special: "swap", meter: 100, x: 70, y: 110 });
  Object.assign(s.paddles[1], { x: 640, y: 330, dash: 0.1 });
  return s;
}
test("Zamiana zachowuje strefy, zmienia głębokość i zatrzymuje obie paletki na 200 ms", () => {
  const s = match(),
    [p, q] = s.paddles;
  const events = [];
  arm(p, s, (type, data) => events.push({ type, ...data }));
  assert.equal(events[0].type, "swap");
  assert.deepEqual(
    events[0].moves.map((m) => m.slot),
    [0, 1],
  );
  assert.equal(p.meter, 0);
  for (const a of [p, q]) {
    assert.ok(!dash(a, {}));
    const old = a.y;
    for (let i = 0; i < HZ * 0.2; i++) move(a, { x: a.x, y: 225 }, 1 / HZ);
    assert.equal(a.y, old);
  }
  assert.deepEqual([p.x, p.y, q.x, q.y], [160, 330, 730, 110]);
  move(p, { x: 160, y: 225 }, 1 / HZ);
  assert.ok(p.y < 330);
});
test("Debel wybiera obrońcę według piłki lub środka, pomijając cienie i rozłączonych", () => {
  for (const mode of ["out", "center", "absent"]) {
    const s = match("doubles"),
      [p, q, , r] = s.paddles;
    r.y = 480;
    s.balls = [
      { x: 350, vx: 100, y: 330 },
      { x: 650, vx: mode === "center" ? -100 : 100, y: 475 },
      { x: 780, y: 340, vx: 100, fake: true },
    ];
    if (mode === "center") s.balls.shift();
    if (mode === "absent") r.absent = true;
    arm(p, s);
    assert.equal(p.y, mode === "out" ? 480 : 330);
  }
});
test("Zamiana zeruje historię i przenosi predykcję oraz punkt odniesienia kursora", () => {
  const h = new InputHistory(),
    p = match().paddles[0];
  let cursor;
  const seq = h.record(p, 0),
    old = { ...p };
  const input = resetSwap(
    p,
    h,
    { reset: (v) => (cursor = v) },
    { x: 160, y: 330, swapId: 1 },
  );
  assert.deepEqual(input, { x: 160, y: 330 });
  assert.deepEqual(cursor, input);
  assert.equal(h.positions.size, 0);
  assert.equal(h.correct(p, old, seq, 50).y, 330);
  assert.deepEqual(
    relativeCursor(
      p,
      cursor,
      { movementX: 1, movementY: -2 },
      { width: 800, height: 450 },
      1,
    ),
    { x: 161, y: 328 },
  );
});
test("Zamiana daje gol z ulti tylko w tej wymianie, również partnerowi z drużyny", () => {
  for (const mode of ["singles", "doubles"]) {
    const s = match(mode),
      p = s.paddles[mode === "doubles" ? 2 : 0];
    p.special = "swap";
    p.meter = 100;
    arm(p, s);
    Object.assign(s.balls[0], { x: 807, vx: 100, last: 0 });
    tick(s, structuredClone(s.paddles), () => {});
    assert.equal(s.stats.sides[p.slot].goals, 1);
    assert.ok(!p.swapped);
  }
});
test("trudny bot zamienia dobrze ustawionego obrońcę", () => {
  const s = match(),
    bot = makeBot("hard");
  bot.wait = 0;
  Object.assign(s.paddles[1], { special: "swap", meter: 100 });
  Object.assign(s.balls[0], { vx: -100, y: 110 });
  runBot(s, bot, () => {});
  assert.equal(s.paddles[1].y, 110);
});
