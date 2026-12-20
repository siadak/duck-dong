import { pointer } from "./pointer.js";
import { records, summary } from "./records.js";
import { legend } from "./legend.js";
import { editAvatar, portrait } from "./avatar.js";
import { account, player, guestId, trainingReport } from "./account.js";
import { NOTICE } from "../shared/config.js";
import { InputHistory } from "./input-history.js";
import {
  SUMMARY,
  W,
  H,
  BUFFER,
  HZ,
  RETURN,
  CLASSIC,
} from "../shared/config.js";
import {
  controlledMove,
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
import { spectatorOnly } from "./device.js";
$("#mobileInfo").hidden = !spectatorOnly;

const canvas = $("#board"),
  form = $("#setup"),
  panel = $("article"),
  button = $("#action");
const updateLegend = legend($("#legend"));
const socket = io({ autoConnect: false });
import { chat } from "./chat.js";
const updateChat = chat(socket);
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
  report = $("#summary");
import { guide } from "./guide.js";
const catalog = await fetch("/catalog").then((r) => r.json());

import { draftScreen } from "./draft.js";
const draft = draftScreen($("#draft"), catalog.specials, socket);
const help = guide(catalog);
import { pixel } from "./guide.js";
import { PICKUP_RATES, pickupMode } from "../shared/config.js";
for (const [id, rate] of Object.entries(PICKUP_RATES))
  $("#pickups").add(
    new Option(
      id === "off" ? "Wył." : id + " · " + Math.round(rate * 100) + "%",
      id,
    ),
  );
import { ROUND_RATES } from "../shared/config.js";
for (const [id, rate] of Object.entries(ROUND_RATES))
  $("#frequency").add(
    new Option(id + " · " + Math.round(rate * 100) + "%", id),
  );

for (const d of catalog.rounds) {
  const label = document.createElement("label"),
    check = document.createElement("input");
  check.type = "checkbox";
  check.value = d.id;
  label.append(check, pixel(d.sprite), d.name);
  hint(label, d.description);
  $("#selection").append(label);
}
$("#rounds").onchange = () =>
  ($("#selection").hidden = $("#rounds").value !== "selected");

for (const def of catalog.specials)
  $("#special").add(new Option(def.name, def.id));
let returnCup;
socket.on("cupReturn", (code) => location.replace("/t/" + code));
function leave() {
  socket.disconnect();
  location.assign(returnCup ? "/t/" + returnCup : "/");
}
$("#home").onclick = $("#exitRoom").onclick = leave;
window.addEventListener("pagehide", () => socket.disconnect());
$("#again").onclick = () => socket.emit("again");
function rules(settings) {
  return [
    "Ulti · " +
      (catalog.specials.find((d) => d.id === settings.special)?.name ??
        (settings.special === "ban" ? "Bany" : "Losowe")),
    "Do " +
      settings.limit +
      " pkt · przewaga 2 pkt " +
      (settings.advantage ? "wł." : "wył."),
    "Znajdźki " +
      (pickupMode(settings.pickups) === "off"
        ? "wył."
        : pickupMode(settings.pickups)),
    "Przeszkody co 3 punkty " + (settings.wall ? "wł." : "wył."),
  ].join(" · ");
}
toggle($("#sound"));
musicControl($("#music"));
$("#sound").onclick = () => toggle($("#sound"), true);
function message(title, detail = "", action = "", handler = null) {
  panel.hidden = !title;
  report.hidden = true;
  $("#home").hidden = !title;
  $("article h2").textContent = title;
  $("p").textContent = detail;
  button.hidden = !action;
  button.textContent = action;
  button.onclick = handler;
}
import { choose, modes } from "./modes.js";
let mode = "classic";
function setMode(value = "classic") {
  mode = value;
  form.dataset.mode = mode;
  $("#special").disabled =
    mode === "doubles" || form.dataset.readonly === "true";
  if (mode === "doubles") $("#special").value = "ban";
  $("#setup h2").textContent = modes[mode][0] + " · " + modes[mode][1];
}
$("#surrender").onclick = () => socket.emit("surrender");
function readOptions() {
  return {
    ...(mode === "classic" ? {} : { mode }),
    advantage: $("#advantage").checked,
    special: $("#special").value,
    rounds: $("#rounds").value,
    frequency: $("#frequency").value,
    selected: Array.from(
      document.querySelectorAll("#selection input:checked"),
      (e) => e.value,
    ),
    limit: Number($("#limit").value),
    pickups: $("#pickups").value,
    wall: $("#wall").checked,
  };
}
function readOnly(value) {
  form.dataset.readonly = value;
  for (const el of form.querySelectorAll(".fields input,.fields select"))
    el.disabled = value;
  $("#go").hidden = $("#classic").hidden = value;
}
function closeSettings() {
  if (form.classList.contains("editing")) {
    $("#room").inert = false;
    $("#tabs").hidden = true;
    $("#tabs button").click();
    readOnly(false);
  }
  form.hidden = true;
  form.classList.remove("editing");
}
function setOptions(opts) {
  for (const key of ["wall", "advantage"]) $("#" + key).checked = opts[key];
  $("#rounds").value = opts.rounds;
  $("#rounds").onchange();
  $("#frequency").value = opts.frequency;
  for (const el of document.querySelectorAll("#selection input"))
    el.checked = opts.selected.includes(el.value);
  $("#special").value = opts.special;
  $("#pickups").value = pickupMode(opts.pickups);
  $("#limit").value = opts.limit;
  form.querySelector(".fields").scrollTop = 0;
}
setOptions(CLASSIC);
$("#classic").onclick = () => {
  setOptions(CLASSIC);
  if (form.classList.contains("editing")) {
    socket.emit("configure", CLASSIC);
    closeSettings();
  }
};
$("#settings").onclick = () => {
  $("#setup h2").textContent = "Ustawienia pokoju";
  $("#room").inert = true;
  $("#tabs").hidden = false;
  $("#tabs button").click();
  readOnly($("#settings").dataset.edit !== "true");
  setOptions(frames.at(-1).s.settings);
  setMode(frames.at(-1).s.settings.mode);
  $("#levelLabel").hidden = true;
  $("#go").textContent = "Zapisz ustawienia";
  form.classList.add("editing");
  form.hidden = false;
};
form.onsubmit = (e) => {
  e.preventDefault();
  if (form.dataset.readonly === "true") return;
  if (!$("#cupOptions").disabled) return createCup(form, readOptions());
  if (form.classList.contains("editing")) {
    socket.emit("configure", readOptions());
    closeSettings();
    return;
  }
  unlock();
  $("#logout").hidden = true;
  form.hidden = true;
  message("Łączenie…");
  socket.connect();
};
socket.on("pingCheck", (ack) => ack());
socket.on("connect", () =>
  socket.emit("join", {
    code,

    botLevel,
    spectatorOnly,
    settings: readOptions(),
    guest: guestId(),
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
  setIcons(data.icons, catalog.specials, catalog.rounds);
  side = data.side;
  code = data.code;
  $("#copy").textContent =
    modes[data.settings.mode ?? "classic"][0] + " · ⧉ Kod: " + code;
  $("#copy").prepend(
    pixel(modes[data.settings.mode ?? "classic"][2].split("/")),
  );
  $("#waitCode").onclick = copy;
  returnCup = data.cup;
  sessionStorage["duck:" + code] = data.token;

  history.replaceState(null, "", "/?room=" + code);
  $("#info").textContent =
    data.settings.mode === "training" ? "TRENING" : "POKÓJ " + code;
  setSide(side);
});
import { roomUI } from "./room.js";
const showLobby = roomUI(socket, copy, catalog);
function setSide(value) {
  side = value;
  frames = [];
  input = null;
  $("#hint").textContent =
    side < 0 ? "Widz" : side % 2 ? "Drużyna B" : "Drużyna A";
  $("#legend").style.visibility = side < 0 ? "hidden" : "visible";
}
socket.on("side", setSide);
socket.on("disconnect", () => {
  $("#room").hidden = true;
  $("#draft").hidden = true;
  updateChat(null);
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
import { record, startReplay, playback } from "./replay.js";
function skip() {
  if (side >= 0) socket.emit("skipReplay");
}
socket.on("veil", (e) => {
  effect({ ...e, type: "veil" });
  if (!e.flash) play("puff");
});
import { celebrate } from "./fields.js";
import { resetSwap } from "./input-history.js";
import { showSwap, showRewind } from "./render.js";
socket.on("noBall", () => notice("Brak piłki do cofnięcia", NOTICE));
socket.on("fx", (e) => {
  if (e.type === "swap") {
    showSwap(e);
    play("swap");
    return;
  }
  if (e.type === "rewind") {
    showRewind(e.trail);
    play("rewind");
    return;
  }
  if (e.type === "point") celebrate(frames.at(-1)?.s.field);
  if (e.replay) {
    effect(e);
    startReplay(e);
    play("rewind");
    return;
  }
  if (e.type === "bonus") {
    notice(e.name + " · " + e.description, NOTICE);
    $("#notice").style.color = e.side ? "#50ecd7" : "#ffdb58";
  }
  if (e.speed == null) effect(e);
  play(
    e.type,
    ["wall", "hit", "dashHit", "super"].includes(e.type)
      ? (e.speed ?? Math.hypot(e.vx || 0, e.vy || 0))
      : 0,
  );
});
socket.on("state", (s) => {
  walker.hidden = s.phase !== "waiting";
  record(s, side, skip);
  const again = $("#again");
  again.hidden = !(
    s.phase === "over" &&
    s.result &&
    !s.bot &&
    !s.cup &&
    !s.forfeit &&
    side >= 0
  );
  again.disabled = !!s.votes?.[side];
  const votes = $("#rematchVotes");
  votes.hidden = !s.votes;
  if (s.votes)
    votes.textContent = s.names
      .map((n, i) => n + (s.votes[i] ? " ✓" : " …"))
      .join(" · ");
  if (s.phase !== "waiting") {
    closeSettings();
    $("#manage").close();
  }
  if (s.phase !== "waiting" && help.open) help.close();
  soundtrack(musicMode(s));
  const prev = frames.at(-1)?.s;
  const own = s.paddles[side];
  $("#surrender").hidden = !(
    own &&
    !own.absent &&
    s.paddles[side ^ 2]?.absent &&
    s.phase !== "over"
  );
  $("#room").hidden = s.phase !== "waiting";
  updateChat(s, side);
  draft(s, side);
  updateLegend(
    { ...own, wallGame: !!s.wall?.solid, replaying: !!s.replay },
    s.bot,
  );
  if (s.phase === "waiting") {
    showLobby(s, side);
    if (
      form.classList.contains("editing") &&
      (form.dataset.readonly === $("#settings").dataset.edit ||
        JSON.stringify(prev?.settings) !== JSON.stringify(s.settings))
    )
      closeSettings();
  }

  $("#capture").classList.toggle("starting", s.phase === "start");
  mouse.update(
    side < 0 ? null : s.paused && !s.mousePaused ? "paused" : s.phase,
  );
  predicted =
    side < 0 ||
    !prev ||
    s.replay ||
    prev.replay ||
    s.paused ||
    s.phase === "over" ||
    prev.phase === "over"
      ? { ...own }
      : inputs.correct(predicted, own, s.acks[side], performance.now(), input);
  if (s.phase === "over" || (s.paused && !s.mousePaused)) {
    input = null;
  }
  if (s.phase === "waiting") input = null;
  if (!own?.swapId) relativeFallback = false;
  if (s.phase === "break") predicted.dash = 0;
  if (
    prev?.deadline !== s.deadline ||
    prev?.phase !== s.phase ||
    prev?.paused !== s.paused ||
    !!prev?.result !== !!s.result ||
    prev?.ready.join() !== s.ready.join()
  ) {
    frames = [];
    if (s.phase === "count" && prev?.phase === "waiting") notice("");
    if (s.mousePaused) message("");
    else if (s.paused) message("Gracz rozłączony");
    else if (s.phase === "waiting") {
      message("");
    } else if (s.phase === "over" && s.settings.mode === "training") {
      const r = s.result;
      message(
        "Odbicia · " + s.score[0],
        !r
          ? "Zapisywanie…"
          : r.error
            ? "Błąd zapisu"
            : "Rekord " + r.best + " · miejsce #" + r.rank,
        r ? "Jeszcze raz" : "",
        () => socket.emit("again"),
      );
    } else if (s.phase === "over") {
      const result = s.result;
      const change = !result
        ? " · Zapisywanie…"
        : result.error
          ? " · Błąd zapisu"
          : result.change == null
            ? " · Bez Elo"
            : "";
      message(
        (side < 0
          ? "Koniec meczu"
          : s.winner === side % 2
            ? "Wygrana"
            : "Przegrana") + (s.forfeit ? " walkowerem" : "!"),
        s.score.join(" : ") +
          change +
          (s.settings.mode === "king" && !s.forfeit ? " · " + s.reason : ""),
        s.cup ? "" : s.bot ? (result ? "Rewanż" : "") : "Wróć do lobby",
        () => {
          socket.emit(s.bot ? "again" : "back");
        },
      );

      summary(report, s);
    } else message("");
  }
  $("#waitCode").hidden = s.phase !== "cupWait";
  if (s.phase === "cupWait") {
    $("#waitCode").textContent = "⧉ Kod: " + s.cup.code;
    $("#waitCode").onclick = () => copyCup(s.cup.code);
    const pause = s.cup.readyAt > s.serverNow;
    message(
      pause ? "Przerwa w serii" : "Czekamy na rywala",
      s.cup.label +
        " · " +
        Math.max(
          0,
          Math.ceil(
            ((pause ? s.cup.readyAt : s.cup.deadline) - s.serverNow) / 1000,
          ),
        ) +
        " s",
    );
  }
  if (s.cup && s.phase === "over") $("p").textContent = s.cup.label;
  if (s.deadline)
    $("article h2").textContent =
      s.disconnected +
      " rozłączony · czekamy: " +
      Math.max(0, Math.ceil((s.deadline - s.serverNow) / 1000)) +
      " s";
  const count = s.phase === "count" ? Math.ceil(s.ticks / HZ) : 0;
  percussion(s, prev, count && count !== lastCount);
  lastCount = count;
  frames.push({ s, t: performance.now() });
  if (frames.length > 30) frames.shift();
});
document.addEventListener("keydown", (e) => {
  if (
    e.code === "Space" &&
    frames.at(-1)?.s.replay &&
    !e.target.matches("input,textarea")
  ) {
    e.preventDefault();
    if (!e.repeat) skip();
    return;
  }
  const state = frames.at(-1)?.s;
  if (
    state?.settings.mode === "training" &&
    state.phase === "over" &&
    state.result &&
    ["Space", "Enter"].includes(e.code)
  ) {
    e.preventDefault();
    if (!e.repeat) socket.emit("again");
    return;
  }
  if (state?.wall?.solid) return;
  if (side >= 0 && e.code === "Space" && frames.at(-1)?.s.phase === "play") {
    e.preventDefault();
    if (!e.repeat && socket.connected) socket.emit("special");
  }
});

const mouse = pointer(
  canvas,
  socket,
  () => predicted,
  (value) => {
    if (!value) {
      if (predicted) {
        input = {
          x: predicted.x,
          y: predicted.y,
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
  if (e.button === 0) {
    if (frames.at(-1)?.s.replay) return skip();
    mouse.capture();
    return;
  }
  if (!mouse.absolute() && document.pointerLockElement !== canvas) return;
  if (mouse.absolute()) trackMouse(e);
  if (e.button !== 2) return;
  const seq = sendInput(true);
  if (e.button === 2 && seq && frames.at(-1).s.phase === "play") {
    dash(predicted, input);
    socket.emit("dash", { seq });
  }
};
canvas.ondragstart = () => false;
canvas.oncontextmenu = (e) => e.preventDefault();
let relativeFallback = false;
socket.on("swap", (e) => {
  if (!predicted) return;
  input = resetSwap(predicted, inputs, mouse, e);
  relativeFallback = mouse.absolute();
  sendInput(true);
});
function trackMouse(e) {
  if (relativeFallback && input) {
    if (e.type === "mousemove")
      input = relativeCursor(
        predicted,
        input,
        e,
        canvas.getBoundingClientRect(),
        1,
      );
    return;
  }
  const r = canvas.getBoundingClientRect();
  input = {
    x: ((e.clientX - r.left) * W) / r.width,
    y: ((e.clientY - r.top) * (predicted?.height ?? H)) / r.height,
  };
}
document.onmousemove = (e) =>
  side < 0 ? undefined : mouse.absolute() ? trackMouse(e) : mouse.move(e);
function sendInput(reliable = false) {
  const state = frames.at(-1)?.s;
  if (
    side < 0 ||
    !input ||
    !socket.connected ||
    !state ||
    state.replay ||
    state.paused ||
    state.phase === "over"
  )
    return;
  const seq = inputs.record(predicted, performance.now());
  (reliable ? socket : socket.volatile).emit("input", {
    ...input,
    swapId: predicted.swapId,
    seq,
  });
  return seq;
}
let lastSend = -Infinity,
  framesPainted = 0,
  fps = 0,
  start = 0;
const debug = document.createElement("div");
debug.id = "debug";
debug.hidden = true;
document.body.append(debug);
document.addEventListener("keydown", (e) => {
  if (e.code === "F3") {
    e.preventDefault();
    if (!e.repeat) debug.hidden = !debug.hidden;
  }
});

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
    if (s.replay) {
      draw(playback(s, t - newest.t), t);
      requestAnimationFrame(paint);
      return;
    }
    if (side >= 0 && !s.paused && s.phase === "play")
      advanceCooldown(predicted, dt);
    if (
      side >= 0 &&
      input &&
      !s.paused &&
      ["count", "play", "break"].includes(s.phase)
    )
      controlledMove(
        predicted,
        input,
        dt,
        s.phase === "play" ? s.balls : [],
        s.paddles[1 - (side % 2)],
      );
    if (
      input &&
      ["count", "play", "break"].includes(s.phase) &&
      t - lastSend >= 1000 / HZ - 0.2
    ) {
      sendInput();
      lastSend = t;
    }
    framesPainted++;
    if (t - start >= 500) {
      fps = Math.round((framesPainted * 1000) / (t - start));
      start = t;
      framesPainted = 0;
    }
    if (!debug.hidden)
      debug.textContent =
        "Ping " +
        (s.pings[side] ?? "—") +
        " ms · " +
        fps +
        " FPS · tick " +
        s.tickMs +
        " ms · błąd " +
        (side < 0 ? "—" : inputs.error.toFixed(1)) +
        " jedn.";
    const paddles = s.paddles.map((p, i) =>
      i === side
        ? predicted
        : p.swapId !== a.s.paddles[i].swapId ||
            p.invisible ||
            a.s.paddles[i].invisible ||
            b?.s.paddles[i].invisible
          ? p
          : mix(a.s.paddles[i], b?.s.paddles[i]),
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

for (const kind of ["history", "ranking", "statistics", "best"])
  $("#" + kind).onclick = () => {
    menu.hidden = true;
    $("#editor").hidden = true;
    records(kind);
  };
function showMenu() {
  $("#surrender").hidden = true;
  $("#cupOptions").hidden = $("#cupOptions").disabled = true;
  $("#setup h2").textContent = "Ustawienia gry";
  $("#records").hidden = true;
  form.hidden = true;
  $("#editor").hidden = true;
  menu.hidden = false;
  $("#who").replaceChildren(portrait(player.avatar), player.nick);
  $("#profile").textContent = player.id ? "Profil i awatar" : "Ustawienia";
  $("#history").hidden = !player.id;
}
function setup(bot, value) {
  setMode(value);
  menu.hidden = true;
  form.hidden = false;
  $("#levelLabel").hidden = !bot;
  $("#go").textContent = bot ? "Rozpocznij mecz" : "Utwórz pokój";
}
choose(setup, (dialog) => startTraining(dialog));
form.addEventListener(
  "submit",
  () => {
    botLevel = $("#levelLabel").hidden ? null : $("#level").value;
  },
  { capture: true },
);
$("#joinCode").onsubmit = async (e) => {
  e.preventDefault();
  const value = e.target.elements[0].value.toUpperCase();
  try {
    const r = await fetch("/codes/" + value);
    if ((await r.json()).type === "cup") return location.assign("/t/" + value);
  } catch {
    return notice("Spróbuj ponownie", NOTICE);
  }
  code = value;
  menu.hidden = true;
  $("#levelLabel").hidden = true;
  form.requestSubmit();
};
$("#profile").onclick = () => {
  menu.hidden = true;
  editAvatar(showMenu);
};
for (const back of document.querySelectorAll(".back"))
  back.onclick = () =>
    form.classList.contains("editing") ? closeSettings() : showMenu();
import { cupUI } from "./cup.js";
const createCup = cupUI({
  rules,
  setup: () => {
    setup(false);
    setOptions(CLASSIC);
    $("#cupOptions").hidden = $("#cupOptions").disabled = false;
    $("#setup h2").textContent = "Nowy turniej";
    $("#go").textContent = "Utwórz turniej";
  },
});
import { initUI, hint } from "./ui.js";
initUI();
import { creditDuck } from "./credit.js";
const walker = creditDuck();
import { reward } from "./fields.js";
account((user, restored) => {
  if (
    user.reward?.length &&
    !(restored && (code || location.pathname.startsWith("/t/")))
  )
    reward(user, enterGame);
  else enterGame();
});
function enterGame() {
  if (createCup.init(code)) return;
  if (code) {
    $("#levelLabel").hidden = true;
    form.requestSubmit();
  } else showMenu();
}
import { musicMode } from "./music-mode.js";
import { copyCup } from "./cup.js";
import { relativeCursor } from "../shared/cursor.js";
async function startTraining(dialog) {
  const box = $("#solo");
  box.textContent = "Ładowanie…";
  try {
    const { best, rows } = await trainingReport();
    box.replaceChildren();
    const heading = document.createElement("h3");
    heading.textContent = "Twój rekord · " + best;
    box.append(heading, "TOP 5");
    for (const r of rows.slice(0, 5)) {
      const line = document.createElement("div");
      line.textContent = r.rank + ". " + r.nick + " · " + r.score;
      box.append(line);
    }
    if (!rows.length)
      box.append(
        document.createElement("div"),
        "Pierwszy wynik może być Twój!",
      );
    const start = document.createElement("button");
    start.textContent = "Start";
    start.title = "Jedna próba, jedno życie. Kliknij planszę, aby zacząć.";
    start.onclick = () => {
      dialog.close();
      menu.hidden = true;
      setMode("training");
      $("#levelLabel").hidden = true;
      form.requestSubmit();
    };
    box.append(start);
  } catch (e) {
    box.textContent = e.message;
  }
}
