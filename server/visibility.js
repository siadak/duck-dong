import { PLAYER_COLORS, HZ, HISTORY_MS } from "../public/shared/config.js";
const hidden = (b, s) => s.time >= b.from && s.time < b.until;
export function project(s, side) {
  if (side < 0) return s;
  return {
    ...s,
    balls: s.balls.filter((b) => !(hidden(b, s) && b.hiddenFor === side % 2)),
    paddles: s.paddles.map((p) => {
      if (!p.invisible || p.side === side % 2) return p;
      const { x, y, vx, vy, dirX, dirY, ...visible } = p;
      return visible;
    }),
  };
}
export function transitions(s, previous = new Set()) {
  const active = new Set(),
    events = [];
  function enter(key, p, owner) {
    active.add(key);
    if (!previous.has(key))
      events.push({ x: p.x, y: p.y, color: PLAYER_COLORS[owner] });
  }
  for (const p of s.paddles)
    if (p.invisible) enter("p" + (p.slot ?? p.side), p, p.side);
  for (const b of s.balls) {
    const key = "b" + b.id;
    if (hidden(b, s)) enter(key, b, 1 - b.hiddenFor);
    else if (previous.has(key) && s.phase === "play")
      events.push({ x: b.x, y: b.y, flash: true, color: "#ffffff" });
  }
  return { active, events };
}
// Keep hidden samples on the server until a replay is announced.
export function remember(room, s) {
  const samples = (room.samples ??= new Map());
  if (s.phase === "waiting" || s.phase === "draft" || s.phase === "intro")
    samples.clear();
  for (const [t, frame] of samples)
    if (frame.time < s.time - (HISTORY_MS * HZ) / 1000) samples.delete(t);
  const concealed =
    s.paddles.some((p) => p.invisible) || s.balls.some((b) => hidden(b, s));
  if (s.phase === "play" && !s.paused && concealed) {
    samples.set(
      s.serverNow,
      structuredClone({ time: s.time, balls: s.balls, paddles: s.paddles }),
    );
    return true;
  }
  return concealed;
}
export function safeEffect(type, b, s) {
  if (hidden(b, s) || (s.paddles[b.last]?.invisible && b.x != null))
    return { type, speed: Math.hypot(b.vx, b.vy) };
  return { type, ...b };
}
