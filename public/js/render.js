import { drawField } from "./fields.js";
import { fieldById } from "../shared/fields/index.js";
import { pingColor } from "./ping.js";
import { revealed, kmh } from "../shared/physics.js";
import {
  OUTLINE,
  SPEED_COLORS,
  STAR_BLINK,
  STAR_METER,
  LIGHT,
} from "../shared/config.js";
import { HIT_FX, GHOSTS } from "../shared/config.js";
const ghosts = [[], [], [], []];
import { avatar } from "./avatar.js";
import { opacity, visibility } from "./visibility.js";
const registry = new Map();
import { ROLL, SHADOW_ALPHA, TELEPORT_STOP } from "../shared/config.js";
import { play } from "./audio.js";
let rounds, loot, pool, lastCard;
export function setIcons(items, defs, roundDefs) {
  rounds = roundDefs;
  loot = items;
  pool = defs;
  const icons = [...items, ...defs];
  registry.clear();
  for (const icon of icons) registry.set(icon.id, icon);
}

import {
  BLINK,
  FULL,
  SUPER_FLASH,
  POWER_MAX,
  ULTRA_COLOR,
  ULTRA_SHAKE,
} from "../shared/config.js";
import { DASH_CD } from "../shared/config.js";
import {
  HUD,
  W,
  H,
  WIDTH,
  HEIGHT as BASE_HEIGHT,
  DOUBLE_H,
  THICK,
  LENGTH,
  R,
  HZ,
  MAX,
  START,
  FX,
} from "../shared/config.js";
import { sprite } from "./sprites.js";
let HEIGHT = BASE_HEIGHT;
const mask = new OffscreenCanvas(WIDTH, HEIGHT).getContext("2d");
import { resize, hud, beginFrame, label } from "./hud.js";
const c = document.querySelector("#board").getContext("2d");
let layer = c;
c.imageSmoothingEnabled = false;
const scale = WIDTH / W,
  colors = [...PLAYER_COLORS, "#ffa12a", "#20bebe"];
