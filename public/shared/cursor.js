import { W, H, SENSITIVITY } from "./config.js";
import { target } from "./physics.js";
export function sensitivity(value) {
  const n = Number(value);
  return n >= SENSITIVITY.min && n <= SENSITIVITY.max ? n : SENSITIVITY.default;
}
export function relativeCursor(p, position, delta, rect, value) {
  const speed = sensitivity(value);
  return target(p, {
    x: position.x + (delta.movementX * speed * W) / rect.width,
    y: position.y + (delta.movementY * speed * (p.height ?? H)) / rect.height,
  });
}
