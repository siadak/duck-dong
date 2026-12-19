import { skills } from "../shared/skills.js";
import { pixel } from "./guide.js";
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
  const entries = [
    "Ruch paletki",
    "LPM: brak skilla",
    "Dash",
    "SPACJA · specjal",
  ].map((name, i) => {
    const el = document.createElement("span"),
      icon = document.createElement("canvas");
    icon.width = i === 3 ? 15 : 8;
    icon.height = i === 3 ? 6 : 10;
    const c = icon.getContext("2d");
    (i === 3 ? space : mouse).forEach((row, y) =>
      [...row].forEach((pixel, x) => {
        if (pixel === "#") c.fillStyle = "#ece7ff";
        else if (
          y >= 1 &&
          y < 5 &&
          ((i === 1 && x > 0 && x < 3) || (i === 2 && x > 4 && x < 7))
        )
          c.fillStyle = "#ffdb58";
        else return;
        c.fillRect(x, y, 1, 1);
      }),
    );
    el.append(icon, name);
    root.append(el);
    return el;
  });
  const esc = document.createElement("span");
  esc.textContent = "ESC: zwolnij mysz";
  root.append(esc);
  let last;
  const mouseIcon = entries[1].firstChild;
  return (p) => {
    const skill = skills[p.skill],
      text = skill ? "LPM: " + skill.name + " ×" + p.uses : "LPM: brak skilla";
    if (last !== text) {
      entries[1].replaceChildren(skill ? pixel(skill.sprite) : mouseIcon, text);
      last = text;
    }
    entries[2].lastChild.textContent = p.cooldown
      ? "Dash " + p.cooldown.toFixed(1) + " s"
      : "Dash";
    entries[2].classList.toggle("cooling", p.cooldown > 0);
    entries[3].classList.toggle("full", p.meter === FULL);
  };
}
