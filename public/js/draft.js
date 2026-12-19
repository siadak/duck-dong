import { pixel, duration } from "./guide.js";
import { portrait } from "./avatar.js";
import { HZ, MODES, DRAFT_SIZE } from "../shared/config.js";
export function draftScreen(root, defs, socket) {
  const grid = root.querySelector(".choices"),
    detail = root.querySelector(".detail div"),
    submit = root.querySelector(".detail button"),
    moves = root.querySelector(".moves");
  let pinned = false,
    selected,
    state,
    viewer,
    previous;
  function show(def) {
    selected = def;
    for (const [i, b] of buttons.entries())
      b.setAttribute("aria-pressed", String(defs[i] === def));
    const title = document.createElement("b");
    title.textContent =
      def.name +
      " · " +
      duration(def) +
      " · " +
      (def.target === "ja" ? "Ty" : "Rywal");
    detail.replaceChildren(
      title,
      document.createElement("br"),
      def.description,
    );
    submit.disabled =
      state.settings.draft.length % 2 !== viewer ||
      state.settings.draft.includes(def.id);
  }
  submit.onclick = () => {
    if (socket.connected) socket.emit("draftPick", { id: selected.id });
  };
  const buttons = defs.map((def) => {
    const el = document.createElement("button");
    el.append(pixel(def.sprite), def.name);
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
      return;
    }
    state = s;
    viewer = side;
    root.querySelector("time").textContent = Math.ceil(s.ticks / HZ) + " s";
    const { draft, bonuses } = s.settings;
    if (previous === draft.length) return;
    pinned = false;
    previous = draft.length;
    const turn = draft.length % 2,
      ban = bonuses === "ban";
    root.querySelector("b").textContent =
      MODES[bonuses] +
      " · " +
      (draft.length + 1) +
      "/" +
      DRAFT_SIZE +
      " · " +
      (turn === side ? "Twój ruch" : s.names[turn] + " wybiera");
    submit.textContent = ban ? "Zbanuj" : "Wybierz";
    moves.replaceChildren();
    for (let i = 0; i < DRAFT_SIZE; i++) {
      const item = document.createElement("span"),
        def = defs.find((d) => d.id === draft[i]);
      item.className = i % 2 ? "right" : "left";
      item.append(portrait(s.avatars[i % 2]), def?.name ?? "—");
      moves.append(item);
    }
    buttons.forEach((b, i) => {
      const j = draft.indexOf(defs[i].id);
      b.className = j < 0 ? "" : ban ? "banned" : j % 2 ? "right" : "left";
      b.setAttribute("aria-disabled", String(j >= 0));
    });
    show(defs.find((d) => !draft.includes(d.id)));
  };
}
