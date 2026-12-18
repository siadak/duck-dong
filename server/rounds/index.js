import { readdirSync } from "node:fs";
import { ROUND_CHANCE, ROUND_INTRO } from "../../public/shared/config.js";
export const rounds = new Map();
for (const file of readdirSync(new URL(".", import.meta.url))) {
  if (file === "index.js" || !file.endsWith(".js")) continue;
  const { default: r } = await import("./" + file);
  rounds.set(r.id, r);
}
export function beginRound(s, r) {
  s.items = [];
  s.wall = null;
  s.round = { id: r.id, name: r.name, description: r.description };
  s.ticks = ROUND_INTRO;
  r.start(s);
}
export function finishRound(s) {
  const r = rounds.get(s.round?.id);
  if (!r) return 1;
  r.end(s);
  s.round = null;
  return r.points ?? 1;
}
export function chooseRound(s, previous, random = Math.random) {
  if (
    previous ||
    !s.settings.rounds ||
    s.score.some((n) => n >= s.settings.limit - 1) ||
    random() >= ROUND_CHANCE
  )
    return;
  beginRound(s, [...rounds.values()][Math.floor(random() * rounds.size)]);
}
