export default {
  id: "boost",
  name: "Super uderzenie",
  description:
    "Następne odbicie zyskuje mnożnik ×1,8 do 180 km/h, z drugą mocą do 220 km/h.",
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
