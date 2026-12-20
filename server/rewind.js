import {
  HISTORY_TICKS,
  REWIND_TICKS,
  REWIND_MS,
  REWIND_STOP,
} from "../public/shared/config.js";
const paths = new WeakMap();
export function rememberBalls(s) {
  for (const b of s.balls) {
    let ring = paths.get(b);
    if (!ring) {
      ring = { frames: new Array(HISTORY_TICKS), count: 0 };
      paths.set(b, ring);
    }
    const { x, y, vx, vy, spin, last, ulti, fire } = b;
    ring.frames[ring.count++ % HISTORY_TICKS] = {
      x,
      y,
      vx,
      vy,
      spin,
      last,
      ulti,
      fire,
    };
  }
}
export function rewind(s, p, emit) {
  const dir = p.side ? 1 : -1;
  const b = s.balls
    .filter((b) => !b.fake && !b.gone && b.vx * dir > 0)
    .sort((a, b) => dir * (b.x - a.x))[0];
  if (!b) return false;
  const ring = paths.get(b),
    trail = [[b.x, b.y]];
  if (ring) {
    const start = Math.max(0, ring.count - REWIND_TICKS);
    for (let i = ring.count - 1; i >= start; i -= 3) {
      const f = ring.frames[i % HISTORY_TICKS];
      trail.push([f.x, f.y]);
    }
    Object.assign(b, ring.frames[start % HISTORY_TICKS]);
  }
  b.stop = REWIND_MS + REWIND_STOP;
  p.rewound = true;
  emit?.("rewind", { trail });
  return true;
}
