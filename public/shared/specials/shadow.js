import { SHADOW_ANGLE } from "../config.js";
import { rotate } from "../physics.js";
export default {
  id: "shadow",
  name: "Cień",
  description:
    "Druga piłka zmyli rywala do połowy jego strefy i przeniknie przez paletkę.",
  sprite: ".###.../#####../#####../.###.#./...#..#/..#...#/...###.".split("/"),
  apply(b, incoming, p, s) {
    const copy = { ...b, id: ++s.nextId, fake: true };
    rotate(
      copy,
      (Math.abs(b.vy) > Math.abs(b.vx)
        ? -Math.sign(b.vy)
        : Math.random() < 0.5
          ? -1
          : 1) * SHADOW_ANGLE,
    );
    s.balls.push(copy);
  },
};
