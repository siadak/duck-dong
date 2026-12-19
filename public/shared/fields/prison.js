export default {
  id: "prison",
  name: "Więzienie",
  description: "Krata, reflektor i czerwony alarm.",
  free: false,
  palette: ["#484658", "#5e5e70", "#121021"],
  draw({ box }) {
    box(0, 0, 480, 270, this.palette[0]);
    for (let y = 0; y < 270; y += 13)
      for (let x = -(y % 2) * 18; x < 480; x += 36)
        box(x, y, 35, 12, this.palette[1]);
    for (let x = 15; x < 480; x += 64) {
      box(x, 4, 40, 33, this.palette[2]);
      for (let i = 3; i < 40; i += 8) box(x + i, 4, 3, 33, "#9c98a9");
      box(x - 3, 35, 46, 4, "#333142");
    }
    for (let x of [12, 460]) box(x, 253, 8, 7, "#ff4a38");
  },
  animate({ box }, t) {
    for (let j = 0; j < 90; j += 2)
      box(
        240 + Math.sin(t / 1800) * 2.5 * j - j * 0.6,
        2 + j,
        4 + Math.floor(j * 1.2),
        2,
        "#fffabe34",
      );
  },
  goal({ box }, f) {
    if (Math.floor(f * 8) % 2 === 0) {
      box(0, 0, 480, 37, "#ff242488");
      box(0, 247, 480, 23, "#ff242488");
    }
  },
};
