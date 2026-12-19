import { test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../server/index.js";
import { once } from "node:events";
import { io } from "socket.io-client";
import { memory } from "../server/memory.js";
import { allIds } from "../server/fields.js";
test("odblokowanie przy /me i join na istniejących tokenach, bez nadawania innym", async (t) => {
  const old = process.env.UNLOCK_ALL_FIELDS_FOR;
  process.env.UNLOCK_ALL_FIELDS_FOR = "";
  const db = memory(),
    app = createApp(db);
  app.http.listen(0, "127.0.0.1");
  await once(app.http, "listening");
  const url = "http://127.0.0.1:" + app.http.address().port;
  t.after(() => {
    app.io.close();
    if (old === undefined) delete process.env.UNLOCK_ALL_FIELDS_FOR;
    else process.env.UNLOCK_ALL_FIELDS_FOR = old;
  });
  async function register(nick) {
    return (
      await (
        await fetch(url + "/register", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ nick, pin: "4200" }),
        })
      ).json()
    ).token;
  }
  const a = await register("GraczA"),
    b = await register("GraczB"),
    c = await register("GraczC");
  process.env.UNLOCK_ALL_FIELDS_FOR = " GRACZA, GraczC ";
  const me = async (token) =>
    (
      await (
        await fetch(url + "/me", {
          headers: { authorization: "Bearer " + token },
        })
      ).json()
    ).unlocked_fields;
  assert.deepEqual(await me(a), allIds);
  assert.deepEqual(await me(b), []);
  const socket = io(url);
  t.after(() => socket.disconnect());
  socket.emit("join", { session: c });
  await once(socket, "joined");
  assert.deepEqual((await db.find("graczc")).unlocked_fields, allIds);
});
import { game } from "../server/game.js";
import { delay, advanceBonuses, collect } from "../server/bonuses.js";
import { CLASSIC } from "../public/shared/config.js";
test("progi znajdźek, CLASSIC i dwa niezależne obiekty w CHAOS", () => {
  for (const [mode, rate] of Object.entries({
    off: 0,
    RZADKO: 0.25,
    CLASSIC: 0.5,
    CZĘSTO: 0.75,
    CHAOS: 1,
  })) {
    for (const r of [0, 0.2499, 0.25, 0.4999, 0.5, 0.7499, 0.75, 0.9999])
      assert.equal(delay(() => r, mode) !== null, r < rate);
  }
  assert.equal(game().settings.pickups, "CLASSIC");
  assert.equal(CLASSIC.pickups, "CLASSIC");
  assert.equal(game({ pickups: false }).spawn, null);
  const s = game({ pickups: "CHAOS" });
  s.spawn = 1;
  advanceBonuses(s);
  s.spawn = 2;
  advanceBonuses(s);
  assert.equal(s.items.length, 2);
  const [first, second] = s.items;
  collect(s, { ...s.balls[0], x: second.x, y: second.y, last: 0 }, () => {});
  assert.deepEqual(s.items, [first]);
});
