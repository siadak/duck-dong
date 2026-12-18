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
