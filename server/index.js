import { readFileSync } from "node:fs";
const { version } = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url)),
);
import { icons } from "../public/shared/bonuses/index.js";
import { dash } from "../public/shared/physics.js";
import express from "express";
import { createServer } from "node:http";
import { randomBytes, randomUUID } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Server } from "socket.io";
import { HZ, SEND, RETURN, MAX_STEPS } from "../public/shared/config.js";
import { arm, game, tick, countdown, playersConnected } from "./game.js";

export function createApp() {
  const app = express();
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
    socket.on("join", (data) => {
      if (joined) return;
      let code = data?.code;
      const nick =
        typeof data?.nick === "string" && data.nick.trim().slice(0, 16);
      const reject = (msg) => socket.emit("errorRoom", msg);
      if (!nick) return reject("Podaj nick");
      if (!code) {
        do {
          code = randomBytes(3).toString("hex").toUpperCase();
        } while (rooms.has(code));
        rooms.set(code, { players: [null, null], state: game(data.settings) });
      }
      const room = rooms.get(code);
      if (!room) return reject("Pokój nie istnieje");
      const ps = room.players;
      let side = ps.findIndex((p) => p && !p.online && p.token === data.token);
      if (side < 0 && Array.isArray(data.tokens))
        side = ps.findIndex(
          (p) => p && !p.online && data.tokens.includes(p.token),
        );
      if (side < 0) side = ps.indexOf(null);
      if (side < 0) return reject("Pokój jest pełny");
      joined = true;
      const player = (ps[side] ??= {
        nick,
        token: randomUUID(),
        input: { ...room.state.paddles[side] },
        ready: false,
      });
      clearTimeout(player.timer);
      player.online = true;
      player.ack = 0;
      socket.join(code);
      socket.emit("joined", {
        side,
        code,
        token: player.token,
        settings: room.state.settings,
        icons,
      });
      if (ps.every((p) => p?.online)) playersConnected(room.state);
      const playing = () =>
        room.state.phase === "play" && ps.every((p) => p?.online);
      let pendingDash;
      function tryDash() {
        if (pendingDash === undefined || pendingDash > player.ack) return;
        // Never substitute a newer target for a skipped input.
        if (pendingDash === player.ack && playing())
          dash(room.state.paddles[side], player.input);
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
        if (room.state.phase !== "over") return;
        player.ready = true;
        if (ps.every((p) => p.ready)) {
          ps.forEach((p) => (p.ready = false));
          room.state = game(room.state.settings);
          countdown(room.state);
        }
      });
      socket.on("disconnect", () => {
        if (!rooms.has(code)) return;
        player.online = false;
        player.timer = setTimeout(() => closeRoom(code), RETURN);
      });
    });
  });
  let frame = 0;
  function step() {
    frame++;
    for (const [code, { players, state }] of rooms) {
      const paused = players.some((p) => p && !p.online);
      if (!paused)
        tick(
          state,
          players.map((p, i) => p?.input ?? state.paddles[i]),
          (type, b) => {
            io.to(code).emit("fx", { type, ...b });
          },
        );
      if (frame % (HZ / SEND) === 0)
        io.to(code).volatile.emit("state", {
          ...state,
          paused,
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
    for (const code of rooms.keys()) closeRoom(code);
  });
  return { http, io };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  createApp().http.listen(process.env.PORT || 3000);

export function advanceClock(next, now, step) {
  for (let i = 0; i < MAX_STEPS && next <= now; i++) {
    step();
    next += 1000 / HZ;
  }
  return next <= now ? now : next;
}
