import { randomInt } from "node:crypto";
import {
  ROOM_LENGTH,
  ROOM_ALPHABET,
  ROOM_WORDS,
  WORD_CHANCE,
} from "../public/shared/config.js";
export function roomCode(rooms, draw = randomInt) {
  if (draw(100) < 100 * WORD_CHANCE) {
    const free = ROOM_WORDS.filter((word) => !rooms.has(word));
    if (free.length) return free[draw(free.length)];
  }
  // Probe from a random start so collisions cannot cause an endless redraw.
  const base = ROOM_ALPHABET.length,
    count = base ** ROOM_LENGTH,
    start = draw(count);
  for (let offset = 0; offset < count; offset++) {
    let n = (start + offset) % count,
      code = "";
    for (let i = 0; i < ROOM_LENGTH; i++) {
      code = ROOM_ALPHABET[n % base] + code;
      n = Math.floor(n / base);
    }
    if (!rooms.has(code) && !ROOM_WORDS.includes(code)) return code;
  }
  return null;
}
