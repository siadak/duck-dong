import { DUCK_INTERVAL } from "../config.js";
export default {
  id: "duck",
  description: "Kaczka zmienia kierunek co 0,25 s.",
  name: "Kacza piłka",
  target: "ja",
  duration: null,
  scope: "flight",
  sprite: [
    "..########..",
    ".#++++++++#.",
    "#+...***..+#",
    "#+...*.*..+#",
    "#+...****.+#",
    "#+...***..+#",
    "#+.*.**...+#",
    "#+.******.+#",
    "#+.******.+#",
    "#+..****..+#",
    ".#++++++++#.",
    "..########..",
  ],
  apply({ s, p, b, e }) {
    b.duck = DUCK_INTERVAL;
  },
  remove({ s, p, b, e }) {
    delete b.duck;
  },
};
