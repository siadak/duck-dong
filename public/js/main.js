import { W, H, SEND, BUFFER, HZ, RETURN, WIN } from "../shared/config.js";
import { target } from "../shared/physics.js";
import { draw, effect } from "./render.js";
import { unlock, toggle, play } from "./audio.js";
const $ = (q) => document.querySelector(q);
const canvas = $("canvas"),
  form = $("form"),
  panel = $("article"),
  button = $("#action");
const socket = io({ autoConnect: false });
let code =
  new URLSearchParams(location.search).get("room")?.toUpperCase() || "";
let side,
  input,
  frames = [],
  lastCount = 0;
$("#nick").value = localStorage.nick || "";
if (code) $("#go").textContent = "Dołącz ▶";
toggle($("#sound"));
$("#sound").onclick = () => toggle($("#sound"), true);
function message(title, detail = "", action = "", handler = null) {
  panel.hidden = !title;
  $("h2").textContent = title;
  $("p").textContent = detail;
  button.hidden = !action;
  button.textContent = action;
  button.onclick = handler;
}
form.onsubmit = (e) => {
  e.preventDefault();
  unlock();
  localStorage.nick = $("#nick").value.trim();
  form.hidden = true;
  message("Łączenie…");
  socket.connect();
};
socket.on("connect", () =>
  socket.emit("join", {
    code,
    nick: $("#nick").value,
    token: sessionStorage["duck:" + code],
    tokens: [0, 1].map((i) => localStorage["duck:" + code + i]),
  }),
);
socket.on("joined", (data) => {
  side = data.side;
  code = data.code;
  sessionStorage["duck:" + code] = data.token;
  localStorage["duck:" + code + side] = data.token;
  history.replaceState(null, "", "/?room=" + code);
  $("#info").textContent = "POKÓJ " + code;
  $("#hint").textContent =
    (side ? "Prawa · turkusowa" : "Lewa · żółta") + " · do " + WIN + " pkt";
});
socket.on("disconnect", () => {
  frames = [];
  message("Utracono połączenie", "Próba powrotu…");
});
socket.on("connect_error", () => message("Brak połączenia", "Ponawiam próbę…"));
socket.on("errorRoom", (msg) => {
  socket.disconnect();
  message(msg, "", "Wróć", () => location.assign("/"));
});
async function copy() {
  try {
    await navigator.clipboard.writeText(location.href);
    button.textContent = "Skopiowano ✓";
  } catch {
    window.prompt("Skopiuj link", location.href);
  }
}
socket.on("fx", (e) => {
  effect(e);
  play(e.type);
});
socket.on("state", (s) => {
  const prev = frames.at(-1)?.s;
  if (
    prev?.phase !== s.phase ||
    prev?.paused !== s.paused ||
    prev?.ready.join() !== s.ready.join()
  ) {
    frames = [];
    if (s.paused)
      message(
        "Gracz rozłączony",
        "Czekamy na powrót do " + RETURN / 1000 + " s",
      );
    else if (s.phase === "waiting")
      message(
        "Czekamy na rywala",
        "Wyślij znajomemu link do pokoju",
        "Kopiuj link",
        copy,
      );
    else if (s.phase === "over")
      message(
        s.score[side] === WIN ? "Wygrana!" : "Przegrana",
        s.score.join(" : ") + (s.ready[side] ? " · Czekamy na rywala" : ""),
        s.ready[side] ? "" : "Rewanż",
        () => socket.emit("again"),
      );
    else message("");
  }
  const count = s.phase === "count" ? Math.ceil(s.ticks / HZ) : 0;
  if (count && count !== lastCount) play("count");
  lastCount = count;
  frames.push({ s, t: performance.now() });
  if (frames.length > 30) frames.shift();
});
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onmousemove = (e) => {
  const r = canvas.getBoundingClientRect();
  input = {
    x: ((e.clientX - r.left) * W) / r.width,
    y: ((e.clientY - r.top) * H) / r.height,
  };
};
setInterval(() => {
  if (input && socket.connected) socket.volatile.emit("input", input);
}, 1000 / SEND);
function paint(t) {
  const at = t - BUFFER;
  while (frames.length > 1 && frames[1].t <= at) frames.shift();
  const [a, b] = frames;
  if (a) {
    const f = b ? Math.max(0, (at - a.t) / (b.t - a.t || 1)) : 0;
    function mix(p, q) {
      return q
        ? { ...p, x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f }
        : p;
    }
    const s = a.s;
    draw(
      {
        ...s,
        paddles: s.paddles.map((p, i) =>
          i === side && input && !s.paused && s.phase !== "over"
            ? { ...p, ...target(p, input) }
            : mix(p, b?.s.paddles[i]),
        ),
        balls: s.balls.map((p, i) => mix(p, b?.s.balls[i])),
      },
      t,
    );
  } else draw(null, t);
  requestAnimationFrame(paint);
}
requestAnimationFrame(paint);
