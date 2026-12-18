import { STANDARD, STRONG } from "../config.js";
export default {
  id: "strong",
  description: "Odbicia są o 30% szybsze.",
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
