import { STANDARD, WEAK } from "../config.js";
export default {
  id: "weak",
  description: "Odbicia rywala są o 25% wolniejsze.",
  name: "Moc−",
  target: "rywal",
  duration: STANDARD,
  scope: "player",
  sprite: [
    "..########..",
    ".#++++++++#.",
    "#+........+#",
    "#+........+#",
    "#+........+#",
    "#+.******.+#",
    "#+.******.+#",
    "#+........+#",
    "#+........+#",
    "#+........+#",
    ".#++++++++#.",
    "..########..",
  ],
  apply({ s, p, b, e }) {
    p.power *= WEAK;
  },
  remove({ s, p, b, e }) {
    p.power /= WEAK;
  },
};
