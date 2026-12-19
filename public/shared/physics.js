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
  HZ,
  SLOW,
  DUCK_ANGLE,
  DUCK_INTERVAL,
  WALL_WIDTH,
  SUPER_MAX,
  CHARGE,
  CHARGE_MOVE,
  SMASH_GAIN,
  MIN_CHARGE,
  SMASH_STOP,
  DIMINISH,
  DASH_TIME,
  DASH_GAIN,
  DASH_WINDOW,
  DASH_STOP,
  DASH_SPEED,
  DASH_CD,
  CURVE_SPIN,
  MAGNET_PULL,
  WIND_FORCE,
  HALF_LIFE,
  MIN_X,
  PUSH,
  START,
  MAX,
  KMH_MAX,
  GAIN,
  ANGLE,
  MIN_STOP,
  MAX_STOP,
  STEP,
} from "./config.js";
export const kmh = (speed) => Math.round((speed * KMH_MAX) / MAX);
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
  if (p.frozen) {
    p.dashHit = 0;
    p.dash = 0;
    return;
  }
  const t = target(p, p.reverse ? { ...input, y: H - input.y } : input),
    dx = t.x - p.x,
    dy = t.y - p.y;
  const burst = Math.min(dt, p.dash || 0);
  if (burst) {
    Object.assign(
      p,
      target(p, {
        x: p.x + p.dirX * DASH_SPEED * burst,
        y: p.y + clamp(dy, -MOVE * burst, MOVE * burst),
      }),
    );
    p.dash = Math.max(0, p.dash - dt);
    if (dt > burst) move(p, input, dt - burst);
    return;
  }
  const speed =
    MOVE * (input.charging && p.skill === "smash" ? CHARGE_MOVE : 1);
  const f = Math.min(1, (speed * dt) / (Math.hypot(dx, dy) || 1));
  p.x += dx * f;
  p.y += dy * f;
}
export function dash(p, input) {
  if (p.frozen || p.cooldown > 0) return;
  Object.assign(p, {
    dirX: p.side ? -1 : 1,
    dirY: 0,
    dashHit: DASH_TIME + DASH_WINDOW,
    dash: DASH_TIME,
    cooldown: DASH_CD,
  });
  return true;
}
export function advanceCooldown(p, dt) {
  p.cooldown = Math.max(0, p.cooldown - dt);
  if (p.cooldown < Number.EPSILON * DASH_CD * HZ) p.cooldown = 0;
}
export function paddleStep(p, input, dt) {
  const { x, y } = p;
  advanceCooldown(p, dt);
  p.dashHit = Math.max(0, (p.dashHit || 0) - dt);
  p.curving = p.skill === "curve" && !!input.charging;
  p.charge =
    input.charging && p.skill === "smash" ? Math.min(CHARGE, p.charge + dt) : 0;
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
export function revealed(b, viewer) {
  return (
    b.fake &&
    (viewer === b.last || (viewer ? b.x >= W - ZONE / 2 : b.x <= ZONE / 2))
  );
}
export function fly(b, dt, speedFactor = 1, paddles = []) {
  const receiver = paddles[Number(b.vx > 0)];
  const wind =
    Number(!!paddles[0]?.hurricane) - Number(!!paddles[1]?.hurricane);
  if (wind || receiver?.magnet) {
    if (receiver?.magnet)
      b.vy += MAGNET_PULL * clamp((receiver.y - b.y) / LENGTH, -1, 1) * dt;
    b.vx += wind * WIND_FORCE * dt;
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > SUPER_MAX) {
      b.vx *= SUPER_MAX / speed;
      b.vy *= SUPER_MAX / speed;
    }
  }
  if (b.duck != null) {
    b.duck -= dt;
    if (b.duck <= 0) {
      const speed = Math.hypot(b.vx, b.vy);
      b.vx = Math.sign(b.vx) * speed * Math.cos(DUCK_ANGLE);
      b.vy = -(Math.sign(b.vy) || 1) * speed * Math.sin(DUCK_ANGLE);
      b.duck += DUCK_INTERVAL;
    }
  }
  if (b.spin) {
    rotate(b, b.spin * dt);
    b.spin *= Math.pow(0.5, dt / HALF_LIFE);
  }
  b.x += b.vx * dt * speedFactor;
  b.y += b.vy * dt * speedFactor;
}
export function reflect(b, p) {
  const dir = p.side ? -1 : 1;
  const smash =
    p.skill === "smash" && p.uses > 0 && p.charge + Number.EPSILON >= MIN_CHARGE
      ? 1 + ((SMASH_GAIN * p.charge) / CHARGE) * DIMINISH ** p.smashes
      : 1;
  b.smash = smash;
  if (smash > 1) {
    p.smashes++;
    p.charge = 0;
  }
  const burst = p.dashHit > 0;
  b.fire = burst;
  const push = burst
    ? DASH_GAIN
    : 1 + PUSH * clamp((dir * (p.vx || 0)) / MOVE, 0, 1);
  b.curve = p.skill === "curve" && p.uses > 0 && p.curving;
  b.spin = b.curve
    ? CURVE_SPIN * (Math.sign(p.vy) || Math.sign(H / 2 - b.y) || 1)
    : 0;
  if ((smash > 1 || b.curve) && !--p.uses) {
    p.skill = null;
    p.curving = false;
  }
  const speed = Math.min(
    burst ? SUPER_MAX : MAX,
    Math.hypot(b.vx, b.vy) * GAIN * p.power * smash * push,
  );
  const angle = ANGLE * clamp((b.y - p.y) / ((LENGTH * p.length) / 2), -1, 1);

  b.x = p.x + dir * (THICK / 2 + (b.radius ?? R));
  b.vx = dir * speed * Math.cos(angle);
  b.vy = speed * Math.sin(angle);
  b.stop =
    (smash > 1 ? SMASH_STOP : 0) +
    MIN_STOP +
    (MAX_STOP - MIN_STOP) * clamp((speed - START) / (MAX - START), 0, 1);
  if (burst) b.stop = DASH_STOP;
  return smash > 1;
}
export function wallBounce(b, oldX, wall, damage = false) {
  if (!wall || wall.warn) return false;
  const r = b.radius ?? R,
    dir = Math.sign(b.vx);
  const face = W / 2 - dir * (r + WALL_WIDTH / 2);
  // A serve starts inside the wall and must be allowed to leave.
  if ((oldX - face) * dir > 0 || (b.x - face) * dir < 0) return false;
  const height = H / wall.bricks.length;
  let hit = false;
  for (let i = 0; i < wall.bricks.length; i++) {
    if (!wall.bricks[i] || b.y + r <= i * height || b.y - r >= (i + 1) * height)
      continue;
    hit = true;
    if (damage) wall.bricks[i] = 0;
  }
  if (!hit) return false;
  b.fire = false;
  b.smash = 1;
  b.x = face;
  b.vx *= -1;
  return true;
}
// Limit relative travel per substep, including a paddle moving toward the ball.
export function simulate(s, inputs, dt, emit, onHit = () => false, hooks = {}) {
  const fastest = Math.max(
    SUPER_MAX,
    ...s.balls.map((b) => Math.hypot(b.vx, b.vy)),
  );
  const n = Math.ceil(((fastest + Math.hypot(MOVE, DASH_SPEED)) * dt) / STEP),
    h = dt / n;
  const starts = s.paddles.map(({ x, y }) => ({ x, y }));
  s.paddles.forEach((p, j) => {
    const prev = p.charge;
    paddleStep(p, inputs[j], dt);
    if (prev < CHARGE && p.charge === CHARGE) emit("charged", { side: j });
  });
  for (let i = 0; i < n; i++) {
    s.paddles.forEach((p, j) => {
      p.x = starts[j].x + p.vx * h * (i + 1);
      p.y = clamp(
        starts[j].y + p.vy * h * (i + 1),
        (LENGTH * p.length) / 2,
        H - (LENGTH * p.length) / 2,
      );
    });
    for (const b of s.balls) {
      if (b.gone) continue;
      const r = b.radius ?? R;
      if (b.held != null) {
        const owner = s.paddles[b.held],
          pressed = !!owner.skill && inputs[b.held].charging;
        b.x = owner.x + (owner.side ? -1 : 1) * (THICK / 2 + r);
        b.y = owner.y;
        b.hold -= h;
        if (b.hold <= 0 || (b.pressed && !pressed)) {
          delete b.held;
          delete b.hold;
          delete b.pressed;
          b.stop = 0;
        } else b.pressed = pressed;
        continue;
      }
      if (b.stop > 0) {
        b.stop = Math.max(0, b.stop - h * 1000);
        continue;
      }
      delete b.origin;
      const oldX = b.x;
      fly(b, h, s.paddles[Number(b.vx > 0)].slow ? SLOW : 1, s.paddles);
      if (wallBounce(b, oldX, s.wall, !b.fake)) {
        hooks.endFlight?.(s, b);
        emit("wall", b);
      }
      if (b.y < r || b.y > H - r) {
        b.y = clamp(b.y, r, H - r);
        b.vy *= -1;
        emit("wall", b);
      }
      if (b.fake) {
        if (b.x < -r || b.x > W + r) b.gone = true;
        continue;
      }
      if (s.pickup || s.items?.length || s.stars?.length)
        hooks.collect?.(s, b, emit);
      const p = s.paddles[Number(b.vx > 0)];
      if (
        Math.abs(b.x - p.x) <= THICK / 2 + r &&
        Math.abs(b.y - p.y) <= (LENGTH * p.length) / 2 + r
      ) {
        hooks.endFlight?.(s, b);
        const incoming = Math.hypot(b.vx, b.vy);
        const smashed = reflect(b, p);
        b.last = p.side;
        if (p.glue && !p.armed)
          hooks.consume?.(s, "glue", p, b, inputs[p.side]);
        const special = onHit(b, p, incoming, s);
        emit(
          special ? "super" : b.fire ? "dashHit" : smashed ? "smash" : "hit",
          b,
        );
      } else if (
        (p.shield || p.defense) &&
        (p.side ? b.x >= W - r : b.x <= r)
      ) {
        hooks.endFlight?.(s, b);
        if (!p.defense) hooks.consume?.(s, "shield", p, b);
        b.vx *= -1;
        b.last = p.side;
        emit("wall", b);
      }
      if (b.x < -r || b.x > W + r) return Number(b.x < 0);
    }
  }
  if (s.balls.some((b) => b.gone)) s.balls = s.balls.filter((b) => !b.gone);
}

