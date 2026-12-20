import { FULL } from "../shared/config.js";
const mouse = [
  "..####..",
  ".#..#.#.",
  "#..##..#",
  "#..##..#",
  "#..##..#",
  "########",
  "#......#",
  "#......#",
  ".#....#.",
  "..####..",
];
const space = [
  "###############",
  "#.............#",
  "#..#.......#..#",
  "#..#########..#",
  "#.............#",
  "###############",
];
export function legend(root) {
  const entries = ["Ruch paletki", "PPM · Dash", "SPACJA · ulti"].map(
    (name, i) => {
      const el = document.createElement("span"),
        icon = document.createElement("canvas");
      icon.width = icon.height = 16;
      const c = icon.getContext("2d");
      (i === 2 ? space : mouse).forEach((row, y) =>
        [...row].forEach((pixel, x) => {
          if (pixel === "#") c.fillStyle = "#ece7ff";
          else if (y >= 1 && y < 5 && i === 1 && x > 4 && x < 7)
            c.fillStyle = "#ffdb58";
          else return;
          c.fillRect(i === 2 ? x : x + 4, y + (i === 2 ? 5 : 3), 1, 1);
        }),
      );
      el.append(icon, name);
      root.append(el);
      return el;
    },
  );
  function shortcut(text) {
    const item = document.createElement("span");
    item.textContent = text;
    root.append(item);
    return item;
  }
  shortcut("ESC: zwolnij mysz");
  shortcut("F: pełny ekran");
  shortcut("1–4: emotki");
  const chat = shortcut("ENTER · Czat");
  return (p, bot) => {
    entries[2].hidden = !!p.wallGame;
    chat.hidden = !!bot;
    entries[1].lastChild.textContent = p.cooldown
      ? "PPM · Dash " + p.cooldown.toFixed(1) + " s"
      : "PPM · Dash";
    entries[1].classList.toggle("cooling", p.cooldown > 0);
    entries[2].lastChild.textContent = p.replaying
      ? "SPACJA · pomiń"
      : "SPACJA · ulti";
    entries[2].classList.toggle("full", p.meter === FULL);
  };
}
