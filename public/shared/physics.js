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
  WALL_WIDTH,
  POWER_MAX,
  ULTRA_MAX,
  FAST_RETURN,
  ULTRA_STOP,
  SUPER_GAIN,
  SUPER_MIN,
  DASH_TIME,
  DASH_GAIN,
  DASH_WINDOW,
  DASH_STOP,
  DASH_SPEED,
  DASH_CD,
  CURVE_SPIN,
  POWER_HIT,
  SWING_THRESHOLD,
  SWING_SPIN,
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
    x: clamp(x, left + THICK / 2, left + (p.zone ?? ZONE) - THICK / 2),
    y: clamp(y, half, (p.height ?? H) - half),
  };
}
export function move(p, input, dt) {
  if (p.hold > 0) {
    p.hold -= dt;
    if (p.hold < 1e-9) delete p.hold;
    return;
  }
  if (p.frozen) {
    p.dashHit = 0;
    p.dash = 0;
    return;
  }
  const t = target(p, input),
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
  const speed = MOVE;
  const f = Math.min(1, (speed * dt) / (Math.hypot(dx, dy) || 1));
  p.x += dx * f;
  p.y += dy * f;
}
export function dash(p, input) {
  if (p.hold || p.frozen || p.cooldown > 0) return;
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
export const controlledMove = move;
export function paddleStep(p, input, dt, balls, opponent) {
  const { x, y } = p;
  advanceCooldown(p, dt);
  p.dashHit = Math.max(0, (p.dashHit || 0) - dt);
  controlledMove(p, input, dt, balls, opponent);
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
export function revealed(b) {
  return !!b.fake;
}
export function fly(b, dt, speedFactor = 1, paddles = []) {
  const wind = paddles.reduce(
    (v, p, i) => v + (p?.hurricane ? (i % 2 ? -1 : 1) : 0),
    0,
  );
  if (wind) {
    const before = Math.hypot(b.vx, b.vy);
    b.vx += wind * WIND_FORCE * dt;
    const speed = Math.hypot(b.vx, b.vy);
    // Wind must not truncate an already faster shot.
    const cap = Math.max(before, b.combo ? ULTRA_MAX : POWER_MAX);
    if (speed > cap) {
      b.vx *= cap / speed;
      b.vy *= cap / speed;
    }
  }
  if (b.spin) {
    rotate(b, b.spin * dt);
    b.spin *= Math.pow(0.5, dt / HALF_LIFE);
  }
  b.x += b.vx * dt * speedFactor;
  b.y += b.vy * dt * speedFactor;
}
export function strikeSpeed(b, incoming, superShot = false, push = 1) {
  const powers =
    Number(!!b.fire) +
    Number(!!b.boost) +
    Number(superShot) +
    Number(!!b.tailwind);
  b.combo = powers >= 2;
  if (!powers && incoming > MAX) return Math.max(MAX, incoming * FAST_RETURN);
  const cap = b.combo ? ULTRA_MAX : powers ? POWER_MAX : MAX;
  const base = superShot
    ? Math.max(SUPER_MIN, incoming * SUPER_GAIN)
    : incoming * GAIN * push;
  return Math.min(
    cap,
    base * (b.fire ? DASH_GAIN : 1) * (b.boost ? POWER_HIT : 1),
  );
}
export function hitstop(speed, dash) {
  const base = dash ? DASH_STOP : MAX_STOP;
  if (speed > MAX)
    return (
      base +
      (ULTRA_STOP - base) * clamp((speed - MAX) / (ULTRA_MAX - MAX), 0, 1)
    );
  return dash
    ? base
    : MIN_STOP +
        (MAX_STOP - MIN_STOP) * clamp((speed - START) / (MAX - START), 0, 1);
}
export function reflect(b, p, rival) {
  b.tailwind = !!p.hurricane && !rival?.hurricane;
  const dir = p.side ? -1 : 1;
  const burst = p.dashHit > 0;
  b.fire = burst;
  const push = burst ? 1 : 1 + PUSH * clamp((dir * (p.vx || 0)) / MOVE, 0, 1);
  b.boost = !!p.boost;
  b.curve = !!p.curve;
  b.spin = b.curve
    ? CURVE_SPIN *
      (Math.sign(p.vy) || Math.sign((p.height ?? H) / 2 - b.y) || 1)
    : Math.sign(p.vy || 0) *
      SWING_SPIN *
      clamp(
        (Math.abs(p.vy || 0) / MOVE - SWING_THRESHOLD) / (1 - SWING_THRESHOLD),
        0,
        1,
      );
  const speed = strikeSpeed(b, Math.hypot(b.vx, b.vy), false, push);
  const angle = ANGLE * clamp((b.y - p.y) / ((LENGTH * p.length) / 2), -1, 1);

  b.x = p.x + dir * (THICK / 2 + (b.radius ?? R));
  b.vx = dir * speed * Math.cos(angle);
  b.vy = speed * Math.sin(angle);
  b.stop = hitstop(speed, burst);
}
import { bounceBlock } from "./blocks.js";
export function wallBounce(b, oldX, wall, damage = false) {
  if (!wall || wall.warn) return false;
  if (wall.solid) {
    const edge = wall.x - WALL_WIDTH / 2 - (b.radius ?? R);
    if (b.vx <= 0 || oldX > edge || b.x < edge) return false;
    if (wall.top != null && (b.y + R < wall.top || b.y - R > wall.bottom))
      return false;
    b.x = edge;
    b.vx *= -1;
    b.fire = false;
    return true;
  }
  if (wall.blocks) return bounceBlock(b, wall, b.radius ?? R, damage);
  const r = b.radius ?? R,
    dir = Math.sign(b.vx);
  const face = W / 2 - dir * (r + WALL_WIDTH / 2);
  // A serve starts inside the wall and must be allowed to leave.
  if ((oldX - face) * dir > 0 || (b.x - face) * dir < 0) return false;
  const height = (wall.height ?? H) / wall.bricks.length;
  let hit = false;
  for (let i = 0; i < wall.bricks.length; i++) {
    if (!wall.bricks[i] || b.y + r <= i * height || b.y - r >= (i + 1) * height)
      continue;
    hit = true;
    if (damage) wall.bricks[i] = 0;
  }
  if (!hit) return false;
  b.fire = false;

  b.x = face;
  b.vx *= -1;
  return true;
}
// Limit relative travel per substep, including a paddle moving toward the ball.
export function simulate(s, inputs, dt, emit, onHit = () => false, hooks = {}) {
  const height = s.height ?? H;
  const fastest = Math.max(
    ULTRA_MAX,
    ...s.balls.map((b) => Math.hypot(b.vx, b.vy)),
  );
  const n = Math.ceil(((fastest + Math.hypot(MOVE, DASH_SPEED)) * dt) / STEP),
    h = dt / n;
  const starts = s.paddles.map(({ x, y }) => ({ x, y }));
  s.paddles.forEach((p, j) => {
    paddleStep(p, inputs[j], dt, s.balls, s.paddles[1 - j]);
  });
  for (let i = 0; i < n; i++) {
    s.paddles.forEach((p, j) => {
      p.x = starts[j].x + p.vx * h * (i + 1);
      p.y = clamp(
        starts[j].y + p.vy * h * (i + 1),
        (LENGTH * p.length) / 2,
        height - (LENGTH * p.length) / 2,
      );
    });
    for (const b of s.balls) {
      if (b.gone) continue;
      const r = b.radius ?? R;
      if (b.stop > 0) {
        b.stop = Math.max(0, b.stop - h * 1000);
        continue;
      }
      delete b.origin;
      const oldX = b.x;
      fly(b, h, 1, s.paddles);
      if (wallBounce(b, oldX, s.wall, !b.fake)) {
        hooks.onWall?.(s, b);
        hooks.endFlight?.(s, b);
        emit("wall", b);
        if (s.wall?.blocks?.length === 0) s.wall = null;
      }
      if (b.y < r || b.y > height - r) {
        b.y = clamp(b.y, r, height - r);
        b.vy *= -1;
        emit("wall", b);
      }
      if (hooks.adjudicate) {
        const loser = hooks.adjudicate(s, b, emit);
        if (loser !== undefined) return 1 - loser;
        continue;
      }
      if (b.fake) {
        if (b.x < -r || b.x > W + r) b.gone = true;
        continue;
      }
      if (s.items?.length || s.stars?.length) hooks.collect?.(s, b, emit);
      const team = Number(b.vx > 0);
      let p = contact(s.paddles, b, r);
      if (p) {
        hooks.endFlight?.(s, b);
        const incoming = Math.hypot(b.vx, b.vy);
        reflect(b, p, s.paddles[1 - p.side]);
        b.last = p.slot ?? p.side;
        hooks.consume?.(s, p);
        const special = onHit(b, p, incoming, s);
        emit(special ? "super" : b.fire ? "dashHit" : "hit", b);
      } else if (
        (team ? b.x >= W - r : b.x <= r) &&
        (p = s.paddles.find((q) => q.side === team && q.defense && !q.absent))
      ) {
        hooks.endFlight?.(s, b);

        b.ulti = false;
        b.vx *= -1;
        b.last = p.slot ?? p.side;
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
  if (wall?.blocks) wall = { ...wall, blocks: [...wall.blocks] };
  const r = ball.radius ?? R;
  const height = paddles.find((p) => p?.height)?.height ?? H;
  const elapsed = clamp(elapsedMs, 0, EXTRAPOLATION_MS);
  const dt = Math.max(0, elapsed - ball.stop) / 1000;
  const b = { ...ball, stop: Math.max(0, ball.stop - elapsed) };
  const n =
    !wall && !paddles.length && !b.spin
      ? 1
      : Math.ceil((Math.max(ULTRA_MAX, Math.hypot(b.vx, b.vy)) * dt) / STEP);
  for (let i = 0; i < n; i++) {
    const before = b.x;
    fly(b, dt / n, 1, paddles);
    wallBounce(b, before, wall, !!wall?.blocks && !b.fake);
    if (b.y < r || b.y > height - r) {
      b.y = 2 * (b.y < r ? r : height - r) - b.y;
      b.vy *= -1;
    }
    const p =
      wall?.top != null
        ? contact([paddles[0], null, paddles[1]], b, r, before)
        : contact(paddles, b, r, before);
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
import { START as BASE_SPEED } from "./config.js";
export const pitch = (speed) =>
  2 ** clamp((speed - BASE_SPEED) / (ULTRA_MAX - BASE_SPEED), 0, 1);
function contact(paddles, b, r, before) {
  const dir = Math.sign(b.vx),
    face = THICK / 2 + r;
  let best;
  for (let i = Number(dir > 0); i < paddles.length; i += 2) {
    const p = paddles[i];
    if (
      !p ||
      p.absent ||
      !Number.isFinite(p.x) ||
      Math.abs(b.y - p.y) > (LENGTH * p.length) / 2 + r
    )
      continue;
    if (
      before == null
        ? Math.abs(b.x - p.x) > face
        : (before - p.x) * dir > -face || (b.x - p.x) * dir < -face
    )
      continue;
    if (
      !best ||
      dir * (p.x - best.x) < 0 ||
      (p.x === best.x && Math.abs(b.y - p.y) < Math.abs(b.y - best.y))
    )
      best = p;
  }
  return best;
}