// Keep the local dash clock even when an older snapshot still shows a dash.
export function syncPaddle(predicted, actual) {
  const { x, y, dash, dirX, dirY, cooldown } = predicted;
  return { ...actual, x, y, dash, dirX, dirY, cooldown };
}

export function reconcile(predicted, actual, atSend) {
  if (!atSend) return { ...actual };
  const dx = actual.x - atSend.x,
    dy = actual.y - atSend.y;
  if (Math.hypot(dx, dy) > SNAP_DISTANCE) return { ...actual };
  return {
    ...syncPaddle(predicted, actual),
    ...target(actual, {
      x: predicted.x + dx * CORRECTION,
      y: predicted.y + dy * CORRECTION,
    }),
  };
}

// Stop at the visible paddle until the server confirms the bounce.
export function extrapolateBall(ball, elapsedMs, paddles = [], wall) {
  if (ball.held != null) return { ...ball };
  const r = ball.radius ?? R;
  const elapsed = clamp(elapsedMs, 0, EXTRAPOLATION_MS);
  const dt = Math.max(0, elapsed - ball.stop) / 1000;
  const b = { ...ball, stop: Math.max(0, ball.stop - elapsed) };
  const n =
    !paddles.length && !b.spin
      ? 1
      : Math.ceil((Math.hypot(b.vx, b.vy) * dt) / STEP);
  for (let i = 0; i < n; i++) {
    const before = b.x;
    fly(b, dt / n, paddles[Number(b.vx > 0)]?.slow ? SLOW : 1, paddles);
    wallBounce(b, before, wall);
    if (b.y < r || b.y > H - r) {
      b.y = 2 * (b.y < r ? r : H - r) - b.y;
      b.vy *= -1;
    }
    const p = paddles[Number(b.vx > 0)];
    if (!p || b.fake) continue;
    const dir = Math.sign(b.vx),
      face = p.x - dir * (THICK / 2 + (b.radius ?? R));
    if (
      (before - face) * dir <= 0 &&
      (b.x - face) * dir >= 0 &&
      Math.abs(b.y - p.y) <= (LENGTH * p.length) / 2 + r
    ) {
      b.x = face;
      break;
    }
  }
  return b;
}
