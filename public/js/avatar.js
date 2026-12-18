import { duck, colors } from "./sprites.js";
import { ducks } from "../shared/avatar/ducks.js";
import { hats } from "../shared/avatar/hats.js";
import { badges } from "../shared/avatar/badges.js";
import { api, player } from "./account.js";
export function avatar(c, a, x, y, withBadge = true) {
  const [, body, shade, light, lower, eye] = ducks[a?.duck] || ducks[0];
  function layer(rows, dx, dy, palette) {
    rows.forEach((row, j) =>
      [...row].forEach((ch, i) => {
        if (ch === ".") return;
        c.fillStyle = palette(ch, j, i);
        c.fillRect(x + dx + i, y + dy + j, 1, 1);
      }),
    );
  }
  layer(duck, 0, 0, (ch, j, i) =>
    ch === "y"
      ? (j > 9 && lower) || body
      : ch === "s"
        ? shade
        : ch === "w" && light
          ? light
          : eye && j === 5 && i === 10
            ? eye
            : colors[ch],
  );
  const [, left, top, hat] = hats[a?.hat] || [];
  if (hat)
    layer(
      hat.split("/"),
      left,
      top,
      (ch) =>
        ({
          r: "#f34568",
          g: "#ffbf19",
          b: "#4083fa",
          o: "#965536",
          w: "#fff",
          "#": "#090919",
        })[ch],
    );
  const [, badge, color] = badges[a?.badge] || [];
  if (withBadge && badge)
    layer(badge.split("/"), 18, 4, () => color || "#ffdb58");
}
export function portrait(a) {
  const el = document.createElement("canvas");
  el.width = 26;
  el.height = 21;
  el.className = "portrait";
  avatar(el.getContext("2d"), a, 0, 5);
  return el;
}
export function editAvatar(done) {
  const form = document.querySelector("#editor"),
    values = { duck: 0, hat: 0, badge: 0, ...player.avatar };
  form.hidden = false;
  const preview = () =>
    form.querySelector("output").replaceChildren(portrait(values));
  for (const [key, list] of Object.entries({
    duck: ducks,
    hat: hats,
    badge: badges,
  })) {
    const field = form.elements[key];
    field.replaceChildren(...list.map(([name], i) => new Option(name, i)));
    field.value = values[key];
    field.onchange = () => {
      values[key] = Number(field.value);
      preview();
    };
  }
  preview();
  form.onsubmit = async (e) => {
    e.preventDefault();
    try {
      player.avatar = await api("/avatar", values);
      form.hidden = true;
      done();
    } catch (err) {
      form.querySelector("small").textContent = err.message;
    }
  };
}
