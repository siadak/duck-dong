export default {
  id: "bayern",
  name: "Bayern",
  description: "Czerwono-białe trybuny, szaliki i fajerwerki.",
  free: false,
  palette: ["#791833", "#e04256", "#ffeded", "#369fe1"],
  draw({ box, ring }) {
    box(0, 0, 480, 270, "#33304b");
    for (let i = 0; i < 12; i++) box(i * 40, 35, 20, 235, "#392e46");
    for (let y of [42, 260]) box(8, y, 464, 1, "#826676");
    for (let x of [8, 471]) box(x, 42, 1, 218, "#826676");
    ring(240, 150, 44, 44, "#826676");
    box(0, 0, 480, 28, this.palette[0]);
    for (let i = 0; i < 120; i++) {
      const x = (i % 60) * 8,
        y = 3 + Math.floor(i / 60) * 12;
      box(x, y, 5, 5, "#f1ae93");
      box(x - 1, y + 5, 7, 6, this.palette[i % 5 === 1 ? 2 : 1]);
    }
    box(0, 27, 480, 8, "#ddddee");
    for (let x = -6; x < 480; x += 12)
      for (let y = 0; y < 8; y++)
        box(
          x + (7 - y) * 0.5,
          27 + y,
          2 * Math.min(y, 8 - y) + 1,
          1,
          this.palette[3],
        );
  },
  animate({ box }, t) {
    for (let i = 0; i < 40; i++) {
      const y = 9 + 4 * Math.sin(t / 240 + i * 4);
      box(i * 12, y, 11, 3, this.palette[1 + (i % 2)]);
      box(i * 12 + 4, y, 3, 3, "#a71e37");
    }
  },
  goal({ box }, f) {
    for (let x of [58, 240, 422])
      for (let i = 0; i < 32; i++)
        box(
          x + Math.cos(i * 3) * f * 65,
          31 + Math.sin(i * 3) * f * 52 + 30 * f * f,
          3,
          3,
          this.palette[1 + (i % 2)],
        );
  },
};
