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
