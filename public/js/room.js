import { spectatorOnly } from "./device.js";
import { pingColor } from "./ping.js";
import { portrait } from "./avatar.js";
import { WATCHERS } from "../shared/config.js";
import { pixel, duration } from "./guide.js";
export function roomUI(socket, rules, copy, catalog) {
  const $ = (q) => document.querySelector(q);
  $("#copy").onclick = copy;
  for (const d of catalog.bonuses) {
    const item = document.createElement("div");
    item.append(
      pixel(d.sprite),
      d.name + " · " + duration(d) + " · " + d.description,
    );
    $("#loot div").append(item);
  }

  let previous, uid, me;
  socket.on("joined", (data) => {
    uid = data.uid;
    previous = null;
  });
  const dialog = $("#manage");
  function manage(p) {
    dialog.querySelector("h2").textContent = p.nick;
    for (const btn of dialog.querySelectorAll("button"))
      btn.onclick = () => {
        if (btn.value) socket.emit("manage", { uid: p.uid, role: btn.value });
        dialog.close();
      };
    dialog.showModal();
  }
  function person(p) {
    const el = document.createElement("span");
    if (p) {
      const ping = document.createElement("small");
      ping.style.color = pingColor(p.ping);
      ping.textContent = p.ping == null ? "—" : p.ping + " ms";
      el.append(
        portrait(p.avatar),
        p.nick + " · ",
        p.elo == null ? "gość" : "Elo " + p.elo,
        ping,
        {
          owner: "Właściciel",
          admin: "Admin",
          mod: "Moderator",
          member: "Osoba",
        }[p.role],
      );
      if (
        p.uid !== uid &&
        p.role !== "owner" &&
        ["admin", "owner"].includes(me?.role)
      ) {
        const more = document.createElement("button");
        more.textContent = "⋯";
        more.title = "Zarządzaj · " + p.nick;
        more.onclick = () => manage(p);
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
    $("#settings").hidden = !["owner", "admin", "mod"].includes(me?.role);
    controls.replaceChildren();
    function action(name, fn) {
      const b = document.createElement("button");
      b.textContent = name;
      b.onclick = fn;
      controls.append(b);
      return b;
    }
    $("#loot summary").textContent =
      "Znajdźki w grze · " +
      (s.settings.pickups ? catalog.bonuses.length : "wyłączone");
    $("#loot div").hidden = !s.settings.pickups;
    $("#rules").textContent = rules(s.settings);
    const { rounds, selected, frequency } = s.settings;
    const list = catalog.rounds.filter(
      (d) =>
        rounds !== "off" && (rounds !== "selected" || selected.includes(d.id)),
    );
    $("#pool").replaceChildren(
      "Rundy · " +
        (list.length
          ? rounds === "random"
            ? "Losowe 3 z puli"
            : rounds === "all"
              ? "Wszystkie"
              : "Wybrane"
          : "Wyłączone") +
        " · " +
        frequency,
      ...list.map((d) => {
        const el = pixel(d.sprite);
        el.title = d.name + " · " + d.description;
        return el;
      }),
    );
    $("#teams").replaceChildren(
      ...teams.map((p, i) => {
        const letter = i ? "B" : "A",
          el = document.createElement("div");
        el.append(
          "Drużyna " + letter,
          person(p),
          p?.ready ? "✓ Gotowy" : p ? "Czeka" : "",
        );
        if (!p)
          action("Dołącz do " + letter, () => socket.emit("seat", i)).disabled =
            spectatorOnly;
        return el;
      }),
    );
    $("#bench").replaceChildren(
      "Poczekalnia · " + viewers.length + "/" + WATCHERS,
      ...viewers.map(person),
    );
    if (side >= 0) {
      action(teams[side]?.ready ? "Cofnij gotowość" : "Gotowy", () =>
        socket.emit("ready"),
      );
      if (viewers.length < WATCHERS)
        action("Do poczekalni", () => socket.emit("seat", -1));
    }
  };
}
