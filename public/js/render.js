import { skills } from "../shared/skills.js";
import { SHADOW_ALPHA, TELEPORT_STOP, SKILL_BLINK } from "../shared/config.js";
import { revealed, kmh } from "../shared/physics.js";
import {
  SLOW,
  SPEED_COLORS,
  STAR_BLINK,
  STAR_METER,
  LIGHT,
} from "../shared/config.js";
import { SMASH_FX, GHOSTS } from "../shared/config.js";
const ghosts = [[], []];
import { avatar } from "./avatar.js";
import { visible, fogged } from "./visibility.js";
const registry = new Map();
export function setIcons(icons) {
  registry.clear();
  for (const icon of icons) registry.set(icon.id, icon);
}
import { FOG_ALPHA } from "../shared/config.js";
import { BLINK, FULL, SUPER_STOP } from "../shared/config.js";
import { DASH_CD, CHARGE } from "../shared/config.js";
import {
  HUD,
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
const mask = new OffscreenCanvas(WIDTH, HEIGHT).getContext("2d");
import { hud, beginFrame, label } from "./hud.js";
const c = document.querySelector("#board").getContext("2d");
let layer = c;
c.imageSmoothingEnabled = false;
const scale = WIDTH / W,
  colors = ["#ffdb58", "#50ecd7"];
function rect(x, y, w, h, color) {
  const k = layer === hud ? hud.canvas.width / WIDTH : 1;
  const left = Math.round(x * k),
    top = Math.round(y * k);
  layer.fillStyle = color;
  layer.fillRect(
    left,
    top,
    Math.round((x + w) * k) - left,
    Math.round((y + h) * k) - top,
  );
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
function icon(id, x, y, size = HUD.icon) {
  const def = registry.get(id);
  const unit = size / def.sprite.length;
  rect(x, y, size, size, "#151330");
  def.sprite.forEach((row, j) =>
    [...row].forEach((ch, i) => {
      if (ch !== ".")
        rect(
          x + i * unit,
          y + j * unit,
          Math.ceil(unit),
          Math.ceil(unit),
          ch === "*"
            ? "white"
            : ch === "#"
              ? def.target === "ja"
                ? colors[1]
                : "#ff708b"
              : "#413663",
        );
    }),
  );
}
const charged = [],
  stars = [];
function glyph(rows, x, y, color, size = 1) {
  rows.forEach((row, j) =>
    [...row].forEach((ch, i) => {
      if (ch === "#") rect(x + i * size, y + j * size, size, size, color);
    }),
  );
}
const trails = new Map();
let hit, point, bonus;
export function effect(e) {
  if (e.type === "bonus") bonus = { ...e, t: performance.now() };
  if (e.type === "charged") charged[e.side] = performance.now();
  if (e.type === "star") stars[e.side] = { ...e, t: performance.now() };
  if (e.type === "point") {
    point = { ...e, t: performance.now() };
    trails.clear();
  }
  if (
    e.type === "dashHit" ||
    e.type === "smash" ||
    e.type === "hit" ||
    e.type === "super"
  )
    hit = { ...e, t: performance.now() };
}
import { INTRO, IMPACT, NOTICE } from "../shared/config.js";
function duel(s) {
  const age = INTRO - s.ticks,
    arrival = Math.min(1, age / IMPACT),
    beat = (age - IMPACT) / HZ;
  const shake = beat < 0 ? 0 : Math.max(0, 1 - beat * 4);
  const dx = Math.round(4 * shake * Math.sin(age * 3)),
    dy = Math.round(3 * shake * Math.cos(age * 2));
  c.save();
  c.translate(dx, dy);
  rect(-5, -5, 490, 280, "#12112c");
  for (const i of [0, 1]) {
    const dir = i ? -1 : 1,
      x = i ? 360 : 120,
      color = colors[i];
    const offset = Math.round((1 - arrival) ** 3 * 180);
    c.save();
    c.beginPath();
    c.rect(i ? 240 : 0, 0, 240, 158);
    c.clip();
    for (let y = 0; y < 158; y++) {
      rect(i ? 240 : 0, y, 240, 1, color + "0c");
      for (let j = -1; j < 6; j++)
        rect(
          x + dir * (j * 58 - 145 - y / 2 + ((age / 3) % 58)),
          y,
          20,
          1,
          color + "0a",
        );
    }
    for (let j = 0; j < 20; j++)
      rect(
        x + dir * (((age + j * 73) % 240) - 120),
        (j * 57) % 150,
        5,
        1,
        color + "77",
      );
    c.restore();
    const center = x - dir * offset;
    c.save();
    c.translate(center - dir * 32, 42);
    c.scale(dir * 4, 4);
    avatar(c, s.avatars[i], 0, 0);
    c.restore();
    label(s.names[i], center + dx, 127 + dy, 12, color, 206);
    if (s.elos[i] != null)
      label("Elo " + s.elos[i], center + dx, 145 + dy, 8, "white");
  }
  if (beat >= 0) {
    const zoom = Math.round(18 * Math.sin(Math.min(1, beat * 3) * Math.PI));
    label("VS", 240 + dx, 94 + dy, 32 + zoom, "#ff815e", 132);
  }
  rect(0, 157, 480, 2, "#615593");
  const def = registry.get(s.paddles[0].special);
  glyph(def.sprite, 233, 165, "#ffdb58", 2);
  label("Ulti meczu: " + def.name, 240, 195, 10, "#ffdb58", 462);
  label(def.description, 240, 210, 8, "white", 460);
  if (s.settings.draft.length) {
    label("Zbanowane", 240, 230, 8, "#b8b2e9");
    s.settings.draft.forEach((id, j) => {
      const x = 140 + 200 * j,
        d = registry.get(id);
      glyph(d.sprite, x - 86, 241, "#afa7bc", 2);
      label(d.name, x + 10, 253, 9, "#afa7bc", 158);
      rect(x - 68, 248, 156, 2, "#ff5876");
    });
  }
  if (shake) {
    c.globalAlpha = 0.5 * shake;
    rect(-5, -5, 490, 280, "white");
  }
  c.restore();
}
export function draw(s, t) {
  beginFrame();
  if (s?.phase === "intro") return duel(s);
  if (!s) return scene(t);
  rect(0, 0, WIDTH, HEIGHT, "#12132e");
  c.save();
  const age = t - hit?.t;
  if (age < 150) {
    const force =
      (hit.type !== "hit" ? FX.shake * HUD.superShake : FX.shake) *
      Math.max(
        hit.fire ? 1 : 0,
        (Math.hypot(hit.vx, hit.vy) - START) / (MAX - START),
      ) *
      (1 - age / 150);
    c.translate(
      Math.round(force * Math.sin(age)),
      Math.round(force * Math.cos(age)),
    );
  }
  for (let y = 0; y < HEIGHT; y += 10) rect(WIDTH / 2 - 1, y, 2, 5, "#414365");
  if (
    s.wall &&
    s.phase === "play" &&
    (!s.wall.warn || Math.floor(t / BLINK) % 2)
  ) {
    const h = HEIGHT / s.wall.bricks.length;
    s.wall.bricks.forEach((hp, i) => {
      if (hp)
        rect(
          WIDTH / 2 - 3,
          i * h,
          6,
          h - 1,
          s.wall.warn ? "#ffdb58" : "#ff9572",
        );
    });
  }
  const pickup = s.pickup;
  if (
    pickup &&
    (pickup.expires - s.time > SKILL_BLINK || Math.floor(t / BLINK) % 2)
  ) {
    const x = pickup.x * scale,
      y = pickup.y * scale;
    rect(x - 10, y - 10, 20, 20, "#ff80e8");
    rect(x - 9, y - 9, 18, 18, "#26143c");
    glyph(skills[pickup.id].sprite, x - 7, y - 7, "white", 2);
  }
  for (const p of s.paddles)
    if (p.hurricane) {
      for (let j = 0; j < 28; j++) {
        const x = ((t * 0.35 + j * 71) % 540) - 30;
        rect(
          p.side ? WIDTH - x : x,
          (j * 83) % HEIGHT,
          16 + (j % 18),
          1,
          colors[p.side] + "55",
        );
      }
    }
  for (const star of s.stars)
    if (star.expires - s.time > STAR_BLINK || Math.floor(t / BLINK) % 2)
      glyph(
        [
          "...#...",
          "..###..",
          "#######",
          ".#####.",
          "..###..",
          ".##.##.",
          ".#...#.",
        ],
        star.x * scale - 7,
        star.y * scale - 7,
        "#ffdf45",
        2,
      );
  for (const item of s.items) {
    const size = HUD.itemSize + HUD.pulse * Math.sin(t / HUD.pulseMs);
    icon(item.id, item.x * scale - size / 2, item.y * scale - size / 2, size);
  }
  s.paddles.forEach((p, i) => {
    const x = i ? WIDTH * 0.75 : WIDTH * 0.25;
    rect(i ? WIDTH * 0.7 : 0, 0, WIDTH * 0.3, HEIGHT, "#ffffff05");
    layer = hud;
    if (s.avatars[i]) {
      const k = hud.canvas.width / WIDTH;
      hud.save();
      hud.scale(k, k);
      avatar(hud, s.avatars[i], x - 62, 24);
      hud.restore();
    }
    label(s.names[i] || "…", x, 16, 8, colors[i]);
    label(s.score[i], x, 42, 18, colors[i]);
    if (p.skill) {
      glyph(skills[p.skill].sprite, x + 32, 24, "#ff80e8", 2);
      label("×" + p.uses, x + 58, 36, 8, colors[i]);
    }
    const meterX = x - HUD.meterWidth / 2;
    rect(meterX, HUD.meterY, HUD.meterWidth, HUD.meterHeight, "#444567");
    rect(
      meterX,
      HUD.meterY,
      (HUD.meterWidth * p.meter) / FULL,
      HUD.meterHeight,
      colors[i],
    );
    const def = registry.get(p.special);
    if (s.phase !== "waiting") {
      glyph(def.sprite, meterX - 10, HUD.meterY - 2, colors[i]);
      label(
        def.instant && p[p.special]
          ? def.name + " " + Math.ceil(p[p.special] / HZ) + " s"
          : def.name,
        x,
        HUD.promptY,
        HUD.promptSize,
        colors[i],
      );
    }
    const star = stars[i],
      elapsed = t - star?.t;
    if (elapsed < FX.celebrate) {
      label(
        "+" + STAR_METER.toLocaleString("pl-PL") + "%",
        x + 89,
        39,
        6,
        "white",
      );
      for (let k = 0; k < FX.sparks; k++)
        rect(
          star.x * scale + elapsed * 0.06 * Math.cos(k * 7),
          star.y * scale + elapsed * 0.06 * Math.sin(k * 7),
          2,
          2,
          "#ffdb58",
        );
    }
    if (p.meter === FULL)
      label("SPACE", x + 56, HUD.meterY, HUD.promptSize, "white");
    const active = s.effects.filter((e) => e.side === i);
    active.forEach((e, j) => {
      const row = Math.floor(j / HUD.perRow),
        count = Math.min(HUD.perRow, active.length - row * HUD.perRow);
      const left =
        x +
        ((j % HUD.perRow) - (count - 1) / 2) * (HUD.icon + HUD.iconGap) -
        HUD.icon / 2;
      const top = HUD.effectsY + row * (HUD.icon + HUD.iconGap + 3);
      const frame = registry.get(e.id).target === "ja" ? "#4ae792" : "#ff435f";
      rect(left - 1, top - 1, HUD.icon + 2, HUD.icon + 2, frame);
      icon(e.id, left, top);
      const ratio =
        e.expires === null
          ? 1
          : (e.expires - s.time) / registry.get(e.id).duration;
      rect(left, top + HUD.icon + 2, HUD.icon, 2, "#494464");
      rect(left, top + HUD.icon + 2, HUD.icon * ratio, 2, frame);
    });
    layer = c;
    if (p.defense) rect(i ? WIDTH - 4 : 0, 0, 4, HEIGHT, "#be91ff");
    if (p.shield)
      rect(i ? WIDTH - HUD.barWidth : 0, 0, HUD.barWidth, HEIGHT, colors[i]);
    const len = LENGTH * p.length;
    const px = p.x * scale,
      top = (p.y - len / 2) * scale;
    const path = ghosts[i];
    if (p.dash) {
      path.push({ px, top });
      if (path.length > GHOSTS) path.shift();
    } else path.shift();
    path.forEach((v, j) => {
      c.globalAlpha = (j + 1) / (GHOSTS * 2);
      rect(v.px - 2, v.top, 4, len * scale, colors[i]);
    });
    c.globalAlpha = 1;
    if (p.armed)
      rect(
        px - HUD.glow / 2,
        top - HUD.armedPadding,
        HUD.glow,
        len * scale + 2 * HUD.armedPadding,
        Math.floor(t / BLINK) % 2 ? "#ff52be" : "white",
      );
    if (t - charged[i] < FX.flash)
      rect(px - 6, top - 3, 12, len * scale + 6, "#ffffffaa");
    if (p.charge) {
      c.shadowColor = colors[i];
      c.shadowBlur = (HUD.glow * p.charge) / CHARGE;
      c.globalAlpha = p.charge / CHARGE;
      rect(px - HUD.glow / 2, top, HUD.glow, len * scale, colors[i] + "55");
      c.globalAlpha = 1;
      c.shadowBlur = 0;
      rect(
        px + (i ? -HUD.chargeOffset - HUD.barWidth : HUD.chargeOffset),
        top,
        2,
        len * scale,
        "#424567",
      );
      rect(
        px + (i ? -HUD.chargeOffset - HUD.barWidth : HUD.chargeOffset),
        top,
        2,
        (len * scale * p.charge) / CHARGE,
        "white",
      );
    }
    if (p.cooldown) {
      rect(
        px + (i ? -HUD.dashOffset - HUD.barWidth : HUD.dashOffset),
        top,
        2,
        len * scale,
        "#424567",
      );
      rect(
        px + (i ? -HUD.dashOffset - HUD.barWidth : HUD.dashOffset),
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
      p.frozen
        ? "#aae5ff"
        : t - charged[i] < FX.flash || p.charge === CHARGE
          ? "white"
          : colors[i],
    );
  });
  let fastest = 0;
  for (const b of s.balls) {
    const speed =
      Math.hypot(b.vx, b.vy) * (s.paddles[Number(b.vx > 0)].slow ? SLOW : 1);
    if (!b.fake) fastest = Math.max(fastest, speed);
    if (!visible(b, s.viewer)) {
      trails.delete(b.id);
      continue;
    }
    const alpha = revealed(b, s.viewer) ? SHADOW_ALPHA : 1;
    if (b.origin != null && b.stop > 0) {
      trails.delete(b.id);
      for (const pos of [b.origin, b.x]) {
        const radius = 6 + 14 * (1 - b.stop / TELEPORT_STOP);
        c.strokeStyle = "white";
        c.lineWidth = 2;
        c.strokeRect(
          Math.round(pos * scale - radius),
          Math.round(b.y * scale - radius),
          Math.round(2 * radius),
          Math.round(2 * radius),
        );
      }
    }
    const r = b.radius ?? R,
      ratio = Math.min(1, Math.max(0, (speed - START) / (MAX - START)));
    const color =
      b.smash > 1
        ? "#ff374f"
        : SPEED_COLORS[
            Math.min(
              SPEED_COLORS.length - 1,
              Math.floor(ratio * SPEED_COLORS.length),
            )
          ];
    if (s.phase === "play") {
      const path = trails.get(b.id) ?? [];
      path.push({ x: b.x, y: b.y });
      const limit = Math.round(
        FX.trail * (0.4 + ratio + (b.fire || b.curve ? 0.8 : 0)),
      );
      if (path.length > limit) path.splice(0, path.length - limit);
      trails.set(b.id, path);
      path.forEach(({ x, y }, i) => {
        c.globalAlpha = (alpha * (0.7 * i)) / path.length;
        rect(
          x * scale - 2,
          y * scale - 2,
          4,
          4,
          b.curve
            ? colors[b.last]
            : b.fire
              ? i < path.length / 2
                ? "#ff4521"
                : "#ffb833"
              : color,
        );
      });
      c.globalAlpha = 1;
    }
    c.globalAlpha = alpha;
    if (s.round?.id === "gold")
      rect(
        (b.x - r) * scale - 2,
        (b.y - r) * scale - 2,
        2 * r * scale + 4,
        2 * r * scale + 4,
        "#ffd42a",
      );
    if (b.fire) rect(b.x * scale - 7, b.y * scale - 5, 14, 10, "#ff762d88");
    if (b.duck != null)
      sprite(
        c,
        Math.round(b.x * scale) - HUD.duckSize / 2,
        Math.round(b.y * scale) - HUD.duckSize / 2,
        1,
        Number(b.vx < 0),
      );
    else
      rect(
        (b.x - r) * scale,
        (b.y - r) * scale,
        2 * r * scale,
        2 * r * scale,
        color,
      );
    c.globalAlpha = 1;
  }
  if (fogged(s.paddles, s.viewer)) {
    c.globalAlpha = FOG_ALPHA;
    rect((s.viewer * WIDTH) / 2, 0, WIDTH / 2, HEIGHT, "#656286");
    c.globalAlpha = 1;
  }
  if (hit?.fire && age < SMASH_FX)
    label(
      "DASH!",
      Math.max(24, Math.min(WIDTH - 24, hit.x * scale)),
      Math.min(HEIGHT - 5, hit.y * scale + 17),
      8,
      "#ff8550",
    );
  if (hit?.smash > 1 && age < SMASH_FX)
    label(
      "SMASH! x" + hit.smash.toFixed(1),
      Math.max(48, Math.min(WIDTH - 48, hit.x * scale)),
      Math.max(15, hit.y * scale - 12),
      8,
      "#ffdf45",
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
  if (s.phase === "play" && s.round?.id === "dark") {
    mask.globalCompositeOperation = "source-over";
    mask.fillStyle = "#060516";
    mask.fillRect(0, 0, WIDTH, HEIGHT);
    mask.globalCompositeOperation = "destination-out";
    for (const p of [...s.paddles, ...s.balls]) {
      mask.beginPath();
      mask.arc(p.x * scale, p.y * scale, LIGHT, 0, 2 * Math.PI);
      mask.fill();
    }
    c.drawImage(mask.canvas, 0, 0);
  }
  if (s.phase === "play") {
    layer = hud;
    const pop = age < SMASH_FX && hit.type !== "hit";
    rect(192, 250, 96, 20, "#12132ed9");
    label(
      kmh(fastest) + " km/h",
      240,
      265,
      pop ? 11 : 8,
      pop ? "#ffdb58" : "white",
    );
  }
  if (t - bonus?.t < NOTICE) {
    layer = hud;
    rect(176, 23, 128, 18, "#11112af0");
    label(bonus.name, 240, 36, 7, colors[bonus.side], 124);
    layer = c;
  }
  if (s.phase === "break" && s.round) {
    rect(60, 106, 360, 56, "#13112b");
    label(s.round.name, 240, 129, 10, "#ffdb58");
    label(s.round.description, 240, 149, 6, "white", 350);
  }
  if (s.phase === "count") {
    const def = registry.get(s.paddles[0].special);
    rect(40, 79, 400, 114, "#25234b");
    glyph(def.sprite, 230, 88, "#ffdb58", 3);
    label("Ulti meczu: " + def.name, 240, 129, 12, "#ffdb58", 390);
    label(def.description, 240, 146, 8, "white", 384);
    label(Math.ceil(s.ticks / HZ), 240, 182, 26, "white");
  }
  layer = c;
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
