import { bonuses, registry } from "../public/shared/bonuses/index.js";
import {
  W,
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
}
export function advanceBonuses(s) {
  s.time++;
  clear(s, (e) => e.expires !== null && e.expires <= s.time);
  if (s.round) {
    s.spawn++;
    return;
  }
  if (!s.settings.bonuses || s.time < s.spawn) return;
  s.spawn = s.time + delay();
  if (s.items.length >= MAX_ITEMS) return;
  const left = ZONE + ITEM_RADIUS;
  const x =
    left + Math.random() * (W / 2 - left - WALL_WIDTH / 2 - ITEM_RADIUS);
  const item = {
    id: bonuses[Math.floor(Math.random() * bonuses.length)].id,
    x: Math.random() < 0.5 ? x : W - x,
    y: ITEM_RADIUS + Math.random() * (H - 2 * ITEM_RADIUS),
  };
  if (
    !s.items.some(
      (i) => Math.hypot(i.x - item.x, i.y - item.y) < 2 * ITEM_RADIUS,
    )
  )
    s.items.push(item);
}
export function collect(s, b, emit) {
  if (b.last == null) return;
  for (const item of [...s.items]) {
    if (Math.hypot(b.x - item.x, b.y - item.y) > ITEM_RADIUS + (b.radius ?? R))
      continue;
    s.items.splice(s.items.indexOf(item), 1);
    grant(s, b, item.id);
    emit("bonus", { name: registry.get(item.id).name, side: b.last });
  }
}
export function consume(s, id, p, b, input) {
  clear(s, (e) => e.id === id && e.side === p.side);
  if (id === "glue") {
    b.held = p.side;
    b.hold = GLUE_TIME;
    b.pressed = input.charging;
  }
}
