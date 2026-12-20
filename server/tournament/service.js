import {
  create,
  registration,
  repeatCup,
  openCups,
  codeType,
} from "./registration.js";
import { selectField } from "../fields.js";
import { forfeit } from "../results.js";
import { RETURN, CUP } from "../../public/shared/config.js";
import { cupRoom, restoreCup, syncRoom } from "./room.js";

import { stageName } from "../../public/shared/cup.js";
import { sides, update, done, standings } from "./engine.js";
import { post } from "../lobby.js";
export function tournaments(io, db, auth, rooms) {
  const ns = io.of("/cups"),
    cups = new Map(),
    online = new Map();
  const reserved = new Set();
  const used = {
    has: (key) => cups.has(key) || rooms.has(key) || reserved.has(key),
  };
  const successor = (t) =>
    [...cups.values()].find((c) => c.previous === t.code);
  let queue = Promise.resolve();
  function schedule(fn) {
    const result = queue.then(fn);
    queue = result.catch(() => {});
    return result;
  }
  async function restore() {
    for (const old of await db.cups()) {
      const t = restoreCup(old, Date.now());
      if (t !== old) await db.saveCup(t);
      install(t);
    }
  }
  let initialized = false;
  async function ensure() {
    if (!initialized) {
      await restore();
      initialized = true;
    }
  }
  function publish(t) {
    const players = t.players
      .filter((p) => !p.removed)
      .map((p) => ({
        ...p,
        online:
          online.has(p.player_id) ||
          t.matches.some((m) =>
            rooms
              .get(m.room_code)
              ?.players.some((q) => q.online && q.id === p.player_id),
          ),
      }));
    const groups = [...new Set(players.map((p) => p.group).filter(Boolean))]
      .sort()
      .map((group) => ({ group, rows: standings(t, group) }));
    ns.to("t:" + t.code).emit("cup", {
      ...t,
      players,
      groups,
      next: successor(t)?.code,
    });
  }
  function alertPlayer(socket, t, m) {
    const id = socket.data.user?.id;
    if (
      !socket.data.mobile &&
      m.status === "ready" &&
      m.ready_at <= Date.now() &&
      sides(m).includes(id) &&
      !rooms.get(m.room_code)?.players.some((p) => p.id === id && p.online)
    )
      socket.emit("readyMatch", {
        name: t.name,
        code: t.code,
        room: m.room_code,
        deadline: m.deadline,
        serverNow: Date.now(),
        label: stageName(m),
      });
  }
  function install(t) {
    cups.set(t.code, t);
    for (const m of t.matches) {
      let room = rooms.get(m.room_code);
      if (done(m)) {
        if (room && !room.ending) {
          room.ending = true;
          setTimeout(() => {
            if (rooms.get(m.room_code) !== room) return;
            io.to(m.room_code).emit("cupReturn", t.code);
            rooms.delete(m.room_code);
            io.in(m.room_code).socketsLeave(m.room_code);
          }, CUP.returnDelay).unref();
        }
        continue;
      }
      if (m.status === "pending") continue;
      if (!room) {
        room = cupRoom(t, m);
        rooms.set(m.room_code, room);
      }
      syncRoom(room, t, m);
    }
    publish(t);
  }
  async function save(t) {
    await db.saveCup(t);
    install(t);
  }
  ns.use(async (socket, next) => {
    try {
      const { session, mobile } = socket.handshake.auth;
      const user = session ? await auth.resolve(session) : null;
      socket.data.user = user && {
        id: user.id,
        nick: user.nick,
        avatar: user.avatar,
      };
      socket.data.mobile = !!mobile;
      await schedule(ensure);
      next();
    } catch {
      next(Error("Turnieje chwilowo niedostępne"));
    }
  });
  ns.on("connection", (socket) => {
    const p = socket.data.user;
    function presence(delta) {
      if (!p) return;
      const count = (online.get(p.id) || 0) + delta;
      if (count) online.set(p.id, count);
      else online.delete(p.id);
      for (const t of cups.values())
        if (t.players.some((q) => q.player_id === p.id)) publish(t);
    }
    presence(1);
    for (const t of cups.values())
      for (const m of t.matches) alertPlayer(socket, t, m);
    socket.on("disconnect", () => presence(-1));
    socket.on("cupAction", (data, reply) => {
      if (typeof reply !== "function") return;
      schedule(async () => {
        const { action, code, target } = data ?? {},
          now = Date.now();
        if (action === "list")
          return {
            open: openCups(cups),
            list: [...cups.values()]
              .filter(
                (t) =>
                  t.status === "finished" ||
                  (p &&
                    (t.owner_id === p.id ||
                      t.players.some(
                        (q) => q.player_id === p.id && !q.removed,
                      ))),
              )
              .map(({ name, status, code, created_at }) => ({
                name,
                status,
                code,
                created_at,
              }))
              .sort((a, b) => b.created_at - a.created_at),
          };
        if (
          !["view", "chat"].includes(action) &&
          p &&
          (await auth.resolve(socket.handshake.auth.session))?.id !== p.id
        )
          throw Error("Zaloguj się ponownie");
        if (["create", "repeat"].includes(action) && !socket.data.mobile) {
          const old = action === "repeat" ? cups.get(code) : null;
          if (old && successor(old)) throw Error("Turniej już powtórzony");
          const t =
            action === "repeat"
              ? repeatCup(old, p, now, used)
              : create(p, data, now, used);
          if (!t.code) throw Error("Brak wolnych kodów");
          reserved.add(t.code);
          try {
            await save(t);
          } finally {
            reserved.delete(t.code);
          }
          if (old) {
            publish(old);
            for (const peer of ns.sockets.values())
              if (
                old.players.some(
                  (q) => !q.removed && q.player_id === peer.data.user?.id,
                )
              )
                peer.emit("cupInvite", { name: t.name, code: t.code });
          }
          return { code: t.code };
        }
        const t = cups.get(code);
        if (!t) throw Error("Nie znaleziono turnieju");
        if (action === "view") {
          socket.join("t:" + code);
          publish(t);
          return {};
        }
        if (action === "chat" && socket.rooms.has("t:" + code)) {
          const next = structuredClone(t);
          const author = (socket.data.author ??= {
            uid: socket.id,
            nick: p?.nick ?? "Widz",
          });
          if (!post(next, data.text, author))
            throw Error("Do 200 znaków, raz na sekundę");
          await save(next);
          return {};
        }
        if (socket.data.mobile || !p) throw Error("Zaloguj się na komputerze");
        const next = registration(t, p, action, target, now);
        if (action === "start") post(next, "Turniej rozpoczęty!");
        await save(next);
        return {};
      }).then(reply, (e) =>
        reply({ error: e.code ? "Nie udało się zapisać turnieju" : e.message }),
      );
    });
  });

  function announce(t, m) {
    const nick = (id) => t.players.find((p) => p.player_id === id)?.nick ?? "—";
    post(
      t,
      stageName(m) +
        " · " +
        sides(m).map(nick).join(" vs ") +
        " · " +
        (m.status === "live"
          ? "start"
          : m.wins1 +
            ":" +
            m.wins2 +
            (m.status === "walkover" ? " WO" : "") +
            (m.winner_id ? " · wygrywa " + nick(m.winner_id) : "")),
    );
  }
  let busy = false;
  async function check() {
    if (busy) return;
    busy = true;
    try {
      await schedule(async () => {
        await ensure();
        for (const initial of cups.values()) {
          if (initial.status !== "running") continue;
          for (const entry of initial.matches.filter(
            (q) => q.status === "ready",
          )) {
            const t = cups.get(initial.code),
              m = t.matches.find((q) => q.id === entry.id),
              r = rooms.get(m.room_code),
              now = Date.now();
            if (!r || m.status !== "ready" || now < m.ready_at) continue;
            const present = r.players.map((p) => p.online);
            if (!present.every(Boolean) && now < m.deadline) {
              if (r.notified !== m.deadline) {
                r.notified = m.deadline;
                for (const socket of ns.sockets.values())
                  alertPlayer(socket, t, m);
              }
              continue;
            }
            const next = update(
                t,
                m.id,
                { present, field: m.field ?? selectField(r.players, [], true) },
                now,
              ),
              changed = next.matches.find((q) => q.id === m.id);
            if (changed.status !== "ready") announce(next, changed);
            await save(next);
            // A player can leave while Postgres commits the live transition.
            if (changed.status === "live")
              for (const [i, p] of r.players.entries())
                if (!p.online) {
                  p.deadline = Date.now() + RETURN;
                  p.timer = setTimeout(() => {
                    if (!p.online && rooms.get(m.room_code) === r)
                      forfeit(r.state, i);
                  }, RETURN);
                  p.timer.unref();
                }
          }
        }
      });
    } catch {
      console.warn("Ponowienie synchronizacji turniejów");
    } finally {
      busy = false;
    }
  }
  const timer = setInterval(check, CUP.poll);
  timer.unref();
  io.httpServer.once("close", () => clearInterval(timer));
  check();
  return {
    used,
    type: (code) => codeType(cups, rooms, code),
    presence: (code) => publish(cups.get(code)),
    ensure: () => schedule(ensure),
    store(room) {
      return {
        record: (game) =>
          schedule(async () => {
            const t = cups.get(room.cup);
            const next = update(
              t,
              room.matchId,
              {
                type: "game",
                winner: game.winner,
                score: [game.score1, game.score2],
                forfeit: game.settings.forfeit,
              },
              Date.now(),
            );
            const m = next.matches.find((q) => q.id === room.matchId);
            announce(next, m);
            const change = await db.record(
              { ...game, id: room.gameId, tournament_match_id: m.id },
              next,
            );
            room.players.forEach((p, i) => (p.elo += i ? -change : change));
            room.state.cup.label =
              stageName(m) +
              " · " +
              m.series.toUpperCase() +
              " · " +
              m.wins1 +
              ":" +
              m.wins2;
            install(next);
            return change;
          }),
      };
    },
  };
}
