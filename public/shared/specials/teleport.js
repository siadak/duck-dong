import { TELEPORT_PART, TELEPORT_STOP } from "../config.js";
export default {
  id: "teleport",
  name: "Teleport",
  description: "Piłka pokonuje od razu ¾ drogi do rywala i czeka 150 ms.",
  sprite: "#.....#/##...##/#..#..#/#..##.#/#..#..#/##...##/#.....#".split("/"),
  apply(b, incoming, p, s) {
    b.origin = b.x;
    b.x += (s.paddles[1 - p.side].x - b.x) * TELEPORT_PART;
    b.stop = TELEPORT_STOP;
  },
};
