export default {
  id: "beach",
  name: "Plaża",
  description: "Piasek, zachód słońca i mewa nad falą.",
  free: false,
  palette: ["#ce8956", "#ea8067", "#ffd16a", "#247b9b"],
  draw({ box, oval }) {
    box(0, 0, 480, 270, this.palette[0]);
    box(0, 0, 480, 48, this.palette[1]);
    oval(405, 27, 21, 21, this.palette[2]);
    for (let i = 0; i < 90; i++)
      box((i * 137) % 480, 55 + ((i * 113) % 200), 3, 1, "#f9b86a");
    box(0, 42, 480, 12, "#af7470");
    box(38, 203, 3, 40, "#603143");
    oval(40, 243, 21, 3, "#996450");
    for (let i = -22; i < 23; i++)
      box(
        40 + i,
        194 + Math.floor(Math.abs(i) / 2),
        1,
        16 - Math.floor(Math.abs(i) / 2),
        Math.floor((i + 22) / 9) % 2 ? "#fff0af" : "#f65245",
      );
    box(0, 252, 480, 18, this.palette[3]);
  },
  animate({ box }, t) {
    for (let x = 0; x < 480; x += 4) {
      let y = 248 + 4 * Math.sin(x / 22 + t / 650);
      box(x, y, 4, 10, "#32aab4");
      box(x, y, 4, 2, "#eee6cc");
    }
  },
  goal({ sprite, box }, f) {
    sprite(
      "w.......w/.ww...ww./...www...",
      500 * f - 16,
      18 + Math.sin(f * 12) * 7,
      { w: "white" },
      3,
    );
    for (let i = 0; i < 60; i++)
      box(
        (i * 79) % 480,
        253 - (28 * Math.sin(f * 3.14) * (i % 7)) / 7,
        3,
        4,
        "#9debff",
      );
  },
};
