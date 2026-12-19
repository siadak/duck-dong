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
test("smash, spowolnienie, malejąca premia i reset", () => {
  const s = game(),
    p = s.paddles[0];
  p.skill = "smash";
  p.uses = 3;
  function hit(t) {
    paddleStep(p, { ...p, charging: true }, t);
    const b = { vx: -100, vy: 0, y: p.y };
    reflect(b, p);
    return b.vx / (100 * GAIN);
  }
  assert.equal(hit(0.24), 1);
  assert.equal(p.smashes, 0);
  p.charge = 0;
  assert.ok(Math.abs(hit(0.5) - 1.6) < 1e-9);
  assert.ok(Math.abs(hit(1) - 1.9) < 1e-9);
  p.smashes = 0;
  assert.ok(Math.abs(hit(2) - 2.2) < 1e-9);
  p.skill = "smash";
  p.uses = 3;
  paddleStep(p, { ...p, y: 400, charging: true }, 0.1);
  assert.ok(Math.abs(p.vy - 0.6 * MOVE) < 1e-6);
  s.phase = "play";
  s.balls[0].x = W + 20;
  tick(s, s.paddles, () => {});
  assert.equal(p.smashes, 0);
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
test("okno dasha i suma ze smashem", () => {
  function hit(dt, charge = 0) {
    const p = game().paddles[0];
    dash(p, p);
    const target = { ...p };
    for (let i = 0; i < Math.round(dt * 1000); i++)
      paddleStep(p, target, 0.001);
    p.skill = "smash";
    p.uses = 3;
    p.charge = charge;
    const b = { vx: -400, vy: 0, y: p.y };
    reflect(b, p);
    return b;
  }
  assert.equal(hit(0.1).vx, 400 * GAIN * 1.7);
  assert.equal(hit(0.199).stop, 140);
  assert.equal(hit(0.201).vx, 400 * GAIN);
  assert.equal(hit(0.15, 1).vx, 1375);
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
test("próg smasha i dodatkowe 60 ms", () => {
  const p = game().paddles[0],
    b = { y: p.y, vx: 100, vy: 0 };
  p.skill = "smash";
  p.uses = 3;
  p.charge = 0.25;
  assert.ok(reflect(b, p));
  assert.equal(b.smash, 1.3);
  assert.equal(b.stop, 90);
});
