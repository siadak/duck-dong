import {
  pool,
  roundSettings,
  chooseRound,
  finishRound,
} from "./rounds/index.js";
import * as bonuses from "./bonuses.js";
import { specials } from "../public/shared/specials/index.js";
import {
  CLICK_WAIT,
  INTRO,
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
  CLASSIC,
} from "../public/shared/config.js";
import { pickupMode } from "../public/shared/config.js";
import { replayPlan } from "../public/shared/replay.js";
const contacts = new WeakMap();
import { kmh, simulate, move } from "../public/shared/physics.js";
import { DOUBLE_H, DOUBLE_METER } from "../public/shared/config.js";
const serve = (side, height = H) => [
  { id: 0, x: W / 2, y: height / 2, vx: side ? START : -START, vy: 0, stop: 0 },
];
import { newStats, measure, event } from "./stats.js";
export function game(options = {}) {
  const king = options?.mode === "king",
    training = options?.mode === "training",
    doubles = options?.mode === "doubles",
    height = doubles ? DOUBLE_H : H;
  const teams = doubles
    ? [
        [0, 2],
        [1, 3],
      ]
    : [[0], [1]];
  const paddles = Array.from({ length: teams.flat().length }, (_, slot) => {
    const side = slot % 2;
    return {
      slot,
      side,
      height,
      x: side ? W - INSET : INSET,
      y: height * (doubles ? (slot < 2 ? 0.25 : 0.75) : 0.5),
      length: 1,
      power: 1,
      special: "super",
      defense: 0,
      meter: 0,
      armed: 0,
      dash: 0,
      cooldown: 0,
      vx: 0,
      vy: 0,
    };
  });
  if (king)
    for (const p of paddles)
      Object.assign(p, {
        side: 0,
        zone: KING_ZONE,
        x: INSET,
        y: p.slot ? height * 0.75 : height * 0.25,
      });
  if (training) {
    teams[1] = [];
    paddles.length = 1;
  }
  return {
    teams,
    height,
    stats: newStats(paddles.length),
    starSpawn: bonuses.starDelay(),
    stars: [],
    settings: {
      ...(king
        ? { mode: "king" }
        : training
          ? { mode: "training" }
          : doubles
            ? { mode: "doubles" }
            : {}),
      advantage:
        typeof options?.advantage === "boolean"
          ? options.advantage
          : CLASSIC.advantage,
      special: doubles
        ? "ban"
        : specials.has(options?.special) || options?.special === "random"
          ? options.special
          : CLASSIC.special,
      ...roundSettings(options ?? {}),
      limit: LIMITS.includes(options?.limit) ? options.limit : CLASSIC.limit,
      wall: typeof options?.wall === "boolean" ? options.wall : CLASSIC.wall,
      pickups: pickupMode(options?.pickups),
      ...(king || training
        ? {
            wall: false,
            pickups: "off",
            rounds: "off",
            selected: [],
            special: "off",
          }
        : {}),
    },
    effects: [],
    items: [],
    rallyTicks: 0,
    time: 0,
    nextId: 0,
    spawn: bonuses.delay(Math.random, options?.pickups),
    round: null,
    wall: king
      ? { solid: true, x: KING_WALL, top: KING_TOP, bottom: KING_BOTTOM }
      : training
        ? { solid: true, x: W / 2 }
        : null,
    paddles,
    ...(king
      ? kingServe(Number(Math.random() < 0.5))
      : { balls: serve(training ? false : Math.random() < 0.5, height) }),
    score: [0, 0],
    phase: "waiting",
    ticks: 0,
  };
}
import { begin, advanceDraft } from "./draft.js";
export function playersConnected(s) {
  if (s.phase === "waiting") {
    if (s.settings.mode === "king") {
      s.phase = "start";
      s.clicked = [false, false];
      s.ticks = CLICK_WAIT;
      return;
    }
    if (s.settings.mode === "training") {
      s.phase = "start";
      s.clicked = [false];
      s.best ??= 0;
      return;
    }
    s.settings.pool = pool(s.settings);
    return begin(s);
  }
  if (["play", "break"].includes(s.phase)) countdown(s);
}
export function countdown(s) {
  s.phase = "count";
  s.ticks = (COUNT * HZ) / 1000;
}
import { rememberBalls, rewind } from "./rewind.js";
export function arm(p, s, emit) {
  if (s?.wall?.solid) return;
  if (p.meter === FULL && !p.armed) {
    const def = specials.get(p.special);
    if (def.instant) {
      if (def.id === "rewind") {
        if (!s || !rewind(s, p, emit)) return false;
      } else if (def.apply(null, 0, p, s, emit) === false) return;
      p.uses = (p.uses || 0) + 1;
    } else p.armed = ARM;
    p.meter = 0;
  }
}
export function onHit(b, p, incoming, s) {
  b.ulti = !!p.armed && ["super", "teleport", "shadow"].includes(p.special);
  if (p.armed) {
    p.uses = (p.uses || 0) + 1;
    specials.get(p.special).apply(b, incoming, p, s);
    p.meter = 0;
    p.armed = 0;
    return true;
  }
  p.meter = Math.min(
    FULL,
    p.meter +
      (p.height === DOUBLE_H ? DOUBLE_METER : 1) *
        (HIT_METER +
          (EDGE_METER - HIT_METER) *
            Math.min(
              1,
              (2 * Math.abs((b.y ?? p.y) - p.y)) / (LENGTH * p.length),
            )),
  );
  return false;
}
export function skipReplay(s, side) {
  if (!s.replay || !s.paddles[side]) return;
  s.replay.skipped[side] = true;
  if (s.replay.skipped.every(Boolean)) delete s.replay;
}
import { fadeKingRecords } from "./king-records.js";
export function tick(s, inputs, emit, bot) {
  if (s.kingBoard) fadeKingRecords(s.kingBoard);
  if (s.replay) {
    if (!--s.replay.ticks) delete s.replay;
    return;
  }
  if (s.phase === "draft") return advanceDraft(s, bot);
  if (s.phase === "roulette") {
    if (!--s.ticks) {
      s.phase = "intro";
      s.ticks = INTRO;
    }
    return;
  }
  if (s.phase === "intro") {
    if (!--s.ticks) {
      s.phase = "start";
      s.clicked = s.paddles.map(
        (p, i) => !!(p.bot || p.absent || (i === 1 && bot)),
      );
      s.ticks = CLICK_WAIT;
    }
    return;
  }
  if (s.phase === "start") {
    if (
      s.clicked.every(Boolean) ||
      (s.settings.mode !== "training" && !bot && !--s.ticks)
    )
      countdown(s);
    return;
  }
  if (s.phase === "over") return;
  if (["play", "break"].includes(s.phase)) s.stats.ticks++;
  if (s.phase !== "play") {
    s.paddles.forEach((p, i) => move(p, inputs[i], 1 / HZ));
    if (s.ticks && !--s.ticks) s.phase = "play";
    return;
  }
  if (s.settings.mode === "king") return kingStep(s, inputs, emit);
  if (s.settings.mode === "training") return train(s, inputs, emit);
  rememberBalls(s);
  s.rallyTicks++;
  bonuses.advanceBonuses(s);
  for (const p of s.paddles) if (p.defense) p.defense--;
  const winner = simulate(
    s,
    inputs,
    1 / HZ,
    (type, b) => {
      if (["hit", "dashHit", "super"].includes(type)) {
        const p = s.paddles[b.last],
          hits = contacts.get(s) ?? [];
        hits.push({
          time: s.time,
          speed: kmh(Math.hypot(b.vx, b.vy)),
          ulti:
            type === "super" || p.giant || p.hurricane
              ? specials.get(p.special).name
              : null,
        });
        contacts.set(s, hits.slice(-2));
      }
      event(s.stats, type, b);
      emit(type, b);
    },
    onHit,
    bonuses,
  );
  const ball = s.balls.find((b) => !b.fake);
  const scorer =
    winner === undefined
      ? null
      : s.paddles.find(
          (p) =>
            p.side === winner &&
            (p.swapped ||
              p.rewound ||
              p.hurricane ||
              p.giant ||
              (ball?.ulti && ball.last === p.slot)),
        );
  const fromUlti = !!scorer;
  for (const b of s.balls) measure(s.stats, b);
  for (const p of s.paddles) s.stats.sides[p.slot].ultis = p.uses || 0;
  for (const p of s.paddles) {
    const def = specials.get(p.special);
    if (def.instant && p[def.id] && !--p[def.id]) def.expire?.(p);
  }
  if (s.wall?.warn) s.wall.warn--;
  for (const p of s.paddles) if (p.armed && !--p.armed) p.meter = FULL;
  if (winner === undefined) return;
  for (const p of s.paddles) Object.assign(p, { dashHit: 0, dash: 0 });
  const goal = structuredClone({
    balls: s.balls,
    paddles: s.paddles,
    effects: s.effects,
    wall: s.wall,
    score: s.score,
    round: s.round,
    time: s.time,
  });
  for (const p of s.paddles) {
    delete p.rewound;
    delete p.swapped;
  }
  const previous = s.round;
  const points = finishRound(s);
  if (fromUlti) s.stats.sides[scorer.slot].goals += points;
  if (previous)
    for (const slot of s.teams[winner]) s.stats.sides[slot].points += points;
  s.score[winner] += points;
  const plan = replayPlan(s.time, s.rallyTicks, contacts.get(s));
  contacts.delete(s);
  s.rallyTicks = 0;
  s.stats.rally = 0;
  bonuses.endRally(s, serve(1 - winner, s.height)[0]);
  s.phase = wins(s.score[winner], s.score[1 - winner], s.settings)
    ? "over"
    : "break";
  s.ticks = s.phase === "over" ? 0 : (BREAK * HZ) / 1000;
  for (const slot of s.teams[1 - winner]) {
    const loser = s.paddles[slot];
    loser.meter = Math.min(
      FULL,
      loser.meter + LOSS_METER * (s.paddles.length === 4 ? DOUBLE_METER : 1),
    );
  }
  for (const p of s.paddles)
    if (p.returning) {
      delete p.returning;
      delete p.absent;
    }
  s.wall = null;
  chooseRound(s, previous);
  if (
    !s.round &&
    s.settings.wall &&
    s.phase !== "over" &&
    (s.score[0] + s.score[1]) % WALL_EVERY === 0
  ) {
    s.wall = nextObstacle(s);
  }
  const reason = s.phase === "over" ? "final" : fromUlti ? "ulti" : null;
  if (reason)
    s.replay = {
      reason,
      ...plan,
      skipped: s.paddles.map(
        (p, i) =>
          !!(p.bot || p.absent || (s.paddles.length === 2 && i === 1 && bot)),
      ),
      title:
        reason === "final"
          ? "PUNKT MECZOWY"
          : specials.get(scorer.special).name,
      speed: kmh(Math.hypot(ball.vx, ball.vy)),
    };
  emit("point", {
    side: winner,
    replay: !!reason,
    reason,
    goal: reason ? goal : undefined,
  });
}
import { wins } from "../public/shared/score.js";
import { nextObstacle } from "../public/shared/blocks.js";
import { TRAINING_MAX, GAIN, RECORD_NOTICE } from "../public/shared/config.js";
function train(s, inputs, emit) {
  if (s.recordNotice) s.recordNotice--;
  const miss = simulate(s, inputs, 1 / HZ, emit, (b, p, incoming) => {
    const speed = Math.min(TRAINING_MAX, incoming * GAIN);
    const factor = speed / Math.hypot(b.vx, b.vy);
    b.vx *= factor;
    b.vy *= factor;
    s.score[0]++;
    if (s.score[0] === s.best + 1) s.recordNotice = RECORD_NOTICE;
    s.stats.longest = s.score[0];
    return false;
  });
  s.stats.sides[0].speed = Math.max(
    s.stats.sides[0].speed,
    kmh(Math.hypot(s.balls[0].vx, s.balls[0].vy)),
  );
  if (miss !== undefined) s.phase = "over";
}
import {
  KING_ZONE,
  KING_WALL,
  KING_TOP,
  KING_BOTTOM,
} from "../public/shared/config.js";
import { kingServe, kingStep } from "./king.js";
