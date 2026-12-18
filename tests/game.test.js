import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { io } from "socket.io-client";
import { createApp } from "../server/index.js";
import { game, tick } from "../server/game.js";
import { move, reflect, simulate } from "../public/shared/physics.js";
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
  } = game();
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
  for (const p of game().paddles) {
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
  const s = game(),
    b = s.balls[0];
  b.x = 95;
  b.vx = -5000;
  const inputs = [{ x: 200, y: H / 2 }, s.paddles[1]];
  simulate(s, inputs, 1 / HZ, () => {});
  assert.equal(b.vx, MAX);
  const x = b.x;
  simulate(s, inputs, 1 / HZ, () => {});
  assert.equal(b.x, x);
});
test("serwis po sekundzie do przegrywającego i koniec meczu", () => {
  const s = game();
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
test("pokój, odmowa, pauza i powrót", { timeout: 5000 }, async (t) => {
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
  const a = join(),
    [{ code }] = await once(a, "joined");
  const b = join({ code }),
    [{ token }] = await once(b, "joined");
  await Promise.all(
    [a, b].map((c) =>
      state(c, (s) => s.phase === "count" && s.balls.length === 1),
    ),
  );
  assert.deepEqual(await once(join({ code }), "errorRoom"), [
    "Pokój jest pełny",
  ]);
  b.disconnect();
  await state(a, (s) => s.paused);
  const back = join({ code, token });
  assert.equal((await once(back, "joined"))[0].side, 1);
  await state(a, (s) => !s.paused);
});
