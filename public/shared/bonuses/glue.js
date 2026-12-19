export default {
  id: "glue",
  description:
    "Piłka przykleja się do paletki na 2 s, mając skill możesz puścić LPM wcześniej.",
  name: "Klej",
  target: "ja",
  duration: null,
  scope: "player",
  sprite: [
    "..########..",
    ".#++++++++#.",
    "#+...**...+#",
    "#+...**...+#",
    "#+..****..+#",
    "#+..****..+#",
    "#+.******.+#",
    "#+.*.****.+#",
    "#+.*..***.+#",
    "#+..****..+#",
    ".#++++++++#.",
    "..########..",
  ],
  apply({ s, p, b, e }) {
    e.previous = p.glue;
    p.glue = true;
  },
  remove({ s, p, b, e }) {
    if (e.previous === undefined) delete p.glue;
    else p.glue = e.previous;
  },
};
