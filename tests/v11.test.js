import { test } from "node:test";
import assert from "node:assert/strict";
import { game, tick, arm } from "../server/game.js";
import { FULL, HZ } from "../public/shared/config.js";
import { rememberBalls } from "../server/rewind.js";
test("cofanie przez odbicie i ścianę bez przywracania planszy", () => {
  const s = game(),
    b = s.balls[0],
    p = s.paddles[0];
  Object.assign(p, { meter: FULL, special: "rewind" });
  Object.assign(b, { x: 630, y: 20, vx: 100, vy: -200, last: 0, spin: 2 });
  assert.equal(arm(p, s), false);
  assert.equal(p.meter, FULL);
  for (let i = 0; i < 150; i++) {
    rememberBalls(s);
    b.x++;
    if (i === 61) b.vy = 200;
    if (i === 70) {
      b.vx = -100;
      b.last = 1;
    }
  }
  arm(p, s);
  assert.deepEqual([b.x, b.vx, b.vy, b.last, b.spin], [690, 100, -200, 0, 2]);
  assert.equal(s.items.length, 0);
  assert.ok(!s.wall);
});
test("krótka piłka wraca do serwisu", () => {
  const s = game(),
    b = s.balls[0];
  b.vx = -100;
  rememberBalls(s);
  const x = b.x;
  b.x -= 25;
  arm(Object.assign(s.paddles[0], { special: "rewind", meter: FULL }), s);
  assert.equal(b.x, x);
  assert.equal(b.stop, 750);
});
