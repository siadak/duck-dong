import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { io } from "socket.io-client";
import { createApp } from "../server/index.js";
import { game, tick, playersConnected } from "../server/game.js";
import { pick } from "../server/draft.js";
import { advanceBonuses } from "../server/bonuses.js";
import { HZ } from "../public/shared/config.js";
test("bany ulti, kolejność i rewanż", () => {
  const s = game();
  assert.equal(s.phase, "waiting");
  playersConnected(s);
  assert.equal(s.phase, "draft");
  assert.equal(s.settings.pool.length, 15);
  assert.ok(!pick(s, 1, "super"));
  assert.ok(!pick(s, 0, "long"));
  assert.ok(pick(s, 0, "super"));
  assert.ok(!pick(s, 0, "triple"));
  assert.ok(!pick(s, 1, "super"));
  assert.ok(pick(s, 1, "triple"));
  assert.equal(s.phase, "intro");
  assert.deepEqual(s.settings.draft, ["super", "triple"]);
  assert.ok(!s.settings.draft.includes(s.paddles[0].special));
  assert.equal(s.paddles[0].special, s.paddles[1].special);
  for (let i = 0; i < 4 * HZ; i++) tick(s);
  assert.equal(s.phase, "count");
  for (let i = 0; i < 3 * HZ; i++) tick(s, s.paddles);
  assert.equal(s.phase, "play");
  const next = game(s.settings);
  playersConnected(next);
  assert.equal(next.phase, "draft");
  assert.deepEqual(next.settings.draft, []);
});
for (const [bonuses, size] of Object.entries({ all: 15, random: 4, off: 0 }))
  test("pula bonusów " + bonuses, () => {
    const s = game({ special: "random", bonuses });
    playersConnected(s);
    assert.equal(s.phase, "intro");
    assert.equal(new Set(s.settings.pool).size, size);
    for (let i = 0; i < 50; i++) {
      s.spawn = 0;
      s.items = [];
      advanceBonuses(s);
      assert.equal(s.items.length, size ? 1 : 0);
      assert.ok(s.items.every((b) => s.settings.pool.includes(b.id)));
    }
  });
test("losowy ban po 20 s i bot po 1–2 s", () => {
  const s = game();
  playersConnected(s);
  for (let i = 0; i < 20 * HZ - 1; i++) tick(s);
  assert.equal(s.settings.draft.length, 0);
  tick(s);
  for (let i = 0; i < HZ - 1; i++) tick(s, null, null, "hard");
  assert.equal(s.settings.draft.length, 1);
  for (let i = 0; i <= HZ && s.phase === "draft"; i++)
    tick(s, null, null, "hard");
  assert.equal(s.phase, "intro");
  assert.equal(new Set(s.settings.draft).size, 2);
});
test("draftPick i pauza po rozłączeniu", { timeout: 4000 }, async (t) => {
  const app = createApp();
  app.http.listen(0, "127.0.0.1");
  await once(app.http, "listening");
  const join = (data = {}) => {
    const c = io("http://127.0.0.1:" + app.http.address().port);
    c.emit("join", { nick: "Duck", ...data });
    return c;
  };
  const a = join(),
    [{ code }] = await once(a, "joined"),
    b = join({ code }),
    [{ token }] = await once(b, "joined");
  b.emit("seat", 1);
  await once(b, "side");
  b.emit("ready");
  a.emit("ready");
  t.after(async () => {
    a.disconnect();
    b.disconnect();
    await app.io.close();
  });
  async function until(fn) {
    for (;;) {
      const [s] = await once(a, "state");
      if (fn(s)) return s;
    }
  }
  await until((s) => s.phase === "draft");
  b.emit("draftPick", { id: "defense" });
  await once(a, "state");
  a.emit("draftPick", { id: "super" });
  await until((s) => s.settings.draft[0] === "super");
  b.disconnect();
  const paused = await until((s) => s.paused);
  assert.equal((await once(a, "state"))[0].ticks, paused.ticks);
  const c = join({ code, token });
  t.after(() => c.disconnect());
  const resumed = await until((s) => !s.paused);
  assert.ok(resumed.ticks < paused.ticks);
  assert.deepEqual(resumed.settings.draft, ["super"]);
});
