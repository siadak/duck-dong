import { CHAT_LIMIT, CHAT_SIZE, CHAT_DELAY } from "../shared/config.js";
export function chat(socket) {
  const bench = stands(socket);
  const box = document.querySelector("#social"),
    panel = box.querySelector("details"),
    log = box.querySelector("#messages"),
    title = panel.querySelector("summary"),
    form = panel.querySelector("form"),
    input = form.querySelector("input");
  let unread = 0,
    last;
  input.maxLength = CHAT_LIMIT;
  function append(m) {
    const line = document.createElement("div");
    line.textContent = (m.nick ? m.nick + " · " : "◆ ") + m.text;
    line.className = m.uid ? "" : "system";
    log.append(line);
    if (log.children.length > CHAT_SIZE) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
    if (!panel.open) title.textContent = "Czat (" + ++unread + ")";
  }
  socket.on("history", (list) => {
    log.replaceChildren();
    list.forEach(append);
  });
  socket.on("chat", append);
  panel.ontoggle = () => {
    window.dispatchEvent(new Event("resize"));
    if (panel.open) {
      title.textContent = "Czat";
      unread = 0;
      log.scrollTop = log.scrollHeight;
    }
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    if (!input.value.trim()) return;
    socket.emit("chat", input.value);
    input.value = "";
    const b = form.querySelector("button");
    b.disabled = true;
    setTimeout(() => (b.disabled = false), CHAT_DELAY);
  };
  input.onkeydown = (e) => e.stopPropagation();
  document.addEventListener("keydown", (e) => {
    if (
      !box.hidden &&
      e.code === "Enter" &&
      !e.repeat &&
      !document.querySelector("dialog[open]") &&
      document.activeElement === document.body
    ) {
      e.preventDefault();
      document.exitPointerLock?.();
      panel.open = true;
      input.focus();
    }
  });
  return (s, side) => {
    bench(s?.phase === "waiting");
    box.hidden = !s || s.bot;
    const open = s?.phase === "waiting" || side < 0;
    if (open !== last) {
      panel.open = open;
      last = open;
      window.dispatchEvent(new Event("resize"));
    }
  };
}
import { portrait } from "./avatar.js";
import { BUBBLE } from "../shared/config.js";
function stands(socket) {
  const root = document.querySelector("#stands"),
    seats = new Map();
  let waiting = true;
  function refresh() {
    root.hidden = waiting || !seats.size;
  }
  socket.on("spectators", (rows) => {
    seats.clear();
    root.replaceChildren();
    for (const p of rows) {
      const seat = document.createElement("div"),
        name = document.createElement("small"),
        bubble = document.createElement("b");
      name.textContent = p.nick;
      seat.append(bubble, portrait(p.avatar), name);
      root.append(seat);
      seats.set(p.uid, seat);
    }
    refresh();
  });
  socket.on("chat", (m) => bubble(m, BUBBLE));
  function bubble(m, duration) {
    const seat = seats.get(m.uid);
    if (!seat) return;
    seat.firstChild.textContent = m.text.slice(0, 18);
    clearTimeout(seat.timer);
    seat.timer = setTimeout(() => (seat.firstChild.textContent = ""), duration);
  }
  socket.on("fx", (e) => {
    if (e.type === "point")
      for (const seat of seats.values())
        seat.animate(
          [
            { transform: "translateY(0)" },
            { transform: "translateY(-13px)" },
            { transform: "translateY(0)" },
          ],
          480,
        );
  });
  let uid;
  socket.on("joined", (data) => (uid = data.uid));
  const setting = document.querySelector("#emoteSetting input");
  setting.checked = localStorage.emotes !== "off";
  setting.onchange = () =>
    (localStorage.emotes = setting.checked ? "on" : "off");
  socket.on("emote", (m) => {
    if (m.uid !== uid && !setting.checked) return;
    const text = EMOTES[m.index];
    if (m.side < 0) bubble({ ...m, text }, EMOTE_MS);
    else showEmote(m.side, text);
    play(m.index === 0 ? "quack" : "emote");
  });
  document.addEventListener("keydown", (e) => {
    if (
      e.repeat ||
      !socket.connected ||
      e.target.matches("input,textarea,select,[contenteditable]") ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey
    )
      return;
    const index = Number(e.key) - 1;
    if (EMOTES[index]) socket.emit("emote", index);
  });
  return (value) => {
    waiting = value;
    refresh();
  };
}
if (!matchMedia("(pointer: fine)").matches) {
  const input = document.querySelector("#chat input");
  function fitKeyboard() {
    if (document.activeElement === input)
      input.scrollIntoView({ block: "nearest" });
  }
  window.visualViewport?.addEventListener("resize", fitKeyboard);
  input.addEventListener("focus", () => requestAnimationFrame(fitKeyboard));
}
import { EMOTES, EMOTE_MS } from "../shared/config.js";
import { showEmote } from "./render.js";
import { play } from "./audio.js";
