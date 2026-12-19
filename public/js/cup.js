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
  let flash, lastCall;
  const title = document.title;
  modal.onclose = () => {
    clearInterval(flash);
    document.title = title;
  };
  socket.on("readyMatch", (m) => {
    if (lastCall === m.deadline + m.room) return;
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
  const canPlay = () => player.id && !spectatorOnly;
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
    send("list", {}, ({ list }) => {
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
  socket.on("cup", (t) => {
    const mine = t.players.find((q) => q.player_id === player.id),
      owner = player.id === t.owner_id;
    body.replaceChildren(
      el("h2", t.name),
      el(
        "div",
        statuses[t.status] + " · " + t.players.length + "/" + t.max_players,
      ),
      el("small", rules(t.settings)),
    );
    const link = el("input");
    link.readOnly = true;
    link.value = location.href;
    link.onclick = () => link.select();
    body.append(
      link,
      button("Kopiuj link", async () => {
        try {
          await navigator.clipboard.writeText(link.value);
          link.select();
        } catch {
          link.select();
        }
      }),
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
      if (owner && canPlay())
        body.append(
          button("Start", () => send("start"), t.players.length < 3),
          button("Odwołaj turniej", () => {
            if (confirm("Odwołać turniej?")) send("cancel");
          }),
        );
    }
    body.append(el("h3", "Uczestnicy"));
    for (const p of t.players) {
      const line = el("div", (p.online ? "● " : "○ ") + p.nick);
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
    if (room) return false;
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
