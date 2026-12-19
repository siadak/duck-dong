import test from "node:test";
import assert from "node:assert/strict";
import { game, tick } from "../server/game.js";
import { rounds, beginRound, chooseRound } from "../server/rounds/index.js";
import { wallBounce } from "../public/shared/physics.js";
import { HZ, W, H, MAX } from "../public/shared/config.js";
for (const r of rounds.values())
  test("runda: " + r.name, () => {
    const s = game();
    s.phase = "break";
    s.items = [{ id: "big" }];
    s.spawn = null;
    beginRound(s, r);
    assert.equal(s.ticks, 2 * HZ);
    assert.equal(s.round.id, r.id);
    const step = () => tick(s, s.paddles, () => {});
    for (let i = 0; i < 2 * HZ; i++) step();
    assert.equal(s.phase, "play");
    if (r.id === "bricks") {
      assert.equal(s.wall.bricks.filter((v) => !v).length, 1);
      const index = s.wall.bricks.findIndex((hp) => hp > 0);
      const hit = () =>
        wallBounce(
          { x: W / 2, y: ((index + 0.5) * H) / s.wall.bricks.length, vx: 100 },
          350,
          s.wall,
          true,
        );
      assert.ok(hit());
      assert.equal(s.wall.bricks[index], 0);
      assert.ok(!hit());
    }
    if (r.id === "mini") assert.equal(s.paddles[0].length, 0.6);
    if (r.id === "multi") assert.equal(s.balls.length, 3);
    if (r.id === "fast") assert.equal(Math.abs(s.balls[0].vx), 0.7 * MAX);
    step();
    assert.equal(s.items.length, 0);
    s.balls.at(-1).x = W + 20;
    step();
    assert.equal(s.score[0], r.id === "gold" ? 2 : 1);
    assert.equal(s.round, null);
    assert.equal(s.balls.length, 1);
    assert.equal(s.paddles[0].length, 1);
    assert.equal(s.wall, null);
  });
test("losowanie, wykluczenia i przekroczenie limitu", () => {
  const s = game({ limit: 5 });
  assert.equal(rounds.size, 6);
  chooseRound(s, null, () => 0.25);
  assert.ok(!s.round);
  chooseRound(s, true, () => 0);
  assert.ok(!s.round);
  s.settings.rounds = false;
  chooseRound(s, null, () => 0);
  assert.ok(!s.round);
  s.settings.rounds = true;
  s.score[0] = 4;
  chooseRound(s, null, () => 0);
  assert.ok(!s.round);
  beginRound(s, rounds.get("gold"));
  s.phase = "play";
  s.balls[0].x = W + 40;
  tick(s, s.paddles, () => {});
  assert.equal(s.score[0], 6);
  assert.equal(s.phase, "over");
});
import { bonuses } from "../public/shared/bonuses/index.js";
import { specials } from "../public/shared/specials/index.js";
test("każdy wpis poradnika ma opis", () => {
  for (const def of [...rounds.values(), ...specials.values(), ...bonuses])
    assert.ok(def.description?.trim(), def.id);
});
