import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { io } from "socket.io-client";
import { createApp, advanceClock } from "../server/index.js";
import { game, tick, playersConnected } from "../server/game.js";
import {
  move,
  reflect,
  simulate,
  reconcile,
  extrapolateBall,
} from "../public/shared/physics.js";
import {
  MAX,
  START,
  HZ,
  W,
  H,
  LENGTH,
  ZONE,
  THICK,
  MOVE,
  MAX_STOP,
  MIN_STOP,
  WIN,
} from "../public/shared/config.js";

test("kąt, przyrost i limit prędkości oraz hitstop", () => {
  const {
    balls: [b],
    paddles: [p],
  } = game({ rounds: false });
  reflect(b, p);
  assert.equal(b.vx, START * 1.06);
  assert.equal(b.vy, 0);
  assert.ok(b.stop >= MIN_STOP && b.stop < MAX_STOP);
  b.y += LENGTH / 2;
  for (let i = 0; i < 50; i++) reflect(b, p);
  assert.ok(Math.abs(Math.atan2(b.vy, b.vx) - Math.PI / 3) < 1e-8);
  assert.ok(Math.abs(Math.hypot(b.vx, b.vy) - MAX) < 1e-8);
  assert.equal(b.stop, MAX_STOP);
});
test("obie strefy i prędkość paletki", () => {
  for (const p of game({ rounds: false }).paddles) {
    const { x, y } = p;
    move(p, { x: 999, y: 999 }, 1 / HZ);
    assert.ok(Math.hypot(p.x - x, p.y - y) <= MOVE / HZ + 1e-9);
    move(p, { x: 999, y: 999 }, 2);
    assert.equal(p.x, (p.side ? W : ZONE) - THICK / 2);
    assert.equal(p.y, H - LENGTH / 2);
    move(p, { x: -999, y: -999 }, 2);
    assert.equal(p.x, (p.side ? W - ZONE : 0) + THICK / 2);
    assert.equal(p.y, LENGTH / 2);
  }
});
test("szybka piłka i ruchoma paletka, zatrzymanie po kontakcie", () => {
  const s = game({ rounds: false }),
    b = s.balls[0];
  b.x = 95;
  b.vx = -5000;
  const inputs = [{ x: 200, y: H / 2 }, s.paddles[1]];
  simulate(s, inputs, 1 / HZ, () => {});
  assert.equal(b.vx, 5000 * 0.9);
  const x = b.x;
  simulate(s, inputs, 1 / HZ, () => {});
  assert.equal(b.x, x);
});
test("serwis po sekundzie do przegrywającego i koniec meczu", () => {
  const s = game({ rounds: false });
  s.phase = "play";
  const step = () => tick(s, s.paddles, () => {});
  for (let n = 1; n <= WIN; n++) {
    Object.assign(s.balls[0], { x: W + 10, vx: START });
    step();
    assert.equal(s.score[0], n);
    assert.equal(s.balls[0].x, W / 2);
    assert.equal(s.balls[0].vx, START);
    if (n < WIN) {
      for (let i = 1; i < HZ; i++) step();
      assert.equal(s.phase, "break");
      step();
      assert.equal(s.phase, "play");
    }
  }
  assert.equal(s.phase, "over");
});
test("pokój, odmowa, pauza i powrót", { timeout: 18000 }, async (t) => {
  const app = createApp();
  app.http.listen(0, "127.0.0.1");
  await once(app.http, "listening");
  const clients = [];
  t.after(async () => {
    clients.forEach((c) => c.disconnect());
    await app.io.close();
  });
  function join(data) {
    const c = io("http://127.0.0.1:" + app.http.address().port, {
      forceNew: true,
    });
    clients.push(c);
    c.emit("join", { nick: "Duck", ...data });
    return c;
  }
  async function state(c, condition) {
    for (;;) {
      const [s] = await once(c, "state");
      if (condition(s)) return s;
    }
  }
  const settings = {
    advantage: false,
    special: "random",
    wall: false,
    pickups: false,
    rounds: "off",
    selected: [],
    frequency: "CLASSIC",
    limit: 5,
  };
  const a = join({ settings }),
    [{ code }] = await once(a, "joined");
  const response = await fetch(
    "http://127.0.0.1:" +
      app.http.address().port +
      "/rooms/" +
      code +
      "/settings",
  );
  assert.deepEqual(await response.json(), settings);
  const b = join({ code, settings: { wall: true, bonuses: true } }),
    [{ token, settings: guest, icons }] = await once(b, "joined");
  b.emit("seat", 1);
  await once(b, "side");
  b.emit("ready");
  a.emit("ready");
  assert.deepEqual(guest, settings);
  assert.equal(icons.length, 6);
  await state(a, (s) => s.phase === "start");
  a.emit("start");
  b.emit("start");
  await Promise.all(
    [a, b].map((c) =>
      state(c, (s) => s.phase === "count" && s.balls.length === 1),
    ),
  );
  await state(a, (s) => s.phase === "play" && s.balls[0].x !== W / 2);
  a.emit("mousePause", true);
  assert.equal((await once(a, "state"))[0].paused, false);
  a.emit("dash", { seq: 2 });
  a.emit("input", { x: 40, y: 400, seq: 1 });
  const waiting = await state(a, (s) => s.acks[0] === 1);
  assert.equal(waiting.paddles[0].cooldown, 0);
  a.emit("input", { x: 40, y: 40, seq: 2 });
  b.emit("input", { x: 610, y: 50, seq: 4, charging: true });
  b.emit("dash", { seq: 4 });
  b.emit("input", { x: 650, y: 100, seq: 3 });
  const confirmed = await state(a, (s) => s.acks[1] === 4 && s.acks[0] === 2);
  assert.deepEqual(confirmed.acks, [2, 4]);
  assert.ok(confirmed.paddles[1].cooldown > 0);
  assert.equal(confirmed.paddles[0].dirX, 1);
  b.disconnect();
  const frozen = await state(a, (s) => s.paused);
  assert.equal(frozen.disconnected, "Duck");
  assert.ok(
    frozen.deadline > frozen.serverNow &&
      frozen.deadline <= frozen.serverNow + 30000,
  );
  const back = join({ code, token });
  assert.equal((await once(back, "joined"))[0].side, 1);
  const resumed = await state(a, (s) => !s.paused);
  assert.equal(resumed.deadline, undefined);
  assert.equal(resumed.acks[1], 0);
  assert.equal(resumed.phase, "count");
  assert.equal(Math.ceil(resumed.ticks / HZ), 3);
  assert.deepEqual(resumed.balls, frozen.balls);
  assert.deepEqual(resumed.score, frozen.score);
  await state(
    a,
    (s) => s.phase === "play" && s.balls[0].x !== frozen.balls[0].x,
  );
});

