import test from "node:test";
import assert from "node:assert/strict";
import {
  ducks,
  rainbow,
  accessories,
  kaczork,
} from "../public/shared/avatar/ducks.js";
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
  assert.equal(kaczork.length, 21);
  assert.ok(kaczork.every((row) => row.length === 18));
  for (const x of [8, 13])
    for (let y = 10; y <= 13; y++) assert.equal(kaczork[y][x], "B");
  assert.notEqual(ducks[id][1], ducks[6][1]);
});
