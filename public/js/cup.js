import { drawField } from "./fields.js";
import { portrait } from "./avatar.js";
import { stageName } from "../shared/cup.js";
import { player } from "./account.js";
import { spectatorOnly } from "./device.js";
import { play, unlock } from "./audio.js";
const $ = (q) => document.querySelector(q);
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function button(text, run, disabled = false) {
  const b = el("button", text);
  b.type = "button";
  b.onclick = run;
  b.disabled = disabled;
  return b;
}
const statuses = {
  registration: "Zapisy",
  running: "W toku",
  finished: "Zakończony",
  cancelled: "Odwołany",
};
export function cupUI({ setup, rules }) {
  const socket = io("/cups", { autoConnect: false }),
    panel = $("#cup"),
    body = $("#cupBody"),
    error = $("#cup output");
  const code = location.pathname.split("/t/")[1]?.toUpperCase(),
    go = (c) => location.assign("/t/" + c);
  const modal = el("dialog");
  modal.id = "cupCall";
  document.body.append(modal);
  let flash, lastCall, callCode;
  const title = document.title;
  modal.onclose = () => {
    clearInterval(flash);
    document.title = title;
  };
  socket.on("readyMatch", (m) => {
    if (
      new URLSearchParams(location.search).get("room") === m.room ||
      lastCall === m.deadline + m.room
    )
      return;
    callCode = m.code;
    lastCall = m.deadline + m.room;
    const timer = el("div"),
      end = Date.now() + m.deadline - m.serverNow;
    modal.replaceChildren(
      el("h2", "Twój mecz jest gotowy"),
      el("div", m.name + " · " + m.label),
      timer,
      button("Graj", () => location.assign("/?room=" + m.room)),
      button("Później", () => modal.close()),
    );
    if (!modal.open) modal.showModal();
    play("accent");
    function refresh() {
      const left = Math.ceil((end - Date.now()) / 1000);
      if (left <= 0) return modal.close();
      timer.textContent =
        Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
      document.title = left % 2 ? title : "Twój mecz jest gotowy!";
    }
    clearInterval(flash);
    flash = setInterval(refresh, 1000);
    refresh();
    if (window.Notification?.permission === "granted")
      try {
        new Notification("Twój mecz jest gotowy", {
          body: m.name + " · " + m.label,
        }).onclick = () => window.focus();
      } catch {}
  });
  socket.on("cupInvite", (t) => {
    const toast = button("Zaproszenie · " + t.name + " · Dołącz", () =>
      joinEdition(t.code),
    );
    toast.className = "invite";
    document.body.append(toast);
    setTimeout(() => toast.remove(), 15000);
  });
  const canPlay = () => player.id && !spectatorOnly;
  function joinEdition(code) {
    if (!canPlay()) return go(code);
    unlock();
    send("join", { code }, () => go(code));
  }
  function send(action, extra = {}, success = () => {}) {
    error.textContent = "";
    socket
      .timeout(15000)
      .emit("cupAction", { code, action, ...extra }, (err, res) => {
        const msg = err ? "Sprawdź połączenie" : res?.error;
        if (msg) {
          error.textContent = msg;
          $("#notice").textContent = msg;
        } else success(res);
      });
  }
  function show() {
    panel.hidden = false;
    $("#menu").hidden = true;
    body.replaceChildren();
  }
  $("#cupExit").onclick = () => location.assign("/");
  $("#cups").onclick = () => {
    show();
    body.append(
      el("h2", "Turnieje"),
      button(
        "Utwórz turniej",
        () => {
          panel.hidden = true;
          setup();
        },
        !canPlay(),
      ),
    );
    if (!canPlay())
      body.append(el("div", "Aby grać, zaloguj się na komputerze."));
    send("list", {}, ({ list, open }) => {
      body.append(el("h3", "Otwarte zapisy"));
      if (!open.length) body.append("Brak otwartych zapisów");
      for (const t of open) {
        const line = el(
          "div",
          t.name +
            " · " +
            t.owner +
            " · " +
            t.count +
            "/" +
            t.max +
            " · " +
            {
              single_elim: "Eliminacja",
              groups_elim: "Grupy i drabinka",
              round_robin: "Liga",
            }[t.format],
        );
        line.append(
          button(
            list.some((q) => q.code === t.code) ? "Otwórz" : "Dołącz",
            () =>
              list.some((q) => q.code === t.code)
                ? go(t.code)
                : joinEdition(t.code),
          ),
        );
        body.append(line);
      }
      for (const finished of [false, true]) {
        body.append(el("h3", finished ? "Zakończone" : "Moje turnieje"));
        const items = list.filter(
          (t) => (t.status === "finished") === finished,
        );
        if (!items.length) body.append("Brak turniejów");
        for (const t of items)
          body.append(
            button(t.name + " · " + statuses[t.status], () => go(t.code)),
          );
      }
    });
  };
  const chat = $("#cupChat"),
    log = chat.querySelector("div");
  chat.onsubmit = (e) => {
    e.preventDefault();
    const input = chat.querySelector("input");
    send("chat", { text: input.value }, () => (input.value = ""));
  };
  socket.on("cup", (t) => {
    chat.hidden = false;
    log.replaceChildren(
      ...t.chat.map((m) =>
        el(
          "div",
          (m.nick ? m.nick + " · " : "◆ ") + m.text,
          m.nick ? "" : "system",
        ),
      ),
    );
    log.scrollTop = log.scrollHeight;
    const format = {
      single_elim: "Pojedyncza eliminacja",
      round_robin: "Każdy z każdym",
      groups_elim: "Grupy i drabinka",
    }[t.format];
    if (
      modal.open &&
      callCode === t.code &&
      !t.matches.some(
        (m) => m.status === "ready" && m.deadline + m.room_code === lastCall,
      )
    )
      modal.close();
    const mine = t.players.find((q) => q.player_id === player.id),
      owner = player.id === t.owner_id;
    body.replaceChildren(
      el("h2", t.name),
      el(
        "div",
        statuses[t.status] + " · " + t.players.length + "/" + t.max_players,
      ),
      el(
        "div",
        format +
          " · " +
          t.series.toUpperCase() +
          " · finał " +
          t.final_series.toUpperCase(),
        "cupFormat",
      ),
      el(
        "small",
        rules(t.settings) +
          " · Rundy " +
          {
            off: "wyłączone",
            all: "wszystkie",
            random: "losowe",
            selected: t.settings.selected.join(", "),
          }[t.settings.rounds] +
          " · " +
          t.settings.frequency,
      ),
      el("br"),
    );
    body.append(button("⧉ Kod: " + t.code, () => copyCup(t.code)));
    if (t.next)
      body.append(
        button(
          "Dołącz do #" + (Number(t.name.match(/ #(\d+)$/)?.[1] || 1) + 1),
          () => joinEdition(t.next),
        ),
      );
    else if (owner && t.status === "finished")
      body.append(
        button("Powtórz turniej", () =>
          send("repeat", {}, ({ code }) => go(code)),
        ),
      );
    if (t.status === "registration") {
      if (canPlay())
        body.append(
          button(mine ? "Wypisz się" : "Zapisz się", () => {
            unlock();
            if (!mine && window.Notification?.permission === "default")
              Notification.requestPermission().catch(() => {});
            send(mine ? "leave" : "join");
          }),
        );
      else
        body.append(el("div", "Zapisy wymagają konta i komputera z myszką."));
      if (!player.id && !spectatorOnly)
        body.append(
          button("Zarejestruj się lub zaloguj", () => location.reload()),
        );
      if (owner && canPlay())
        body.append(
          button("Start", () => send("start"), t.players.length < 3),
          button("Odwołaj turniej", () => {
            if (confirm("Odwołać turniej?")) send("cancel");
          }),
        );
    }
    if (t.matches.length) drawCup(t, body, canPlay());
    body.append(el("h3", "Uczestnicy"));
    for (const p of t.players) {
      const line = el("div", (p.online ? "● " : "○ ") + p.nick);
      line.prepend(portrait(p.avatar));
      if (p.final_place) line.append(" · miejsce " + p.final_place);
      if (owner && canPlay() && t.status === "registration")
        line.append(
          button("Usuń", () => send("remove", { target: p.player_id })),
        );
      body.append(line);
    }
  });
  function create(form, settings) {
    const v = (k) => form.elements[k].value;
    send(
      "create",
      {
        name: v("cupName"),
        max_players: Number(v("capacity")),
        format: v("cupFormat"),
        series: v("series").toLowerCase(),
        final_series: v("finalSeries").toLowerCase(),
        settings,
      },
      (res) => go(res.code),
    );
  }
  create.init = (room) => {
    if (room && !player.id) return false;
    socket.auth = {
      session: player.id ? localStorage.session : null,
      mobile: spectatorOnly,
    };
    socket.on("connect_error", (e) => {
      error.textContent = e.message;
      $("#notice").textContent = e.message;
    });
    if (code) {
      show();
      socket.on("connect", () => send("view"));
    }
    socket.connect();
    return !!code;
  };
  return create;
}
function drawCup(t, root, playable) {
  const profile = (id) => t.players.find((p) => p.player_id === id);
  const champion = t.players.find((p) => p.final_place === 1);
  const sides = (m) => [m.player1_id, m.player2_id],
    finished = (m) => ["done", "walkover"].includes(m.status);
  const mine = (m) => !!player.id && sides(m).includes(player.id);
  const enter = (m) => location.assign("/?room=" + m.room_code);
  const names = (m) =>
    sides(m)
      .map((id) => profile(id)?.nick ?? (finished(m) ? "wolny los" : "…"))
      .join("  vs  ");
  const next = t.matches
    .filter((m) => mine(m) && !finished(m))
    .sort(
      (a, b) =>
        Number(a.status === "pending") - Number(b.status === "pending") ||
        a.round - b.round,
    )[0];
  const action = (m) =>
    mine(m) && playable && ["ready", "live"].includes(m.status)
      ? button("Graj", () => enter(m))
      : m.status === "live"
        ? button("Oglądaj", () => enter(m))
        : null;
  const state = (m) =>
    ({
      ready: "Gotowy",
      live: "W grze",
      pending: "Nadchodzący",
      done: "Koniec",
      walkover: "Walkower",
    })[m.status];
  if (next) {
    const card = el("div", null, "nextGame");
    card.append(
      el("b", "Twój następny mecz"),
      el("div", stageName(next) + " · " + names(next) + " · " + state(next)),
    );
    const b = action(next);
    if (b) card.append(b);
    root.append(card);
  }
  if (champion) {
    const podium = el("div", null, "podium"),
      canvas = el("canvas");
    canvas.width = 480;
    canvas.height = 270;
    const ctx = canvas.getContext("2d");
    const field =
      t.matches.find((m) => m.stage === "final")?.field ??
      t.matches.at(-1)?.field;
    drawField(ctx, field, performance.now());
    podium.append(canvas);
    for (const place of [2, 1, 3]) {
      const p = t.players.find((p) => p.final_place === place);
      if (!p) continue;
      const stand = el("div", null, "place" + place);
      stand.append(portrait(p.avatar), el("b", p.nick), el("strong", place));
      podium.append(stand);
    }
    root.append(el("h3", "★ Zwycięzca · " + champion.nick), podium);
  }
  const tables = el("div", null, "leagues");
  for (const { group, rows } of t.groups) {
    const box = el("div"),
      table = el("table");
    box.append(
      el("h3", t.format === "round_robin" ? "Tabela" : "Grupa " + group),
    );
    const head = table.insertRow();
    for (const name of ["Gracz", "Pkt", "Bilans", "Gole"])
      head.insertCell().textContent = name;
    for (const p of rows) {
      const row = table.insertRow();
      row.insertCell().append(portrait(p.avatar), p.nick);
      for (const key of ["points", "diff", "goals"])
        row.insertCell().textContent = p[key];
    }
    box.append(table);
    tables.append(box);
  }
  root.append(tables);
  const bracket = el("div", null, "bracket"),
    rounds = new Map();
  for (const m of t.matches
    .filter((m) => m.stage !== "group")
    .sort((a, b) => a.round - b.round || a.slot - b.slot)) {
    if (!rounds.has(m.round)) {
      const column = el("div");
      rounds.set(m.round, column);
      bracket.append(column);
    }
    const card = el(
      "div",
      null,
      "pair " +
        m.status +
        (champion && m.winner_id === champion.player_id ? " champion" : ""),
    );
    card.append(
      el(
        "small",
        stageName(m) +
          " · " +
          m.series.toUpperCase() +
          (m.status === "live" ? " ● LIVE" : ""),
      ),
    );
    sides(m).forEach((id, i) => {
      const p = profile(id),
        line = el("div", null, id && m.winner_id === id ? "winner" : "");
      line.append(
        p ? portrait(p.avatar) : "–",
        el("span", p?.nick ?? (finished(m) ? "Wolny los" : "Czekamy")),
        el("b", m["wins" + (i + 1)]),
      );
      card.append(line);
    });
    rounds.get(m.round).append(card);
  }
  if (rounds.size) root.append(el("h3", "Drabinka"), bracket);
  for (const [caption, states] of [
    ["Trwające", ["live"]],
    ["Gotowe", ["ready"]],
    ["Nadchodzące", ["pending"]],
    ["Zakończone", ["done", "walkover"]],
  ]) {
    const matches = t.matches.filter((m) => states.includes(m.status));
    if (!matches.length) continue;
    root.append(el("h3", caption));
    for (const m of matches) {
      const line = el("div", null, "cupLine");
      line.append(
        el("small", stageName(m) + " · " + m.series.toUpperCase()),
        el("span", names(m)),
        el(
          "b",
          m.wins1 + ":" + m.wins2 + (m.status === "walkover" ? " WO" : ""),
        ),
      );
      const b = action(m);
      if (b) line.append(b);
      if (finished(m))
        line.append(
          el(
            "small",
            m.games.map((g) => g.join(":")).join("  ") +
              (m.winner_id ? "  ✓ " + profile(m.winner_id).nick : ""),
          ),
        );
      root.append(line);
    }
  }
}
export async function copyCup(code) {
  const url = location.origin + "/t/" + code;
  try {
    await navigator.clipboard.writeText(url);
    $("#notice").textContent = "Skopiowano";
    setTimeout(() => {
      if ($("#notice").textContent === "Skopiowano")
        $("#notice").textContent = "";
    }, 1800);
  } catch {
    window.prompt("Skopiuj link", url);
  }
}
