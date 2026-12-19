import { pointer } from "./pointer.js";
import { records, delta } from "./records.js";
import { legend } from "./legend.js";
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
import {
  percussion,
  unlock,
  toggle,
  play,
  musicControl,
  soundtrack,
} from "./audio.js";
const $ = (q) => document.querySelector(q);
const canvas = $("#board"),
  form = $("#setup"),
  panel = $("article"),
  button = $("#action");
const updateLegend = legend($("#legend"));
const socket = io({ autoConnect: false });
let code =
  new URLSearchParams(location.search).get("room")?.toUpperCase() || "";
let predicted, lastPaint;
const inputs = new InputHistory();
let side,
  input,
  frames = [],
  lastCount = 0;

let botLevel = null;
const menu = $("#menu"),
  lobby = $("#lobby");
import { guide } from "./guide.js";
const catalog = await fetch("/catalog").then((r) => r.json());
import { MODES } from "../shared/config.js";
import { draftScreen } from "./draft.js";
for (const [id, name] of Object.entries(MODES))
  $("#bonuses").add(new Option(name, id));
const draft = draftScreen($("#draft"), catalog.specials, socket);
const help = guide(catalog);
for (const def of catalog.specials)
  $("#special").add(new Option(def.name, def.id));
$("#home").onclick = () => location.assign("/");
function rules(settings) {
  return [
    "Ulti · " +
      (catalog.specials.find((d) => d.id === settings.special)?.name ??
        (settings.special === "ban" ? "Bany" : "Losowe")),
    "Do " + settings.limit + " pkt",
    "Bonusy · " + MODES[settings.bonuses],
    ...["Ściana", "Rundy"].map(
      (name, i) =>
        name + " " + ([settings.wall, settings.rounds][i] ? "wł." : "wył."),
    ),
  ].join(" · ");
}
toggle($("#sound"));
musicControl($("#music"));
$("#sound").onclick = () => toggle($("#sound"), true);
function message(title, detail = "", action = "", handler = null) {
  panel.hidden = !title;
  lobby.hidden = true;
  $("#home").hidden = !title;
  $("article h2").textContent = title;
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

    botLevel,
    settings: {
      special: $("#special").value,
      rounds: $("#rounds").checked,
      limit: Number($("#limit").value),
      bonuses: $("#bonuses").value,
      wall: $("#wall").checked,
    },
    nick: player.nick,
    session: player.id ? localStorage.session : null,
    token: sessionStorage["duck:" + code],
  }),
);
let noticeTimer;
function notice(text, timeout = 0) {
  clearTimeout(noticeTimer);
  $("#notice").textContent = text;
  if (timeout)
    noticeTimer = setTimeout(() => ($("#notice").textContent = ""), timeout);
}
socket.on("joined", (data) => {
  notice("");
  setIcons([...data.icons, ...catalog.specials]);
  side = data.side;
  code = data.code;
  sessionStorage["duck:" + code] = data.token;

  history.replaceState(null, "", "/?room=" + code);
  $("#info").textContent = "POKÓJ " + code;
  setSide(side);
});
import { roomUI } from "./room.js";
const showLobby = roomUI(socket, rules, copy);
function setSide(value) {
  side = value;
  frames = [];
  input = null;
  $("#hint").textContent = side < 0 ? "Widz" : side ? "Drużyna B" : "Drużyna A";
  $("#legend").style.visibility = side < 0 ? "hidden" : "visible";
}
socket.on("side", setSide);
socket.on("disconnect", () => {
  $("#room").hidden = true;
  $("#draft").hidden = true;
  mouse.update(null);
  soundtrack("menu");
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
    notice("Skopiowano ✓", NOTICE);
  } catch {
    window.prompt("Skopiuj link", location.href);
  }
}
socket.on("fx", (e) => {
  if (e.type === "bonus") {
    notice(e.name + " · " + e.description, NOTICE);
    $("#notice").style.color = e.side ? "#50ecd7" : "#ffdb58";
  }
  effect(e);
  play(e.type);
});
socket.on("state", (s) => {
  if (s.phase !== "waiting" && help.open) help.close();
  soundtrack(["waiting", "over"].includes(s.phase) ? "menu" : "match");
  const prev = frames.at(-1)?.s;
  const own = s.paddles[side];
  $("#room").hidden = s.phase !== "waiting";
  draft(s, side);
  updateLegend(own ?? {});
  if (s.phase === "waiting") showLobby(s, side);

  mouse.update(
    side < 0 ? null : s.paused && !s.mousePaused ? "paused" : s.phase,
  );
  predicted =
    side < 0 || !prev || s.paused || s.phase === "over" || prev.phase === "over"
      ? { ...own }
      : inputs.correct(predicted, own, s.acks[side], performance.now());
  if (s.phase === "over" || (s.paused && !s.mousePaused)) {
    charging = false;
    input = null;
  }
  if (s.phase === "break") predicted.dash = 0;
  if (
    prev?.phase !== s.phase ||
    prev?.paused !== s.paused ||
    !!prev?.result !== !!s.result ||
    prev?.ready.join() !== s.ready.join()
  ) {
    frames = [];
    if (s.phase === "count" && prev?.phase === "waiting") notice("");
    if (s.mousePaused) message("");
    else if (s.paused)
      message(
        "Gracz rozłączony",
        "Czekamy na powrót do " + RETURN / 1000 + " s",
      );
    else if (s.phase === "waiting") {
      message("");
    } else if (s.phase === "over") {
      const result = s.result;
      const change = !result
        ? " · Zapisywanie…"
        : result.error
          ? " · Błąd zapisu"
          : result.change == null
            ? " · Bez Elo"
            : " · Elo " + delta(side ? -result.change : result.change);
      message(
        (side < 0
          ? "Koniec meczu"
          : s.winner === side
            ? "Wygrana"
            : "Przegrana") + (s.forfeit ? " walkowerem" : "!"),
        s.score.join(" : ") +
          change +
          (s.ready[side] ? " · Czekamy na rywala" : ""),
        s.bot && result ? "Rewanż" : "",
        () => socket.emit("again"),
      );
    } else message("");
  }
  const count = s.phase === "count" ? Math.ceil(s.ticks / HZ) : 0;
  percussion(s, prev, count && count !== lastCount);
  lastCount = count;
  frames.push({ s, t: performance.now() });
  if (frames.length > 30) frames.shift();
});
document.addEventListener("keydown", (e) => {
  if (side >= 0 && e.code === "Space" && frames.at(-1)?.s.phase === "play") {
    e.preventDefault();
    if (!e.repeat && socket.connected) socket.emit("special");
  }
});
let charging = false;
const mouse = pointer(
  canvas,
  socket,
  () => predicted,
  (value) => {
    if (!value) {
      charging = false;
      if (predicted) {
        input = {
          x: predicted.x,
          y: predicted.reverse ? H - predicted.y : predicted.y,
        };
        sendInput(true);
      }
    }
    input = value;
  },
);
canvas.onmousedown = (e) => {
  e.preventDefault();
  if (side < 0) return;
  if (mouse.capture()) return;
  if (mouse.absolute()) trackMouse(e);
  if (e.button === 0) charging = true;
  const seq = sendInput(true);
  if (e.button === 2 && seq && frames.at(-1).s.phase === "play") {
    dash(predicted, input);
    socket.emit("dash", { seq });
  }
};
document.onmouseup = (e) => {
  if (e.button === 0 && charging) {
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
document.onmousemove = (e) =>
  mouse.absolute() ? trackMouse(e) : mouse.move(e);
function sendInput(reliable = false) {
  const state = frames.at(-1)?.s;
  if (
    side < 0 ||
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
    if (side >= 0 && !s.paused && s.phase === "play")
      advanceCooldown(predicted, dt);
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

for (const kind of ["history", "ranking"])
  $("#" + kind).onclick = () => {
    menu.hidden = true;
    records(kind);
  };
function showMenu() {
  $("#records").hidden = true;
  form.hidden = true;
  $("#editor").hidden = true;
  menu.hidden = false;
  $("#who").replaceChildren(portrait(player.avatar), player.nick);
  $("#profile").hidden = $("#history").hidden = !player.id;
}
function setup(bot) {
  menu.hidden = true;
  form.hidden = false;
  $("#levelLabel").hidden = !bot;
  $("#go").textContent = bot ? "Rozpocznij mecz" : "Utwórz pokój";
}
$("#friend").onclick = () => setup(false);
$("#bot").onclick = () => setup(true);
form.addEventListener(
  "submit",
  () => {
    botLevel = $("#levelLabel").hidden ? null : $("#level").value;
  },
  { capture: true },
);
$("#joinCode").onsubmit = (e) => {
  e.preventDefault();
  code = e.target.elements[0].value.toUpperCase();
  menu.hidden = true;
  $("#levelLabel").hidden = true;
  form.requestSubmit();
};
$("#profile").onclick = () => {
  menu.hidden = true;
  editAvatar(showMenu);
};
for (const back of document.querySelectorAll(".back")) back.onclick = showMenu;
account(() => {
  if (code) {
    $("#levelLabel").hidden = true;
    form.requestSubmit();
  } else showMenu();
});
