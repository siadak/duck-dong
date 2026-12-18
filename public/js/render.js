import { BLINK, GAP, WALL_WIDTH, FULL, SUPER_STOP } from "../shared/config.js";
import { DASH_CD, CHARGE } from "../shared/config.js";
import {
  W,
  H,
  WIDTH,
  HEIGHT,
  THICK,
  LENGTH,
  R,
  HZ,
  MAX,
  START,
  FX,
} from "../shared/config.js";
import { sprite } from "./sprites.js";
const c = document.querySelector("canvas").getContext("2d");
c.imageSmoothingEnabled = false;
const scale = WIDTH / W,
  colors = ["#ffdb58", "#50ecd7"];
function rect(x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function label(text, x, y, size, color) {
  c.fillStyle = color;
  c.textAlign = "center";
  c.font = "bold " + size + 'px "Press Start 2P",monospace';
  c.fillText(text, x, y, 185);
}
function scene(t) {
  const g = c.createLinearGradient(0, 0, 0, 200);
  ["#141437", "#503882", "#ed7790", "#ffbe71"].forEach((v, i) =>
    g.addColorStop(i / 3, v),
  );
  rect(0, 0, WIDTH, HEIGHT, g);
  for (let i = 1; i < 75; i++)
    rect((i * 113) % 480, (i * i * 7) % 120, 1, 1, "#ffecba");
  for (let y = -62; y <= 62; y++) {
    const r = Math.sqrt(62 ** 2 - y * y);
    if (y < 10 || y % 7) rect(120 - r, 134 + y, r * 2, 1, "#ffcc83");
  }
  for (let x = 0; x < 480; x += 2) {
    const y = 154 + 16 * Math.sin(x / 24) + 7 * Math.cos(x / 10);
    rect(x, y, 2, 60, "#633c72");
    rect(x, 173 + 12 * Math.sin(x / 34), 2, 40, "#38295b");
  }
  rect(0, 186, 480, 84, "#252651");
  for (let i = 0; i < 130; i++)
    rect(
      (i * 71 + t / 130) % 480,
      187 + ((i * i) % 83),
      3 + (i % 18),
      2,
      "#434479",
    );
  for (let i = 0; i < 22; i++)
    rect(
      60 + ((i * 37) % 100) + 5 * Math.sin(t / 500 + i),
      188 + i * 3,
      8 + (i % 25),
      2,
      "#e48893",
    );
  const shade = c.createLinearGradient(175, 0, 320, 0);
  shade.addColorStop(0, "#100d2900");
  shade.addColorStop(1, "#13122f");
  rect(0, 0, 480, 270, shade);
  for (let i = 0; i < 16; i++) {
    const x = i * 4,
      y = 175 + i * 5 + 20 * Math.sin(i);
    rect(x, y, 3, 100, "#13122f");
    if (i % 3 === 0) rect(x - 2, y - 14, 7, 20, "#13122f");
  }
  sprite(c, 66, 79 + Math.round(2 * Math.sin(t / 360)), 7);
  rect(56, 191, 135, 2, "#fff0ad");
}
let trail = [],
  hit,
  point;
export function effect(e) {
  if (e.type === "point") {
    point = { ...e, t: performance.now() };
    trail = [];
  }
  if (e.type === "hit" || e.type === "super")
    hit = { ...e, t: performance.now() };
}
export function draw(s, t) {
  if (!s) return scene(t);
  rect(0, 0, WIDTH, HEIGHT, "#12132e");
  c.save();
  const age = t - hit?.t;
  if (age < 150) {
    const force =
      (hit.type === "super" ? FX.shake * 2 : FX.shake) *
      Math.max(0, (Math.hypot(hit.vx, hit.vy) - START) / (MAX - START)) *
      (1 - age / 150);
    c.translate(
      Math.round(force * Math.sin(age)),
      Math.round(force * Math.cos(age)),
    );
  }
  for (let y = 0; y < HEIGHT; y += 10) rect(WIDTH / 2 - 1, y, 2, 5, "#414365");
  if (
    s.phase === "play" &&
    s.wall &&
    (!s.wall.warn || Math.floor(t / BLINK) % 2)
  ) {
    const x = ((W - WALL_WIDTH) * scale) / 2,
      bottom = (s.wall.y + GAP / 2) * scale;
    const color = s.wall.warn ? "#fa8c73" : "#bdabff";
    rect(x, 0, WALL_WIDTH * scale, (s.wall.y - GAP / 2) * scale, color);
    rect(x, bottom, WALL_WIDTH * scale, HEIGHT - bottom, color);
  }
  s.paddles.forEach((p, i) => {
    const x = i ? WIDTH * 0.75 : WIDTH * 0.25;
    rect(i ? WIDTH * 0.7 : 0, 0, WIDTH * 0.3, HEIGHT, "#ffffff05");
    label(s.names[i] || "…", x, 16, 8, colors[i]);
    label(s.score[i], x, 42, 18, colors[i]);
    rect(x - 30, 47, 60, 3, "#444567");
    rect(x - 30, 47, (60 * p.meter) / FULL, 3, colors[i]);
    if (p.meter === FULL) label("SPACE", x, 59, 6, "white");
    const len = LENGTH * p.length;
    const px = p.x * scale,
      top = (p.y - len / 2) * scale;
    if (p.armed)
      rect(
        px - 5,
        top - 3,
        10,
        len * scale + 6,
        Math.floor(t / BLINK) % 2 ? "#ff52be" : "white",
      );
    if (p.charge) {
      c.shadowColor = colors[i];
      c.shadowBlur = 10;
      rect(px - 4, top, 8, len * scale, colors[i] + "55");
      c.shadowBlur = 0;
      rect(
        px + (i ? -7 : 5),
        top,
        2,
        (len * scale * p.charge) / CHARGE,
        "white",
      );
    }
    if (p.cooldown) {
      rect(px + (i ? -10 : 8), top, 2, len * scale, "#424567");
      rect(
        px + (i ? -10 : 8),
        top,
        2,
        len * scale * (1 - p.cooldown / DASH_CD),
        colors[i],
      );
    }
    rect(
      (p.x - THICK / 2) * scale,
      (p.y - len / 2) * scale,
      THICK * scale,
      len * scale,
      colors[i],
    );
  });
  if (s.phase === "play") {
    trail.push({ ...s.balls[0] });
    if (trail.length > FX.trail) trail.shift();
    trail.forEach(({ x, y }, i) => {
      c.globalAlpha = (i / FX.trail) * 0.5;
      rect(x * scale - 2, y * scale - 2, 4, 4, "#a7dafa");
    });
    c.globalAlpha = 1;
  } else trail = [];
  for (const b of s.balls)
    rect(
      (b.x - R) * scale,
      (b.y - R) * scale,
      2 * R * scale,
      2 * R * scale,
      "white",
    );
  if (age < 200)
    for (let i = 0; i < FX.sparks; i++)
      rect(
        hit.x * scale + age * 0.14 * Math.cos(i * 7),
        hit.y * scale + age * 0.14 * Math.sin(i * 7),
        2,
        2,
        colors[i % 2],
      );
  if (s.phase === "count")
    label(Math.ceil(s.ticks / HZ), 240, 110, 30, "white");
  const elapsed = t - point?.t;
  if (elapsed < FX.celebrate)
    sprite(
      c,
      point.side ? 336 : 96,
      68 - Math.abs(Math.sin(elapsed / 100)) * 16,
      3,
      point.side,
    );
  if (hit?.type === "super" && age < SUPER_STOP)
    rect(0, 0, WIDTH, HEIGHT, "#ff77e955");
  if (elapsed < FX.flash) rect(0, 0, WIDTH, HEIGHT, "#ffffff42");
  c.restore();
}
