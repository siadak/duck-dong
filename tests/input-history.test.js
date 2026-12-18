import test from "node:test";
import assert from "node:assert/strict";
import { InputHistory } from "../public/js/input-history.js";
import { move } from "../public/shared/physics.js";
import { MOVE, SEND } from "../public/shared/config.js";
import { game } from "../server/game.js";

test("80 ms RTT: ruch z pełną prędkością bez cofania i zbieżność po zatrzymaniu", () => {
  const history = new InputHistory();
  const server = { ...game().paddles[0], y: 50 };
  let client = { ...server };
  const target = { x: server.x, y: 335 };
  const delay = 40;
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
      assert.ok(Math.abs(client.y - (50 + (MOVE * t) / 1000)) < 1e-6);
    }
    // Leave a residual prediction error after stopping. Only acks can remove it.
    if (t === 301) client.y += 10;
  }
  assert.equal(server.y, target.y);
  assert.ok(Math.abs(client.y - server.y) <= 1);
});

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
