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
  GAP,
  WALL_WIDTH,
  SUPER_MAX,
  CHARGE,
  CHARGE_MOVE,
  SMASH_GAIN,
  DIMINISH,
  DASH_TIME,
  DASH_SPEED,
  DASH_CD,
  SPIN,
  HALF_LIFE,
  MIN_X,
  PUSH,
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
  const dash = Math.min(dt, p.dash || 0);
  if (dash) {
    const distance = MOVE * DASH_SPEED * dash;
    Object.assign(
      p,
      target(p, { x: p.x + p.dirX * distance, y: p.y + p.dirY * distance }),
    );
    p.dash = Math.max(0, p.dash - dt);
    if (dt > dash) move(p, input, dt - dash);
    return;
  }
  const speed = MOVE * (input.charging ? CHARGE_MOVE : 1);
  const f = Math.min(1, (speed * dt) / (Math.hypot(dx, dy) || 1));
  p.x += dx * f;
  p.y += dy * f;
}
export function dash(p, input) {
  if (p.cooldown > 0) return;
  const t = target(p, input),
    x = t.x - p.x,
    y = t.y - p.y,
    d = Math.hypot(x, y);
  if (!d) return;
  Object.assign(p, {
    dirX: x / d,
    dirY: y / d,
    dash: DASH_TIME,
    cooldown: DASH_CD,
  });
}
export function paddleStep(p, input, dt) {
  const { x, y } = p;
  p.cooldown = Math.max(0, p.cooldown - dt);
  p.charge = input.charging ? Math.min(CHARGE, p.charge + dt) : 0;
  move(p, input, dt);
  p.vx = (p.x - x) / dt;
  p.vy = (p.y - y) / dt;
}
export function rotate(b, angle) {
  const speed = Math.hypot(b.vx, b.vy),
    dir = Math.sign(b.vx) || 1;
  const limit = Math.acos(MIN_X);
  const a = clamp(Math.atan2(b.vy, Math.abs(b.vx)) + angle, -limit, limit);
  b.vx = dir * speed * Math.cos(a);
  b.vy = speed * Math.sin(a);
}
export function fly(b, dt) {
  if (b.spin) {
    rotate(b, b.spin * dt);
    b.spin *= Math.pow(0.5, dt / HALF_LIFE);
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
}
export function reflect(b, p) {
  const dir = p.side ? -1 : 1;
  const smash = p.charge
    ? 1 + ((SMASH_GAIN * p.charge) / CHARGE) * DIMINISH ** p.smashes
    : 1;
  if (p.charge) {
    p.smashes++;
    p.charge = 0;
  }
  const push = 1 + PUSH * clamp((dir * (p.vx || 0)) / MOVE, 0, 1);
  b.spin = SPIN * clamp((p.vy || 0) / MOVE, -1, 1);
  const speed = Math.min(
    MAX,
    Math.hypot(b.vx, b.vy) * GAIN * p.power * smash * push,
  );
  const angle = ANGLE * clamp((b.y - p.y) / ((LENGTH * p.length) / 2), -1, 1);

  b.x = p.x + dir * (THICK / 2 + R);
  b.vx = dir * speed * Math.cos(angle);
  b.vy = speed * Math.sin(angle);
  b.stop =
    MIN_STOP +
    (MAX_STOP - MIN_STOP) * clamp((speed - START) / (MAX - START), 0, 1);
}
// Limit relative travel per substep, including a paddle moving toward the ball.
export function wallBounce(b, oldX, wall) {
  if (!wall || wall.warn) return false;
  const r = b.radius ?? R,
    dir = Math.sign(b.vx);
  const face = W / 2 - dir * (r + WALL_WIDTH / 2);
  // A serve starts inside the wall and must be allowed to leave.
  if (
    (oldX - face) * dir > 0 ||
    (b.x - face) * dir < 0 ||
    Math.abs(b.y - wall.y) + r <= GAP / 2
  )
    return false;
  b.x = face;
  b.vx *= -1;
  return true;
}
export function simulate(s, inputs, dt, emit, onHit = () => false) {
  const fastest = Math.max(
    SUPER_MAX,
    ...s.balls.map((b) => Math.hypot(b.vx, b.vy)),
  );
  const n = Math.ceil(((fastest + MOVE * DASH_SPEED) * dt) / STEP),
    h = dt / n;
  const starts = s.paddles.map(({ x, y }) => ({ x, y }));
  s.paddles.forEach((p, j) => paddleStep(p, inputs[j], dt));
  for (let i = 0; i < n; i++) {
    s.paddles.forEach((p, j) => {
      p.x = starts[j].x + p.vx * h * (i + 1);
      p.y = starts[j].y + p.vy * h * (i + 1);
    });
    for (const b of s.balls) {
      if (b.stop > 0) {
        b.stop = Math.max(0, b.stop - h * 1000);
        continue;
      }
      const oldX = b.x;
      fly(b, h);
      if (wallBounce(b, oldX, s.wall)) emit("wall", b);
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
        const incoming = Math.hypot(b.vx, b.vy);
        reflect(b, p);
        emit(onHit(b, p, incoming) ? "super" : "hit", b);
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

// Stop at the visible paddle until the server confirms the bounce.
export function extrapolateBall(ball, elapsedMs, paddles = [], wall) {
  const elapsed = clamp(elapsedMs, 0, EXTRAPOLATION_MS);
  const dt = Math.max(0, elapsed - ball.stop) / 1000;
  const b = { ...ball, stop: Math.max(0, ball.stop - elapsed) };
  const n =
    !paddles.length && !b.spin
      ? 1
      : Math.ceil((Math.hypot(b.vx, b.vy) * dt) / STEP);
  for (let i = 0; i < n; i++) {
    const before = b.x;
    fly(b, dt / n);
    wallBounce(b, before, wall);
    if (b.y < R || b.y > H - R) {
      b.y = 2 * (b.y < R ? R : H - R) - b.y;
      b.vy *= -1;
    }
    const p = paddles[Number(b.vx > 0)];
    if (!p) continue;
    const dir = Math.sign(b.vx),
      face = p.x - dir * (THICK / 2 + R);
    if (
      (before - face) * dir <= 0 &&
      (b.x - face) * dir >= 0 &&
      Math.abs(b.y - p.y) <= (LENGTH * p.length) / 2 + R
    ) {
      b.x = face;
      break;
    }
  }
  return b;
}
