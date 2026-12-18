import { DASH_NOTES, SMASH_NOTES } from "../shared/config.js";
import { SUPER_NOTES, BONUS_NOTES } from "../shared/config.js";
let ctx,
  muted = localStorage.mute === "yes";
export function unlock() {
  ctx ??= new AudioContext();
  ctx.resume();
}
export function toggle(button, change = false) {
  if (change) {
    unlock();
    muted = !muted;
    localStorage.mute = muted ? "yes" : "no";
  }
  button.textContent = muted ? "♪ Dźwięk wył." : "♪ Dźwięk wł.";
}
export function play(type) {
  if (!ctx || muted) return;
  const notes = {
    smash: SMASH_NOTES,
    dash: DASH_NOTES,
    super: SUPER_NOTES,
    bonus: BONUS_NOTES,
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
