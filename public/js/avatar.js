import { duck, colors } from "./sprites.js";
import {
  ducks,
  rainbow,
  accessories,
  kaczork,
  arnold,
} from "../shared/avatar/ducks.js";
import { hats, positionedHat } from "../shared/avatar/hats.js";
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
  if (a?.duck === 14) {
    const step = Math.floor(performance.now() / 90);
    for (let i = 0; i < 18; i++) {
      c.fillStyle = i % 2 ? "#ffbf2c" : "#fff7af";
      const dx = (i * 7) % 19,
        dy = 14 - ((step + i * 5) % 19);
      c.fillRect(x + dx, y + dy, 1, 1 + ((i + step) % 3));
    }
  }
  if (a?.duck !== 15 && a?.duck !== 16)
    layer(duck, 0, 0, (ch, j, i) =>
      a?.duck === 12 && "yws".includes(ch)
        ? rainbow[Math.floor((j - 3) / 2)]
        : ch === "y"
          ? (j > 9 && lower) || body
          : ch === "s"
            ? shade
            : ch === "w" && light
              ? light
              : eye && j === 5 && i === 10
                ? eye
                : colors[ch],
    );
  const palette = {
    a: "#daefff",
    t: "#8695ae",
    v: "#34364c",
    b: "#3786fe",
    d: "#254397",
    k: "#190e35",
    p: "#ff50b8",
    m: "#c22073",
    w: "#fff",
    g: "#ffdc33",
    o: "#af5e14",
    r: "#fb3149",
    "#": "#18152d",
  };
  if (a?.duck === 16) {
    const ink = {
      ...palette,
      ...colors,
      "#": "#18152d",
      y: body,
      s: shade,
      w: light,
      a: "#cfdaf1",
      z: colors.a,
    };
    layer(arnold, 0, 0, (ch) => ink[ch]);
  }
  if (a?.duck === 15) {
    const ink = {
      ...palette,
      y: body,
      s: shade,
      w: light,
      l: lower,
      E: eye,
      B: "#f4ecd2",
      "#": "#11101a",
      g: "#f6a142",
      o: "#bd6027",
    };
    layer(kaczork, 0, -5, (ch) => ink[ch]);
  }
  for (const [dx, dy, pattern] of accessories[a?.duck] ?? [])
    layer(pattern.split("/"), dx, dy, (ch) => palette[ch]);
  const [, left, top, hat] = positionedHat(a?.duck, a?.hat);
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
    layer(badge.split("/"), 18, 4, (ch) =>
      ch === "w" ? "#fff" : color || "#ffdb58",
    );
}
export function portrait(a) {
  const el = document.createElement("canvas");
  el.width = 26;
  el.height = 21;
  el.className = "portrait";
  const ctx = el.getContext("2d");
  avatar(ctx, a, 0, 5);
  if (a?.duck === 14) {
    const copy = { ...a };
    const timer = setInterval(() => {
      if (!el.isConnected) return clearInterval(timer);
      ctx.clearRect(0, 0, 26, 21);
      avatar(ctx, copy, 0, 5);
    }, 90);
  }
  return el;
}
import { picker, reward } from "./fields.js";
export function editAvatar(done) {
  let field = player.id ? picker(player) : null;
  const claim = document.querySelector("#claim");
  claim.hidden = !player.reward?.length;
  claim.onclick = () =>
    reward(player, () => {
      if (!player.reward.length) {
        claim.hidden = true;
        field = picker({ ...player, field: field() });
      }
    });
  const form = document.querySelector("#editor"),
    values = { duck: 0, hat: 0, badge: 0, ...player.avatar };
  form.classList.toggle("guest", !player.id);
  form.querySelector("small").textContent = "";
  form.querySelector("h2").textContent = player.id
    ? "Profil i awatar"
    : "Ustawienia lokalne";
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
    if (!player.id) return done();
    try {
      player.avatar = await api("/avatar", { ...values, field: field() });
      Object.assign(player, await api("/me"));
      form.hidden = true;
      done();
    } catch (err) {
      form.querySelector("small").textContent = err.message;
    }
  };
}
