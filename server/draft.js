import { specials } from "../public/shared/specials/index.js";
import {
  ROLL,
  TURN,
  TEAM_BAN_WAIT,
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
  if (s.paddles.length === 4) {
    const list = available(s);
    for (const p of s.paddles)
      p.special = list.splice(Math.floor(Math.random() * list.length), 1)[0];
    s.phase = "roulette";
    s.ticks = ROLL;
    delete s.botAt;
    return;
  }
  const { special } = s.settings;
  const id = specials.has(special) ? special : random(available(s));
  for (const p of s.paddles) p.special = id;
  const roll = !specials.has(special);
  s.phase = roll ? "roulette" : "intro";
  s.ticks = roll ? ROLL : INTRO;
  delete s.botAt;
}
export function begin(s) {
  s.settings.draft = [];
  if (s.paddles.length === 4 || s.settings.special === "ban") {
    s.phase = "draft";
    s.settings.draft = [null, null];
    turn(s);
    return;
  }
  intro(s);
}
export function pick(s, side, id) {
  if (!s.paddles[side]) return false;
  side %= 2;
  const moves = s.settings.draft;
  if (
    s.phase !== "draft" ||
    moves[side] !== null ||
    !specials.has(id) ||
    moves.includes(id)
  )
    return false;
  moves[side] = id;
  if (moves.every(Boolean)) intro(s);

  return true;
}
export function advanceDraft(s, bot) {
  s.ticks--;
  for (const side of [0, 1])
    if (
      !s.settings.draft[side] &&
      (!s.ticks ||
        (s.paddles.length === 4
          ? s.teams[side].some((i) => s.paddles[i].bot) &&
            s.ticks <= TURN - TEAM_BAN_WAIT
          : bot && side === 1 && s.ticks <= s.botAt))
    )
      pick(s, side, random(available(s)));
}
