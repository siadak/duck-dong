import { test } from "node:test";
import assert from "node:assert/strict";
import { roomCode } from "../server/room-code.js";
import { ROOM_WORDS } from "../public/shared/config.js";
test("cztery znaki, zwykły alfabet, kolizje i zwolnienie kodu", () => {
  const rooms = new Map();
  const draw = (n) => (n === 100 ? 25 : 0);
  const first = roomCode(rooms, draw);
  for (let i = 0; i < 64; i++) {
    const code = roomCode(rooms, draw);
    assert.match(code, /^[A-HJKMNP-Z2-9]{4}$/);
    assert.ok(!rooms.has(code));
    rooms.set(code, true);
  }
  rooms.delete(first);
  assert.equal(roomCode(rooms, draw), first);
});
test("25% na wolne słowo z pełnej listy i powrót do zwykłego kodu", () => {
  const rooms = new Set();
  const draw = (n) => (n === 100 ? 24 : 0);
  for (const word of ROOM_WORDS) {
    assert.equal(roomCode(rooms, draw), word);
    rooms.add(word);
  }
  const code = roomCode(rooms, draw);
  assert.match(code, /^[A-HJKMNP-Z2-9]{4}$/);
  assert.ok(!rooms.has(code));
  rooms.delete("SIUR");
  assert.equal(roomCode(rooms, draw), "SIUR");
});
