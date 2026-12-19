import test from "node:test";
import assert from "node:assert/strict";
import { game, tick } from "../server/game.js";
import {
  advanceBonuses,
  delay,
  collect,
  grant,
  endRally,
} from "../server/bonuses.js";
import { visibility } from "../public/js/visibility.js";
import { HZ } from "../public/shared/config.js";
import { registry } from "../public/shared/bonuses/index.js";
test("losowanie, jedna znajdźka, czas i punkt", () => {
  assert.equal(registry.size, 6);
  assert.equal(
    delay(() => 0.5),
    null,
  );
  assert.equal(
    delay(() => 0),
    2 * HZ,
  );
  const values = [0.49, 0.9999];
  assert.equal(
    delay(() => values.shift()),
    6 * HZ,
  );
  const s = game();
  s.spawn = 1;
  advanceBonuses(s);
  assert.equal(s.items.length, 1);
  for (let i = 0; i < 10 * HZ; i++) advanceBonuses(s);
  assert.equal(s.items.length, 0);
  s.spawn = s.time + 1;
  advanceBonuses(s);
  assert.equal(s.items.length, 1);
  endRally(s, s.balls[0]);
  assert.equal(s.items.length, 0);
  s.settings.pickups = false;
  s.spawn = 0;
  advanceBonuses(s);
  assert.equal(s.items.length, 0);
});
test("Cień nie zbiera gwiazdek ani znajdźek", () => {
  const s = game(),
    pos = { x: 390, y: 220 };
  s.stars = [pos];
  s.items = [{ ...pos, id: "boost" }];
  collect(s, { ...pos, last: 0, fake: true }, () => assert.fail());
  assert.equal(s.stars.length, 1);
  assert.equal(s.items.length, 1);
});
test("Deska, Zamrożenie i wygaśnięcie", () => {
  const s = game(),
    [p, q] = s.paddles,
    b = { last: 0 };
  grant(s, b, "board", () => 0);
  grant(s, b, "board", () => 1);
  grant(s, b, "freeze");
  assert.equal(p.length, 1.5);
  assert.equal(q.length, 0.65);
  assert.ok(q.frozen);
  for (let i = 0; i < HZ; i++) advanceBonuses(s);
  assert.ok(!q.frozen);
  for (let i = HZ; i < 10 * HZ; i++) advanceBonuses(s);
  assert.equal(p.length, 1);
  assert.equal(q.length, 1);
});
test("zniknięcie tylko dla rywala po 1,5 s na 2 s", () => {
  const s = game(),
    b = s.balls[0];
  b.last = 1;
  grant(s, b, "hide");
  assert.equal(visibility(b, 0, 89), "normal");
  assert.equal(visibility(b, 0, 90), "hidden");
  assert.equal(visibility(b, 1, 209), "outline");
  assert.equal(visibility(b, 0, 210), "normal");
});
test("ostatni odbijający, jednorazowe Super uderzenie i Podkręt", () => {
  const s = game(),
    b = s.balls[0],
    p = s.paddles[0];
  b.last = 0;
  s.phase = "play";
  for (const id of ["boost", "curve"]) {
    s.items = [{ id, x: b.x, y: b.y }];
    collect(s, b, () => {});
  }
  assert.ok(p.boost && p.curve);
  Object.assign(b, { x: p.x + 9, vx: -400 });
  tick(s, s.paddles, () => {});
  assert.equal(b.vx, 400 * 1.06 * 1.8);
  assert.equal(b.spin, 6);
  assert.ok(!p.boost && !p.curve);
});
