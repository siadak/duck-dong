import { STANDARD, BIG } from "../config.js";
export default {
  id: "big",
  description: "Piłka ma dwa razy większą średnicę.",
  name: "Wielka piłka",
  target: "ja",
  duration: STANDARD,
  scope: "ball",
  sprite: [
    "..########..",
    ".#++++++++#.",
    "#+...**...+#",
    "#+..****..+#",
    "#+.******.+#",
    "#+.*.****.+#",
    "#+.*.****.+#",
    "#+.******.+#",
    "#+..****..+#",
    "#+...**...+#",
    ".#++++++++#.",
    "..########..",
  ],
  apply({ s, p, b, e }) {
    e.previous = b.radius;
    b.radius = BIG;
  },
  remove({ s, p, b, e }) {
    if (e.previous === undefined) delete b.radius;
    else b.radius = e.previous;
  },
};
