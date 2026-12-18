export default {
  id: "glue",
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
