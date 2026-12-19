function snowman({ oval, box }, x) {
  oval(445, 243, 17, 17, "#effaff");
  oval(x, 217, 12, 12, "#ffffff");
  box(x - 14, 227, 29, 4, "#e35567");
  box(x - 6, 214, 3, 3, "#101a37");
  box(x + 3, 214, 3, 3, "#101a37");
  box(x - 11, 219, 11, 3, "#f89d35");
  box(x - 14, 204, 28, 3, "#263057");
  box(x - 9, 194, 18, 11, "#263057");
}
export default {
  id: "winter",
  name: "Zima",
  description: "Śnieżny podmuch nad zamarzniętym jeziorem.",
  free: false,
  palette: ["#527dad", "#a6d8ee", "#dbf1ff"],
  draw(a) {
    const { box } = a;
    box(0, 0, 480, 270, this.palette[0]);
    for (let i = 0; i < 36; i++) {
      const x = (i * 73) % 480;
      for (let j = 0; j < 22; j++)
        box(x - j, 2 * j, 2 * j + 1, 2, j < 6 ? "#e4faff" : "#284665");
    }
    box(0, 43, 480, 227, this.palette[1]);
    for (let i = 0; i < 58; i++)
      box((i * 71) % 480, 50 + ((i * 61) % 220), 25, 1, "#ddfaff");
    snowman(a, 445);
  },
  animate({ box }, t) {
    for (let i = 0; i < 75; i++)
      box(
        (i * 53 + t / 150) % 480,
        (i * 71 + t / (30 + (i % 3) * 22)) % 270,
        2,
        2,
        "#fff",
      );
  },
  goal(a, f) {
    a.box(425, 190, 42, 41, this.palette[1]);
    snowman(a, 445 + Math.sin(12 * f) * 5);
    for (let i = 0; i < 80; i++)
      a.box(
        (i * 73 + f * 600) % 480,
        i % 2 ? i % 39 : 230 + (i % 40),
        9,
        2,
        "#fff",
      );
  },
};
