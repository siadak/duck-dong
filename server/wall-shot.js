import {
  WALL_MIN_ANGLE,
  WALL_STOP,
  WALL_DASH_STOP,
  TRAINING_STILL_Y,
  TRAINING_JITTER_MIN,
  TRAINING_JITTER_MAX,
} from "../public/shared/config.js";

// Both wall modes reflect to the right. Preserve the final speed and the swing spin.
export function wallShot(
  s,
  b,
  p,
  speed = Math.hypot(b.vx, b.vy),
  random = Math.random,
) {
  let angle = Math.atan2(b.vy, b.vx);
  if (Math.abs(angle) < WALL_MIN_ANGLE) {
    let sign =
      Math.sign(angle) || Math.sign(p.vy) || Math.sign(s.height / 2 - p.y);
    if (!sign) {
      sign = s.nextWallSign ?? 1;
      s.nextWallSign = -sign;
    }
    angle = sign * WALL_MIN_ANGLE;
  }
  if (s.settings.mode === "training") {
    if (s.lastHitY != null && Math.abs(p.y - s.lastHitY) < TRAINING_STILL_Y) {
      const offset =
        (TRAINING_JITTER_MIN +
          random() * (TRAINING_JITTER_MAX - TRAINING_JITTER_MIN)) *
        (random() < 0.5 ? -1 : 1);
      // Don't clamp back to the original angle and recreate the loop.
      angle += Math.abs(angle + offset) < WALL_MIN_ANGLE ? -offset : offset;
    }
    s.lastHitY = p.y;
  }
  b.vx = speed * Math.cos(angle);
  b.vy = speed * Math.sin(angle);
  b.stop = Math.min(b.stop, b.fire ? WALL_DASH_STOP : WALL_STOP);
}
