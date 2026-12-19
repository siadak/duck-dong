import { chooseRound, finishRound } from "./rounds/index.js";
import * as bonuses from "./bonuses.js";
import { specials } from "../public/shared/specials/index.js";
import {
  MODES,
  FULL,
  ARM,
  HIT_METER,
  EDGE_METER,
  LENGTH,
  LOSS_METER,
  WALL_EVERY,
  WALL_WARN,
  BRICKS,
} from "../public/shared/config.js";
import {
  INSET,
  W,
  H,
  START,
  HZ,
  COUNT,
  BREAK,
  LIMITS,
  WIN,
} from "../public/shared/config.js";
import { simulate, move } from "../public/shared/physics.js";
const serve = (side) => [
  { id: 0, x: W / 2, y: H / 2, vx: side ? START : -START, vy: 0, stop: 0 },
];
export function game(options = {}) {
  const paddles = [0, 1].map((side) => ({
    side,
    x: side ? W - INSET : INSET,
    y: H / 2,
    length: 1,
    power: 1,
    special: "super",
    defense: 0,
    meter: 0,
    armed: 0,
    charge: 0,
    smashes: 0,
    skill: null,
    uses: 0,
    dash: 0,
    cooldown: 0,
    vx: 0,
    vy: 0,
  }));
  return {
    skillSpawn: bonuses.skillDelay(),
    pickup: null,
    starSpawn: bonuses.starDelay(),
    stars: [],
    settings: {
      special:
        specials.has(options?.special) || options?.special === "random"
          ? options.special
          : "ban",
      rounds: options?.rounds !== false,
      limit: LIMITS.includes(options?.limit) ? options.limit : WIN,
      wall: options?.wall !== false,
      bonuses:
        options?.bonuses === false
          ? "off"
          : typeof options?.bonuses === "string" &&
              Object.hasOwn(MODES, options.bonuses)
            ? options.bonuses
            : "all",
    },
    effects: [],
    items: [],
    time: 0,
    nextId: 0,
    spawn: bonuses.delay(),
    round: null,
    wall: null,
    paddles,
    balls: serve(Math.random() < 0.5),
    score: [0, 0],
    phase: "waiting",
    ticks: 0,
  };
}
import { begin, advanceDraft } from "./draft.js";
export function playersConnected(s) {
  if (s.phase === "waiting") return begin(s);
  if (["play", "break"].includes(s.phase)) countdown(s);
}
export function countdown(s) {
  s.phase = "count";
  s.ticks = (COUNT * HZ) / 1000;
}
export function arm(p) {
  if (p.meter === FULL && !p.armed) {
    const def = specials.get(p.special);
    if (def.instant) def.apply(null, 0, p);
    else p.armed = ARM;
    p.meter = 0;
  }
}
export function onHit(b, p, incoming, s) {
  if (p.armed) {
    specials.get(p.special).apply(b, incoming, p, s);
    p.meter = 0;
    p.armed = 0;
    return true;
  }
  p.meter = Math.min(
    FULL,
    p.meter +
      HIT_METER +
      (EDGE_METER - HIT_METER) *
        Math.min(1, (2 * Math.abs((b.y ?? p.y) - p.y)) / (LENGTH * p.length)),
  );
  return false;
}
export function tick(s, inputs, emit, bot) {
  if (s.phase === "draft") return advanceDraft(s, bot);
  if (s.phase === "intro") {
    if (!--s.ticks) countdown(s);
    return;
  }
  if (s.phase === "over") return;
  if (s.phase !== "play") {
    s.paddles.forEach((p, i) => move(p, inputs[i], 1 / HZ));
    if (s.ticks && !--s.ticks) s.phase = "play";
    return;
  }
  bonuses.advanceBonuses(s);
  for (const p of s.paddles) if (p.defense) p.defense--;
  const winner = simulate(s, inputs, 1 / HZ, emit, onHit, bonuses);
  for (const p of s.paddles) {
    const def = specials.get(p.special);
    if (def.instant && p[def.id] && !--p[def.id]) def.expire?.(p);
  }
  if (s.wall?.warn) s.wall.warn--;
  for (const p of s.paddles) if (p.armed && !--p.armed) p.meter = FULL;
  if (winner === undefined) return;
  for (const p of s.paddles)
    Object.assign(p, { charge: 0, smashes: 0, dashHit: 0, dash: 0 });
  const previous = s.round;
  s.score[winner] += finishRound(s);
  bonuses.endRally(s, serve(1 - winner)[0]);
  s.phase = s.score[winner] >= s.settings.limit ? "over" : "break";
  s.ticks = s.phase === "over" ? 0 : (BREAK * HZ) / 1000;
  const loser = s.paddles[1 - winner];
  loser.meter = Math.min(FULL, loser.meter + LOSS_METER);
  s.wall = null;
  chooseRound(s, previous);
  if (
    !s.round &&
    s.settings.wall &&
    s.phase !== "over" &&
    (s.score[0] + s.score[1]) % WALL_EVERY === 0
  ) {
    s.wall = { warn: WALL_WARN, bricks: Array(BRICKS).fill(1) };
  }
  emit("point", { side: winner });
}
