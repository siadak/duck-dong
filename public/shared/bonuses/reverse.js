import { REVERSE_TIME } from "../config.js";
export default {
  id: "reverse",
  description: "Rywal steruje odwrotnie w pionie.",
  name: "Odwrócone sterowanie",
  target: "rywal",
  duration: REVERSE_TIME,
  scope: "player",
  sprite: [
    "..########..",
    ".#++++++++#.",
    "#+..*.....+#",
    "#+.***....+#",
    "#+..*..*..+#",
    "#+..*..*..+#",
    "#+..*..*..+#",
    "#+..*..*..+#",
    "#+....***.+#",
    "#+.....*..+#",
    ".#++++++++#.",
    "..########..",
  ],
  apply({ s, p, b, e }) {
    e.previous = p.reverse;
    p.reverse = true;
  },
  remove({ s, p, b, e }) {
    if (e.previous === undefined) delete p.reverse;
    else p.reverse = e.previous;
  },
};
