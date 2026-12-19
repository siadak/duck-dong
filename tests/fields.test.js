import { test } from "node:test";
import assert from "node:assert/strict";
import { fields } from "../public/shared/fields/index.js";
import { allowed, recipients, selectField } from "../server/fields.js";
import { createApp } from "../server/index.js";
import { once } from "node:events";
test("rejestr, wybór właściciela, bota i losowanie w turnieju", () => {
  assert.equal(new Set(fields.map((f) => f.id)).size, 8);
  for (const f of fields) {
    assert.ok(
      f.name &&
        f.description &&
        f.palette.length &&
        typeof f.free === "boolean",
    );
    for (const k of ["draw", "animate", "goal"])
      assert.equal(typeof f[k], "function");
    assert.equal(allowed({}, f.id), f.id === "classic");
  }
  const ps = [{ field: "pond" }, { field: "winter", role: "owner" }];
  assert.equal(selectField(ps), "winter");
  assert.equal(selectField([ps[0], { bot: "easy" }]), "pond");
  assert.equal(
    selectField(ps, [], true, () => 0),
    "pond",
  );
  assert.equal(
    selectField(ps, [], true, () => 0.99),
    "winter",
  );
  assert.deepEqual(recipients(" ALicJa, bob "), ["alicja", "bob"]);
});
test("serwer blokuje płatne boisko, odblokowuje przy logowaniu", async (t) => {
  const old = process.env.UNLOCK_ALL_FIELDS_FOR;
  process.env.UNLOCK_ALL_FIELDS_FOR = "";
  t.after(() => {
    if (old === undefined) delete process.env.UNLOCK_ALL_FIELDS_FOR;
    else process.env.UNLOCK_ALL_FIELDS_FOR = old;
  });
  const app = createApp();
  t.after(() => app.io.close());
  app.http.listen(0, "127.0.0.1");
  await once(app.http, "listening");
  const info = { nick: "NowyGracz", pin: "1357" };
  let token;
  const req = (url, body) =>
    fetch("http://127.0.0.1:" + app.http.address().port + "/" + url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify(body),
    });
  assert.equal((await req("claim-field", { field: "beach" })).status, 401);
  const registered = await (await req("register", info)).json();
  token = registered.token;
  assert.equal(registered.player.reward.length, 6);
  for (const field of ["bayern", "classic", "invalid"])
    assert.equal((await req("claim-field", { field })).status, 403);
  const claimed = await (await req("claim-field", { field: "beach" })).json();
  assert.deepEqual(claimed.unlocked_fields, ["beach"]);
  assert.deepEqual(claimed.reward, []);
  assert.equal((await req("claim-field", { field: "winter" })).status, 403);
  const data = { duck: 0, hat: 0, badge: 0, field: "winter" };
  assert.equal((await req("avatar", data)).status, 403);
  process.env.UNLOCK_ALL_FIELDS_FOR = " inne, nowyGRACZ ";
  const logged = await (await req("login", info)).json();
  token = logged.token;
  assert.deepEqual(logged.player.reward, []);
  assert.equal(logged.player.unlocked_fields.length, 8);
  assert.equal((await req("avatar", data)).status, 200);
  assert.equal(
    (await req("avatar", { ...data, field: "invalid" })).status,
    403,
  );
});
