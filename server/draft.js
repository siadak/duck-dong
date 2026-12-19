import { registry } from "../public/shared/bonuses/index.js";
import { specials } from "../public/shared/specials/index.js";
import {
  DRAFT_SIZE,
  TURN,
  BOT_MIN,
  BOT_MAX,
  INTRO,
} from "../public/shared/config.js";
const random = (list) => list[Math.floor(Math.random() * list.length)];
const available = (s) =>
  [...registry.keys()].filter((id) => !s.settings.draft.includes(id));
function turn(s) {
  s.ticks = TURN;
  s.botAt =
    TURN - BOT_MIN - Math.floor(Math.random() * (BOT_MAX - BOT_MIN + 1));
}
function intro(s) {
  const { bonuses, draft, special } = s.settings;
  s.settings.pool = bonuses === "ban" ? available(s) : [...draft];
  const id = special === "random" ? random([...specials.keys()]) : special;
  for (const p of s.paddles) p.special = id;
  s.phase = "intro";
  s.ticks = INTRO;
  delete s.botAt;
}
export function begin(s) {
  const mode = s.settings.bonuses;
  s.settings.draft = [];
  if (mode === "ban" || mode === "pick") {
    s.phase = "draft";
    turn(s);
    return;
  }
  if (mode === "random")
    for (let i = 0; i < DRAFT_SIZE; i++)
      s.settings.draft.push(random(available(s)));
  intro(s);
}
export function pick(s, side, id) {
  const moves = s.settings.draft;
  if (
    s.phase !== "draft" ||
    side !== moves.length % 2 ||
    !registry.has(id) ||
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
  const priority =
    side === 1 && bot === "hard" && s.settings.bonuses === "ban"
      ? ["freeze", "reverse", "fog", "short"].find((id) => options.includes(id))
      : null;
  pick(s, side, priority ?? random(options));
}
