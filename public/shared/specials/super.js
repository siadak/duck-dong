import { SUPER_SPIN } from "../config.js";
import { strikeSpeed, hitstop } from "../physics.js";
export default {
  id: "super",
  description: "Mocny spin i ×1,5. Z dashem lub znajdźką do 220 km/h.",
  sprite: "....##./...##../..##.../.#####./...##../..##.../.#.....".split("/"),
  target: "ja",
  name: "Superstrzał",
  apply(b, incoming) {
    const speed = strikeSpeed(b, incoming, true),
      factor = speed / Math.hypot(b.vx, b.vy);
    b.vx *= factor;
    b.vy *= factor;
    b.spin = (Math.sign(b.vy) || 1) * SUPER_SPIN;
    b.stop = hitstop(speed, b.fire);
  },
};
