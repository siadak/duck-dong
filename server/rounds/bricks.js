import { BRICKS } from "../../public/shared/config.js";
export default {
  sprite: "###.###/......./#.###.#/......./###.###/......./#.###.#".split("/"),
  id: "bricks",
  name: "Rozbijana ściana",
  description: "Ściana ma jeden otwór, a trafienie wybija kolejne cegły.",
  start(s) {
    const bricks = Array(BRICKS).fill(1);
    bricks[Math.floor(Math.random() * BRICKS)] = 0;
    s.wall = { bricks, height: s.height };
  },
  end(s) {
    s.wall = null;
  },
};
