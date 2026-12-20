import { W, THICK, CLEARANCE, TELEPORT_STOP } from "../config.js";
export default {
  id: "teleport",
  name: "Teleport",
  description: "Lustro w osi X, min. 120 przed rywalem. Błysk 250 ms.",
  sprite: "#.....#/##...##/#..#..#/#..##.#/#..#..#/##...##/#.....#".split("/"),
  apply(b, incoming, p, s) {
    b.origin = b.x;
    const dir = p.side ? -1 : 1,
      limit =
        dir *
          Math.min(
            ...s.paddles
              .filter((q) => q.side !== p.side && !q.absent)
              .map((q) => dir * q.x),
          ) -
        dir * (THICK / 2 + CLEARANCE);
    b.x = dir * Math.min(dir * (W - b.x), dir * limit);
    b.stop = TELEPORT_STOP;
  },
};
