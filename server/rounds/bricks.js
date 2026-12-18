import { BRICKS, BRICK_HP } from "../../public/shared/config.js";
export default {
  id: "bricks",
  name: "Rozbijana ściana",
  description: "Dwa trafienia rozbijają cegłę.",
  start(s) {
    const bricks = Array(BRICKS).fill(BRICK_HP);
    bricks[Math.floor(Math.random() * BRICKS)] = 0;
    s.wall = { bricks };
  },
  end(s) {
    s.wall = null;
  },
};
