import {
  SUPER_MIN,
  SUPER_MAX,
  SUPER_GAIN,
  SUPER_SPIN,
  SUPER_STOP,
} from "../config.js";
export default {
  id: "super",
  description: "Piłka przyspiesza i mocno skręca.",
  sprite: "....##./...##../..##.../.#####./...##../..##.../.#.....".split("/"),
  target: "ja",
  name: "Superstrzał",
  apply(b, incoming) {
    const factor =
      Math.min(SUPER_MAX, Math.max(SUPER_MIN, incoming * SUPER_GAIN)) /
      Math.hypot(b.vx, b.vy);
    b.vx *= factor;
    b.vy *= factor;
    b.spin = (Math.sign(b.vy) || 1) * SUPER_SPIN;
    b.stop = SUPER_STOP;
  },
};
