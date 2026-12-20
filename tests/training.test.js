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
    Object.assign(b, { x: 60, y: s.paddles[0].y, vx: -v, vy: 0, stop: 0 });
    step(s);
    assert.ok(
      Math.abs(Math.hypot(b.vx, b.vy) - Math.min(TRAINING_MAX, v * GAIN)) <
        1e-6,
    );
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

import { wallShot } from "../server/wall-shot.js";
import { reflect } from "../public/shared/physics.js";
import { KMH_MAX } from "../public/shared/config.js";

test("Trening — odbicie środkiem daje minimum 10°, klasyczny zachowuje kąt 0", () => {
  const s = solo();
  s.phase = "play";
  const p = s.paddles[0],
    b = s.balls[0];
  Object.assign(b, { x: 49, y: p.y, vx: -MAX, vy: 0, stop: 0 });
  step(s);
  assert.ok(Math.abs(Math.atan2(b.vy, b.vx)) >= Math.PI / 18 - 1e-10);
  const classic = game();
  const ball = { x: 49, y: classic.paddles[0].y, vx: -MAX, vy: 0 };
  reflect(ball, classic.paddles[0]);
  assert.equal(ball.vy, 0);
  ball.y += 20;
  reflect(ball, classic.paddles[0]);
  assert.ok(Math.abs(Math.atan2(ball.vy, ball.vx) - Math.PI / 6) < 1e-10);
});

test("Środek — ruch w pionie, wolna przestrzeń i naprzemienny remis", () => {
  const s = game({ mode: "king" });
  const shot = (y, vy = 0) => {
    const b = { vx: MAX, vy: 0, stop: 120 };
    wallShot(s, b, { y, vy }, MAX, () => assert.fail("Król nie losuje"));
    return Math.sign(b.vy);
  };
  assert.equal(shot(100, -10), -1);
  assert.equal(shot(330, 10), 1);
  assert.equal(shot(100), 1);
  assert.equal(shot(330), -1);
  const first = shot(225);
  assert.equal(shot(225), -first);
  assert.equal(shot(225), first);
});

test("Trening — odchylenie 4–8° tylko przy zmianie y poniżej 1", () => {
  const s = solo();
  function angle(y, random = () => assert.fail("Losowanie przy ruchu")) {
    const b = { vx: 100, vy: 100, stop: 120 };
    wallShot(s, b, { y, vy: 0 }, MAX, random);
    return (Math.atan2(b.vy, b.vx) * 180) / Math.PI;
  }
  assert.equal(angle(200), 45);
  assert.ok(Math.abs(angle(200.9, () => 0) - 41) < 1e-9);
  assert.ok(Math.abs(angle(200.9, () => 1) - 53) < 1e-9);
  assert.equal(angle(201.9), 45);
});

test("Trening — nieruchoma paletka przegrywa w ciągu 30 odbić, także po powrotach od krawędzi", (t) => {
  let seed = 73;
  t.mock.method(
    Math,
    "random",
    () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32,
  );
  for (const y of [191, 201, 204, 220, 225, 230, 246, 249, 259]) {
    const s = solo();
    s.phase = "play";
    s.paddles[0].y = y;
    for (let i = 0; i < 200 * HZ && s.phase === "play" && s.score[0] <= 30; i++)
      step(s);
    assert.equal(s.phase, "over", "y=" + y);
    assert.ok(s.score[0] >= 1 && s.score[0] <= 30);
    if (y === 201 || y === 249) assert.ok(s.score[0] >= 2);
  }
});

for (const speed of [500, 999])
  for (const burst of [false, true])
    test(
      "Trening — zatrzymanie przy " +
        speed +
        " km/h" +
        (burst ? " po dashu" : ""),
      () => {
        const s = solo();
        s.phase = "play";
        const p = s.paddles[0],
          b = s.balls[0];
        p.dashHit = burst ? 0.15 : 0;
        Object.assign(b, {
          x: 49,
          y: p.y,
          vx: (-speed * MAX) / KMH_MAX,
          vy: 0,
          stop: 0,
        });
        let atHit;
        tick(s, structuredClone(s.paddles), (type, ball) => {
          if (type === (burst ? "dashHit" : "hit")) atHit = ball.stop;
        });
        assert.equal(atHit, burst ? 60 : 40);
        assert.ok(b.stop > 0 && b.stop <= atHit);
        assert.equal(extrapolateBall(b, b.stop, s.paddles, s.wall).x, b.x);
        assert.ok(extrapolateBall(b, b.stop + 1, s.paddles, s.wall).x > b.x);
      },
    );
