export default {
  id: "hide",
  description: "Rywal traci piłkę z oczu w połowie lotu.",
  name: "Niewidzialna piłka",
  target: "rywal",
  duration: null,
  scope: "flight",
  sprite: [
    "..########..",
    ".#++++++++#.",
    "#+......*.+#",
    "#+...***..+#",
    "#+..*.**..+#",
    "#+.*.**.*.+#",
    "#+.*.**.*.+#",
    "#+..**.*..+#",
    "#+..***...+#",
    "#+.*......+#",
    ".#++++++++#.",
    "..########..",
  ],
  apply({ s, p, b, e }) {
    b.hiddenFor = p.side;
    b.hideAt = (b.x + p.x) / 2;
  },
  remove({ s, p, b, e }) {
    delete b.hiddenFor;
    delete b.hideAt;
  },
};
