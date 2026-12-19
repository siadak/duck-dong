import { pingColor } from "./ping.js";
import { portrait } from "./avatar.js";
import { WATCHERS } from "../shared/config.js";
export function roomUI(socket, rules, copy) {
  const $ = (q) => document.querySelector(q);
  $("#copy").onclick = copy;

  let previous;
  function person(p) {
    const el = document.createElement("span");
    if (p) {
      const ping = document.createElement("small");
      ping.style.color = pingColor(p.ping);
      ping.textContent = p.ping == null ? "—" : p.ping + " ms";
      el.append(
        portrait(p.avatar),
        p.nick,
        p.elo == null ? "gość" : "Elo " + p.elo,
        ping,
        {
          owner: "Właściciel",
          admin: "Admin",
          mod: "Moderator",
          member: "Osoba",
        }[p.role],
      );
    } else el.textContent = "Wolne miejsce";
    return el;
  }
  return (s, side) => {
    const key = JSON.stringify([s.lobby, side]);
    if (previous === key) return;
    previous = key;
    const { teams, viewers } = s.lobby,
      controls = $("#controls");
    controls.replaceChildren();
    function action(name, fn) {
      const b = document.createElement("button");
      b.textContent = name;
      b.onclick = fn;
      controls.append(b);
    }
    $("#rules").textContent = rules(s.settings);
    $("#teams").replaceChildren(
      ...teams.map((p, i) => {
        const letter = i ? "B" : "A",
          el = document.createElement("div");
        el.append(
          "Drużyna " + letter,
          person(p),
          p?.ready ? "✓ Gotowy" : p ? "Czeka" : "",
        );
        if (!p) action("Dołącz do " + letter, () => socket.emit("seat", i));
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
