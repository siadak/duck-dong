import { STANDARD, STRONG } from "../config.js";
export default {
  id: "strong",
  name: "Moc+",
  target: "ja",
  duration: STANDARD,
  scope: "player",
  sprite: [
    "..########..",
    ".#++++++++#.",
    "#+....**..+#",
    "#+...**...+#",
    "#+..**....+#",
    "#+.******.+#",
    "#+...***..+#",
    "#+..***...+#",
    "#+..**....+#",
    "#+..*.....+#",
    ".#++++++++#.",
    "..########..",
  ],
  apply({ s, p, b, e }) {
    p.power *= STRONG;
  },
  remove({ s, p, b, e }) {
    p.power /= STRONG;
  },
};
