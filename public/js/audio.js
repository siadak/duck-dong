import { DASH_HIT_NOTES, STAR_NOTES } from "../shared/config.js";
import { DASH_NOTES } from "../shared/config.js";
import { SUPER_NOTES, BONUS_NOTES } from "../shared/config.js";
let ctx,
  muted = localStorage.mute === "yes";
export function unlock() {
  ctx ??= new AudioContext();
  ctx.resume();
  if (!timer && enabled) refresh();
}
export function toggle(button, change = false) {
  if (change) {
    unlock();
    muted = !muted;
    localStorage.mute = muted ? "yes" : "no";
  }
  audioIcon(button, !muted);
}
import { pitch } from "../shared/physics.js";
export function play(type, speed = 0) {
  if (!ctx || muted) return;
  const notes = {
    dashHit: DASH_HIT_NOTES,
    dash: DASH_NOTES,
    super: SUPER_NOTES,
    star: STAR_NOTES,
    bonus: BONUS_NOTES,
    puff: [155, 100, 65],
    swap: [390],
    rewind: [1600, 1220, 930, 670, 420],
    quack: [670, 415, 325],
    emote: [820, 1030],
    tick: [1100],
    accent: [523, 784, 1047],
    hit: [420, 660],
    wall: [240],
    point: [523, 659, 784, 1047],
    count: [800],
  };
  notes[type].forEach((freq, i) => {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      t = ctx.currentTime + i * 0.07;
    osc.type = type === "swap" ? "sine" : "square";
    osc.frequency.value = freq * pitch(speed);
    if (type === "swap") {
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(1750, t + 0.065);
      osc.frequency.exponentialRampToValueAtTime(280, t + 0.14);
    }
    gain.gain.setValueAtTime(type === "wall" ? 0.022 : 0.045, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  });
}

const themes = {
  king: {
    step: 30000 / 156,
    notes: [
      74, 69, 65, 69, 72, 69, 77, 76, 74, 0, 70, 65, 69, 70, 72, 74, 67, 70, 74,
      77, 79, 77, 74, 70, 69, 73, 76, 81, 79, 76, 73, 69,
    ],
  },
  menu: {
    step: 410,
    notes: [
      60, 64, 67, 0, 71, 0, 67, 64, 57, 60, 64, 0, 67, 0, 64, 0, 53, 57, 60, 64,
      0, 60, 57, 0, 55, 59, 62, 0, 67, 0, 62, 0,
    ],
  },
  match: {
    step: 310,
    notes: [
      57, 0, 64, 67, 69, 67, 64, 0, 53, 60, 65, 69, 0, 65, 60, 0, 55, 62, 67,
      71, 0, 67, 62, 0, 52, 59, 64, 67, 0, 64, 59, 0,
    ],
  },
};
let theme = "menu",
  pending = "menu",
  timer,
  beat = 0,
  enabled = localStorage.music !== "off",
  master,
  bus,
  filter;
function tone(freq, type, level, length, attack = 0.025, endFreq) {
  const t = ctx.currentTime,
    osc = ctx.createOscillator(),
    gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + length);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(level, t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(filter);
  osc.start(t);
  osc.stop(t + length + 0.01);
}
function musicStep() {
  const bar = beat % 8 === 0;
  if (bar) theme = pending;
  const lobby = theme === "lobby",
    king = theme.startsWith("king"),
    point = theme.endsWith("point"),
    close = point || theme.endsWith("close");
  const { step, notes } =
    theme === "menu" ? themes.menu : king ? themes.king : themes.match;
  const interval = step / (lobby ? 0.85 : close ? 1.09 : 1);
  const note = notes[beat % notes.length];
  if (ctx.state === "running") {
    if (bar)
      filter.frequency.setTargetAtTime(
        lobby ? 1100 : close ? 9500 : 6400,
        ctx.currentTime,
        0.12,
      );
    if (note) {
      const soft = lobby || beat % 4 === 0;
      tone(
        440 * 2 ** ((note - 69) / 12),
        soft ? "triangle" : "square",
        (soft ? 0.025 : 0.009) * (close ? 0.9 : 1),
        lobby ? 0.55 : 0.34,
      );
    }
    if (close && beat % 2 === 0) tone(120, "sine", 0.009, 0.14, 0.006, 44);
    if (king) {
      const root = [38, 34, 31, 33][Math.floor(beat / 8) % 4];
      tone(
        440 * 2 ** ((root - 69) / 12),
        "triangle",
        beat % 2 ? 0.023 : 0.036,
        0.18,
        0.006,
      );
      if (beat % 2 === 0) drum(0.043, bus);
      if (close || beat % 2) noise(0.056, 6800, 0.021, bus);
    }
    if (point && bar)
      tone(
        110 * 2 ** ((note - 57) / 12),
        "sine",
        0.006,
        interval * 0.007,
        interval * 0.005,
      );
  }
  beat++;
  timer = setTimeout(musicStep, interval);
}
function refresh() {
  clearTimeout(timer);
  timer = null;
  if (!ctx) return;
  if (!master) {
    master = ctx.createGain();
    master.connect(ctx.destination);
  }
  master.gain.value = enabled ? 1 : 0;
  const t = ctx.currentTime;
  if (bus) {
    const old = bus;
    old.gain.cancelScheduledValues(t);
    old.gain.setValueAtTime(old.gain.value, t);
    old.gain.linearRampToValueAtTime(0, t + 0.5);
    setTimeout(() => old.disconnect(), 550);
  }
  if (!enabled) return;
  bus = ctx.createGain();
  filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.connect(bus).connect(master);
  bus.gain.setValueAtTime(0, t);
  bus.gain.linearRampToValueAtTime(1, t + 0.5);
  musicStep();
}
export function soundtrack(next) {
  if (next === pending) return;
  pending = next;
  if (
    theme.startsWith("king") !== next.startsWith("king") ||
    [theme, next].some((v) => v === "menu" || v === "lobby")
  ) {
    theme = next;
    beat = 0;
    refresh();
  }
}
export function musicControl(button) {
  const label = () => audioIcon(button, enabled);
  label();
  button.onclick = () => {
    enabled = !enabled;
    localStorage.music = enabled ? "on" : "off";
    refresh();
    label();
  };
  for (const event of ["pointerdown", "keydown"])
    document.addEventListener(event, unlock, { once: true });
}
import { INTRO, IMPACT, HZ } from "../shared/config.js";
function drum(level, out = ctx.destination) {
  const t = ctx.currentTime,
    osc = ctx.createOscillator(),
    gain = ctx.createGain();
  osc.frequency.setValueAtTime(175, t);
  osc.frequency.exponentialRampToValueAtTime(44, t + 0.12);
  gain.gain.setValueAtTime(level, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
  osc.connect(gain).connect(out);
  osc.start(t);
  osc.stop(t + 0.4);
}
function noise(length, frequency, level, out = ctx.destination) {
  const t = ctx.currentTime,
    source = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    gain = ctx.createGain();
  const buffer = ctx.createBuffer(
    1,
    Math.ceil(ctx.sampleRate * length),
    ctx.sampleRate,
  );
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  source.buffer = buffer;
  filter.type = "highpass";
  filter.frequency.value = frequency;
  gain.gain.setValueAtTime(level, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  source.connect(filter).connect(gain).connect(out);
  source.start();
}
export function percussion(s, prev, count) {
  if (!ctx || muted || s.paused) return;
  if (count) drum(0.32);
  if (s.phase === "play" && prev?.phase === "count") {
    drum(0.48);
    noise(0.55, 4900, 0.18);
  }
  if (s.phase !== "intro") return;
  const age = INTRO - s.ticks,
    last = prev?.phase === "intro" ? INTRO - prev.ticks : -1;
  if (age >= IMPACT) {
    if (last < IMPACT) {
      drum(0.55);
      noise(0.9, 5200, 0.24);
    }
  } else if (Math.floor((age * 12) / HZ) !== Math.floor((last * 12) / HZ))
    noise(0.13, 950, 0.06 + (0.2 * age) / IMPACT);
}
export function fieldSound(id) {
  if (!ctx || muted) return;
  if (id === "bayern") noise(0.85, 1500, 0.14);
  if (id === "prison") {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      t = ctx.currentTime;
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.linearRampToValueAtTime(820, t + 0.32);
    osc.frequency.linearRampToValueAtTime(420, t + 0.64);
    gain.gain.setValueAtTime(0.055, t);
    gain.gain.linearRampToValueAtTime(0, t + 0.65);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(t + 0.66);
  }
}
import { audioIcon } from "./ui.js";
