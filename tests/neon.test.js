import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter, once } from "node:events";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { postgres } from "../server/postgres.js";
import { createApp } from "../server/index.js";
import { finish } from "../server/results.js";
import { game, tick } from "../server/game.js";

const failure = (code = "ECONNRESET") =>
  Object.assign(new Error("secret connection details"), { code });
async function fake() {
  const pool = new EventEmitter();
  pool.query = async () => ({ rows: [] });
  pool.end = () => {};
  const db = await postgres(pool);
  return { pool, db };
}
test("bezczynna pula: bezpieczny log i jedno ponowienie zapytania", async (t) => {
  const { pool, db } = await fake();
  const logs = t.mock.method(console, "error", () => {});
  assert.doesNotThrow(() => pool.emit("error", failure("57P01")));
  assert.deepEqual(logs.mock.calls[0].arguments, [
    "Postgres: błąd bezczynnego połączenia",
    "57P01",
  ]);
  let calls = 0;
  pool.query = async () => {
    if (!calls++) throw failure();
    return { rows: [{ nick: "Ola" }] };
  };
  assert.equal((await db.find("ola")).nick, "Ola");
  assert.equal(calls, 2);
  for (const [code, expected] of [
    ["57P01", 2],
    ["23505", 1],
  ]) {
    calls = 0;
    pool.query = async () => {
      calls++;
      throw failure(code);
    };
    await assert.rejects(db.find("ola"), { code });
    assert.equal(calls, expected);
  }
});
test("transakcja ponawia zapis na nowym połączeniu, awaria nie blokuje gry", async (t) => {
  const { pool, db } = await fake();
  t.mock.method(console, "error", () => {});
  const released = [];
  let count = 0;
  pool.connect = async () => {
    const first = ++count === 1;
    return {
      async query(sql) {
        if (first && sql.startsWith("insert")) throw failure("57P01");
        return { rowCount: 1 };
      },
      release: (discard) => released.push(discard),
    };
  };
  await db.record({ mode: "bot", winner: 0 });
  assert.deepEqual(released, [true, false]);
  count = 0;
  pool.connect = async () => {
    count++;
    throw failure();
  };
  const s = game();
  s.phase = "over";
  s.score = [7, 0];
  await finish(db, [{ id: "a" }, { id: "b" }], s);
  assert.equal(count, 2);
  assert.equal(s.saving, false);
  assert.ok(s.result.error);
  const next = game(s.settings);
  next.phase = "play";
  tick(next, next.paddles, () => {});
  assert.notEqual(next.balls[0].x, s.balls[0].x);
});
test("niedostępna baza: logowanie i rejestracja zwracają 503, serwer nadal odpowiada", async (t) => {
  const { pool, db } = await fake();
  pool.query = async () => {
    throw failure("57P01");
  };
  const app = createApp(db);
  app.http.listen(0, "127.0.0.1");
  await once(app.http, "listening");
  t.after(() => app.io.close());
  const url = "http://127.0.0.1:" + app.http.address().port;
  for (const path of ["/login", "/register"]) {
    const res = await fetch(url + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nick: "Ala", pin: "0007" }),
    });
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), {
      error: "Baza chwilowo niedostępna, spróbuj za chwilę",
    });
  }
  assert.ok((await fetch(url + "/version")).ok);
});
test(
  "utrata potwierdzenia COMMIT nie powiela meczu ani Elo",
  { skip: !process.env.TEST_DATABASE_URL },
  async (t) => {
    const pool = new pg.Pool({
      connectionString: process.env.TEST_DATABASE_URL,
    });
    const db = await postgres(pool);
    t.after(() => db.close());
    const a = await db.register("Ala", randomUUID(), "x"),
      b = await db.register("Ola", randomUUID(), "x");
    const connect = pool.connect.bind(pool);
    let lost = false;
    // Break only the response after the real PostgreSQL COMMIT has succeeded.
    pool.connect = (callback) => {
      if (callback) return connect(callback);
      return connect().then((client) => {
        const query = client.query.bind(client);
        if (!lost)
          client.query = async (...args) => {
            const result = await query(...args);
            if (args[0] === "COMMIT") {
              lost = true;
              throw failure();
            }
            return result;
          };
        return client;
      });
    };
    const s = game();
    s.phase = "over";
    s.score = [7, 2];
    await finish(db, [a, b], s);
    assert.ok(lost);
    assert.equal(s.result.change, 16);
    assert.equal((await db.history(a.id)).length, 1);
    assert.equal((await db.find(a.nick_lower)).elo, 1016);
    assert.equal((await db.find(b.nick_lower)).losses, 1);
  },
);
