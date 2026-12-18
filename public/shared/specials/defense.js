import { DEFENSE } from "../config.js";
export default {
  id: "defense",
  description: "Mur przez 4 s odbija piłki za paletką.",
  sprite: "#######/#.##..#/#######/..###../#######/#..##.#/#######".split("/"),
  target: "ja",
  name: "Mur obronny",
  apply(b, incoming, p) {
    p.defense = DEFENSE;
  },
};
