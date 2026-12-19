import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { io } from "socket.io-client";
import { createApp } from "../server/index.js";
import { game, tick, playersConnected } from "../server/game.js";
import { pick } from "../server/draft.js";
import { advanceBonuses } from "../server/bonuses.js";
import { HZ } from "../public/shared/config.js";
const ids = ["long", "short", "weak", "strong"];
for (const [bonuses, size] of Object.entries({
  ban: 11,
  pick: 4,
  random: 4,
  off: 0,
}))
  test("pula, fazy i rewanż – " + bonuses, () => {
    const s = game({ bonuses });
    assert.equal(s.phase, "waiting");
    playersConnected(s);
    if (["ban", "pick"].includes(bonuses)) {
      assert.equal(s.phase, "draft");
      assert.ok(!pick(s, 1, "long"));
      assert.ok(!pick(s, 0, "unknown"));
      ids.forEach((id, i) => {
        assert.ok(pick(s, i % 2, id));
        assert.ok(!pick(s, (i + 1) % 2, id));
      });
      assert.deepEqual(s.settings.draft, ids);
      assert.ok(
        s.settings.pool.every(
          (id) => ids.includes(id) === (bonuses === "pick"),
        ),
      );
    }
    assert.equal(s.phase, "intro");
    assert.equal(new Set(s.settings.pool).size, size);
    for (let i = 0; i < 4 * HZ; i++) tick(s);
    assert.equal(s.phase, "count");
    for (let i = 0; i < 3 * HZ; i++) tick(s, s.paddles);
    assert.equal(s.phase, "play");
    for (let i = 0; i < 100; i++) {
      s.spawn = 0;
      s.items = [];
      advanceBonuses(s);
      assert.ok(s.items.every((b) => s.settings.pool.includes(b.id)));
    }
    const again = game(s.settings);
    playersConnected(again);
    if (["ban", "pick"].includes(bonuses)) {
      assert.equal(again.phase, "draft");
      assert.deepEqual(again.settings.draft, []);
    }
  });
test("20 s i trudny bot po 1–2 s", () => {
  const s = game();
  playersConnected(s);
  for (let i = 0; i < 20 * HZ - 1; i++) tick(s);
  assert.equal(s.settings.draft.length, 0);
  tick(s);
  assert.equal(s.settings.draft.length, 1);
  const target = s.settings.draft.includes("freeze") ? "reverse" : "freeze";
  for (let i = 0; i < HZ - 1; i++) tick(s, null, null, "hard");
  assert.equal(s.settings.draft.length, 1);
  for (let i = 0; i <= HZ; i++) tick(s, null, null, "hard");
  assert.equal(s.settings.draft[1], target);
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
  b.emit("draftPick", { id: "freeze" });
  await once(a, "state");
  a.emit("draftPick", { id: "long" });
  await until((s) => s.settings.draft[0] === "long");
  b.disconnect();
  const paused = await until((s) => s.paused);
  assert.equal((await once(a, "state"))[0].ticks, paused.ticks);
  const c = join({ code, token });
  t.after(() => c.disconnect());
  const resumed = await until((s) => !s.paused);
  assert.ok(resumed.ticks < paused.ticks);
  assert.deepEqual(resumed.settings.draft, ["long"]);
});
