import { CHAT_LIMIT, CHAT_SIZE, CHAT_DELAY } from "../shared/config.js";
export function chat(socket) {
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
    box.hidden = !s || s.bot;
    const open = s?.phase === "waiting" || side < 0;
    if (open !== last) {
      panel.open = open;
      last = open;
      window.dispatchEvent(new Event("resize"));
    }
  };
}
