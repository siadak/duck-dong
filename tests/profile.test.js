import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createApp } from "../server/index.js";
import { memory } from "../server/memory.js";
test("sesja, scrypt, unikalny nick i blokada PIN", async (t) => {
  const db = memory(),
    app = createApp(db);
  app.http.listen(0, "127.0.0.1");
  await once(app.http, "listening");
  t.after(() => app.io.close());
  const call = (path, body, token) =>
    fetch("http://127.0.0.1:" + app.http.address().port + "/" + path, {
      method: body ? "POST" : "GET",
      headers: {
        "content-type": "application/json",
        authorization: "Bearer " + token,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  assert.ok((await (await call("version")).json()).version);
  const info = { nick: "Kaczka", pin: "0007" };
  const { token, player } = await (await call("register", info)).json();
  assert.ok(token && player.id && !player.pin_hash);
  assert.ok((await db.find("kaczka")).pin_hash.includes(":"));
  assert.equal(
    (await call("register", { ...info, nick: "KACZKA" })).status,
    409,
  );
  assert.equal((await call("register", { ...info, nick: "ab" })).status, 400);
  assert.equal((await call("login", info)).status, 200);
  assert.equal((await call("me", null, token)).status, 200);
  for (let i = 0; i < 5; i++)
    assert.equal(
      (await call("login", { nick: "kaczka", pin: "0000" })).status,
      401,
    );
  assert.equal((await call("login", info)).status, 429);
  await call("logout", {}, token);
  assert.equal((await call("me", null, token)).status, 401);
});
