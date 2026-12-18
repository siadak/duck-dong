import { TRIPLE_ANGLE } from "../config.js";
import { rotate } from "../physics.js";
export default {
  id: "triple",
  description: "Dwie dodatkowe piłki lecą pod kątem ±20°.",
  sprite: ".....##/...#.##/..#..../#######/..#..../...#.##/.....##".split("/"),
  target: "ja",
  name: "Potrójny strzał",
  apply(b, incoming, p, s) {
    for (const a of [-TRIPLE_ANGLE, TRIPLE_ANGLE]) {
      const extra = {
        id: ++s.nextId,
        x: b.x,
        y: b.y,
        vx: b.vx,
        vy: b.vy,
        spin: b.spin,
        stop: b.stop,
        last: p.side,
      };
      rotate(extra, a);
      s.balls.push(extra);
    }
  },
};
