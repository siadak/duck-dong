import { bonuses, registry } from "../public/shared/bonuses/index.js";
import {
  W,
  H,
  R,
  ITEM_RADIUS,
  ZONE,
  WALL_WIDTH,
  STAR_MIN,
  STAR_MAX,
  STAR_LIFE,
  STAR_METER,
  DOUBLE_METER,
  FULL,
  MAX_ITEMS,
  PICKUP_RATES,
  pickupMode,
  ITEM_MIN,
  ITEM_MAX,
  ITEM_LIFE,
} from "../public/shared/config.js";
import { target } from "../public/shared/physics.js";
const between = (lo, hi, rng) => lo + Math.floor(rng() * (hi - lo + 1));
export const starDelay = () => between(STAR_MIN, STAR_MAX, Math.random);
export const delay = (rng = Math.random, mode) =>
  rng() < PICKUP_RATES[pickupMode(mode)]
    ? between(ITEM_MIN, ITEM_MAX, rng)
    : null;
function position(height) {
  const left = ZONE + ITEM_RADIUS,
    x = left + Math.random() * (W / 2 - left - WALL_WIDTH / 2 - ITEM_RADIUS);
  return {
    x: Math.random() < 0.5 ? x : W - x,
    y: ITEM_RADIUS + Math.random() * (height - 2 * ITEM_RADIUS),
  };
}
function clear(s, condition) {
  for (const e of [...s.effects])
    if (condition(e)) {
      const p = s.paddles[e.side];
      registry.get(e.id).remove?.(p, e);
      Object.assign(p, target(p, p));
      s.effects.splice(s.effects.indexOf(e), 1);
    }
}
export function endFlight(s, b) {
  b.fire = b.curve = b.boost = false;
}
export function endRally(s, nextBall) {
  clear(s, (e) => e.ball != null);
  s.balls = [nextBall];
  s.items = [];
  const wait = delay(Math.random, s.settings.pickups);
  s.spawn = wait == null ? null : s.time + wait;
}
export function grant(s, b, id, rng = Math.random) {
  const def = registry.get(id),
    negative =
      def.target === "rywal" || (def.target === "losowo" && rng() < 0.5);
  const targets = negative ? s.teams[1 - (b.last % 2)] : [b.last];
  for (const side of id === "hide" ? targets.slice(0, 1) : targets) {
    const p = s.paddles[side];
    const e = {
      id,
      side,
      negative,
      expires: def.duration == null ? null : s.time + def.duration,
    };
    if (id === "hide") e.ball = b.id;
    clear(
      s,
      (old) =>
        old.id === id &&
        (e.ball != null
          ? old.ball === e.ball
          : old.side === side && old.negative === negative),
    );
    def.apply(p, e, b, s);
    Object.assign(p, target(p, p));
    s.effects.push(e);
  }
  return targets[0];
}
export function consume(s, p) {
  clear(s, (e) => e.side === (p.slot ?? p.side) && e.expires === null);
}
export function advanceBonuses(s) {
  const height = s.height ?? H;
  s.time++;
  clear(s, (e) => e.expires != null && e.expires <= s.time);
  s.stars = s.stars.filter((i) => i.expires > s.time);
  s.items = s.items.filter((i) => i.expires == null || i.expires > s.time);
  const space = (a) =>
    !s.wall?.blocks?.some((b) => distance(b, a.x, a.y) < ITEM_RADIUS) &&
    ![...s.items, ...s.stars].some(
      (i) => Math.hypot(i.x - a.x, i.y - a.y) < 2 * ITEM_RADIUS,
    );
  if (s.time >= s.starSpawn) {
    s.starSpawn = s.time + starDelay();
    let pos = position(s.height);
    if (!space(pos)) pos = position(s.height);
    if (s.stars.length < MAX_ITEMS && space(pos))
      s.stars.push({ ...pos, expires: s.time + STAR_LIFE });
  }
  if (
    pickupMode(s.settings.pickups) === "off" ||
    s.spawn == null ||
    s.time < s.spawn
  )
    return;
  s.spawn = null;
  const limit = s.settings.pickups === "CHAOS" ? MAX_ITEMS : 1;
  while (s.items.length < limit) {
    const pos = position(s.height);
    let attempts = 0;
    while (!space(pos) && attempts++ < height)
      pos.y =
        ITEM_RADIUS + ((pos.y + 2 * ITEM_RADIUS) % (height - 2 * ITEM_RADIUS));
    if (!space(pos)) break;
    s.items.push({
      ...pos,
      id: bonuses[Math.floor(Math.random() * bonuses.length)].id,
      expires: s.time + ITEM_LIFE,
    });
  }
}
export function collect(s, b, emit) {
  if (b.last == null || b.fake) return;
  const touches = (i) =>
    Math.hypot(b.x - i.x, b.y - i.y) <= ITEM_RADIUS + (b.radius ?? R);
  for (const star of [...s.stars])
    if (touches(star)) {
      s.stars.splice(s.stars.indexOf(star), 1);
      const p = s.paddles[b.last];
      p.meter = Math.min(
        FULL,
        p.meter + STAR_METER * (s.paddles.length === 4 ? DOUBLE_METER : 1),
      );
      emit("star", { ...star, side: b.last });
    }
  const index = s.items.findIndex(touches);
  if (index >= 0) {
    const [{ id }] = s.items.splice(index, 1),
      side = grant(s, b, id),
      { name, description } = registry.get(id);
    emit("bonus", { name, description, side, collector: b.last });
  }
}
import { distance } from "../public/shared/blocks.js";
