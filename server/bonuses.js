import { skills } from "../public/shared/skills.js";
import {
  SKILL_MIN,
  SKILL_MAX,
  SKILL_LIFE,
  USES,
} from "../public/shared/config.js";
import { registry } from "../public/shared/bonuses/index.js";
import {
  W,
  STAR_MIN,
  STAR_MAX,
  STAR_LIFE,
  STAR_METER,
  FULL,
  H,
  R,
  ZONE,
  WALL_WIDTH,
  ITEM_RADIUS,
  SPAWN_MIN,
  SPAWN_MAX,
  MAX_ITEMS,
  GLUE_TIME,
} from "../public/shared/config.js";
import { target } from "../public/shared/physics.js";
export const delay = () =>
  SPAWN_MIN + Math.floor(Math.random() * (SPAWN_MAX - SPAWN_MIN + 1));
export function removeEffect(s, e) {
  const p = s.paddles[e.side],
    b = s.balls.find((ball) => ball.id === e.ball);
  registry.get(e.id).remove({ s, p, b, e });
  Object.assign(p, target(p, p));
  s.effects.splice(s.effects.indexOf(e), 1);
}
function clear(s, condition) {
  for (const e of [...s.effects]) if (condition(e)) removeEffect(s, e);
}
export function endFlight(s, b) {
  b.curve = false;
  b.fire = false;
  b.smash = 1;
  clear(s, (e) => e.ball === b.id && registry.get(e.id).scope === "flight");
}
export function endRally(s, nextBall) {
  // A timed size modifier outlives the rally, even if its ball was a clone.
  const bigUntil = Math.max(
    0,
    ...s.effects.filter((e) => e.id === "big").map((e) => e.expires),
  );
  const owner = s.effects.find(
    (e) => e.id === "big" && e.expires === bigUntil,
  )?.side;
  clear(s, (e) => e.ball !== undefined);
  clear(s, (e) => registry.get(e.id).scope === "rally");
  s.balls = [nextBall];
  if (bigUntil > s.time) {
    const e = { id: "big", ball: nextBall.id, side: owner, expires: bigUntil };
    registry.get(e.id).apply({ s, b: nextBall, e, p: s.paddles[owner] });
    s.effects.push(e);
  }
}
export function grant(s, b, id) {
  const def = registry.get(id);
  const side = def.target === "ja" ? b.last : 1 - b.last;
  const p = s.paddles[side];
  const e = {
    id,
    side,
    expires: def.duration === null ? null : s.time + def.duration,
  };
  if (["flight", "ball"].includes(def.scope)) e.ball = b.id;
  if (def.scope !== "rally")
    clear(
      s,
      (old) =>
        old.id === id &&
        (e.ball === undefined ? old.side === side : old.ball === e.ball),
    );
  def.apply({ s, b, p, e });
  Object.assign(p, target(p, p));
  if (def.duration !== 0) s.effects.push(e);
  return side;
}
export const skillDelay = () =>
  SKILL_MIN + Math.floor(Math.random() * (SKILL_MAX - SKILL_MIN + 1));
export const starDelay = () =>
  STAR_MIN + Math.floor(Math.random() * (STAR_MAX - STAR_MIN + 1));
function position() {
  const left = ZONE + ITEM_RADIUS;
  const x =
    left + Math.random() * (W / 2 - left - WALL_WIDTH / 2 - ITEM_RADIUS);
  return {
    x: Math.random() < 0.5 ? x : W - x,
    y: ITEM_RADIUS + Math.random() * (H - 2 * ITEM_RADIUS),
  };
}
function free(s, item) {
  return ![...s.items, ...s.stars, ...(s.pickup ? [s.pickup] : [])].some(
    (i) => Math.hypot(i.x - item.x, i.y - item.y) < 2 * ITEM_RADIUS,
  );
}
export function advanceBonuses(s) {
  s.time++;
  if (s.pickup?.expires <= s.time) s.pickup = null;
  if (!s.pickup && s.time >= s.skillSpawn) {
    const pos = position(),
      ids = Object.keys(skills);
    if (free(s, pos)) {
      s.pickup = {
        ...pos,
        id: ids[Math.floor(Math.random() * ids.length)],
        expires: s.time + SKILL_LIFE,
      };
      s.skillSpawn = s.time + skillDelay();
    }
  }
  s.stars = s.stars.filter((i) => i.expires > s.time);
  if (s.time >= s.starSpawn) {
    s.starSpawn = s.time + starDelay();
    if (s.stars.length < MAX_ITEMS) {
      let star = position();
      if (!free(s, star)) star = position();
      if (free(s, star)) s.stars.push({ ...star, expires: s.time + STAR_LIFE });
    }
  }
  clear(s, (e) => e.expires !== null && e.expires <= s.time);
  if (s.round) {
    s.spawn++;
    return;
  }
  const pool = s.settings.pool ?? [];
  if (s.settings.bonuses === "off" || !pool.length || s.time < s.spawn) return;
  s.spawn = s.time + delay();
  if (s.items.length >= MAX_ITEMS) return;
  const item = {
    ...position(),
    id: pool[Math.floor(Math.random() * pool.length)],
  };
  if (free(s, item)) s.items.push(item);
}
export function collect(s, b, emit) {
  if (b.last == null) return;
  const item = s.pickup;
  if (
    item &&
    Math.hypot(b.x - item.x, b.y - item.y) <= ITEM_RADIUS + (b.radius ?? R)
  ) {
    Object.assign(s.paddles[b.last], {
      skill: item.id,
      uses: USES,
      charge: 0,
      curving: false,
    });
    s.pickup = null;
    emit("bonus", {
      name: skills[item.id].name,
      description: "LPM · " + USES + " użycia",
      side: b.last,
    });
  }
  for (const star of [...s.stars]) {
    if (Math.hypot(b.x - star.x, b.y - star.y) > ITEM_RADIUS + (b.radius ?? R))
      continue;
    s.stars.splice(s.stars.indexOf(star), 1);
    const p = s.paddles[b.last];
    p.meter = Math.min(FULL, p.meter + STAR_METER);
    emit("star", { ...star, side: b.last });
  }
  for (const item of [...s.items]) {
    if (Math.hypot(b.x - item.x, b.y - item.y) > ITEM_RADIUS + (b.radius ?? R))
      continue;
    s.items.splice(s.items.indexOf(item), 1);
    const side = grant(s, b, item.id);
    const { name, description } = registry.get(item.id);
    emit("bonus", { name, description, side });
  }
}
export function consume(s, id, p, b, input) {
  clear(s, (e) => e.id === id && e.side === p.side);
  if (id === "glue") {
    b.held = p.side;
    b.hold = GLUE_TIME;
    b.pressed = !!p.skill && input.charging;
  }
}
