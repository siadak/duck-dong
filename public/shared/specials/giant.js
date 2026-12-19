import { GIANT_TIME, GIANT_SIZE } from "../config.js";
import { target } from "../physics.js";
export default {
  id: "giant",
  name: "Gigant",
  description: "Od razu wydłuża paletkę 2,5 razy na 5 s.",
  sprite: "...#.../..###../.#.#.#./...#.../.#.#.#./..###../...#...".split("/"),
  instant: true,
  apply(b, incoming, p) {
    if (!p.giant) p.length *= GIANT_SIZE;
    p.giant = GIANT_TIME;
    Object.assign(p, target(p, p));
  },
  expire(p) {
    p.length /= GIANT_SIZE;
  },
};
