import test from "node:test";
import assert from "node:assert/strict";
import { game, tick, arm, onHit } from "../server/game.js";
import { wallBounce } from "../public/shared/physics.js";
import { HZ, MAX, W, H } from "../public/shared/config.js";
function score(s) {
  s.phase = "play";
  s.balls[0].stop = 0;
  s.balls[0].x = W + 20;
  tick(s, s.paddles, () => {});
}
test("pasek, Superstrzał i zwrot po trzech sekundach", () => {
  const s = game({ rounds: false }),
    p = s.paddles[1],
    b = { vx: 300, vy: 0 };
  score(s);
  assert.equal(p.meter, 5);
  onHit(b, p, 300);
  assert.equal(p.meter, 7.5);
  arm(p);
  assert.equal(p.armed, 0);
  for (let i = 0; i < 37; i++) onHit(b, p, 300);
  arm(p);
  assert.equal(p.armed, 3 * HZ);
  assert.ok(onHit(b, p, 300));
  assert.equal(b.vx, 0.9 * MAX);
  assert.equal(p.meter, 0);
  assert.equal(b.stop, 220);
  assert.ok(b.spin);
  p.meter = 100;
  arm(p);
  onHit(b, p, MAX);
  assert.equal(b.vx, 1.25 * MAX);
  s.phase = "play";
  s.balls[0].stop = 4000;
  p.meter = 100;
  arm(p);
  for (let i = 0; i < 3 * HZ; i++) tick(s, s.paddles, () => {});
  assert.equal(p.meter, 100);
  assert.equal(p.armed, 0);
});
test("zapowiedź, odbicie, szczelina, serwis i zniknięcie ściany", () => {
  const s = game({ rounds: false });
  s.score = [1, 1];
  score(s);
  const b = { x: W / 2, y: 50, vx: 300 };
  assert.equal(s.wall.warn, HZ);
  assert.equal(wallBounce(b, 380, s.wall), false);
  s.phase = "play";
  s.balls[0].stop = 30000;
  for (let i = 0; i < HZ; i++) tick(s, s.paddles, () => {});
  assert.ok(s.wall.bricks.every(Boolean));
  b.y = H / 2;
  assert.ok(wallBounce(b, 380, s.wall, true));
  assert.equal(b.vx, -300);
  assert.ok(!wallBounce({ ...b, x: 400 }, 420, s.wall));
  assert.ok(
    wallBounce(
      { ...b, y: H / s.wall.bricks.length, x: 400 },
      420,
      s.wall,
      true,
    ),
  );
  assert.deepEqual(s.wall.bricks.slice(0, 2), [0, 0]);
  for (let i = 0; i < 20 * HZ; i++) tick(s, s.paddles, () => {});
  assert.ok(s.wall);
  score(s);
  assert.equal(s.wall, null);
});
test("potrójny strzał zachowuje kierunek głównej piłki i dodaje ±20°", () => {
  const s = game({ rounds: false }),
    p = s.paddles[0];
  p.special = "triple";
  p.meter = 100;
  arm(p);
  s.balls[0].vx = 350;
  onHit(s.balls[0], p, 350, s);
  assert.equal(s.balls.length, 3);
  assert.equal(p.meter, 0);
  assert.deepEqual(
    s.balls.map((b) => Math.round((Math.atan2(b.vy, b.vx) * 180) / Math.PI)),
    [0, -20, 20],
  );
});
test("mur przez cztery sekundy chroni wielokrotnie, nie zużywa tarczy", () => {
  const s = game({ rounds: false }),
    p = s.paddles[0],
    b = s.balls[0];
  s.phase = "play";
  p.special = "defense";
  p.meter = 100;
  p.shield = true;
  arm(p);
  onHit(b, p, 350, s);
  assert.equal(p.defense, HZ * 4);
  for (let i = 0; i < 2; i++) {
    Object.assign(b, { x: 6, y: 80, vx: -300 });
    tick(s, s.paddles, () => {});
    assert.ok(b.vx > 0 && p.shield);
  }
  b.stop = 9000;
  for (let i = 2; i < HZ * 4; i++) tick(s, s.paddles, () => {});
  assert.equal(p.defense, 0);
});
import { playersConnected, countdown } from "../server/game.js";
import { specials } from "../public/shared/specials/index.js";
import { advanceBonuses, collect } from "../server/bonuses.js";
test("wspólny specjal losowy i wskazany, bez zmiany po powrocie", () => {
  for (const special of ["random", ...specials.keys()]) {
    const s = game({ special, bonuses: "off" });
    playersConnected(s);
    const id = s.paddles[0].special;
    assert.ok(specials.has(id));
    if (special !== "random") assert.equal(id, special);
    s.phase = "play";
    countdown(s);
    assert.deepEqual(
      s.paddles.map((p) => p.special),
      [id, id],
    );
  }
});
test("krawędź, środek i gwiazdy bez bonusów", () => {
  const s = game({ bonuses: false }),
    p = s.paddles[1];
  for (const offset of [0, 20, 40]) onHit({ y: p.y + offset }, p, 300, s);
  assert.equal(p.meter, 15);
  while (!s.stars.length) advanceBonuses(s);
  assert.ok(s.time >= 6 * HZ && s.time <= 10 * HZ);
  collect(s, { ...s.stars[0], last: 1 }, () => {});
  assert.equal(p.meter, 27.5);
  assert.equal(s.stars.length, 0);
  while (!s.stars.length) advanceBonuses(s);
  const star = s.stars[0];
  for (let i = 0; i < 12 * HZ; i++) advanceBonuses(s);
  assert.ok(!s.stars.includes(star));
  assert.ok(s.stars.length <= 2);
});