import { PLAYER_COLORS, VEIL, HIDE_TIME } from "../shared/config.js";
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
const stars = [];
function glyph(rows, x, y, color, size = 1) {
  rows.forEach((row, j) =>
    [...row].forEach((ch, i) => {
      if (ch === "#") rect(x + i * size, y + j * size, size, size, color);
    }),
  );
}
const trails = new Map();
let hit, point, bonus;
let clouds = [];
export function effect(e) {
  if (e.type === "veil") {
    clouds.push({ ...e, t: performance.now() });
    trails.clear();
  }
  if (e.type === "bonus") bonus = { ...e, t: performance.now() };

  if (e.type === "star") stars[e.side] = { ...e, t: performance.now() };
  if (e.type === "point") {
    point = e.replay ? undefined : { ...e, t: performance.now() };
    hit = undefined;
    bonus = undefined;
    trails.clear();
  }
  if (e.type === "dashHit" || e.type === "hit" || e.type === "super")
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
  label(
    "Do " +
      s.settings.limit +
      (s.settings.advantage ? " · przewaga 2" : " pkt"),
    240,
    145,
    8,
    "white",
    138,
  );
  if (s.cup) label(s.cup.label, 240, 35, 8, "white", 450);
  label("Boisko · " + fieldById(s.field).name, 240, 54, 8, "#50ecd7", 178);
  if (beat >= 0) {
    const zoom = Math.round(18 * Math.sin(Math.min(1, beat * 3) * Math.PI));
    label("VS", 240 + dx, 94 + dy, 32 + zoom, "#ff815e", 132);
  }
  rect(0, 157, 480, 2, "#615593");
  const def = registry.get(s.paddles[0].special);
  glyph(def.sprite, 233, 165, "#ffdb58", 2);
  label("Ulti meczu: " + def.name, 240, 195, 10, "#ffdb58", 462);
  label(def.description, 240, 210, 8, "white", 460);
  label(
    s.settings.pickups !== "off" ? "Znajdźki" : "Bez znajdźek",
    62,
    16,
    8,
    "white",
    118,
  );
  if (s.settings.pickups !== "off")
    label(s.settings.pickups, 62, 29, 8, "#50ecd7", 104);
  if (s.settings.pickups !== "off")
    loot.forEach((d, i) => icon(d.id, 116 + 18 * i, 5, 14));
  const ids = s.settings.pool;
  label(
    ids.length ? s.settings.frequency : "Bez rund",
    306,
    16,
    8,
    "white",
    110,
  );
  ids.forEach((id, i) =>
    glyph(
      rounds.find((r) => r.id === id).sprite,
      370 + i * 20,
      5,
      "#50ecd7",
      2,
    ),
  );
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
import { REWIND_MS } from "../shared/config.js";
import { SWAP_FX } from "../shared/config.js";
let exchange;
export function showSwap(e) {
  exchange = { ...e, t: performance.now() };
  for (const m of e.moves) ghosts[m.slot].length = 0;
}
let tape;
export function showRewind(trail) {
  tape = { trail, t: performance.now() };
}
export function draw(s, t) {
  const two = s?.paddles.length === 4 && s.phase !== "waiting";
  const h = two ? Math.round(DOUBLE_H * scale) : BASE_HEIGHT;
  if (h !== HEIGHT) {
    c.canvas.height = mask.canvas.height = HEIGHT = h;
    c.imageSmoothingEnabled = false;
    c.canvas.closest("section").classList.toggle("doubles", two);
    resize();
  }
  beginFrame();
  if (two && ["roulette", "intro"].includes(s.phase)) return teamIntro(s);
  if (s?.phase === "roulette") {
    rect(0, 0, 480, 270, "#14102e");
    const list = pool.filter((d) => !s.settings.draft.includes(d.id)),
      n = list.length;
    const goal = n * 3 + list.findIndex((d) => d.id === s.paddles[0].special);
    const pos = goal * (1 - (s.ticks / ROLL) ** 2),
      center = Math.round(pos);
    if (lastCard !== center) play("tick");
    lastCard = center;
    label("LOSOWANIE ULTI", 240, 55, 16, "#ffdb58", 400);
    for (let i = center - 2; i <= center + 2; i++) {
      const d = list[(i + n) % n],
        x = Math.round(240 + (i - pos) * 144),
        active = i === center;
      rect(x - 69, 85, 138, 104, active ? "#ffdb58" : "#554f80");
      rect(x - 66, 88, 132, 98, "#29244b");
      glyph(d.sprite, x - 21, 102, active ? "#ffdb58" : "#afa7bc", 6);
      label(d.name, x, 168, 8, "white", 130);
    }
    rect(236, 199, 8, 8, "#ffdb58");
    return;
  }
  if (lastCard != null) {
    if (s?.phase === "intro") play("accent");
    lastCard = null;
  }
  if (s?.phase === "intro") return duel(s);
  if (!s) return scene(t);
  c.save();
  c.scale(1, HEIGHT / BASE_HEIGHT);
  drawField(c, s.field, t);
  c.restore();
  if (s.wall?.solid) return wallGame(s, t);
  c.save();
  const age = t - hit?.t;
  if (age < 150) {
    const force =
      (Math.hypot(hit.vx, hit.vy) > POWER_MAX + 1e-8 ? ULTRA_SHAKE : 1) *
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
  if (tape && t - tape.t < REWIND_MS) {
    const k = (t - tape.t) / REWIND_MS;
    for (let y = 0; y < HEIGHT; y += 4) rect(0, y, WIDTH, 1, "#b5efff24");
    tape.trail.forEach(([x, y], i) =>
      rect(
        x * scale - 2,
        y * scale - 2,
        4,
        4,
        Math.abs(i / tape.trail.length - k) < 0.15 ? "#fff" : "#ad83fe99",
      ),
    );
  }
  if (!s.replaying) veil(s, t);
  for (let y = 0; y < HEIGHT; y += 10) rect(WIDTH / 2 - 1, y, 2, 5, "#414365");
  if (
    s.wall &&
    s.phase === "play" &&
    (!s.wall.warn || Math.floor(t / BLINK) % 2)
  ) {
    if (s.wall.blocks)
      for (const b of s.wall.blocks)
        rect(
          (b.x - WALL_WIDTH / 2) * scale,
          (b.y - BLOCK_HEIGHT / 2) * scale,
          WALL_WIDTH * scale,
          BLOCK_HEIGHT * scale - 1,
          s.wall.warn ? "#ffdb58" : "#ff9572",
        );
    else {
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
    if (p.absent) return;
    if (two) {
      const x = i % 2 ? 375 : 105,
        y = i < 2 ? 12 : HEIGHT - 20;
      layer = hud;
      label(
        s.names[i] + " · " + (s.pings[i] ?? "–") + " ms",
        x,
        y,
        7,
        colors[i],
        186,
      );
      rect(x - 90, y + 2, 180, 3, "#444567");
      rect(x - 90, y + 2, (180 * p.meter) / FULL, 3, colors[i]);
      label(
        (p.meter === FULL ? "SPACE · " : "") + registry.get(p.special)?.name,
        x,
        y + 14,
        7,
        colors[i],
      );
      s.effects
        .filter((e) => e.side === i)
        .forEach((e, j) =>
          glyph(
            registry.get(e.id).sprite,
            x - 88 + j * 10,
            i < 2 ? y + 17 : y - 18,
            colors[i],
          ),
        );
      if (i < 2) label(s.score[i], 220 + 40 * i, 22, 16, colors[i], 36);
    } else {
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
      label(s.names[i] || "…", x - 18, 16, 8, colors[i], 138);
      if (s.pings[i] != null)
        label(s.pings[i] + " ms", x + 80, 16, 8, pingColor(s.pings[i]), 60);
      label(s.score[i], x, 42, 18, colors[i]);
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
        const frame = !e.negative ? "#4ae792" : "#ff435f";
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
    }
    layer = c;
    if (p.defense) rect(i % 2 ? WIDTH - 4 : 0, 0, 4, HEIGHT, "#be91ff");
    const len = LENGTH * p.length;
    const px = p.x * scale,
      top = (p.y - len / 2) * scale;
    const path = ghosts[i];
    const alpha = opacity(p, s.viewer);
    const bubble = bubbles[i];
    if (!s.replaying && alpha && bubble?.until > t) {
      const x = Math.min(435, Math.max(45, px)),
        y = top > 20 ? top - 6 : top + len * scale + 16;
      rect(x - 42, y - 12, 84, 16, colors[i]);
      label(bubble.text, x, y, 8, "#100e28", 80);
    }
    if (!alpha) {
      path.length = 0;
      return;
    }
    if (two)
      label(
        s.names[i],
        Math.max(46, Math.min(WIDTH - 46, px)),
        top < 37 ? top + len * scale + 11 : top - 4,
        6,
        colors[i],
        90,
      );
    const swap = exchange?.moves.find((m) => m.slot === i),
      ageSwap = t - exchange?.t;
    if (swap && ageSwap < SWAP_FX) {
      c.save();
      c.globalAlpha = 1 - ageSwap / SWAP_FX;
      if (Math.floor(ageSwap / 60) % 2 === 0)
        rect(px - 4, top - 2, 8, len * scale + 4, colors[exchange.owner]);
      for (let j = 0; j <= 24; j++) {
        const u = j / 24;
        rect(
          (swap.from.x + (swap.x - swap.from.x) * u) * scale - 1,
          (swap.from.y + (swap.y - swap.from.y) * u) * scale - 1,
          3,
          3,
          colors[exchange.owner],
        );
      }
      c.restore();
    }
    if (p.dash) {
      path.push({ px, top });
      if (path.length > GHOSTS) path.shift();
    } else path.shift();
    path.forEach((v, j) => {
      c.globalAlpha = (alpha * (j + 1)) / (GHOSTS * 2);
      rect(v.px - 2, v.top, 4, len * scale, colors[i]);
    });
    c.globalAlpha = alpha;
    if (p.armed)
      rect(
        px - HUD.glow / 2,
        top - HUD.armedPadding,
        HUD.glow,
        len * scale + 2 * HUD.armedPadding,
        Math.floor(t / BLINK) % 2 ? "#ff52be" : "white",
      );
    if (p.cooldown) {
      rect(
        px + (i % 2 ? -HUD.dashOffset - HUD.barWidth : HUD.dashOffset),
        top,
        2,
        len * scale,
        "#424567",
      );
      rect(
        px + (i % 2 ? -HUD.dashOffset - HUD.barWidth : HUD.dashOffset),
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
      swap && ageSwap < SWAP_FX && Math.floor(ageSwap / 60) % 2 === 0
        ? colors[exchange.owner]
        : p.frozen && !p.invisible
          ? "#aae5ff"
          : colors[i],
    );
    c.globalAlpha = 1;
  });
  let fastest = 0;
  for (const b of s.balls) {
    const speed = Math.hypot(b.vx, b.vy);
    if (!b.fake) fastest = Math.max(fastest, speed);
    const view = visibility(b, s.viewer, s.time);
    if (view !== "normal") {
      if (view === "outline") {
        c.globalAlpha = s.viewer < 0 ? 1 : OUTLINE;
        rect(b.x * scale - 3, b.y * scale - 3, 6, 6, colors[1 - b.hiddenFor]);
        c.strokeStyle = colors[1 - b.hiddenFor];
        c.lineWidth = 1;
        c.strokeRect(
          Math.round(b.x * scale) - 3,
          Math.round(b.y * scale) - 3,
          6,
          6,
        );
        c.globalAlpha = 1;
      }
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
      SPEED_COLORS[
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
          b.boost
            ? "#ff374f"
            : b.curve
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
    if (b.fake) {
      c.globalAlpha = 0.35 + 0.25 * Math.sin(t / 55);
      c.strokeStyle = "white";
      c.lineWidth = 1;
      c.strokeRect(
        Math.round((b.x - r) * scale) - 1,
        Math.round((b.y - r) * scale) - 1,
        2 * r * scale + 2,
        2 * r * scale + 2,
      );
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
    rect(
      (b.x - r) * scale,
      (b.y - r) * scale,
      2 * r * scale,
      2 * r * scale,
      color,
    );
    c.globalAlpha = 1;
  }
  if (hit?.boost && age < HIT_FX)
    label(
      "SUPER!",
      Math.max(30, Math.min(WIDTH - 30, hit.x * scale)),
      Math.max(15, hit.y * scale - 12),
      8,
      "#ff5264",
    );
  if (hit?.fire && age < HIT_FX)
    label(
      "DASH!",
      Math.max(24, Math.min(WIDTH - 24, hit.x * scale)),
      Math.min(HEIGHT - 5, hit.y * scale + 17),
      8,
      "#ff8550",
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
    for (const p of [
      ...s.paddles.filter((p) => !p.absent && opacity(p, s.viewer)),
      ...s.balls,
    ]) {
      mask.beginPath();
      mask.arc(p.x * scale, p.y * scale, LIGHT, 0, 2 * Math.PI);
      mask.fill();
    }
    c.drawImage(mask.canvas, 0, 0);
  }
  if (s.cup && s.phase === "play")
    label(s.cup.label, 240, 244, 8, "white", 420);
  if (s.phase === "play" && !s.replaying) {
    const [a, b] = matchPoints(s);
    if (a || b) {
      const color = a && b ? "white" : colors[Number(b)];
      c.save();
      c.globalAlpha = 0.6 + 0.35 * Math.sin(t / 160);
      c.strokeStyle = color;
      c.lineWidth = 5;
      c.strokeRect(1, 1, WIDTH - 2, HEIGHT - 2);
      c.restore();
      if (s.rallyTicks < MATCH_NOTICE)
        label("PIŁKA MECZOWA", 240, 98, 12, color, 260);
    }
  }
  if (s.phase === "play" && !s.replaying && s.balls.length) {
    layer = hud;
    const pop = age < HIT_FX && hit.type !== "hit";
    const ultra = fastest > POWER_MAX + 1e-8;
    rect(148, HEIGHT - 20, 184, 20, "#12132ed9");
    label(
      (ultra ? "ULTRA " : "") + kmh(fastest) + " km/h",
      240,
      HEIGHT - 5,
      pop ? 11 : 8,
      ultra ? ULTRA_COLOR : pop ? "#ffdb58" : "white",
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
  if (s.phase === "start") {
    for (const i of s.paddles.keys())
      label(
        s.clicked[i] ? "✓ Gotowy" : "Czeka",
        120 + (i % 2) * 240,
        i < 2 ? 101 : 214,
        10,
        colors[i],
      );
    if (!s.bot) label(Math.ceil(s.ticks / HZ) + " s", 240, 190, 12, "white");
  }
  if (s.phase === "count") {
    const def = registry.get(
      s.paddles[s.viewer]?.special ?? s.paddles[0].special,
    );
    rect(40, 79, 400, 114, "#25234b");
    glyph(def.sprite, 230, 88, "#ffdb58", 3);
    label(
      (two ? "Ulti: " : "Ulti meczu: ") + def.name,
      240,
      129,
      12,
      "#ffdb58",
      390,
    );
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
  if (hit?.type === "super" && age < SUPER_FLASH)
    rect(0, 0, WIDTH, HEIGHT, "#ff77e955");
  if (elapsed < FX.flash) rect(0, 0, WIDTH, HEIGHT, "#ffffff42");
  c.restore();
}
import { matchPoints } from "../shared/score.js";
import { MATCH_NOTICE } from "../shared/config.js";
import { EMOTE_MS } from "../shared/config.js";
const bubbles = [];
export function showEmote(side, text) {
  bubbles[side] = { text, until: performance.now() + EMOTE_MS };
}
function veil(s, t) {
  c.save();
  for (const e of s.effects) {
    if (e.id === "invisible" && s.viewer % 2 === 1 - (e.side % 2)) {
      c.globalAlpha = VEIL.zone * (1 + 0.15 * Math.sin(t / 110));
      rect(
        e.side % 2 ? WIDTH * 0.7 : 0,
        0,
        WIDTH * 0.3,
        HEIGHT,
        colors[e.side],
      );
      c.globalAlpha = 1;
    }
    const left = e.expires - s.time;
    if (e.id !== "hide" || left > HIDE_TIME || left <= 0) continue;
    if (s.viewer % 2 === e.side % 2) {
      const g = c.createRadialGradient(240, 135, 80, 240, 135, 275);
      g.addColorStop(0, "transparent");
      g.addColorStop(1, colors[1 - e.side]);
      c.globalAlpha = VEIL.edge;
      c.fillStyle = g;
      c.fillRect(0, 0, WIDTH, HEIGHT);
      c.globalAlpha = 1;
    }
    icon("hide", 220, 3, 14);
    for (let j = 0; j < 14; j++) rect(220 + j, 16 - j, 2, 2, "#ff596b");
    label(Math.ceil(left / HZ) + " s", 251, 14, 8, "white", 32);
  }
  clouds = clouds.filter((e) => t - e.t < (e.flash ? VEIL.flash : VEIL.smoke));
  for (const e of clouds) {
    const f = Math.max(0, (t - e.t) / (e.flash ? VEIL.flash : VEIL.smoke));
    c.globalAlpha = 1 - f;
    for (let j = 0; j < 22; j++) {
      const r = ((3 + f * 16) * (1 + (j % 4))) / 4;
      rect(
        e.x * scale + Math.sin(j * 7) * r,
        e.y * scale + Math.cos(j * 7) * r - (e.flash ? 0 : 10 * f),
        4,
        4,
        e.color,
      );
    }
  }
  c.restore();
}
import { WALL_WIDTH, BLOCK_HEIGHT } from "../shared/config.js";
function teamIntro(s) {
  rect(0, 0, WIDTH, HEIGHT, "#14102e");
  const rolling = s.phase === "roulette",
    list = pool.filter((d) => !s.settings.draft.includes(d.id));
  label(
    rolling ? "LOSOWANIE ULTI" : "DEBEL  2 × 2",
    240,
    30,
    16,
    "#ffdb58",
    430,
  );
  s.paddles.forEach((p, i) => {
    const x = i % 2 ? 356 : 124,
      y = i < 2 ? 48 : 173,
      color = colors[i];
    const goal =
      (3 + i) * list.length + list.findIndex((d) => d.id === p.special);
    const d = rolling
      ? list[Math.round(goal * (1 - (s.ticks / ROLL) ** 2)) % list.length]
      : registry.get(p.special);
    rect(x - 110, y, 220, 116, color);
    rect(x - 108, y + 2, 216, 112, "#25234b");
    c.save();
    c.translate(x - 41, y + 9);
    c.scale(2, 2);
    avatar(c, s.avatars[i], 0, 0);
    c.restore();
    glyph(d.sprite, x + 13, y + 12, color, 4);
    label(s.names[i], x, y + 60, 9, color, 200);
    label(d.name, x, y + 77, 8, "white", 204);
    const words = d.description.split(" ");
    let line = "",
      n = 0;
    for (const word of [...words, " ".repeat(33)]) {
      if ((line + word).length > 32) {
        if (n < 3) label(line.trim(), x, y + 90 + 9 * n++, 6, "#cec6ff", 204);
        line = "";
      }
      line += word + " ";
    }
  });
  label(
    "Bany · " + s.settings.draft.map((id) => registry.get(id).name).join(" / "),
    240,
    328,
    8,
    "white",
    465,
  );
}
let ballPath = [];
function wallGame(s, t) {
  if (s.settings.mode === "king") return drawKing(s, t);
  const b = s.balls[0],
    x = s.wall.x * scale;
  const w = WALL_WIDTH * scale;
  rect(x - w / 2, 0, w, HEIGHT, "#d1ceff");
  const p = s.paddles[0];
  rect(
    p.x * scale - 2,
    (p.y - LENGTH / 2) * scale,
    4,
    LENGTH * scale,
    p.dash ? "white" : colors[0],
  );
  label("ODBICIA", 360, 66, 8, colors[0]);
  label(s.score[0], 360, 118, 32, "white");
  label(kmh(Math.hypot(b.vx, b.vy)) + " km/h", 360, 159, 12, colors[1]);
  label("Rekord · " + Math.max(s.best, s.score[0]), 360, 197, 8, "white");
  if (s.recordNotice) label("NOWY REKORD!", 360, 229, 10, colors[0]);
  drawWallBall(s, b, "white");
  if (s.phase === "count")
    label(Math.ceil(s.ticks / HZ), 120, 145, 32, "white");
}
function drawWallBall(s, b, color) {
  if (s.phase !== "play") ballPath = [];
  if (!s.paused && s.phase === "play")
    ballPath.push([b.x * scale, b.y * scale]);
  if (ballPath.length > 10) ballPath.shift();
  ballPath.forEach(([x, y], j) => {
    c.globalAlpha = j / 16;
    rect(x - 2, y - 2, 4, 4, color);
  });
  c.globalAlpha = 1;
  rect(b.x * scale - 3, b.y * scale - 3, 6, 6, color);
}
function drawKing(s, t) {
  const x = s.wall.x * scale,
    top = s.wall.top * scale,
    bottom = s.wall.bottom * scale,
    w = WALL_WIDTH * scale;
  const active = colors[s.turn];
  rect(x, 0, WIDTH - x, HEIGHT, "#06051d99");
  rect(x - w / 2, top, w, bottom - top, "#f7f4ff");
  for (let y = 0; y < HEIGHT; y += 8) rect(x - 1, y, 2, 4, "#9989bb80");
  label("AUT", 409, 14, 7, "#a399c1", 100);
  s.paddles.forEach((p, i) => {
    const px = p.x * scale,
      py = (p.y - LENGTH / 2) * scale,
      own = s.turn === i,
      color = colors[i],
      tx = Math.min(300, Math.max(51, px));
    c.globalAlpha = own ? 0.82 + 0.18 * Math.sin(t / 105) : 0.45;
    if (own) rect(px - 4, py - 2, 8, LENGTH * scale + 4, color + "44");
    rect(px - 2, py, 4, LENGTH * scale, p.dash ? "white" : color);
    c.globalAlpha = 1;
    const y = py < 27 ? py + LENGTH * scale + 12 : py - 7;
    label(s.names[i], tx, y, 7, color, 98);
    if (own) {
      label("RUCH", tx, y + (py < 27 ? 11 : -11), 7, color, 58);
      for (let j = 0; j < 4; j++)
        rect(
          px - 3 + j,
          py < 27 ? py + LENGTH * scale + 5 - j : py - 5 + j,
          7 - j * 2,
          1,
          color,
        );
    }
    label(s.names[i], 396, 34 + 22 * i, 8, color, 99);
    label(s.score[i], 460, 36 + 22 * i, 13, color, 32);
  });
  drawWallBall(s, s.balls[0], active);
  if (s.viewer === s.turn) {
    c.strokeStyle = active;
    c.lineWidth = 2;
    c.strokeRect(1, 1, WIDTH - 2, HEIGHT - 2);
    if (s.cue) label("TWÓJ RUCH", 242, 35, 12, active, 170);
  }
  if (s.phase === "count")
    label(Math.ceil(s.ticks / HZ), 165, 144, 28, "white");
  if (s.phase === "break") {
    rect(53, 114, 234, 37, "#16142f");
    label(s.reason, 170, 138, 12, "white", 223);
  }
  const speed = kmh(Math.hypot(s.balls[0].vx, s.balls[0].vy));
  const personal = s.kingBoard?.personal[s.viewer];
  function record(key, y, title, own, world, unit) {
    const global = s.kingBoard?.global[key];
    const text = (v, dy, color = "#dedaf5", size = 7) =>
      label(v, 409, y + dy, size, color, 132);
    rect(345, y - 15, 128, 1, "#484465");
    text(title, 1, "white", 9);
    const color = colors[s.viewer] ?? "#dedaf5";
    const ownValue = personal ? personal[key] + unit : "—",
      worldValue = global ? global.value + unit : "—";
    if (unit) {
      text(own, 14, color);
      text(ownValue, 25, color);
      text(world, 38);
      text(worldValue, 49);
    } else {
      text(own + " · " + ownValue, 16, color);
      text(world + " · " + worldValue, 31);
    }
    const owner = global?.nick ?? "—";
    if (!unit && owner.length > 16 && owner.includes(" + ")) {
      const [a, b] = owner.split(" + ");
      text(a, 43, "#ffc967");
      text(b, 54, "#ffc967");
    } else text(owner, unit ? 61 : 44, "#ffc967");
    const mine = personal?.[key + "Notice"];
    if (mine || global?.notice) {
      const showGlobal = global?.notice && (!mine || global.notice > HZ);
      text(
        showGlobal ? "REKORD OGÓLNY!" : "NOWY REKORD!",
        unit ? 74 : 67,
        showGlobal ? "#ffe05c" : "#62ffcb",
      );
    }
  }
  record(
    "longest",
    82,
    "Wymiana · " + (s.kingRally ?? 0),
    "Twój rekord",
    "Rekord",
    "",
  );
  record("speed", 176, speed + " km/h", "Twoja maks.", "Maks. ogólna", " km/h");
}
