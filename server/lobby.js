import { WATCHERS } from "../public/shared/config.js";
import { game, playersConnected } from "./game.js";
export function seat(room, player, to) {
  const { players, viewers, state } = room,
    from = players.indexOf(player);
  if (
    state.phase !== "waiting" ||
    players[1]?.bot ||
    ![-1, 0, 1].includes(to) ||
    from === to ||
    players[to] ||
    (to === -1 && viewers.size >= WATCHERS)
  )
    return false;
  if (from >= 0) players[from] = null;
  viewers.delete(player);
  if (to < 0) viewers.add(player);
  else {
    players[to] = player;
    player.input = { ...state.paddles[to] };
  }
  for (const p of [...players, player]) if (p) p.ready = false;
  return true;
}
export function ready(room, player) {
  if (room.state.phase !== "waiting" || !room.players.includes(player)) return;
  player.ready = !player.ready;
  if (room.players.every((p) => p?.online && p.ready))
    playersConnected(room.state);
}
export function resetRoom(room) {
  const { players, state } = room;
  room.state = game(state.settings);
  players.forEach((p, i) => {
    if (!p) return;
    clearTimeout(p.timer);
    if (!p.online) {
      players[i] = null;
      return;
    }
    if (state.result?.change != null)
      p.elo += (i ? -1 : 1) * state.result.change;
    p.ready = !!p.bot;
    p.input = { ...room.state.paddles[i] };
  });
  if (players[1]?.bot && players[0]) playersConnected(room.state);
}
export function roster(room) {
  const info = (p) =>
    p && {
      elo: p.elo ?? null,
      role: p.role,
      uid: p.uid,
      nick: p.nick,
      avatar: p.avatar,
      ready: p.ready,
      ping: p.ping,
    };
  return {
    teams: room.players.map(info),
    viewers: Array.from(room.viewers, info),
  };
}
export function back(room, player) {
  if (
    room.state.phase !== "over" ||
    room.players[1]?.bot ||
    !room.players.includes(player)
  )
    return false;
  room.returning = true;
  return true;
}
