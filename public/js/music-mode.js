export function musicMode({ phase, score: [a, b], settings: { limit } }) {
  if (["waiting", "draft", "roulette"].includes(phase)) return "lobby";
  if (phase === "over") return "menu";
  const left = limit - Math.max(a, b);
  if (Math.abs(a - b) > 1 || left > 2) return "normal";
  return left === 1 ? "point" : "close";
}
