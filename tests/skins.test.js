import test from "node:test";
import assert from "node:assert/strict";
import { ducks, rainbow, accessories } from "../public/shared/avatar/ducks.js";
test("nowe skiny zachowują stare indeksy i miejsce na dodatki", () => {
  assert.equal(ducks[9][0], "Robo-kaczka");
  assert.equal(ducks.length, 16);
  assert.equal(rainbow.length, 6);
  for (const layers of Object.values(accessories))
    for (const [x, y, pattern] of layers) {
      const rows = pattern.split("/");
      assert.ok(y >= -5 && y + rows.length <= 16);
      assert.ok(rows.every((r) => x + r.length <= 18));
    }
});
test("Kaczork ma osobne warstwy pod dodatkami i nie zasłania emblematu", () => {
  const id = ducks.findIndex(([name]) => name === "Kaczork");
  assert.equal(id, 15);
  assert.equal(accessories[id].length, 5);
  assert.ok(accessories[id].every(([x, y]) => x >= 0 && y >= 0));
});
