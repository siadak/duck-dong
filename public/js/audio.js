import { CHARGED_NOTES, DASH_HIT_NOTES, STAR_NOTES } from "../shared/config.js";
import { DASH_NOTES, SMASH_NOTES } from "../shared/config.js";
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
  button.textContent = muted ? "♪ Dźwięki wył." : "♪ Dźwięki wł.";
}
export function play(type) {
  if (!ctx || muted) return;
  const notes = {
    charged: CHARGED_NOTES,
    smash: SMASH_NOTES,
    dashHit: DASH_HIT_NOTES,
    dash: DASH_NOTES,
    super: SUPER_NOTES,
    star: STAR_NOTES,
    bonus: BONUS_NOTES,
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
    osc.type = "square";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.045, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  });
}

const themes = {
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
  timer,
  beat = 0,
  enabled = localStorage.music !== "off",
  bus;
function musicStep() {
  const { step, notes } = themes[theme];
  const note = notes[beat++ % notes.length];
  if (note && ctx.state === "running") {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      t = ctx.currentTime;
    osc.type = beat % 4 === 1 ? "triangle" : "square";
    osc.frequency.value = 440 * 2 ** ((note - 69) / 12);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(
      osc.type === "triangle" ? 0.025 : 0.009,
      t + 0.025,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    osc.connect(gain).connect(bus);
    osc.start(t);
    osc.stop(t + 0.35);
  }
  timer = setTimeout(musicStep, step);
}
function refresh() {
  clearTimeout(timer);
  timer = null;
  if (bus) bus.disconnect();
  if (ctx && enabled) {
    bus = ctx.createGain();
    bus.connect(ctx.destination);
    musicStep();
  }
}
export function soundtrack(next) {
  if (theme === next) return;
  theme = next;
  beat = 0;
  refresh();
}
export function musicControl(button) {
  const label = () =>
    (button.textContent = enabled ? "♫ Muzyka wł." : "♫ Muzyka wył.");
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
function drum(level) {
  const t = ctx.currentTime,
    osc = ctx.createOscillator(),
    gain = ctx.createGain();
  osc.frequency.setValueAtTime(175, t);
  osc.frequency.exponentialRampToValueAtTime(44, t + 0.12);
  gain.gain.setValueAtTime(level, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.4);
}
function noise(length, frequency, level) {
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
  source.connect(filter).connect(gain).connect(ctx.destination);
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
