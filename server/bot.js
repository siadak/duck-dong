import {
  BOT,
  BOT_RANGE,
  BOT_DASH_RANGE,
  HZ,
  W,
  H,
  INSET,
  LENGTH,
  ANGLE,
  THICK,
  R,
  MOVE,
  FULL,
} from "../public/shared/config.js";
import { revealed, fly, wallBounce, dash } from "../public/shared/physics.js";
import { arm } from "./game.js";
export function makeBot(level) {
  return {
    bot: level,
    nick: "Bot · " + BOT[level].name,
    avatar: { duck: 9, hat: 2 },
    online: true,
    ready: true,
    input: { x: W - INSET, y: H / 2 },
    wait: BOT[level].reaction,
  };
}
export function intercept(ball, p, wall, paddles = [null, p]) {
  if (wall?.blocks) wall = { ...wall, blocks: [...wall.blocks] };
  if (!wall?.blocks && ball.vx <= 0 && (!wall || ball.x < W / 2)) return;
  const height = p.height ?? H,
    b = { ...ball },
    r = b.radius ?? R,
    face = p.x - r - THICK / 2;
  if (b.x > p.x + r) return;
  for (let i = 0; i < HZ * BOT_RANGE; i++) {
    if (b.vx > 0 && b.x >= face)
      return { y: b.y, time: i / HZ + b.stop / 1000 };
    const old = b.x;
    fly(b, 1 / HZ, 1, paddles);
    if (i >= (wall?.warn ?? 0))
      wallBounce(
        b,
        old,
        wall?.blocks
          ? { blocks: wall.blocks }
          : wall && { bricks: wall.bricks, height },
        !!wall?.blocks,
      );
    if (!wall?.blocks && b.vx < 0 && b.x < W / 2) return;
    if (b.y < r || b.y > height - r) {
      b.y = 2 * (b.y < r ? r : height - r) - b.y;
      b.vy *= -1;
    }
  }
}
export function decide(s, level, random = Math.random, slot = 1) {
  if (slot % 2 === 0 && s.paddles.length === 4) {
    const flip = (o) => ({ ...o, x: W - o.x, vx: -o.vx, spin: -o.spin });
    const swap = [1, 0, 3, 2];
    const input = decide(
      {
        ...s,
        paddles: swap.map((i, slot) => ({
          ...flip(s.paddles[i]),
          side: slot % 2,
          slot,
        })),
        balls: s.balls.map(flip),
        items: s.items.map(flip),
        wall: s.wall?.blocks
          ? { ...s.wall, blocks: s.wall.blocks.map(flip) }
          : s.wall,
      },
      level,
      random,
      slot + 1,
    );
    input.x = W - input.x;
    return input;
  }
  const p = s.paddles[slot],
    cfg = BOT[level];
  const hit = s.balls
    .filter((b) => !revealed(b, 1))
    .map((b) => intercept(b, p, s.wall, s.paddles))
    .filter(Boolean)
    .sort((a, b) => a.time - b.time)[0];
  const input = {
    x: W - INSET,
    y:
      (s.height ?? H) *
      (s.paddles.length === 4 ? (slot < 2 ? 0.25 : 0.75) : 0.5),

    dash: false,
    special: false,
  };
  if (!hit || (s.paddles[slot ^ 2]?.bot && hit.y > s.height / 2 !== slot >= 2))
    return input;
  let y = hit.y + (random() * 2 - 1) * cfg.error;
  if (level === "hard") {
    const item = s.items.filter((i) => i.x < p.x).sort((a, b) => b.x - a.x)[0];
    if (item) {
      const angle = Math.atan2(item.y - hit.y, p.x - item.x);
      if (Math.abs(angle) <= ANGLE)
        y -= ((angle / ANGLE) * LENGTH * p.length) / 2;
    }
    input.special =
      p.meter === FULL &&
      (p.special !== "rewind" ||
        Math.abs(hit.y - p.y) > MOVE * hit.time + (LENGTH * p.length) / 2);
  }
  const distance = Math.abs(y - p.y);
  input.y = y;
  input.dash =
    random() < cfg.dash &&
    hit.time <= BOT_DASH_RANGE &&
    distance < (MOVE * hit.time) / 2;
  return input;
}
export function runBot(s, bot, emit, slot = 1) {
  if (s.phase !== "play") {
    bot.wait = BOT[bot.bot].reaction;
    bot.input = { ...s.paddles[slot] };
    return;
  }
  bot.wait -= 1000 / HZ;
  if (bot.wait > 0) return;
  bot.wait += BOT[bot.bot].reaction;
  const own = s.paddles[slot];
  if (bot.bot === "hard" && own.special === "swap" && own.meter === FULL) {
    const { ball, rival } = swapTarget(s, own);
    if (
      ball &&
      rival &&
      (rival.x - ball.x) * ball.vx > 0 &&
      Math.abs(ball.y - rival.y) <= (LENGTH * rival.length) / 2
    ) {
      arm(own, s, emit);
      return;
    }
  }
  const input = (bot.input = decide(s, bot.bot, Math.random, slot));
  const p = s.paddles[slot];
  if (input.special && p.special !== "swap") arm(p, s, emit);
  if (input.dash && dash(p, input)) emit("dash", {});
}
import { swapTarget } from "../public/shared/specials/swap.js";
