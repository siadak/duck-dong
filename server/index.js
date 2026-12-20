import { tournaments } from "./tournament/service.js";
import { project, transitions, remember, safeEffect } from "./visibility.js";
import { kingBoard } from "./king-records.js";
import { connectionError, unavailable, logFailure } from "./connection.js";
import { finish, forfeit } from "./results.js";
import { specials } from "../public/shared/specials/index.js";
import { seat, ready, resetRoom, roster } from "./lobby.js";
import { WATCHERS, SUMMARY, BOT } from "../public/shared/config.js";
import { makeBot, runBot } from "./bot.js";
import { database } from "./postgres.js";
import { memory } from "./memory.js";
import { authRoutes, normalize } from "./auth.js";
import { readFileSync } from "node:fs";
const { version } = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url)),
);
import { rounds } from "./rounds/index.js";
import { bonuses, icons } from "../public/shared/bonuses/index.js";
import { dash } from "../public/shared/physics.js";
import { selectField } from "./fields.js";
import helmet from "helmet";
import express from "express";
import { createServer } from "node:http";
import { roomCode } from "./room-code.js";
import { randomUUID } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Server } from "socket.io";
import { HZ, SEND, RETURN, MAX_STEPS } from "../public/shared/config.js";
import { emote, post, inherit, configure, manage, back } from "./lobby.js";
import { pick } from "./draft.js";
import { skipReplay, arm, game, tick } from "./game.js";

