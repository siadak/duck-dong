import { SLOW_TIME } from "../config.js";
export default {
  id: "slow",
  description: "Nadlatujące piłki zwalniają o 30%.",
  name: "Spowolnienie",
  target: "ja",
  duration: SLOW_TIME,
  scope: "player",
  sprite: [
    "..########..",
    ".#++++++++#.",
    "#+.******.+#",
    "#+..*..*..+#",
    "#+..****..+#",
    "#+...**...+#",
    "#+...**...+#",
    "#+..*..*..+#",
    "#+..****..+#",
    "#+.******.+#",
    ".#++++++++#.",
    "..########..",
  ],
  apply({ s, p, b, e }) {
    e.previous = p.slow;
    p.slow = true;
  },
  remove({ s, p, b, e }) {
    if (e.previous === undefined) delete p.slow;
    else p.slow = e.previous;
  },
};
