import { STANDARD, LONG, SHORT, HIDE_DELAY, HIDE_TIME } from "../config.js";
export default {
  id: "boost",
  name: "Super uderzenie",
  description: "Następne odbicie zyskuje mnożnik ×1,8 do 125% limitu.",
  target: "ja",
  duration: null,
  sprite: [
    "..########..",
    ".#++++++++#.",
    "#+........+#",
    "#+....***.+#",
    "#+...***..+#",
    "#+..***...+#",
    "#+.*****..+#",
    "#+...**...+#",
    "#+..*.....+#",
    "#+........+#",
    ".#++++++++#.",
    "..########..",
  ],
  apply(p) {
    p.boost = true;
  },
  remove(p) {
    delete p.boost;
  },
};
