import { fields, fieldById } from "../shared/fields/index.js";
import { art } from "../shared/fields/art.js";
import { FIELD_GOAL_MS } from "../shared/config.js";
import { fieldSound } from "./audio.js";
const cache = new Map();
function background(f) {
  if (!cache.has(f.id)) {
    const canvas = document.createElement("canvas");
    canvas.width = 480;
    canvas.height = 270;
    f.draw(art(canvas.getContext("2d")));
    cache.set(f.id, canvas);
  }
  return cache.get(f.id);
}
const setting = document.querySelector("#fieldEffects");
setting.checked = localStorage.fieldEffects !== "off";
setting.onchange = () =>
  (localStorage.fieldEffects = setting.checked ? "on" : "off");
let goal = -Infinity;
export function celebrate(id) {
  if (!setting.checked) return;
  goal = performance.now();
  fieldSound(id);
}
export function drawField(c, id, t) {
  const f = fieldById(id);
  c.drawImage(background(f), 0, 0);
  if (setting.checked) {
    const a = art(c);
    f.animate(a, t);
    const age = (t - goal) / FIELD_GOAL_MS;
    if (age >= 0 && age < 1) f.goal(a, age);
  }
  if (!f.free) {
    const shade = c.createLinearGradient(0, 0, 0, 270);
    for (const [k, v] of [
      [0, 0.68],
      [0.15, 0.7],
      [0.25, 0.62],
      [0.74, 0.65],
      [1, 0.45],
    ])
      shade.addColorStop(k, "rgba(9,9,38," + v + ")");
    c.fillStyle = shade;
    c.fillRect(0, 0, 480, 270);
  }
}
export function picker(player) {
  const grid = document.querySelector("#fieldGrid"),
    info = document.querySelector("#fieldHint");
  let selected = player.field;
  function choose(f) {
    selected = f.id;
    info.textContent = f.description;
    for (const b of grid.children)
      b.setAttribute("aria-pressed", b.dataset.id === selected);
  }
  grid.replaceChildren();
  for (const f of fields) {
    const locked = !f.free && !player.unlocked_fields.includes(f.id);
    const b = thumbnail(f);
    b.type = "button";
    b.dataset.id = f.id;
    b.title = f.description;
    b.classList.toggle("locked", locked);

    if (locked)
      b.append(document.createElement("br"), icon("lock", "#fff"), " Płatne");
    b.onclick = () => {
      if (locked) info.textContent = "Płatne";
      else choose(f);
    };
    grid.append(b);
  }
  choose(fieldById(selected));
  return () => selected;
}
import { icon } from "./ui.js";
import { api } from "./account.js";
function thumbnail(f) {
  const b = document.createElement("button"),
    canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 270;
  canvas.getContext("2d").drawImage(background(f), 0, 0);
  b.append(canvas, f.name);
  return b;
}
export function reward(player, done) {
  const dialog = document.querySelector("#reward"),
    grid = dialog.querySelector("#giftGrid"),
    submit = dialog.querySelector("#unlockField"),
    info = dialog.querySelector("output");
  let selected;
  grid.replaceChildren();
  info.textContent = "";
  submit.disabled = true;
  for (const id of player.reward) {
    const b = thumbnail(fieldById(id));
    b.dataset.id = id;
    b.setAttribute("aria-pressed", "false");
    b.onclick = () => {
      selected = id;
      submit.disabled = false;
      for (const item of grid.children)
        item.setAttribute("aria-pressed", item === b);
    };
    grid.append(b);
  }
  document.querySelector("#later").onclick = () => dialog.close();
  dialog.onclose = done;
  submit.onclick = async () => {
    submit.disabled = true;
    dialog.inert = true;
    dialog.oncancel = (e) => e.preventDefault();
    try {
      Object.assign(player, await api("/claim-field", { field: selected }));
      dialog.close();
    } catch (e) {
      info.textContent = e.message;
      submit.disabled = false;
    } finally {
      dialog.inert = false;
      dialog.oncancel = null;
    }
  };
  dialog.showModal();
}
