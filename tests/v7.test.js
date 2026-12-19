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
import { configure, manage, inherit } from "../server/lobby.js";
test("role, zmiana ustawień, sukcesja", () => {
  const [a, b, c, d] = ["owner", "admin", "mod", "member"].map((role, uid) => ({
    online: true,
    role,
    uid,
    order: uid,
    ready: true,
  }));
  const r = { players: [a, d], viewers: new Set([c, b]), state: game() };
  assert.ok(!configure(r, d, { limit: 5 }));
  assert.ok(configure(r, c, { limit: 5 }));
  assert.ok(!a.ready && !d.ready);
  assert.ok(!manage(r, b, 0, "kick"));
  assert.ok(!manage(r, b, 0, "member"));
  assert.ok(!manage(r, c, 3, "admin"));
  assert.ok(manage(r, a, 3, "admin"));
  a.online = false;
  inherit(r);
  assert.equal(b.role, "owner");
  assert.ok(manage(r, b, 3, "member"));
  b.online = false;
  inherit(r);
  assert.equal(c.role, "owner");
});
test("wyrzucony gość nie wraca", { timeout: 4000 }, async (t) => {
  const join = await setup(t),
    a = await join(),
    b = await join(a.code);
  a.c.emit("manage", { uid: b.uid, role: "kick" });
  await once(b.c, "disconnect");
  await join(a.code, b.token, "errorRoom");
});
import { post } from "../server/lobby.js";
test("czat, limity, wpisy systemowe i historia", () => {
  const r = { chat: [] },
    p = { nick: "Duck", uid: 1 };
  assert.ok(!post(r, "x".repeat(201), p));
  assert.ok(post(r, "x".repeat(200), p, 0));
  assert.ok(!post(r, "spam", p, 999));
  assert.ok(post(r, "ok", p, 1000));
  for (let i = 0; i < 51; i++) post(r, String(i));
  assert.equal(r.chat.length, 50);
  assert.equal(r.chat[0].text, "1");
  assert.ok(!r.chat[0].uid);
});
test("start po dwóch kliknięciach, 10 s lub kliknięciu przeciw botowi", () => {
  for (const bot of [false, true]) {
    const s = game();
    s.phase = "intro";
    s.ticks = 1;
    tick(s, null, null, bot);
    for (let i = 0; i < 599; i++) tick(s, null, null, bot);
    assert.equal(s.phase, "start");
    tick(s, null, null, bot);
    if (bot) {
      assert.equal(s.phase, "start");
      s.clicked[0] = true;
      tick(s, null, null, bot);
    }
    assert.equal(s.phase, "count");
  }
});
import {
  reflect,
  controlledMove,
  paddleStep,
} from "../public/shared/physics.js";
import { rounds } from "../server/rounds/index.js";
import { grant, advanceBonuses } from "../server/bonuses.js";
import { opacity } from "../public/js/visibility.js";
test("machnięcie, próg i Podkręt", () => {
  const p = game().paddles[0];
  for (const [vy, spin] of [
    [890, 0],
    [900, 0],
    [1200, 1],
    [-1500, -2],
  ]) {
    const b = { vx: -400, vy: 0, y: p.y };
    reflect(b, { ...p, vy });
    assert.ok(Math.abs(b.spin - spin) < 1e-8);
    reflect(b, { ...p, vy, curve: true });
    assert.equal(Math.abs(b.spin), 6);
  }
});
test("Magnes i predykcja, niewidzialność i brak multi", () => {
  assert.ok(!rounds.has("multi"));
  const s = game(),
    [p, q] = s.paddles,
    b = s.balls[0],
    client = { ...q };
  p.magnet = 180;
  b.vx = 300;
  b.y = 100;
  paddleStep(q, q, 0.1, [b], p);
  controlledMove(client, client, 0.1, [b], p);
  assert.equal(q.y, 275);
  assert.equal(q.y, client.y);
  b.vx = -100;
  paddleStep(q, q, 0.1, [b], p);
  assert.equal(q.y, 275);
  b.last = 0;
  grant(s, b, "invisible");
  assert.deepEqual(
    [0, 1, -1].map((i) => opacity(p, i)),
    [0.45, 0, 1],
  );
  for (let i = 0; i < 240; i++) advanceBonuses(s);
  assert.equal(opacity(p, 1), 1);
});
import { badges } from "../public/shared/avatar/badges.js";
import { hats } from "../public/shared/avatar/hats.js";
test("dodatki kibica", () => {
  assert.equal(badges.at(-1)[0], "Bawarskie romby");
  assert.equal(hats.at(-1)[0], "Szalik kibica");
});
import { aggregate } from "../server/stats.js";
import { onHit } from "../server/game.js";
test("gole z ulti, złoty gol i sumy", () => {
  for (const id of [
    "shadow",
    "teleport",
    "super",
    "defense",
    "magnet",
    "giant",
    "hurricane",
  ]) {
    const s = game(),
      p = s.paddles[0],
      b = s.balls[0];
    s.phase = "play";
    s.round = { id: "gold" };
    p.special = id;
    if (["magnet", "giant", "hurricane"].includes(id)) p[id] = 1;
    else {
      p.armed = 10;
      onHit(b, p, 500, s);
    }
    Object.assign(b, { last: 0, x: 820, vx: 400, stop: 0 });
    tick(s, s.paddles, () => {});
    assert.equal(s.stats.sides[0].goals, id === "defense" ? 0 : 2);
    s.stats.ticks = 12000;
    const m = { player1_id: "a", winner: 0, settings: { stats: s.stats } };
    assert.equal(aggregate([m, m], "a").totalTicks, 24000);
    if (id !== "defense") assert.equal(aggregate([m, m]).goals[0].value, 4);
  }
});
import { chooseRound, pool } from "../server/rounds/index.js";
test("pule rund oraz losowanie na start", () => {
  for (const [mode, selected, n] of [
    ["off", [], 0],
    ["all", [], 5],
    ["random", [], 3],
    ["selected", ["gold", "gold", "bad"], 1],
    ["selected", [], 0],
  ]) {
    const s = game({ rounds: mode, selected });
    playersConnected(s);
    assert.equal(new Set(s.settings.pool).size, n);
    if (n === 1) assert.deepEqual(s.settings.pool, ["gold"]);
  }
});
test("progi i wyjątki CHAOS", () => {
  for (const [frequency, rate] of Object.entries({
    RZADKO: 0.12,
    CLASSIC: 0.25,
    CZĘSTO: 0.4,
    CHAOS: 0.6,
  })) {
    for (const [last, score, roll, ok] of [
      [false, 0, rate, false],
      [false, 0, rate - 0.001, true],
      [true, 0, 0, frequency === "CHAOS"],
      [false, 6, 0, frequency === "CHAOS"],
      [false, 7, 0, false],
    ]) {
      const s = game({ frequency, rounds: "selected", selected: ["gold"] });
      s.score[0] = score;
      chooseRound(s, last, () => roll);
      assert.equal(s.round?.id, ok ? "gold" : undefined);
    }
  }
});
import { musicMode } from "../public/js/music-mode.js";
for (const limit of [5, 7, 11])
  test("muzyka do " + limit, () => {
    const mode = (phase, a, b) =>
      musicMode({ phase, score: [a, b], settings: { limit } });
    assert.equal(mode("waiting", 0, 0), "lobby");
    assert.equal(mode("play", 0, 0), "normal");
    assert.equal(mode("play", limit - 2, limit - 3), "close");
    assert.equal(mode("break", limit - 2, limit - 1), "point");
    assert.equal(mode("play", limit - 1, limit - 3), "normal");
    assert.equal(mode("over", limit, limit - 1), "menu");
  });
test(
  "systemowy czat, zmiana ustawień i historia nowego widza",
  { timeout: 4000 },
  async (t) => {
    const join = await setup(t),
      a = await join();
    const next = once(a.c, "chat");
    a.c.emit("configure", {
      rounds: "selected",
      selected: ["gold"],
      frequency: "CHAOS",
    });
    const [event] = await next;
    assert.match(event.text, /ustawienia/);
    const messages = once(a.c, "chat");
    a.c.emit("chat", "<b>test</b>");
    const [message] = await messages;
    assert.equal(message.text, "<b>test</b>");
    const c = io(a.c.io.uri, { forceNew: true });
    t.after(() => c.disconnect());
    c.emit("join", { code: a.code, nick: "Test2" });
    const [history] = await once(c, "history");
    assert.ok(history.some((m) => m.text === message.text));
    assert.ok(history.some((m) => m.text === event.text));
  },
);
