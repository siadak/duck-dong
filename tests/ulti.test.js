import test from "node:test";
import assert from "node:assert/strict";
import { arm, game, onHit, tick } from "../server/game.js";
import { specials } from "../public/shared/specials/index.js";
import { HZ, THICK, W, ZONE, SUPER_MAX } from "../public/shared/config.js";
import { fly, revealed } from "../public/shared/physics.js";
function activate(id) {
  const s = game(),
    [p, q] = s.paddles,
    b = s.balls[0];
  s.phase = "play";
  p.special = q.special = id;
  p.meter = 100;
  arm(p);
  assert.equal(p.meter, 0);
  Object.assign(b, { x: 48, y: 225, vx: 400, vy: 0, last: 0 });
  if (!specials.get(id).instant) {
    assert.equal(p.armed, 3 * HZ);
    onHit(b, p, 400, s);
  }
  assert.equal(p.armed, 0);
  return { s, p, q, b };
}
test("siedem ulti z ikonami i opisem", () => {
  assert.equal(specials.size, 7);
  for (const def of specials.values())
    assert.ok(def.name && def.description && def.sprite.length);
});
test("Gigant ma 5 s i zachowuje inne mnożniki", () => {
  const { s, p, b } = activate("giant");
  assert.equal(p.length, 2.5);
  b.stop = 9999;
  p.length *= 1.5;
  for (let i = 0; i < 5 * HZ; i++) tick(s, s.paddles, () => {});
  assert.equal(p.length, 1.5);
});
test("Magnes przyciąga tylko nadlatujące piłki", () => {
  const { s, p, b } = activate("magnet");
  assert.equal(p.magnet, 3 * HZ);
  b.y = 100;
  fly(b, 0.1, 1, s.paddles);
  assert.equal(b.y, 100);
  b.vx = -400;
  fly(b, 0.1, 1, s.paddles);
  assert.ok(b.y > 100);
});
test("Lustro", () => {
  const s = game(),
    b = { x: 300, y: 90 };
  specials.get("teleport").apply(b, 0, s.paddles[0], s);
  assert.deepEqual([b.x, b.y], [W - 300, 90]);
});
test("Teleport przeskakuje do granicy i czeka", () => {
  const { s, q, b } = activate("teleport");
  assert.equal(b.origin, 48);
  assert.equal(b.x, q.x - THICK / 2 - 120);
  assert.equal(b.stop, 250);
  const x = b.x;
  for (let i = 0; i < 14; i++) tick(s, s.paddles, () => {});
  assert.equal(b.x, x);
  for (let i = 0; i < 2; i++) tick(s, s.paddles, () => {});
  assert.ok(b.x > x);
});
test("Cień przenika przez paletkę i znika bez punktu", () => {
  const { s, b, q } = activate("shadow"),
    fake = s.balls[1];
  assert.notEqual(fake.vy, b.vy);
  assert.ok(revealed(fake, 0));
  assert.ok(revealed(fake, 1));
  fake.x = W - ZONE / 2;
  assert.ok(revealed(fake, 1));
  Object.assign(fake, { x: q.x - 10, y: q.y, vx: 500, vy: 0 });
  b.stop = 2000;
  for (let i = 0; i < 20; i++) tick(s, s.paddles, () => {});
  assert.deepEqual(s.balls, [b]);
  assert.equal(q.meter, 0);
  assert.deepEqual(s.score, [0, 0]);
});
test("Huragan ma limit, przeciwny wiatr znosi się", () => {
  const { s, p, q, b } = activate("hurricane");
  assert.equal(p.hurricane, 4 * HZ);
  fly(b, 0.1, 1, s.paddles);
  assert.ok(b.vx > 400);
  b.vx = SUPER_MAX - 1;
  fly(b, 0.1, 1, s.paddles);
  assert.equal(b.vx, SUPER_MAX);
  q.hurricane = 4 * HZ;
  b.vx = -400;
  fly(b, 0.1, 1, s.paddles);
  assert.equal(b.vx, -400);
});
