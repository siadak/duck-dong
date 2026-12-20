import test from "node:test";
import assert from "node:assert/strict";
import {
  ducks,
  rainbow,
  accessories,
  kaczork,
  arnold,
} from "../public/shared/avatar/ducks.js";
test("nowe skiny zachowują stare indeksy i miejsce na dodatki", () => {
  assert.equal(ducks[9][0], "Robo-kaczka");
  assert.equal(ducks.length, 17);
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

import { hats, positionedHat } from "../public/shared/avatar/hats.js";
test("Kaczork — wszystkie dodatki mieszczą się w portrecie i omijają emblemat", () => {
  for (let i = 1; i < hats.length; i++) {
    const [name, x, y, art] = positionedHat(15, i),
      rows = art.split("/");
    assert.ok(x >= 0 && y >= -5 && y + rows.length <= 16, name);
    assert.ok(
      rows.every((r) => x + r.length <= 18),
      name,
    );
    assert.deepEqual(positionedHat(0, i), hats[i]);
  }
  for (const i of [1, 2]) {
    const [, x, y, art] = positionedHat(15, i);
    assert.equal(art.split("/")[4 - y][9 - x], i === 1 ? "#" : ".");
  }
});
test("Arnold zajmuje nowy indeks 16 i ma sylwetkę 16×16", () => {
  assert.equal(ducks[16][0], "Arnold");
  assert.equal(arnold.length, 16);
  assert.ok(arnold.every((r) => r.length === 16));
  assert.ok(arnold.includes("....##########.."));
  assert.ok(arnold.some((r) => r.includes("avttva")));
});
