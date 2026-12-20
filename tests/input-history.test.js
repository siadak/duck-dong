import test from "node:test";
import assert from "node:assert/strict";
import { InputHistory } from "../public/js/input-history.js";
import {
  move,
  dash,
  advanceCooldown,
  paddleStep,
  reconcile,
} from "../public/shared/physics.js";
import { MOVE, SEND, DASH_SPEED, DASH_TIME } from "../public/shared/config.js";
import { game } from "../server/game.js";

for (const delay of [40, 50])
  test(
    2 * delay +
      " ms RTT: ruch z pełną prędkością bez cofania i zbieżność po zatrzymaniu",
    () => {
      const history = new InputHistory();
      const server = {
        ...(delay === 50
          ? game({ mode: "doubles" }).paddles[3]
          : game().paddles[0]),
        y: 50,
      };
      let client = { ...server };
      const target = { x: server.x, y: 335 };

      const outbound = new Map(),
        inbound = new Map();
      let seq = 0,
        ack = 0;
      for (let t = 0; t <= 1200; t++) {
        const previous = client.y;
        if (t > 0 && t <= 300) move(client, target, 0.001);
        if (ack) move(server, target, 0.001);
        if (t === Math.round((seq * 1000) / SEND)) {
          seq = history.record(client, t);
          outbound.set(t + delay, seq);
        }
        if (outbound.has(t)) {
          ack = outbound.get(t);
          inbound.set(t + delay, { ack, actual: { ...server } });
        }
        if (inbound.has(t)) {
          const packet = inbound.get(t);
          client = history.correct(client, packet.actual, packet.ack, t);
        }
        if (t <= 300) {
          assert.ok(client.y >= previous);
          assert.ok(
            Math.abs(client.y - Math.min(target.y, 50 + (MOVE * t) / 1000)) <
              1e-6,
          );
        }
        // Leave a residual prediction error after stopping. Only acks can remove it.
        if (t === 301) client.y += 10;
      }
      assert.equal(server.y, target.y);
      assert.ok(Math.abs(client.y - server.y) <= 1);
    },
  );

test("korekta używa kopii pozycji, usuwa starsze wpisy i obsługuje brak historii", () => {
  const h = new InputHistory();
  const p = game().paddles[0];
  h.record(p, 0);
  const seq = h.record(p, 33);
  p.y += 120;
  const actual = { ...p, y: p.y - 110 };
  const adjusted = h.correct(p, actual, seq, 113);
  assert.equal(adjusted.y, p.y + 2);
  assert.deepEqual([...h.positions.keys()], [seq]);
  assert.deepEqual(h.correct(adjusted, actual, seq, 130), adjusted);
  const late = h.record(p, 150);
  assert.deepEqual(h.correct(p, actual, late, 2200), actual);
  assert.equal(h.positions.size, 0);
});

test("80 ms RTT: dash w ruchu rusza natychmiast i nie jest odtwarzany drugi raz", () => {
  const history = new InputHistory(),
    outbound = new Map(),
    inbound = new Map();
  const server = { ...game().paddles[0], y: 50 };
  let client = { ...server },
    peak = client.x,
    endX;
  // Pionowy ruch trwa podczas poziomego zrywu.
  const input = { x: server.x, y: 300 };
  const click = 40,
    delay = 40,
    dt = 0.001;
  let nextSend = 0;
  for (let t = 0; t <= 600; t++) {
    const before = client.x;
    if (t > 0) {
      advanceCooldown(client, dt);
      move(client, input, dt);
    }
    if (t > delay) paddleStep(server, input, dt);
    if (t === click || t === Math.round((nextSend * 1000) / SEND)) {
      if (t !== click) nextSend++;
      const seq = history.record(client, t);
      if (t === click) dash(client, input);
      outbound.set(t + delay, { seq, action: t === click });
    }
    if (outbound.has(t)) {
      const { seq, action } = outbound.get(t);
      if (action) dash(server, input);
      inbound.set(t + delay, { seq, p: { ...server } });
    }
    if (inbound.has(t)) {
      const { seq, p } = inbound.get(t);
      client = history.correct(client, p, seq, t);
    }
    if (t === click + 1) {
      assert.ok(Math.abs(client.x - before - DASH_SPEED * dt) < 1e-8);
      assert.equal(server.dash, 0);
    }
    assert.ok(
      Math.abs(client.x - before) <=
        (t <= click + DASH_TIME * 1000 ? DASH_SPEED : MOVE) * dt + 1e-7,
    );
    if (t <= click + DASH_TIME * 1000) assert.ok(client.x >= before);
    peak = Math.max(peak, client.x);
    if (t === click + delay + DASH_TIME * 1000) endX = server.x;
  }
  assert.ok(Math.abs(peak - endX) <= 10);
  assert.equal(client.dash, 0);
  assert.ok(Math.abs(client.x - server.x) <= 1);
  assert.ok(client.cooldown < server.cooldown);
});

test("łagodna korekta zachowuje lokalny dash, pełna przyjmuje stan serwera", () => {
  const p = game().paddles[0],
    server = {
      ...p,
      frozen: true,
      reverse: true,
      length: 1.5,
      power: 1.3,
      dirX: -1,
      dirY: 0,
    };
  dash(p, { x: p.x, y: 400 });
  const corrected = reconcile(p, server, p);
  for (const key of ["dash", "dirX", "dirY", "cooldown"])
    assert.equal(corrected[key], p[key]);
  for (const key of ["frozen", "reverse", "length", "power"])
    assert.equal(corrected[key], server[key]);
  assert.deepEqual(reconcile(p, server, { ...p, y: p.y + 101 }), server);
});
import { tick } from "../server/game.js";
test("MOVE 1500, piłka i paletka mijające się w jednym kroku", () => {
  assert.equal(MOVE, 1500);
  const s = game(),
    p = s.paddles[0],
    b = s.balls[0];
  s.phase = "play";
  Object.assign(b, { x: p.x + 21, vx: -1375 });
  tick(s, [{ x: 230, y: p.y }, s.paddles[1]], () => {});
  assert.ok(b.vx > 0);
  assert.equal(b.last, 0);
});
for (const rtt of [100, 200])
  test("RTT " + rtt + " ms ±30, straty volatile 5%", () => {
    for (let seed = 1; seed <= 30; seed++) {
      let rnd = seed;
      const random = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
      const history = new InputHistory(),
        server = { ...game().paddles[0], y: 40 },
        input = { x: server.x, y: 410 };
      let client = { ...server },
        ack = 0,
        out = [],
        back = [],
        last = 0;
      for (let frame = 0; frame < 60; frame++) {
        const now = (frame * 1000) / 60,
          prev = client.y;
        move(client, input, 1 / 60);
        const seq = history.record(client, now);
        if (random() > 0.05)
          out.push({ seq, at: now + rtt / 2 + random() * 30 - 15 });
        for (const m of out) if (m.at <= now) ack = Math.max(ack, m.seq);
        if (ack) paddleStep(server, input, 1 / 60);
        if (frame % 2 && random() > 0.05)
          back.push({
            ack,
            p: { ...server },
            at: now + rtt / 2 + random() * 30 - 15,
          });
        for (const m of back)
          if (m.at <= now && m.ack > last) {
            client = history.correct(client, m.p, m.ack, now, input);
            last = m.ack;
          }
        assert.ok(client.y >= prev);
        assert.ok(
          Math.abs(client.y - Math.min(410, 40 + 25 * (frame + 1))) < 1e-6,
        );
      }
      assert.equal(client.y, server.y);
    }
  });
