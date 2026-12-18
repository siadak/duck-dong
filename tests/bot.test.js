import test from "node:test";
import assert from "node:assert/strict";
import { makeBot, runBot, decide, intercept } from "../server/bot.js";
import { game, tick } from "../server/game.js";
test("bot odbija trajektorię od ścian i respektuje opóźnienie", () => {
  const s = game(),
    bot = makeBot("easy");
  s.phase = "play";
  Object.assign(s.balls[0], { x: 400, y: 50, vx: 350, vy: -100 });
  const result = intercept(s.balls[0], s.paddles[1]);
  assert.ok(result.y > 50 && result.y < 70);
  for (let i = 0; i < 17; i++) runBot(s, bot, () => {});
  assert.equal(bot.input.y, 225);
  const input = decide(s, "easy", () => 0);
  assert.ok(!input.charging && !input.special && !input.dash);
});
test("trudny bot trafia większość prostych piłek", () => {
  let hits = 0;
  for (let i = 0; i < 15; i++) {
    const s = game(),
      bot = makeBot("hard");
    s.phase = "play";
    Object.assign(s.balls[0], { vx: 400, y: 55 + 24 * i });
    for (let j = 0; j < 70 && s.phase === "play"; j++) {
      runBot(s, bot, () => {});
      tick(s, [s.paddles[0], bot.input], () => {});
      if (s.balls[0].last === 1) {
        hits++;
        break;
      }
    }
  }
  assert.ok(hits >= 12);
});
test("trudny bot celuje w bonus i używa pełnego paska", () => {
  const s = game();
  s.balls[0].vx = 350;
  s.paddles[1].meter = 100;
  s.items = [{ x: 400, y: 100 }];
  const input = decide(s, "hard", () => 0.5);
  assert.ok(input.special && input.charging && input.y > 225);
});
