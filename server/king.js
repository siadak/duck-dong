import { updateKingRecords } from "./king-records.js";
import {
  KING_STOP,
  KING_DASH_STOP,
  KING_SERVE,
  KING_CUE,
  THICK,
  LENGTH,
  R,
  START,
  H,
  HZ,
  BREAK,
} from "../public/shared/config.js";
import { reflect, simulate, kmh } from "../public/shared/physics.js";
import { wins } from "../public/shared/score.js";
export function kingServe(turn) {
  return {
    turn,
    waitingWall: false,
    wallHits: 0,
    cue: 0,
    balls: [{ id: 0, x: KING_SERVE, y: H / 2, vx: -START, vy: 0, stop: 0 }],
  };
}
function onWall(s) {
  if (!s.waitingWall) return;
  s.turn = 1 - s.turn;
  s.waitingWall = false;
  if (++s.wallHits === 1) s.cue = KING_CUE;
}
function adjudicate(s, b, emit) {
  function lose(text, loser = s.turn) {
    s.reason = text;
    return loser;
  }
  if (b.x > s.wall.x) return lose("Aut za ścianą");
  if (b.x < -R) return lose(s.waitingWall ? "Bez ściany" : "Nie odbił");
  const contacts = s.paddles.filter(
    (p) =>
      Math.abs(p.x - b.x) <= THICK / 2 + R &&
      Math.abs(p.y - b.y) <= LENGTH / 2 + R,
  );
  // Both paddles have equal thickness. Order their edges along the flight.
  contacts.sort(
    (a, c) =>
      (b.vx > 0 ? a.x - c.x : c.x - a.x) ||
      Math.abs(b.y - a.y) - Math.abs(b.y - c.y),
  );
  if (s.waitingWall) {
    if (!contacts.some((p) => p.slot === b.last)) delete b.leaving;
    for (const p of contacts) {
      if (p.slot !== b.last) return lose("Poza kolejką", p.slot);
      // Continuous contact while departing is still the original shot.
      if (!b.leaving || b.vx < 0) return lose("Bez ściany", p.slot);
    }
    return;
  }
  const [p] = contacts;
  if (!p) return;
  if (p.slot !== s.turn) return lose("Poza kolejką", p.slot);
  reflect(b, { ...p, vx: 0 });
  b.stop = Math.min(b.stop, b.fire ? KING_DASH_STOP : KING_STOP);
  b.last = p.slot;
  b.leaving = true;
  s.waitingWall = true;
  s.cue = 0;
  const stats = s.stats.sides[p.slot];
  if (b.fire) stats.dashes++;
  stats.speed = Math.max(stats.speed, kmh(Math.hypot(b.vx, b.vy)));
  s.stats.longest = Math.max(s.stats.longest, ++s.stats.rally);
  updateKingRecords(s, p.slot);
  emit(b.fire ? "dashHit" : "hit", b);
}
export function kingStep(s, inputs, emit) {
  if (s.cue) s.cue--;
  const winner = simulate(s, inputs, 1 / HZ, emit, undefined, {
    onWall,
    adjudicate,
  });
  if (winner === undefined) return;
  const loser = 1 - winner;
  s.score[winner]++;
  s.stats.rally = 0;
  Object.assign(s, kingServe(loser));
  for (const p of s.paddles) p.dash = p.dashHit = 0;
  if (wins(s.score[winner], s.score[loser], s.settings)) {
    s.winner = winner;
    s.phase = "over";
  } else {
    s.phase = "break";
    s.ticks = (BREAK * HZ) / 1000;
  }
  emit("point", { side: winner });
}
