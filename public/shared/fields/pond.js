export default {
  id: "pond",
  name: "Staw",
  description: "Lilie wodne, trzciny i skacząca żaba.",
  free: false,
  palette: ["#154763", "#53a95b", "#ff98be"],
  draw({ box, oval }) {
    box(0, 0, 480, 270, this.palette[0]);
    for (let i = 0; i < 15; i++) {
      let x = (i * 127) % 480,
        y = i % 2 ? 24 : 251;
      oval(x, y, 17, 7, this.palette[1]);
      box(x, y, 17, 2, this.palette[0]);
      if (i % 3 === 0)
        for (let j = -1; j < 2; j++)
          oval(x + j * 4, y - 5, 3, 5, this.palette[2]);
    }
    for (let i = 0; i < 30; i++) {
      const x = ((i * 17) % 64) + (i % 2 ? 414 : 0),
        y = 210 + ((i * 17) % 41);
      box(x, y, 2, 60, "#63974a");
      box(x - 1, y, 4, 12, "#d28b5b");
    }
  },
  animate({ ring }, t) {
    for (let i = 0; i < 9; i++)
      ring(
        (i * 131) % 480,
        15 + i * 29,
        10 + Math.sin(i + t / 800) * 7,
        5,
        "#68c0d8",
      );
  },
  goal({ sprite, ring }, f) {
    sprite(
      ".g..g./.kggk./gggggg/.gyyg./gg..gg",
      120 + 68 * f,
      241 - 32 * Math.sin(f * 3.14),
      { g: "#92e041", k: "#102039", y: "#ffea96" },
      3,
    );
    ring(127, 251, 48 * f, 16 * f, "#90daec");
  },
};
