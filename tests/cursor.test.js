import { test } from "node:test";
import assert from "node:assert/strict";
import { game } from "../server/game.js";
import { relativeCursor, sensitivity } from "../public/shared/cursor.js";
import { H, LENGTH, ZONE, THICK, W } from "../public/shared/config.js";
test("wirtualny kursor: skala i czułość", () => {
  const p = game().paddles[0];
  const delta = { movementX: 12, movementY: -6 };
  const rect = { width: W * 2, height: H * 2 };
  for (const n of [0.5, 1, 1.7, 2]) {
    assert.deepEqual(relativeCursor(p, p, delta, rect, n), {
      x: p.x + 6 * n,
      y: p.y - 3 * n,
    });
  }
  assert.equal(sensitivity("99"), 1);
});
test("obie strefy bez martwego pola po powrocie", () => {
  for (const p of game().paddles) {
    const dir = p.side ? -1 : 1;
    const move = (pos, x, y) =>
      relativeCursor(
        p,
        pos,
        { movementX: x, movementY: y },
        { width: W, height: H },
        1,
      );
    const edge = move(p, dir * 9000, 9000);
    assert.equal(edge.x, p.side ? W - ZONE + THICK / 2 : ZONE - THICK / 2);
    assert.equal(edge.y, H - LENGTH / 2);
    assert.deepEqual(move(edge, -dir, -1), { x: edge.x - dir, y: edge.y - 1 });
  }
});
