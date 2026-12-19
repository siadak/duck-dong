import { replayTime } from "../shared/replay.js";
import { HZ, CAPTION_MS, FREEZE_MS, HISTORY_MS } from "../shared/config.js";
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
  if (s.paused || s.phase === "count") return;
  if (s.phase !== "play") {
    history = [];
    return;
  }
  history.push(s);
  while (history[0].time < s.time - (HISTORY_MS * HZ) / 1000) history.shift();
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
      r.duration,
      r.duration + FREEZE_MS - (r.ticks * 1000) / HZ + (s.paused ? 0 : dt),
    );
  panel.querySelector("time").textContent =
    "00:0" + (elapsed / 1000).toFixed(2);
  panel.querySelector("strong").textContent =
    elapsed >= r.duration ? "GOL · " + r.title + " · " + r.speed + " km/h" : "";
  if (!clip.length) return s;
  const at = replayTime(r, elapsed);
  const last = r.hits.findLast(
    (h) =>
      h.time <= at &&
      h.time >= replayTime(r, elapsed - CAPTION_MS) &&
      (h.time > r.start || elapsed < CAPTION_MS),
  );
  panel.querySelector("output").textContent =
    last && elapsed < r.duration
      ? last.speed + " km/h" + (last.ulti ? " · " + last.ulti : "")
      : "";
  const i = Math.max(
      0,
      clip.findLastIndex((a) => a.time <= at),
    ),
    a = clip[i],
    b = clip[i + 1];
  const f = b ? Math.min(1, (at - a.time) / (b.time - a.time || 1)) : 0;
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
