import {
  INSET,
  W,
  H,
  START,
  HZ,
  COUNT,
  BREAK,
  WIN,
} from "../public/shared/config.js";
import { simulate, move } from "../public/shared/physics.js";
const serve = (side) => [
  { x: W / 2, y: H / 2, vx: side ? START : -START, vy: 0, stop: 0 },
];
export function game() {
  const paddles = [0, 1].map((side) => ({
    side,
    x: side ? W - INSET : INSET,
    y: H / 2,
    length: 1,
    power: 1,
    charge: 0,
    smashes: 0,
    dash: 0,
    cooldown: 0,
    vx: 0,
    vy: 0,
  }));
  return {
    paddles,
    balls: serve(Math.random() < 0.5),
    score: [0, 0],
    phase: "waiting",
    ticks: 0,
  };
}
export function playersConnected(s) {
  if (["waiting", "play", "break"].includes(s.phase)) countdown(s);
}
export function countdown(s) {
  s.phase = "count";
  s.ticks = (COUNT * HZ) / 1000;
}
export function tick(s, inputs, emit) {
  if (s.phase === "over") return;
  if (s.phase !== "play") {
    s.paddles.forEach((p, i) => move(p, inputs[i], 1 / HZ));
    if (s.ticks && !--s.ticks) s.phase = "play";
    return;
  }
  const winner = simulate(s, inputs, 1 / HZ, emit);
  if (winner === undefined) return;
  for (const p of s.paddles)
    Object.assign(p, { charge: 0, smashes: 0, dash: 0 });
  s.balls = serve(1 - winner);
  s.phase = ++s.score[winner] === WIN ? "over" : "break";
  s.ticks = s.phase === "over" ? 0 : (BREAK * HZ) / 1000;
  emit("point", { side: winner });
}
