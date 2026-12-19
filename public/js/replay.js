import { HZ, REPLAY_MS, FREEZE_MS, HISTORY_MS } from "../shared/config.js";
const panel = document.querySelector("#replay"),
  button = panel.querySelector("button");
let history = [],
  clip = [];
export function record(s, side, skip) {
  panel.hidden = !s.replay;
  if (s.replay) {
    button.hidden = side < 0;
    button.disabled = !!s.replay.skipped[side];
    button.onclick = skip;
    panel.querySelector("span").textContent = s.names
      .map((name, i) => name + (s.replay.skipped[i] ? " ✓" : " …"))
      .join(" · ");
    return;
  }
  clip = [];
  if (s.phase !== "play") {
    history = [];
    return;
  }
  history.push(s);
  while (history[0].serverNow < s.serverNow - HISTORY_MS) history.shift();
}
export function startReplay(e) {
  const last = history.at(-1);
  if (!last) return;
  clip = history.map((s) => ({ ...s, ...e.reveals?.[s.serverNow] }));
  clip.push({ ...last, ...e.goal, serverNow: e.at });
}
export function playback(s, dt) {
  const r = s.replay,
    elapsed = Math.min(
      2 * REPLAY_MS,
      2 * REPLAY_MS + FREEZE_MS - (r.ticks * 1000) / HZ + (s.paused ? 0 : dt),
    );
  panel.querySelector("time").textContent =
    "00:0" + (elapsed / 1000).toFixed(2);
  panel.querySelector("strong").textContent =
    elapsed >= 2 * REPLAY_MS ? r.title + " · " + r.speed + " km/h" : "";
  if (!clip.length) return s;
  const end = clip.at(-1).serverNow;
  const at = Math.max(clip[0].serverNow, end - REPLAY_MS + elapsed / 2);
  const i = Math.max(
      0,
      clip.findLastIndex((a) => a.serverNow <= at),
    ),
    a = clip[i],
    b = clip[i + 1];
  const f = b
    ? Math.min(1, (at - a.serverNow) / (b.serverNow - a.serverNow || 1))
    : 0;
  function blend(p, q) {
    return !q || Math.abs(q.x - p.x) > 150
      ? p
      : { ...p, x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f };
  }
  return {
    ...a,
    viewer: -1,
    replaying: true,
    paddles: a.paddles.map((p, j) => ({
      ...blend(p, b?.paddles[j]),
      invisible: false,
    })),
    balls: a.balls.map((p) => ({
      ...blend(
        p,
        b?.balls.find((q) => q.id === p.id),
      ),
      from: undefined,
      until: undefined,
    })),
  };
}
