import { readdirSync } from "node:fs";
import {
  CLASSIC,
  ROUND_RATES,
  RANDOM_ROUNDS,
  ROUND_INTRO,
} from "../../public/shared/config.js";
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
export function roundSettings(options = {}) {
  const mode =
    options.rounds === false
      ? "off"
      : ["off", "random", "selected"].includes(options.rounds)
        ? options.rounds
        : CLASSIC.rounds;
  const selected = Array.isArray(options.selected)
    ? [...rounds.keys()].filter((id) => options.selected.includes(id))
    : [...CLASSIC.selected];
  const frequency =
    typeof options.frequency === "string" &&
    Object.hasOwn(ROUND_RATES, options.frequency)
      ? options.frequency
      : CLASSIC.frequency;
  return { rounds: mode, selected, frequency };
}
export function pool(settings, random = Math.random) {
  if (settings.rounds === "off") return [];
  if (settings.rounds === "selected") return settings.selected;
  const ids = [...rounds.keys()];
  if (settings.rounds === "random")
    while (ids.length > RANDOM_ROUNDS)
      ids.splice(Math.floor(random() * ids.length), 1);
  return ids;
}
export function chooseRound(s, previous, random = Math.random) {
  const { frequency } = s.settings;
  if (
    s.score.some((n, i) => wins(n, s.score[1 - i], s.settings)) ||
    (frequency !== "CHAOS" && (previous || matchPoints(s).some(Boolean)))
  )
    return;
  const ids = s.settings.pool ?? pool(s.settings, random);
  if (!ids.length || random() >= ROUND_RATES[frequency]) return;
  beginRound(s, rounds.get(ids[Math.floor(random() * ids.length)]));
}
import { wins, matchPoints } from "../../public/shared/score.js";
