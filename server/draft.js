import { registry } from "../public/shared/bonuses/index.js";
import { specials } from "../public/shared/specials/index.js";
import {
  DRAFT_SIZE,
  RANDOM_BONUSES,
  TURN,
  BOT_MIN,
  BOT_MAX,
  INTRO,
} from "../public/shared/config.js";
const random = (list) => list[Math.floor(Math.random() * list.length)];
const available = (s) =>
  [...specials.keys()].filter((id) => !s.settings.draft.includes(id));
function turn(s) {
  s.ticks = TURN;
  s.botAt =
    TURN - BOT_MIN - Math.floor(Math.random() * (BOT_MAX - BOT_MIN + 1));
}
function intro(s) {
  const { special } = s.settings;
  const id = specials.has(special) ? special : random(available(s));
  for (const p of s.paddles) p.special = id;
  s.phase = "intro";
  s.ticks = INTRO;
  delete s.botAt;
}
export function begin(s) {
  const mode = s.settings.bonuses;
  s.settings.draft = [];
  const all = [...registry.keys()];
  s.settings.pool = mode === "all" ? all : [];
  if (mode === "random")
    while (s.settings.pool.length < RANDOM_BONUSES) {
      const id = random(all);
      all.splice(all.indexOf(id), 1);
      s.settings.pool.push(id);
    }
  if (s.settings.special === "ban") {
    s.phase = "draft";
    turn(s);
    return;
  }
  intro(s);
}
export function pick(s, side, id) {
  const moves = s.settings.draft;
  if (
    s.phase !== "draft" ||
    side !== moves.length % 2 ||
    !specials.has(id) ||
    moves.includes(id)
  )
    return false;
  moves.push(id);
  if (moves.length === DRAFT_SIZE) intro(s);
  else turn(s);
  return true;
}
export function advanceDraft(s, bot) {
  const side = s.settings.draft.length % 2;
  s.ticks--;
  if (s.ticks > 0 && !(side === 1 && bot && s.ticks <= s.botAt)) return;
  const options = available(s);
  pick(s, side, random(options));
}
