import { STANDARD, LONG } from "../config.js";
export default {
  id: "long",
  name: "Długa paletka",
  target: "ja",
  duration: STANDARD,
  scope: "player",
  sprite: [
    "..########..",
    ".#++++++++#.",
    "#+...**...+#",
    "#+..****..+#",
    "#+.******.+#",
    "#+...**...+#",
    "#+...**...+#",
    "#+.******.+#",
    "#+..****..+#",
    "#+...**...+#",
    ".#++++++++#.",
    "..########..",
  ],
  apply({ s, p, b, e }) {
    p.length *= LONG;
  },
  remove({ s, p, b, e }) {
    p.length /= LONG;
  },
};
