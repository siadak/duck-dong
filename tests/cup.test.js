import test from "node:test";
import assert from "node:assert/strict";
import {
  sizes,
  standings,
  start,
  update,
  sides,
  done,
} from "../server/tournament/engine.js";
const fixture = (n, format = "auto") =>
  start(
    {
      id: "cup",
      code: "ABCD",
      format,
      series: "bo3",
      final_series: "bo5",
      status: "registration",
      players: Array.from({ length: n }, (_, i) => ({
        player_id: String(i + 1),
      })),
      matches: [],
    },
    0,
    () => 0.31,
  );
test("3–32 graczy, kolejki, krzyżowanie, wolne losy, finał i brąz", () => {
  for (let n = 3; n <= 32; n++)
    for (const format of ["auto", "single_elim"]) {
      assert.ok(sizes(n).every((k) => k >= 3 && k <= (n === 5 ? 5 : 4)));
      let t = fixture(n, format);
      while (t.status === "running") {
        const ready = t.matches.filter((m) => m.status === "ready");
        assert.ok(ready.length);
        assert.equal(new Set(ready.flatMap(sides)).size, 2 * ready.length);
        const m = ready[0];
        assert.equal(m.series, m.stage === "final" ? "bo5" : "bo3");
        t = update(t, m.id, { present: [true, true] }, 1e9);
        t = update(t, m.id, { type: "game", winner: 0, score: [7, 3] }, 0);
      }
      assert.ok(t.matches.every(done));
      if (format === "auto" && n >= 6) {
        const first = sizes(n).map(
          (_, i) => standings(t, String.fromCharCode(65 + i))[0],
        );
        const byes = t.matches.filter(
          (m) => m.stage === "playoff" && m.round === 1 && !m.player2_id,
        );
        assert.equal(
          byes.length,
          2 ** Math.ceil(Math.log2(2 * first.length)) - 2 * first.length,
        );
        assert.equal(
          first.filter((p) => byes.some((m) => m.player1_id === p.player_id))
            .length,
          Math.min(first.length, byes.length),
        );
      }
      assert.ok(t.players.every((p) => p.final_place));
      for (const m of t.matches.filter(
        (m) => m.stage === "playoff" && m.round === 1,
      )) {
        const groups = sides(m)
          .filter(Boolean)
          .map((id) => t.players.find((p) => p.player_id === id).group);
        assert.ok(groups.length);
        if (format === "auto")
          assert.equal(new Set(groups).size, groups.length);
      }
      for (let i = 1; i <= Math.min(n, 4); i++)
        assert.equal(t.players.filter((p) => p.final_place === i).length, 1);
    }
});
test("tabela: punkty, bilans, zdobyte, bezpośredni, los", () => {
  const t = fixture(3),
    m = t.matches[0],
    [a, b] = sides(m);
  const row = () =>
    standings(t, "A").filter((p) => [a, b].includes(p.player_id))[0].player_id;
  assert.equal(
    row(),
    t.players
      .filter((p) => [a, b].includes(p.player_id))
      .sort((x, y) => x.seed - y.seed)[0].player_id,
  );
  m.winner_id = b;
  assert.equal(row(), b);
  const other = t.matches.find((q) => q !== m && sides(q).includes(a));
  other.winner_id = a;
  assert.equal(row(), b);
  m.games = [[5, 2]];
  assert.equal(row(), a);
  other.games = [other.player1_id === a ? [2, 5] : [5, 2]];
  assert.equal(row(), a);
});
import { create, registration } from "../server/tournament/registration.js";
const owner = { id: "owner" },
  options = {
    name: "Liga",
    series: "bo3",
    final_series: "bo5",
    max_players: 8,
  };
