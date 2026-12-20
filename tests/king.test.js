import { test } from "node:test";
import assert from "node:assert/strict";
import { game, tick, playersConnected } from "../server/game.js";
import { target, dash, move } from "../public/shared/physics.js";
import { KING_ZONE, THICK, MAX, GAIN, START } from "../public/shared/config.js";
function king() {
  const s = game({ mode: "king", limit: 5, advantage: true });
  playersConnected(s);
  assert.equal(s.phase, "start");
  assert.ok([0, 1].includes(s.turn));
  s.phase = "play";
  s.turn = 0;
  return s;
}
function step(s, x, y, vx) {
  Object.assign(s.balls[0], { x, y, vx, vy: 0, stop: 0 });
  tick(s, structuredClone(s.paddles), () => {});
}
test("Król — obie paletki po lewej i dash do granicy 40%", () => {
  const s = king();
  for (const p of s.paddles) {
    assert.equal(target(p, { x: 800, y: 200 }).x, KING_ZONE - THICK / 2);
    dash(p, p);
    move(p, { x: 320, y: 100 }, 0.2);
    assert.ok(p.x > 40 && p.x <= 317);
  }
});
test("Król — zmiana ruchu tylko na ścianie, obie paletki odbijają w prawo", () => {
  const s = king();
  const b = s.balls[0];
  assert.deepEqual([b.x, b.y, b.vx], [440, 225, -START]);
  for (const i of [0, 1]) {
    step(s, 49, s.paddles[i].y, -START);
    assert.equal(s.turn, i);
    assert.ok(s.waitingWall);
    assert.equal(b.vx, START * GAIN);
    step(s, 551, 225, 400);
    assert.equal(s.turn, 1 - i);
    assert.ok(!s.waitingWall);
    assert.ok(b.vx < 0);
  }
  assert.equal(s.wallHits, 2);
  assert.equal(s.stats.longest, 2);
});
for (const [reason, shot, x, y, vx, loser] of [
  ["Nie odbił", false, -4, 310, -400, 0],
  ["Aut za ścianą", true, 558, 40, 400, 0],
  ["Bez ściany", true, 49, 112, -400, 0],
  ["Bez ściany", true, -4, 100, -400, 0],
  ["Poza kolejką", false, 49, 337, -400, 1],
])
  test("Król — " + reason + " i serwis do przegrywającego przy x=" + x, () => {
    const s = king();
    s.waitingWall = shot;
    step(s, x, y, vx);
    assert.equal(s.reason, reason);
    assert.equal(s.phase, "break");
    assert.equal(s.score[1 - loser], 1);
    assert.equal(s.turn, loser);
    assert.equal(s.balls[0].x, 440);
  });
test("Król — przewaga dwóch punktów i limit zwykłego uderzenia", () => {
  const s = king();
  s.score = [4, 4];
  step(s, 49, s.paddles[0].y, -MAX);
  assert.equal(s.balls[0].vx, MAX);
  step(s, 558, 42, 500);
  assert.equal(s.phase, "break");
  s.phase = "play";
  step(s, -4, 120, -500);
  assert.equal(s.phase, "over");
  assert.equal(s.winner, 1);
});
