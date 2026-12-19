import test from "node:test";
import assert from "node:assert/strict";
import { game } from "../server/game.js";
import { advanceBonuses, collect } from "../server/bonuses.js";
import { paddleStep, reflect } from "../public/shared/physics.js";
import { HZ, MOVE } from "../public/shared/config.js";
test("skill niezależny od bonusów, 15 s, ostatni odbijający i wymiana", () => {
  const s = game({ bonuses: "off" }),
    p = s.paddles[1];
  assert.ok(s.skillSpawn >= 25 * HZ && s.skillSpawn <= 40 * HZ);
  while (!s.pickup) advanceBonuses(s);
  const item = s.pickup;
  for (let i = 1; i < 15 * HZ; i++) advanceBonuses(s);
  assert.equal(s.pickup, item);
  advanceBonuses(s);
  assert.equal(s.pickup, null);
  for (const id of ["smash", "curve", "curve"]) {
    s.pickup = { id, x: 300, y: 150 };
    collect(s, { x: 300, y: 150, last: 1 }, () => {});
    assert.equal(s.pickup, null);
    assert.equal(p.skill, id);
    assert.equal(p.uses, 3);
    p.uses--;
    assert.equal(s.paddles[0].skill, null);
  }
});
test("LPM bez skilla, Podkręt i zużycie przy kontakcie", () => {
  const p = game().paddles[0],
    input = { x: p.x, y: 400, charging: true };
  paddleStep(p, input, 0.1);
  assert.equal(p.charge, 0);
  assert.equal(p.vy, MOVE);
  p.skill = "curve";
  p.uses = 3;
  paddleStep(p, { ...input, charging: false }, 0.01);
  const hit = () => {
    const b = { y: p.y, vx: -400, vy: 0 };
    reflect(b, p);
    return b.spin;
  };
  assert.equal(hit(), 0);
  for (const [i, y] of [400, 100, undefined].entries()) {
    paddleStep(p, { ...input, y: y ?? p.y }, 0.01);
    assert.equal(p.uses, 3 - i);
    assert.equal(hit(), i ? -6 : 6);
  }
  assert.equal(p.skill, null);
  assert.equal(hit(), 0);
});
