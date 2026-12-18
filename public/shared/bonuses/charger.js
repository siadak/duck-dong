import { FULL, CHARGER } from "../config.js";
export default {
  id: "charger",
  name: "Ładowarka",
  target: "ja",
  duration: 0,
  scope: "player",
  sprite: [
    "..########..",
    ".#++++++++#.",
    "#+...**...+#",
    "#+.******.+#",
    "#+.*....*.+#",
    "#+.*.**.*.+#",
    "#+.******.+#",
    "#+.*.**.*.+#",
    "#+.*....*.+#",
    "#+.******.+#",
    ".#++++++++#.",
    "..########..",
  ],
  apply({ s, p, b, e }) {
    e.previous = p.meter;
    p.meter = Math.min(FULL, p.meter + CHARGER);
  },
  remove({ s, p, b, e }) {
    p.meter = e.previous;
  },
};
