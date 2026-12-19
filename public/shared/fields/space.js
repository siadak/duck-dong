export default {
  id: "space",
  name: "Kosmos",
  description: "Planety i mgławica, kometa i mały UFO.",
  free: false,
  palette: ["#100e36", "#9348b9", "#e88a72"],
  draw({ box, oval, ring }) {
    box(0, 0, 480, 270, this.palette[0]);
    for (let i = 0; i < 34; i++)
      oval(i * 14, 245 - i * 6 + Math.sin(i / 3) * 22, 44, 35, "#913db41c");
    oval(400, 28, 30, 30, this.palette[1]);
    oval(392, 24, 24, 26, "#5b43ae");
    ring(400, 28, 46, 8, "#f1a69a");
    oval(30, 242, 22, 22, this.palette[2]);
    oval(36, 238, 19, 18, "#b24f69");
    for (let i = 0; i < 150; i++)
      box((i * 137) % 480, (i * i * 11) % 270, 1, 1, "#ccbbff");
  },
  animate({ box }, t) {
    for (let i = 0; i < 82; i++)
      box(
        (i * 97 + t / (45 + (i % 3) * 60)) % 480,
        (i * 73) % 270,
        1 + (i % 2),
        1,
        "#c4c6ff",
      );
  },
  goal({ box, oval }, f) {
    for (let i = 0; i < 35; i++)
      box(
        f * 580 - i * 3,
        50 - 42 * f + i * 0.35,
        4,
        4,
        i < 5 ? "white" : "#be79fd",
      );
    oval(480 - f * 480, 244, 7, 7, "#42dace");
    oval(480 - f * 480, 248, 14, 4, "#be94fd");
  },
};
