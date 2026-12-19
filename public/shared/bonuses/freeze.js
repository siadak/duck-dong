import { FREEZE_TIME } from "../config.js";
export default {
  id: "freeze",
  description: "Paletka rywala zatrzymuje się na 1 s.",
  name: "Zamrożenie",
  target: "rywal",
  duration: FREEZE_TIME,
  scope: "player",
  sprite: [
    "..########..",
    ".#++++++++#.",
    "#+...**...+#",
    "#+.*.**.*.+#",
    "#+..****..+#",
    "#+.******.+#",
    "#+.******.+#",
    "#+..****..+#",
    "#+.*.**.*.+#",
    "#+...**...+#",
    ".#++++++++#.",
    "..########..",
  ],
  apply(p, e) {
    e.previous = p.frozen;
    p.frozen = true;
  },
  remove(p, e) {
    if (e.previous === undefined) delete p.frozen;
    else p.frozen = e.previous;
  },
};
