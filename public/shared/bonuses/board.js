import { STANDARD, LONG, SHORT } from "../config.js";
export default {
  id: "board",
  name: "Deska",
  description:
    "Losowo wydłuża Twoją paletkę o 50% lub skraca paletki rywali o 35% na 10 s.",
  target: "losowo",
  duration: STANDARD,
  sprite: [
    "..########..",
    ".#++++++++#.",
    "#+........+#",
    "#+...**...+#",
    "#+..****..+#",
    "#+...**...+#",
    "#+...**...+#",
    "#+..****..+#",
    "#+...**...+#",
    "#+........+#",
    ".#++++++++#.",
    "..########..",
  ],
  apply(p, e) {
    e.factor = e.negative ? SHORT : LONG;
    p.length *= e.factor;
  },
  remove(p, e) {
    p.length /= e.factor;
  },
};
