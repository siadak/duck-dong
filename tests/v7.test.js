import test from "node:test";
import assert from "node:assert/strict";
import { game, tick, playersConnected } from "../server/game.js";
import { resetRoom, roster, back } from "../server/lobby.js";
import { once } from "node:events";
import { io } from "socket.io-client";
import { createApp } from "../server/index.js";
test("powrót z pustym miejscem i Elo", () => {
  const a = { online: true, elo: 1111 },
    room = { players: [a, null], state: game(), viewers: new Set() };
  assert.equal(roster(room).teams[0].elo, 1111);
  room.state.phase = "over";
  assert.ok(back(room, a));
  assert.ok(room.returning);
  resetRoom(room);
  assert.equal(room.state.phase, "waiting");
});
async function setup(t) {
  const app = createApp(),
    clients = [];
  app.http.listen(0, "127.0.0.1");
  await once(app.http, "listening");
  t.after(async () => {
    clients.forEach((c) => c.disconnect());
    await app.io.close();
  });
  return async (code, token, ev = "joined") => {
    const c = io("http://127.0.0.1:" + app.http.address().port);
    clients.push(c);
    c.emit("join", { code, token, nick: "Test" });
    const [data] = await once(c, ev);
    return { c, ...data };
  };
}
test("wyjście zwalnia miejsce i można wrócić", async (t) => {
  const join = await setup(t),
    a = await join(),
    b = await join(a.code);
  a.c.disconnect();
  const d = await join(a.code, a.token);
  let s;
  do {
    [s] = await once(d.c, "state");
  } while (s.lobby.teams[0]);
  d.c.emit("seat", 0);
  assert.equal((await once(d.c, "side"))[0], 0);
});
