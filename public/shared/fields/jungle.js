export default {
  id: "jungle",
  name: "Dżungla",
  description: "Liany, świetliki i ciekawska małpa.",
  free: false,
  palette: ["#10333a", "#20805b", "#51b86a"],
  draw({ box, oval }) {
    box(0, 0, 480, 270, this.palette[0]);
    for (let i = 0; i < 34; i++) {
      let x = (i * 71) % 480,
        h = 18 + ((i * 19) % 62);
      box(x, 0, 2, h, "#578f49");
      for (let y = 0; y < h; y += 12)
        oval(x + (y % 24 ? 5 : -5), y, 6, 3, this.palette[1 + (i % 2)]);
      for (let j = 0; j < 4; j++)
        oval(
          x + j * 4,
          270 - j * 3 - (i % 5) * 4,
          6,
          14,
          this.palette[1 + ((j + i) % 2)],
        );
    }
  },
  animate({ box }, t) {
    for (let i = 0; i < 27; i++)
      if (Math.sin(i + t / 890) > 0.05)
        box(
          ((i * 93) % 480) + Math.sin(i + t / 810) * 9,
          i % 2
            ? 25 + 8 * Math.sin(i + t / 510)
            : 252 + 10 * Math.cos(i + t / 410),
          2,
          2,
          "#ffea78",
        );
  },
  goal({ sprite, oval }, f) {
    sprite(
      "....rrr./...rrkry/bbbrrr../.bbrr.../..b.....",
      480 * f,
      25 + 9 * Math.sin(f * 12),
      { r: "#ff4536", k: "black", b: "#439dff", y: "#ffcf50" },
      3,
    );
    sprite(
      ".bbbbbb./bbbyybbb/byykykyb/.byyyyy./..bbbb..",
      470 - 18 * Math.sin(f * 3.14),
      222,
      { b: "#924d2f", y: "#ffc377", k: "black" },
      3,
    );
    for (let i = 0; i < 30; i++)
      oval(
        ((i * 53) % 480) + Math.sin(i + f * 10) * 7,
        f * 55 - (i % 4) * 10,
        4,
        2,
        "#a3d744",
      );
  },
};
