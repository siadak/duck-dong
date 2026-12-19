import { test } from "node:test";
import assert from "node:assert/strict";
import { memory } from "../server/memory.js";
import { postgres } from "../server/postgres.js";
import pg from "pg";
import { randomUUID } from "node:crypto";
for (const mode of ["memory", "postgres"])
  test(
    "magazyn " + mode,
    { skip: mode === "postgres" && !process.env.TEST_DATABASE_URL },
    async (t) => {
      const db =
        mode === "memory"
          ? memory()
          : await postgres(
              new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL }),
            );
      t.after(() => db.close());
      assert.deepEqual(Object.keys(db).sort(), Object.keys(memory()).sort());
      const key = randomUUID();
      const p = await db.register("Gracz", key, "hash");
      assert.equal(p.elo, 1000);
      assert.equal(await db.register("Gracz", key, "hash"), undefined);
      assert.equal((await db.find(key)).id, p.id);
      await db.session(key, p);
      await db.avatar(p, { duck: 9, hat: 10, badge: 8 });
      assert.deepEqual((await db.resolve(key)).avatar, {
        duck: 9,
        hat: 10,
        badge: 8,
      });
      assert.equal((await db.resolve(key)).id, p.id);
      await db.logout(key);
      assert.equal(await db.resolve(key), undefined);
    },
  );
import { pick } from "../server/draft.js";
import { game, playersConnected } from "../server/game.js";
import { finish, forfeit, elo } from "../server/results.js";
for (const mode of ["memory", "postgres"])
  test(
    "PvP, bot i walkower · " + mode,
    { skip: mode === "postgres" && !process.env.TEST_DATABASE_URL },
    async (t) => {
      const db =
        mode === "memory"
          ? memory()
          : await postgres(
              new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL }),
            );
      t.after(() => db.close());
      const a = await db.register("Ala", randomUUID(), "x"),
        b = await db.register("Ola", randomUUID(), "x");
      const s = game({ bonuses: "random" });
      playersConnected(s);
      pick(s, 0, "triple");
      pick(s, 1, "defense");
      s.score = [7, 3];
      s.phase = "over";
      await Promise.all([finish(db, [a, b], s), finish(db, [a, b], s)]);
      assert.equal(s.result.change, 16);
      assert.equal((await db.find(a.nick_lower)).elo, 1016);
      assert.equal((await db.find(b.nick_lower)).losses, 1);
      assert.equal((await db.history(b.id))[0].change, -16);
      const { settings } = (await db.history(b.id))[0];
      assert.deepEqual(settings.draft, s.settings.draft);
      assert.deepEqual(settings.pool, s.settings.pool);
      assert.equal(settings.pool.length, 4);
      const bot = game();
      bot.score = [1, 7];
      bot.phase = "over";
      await finish(db, [a, { bot: "hard" }], bot);
      assert.equal((await db.history(a.id))[0].bot_level, "hard");
      assert.equal((await db.find(a.nick_lower)).elo, 1016);
      const left = game();
      left.phase = "play";
      left.score = [6, 0];
      assert.ok(forfeit(left, 0));
      assert.ok(!forfeit(left, 1));
      await finish(db, [a, b], left);
      assert.equal(left.result.change, elo(1016, 984, 1));
      assert.ok(left.result.change < 0);
      const matches = await db.history(a.id);
      assert.equal(matches.length, 3);
      assert.ok(matches[0].forfeit && !matches[0].win);
      assert.ok(
        (await db.ranking(a.id)).some((r) => r.id === a.id && !r.pin_hash),
      );
      const guest = game();
      guest.phase = "over";
      await finish(db, [a, {}], guest);
      assert.equal((await db.history(a.id)).length, 3);
    },
  );
test("top 50 i miejsce poza rankingiem", async () => {
  const db = memory();
  for (let n = 0; n < 55; n++) {
    const p = await db.register(String(n), String(n), "");
    p.elo += n;
  }
  const rows = await db.ranking((await db.find("0")).id);
  assert.equal(rows.length, 51);
  assert.equal(rows.at(-1).rank, 55);
});
