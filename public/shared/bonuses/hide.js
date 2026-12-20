import { HIDE_DELAY, HIDE_TIME } from "../config.js";
export default {
  id: "hide",
  name: "Znikająca piłka",
  description:
    "Po 1,5 s rywale tracą piłkę z oczu na 2 s, a Ty widzisz jej półprzezroczysty kształt. Rywale widzą dym, winietę, licznik i błysk powrotu.",
  target: "rywal",
  duration: HIDE_DELAY + HIDE_TIME,
  sprite: [
    "..########..",
    ".#++++++++#.",
    "#+........+#",
    "#+...**...+#",
    "#+..*..*..+#",
    "#+.*....*.+#",
    "#+......*.+#",
    "#+.....*..+#",
    "#+...*....+#",
    "#+........+#",
    ".#++++++++#.",
    "..########..",
  ],
  apply(p, e, b, s) {
    b.hiddenFor = e.side;
    b.from = s.time + HIDE_DELAY;
    b.until = e.expires;
  },
};
