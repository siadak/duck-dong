import test from "node:test";
import assert from "node:assert/strict";
import { game, tick } from "../server/game.js";
import {
  kmh,
  paddleStep,
  reflect,
  dash,
  fly,
  extrapolateBall,
} from "../public/shared/physics.js";
import {
  GAIN,
  MOVE,
  ZONE,
  THICK,
  MIN_X,
  R,
  W,
} from "../public/shared/config.js";
test("prędkość w km/h", () => {
  assert.equal(kmh(340), 40);
  assert.equal(kmh(1100), 130);
  assert.equal(kmh(1375), 163);
});
test("LPM nie zmienia ruchu ani odbicia", () => {
  const p = game().paddles[0];
  paddleStep(p, { ...p, y: 420, charging: true }, 0.1);
  assert.equal(p.vy, MOVE);
  assert.equal(p.charge, undefined);
  const b = { vx: -100, vy: 0, y: p.y };
  reflect(b, p);
  assert.equal(b.vx, 100 * GAIN);
  assert.equal(b.spin, 0);
});
test("dash, ograniczenie strefy i odnowienie", () => {
  const p = game().paddles[0],
    input = { x: 999, y: p.y };
  dash(p, input);
  assert.equal(p.dash, 0.12);
  assert.equal(p.cooldown, 1.5);
  paddleStep(p, { x: 40, y: 350 }, 0.12);
  assert.equal(p.x, 180);
  assert.ok(p.y > 225);
  assert.ok(!dash(p, input));
  paddleStep(p, { x: 40, y: p.y }, 0.2);
  assert.equal(p.x, 40);
  const q = game().paddles[1];
  q.x = W - 200;
  dash(q, q);
  paddleStep(q, q, 0.12);
  assert.equal(q.x, W - ZONE + THICK / 2);
});
test("okno dasha", () => {
  function hit(dt, charge = 0) {
    const p = game().paddles[0];
    dash(p, p);
    const target = { ...p };
    for (let i = 0; i < Math.round(dt * 1000); i++)
      paddleStep(p, target, 0.001);
    const b = { vx: -400, vy: 0, y: p.y };
    reflect(b, p);
    return b;
  }
  assert.equal(hit(0.1).vx, 400 * GAIN * 1.7);
  assert.equal(hit(0.199).stop, 140);
  assert.equal(hit(0.201).vx, 400 * GAIN);
});
test("ruch paletki dodaje siłę bez spinu, zachowuje poziomą prędkość", () => {
  const p = game().paddles[0],
    b = { x: 0, y: p.y, vx: -100, vy: 0 };
  reflect(b, { ...p, vx: MOVE, vy: MOVE });
  assert.equal(b.vx, 100 * GAIN * 1.15);
  const spin = b.spin;
  fly(b, 0.6);
  assert.equal(b.y, p.y);
  assert.equal(spin, 0);
  assert.equal(b.spin, spin / 2);
  assert.ok(b.vx >= Math.hypot(b.vx, b.vy) * MIN_X - 1e-8);
});
test("ekstrapolacja zatrzymuje piłkę tylko przy paletce w zasięgu", () => {
  const { paddles } = game(),
    p = paddles[0],
    b = { x: 90, y: p.y, vx: -600, vy: 0, stop: 0 };
  assert.equal(extrapolateBall(b, 150, paddles).x, p.x + R + THICK / 2);
  assert.ok(extrapolateBall({ ...b, y: 0 }, 150, paddles).x < p.x);
});
