import { test } from "node:test";
import assert from "node:assert/strict";
import { game, tick, playersConnected } from "../server/game.js";
import { finish } from "../server/results.js";
import { trainingKey } from "../server/training.js";
import { memory } from "../server/memory.js";
import { TRAINING_MAX, MAX, GAIN, HZ } from "../public/shared/config.js";
import { extrapolateBall } from "../public/shared/physics.js";
function solo() {
  const s = game({ mode: "training" });
  playersConnected(s);
  return s;
}
const step = (s) => tick(s, structuredClone(s.paddles), () => {});
test("trening czeka na kliknięcie, odlicza i kończy się po jednym pudle", () => {
  const s = solo();
  for (let i = 0; i < 20 * HZ; i++) step(s);
  assert.equal(s.phase, "start");
  s.clicked[0] = true;
  step(s);
  assert.equal(s.phase, "count");
  for (let i = 0; i < 3 * HZ; i++) step(s);
  assert.equal(s.phase, "play");
  s.paddles[0].y = 45;
  for (let i = 0; i < 2 * HZ; i++) step(s);
  assert.equal(s.phase, "over");
  assert.equal(s.score[0], 0);
});
test("trening +6%, sufit 999 km/h i brak tunelowania po obu stronach", () => {
  const s = solo();
  s.phase = "play";
  const b = s.balls[0];
  for (const v of [MAX, MAX * 2, TRAINING_MAX]) {
    Object.assign(b, { x: 60, vx: -v, stop: 0 });
    step(s);
    assert.ok(Math.abs(b.vx - Math.min(TRAINING_MAX, v * GAIN)) < 1e-6);
  }
  assert.equal(s.score[0], 3);
  assert.ok(s.recordNotice);
  Object.assign(b, { x: 330, vx: TRAINING_MAX, stop: 0 });
  assert.ok(extrapolateBall(b, 16, s.paddles, s.wall).vx < 0);
  step(s);
  assert.ok(b.vx < 0);
});
test("trening rozróżnia konta i gości z identycznym nickiem", async () => {
  const db = memory();
  for (const p of [{ id: "abc" }, { guest: "abc" }]) {
    const s = solo();
    s.phase = "over";
    s.score[0] = 7;
    await finish(db, [{ nick: "Piksel", ...p }], s);
  }
  const r = await db.training(trainingKey("abc"));
  assert.deepEqual(r.rows.map((x) => x.nick).sort(), [
    "Piksel",
    "Piksel (gość)",
  ]);
  assert.equal(r.rows.filter((x) => x.own).length, 1);
});
