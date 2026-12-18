import {
  EXTRAPOLATION_MS,
  SNAP_DISTANCE,
  CORRECTION,
  W,
  H,
  ZONE,
  THICK,
  LENGTH,
  R,
  MOVE,
  START,
  MAX,
  GAIN,
  ANGLE,
  MIN_STOP,
  MAX_STOP,
  STEP,
} from "./config.js";
const clamp = (v, a, b) => Math.max(a, Math.min(v, b));
export function target(p, { x, y }) {
  const half = (LENGTH * p.length) / 2,
    left = p.side ? W - ZONE : 0;
  return {
    x: clamp(x, left + THICK / 2, left + ZONE - THICK / 2),
    y: clamp(y, half, H - half),
  };
}
export function move(p, input, dt) {
  const t = target(p, input),
    dx = t.x - p.x,
    dy = t.y - p.y;
  const f = Math.min(1, (MOVE * dt) / (Math.hypot(dx, dy) || 1));
  p.x += dx * f;
  p.y += dy * f;
}
export function reflect(b, p) {
  const speed = Math.min(MAX, Math.hypot(b.vx, b.vy) * GAIN * p.power);
  const angle = ANGLE * clamp((b.y - p.y) / ((LENGTH * p.length) / 2), -1, 1);
  const dir = p.side ? -1 : 1;
  b.x = p.x + dir * (THICK / 2 + R);
  b.vx = dir * speed * Math.cos(angle);
  b.vy = speed * Math.sin(angle);
  b.stop =
    MIN_STOP +
    (MAX_STOP - MIN_STOP) * clamp((speed - START) / (MAX - START), 0, 1);
}
// Limit relative travel per substep, including a paddle moving toward the ball.
export function simulate(s, inputs, dt, emit) {
  const fastest = Math.max(MAX, ...s.balls.map((b) => Math.hypot(b.vx, b.vy)));
  const n = Math.ceil(((fastest + MOVE) * dt) / STEP),
    h = dt / n;
  for (let i = 0; i < n; i++) {
    s.paddles.forEach((p, j) => move(p, inputs[j], h));
    for (const b of s.balls) {
      if (b.stop > 0) {
        b.stop = Math.max(0, b.stop - h * 1000);
        continue;
      }
      b.x += b.vx * h;
      b.y += b.vy * h;
      if (b.y < R || b.y > H - R) {
        b.y = clamp(b.y, R, H - R);
        b.vy *= -1;
        emit("wall", b);
      }
      const p = s.paddles[Number(b.vx > 0)];
      if (
        Math.abs(b.x - p.x) <= THICK / 2 + R &&
        Math.abs(b.y - p.y) <= (LENGTH * p.length) / 2 + R
      ) {
        reflect(b, p);
        emit("hit", b);
      }
      if (b.x < -R || b.x > W + R) return Number(b.x < 0);
    }
  }
}

export function reconcile(predicted, actual, atSend) {
  if (!atSend) return { ...actual };
  const dx = actual.x - atSend.x,
    dy = actual.y - atSend.y;
  if (Math.hypot(dx, dy) > SNAP_DISTANCE) return { ...actual };
  return {
    ...actual,
    ...target(actual, {
      x: predicted.x + dx * CORRECTION,
      y: predicted.y + dy * CORRECTION,
    }),
  };
}

// Only walls are predictable without the server's paddle collision decisions.
export function extrapolateBall(ball, elapsedMs) {
  const elapsed = clamp(elapsedMs, 0, EXTRAPOLATION_MS);
  const dt = Math.max(0, elapsed - ball.stop) / 1000;
  let y = ball.y + ball.vy * dt,
    vy = ball.vy;
  if (y < R || y > H - R) {
    const wall = y < R ? R : H - R;
    y = 2 * wall - y;
    vy = -vy;
  }
  return {
    ...ball,
    x: ball.x + ball.vx * dt,
    y,
    vy,
    stop: Math.max(0, ball.stop - elapsed),
  };
}