export function createApp(db = memory()) {
  const app = express();
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'self'"],
          imgSrc: ["'self'", "data:"],
          fontSrc: ["'self'"],
          frameAncestors: ["'none'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          connectSrc: [
            "'self'",
            (req) => {
              const host = req.headers.host;
              return /^[a-z0-9.\-:[\]]+$/i.test(host) && host
                ? "wss://" + host + " ws://" + host
                : "'self'";
            },
          ],
        },
      },
    }),
  );
  app.use(express.json({ limit: "4kb" }));
  const auth = authRoutes(app, db);
  app.use((err, req, res, next) => {
    if (!connectionError(err)) return next(err);
    res.status(503).json({ error: unavailable });
  });
  app.get("/catalog", (_, res) =>
    res.json({
      bonuses,
      rounds: [...rounds.values()],
      specials: [...specials.values()],
    }),
  );
  app.get("/version", (req, res) =>
    res.json({
      version,
      commit: process.env.RENDER_GIT_COMMIT?.slice(0, 7) || "dev",
    }),
  );
  app.use(
    "/font",
    express.static(
      fileURLToPath(
        new URL("../node_modules/@fontsource/press-start-2p/", import.meta.url),
      ),
    ),
  );
  app.use(
    express.static(fileURLToPath(new URL("../public/", import.meta.url))),
  );
  const http = createServer(app),
    io = new Server(http, { maxHttpBufferSize: 4096 });
  const rooms = new Map();
  const cups = tournaments(io, db, auth, rooms);
  app.get("/codes/:code", async (req, res) => {
    await cups.ensure();
    res.json({ type: cups.type(req.params.code.toUpperCase()) });
  });
  app.get("/t/:code", (_, res) =>
    res.sendFile(
      fileURLToPath(new URL("../public/index.html", import.meta.url)),
    ),
  );
  app.get("/rooms/:code/settings", (req, res) => {
    const room = rooms.get(req.params.code.toUpperCase());
    if (!room) return res.sendStatus(404);
    res.json(room.state.settings);
  });
  function closeRoom(code) {
    const room = rooms.get(code);
    if (!room) return;
    rooms.delete(code);
    room.players.forEach((p) => clearTimeout(p?.timer));
    io.to(code).emit("errorRoom", "Pokój został zamknięty");
    io.in(code).disconnectSockets();
  }
  io.on("connection", (socket) => {
    let joined = false;
    socket.on("join", async (data) => {
      if (joined) return;
      const reject = (msg) => socket.emit("errorRoom", msg);
      let user;
      if (data?.session) {
        try {
          user = await auth.resolve(data.session);
        } catch {
          return reject(unavailable);
        }
        if (!user) return reject("Sesja wygasła");
        if (joined || !socket.connected) return;
      }
      let code =
        typeof data?.code === "string" ? data.code.toUpperCase() : data?.code;
      if (
        !code ||
        (typeof code === "string" && [6, 10].includes(code.length))
      ) {
        try {
          await cups.ensure();
        } catch {
          return reject(unavailable);
        }
        if (joined || !socket.connected) return;
      }
      const nick = user?.nick || normalize(data?.nick);
      if (!nick) return reject("Podaj nick");
      const spectatorOnly = data?.spectatorOnly === true;
      if (spectatorOnly && !code)
        return reject("Na tym urządzeniu możesz oglądać mecze");
      let rating = user?.elo;
      if (
        user &&
        (code ? rooms.get(code)?.state.settings.mode : data.settings?.mode) ===
          "king"
      ) {
        try {
          rating = (await db.kingRating(user.id))?.elo ?? INITIAL_ELO;
        } catch {
          return reject(unavailable);
        }
        if (joined || !socket.connected) return;
      }
      const creator = !code;
      if (!code) {
        if (data.settings?.mode === "king" && data.botLevel)
          return reject("Król wymaga dwóch graczy");
        let best = 0;
        if (data.settings?.mode === "training") {
          if (!user && typeof data.guest !== "string")
            return reject("Brak identyfikatora gościa");
          try {
            best = (await db.training(trainingKey(user?.id, data.guest))).best;
          } catch {
            return reject(unavailable);
          }
          if (joined || !socket.connected) return;
        }
        code = roomCode(cups.used);
        if (!code) return reject("Brak wolnych kodów pokoi");
        const state = game(data.settings),
          practice =
            state.settings.mode === "training" ||
            (typeof data.botLevel === "string" &&
              Object.hasOwn(BOT, data.botLevel));
        if (state.settings.mode === "training") state.best = best;
        rooms.set(code, {
          chat: [],
          order: 0,
          blocked: new Set(),
          elapsed: 0,
          viewers: new Set(),
          practice,
          state,
          players: state.paddles.map((p, i) =>
            i && practice
              ? { ...makeBot(data.botLevel), input: { ...p } }
              : null,
          ),
        });
      }
      const room = rooms.get(code);

      if (!room) return reject("Pokój nie istnieje");
      const ps = room.players;
      const guest = typeof data.guest === "string" ? data.guest : null;
      if (
        room.blocked.has(user?.id) ||
        (!user &&
          (room.blocked.has(data.token) || room.blocked.has("guest:" + guest)))
      )
        return reject("Usunięto Cię z pokoju");
      let side = spectatorOnly
        ? -1
        : ps.findIndex((p) => p && !p.online && p.token === data.token);
      if (room.cup) {
        side =
          user && !spectatorOnly
            ? ps.findIndex((p) => p.id === user.id && !p.online)
            : -1;
        if (side >= 0)
          Object.assign(ps[side], {
            avatar: user.avatar,
            elo: user.elo,
            field: user.field,
          });
      }
      if (side >= 0 && ps[side].id !== user?.id) side = -1;
      if (
        side < 0 &&
        user &&
        !(room.cup && spectatorOnly) &&
        [...ps, ...room.viewers].some((p) => p?.id === user.id)
      )
        return reject("Ten profil już gra");
      if (creator) side = 0;
      if (side < 0 && (room.practice || room.viewers.size >= WATCHERS))
        return reject("Pokój jest pełny");
      joined = true;
      const player = ps[side] ?? {
        nick,
        avatar: user?.avatar || {},
        field: user?.field ?? "classic",
        id: user?.id,
        elo: rating,
        order: room.order++,
        guest,
        uid: randomUUID(),
        role: creator ? "owner" : "member",
        token: randomUUID(),
        input: { ...room.state.paddles[0] },
        ready: false,
      };
      if (side < 0) room.viewers.add(player);
      else ps[side] = player;
      clearTimeout(player.timer);
      delete player.deadline;
      const wasExpired = player.expired;
      player.online = true;
      if (side >= 0) restoreSeat(room, side);
      if (room.cup) cups.presence(room.cup);
      player.socket = socket;
      if (side >= 0) room.state.mousePaused = false;
      player.ack = 0;
      socket.join(code);
      function spectators() {
        io.to(code).emit(
          "spectators",
          Array.from(room.viewers, ({ uid, nick, avatar }) => ({
            uid,
            nick,
            avatar,
          })),
        );
      }
      spectators();
      function say(text, author) {
        const entry = post(room, text, author);
        if (entry) io.to(code).emit("chat", entry);
      }
      socket.emit("history", room.chat);
      say(player.nick + " dołącza do pokoju");
      socket.on("emote", (index) => {
        if (
          ["play", "count", "break"].includes(room.state.phase) &&
          emote(player, index)
        )
          io.to(code).emit("emote", { index, uid: player.uid, side });
      });
      socket.on("chat", (text) => say(text, player));
      function probe() {
        const start = performance.now();
        socket.timeout(PING_INTERVAL).emit("pingCheck", (err) => {
          if (socket.connected)
            player.ping = err ? null : Math.round(performance.now() - start);
        });
      }
      const pingTimer = setInterval(probe, PING_INTERVAL);
      probe();
      socket.once("disconnect", () => clearInterval(pingTimer));
      socket.emit("joined", {
        uid: player.uid,
        cup: room.cup,
        side,
        code,
        token: player.token,
        settings: room.state.settings,
        icons,
      });
      if (
        side >= 0 &&
        ps.every((p) => p?.online || p?.expired) &&
        (room.practice || room.state.phase !== "waiting")
      )
        if (!wasExpired) startRoom(room);
      socket.on("botSeat", (data) => {
        if (botSeat(room, player, data?.slot, data?.level))
          say(player.nick + " zmienia skład botów");
      });
      socket.on("surrender", () => {
        if (canGiveUp(room.state, side)) forfeit(room.state, side);
      });
      socket.on("configure", (options) => {
        if (configure(room, player, options))
          say(player.nick + " zmienia ustawienia pokoju");
      });
      socket.on("manage", (data) => {
        const q = manage(room, player, data?.uid, data?.role);
        if (q)
          say(
            player.nick +
              " → " +
              q.nick +
              " · " +
              {
                admin: "Admin",
                mod: "Moderator",
                member: "odebranie roli",
                kick: "wyrzucenie",
              }[data.role],
          );
        if (q && data.role === "kick") {
          q.socket.emit("errorRoom", "Usunięto Cię z pokoju");
          q.socket.disconnect(true);
        }
      });
      socket.on("seat", (to) => {
        if (!room.cup && !spectatorOnly && seat(room, player, to)) {
          side = to;
          spectators();
          say(
            player.nick + " → " + ["poczekalnia", "A", "B", "A2", "B2"][to + 1],
          );
          socket.emit("side", side);
        }
      });
      socket.on("ready", () => {
        if (side < 0 || room.state.phase !== "waiting") return;
        ready(room, player);
        say(
          player.nick +
            (player.ready ? " · gotowość" : " · cofnięcie gotowości"),
        );
      });
      socket.on("start", () => {
        if (
          side >= 0 &&
          room.state.phase === "start" &&
          ps.every((p) => p?.online || p?.expired)
        )
          room.state.clicked[side] = true;
      });
      socket.on("draftPick", (data) => {
        if (
          side >= 0 &&
          ps.every((p) => p?.online || p?.expired) &&
          !room.state.mousePaused
        )
          if (
            !pick(room.state, side, data?.id) &&
            room.state.phase === "draft" &&
            room.state.settings.draft.includes(data?.id)
          )
            socket.emit("banError", "Już zbanowane, wybierz inne");
      });
      socket.on("mousePause", (value) => {
        if (
          !room.practice ||
          typeof value !== "boolean" ||
          !["play", "break", "count"].includes(room.state.phase)
        )
          return;
        room.state.mousePaused = value;
      });
      const playing = () =>
        side >= 0 &&
        !room.state.paddles[side]?.absent &&
        room.state.phase === "play" &&
        !room.state.mousePaused &&
        ps.every((p) => p?.online || p?.expired);
      let pendingDash;
      function tryDash() {
        if (pendingDash === undefined || pendingDash > player.ack) return;
        // Never substitute a newer target for a skipped input.
        if (pendingDash === player.ack && playing())
          if (dash(room.state.paddles[side], player.input))
            io.to(code).emit("fx", { type: "dash" });
        pendingDash = undefined;
      }
      socket.on("input", (v) => {
        if (
          side < 0 ||
          room.state.replay ||
          !["count", "play", "break"].includes(room.state.phase) ||
          v?.swapId !== room.state.paddles[side]?.swapId ||
          !Number.isFinite(v?.x) ||
          !Number.isFinite(v.y) ||
          !Number.isSafeInteger(v.seq) ||
          v.seq <= player.ack
        )
          return;
        player.input = { x: v.x, y: v.y };
        player.ack = v.seq;
        tryDash();
      });
      socket.on("special", () => {
        if (
          playing() &&
          !room.state.replay &&
          !room.state.wall?.solid &&
          arm(room.state.paddles[side], room.state, (type, e) =>
            specialEffect(io, code, room, type, e),
          ) === false
        )
          socket.emit("noBall");
      });
      socket.on("dash", (action) => {
        const seq = action?.seq;
        if (
          !playing() ||
          !Number.isSafeInteger(seq) ||
          seq <= 0 ||
          seq < player.ack
        )
          return;
        pendingDash = seq;
        tryDash();
      });
      socket.on("skipReplay", () => skipReplay(room.state, side));
      socket.on(
        "back",
        () => !room.cup && !room.state.replay && back(room, player),
      );
      socket.on("again", () => rematch(room, player));
      socket.on("disconnect", () => {
        if (!rooms.has(code)) return;
        player.online = false;
        if (room.cup) cups.presence(room.cup);
        if (
          room.cup &&
          side >= 0 &&
          ["over", "cupWait"].includes(room.state.phase)
        )
          return;
        say(player.nick + " opuszcza pokój");
        if (side >= 0 && room.state.phase === "over" && !room.practice)
          room.returning = true;
        if (side < 0 || room.state.phase === "waiting") {
          if (side < 0) {
            room.viewers.delete(player);
            spectators();
          } else {
            ps[side] = null;
            for (const p of ps) if (p) p.ready = !!p.bot;
          }
          if (player.role === "owner") {
            inherit(room);
            const successor = [...ps, ...room.viewers].find(
              (q) => q?.role === "owner",
            );
            if (successor) say(successor.nick + " · Właściciel");
          }
          if (!ps.some((p) => p && !p.bot) && !room.viewers.size)
            closeRoom(code);
          return;
        }
        player.deadline = Date.now() + RETURN;
        player.timer = setTimeout(() => {
          if (!rooms.has(code) || player.online) return;
          if (room.cup) {
            forfeit(room.state, side);
            return;
          }
          if (ps.length === 4) {
            expireSeat(room, side);
            if (room.state.forfeit) void finish(db, ps, room.state);
          } else if (
            room.state.settings.mode !== "training" &&
            forfeit(room.state, side)
          )
            void finish(db, ps, room.state);
          if (ps.every((p) => !p?.online || p.bot) && !room.viewers.size)
            closeRoom(code);
        }, RETURN);
      });
    });
  });
  let frame = 0,
    tickMs = 0;
  function step() {
    const start = performance.now();
    frame++;
    for (const [code, room] of rooms) {
      const { players, state } = room;
      if (
        !room.cup &&
        state.phase === "over" &&
        state.result &&
        room.reportSent &&
        !room.practice &&
        (room.returning || ++room.elapsed >= SUMMARY)
      ) {
        room.reportSent = false;
        room.returning = false;
        resetRoom(room);
        room.elapsed = 0;
        if (!players.some((p) => p && !p.bot) && !room.viewers.size)
          closeRoom(code);
        continue;
      }
      if (
        state.settings.mode === "king" &&
        state.phase === "start" &&
        state.kingBoard === undefined
      ) {
        if (!room.loadingBoard || room.loadingBoard !== state) {
          room.loadingBoard = state;
          const roster = players.map(({ id, nick }) => ({ id, nick }));
          db.kingRecords(roster.map((p) => p.id).filter(Boolean))
            .then((rows) => {
              state.kingBoard = kingBoard(rows, roster);
            })
            .catch((e) => {
              logFailure("Błąd odczytu rekordów Króla", e);
              state.kingBoard = null;
            })
            .finally(() => {
              if (room.loadingBoard === state) delete room.loadingBoard;
            });
        }
        if (state.kingBoard === undefined) continue;
      }
      const paused =
        state.phase !== "cupWait" &&
        state.phase !== "over" &&
        (!!state.mousePaused ||
          players.some((p) => p && !p.online && !p.expired));
      if (!paused && state.phase !== "cupWait") {
        const emit = (type, b) =>
          io.to(code).emit("fx", {
            ...safeEffect(type, b, state),
            at: Date.now(),
            reveals: b.replay
              ? Object.fromEntries(room.samples ?? [])
              : undefined,
          });
        if (!state.replay)
          players.forEach((p, i) => {
            if (p?.bot)
              runBot(
                state,
                p,
                (type, e) =>
                  type === "swap"
                    ? specialEffect(io, code, room, type, e)
                    : emit(type, e),
                i,
              );
          });
        tick(
          state,
          players.map((p, i) => p?.input ?? state.paddles[i]),
          emit,
          room.practice ? players[1]?.bot : undefined,
        );
        const { active, events } = transitions(state, room.veiled);
        room.veiled = active;
        for (const e of events) io.to(code).emit("veil", e);
      }
      if (
        !state.replay &&
        state.phase === "over" &&
        !state.result &&
        !state.saving
      )
        void finish(room.cup ? cups.store(room) : db, players, state).then(
          () => {
            if (room.cup && state.result?.error) {
              state.saving = true;
              setTimeout(() => {
                state.saving = false;
                delete state.result;
              }, 3000).unref();
            }
          },
        );
      const final = state.phase === "over" && state.result && !room.reportSent;
      if (final || frame % (HZ / SEND) === 0) {
        const missing =
          paused &&
          players
            .filter((p) => p?.deadline)
            .sort((a, b) => a.deadline - b.deadline)[0];
        const target = io.to(code);
        if (final) room.reportSent = true;
        if (!room.cup && (!state.field || state.phase === "waiting"))
          state.field = selectField(players, room.viewers);
        const packet = {
          ...state,
          teams: undefined,
          clustersNext: undefined,
          spawn: undefined,
          starSpawn: undefined,
          nextId: undefined,
          botAt: undefined,
          saving: undefined,
          phase: state.replay ? "replay" : state.phase,
          deadline: missing?.deadline,
          disconnected: missing?.nick,
          serverNow: Date.now(),
          kingRally:
            state.settings.mode === "king" ? state.stats.rally : undefined,
          stats: state.phase === "over" ? state.stats : undefined,
          bot: !!room.practice,
          lobby: state.phase === "waiting" ? roster(room) : undefined,
          paused,
          tickMs,
          pings: players.map((p) => p?.ping ?? null),
          elos: players.map((p) => p?.elo ?? null),
          avatars: players.map((p) => p?.avatar),
          names: players.map((p) => p?.nick),
          acks: players.map((p) => p?.ack ?? 0),
          ready: players.map((p) => p?.ready),
        };
        if (remember(room, packet)) {
          function send(p, side) {
            if (p?.socket)
              (final ? p.socket : p.socket.volatile).emit(
                "state",
                project(packet, side),
              );
          }
          players.forEach(send);
          for (const v of room.viewers) send(v, -1);
        } else (final ? target : target.volatile).emit("state", packet);
      }
    }
    tickMs = +(performance.now() - start).toFixed(2);
    if (tickMs > TICK_BUDGET) console.warn("Wolny tick", tickMs, "ms");
  }
  // Node rounds timer delays to whole milliseconds. Keep a fixed simulation clock.
  let next = performance.now() + 1000 / HZ;
  const timer = setInterval(() => {
    const now = performance.now();
    next = advanceClock(next, now, step);
  }, 500 / HZ);
  http.on("close", () => {
    clearInterval(timer);
    db.close?.();
    for (const code of rooms.keys()) closeRoom(code);
  });
  return { http, io };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  createApp(await database()).http.listen(process.env.PORT || 3000);

