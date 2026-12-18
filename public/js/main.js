import { editAvatar, portrait } from "./avatar.js";
import { account, player } from "./account.js";
import { NOTICE } from "../shared/config.js";
import { InputHistory } from "./input-history.js";
import { W, H, SEND, BUFFER, HZ, RETURN, WIN } from "../shared/config.js";
import {
  move,
  dash,
  advanceCooldown,
  extrapolateBall,
} from "../shared/physics.js";
import { draw, effect, setIcons } from "./render.js";
import { unlock, toggle, play } from "./audio.js";
const $ = (q) => document.querySelector(q);
const canvas = $("canvas"),
  form = $("#setup"),
  panel = $("article"),
  button = $("#action");
const socket = io({ autoConnect: false });
let code =
  new URLSearchParams(location.search).get("room")?.toUpperCase() || "";
let predicted, lastPaint;
const inputs = new InputHistory();
let side,
  input,
  frames = [],
  lastCount = 0;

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
  $("#logout").hidden = true;
  form.hidden = true;
  message("Łączenie…");
  socket.connect();
};
socket.on("connect", () =>
  socket.emit("join", {
    code,
    settings: { bonuses: $("#bonuses").checked, wall: $("#wall").checked },
    nick: player.nick,
    session: player.id ? localStorage.session : null,
    token: sessionStorage["duck:" + code],
    tokens: [0, 1].map((i) => localStorage["duck:" + code + i]),
  }),
);
let noticeTimer;
function notice(text, timeout = 0) {
  clearTimeout(noticeTimer);
  $("#notice").textContent = text;
  if (timeout)
    noticeTimer = setTimeout(() => ($("#notice").textContent = ""), timeout);
}
if (code) {
  $("#options").hidden = true;
  fetch("/rooms/" + encodeURIComponent(code) + "/settings")
    .then((res) => (res.ok ? res.json() : null))
    .then((settings) => {
      if (!settings) return;
      for (const key of ["bonuses", "wall"]) {
        const option = $("#" + key);
        option.checked = settings[key];
        option.disabled = true;
      }
      $("#options").hidden = false;
    })
    .catch(() => {}); // The joined event also supplies the authoritative settings.
}
socket.on("joined", (data) => {
  const status = (enabled) => (enabled ? "wł." : "wył.");
  notice(
    "Bonusy " +
      status(data.settings.bonuses) +
      " · Ściana " +
      status(data.settings.wall),
  );
  setIcons(data.icons);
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
  inputs.positions.clear();
  inputs.lastAck = 0;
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
  if (e.type === "bonus") notice(e.name, NOTICE);
  effect(e);
  play(e.type);
});
socket.on("state", (s) => {
  const prev = frames.at(-1)?.s;
  const own = s.paddles[side];
  predicted =
    !prev || s.paused || s.phase === "over" || prev.phase === "over"
      ? { ...own }
      : inputs.correct(predicted, own, s.acks[side], performance.now());
  if (s.phase === "break") predicted.dash = 0;
  if (
    prev?.phase !== s.phase ||
    prev?.paused !== s.paused ||
    prev?.ready.join() !== s.ready.join()
  ) {
    frames = [];
    if (s.phase === "play" && prev?.phase !== "play") notice("");
    if (s.paused)
      message(
        "Gracz rozłączony",
        "Czekamy na powrót do " + RETURN / 1000 + " s",
      );
    else if (s.phase === "waiting") {
      message(
        "Czekamy na rywala",
        "Wyślij znajomemu link do pokoju",
        "Kopiuj link",
        copy,
      );
      $("p").prepend(portrait(player.avatar));
    } else if (s.phase === "over")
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
document.addEventListener("keydown", (e) => {
  if (e.code === "Space" && frames.at(-1)?.s.phase === "play") {
    e.preventDefault();
    if (!e.repeat && socket.connected) socket.emit("special");
  }
});
let charging = false;
canvas.onmousedown = (e) => {
  e.preventDefault();
  trackMouse(e);
  if (e.button === 0) charging = true;
  const seq = sendInput(true);
  if (e.button === 2 && seq && frames.at(-1).s.phase === "play") {
    dash(predicted, input);
    socket.emit("dash", { seq });
  }
};
document.onmouseup = (e) => {
  if (e.button === 0) {
    charging = false;
    sendInput(true);
  }
};
window.onblur = () => {
  charging = false;
};
canvas.ondragstart = () => false;
canvas.oncontextmenu = (e) => e.preventDefault();
function trackMouse(e) {
  const r = canvas.getBoundingClientRect();
  input = {
    x: ((e.clientX - r.left) * W) / r.width,
    y: ((e.clientY - r.top) * H) / r.height,
  };
}
document.onmousemove = trackMouse;
function sendInput(reliable = false) {
  const state = frames.at(-1)?.s;
  if (
    !input ||
    !socket.connected ||
    !state ||
    state.paused ||
    state.phase === "over"
  )
    return;
  const seq = inputs.record(predicted, performance.now());
  (reliable ? socket : socket.volatile).emit("input", {
    ...input,
    seq,
    charging,
  });
  return seq;
}
setInterval(sendInput, 1000 / SEND);
function paint(t) {
  const dt = Math.max(0, t - (lastPaint ?? t)) / 1000;
  lastPaint = t;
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
    const newest = frames.at(-1);
    const s = newest.s;
    if (!s.paused && s.phase === "play") advanceCooldown(predicted, dt);
    if (input && !s.paused && s.phase !== "over")
      move(predicted, { ...input, charging }, dt);
    const paddles = s.paddles.map((p, i) =>
      i === side ? predicted : mix(a.s.paddles[i], b?.s.paddles[i]),
    );
    draw(
      {
        ...s,
        viewer: side,
        paddles,
        balls:
          s.phase === "play" && !s.paused
            ? s.balls.map((ball) =>
                extrapolateBall(ball, t - newest.t, paddles, s.wall),
              )
            : s.balls,
      },
      t,
    );
  } else draw(null, t);
  requestAnimationFrame(paint);
}
requestAnimationFrame(paint);
fetch("/version")
  .then((r) => r.json())
  .then(
    ({ version, commit }) =>
      ($("#version").textContent = version + " · " + commit),
  );

account(() => {
  $("#profile").hidden = !player.id;
  $("#profile").onclick = () => {
    form.hidden = true;
    editAvatar(() => (form.hidden = false));
  };
  $("#editor .back").onclick = () => {
    $("#editor").hidden = true;
    form.hidden = false;
  };
  form.hidden = false;
  if (code) form.requestSubmit();
});
