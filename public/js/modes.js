import { pixel } from "./guide.js";
import { spectatorOnly } from "./device.js";
export const modes = {
  classic: ["Klasyczny", "1 na 1", "#.....#/#.....#/#..#..#/#.....#/#.....#"],
  doubles: ["Debel", "2 na 2", "##...##/##...##/...#.../##...##/##...##"],
  king: [
    "Król",
    "Na zmianę o ścianę",
    "#..#..#/##.#.##/#######/.#####./.#####.",
  ],
  training: [
    "Trening",
    "Solo, bij rekordy",
    "..###../.#...#./#.###.#/#.#.#.#/#.###.#/.#...#./..###..",
  ],
};
export function choose(setup, training) {
  const $ = (q) => document.querySelector(q),
    dialog = $("#modes"),
    tiles = $("#tiles"),
    vs = $("#opponents"),
    title = $("#modeTitle");
  function view(name, panel) {
    title.textContent = name;
    for (const p of [tiles, vs, $("#solo")]) p.hidden = p !== panel;
  }
  $("#play").onclick = () => {
    view(spectatorOnly ? "Tylko oglądanie" : "Wybierz tryb", tiles);
    dialog.showModal();
  };
  for (const [mode, [name, desc, art]] of Object.entries(modes)) {
    const b = document.createElement("button"),
      small = document.createElement("small");
    b.dataset.mode = mode;
    b.disabled = spectatorOnly;
    b.title = desc;
    small.textContent = desc;
    b.append(pixel(art.split("/")), name.toUpperCase(), small);
    tiles.append(b);
    const start = (bot) => {
      dialog.close();
      setup(bot, mode);
    };
    b.onclick = () => {
      if (mode === "training") {
        view(name, $("#solo"));
        return training(dialog);
      }
      if (mode === "king") return start(false);
      view(name, vs);
      $("#friend").onclick = () => start(false);
      $("#bot").onclick = () => start(true);
    };
  }
}
