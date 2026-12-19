import test from "node:test";
import assert from "node:assert/strict";
import { game, tick, onHit } from "../server/game.js";
import {
  reflect,
  extrapolateBall,
  fly,
  kmh,
} from "../public/shared/physics.js";
import { MAX, POWER_MAX, ULTRA_MAX, W } from "../public/shared/config.js";
function shot(speed, flags = {}) {
  const s = game(),
    p = Object.assign(s.paddles[0], flags),
    b = s.balls[0];
  Object.assign(b, { vx: -speed, vy: 0 });
  reflect(b, p);
  onHit(b, p, speed, s);
  return b;
}
test("limity mocy i mnożniki przed ograniczeniem", () => {
  const dash = { dashHit: 1 },
    superShot = { special: "super", armed: 1 };
  for (const f of [dash, superShot, { boost: true }])
    assert.equal(shot(MAX, f).vx, POWER_MAX);
  for (const f of [
    { ...dash, boost: true },
    { ...dash, ...superShot },
    { ...dash, hurricane: 1 },
    { ...superShot, boost: true },
  ]) {
    const b = shot(MAX, f);
    assert.equal(b.vx, ULTRA_MAX);
    assert.equal(b.stop, 200);
    assert.ok(b.vx > POWER_MAX);
  }
  assert.equal(shot(700, { ...dash, ...superShot }).vx, 700 * 1.5 * 1.7);
  const b = shot(MAX, { ...dash, hurricane: 2 });
  fly(b, 0.1, 1, [{ hurricane: 2 }, {}]);
  assert.equal(b.vx, ULTRA_MAX);
});
test("90% bez dodatkowego przyrostu i liniowy hitstop", () => {
  assert.equal(shot(ULTRA_MAX).vx, 0.9 * ULTRA_MAX);
  assert.equal(shot(MAX + 1).vx, MAX);
  assert.ok(Math.abs(shot((MAX + ULTRA_MAX) / 1.8).stop - 160) < 1e-8);
});
test("ULTRA – paletka, cegła, ekstrapolacja i statystyki", () => {
  const s = game(),
    p = s.paddles[0],
    b = s.balls[0];
  s.phase = "play";
  Object.assign(b, { x: p.x + 24, vx: -ULTRA_MAX });
  p.dashHit = 0.15;
  p.boost = true;
  assert.equal(extrapolateBall(b, 150, s.paddles).x, p.x + 8);
  tick(s, s.paddles, () => {});
  assert.ok(b.vx > 0);
  assert.equal(s.stats.sides[0].speed, 220);
  assert.equal(kmh(POWER_MAX), 180);
  Object.assign(b, { x: W / 2 - 22, vx: ULTRA_MAX, stop: 0 });
  s.wall = { bricks: [1] };
  assert.ok(extrapolateBall(b, 150, s.paddles, s.wall).vx < 0);
  tick(s, s.paddles, () => {});
  assert.ok(b.vx < 0);
  assert.equal(s.wall.bricks[0], 0);
});
import { CLASSIC } from "../public/shared/config.js";
import { configure } from "../server/lobby.js";
test("wspólne CLASSIC przy tworzeniu i resecie, role i gotowość", () => {
  assert.deepEqual(CLASSIC, {
    advantage: false,
    wall: true,
    pickups: "CLASSIC",
    rounds: "all",
    selected: [],
    frequency: "CLASSIC",
    limit: 7,
    special: "ban",
  });
  assert.deepEqual(game().settings, CLASSIC);
  for (const role of ["member", "mod", "admin", "owner"]) {
    const p = { role, online: true, ready: true },
      q = { online: true, ready: true };
    const room = {
      state: game({
        advantage: true,
        rounds: "selected",
        selected: ["gold"],
        special: "super",
        limit: 11,
        wall: false,
        pickups: false,
        frequency: "CHAOS",
      }),
      players: [p, q],
      viewers: new Set(),
    };
    assert.equal(configure(room, p, CLASSIC), role !== "member");
    assert.equal(p.ready, role === "member");
    assert.equal(q.ready, p.ready);
    if (role !== "member") {
      assert.deepEqual(room.state.settings, CLASSIC);
      assert.equal(configure(room, p, CLASSIC), false);
    }
  }
});