test("zapisy, wypisanie, usunięcie, start i odwołanie", () => {
  assert.throws(() => create({}, options, 0));
  let t = create(owner, options, 0);
  const act = (p, a, id) => registration(t, p, a, id, 0);
  assert.throws(() => act({}, "join"));
  t = act(owner, "join");
  t = act(owner, "leave");
  assert.equal(t.players.length, 0);
  for (const id of ["A", "B", "C", "D"]) t = act({ id }, "join");
  assert.throws(() => act({ id: "B" }, "remove", "A"));
  t = act(owner, "remove", "A");
  assert.throws(() => act({ id: "A" }, "join"));
  assert.equal(act(owner, "start").status, "running");
  t = act({ id: "C" }, "leave");
  assert.throws(() => act(owner, "start"));
  assert.equal(act(owner, "cancel").status, "cancelled");
});
import { cupRoom, restoreCup } from "../server/tournament/room.js";
import { CUP } from "../public/shared/config.js";
test("przypisanie, nieobecność i ponowny start serii", () => {
  let t = fixture(4, "single_elim");
  const [a, b] = t.matches;
  const r = cupRoom(t, a);
  assert.deepEqual(
    r.players.map((p) => p.id),
    sides(a),
  );
  assert.equal(r.state.phase, "cupWait");
  t = update(t, a.id, { present: [false, false] }, CUP.wait);
  assert.ok(t.matches[0].extended);
  t = update(t, a.id, { present: [false, false] }, 2 * CUP.wait);
  t = update(t, b.id, { present: [false, true] }, CUP.wait);
  assert.equal(
    t.matches.find((m) => m.stage === "final").winner_id,
    b.player2_id,
  );
  t = fixture(4, "single_elim");
  t = update(t, a.id, { present: [true, true] }, 0);
  t = update(t, a.id, { type: "game", winner: 0, score: [7, 0] }, 1);
  t = update(t, a.id, { present: [true, true] }, 20000);
  t = restoreCup(t, 30000);
  assert.equal(t.matches[0].deadline, 30000 + CUP.wait);
  assert.equal(t.matches[0].wins1, 1);
  t = update(t, a.id, { present: [true, true] }, 30001);
  t = update(t, a.id, { type: "game", winner: 0, score: [7, 5] }, 30002);
  assert.equal(t.matches[0].winner_id, a.player1_id);
  assert.equal(t.matches[0].games.length, 2);
});
import { randomUUID } from "node:crypto";
import { postgres } from "../server/postgres.js";
import { memory } from "../server/memory.js";
import pg from "pg";
import { game } from "../server/game.js";
for (const mode of ["memory", "postgres"])
  test(
    "BO3 · zapis gry, Elo i odtworzenie " + mode,
    { skip: mode === "postgres" && !process.env.TEST_DATABASE_URL },
    async (ctx) => {
      const db =
        mode === "memory"
          ? memory()
          : await postgres(
              new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL }),
            );
      ctx.after(() => db.close());
      const ps = [];
      for (let i = 0; i < 3; i++)
        ps.push(await db.register("Duck" + i, randomUUID(), "x"));
      let t = create(ps[0], options, 0);
      for (const p of ps) t = registration(t, p, "join", null, 0);
      t = start(t, 0, () => 0.2);
      const m = t.matches.find((q) => q.status === "ready");
      t = update(t, m.id, { present: [true, true] }, 1);
      await db.saveCup(t);
      t = update(t, m.id, { type: "game", winner: 0, score: [7, 3] }, 2);
      const record = {
        id: randomUUID(),
        mode: "pvp",
        player1_id: m.player1_id,
        player2_id: m.player2_id,
        tournament_match_id: m.id,
        score1: 7,
        score2: 3,
        winner: 0,
        settings: { ...t.settings, stats: game().stats },
      };
      assert.equal(await db.record(record, t), 16);
      assert.equal(await db.record(record, t), 16);
      const stored = (await db.cups()).find((c) => c.id === t.id);
      assert.equal(stored.matches.find((q) => q.id === m.id).wins1, 1);
      assert.equal((await db.history(m.player1_id)).length, 1);
      assert.equal(
        (await db.find(ps.find((p) => p.id === m.player1_id).nick_lower)).wins,
        1,
      );
      assert.ok(await db.statistics(m.player1_id));
    },
  );
import { io } from "socket.io-client";
import { once } from "node:events";
import { createApp } from "../server/index.js";
test(
  "po restarcie pokój ma zarezerwowane miejsca, nowy zegar i 0:0",
  { timeout: 8000 },
  async (ctx) => {
    const db = memory(),
      app = createApp(db);
    app.http.listen(0, "127.0.0.1");
    await once(app.http, "listening");
    const url = "http://127.0.0.1:" + app.http.address().port;
    const users = [];
    for (let i = 0; i < 3; i++) {
      const response = await fetch(url + "/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ nick: "Gracz" + i, pin: "0987" }),
      });
      users.push(await response.json());
    }
    await new Promise((resolve) => app.io.close(resolve));
    let t = create(users[0].player, options, 0);
    for (const u of users) t = registration(t, u.player, "join", null, 0);
    t = start(t, 0, () => 0.5);
    const m = t.matches.find((q) => q.status === "ready");
    t = update(t, m.id, { present: [true, true] }, 1);
    t = update(t, m.id, { type: "game", winner: 1, score: [1, 7] }, 2);
    t = update(t, m.id, { present: [true, true] }, 20000);
    await db.saveCup(t);
    const restarted = createApp(db);
    ctx.after(() => restarted.io.close());
    restarted.http.listen(0, "127.0.0.1");
    await once(restarted.http, "listening");
    async function join(id, side) {
      const client = io("http://127.0.0.1:" + restarted.http.address().port, {
        forceNew: true,
      });
      ctx.after(() => client.disconnect());
      client.on("pingCheck", (ack) => ack());
      client.emit("join", {
        code: m.room_code,
        nick: "Widz",
        session: users.find((u) => u.player.id === id)?.token,
      });
      const [joined] = await once(client, "joined");
      assert.equal(joined.side, side);
      return client;
    }
    const watcher = await join(null, -1);
    watcher.emit("seat", 0);
    const a = await join(m.player1_id, 0);
    const [s] = await once(a, "state");
    assert.equal(s.phase, "cupWait");
    assert.deepEqual(s.score, [0, 0]);
    assert.match(s.cup.label, /gra 2 · 0:1/);
    assert.ok(s.cup.deadline > Date.now());
    await join(m.player2_id, 1);
    let packet;
    do {
      [packet] = await once(watcher, "state");
    } while (packet.phase === "cupWait");
    assert.equal(packet.phase, "draft");
    const [saved] = await db.cups();
    assert.equal(saved.matches.find((q) => q.id === m.id).status, "live");
  },
);