test("ekstrapolacja odbija piłkę od obu ścian i uwzględnia hitstop oraz limit 150 ms", () => {
  const ball = Object.freeze({ x: 100, y: 10, vx: 200, vy: -100, stop: 40 });
  assert.deepEqual(extrapolateBall(ball, 20), { ...ball, stop: 20 });
  assert.deepEqual(extrapolateBall(ball, 140), {
    ...ball,
    x: 120,
    y: 10,
    vy: 100,
    stop: 0,
  });
  assert.equal(extrapolateBall({ ...ball, y: H - 10, vy: 100 }, 140).y, H - 10);
  assert.equal(extrapolateBall(ball, 150).x, 122);
  assert.deepEqual(extrapolateBall(ball, 500), extrapolateBall(ball, 150));
});
test("predykcja koryguje 20% błędu i resetuje po przekroczeniu 100 jednostek", () => {
  const p = game({ rounds: false }).paddles[0];
  const actual = { ...p, x: p.x + 100 };
  assert.equal(reconcile(p, actual, p).x, p.x + 20);
  actual.y++;
  assert.deepEqual(reconcile(p, actual, p), actual);
});
test("powrót w przerwie zachowuje wynik i serwis przez trzy sekundy", () => {
  const s = game({ rounds: false });
  s.phase = "break";
  s.score[1] = 2;
  const balls = structuredClone(s.balls);
  playersConnected(s);
  assert.equal(s.ticks, 3 * HZ);
  for (let i = 0; i < 3 * HZ; i++) tick(s, s.paddles, () => {});
  assert.equal(s.phase, "play");
  assert.deepEqual(s.balls, balls);
  assert.deepEqual(s.score, [0, 2]);
});
test("serwer wykonuje najwyżej pięć zaległych kroków", () => {
  let steps = 0;
  const next = advanceClock(0, 1000, () => steps++);
  assert.equal(steps, 5);
  assert.equal(next, 1000);
});

test("mecz kończy się przy wybranym limicie", () => {
  for (const limit of [5, 7, 11]) {
    const s = game({ limit, rounds: false });
    s.score[0] = limit - 2;
    for (let i = 0; i < 2; i++) {
      s.phase = "play";
      s.balls[0].x = W + 20;
      tick(s, s.paddles, () => {});
      assert.equal(s.phase, i ? "over" : "break");
    }
  }
  assert.equal(game({ limit: 99 }).settings.limit, 7);
});
