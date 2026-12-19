export default {
  id: "curve",
  name: "Podkręt",
  description:
    "Następne odbicie skręca zgodnie z ruchem pionowym lub ku środkowi przy bezruchu.",
  target: "ja",
  duration: null,
  sprite: [
    "..########..",
    ".#++++++++#.",
    "#+........+#",
    "#+...***..+#",
    "#+..*...*.+#",
    "#+.*....*.+#",
    "#+.*...**.+#",
    "#+....*.*.+#",
    "#+...****.+#",
    "#+........+#",
    ".#++++++++#.",
    "..########..",
  ],
  apply(p) {
    p.curve = true;
  },
  remove(p) {
    delete p.curve;
  },
};
