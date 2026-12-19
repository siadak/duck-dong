import { connectionError, unavailable } from "./connection.js";
import { finish, forfeit } from "./results.js";
import { specials } from "../public/shared/specials/index.js";
import { BOT } from "../public/shared/config.js";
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
import express from "express";
import { createServer } from "node:http";
import { randomBytes, randomUUID } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Server } from "socket.io";
import { HZ, SEND, RETURN, MAX_STEPS } from "../public/shared/config.js";
import { pick } from "./draft.js";
import { arm, game, tick, playersConnected } from "./game.js";

export function createApp(db = memory()) {
  const app = express();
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
  app.get("/rooms/:code/settings", (req, res) => {
    const room = rooms.get(req.params.code);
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
      let code = data?.code;
      const nick = user?.nick || normalize(data?.nick);
      if (!nick) return reject("Podaj nick");
      if (!code) {
        do {
          code = randomBytes(3).toString("hex").toUpperCase();
        } while (rooms.has(code));
        rooms.set(code, {
          players: [
            null,
            typeof data.botLevel === "string" &&
            Object.hasOwn(BOT, data.botLevel)
              ? makeBot(data.botLevel)
              : null,
          ],
          state: game(data.settings),
        });
      }
      const room = rooms.get(code);
      if (room?.state.forfeit) return reject("Mecz zakończony walkowerem");
      if (!room) return reject("Pokój nie istnieje");
      const ps = room.players;
      let side = ps.findIndex((p) => p && !p.online && p.token === data.token);
      if (side < 0 && Array.isArray(data.tokens))
        side = ps.findIndex(
          (p) => p && !p.online && data.tokens.includes(p.token),
        );
      if (side >= 0 && ps[side].id !== user?.id) side = -1;
      if (side < 0 && user && ps.some((p) => p?.id === user.id))
        return reject("Ten profil już gra");
      if (side < 0) side = ps.indexOf(null);
      if (side < 0) return reject("Pokój jest pełny");
      joined = true;
      const player = (ps[side] ??= {
        nick,
        avatar: user?.avatar || {},
        id: user?.id,
        elo: user?.elo,
        token: randomUUID(),
        input: { ...room.state.paddles[side] },
        lobby: side === 1 && data.lobby === true,

        ready: false,
      });
      clearTimeout(player.timer);
      player.online = true;
      room.state.mousePaused = false;
      player.ack = 0;
      socket.join(code);
      socket.emit("joined", {
        side,
        code,
        token: player.token,
        settings: room.state.settings,
        icons,
      });
      const start = () => {
        if (ps.every((p) => p?.online && !p.lobby))
          playersConnected(room.state);
      };
      start();
      socket.on("draftPick", (data) => {
        if (ps.every((p) => p?.online) && !room.state.mousePaused)
          pick(room.state, side, data?.id);
      });
      socket.on("ready", () => {
        if (room.state.phase !== "waiting") return;
        player.lobby = false;
        start();
      });
      socket.on("mousePause", (value) => {
        if (
          !ps[1]?.bot ||
          typeof value !== "boolean" ||
          !["play", "break", "count"].includes(room.state.phase)
        )
          return;
        room.state.mousePaused = value;
      });
      const playing = () =>
        room.state.phase === "play" &&
        !room.state.mousePaused &&
        ps.every((p) => p?.online);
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
          !Number.isFinite(v?.x) ||
          !Number.isFinite(v.y) ||
          !Number.isSafeInteger(v.seq) ||
          v.seq <= player.ack
        )
          return;
        player.input = { x: v.x, y: v.y, charging: v.charging === true };
        player.ack = v.seq;
        tryDash();
      });
      socket.on("special", () => {
        if (playing()) arm(room.state.paddles[side]);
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
      socket.on("again", () => {
        if (
          room.state.phase !== "over" ||
          !room.state.result ||
          room.state.forfeit ||
          !ps.every((p) => p.online)
        )
          return;
        player.ready = true;
        if (ps.every((p) => p.ready)) {
          ps.forEach((p) => (p.ready = !!p.bot));
          if (room.state.result.change != null)
            ps.forEach((p, i) => {
              p.elo += (i ? -1 : 1) * room.state.result.change;
            });
          room.state = game(room.state.settings);

          playersConnected(room.state);
        }
      });
      socket.on("disconnect", () => {
        if (!rooms.has(code)) return;
        player.online = false;
        player.timer = setTimeout(() => {
          if (!rooms.has(code) || player.online) return;
          if (forfeit(room.state, side)) {
            void finish(db, ps, room.state);
          } else if (!room.state.forfeit) closeRoom(code);
          if (ps.every((p) => !p?.online || p.bot)) closeRoom(code);
        }, RETURN);
      });
    });
  });
  let frame = 0;
  function step() {
    frame++;
    for (const [code, { players, state }] of rooms) {
      const paused =
        state.phase !== "over" &&
        (!!state.mousePaused || players.some((p) => p && !p.online));
      if (!paused) {
        const emit = (type, b) => io.to(code).emit("fx", { type, ...b });
        if (players[1]?.bot) runBot(state, players[1], emit);
        tick(
          state,
          players.map((p, i) => p?.input ?? state.paddles[i]),
          emit,
          players[1]?.bot,
        );
      }
      if (state.phase === "over" && !state.result && !state.saving)
        void finish(db, players, state);
      if (frame % (HZ / SEND) === 0)
        io.to(code).volatile.emit("state", {
          ...state,
          paused,
          elos: players.map((p) => p?.elo ?? null),
          avatars: players.map((p) => p?.avatar),
          names: players.map((p) => p?.nick),
          acks: players.map((p) => p?.ack ?? 0),
          ready: players.map((p) => p?.ready),
        });
    }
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
