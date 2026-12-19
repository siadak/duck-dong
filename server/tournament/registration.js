import { randomUUID, randomBytes } from "node:crypto";
import { game } from "../game.js";
import { start } from "./engine.js";
import { CUP } from "../../public/shared/config.js";
function requireRule(value, message = "Brak uprawnień") {
  if (!value) throw Error(message);
}
export function create(p, data, now) {
  requireRule(p?.id);
  const name = typeof data.name === "string" && data.name.trim();
  requireRule(
    name &&
      name.length <= 50 &&
      Number.isInteger(data.max_players) &&
      data.max_players >= 4 &&
      data.max_players <= CUP.max &&
      ["bo1", "bo3"].includes(data.series) &&
      ["bo1", "bo3", "bo5"].includes(data.final_series),
    "Sprawdź nazwę i format",
  );
  return {
    id: randomUUID(),
    code: randomBytes(4).toString("hex").toUpperCase(),
    name,
    owner_id: p.id,
    series: data.series,
    final_series: data.final_series,
    format:
      data.format === "single_elim"
        ? data.format
        : data.max_players <= 4
          ? "round_robin"
          : "groups_elim",
    max_players: data.max_players,
    settings: game(data.settings).settings,
    status: "registration",
    players: [],
    matches: [],
    created_at: now,
    chat: [],
  };
}
export function registration(source, p, action, target, now) {
  requireRule(p?.id && source.status === "registration");
  const t = structuredClone(source),
    index = t.players.findIndex((q) => q.player_id === p.id);
  if (action === "join") {
    requireRule(
      index < 0 && t.players.filter((q) => !q.removed).length < t.max_players,
      "Zapisy niedostępne",
    );
    t.players.push({
      player_id: p.id,
      tournament_id: t.id,
      nick: p.nick,
      avatar: p.avatar,
      joined_at: now,
      removed: false,
    });
  } else if (action === "leave") {
    requireRule(index >= 0 && !t.players[index].removed);
    t.players.splice(index, 1);
  } else {
    requireRule(p.id === t.owner_id);
    if (action === "start") return start(t, now, Math.random);
    if (action === "cancel") {
      t.status = "cancelled";
      t.finished_at = now;
    } else {
      const q = t.players.find((q) => q.player_id === target);
      requireRule(action === "remove" && q);
      q.removed = true;
    }
  }
  return t;
}
