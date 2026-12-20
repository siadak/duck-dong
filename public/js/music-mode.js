import { matchPoints } from "../shared/score.js";
export function musicMode(s) {
  const {
    phase,
    score: [a, b],
    settings: { limit },
  } = s;
  if (["waiting", "draft", "roulette"].includes(phase)) return "lobby";
  if (phase === "over") return "menu";
  const king =
    s.settings.mode === "king" && ["count", "play", "break"].includes(phase);
  const left = limit - Math.max(a, b);
  if (Math.abs(a - b) > 1 || left > 2) return king ? "king" : "normal";
  return (
    (king ? "king-" : "") + (matchPoints(s).some(Boolean) ? "point" : "close")
  );
}
