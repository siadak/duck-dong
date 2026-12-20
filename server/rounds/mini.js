import { MINI } from "../../public/shared/config.js";
import { target } from "../../public/shared/physics.js";
export default {
  sprite: "#.....#/#.....#/......./..###../......./#.....#/#.....#".split("/"),
  id: "mini",
  name: "Mini paletki",
  description: "Wszystkie paletki krótsze o 40%.",
  start(s) {
    for (const p of s.paddles) p.length *= MINI;
  },
  end(s) {
    for (const p of s.paddles) {
      p.length /= MINI;
      Object.assign(p, target(p, p));
    }
  },
};
