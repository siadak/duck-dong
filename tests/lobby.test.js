import test from "node:test";
import assert from "node:assert/strict";
import { game } from "../server/game.js";
import { seat, ready, resetRoom } from "../server/lobby.js";
import { createApp } from "../server/index.js";
import { io } from "socket.io-client";
import { once } from "node:events";
test("miejsca, gotowość obu, gospodarz startuje i powrót", () => {
  const a = { online: true },
    b = { online: true },
    room = { players: [a, null], viewers: new Set([b]), state: game() };
  ready(room, a);
  assert.equal(room.state.phase, "waiting");
  assert.ok(seat(room, b, 1));
  assert.ok(!a.ready);
  assert.ok(!seat(room, b, 0));
  ready(room, b);
  assert.equal(room.state.phase, "waiting");
  ready(room, a);
  assert.equal(room.state.phase, "draft");
  assert.ok(!seat(room, a, -1));
  room.state.phase = "over";
  resetRoom(room);
  assert.equal(room.state.phase, "waiting");
  assert.ok(!a.ready && !b.ready);
  assert.ok(seat(room, a, -1));
  assert.ok(seat(room, a, 0));
});
test(
  "osiem miejsc widzów i blokada sterowania",
  { timeout: 5000 },
  async (t) => {
    const app = createApp(),
      clients = [];
    app.http.listen(0, "127.0.0.1");
    await once(app.http, "listening");
    t.after(async () => {
      for (const c of clients) c.disconnect();
      await app.io.close();
    });
    function join(code) {
      const c = io("http://127.0.0.1:" + app.http.address().port);
      c.on("pingCheck", (ack) => ack());
      clients.push(c);
      c.emit("join", { code, nick: "Test", settings: { special: "random" } });
      return c;
    }
    const a = join(),
      [{ code }] = await once(a, "joined"),
      b = join(code);
    await once(b, "joined");
    b.emit("seat", 1);
    await once(b, "side");
    for (let i = 0; i < 8; i++)
      assert.equal((await once(join(code), "joined"))[0].side, -1);
    assert.ok(await once(join(code), "errorRoom"));
    const v = clients[2];
    a.emit("ready");
    b.emit("ready");
    let s;
    do {
      [s] = await once(v, "state");
    } while (s.phase !== "intro");
    v.emit("input", { x: 1, y: 2, seq: 8 });
    v.emit("dash", { seq: 8 });
    v.emit("special");
    clients[3].disconnect();
    [s] = await once(v, "state");
    assert.ok(!s.paused);
    assert.deepEqual(s.acks, [0, 0]);
    assert.ok(!s.lobby);
    assert.ok(s.pings.every(Number.isFinite));
  },
);
