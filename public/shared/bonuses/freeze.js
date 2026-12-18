import { FREEZE_TIME } from "../config.js";
export default {
  id: "freeze",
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
  apply({ s, p, b, e }) {
    e.previous = p.frozen;
    p.frozen = true;
  },
  remove({ s, p, b, e }) {
    if (e.previous === undefined) delete p.frozen;
    else p.frozen = e.previous;
  },
};