export function advanceClock(next, now, step) {
  for (let i = 0; i < MAX_STEPS && next <= now; i++) {
    step();
    next += 1000 / HZ;
  }
  return next <= now ? now : next;
}
import { PING_INTERVAL, TICK_BUDGET } from "../public/shared/config.js";
import { rematch } from "./lobby.js";
import {
  startRoom,
  botSeat,
  canGiveUp,
  expireSeat,
  restoreSeat,
} from "./lobby.js";
function specialEffect(io, code, room, type, e) {
  if (type === "swap") {
    for (const { slot, x, y, swapId } of e.moves) {
      const player = room.players[slot];
      player.input = { x, y };
      player.socket?.emit("swap", { x, y, swapId });
    }
    // Do not reveal invisible paddles to opponents.
    if (e.moves.some((m) => room.state.paddles[m.slot].invisible)) {
      for (const [i, p] of room.players.entries())
        p.socket?.emit("fx", {
          type,
          owner: e.owner,
          moves: e.moves.filter(
            (m) =>
              !room.state.paddles[m.slot].invisible || m.slot % 2 === i % 2,
          ),
        });
      for (const p of room.viewers) p.socket?.emit("fx", { type, ...e });
      return;
    }
  }
  io.to(code).emit("fx", { type, ...e });
}
import { trainingKey } from "./training.js";
import { INITIAL_ELO } from "../public/shared/config.js";
