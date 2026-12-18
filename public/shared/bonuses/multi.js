import { EXTRA_ANGLE } from "../config.js";
import { rotate } from "../physics.js";
export default {
  id: "multi",
  description: "Do gry wchodzą dwie dodatkowe piłki.",
  name: "Multiball",
  target: "ja",
  duration: null,
  scope: "rally",
  sprite: [
    "..########..",
    ".#++++++++#.",
    "#+...**...+#",
    "#+..****..+#",
    "#+...**...+#",
    "#+........+#",
    "#+..*..*..+#",
    "#+.******.+#",
    "#+.******.+#",
    "#+..*..*..+#",
    ".#++++++++#.",
    "..########..",
  ],
  apply({ s, p, b, e }) {
    e.ids = [];
    for (const a of [-EXTRA_ANGLE, EXTRA_ANGLE]) {
      const extra = {
        id: ++s.nextId,
        x: b.x,
        y: b.y,
        vx: b.vx,
        vy: b.vy,
        spin: b.spin,
        stop: 0,
        last: b.last,
      };
      rotate(extra, a);
      s.balls.push(extra);
      e.ids.push(extra.id);
    }
  },
  remove({ s, p, b, e }) {
    s.balls = s.balls.filter((ball) => !e.ids.includes(ball.id));
  },
};
