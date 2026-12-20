import { icon, hint } from "./ui.js";
import { spectatorOnly } from "./device.js";
import { pingColor } from "./ping.js";
import { portrait } from "./avatar.js";
import { BOT, WATCHERS } from "../shared/config.js";
import { pixel, duration } from "./guide.js";
export function roomUI(socket, copy, catalog) {
  const $ = (q) => document.querySelector(q);
  $("#copy").onclick = copy;

  $("#settings").prepend(icon("gear", "#161432"), " ");
  function symbol(name, text, color) {
    const wrap = document.createElement("i");
    wrap.append(icon(name, color));
    return hint(wrap, text);
  }
  const tabs = $("#tabs"),
    pane = $("#catalogue"),
    fields = $("#setup .fields");
  for (const [title, items] of [
    ["Mecz", null],
    ["Znajdźki", catalog.bonuses],
    ["Rundy", catalog.rounds],
    ["Ulti", catalog.specials],
  ]) {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.textContent = title;
    tab.onclick = () => {
      for (const b of tabs.children) b.classList.toggle("alt", b !== tab);
      fields.hidden = !!items;
      pane.hidden = !items;
      pane.replaceChildren();
      for (const d of items ?? []) {
        const item = document.createElement("div");
        item.append(
          pixel(d.sprite),
          d.name +
            " · " +
            (items === catalog.bonuses ? duration(d) + " · " : "") +
            d.description,
        );
        pane.append(item);
      }
      pane.scrollTop = 0;
    };
    tabs.append(tab);
  }
  const levels = [];
  let previous, uid, me;
  socket.on("joined", (data) => {
    uid = data.uid;
    previous = null;
  });
  const dialog = $("#manage");
  function manage(p, anchor) {
    dialog.querySelector("h2").textContent = p.nick;
    for (const btn of dialog.querySelectorAll("button"))
      btn.onclick = () => {
        if (btn.value) socket.emit("manage", { uid: p.uid, role: btn.value });
        dialog.close();
      };
    dialog.showModal();
    const r = anchor.getBoundingClientRect();
    dialog.style.left = Math.max(0, r.right - dialog.offsetWidth) + "px";
    dialog.style.top =
      Math.max(0, Math.min(innerHeight - dialog.offsetHeight, r.bottom + 4)) +
      "px";
  }
  function person(p) {
    const el = document.createElement("span");
    if (p) {
      const name = document.createElement("b");
      name.textContent = p.nick;
      el.append(portrait(p.avatar), name);
      const role = { owner: "Właściciel", admin: "Admin", mod: "Moderator" }[
        p.role
      ];
      if (role)
        el.append(
          symbol(p.role, role, p.role === "owner" ? "#ffdb58" : undefined),
        );
      el.append(
        p.bot ? "Bot" : p.elo == null ? "Gość" : "Elo " + p.elo,
        symbol(
          "ping",
          p.ping == null ? "Brak pomiaru" : p.ping + " ms",
          pingColor(p.ping),
        ),
      );
      const status = document.createElement("i");
      status.textContent = p.ready ? "✓" : "–";
      status.style.color = p.ready ? "#50ecd7" : "#ac9ccf";
      el.append(hint(status, p.ready ? "Gotowy" : "Czeka"));
      if (
        !p.bot &&
        p.uid !== uid &&
        p.role !== "owner" &&
        ["admin", "owner"].includes(me?.role)
      ) {
        const more = document.createElement("button");
        more.textContent = "⋯";
        more.title = "Zarządzaj · " + p.nick;
        more.onclick = () => manage(p, more);
        el.append(more);
      }
    } else el.textContent = "Wolne miejsce";
    return el;
  }
  return (s, side) => {
    const key = JSON.stringify([s.lobby, s.settings, side]);
    if (previous === key) return;
    previous = key;
    const { teams, viewers } = s.lobby,
      controls = $("#controls");
    me = [...teams, ...viewers].find((p) => p?.uid === uid);
    $("#settings").dataset.edit = ["owner", "admin", "mod"].includes(me?.role);
    controls.replaceChildren();
    function action(name, fn) {
      const b = document.createElement("button");
      b.textContent = name;
      b.onclick = fn;
      controls.append(b);
      return b;
    }

    const { limit, special, pickups } = s.settings;
    $("#rules").replaceChildren(
      symbol("flag", "Mecz do"),
      "Do " + limit,
      symbol("bolt", "Ulti"),
      catalog.specials.find((d) => d.id === special)?.name ??
        (special === "ban" ? "Bany" : "Losowe"),
      symbol("box", "Znajdźki"),
      pickups === "off" ? "Wył." : pickups,
    );
    if (s.settings.mode === "king")
      $("#rules").replaceChildren(
        symbol("flag", "Mecz do"),
        "Król · do " +
          limit +
          " · przewaga 2 pkt " +
          (s.settings.advantage ? "wł." : "wył."),
      );
    $("#waiting").textContent =
      "Poczekalnia · " + viewers.length + "/" + WATCHERS;
    $("#teams").replaceChildren(
      ...teams.map((p, i) => {
        if (teams.length === 4) {
          const letter = "AB"[i % 2] + (i < 2 ? 1 : 2),
            el = document.createElement("div");
          el.append(letter);
          if (p) el.append(person(p));
          else
            el.append(
              action("Dołącz do " + letter, () => socket.emit("seat", i)),
            );
          if (!p && spectatorOnly) el.lastChild.disabled = true;
          if ($("#settings").dataset.edit === "true") {
            if (p?.bot)
              el.lastChild.append(
                action("Usuń", () =>
                  socket.emit("botSeat", { slot: i, level: null }),
                ),
              );
            if (!p) {
              const select = document.createElement("select");
              for (const [k, v] of Object.entries(BOT))
                select.add(new Option(v.name, k));
              select.value = levels[i] ?? "medium";
              select.onchange = () => (levels[i] = select.value);
              el.append(
                select,
                action("Dodaj bota", () =>
                  socket.emit("botSeat", { slot: i, level: select.value }),
                ),
              );
            }
          }
          return el;
        }
        const letter = i ? "B" : "A",
          el = document.createElement("div");
        el.append("Drużyna " + letter, person(p));
        if (!p)
          action("Dołącz do " + letter, () => socket.emit("seat", i)).disabled =
            spectatorOnly;
        return el;
      }),
    );
    $("#bench").replaceChildren(...viewers.map(person));
    if (side >= 0) {
      action(teams[side]?.ready ? "Cofnij gotowość" : "Gotowy", () =>
        socket.emit("ready"),
      );
      if (viewers.length < WATCHERS)
        action("Do poczekalni", () => socket.emit("seat", -1));
    }
  };
}
