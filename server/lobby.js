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
  room.reportSent = false;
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
  inherit(room);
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
  delete room.state.votes;
  room.returning = true;
  return true;
}

const members = (r) => [...r.players, ...r.viewers].filter((p) => p?.online);
export function inherit(r) {
  const all = members(r);
  if (!all.length || all.some((p) => p.role === "owner")) return;
  const oldest = (role) =>
    all.filter((p) => p.role === role).sort((a, b) => a.order - b.order)[0];
  (oldest("admin") ?? oldest("mod") ?? all[0]).role = "owner";
}
export function configure(r, p, options) {
  if (
    r.state.phase !== "waiting" ||
    !members(r).includes(p) ||
    !["owner", "admin", "mod"].includes(p.role) ||
    !options ||
    typeof options !== "object"
  )
    return false;
  const next = game({ ...r.state.settings, ...options });
  if (JSON.stringify(next.settings) === JSON.stringify(r.state.settings))
    return false;
  r.state = next;
  for (const player of r.players) if (player) player.ready = false;
  return true;
}
export function manage(r, p, uid, role) {
  const all = members(r),
    q = all.find((x) => x.uid === uid);
  if (
    r.state.phase !== "waiting" ||
    !all.includes(p) ||
    !["owner", "admin"].includes(p.role) ||
    !q ||
    q === p ||
    q.role === "owner"
  )
    return;
  if (role === "kick") {
    r.blocked.add(q.id ?? q.token);
    if (!q.id && q.guest) r.blocked.add("guest:" + q.guest);
  } else if (["admin", "mod", "member"].includes(role)) q.role = role;
  else return;
  return q;
}
import { CHAT_LIMIT, CHAT_SIZE, CHAT_DELAY } from "../public/shared/config.js";
export function post(room, text, p, now = Date.now()) {
  if (typeof text !== "string" || !text.trim() || text.length > CHAT_LIMIT)
    return;
  if (p) {
    if (now - p.lastChat < CHAT_DELAY) return;
    p.lastChat = now;
  }
  const entry = { text: text.trim(), uid: p?.uid, nick: p?.nick };
  room.chat.push(entry);
  if (room.chat.length > CHAT_SIZE) room.chat.shift();
  return entry;
}
import { EMOTES, EMOTE_DELAY } from "../public/shared/config.js";
export function emote(player, index, now = Date.now()) {
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= EMOTES.length ||
    now - player.lastEmote < EMOTE_DELAY
  )
    return false;
  player.lastEmote = now;
  return true;
}
export function rematch(room, player) {
  const { state, players } = room;
  if (
    room.cup ||
    room.returning ||
    state.phase !== "over" ||
    !state.result ||
    state.replay ||
    state.forfeit ||
    !players.includes(player) ||
    players.some((p) => !p?.online)
  )
    return false;
  state.votes ??= players.map((p) => !!p.bot);
  state.votes[players.indexOf(player)] = true;
  if (!state.votes.every(Boolean)) return false;
  resetRoom(room);
  room.elapsed = 0;
  room.state.field = state.field;
  if (room.state.phase === "waiting") playersConnected(room.state);
  return true;
}
