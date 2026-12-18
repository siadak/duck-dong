export default {
  id: "shield",
  description: "Tarcza za paletką ratuje jedno odbicie.",
  name: "Tarcza",
  target: "ja",
  duration: null,
  scope: "player",
  sprite: [
    "..########..",
    ".#++++++++#.",
    "#+.******.+#",
    "#+.*....*.+#",
    "#+.*.**.*.+#",
    "#+.*.**.*.+#",
    "#+.*....*.+#",
    "#+.**..**.+#",
    "#+..****..+#",
    "#+...**...+#",
    ".#++++++++#.",
    "..########..",
  ],
  apply({ s, p, b, e }) {
    e.previous = p.shield;
    p.shield = true;
  },
  remove({ s, p, b, e }) {
    if (e.previous === undefined) delete p.shield;
    else p.shield = e.previous;
  },
};
