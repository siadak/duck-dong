import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { postgres } from "../server/postgres.js";

test(
  "Postgres — reset Treningu usuwa stare próby tylko przy pierwszym starcie",
  { skip: !process.env.TEST_DATABASE_URL },
  async () => {
    const client = new pg.Client({
      connectionString: process.env.TEST_DATABASE_URL,
    });
    await client.connect();
    try {
      // A private, transaction-local schema keeps the reset away from other tests.
      const schema = "training_" + randomUUID().replaceAll("-", "");
      await client.query("BEGIN");
      await client.query("CREATE SCHEMA " + schema);
      await client.query("SET LOCAL search_path TO " + schema);
      await client.query(`CREATE TABLE training_attempts(
 id uuid primary key,owner text not null,nick text not null,score integer not null,speed integer not null,created_at timestamptz not null default now());
 INSERT INTO training_attempts VALUES(gen_random_uuid(),'old','Ada',9999,999)`);
      const db = await postgres(client);
      assert.equal(
        (await client.query("select * from training_attempts")).rowCount,
        0,
      );
      await db.recordTraining("new", { nick: "Ola", score: 7, speed: 83 });
      const restarted = await postgres(client);
      assert.equal((await restarted.training("new")).best, 7);
      assert.deepEqual(
        (await client.query("select id from app_migrations")).rows,
        [{ id: "reset-training-2026-12" }],
      );
    } finally {
      await client.query("ROLLBACK");
      await client.end();
    }
  },
);
