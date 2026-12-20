import { pixel } from "./guide.js";
import { portrait } from "./avatar.js";
import { HZ, DRAFT_SIZE } from "../shared/config.js";
export function draftScreen(root, defs, socket) {
  const grid = root.querySelector(".choices"),
    detail = root.querySelector(".detail div"),
    submit = root.querySelector(".detail button"),
    moves = root.querySelector(".moves");
  let conflict = "",
    pinned = false,
    selected,
    state,
    viewer,
    previous;
  function show(def) {
    selected = def;
    for (const [i, b] of buttons.entries())
      b.setAttribute("aria-pressed", String(defs[i] === def));
    const title = document.createElement("b");
    title.textContent = def.name;
    detail.replaceChildren(
      title,
      document.createElement("br"),
      def.description,
    );
    submit.disabled =
      viewer < 0 ||
      state.settings.draft[viewer] ||
      state.settings.draft.includes(def.id);
  }
  socket.on(
    "banError",
    (msg) => (root.querySelector("b").textContent = conflict = msg),
  );
  submit.onclick = () => {
    if (socket.connected) socket.emit("draftPick", { id: selected.id });
  };
  const buttons = defs.map((def) => {
    const el = document.createElement("button");
    const desc = document.createElement("small");
    desc.textContent = def.description;
    el.append(pixel(def.sprite), def.name, desc);
    el.onclick = () => {
      pinned = true;
      show(def);
    };
    el.onfocus = () => show(def);
    el.onmouseenter = () => {
      if (!pinned) show(def);
    };
    grid.append(el);
    return el;
  });
  return (s, side) => {
    root.hidden = s.phase !== "draft" || s.paused;
    if (root.hidden) {
      previous = null;
      conflict = "";
      return;
    }
    state = s;
    side %= 2;
    viewer = side;
    root.querySelector("time").textContent = Math.ceil(s.ticks / HZ) + " s";
    const { draft } = s.settings;
    if (previous === draft.join()) return;
    pinned = false;
    previous = draft.join();
    root.querySelector("b").textContent =
      side < 0
        ? "Bany jednoczesne"
        : draft[side]
          ? "Czekasz na rywala"
          : conflict ||
            (s.paddles.length === 4
              ? "Jeden ban na drużynę · 4 różne ulti"
              : "Zbanuj jedno ulti");
    submit.textContent = "Zbanuj";
    moves.replaceChildren();
    for (let i = 0; i < DRAFT_SIZE; i++) {
      const item = document.createElement("span"),
        def = defs.find((d) => d.id === draft[i]);
      item.className = i % 2 ? "right" : "left";
      item.append(
        portrait(s.avatars[i]),
        (s.paddles.length === 4 ? ["Drużyna A", "Drużyna B"][i] : s.names[i]) +
          " · ",
        def?.name ?? "—",
      );
      moves.append(item);
    }
    buttons.forEach((b, i) => {
      const j = draft.indexOf(defs[i].id);
      b.className = j < 0 ? "" : "banned";
      b.setAttribute("aria-disabled", String(j >= 0));
    });
    show(defs.find((d) => !draft.includes(d.id)));
  };
}
