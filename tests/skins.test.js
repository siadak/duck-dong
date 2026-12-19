import test from "node:test";
import assert from "node:assert/strict";
import { ducks, rainbow, accessories } from "../public/shared/avatar/ducks.js";
test("nowe skiny zachowują stare indeksy i miejsce na dodatki", () => {
  assert.equal(ducks[9][0], "Robo-kaczka");
  assert.equal(ducks.length, 15);
  assert.equal(rainbow.length, 6);
  for (const layers of Object.values(accessories))
    for (const [x, y, pattern] of layers) {
      const rows = pattern.split("/");
      assert.ok(y >= -5 && y + rows.length <= 16);
      assert.ok(rows.every((r) => x + r.length <= 18));
    }
});
