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
      const participants = Array.from({ length: 4 }, (_, slot) => ({
        id: randomUUID(),
        team: slot % 2,
        slot,
        nick: "Test" + slot,
      }));
      const m = {
        mode: "doubles",
        winner: 0,
        score: [7, 4],
        settings: {},
        participants,
      };
      assert.equal(await db.recordDouble(m), 16);
      const first = participants[0].id;
      [participants[0].id, participants[2].id] = [participants[2].id, first];
      assert.equal(await db.recordDouble(m), 15);
      assert.ok(
        (await db.pairs()).some(
          (p) =>
            p.elo === 1031 &&
            p.wins === 2 &&
            p.players.some((q) => q.id === first),
        ),
      );
      participants[1].bot = "easy";
      assert.equal(await db.recordDouble(m), null);
      participants[1].bot = null;
      participants[1].id = null;
      assert.equal(await db.recordDouble(m), null);
      assert.equal((await db.doubles(first)).length, 4);
      const key = randomUUID();
      for (const score of [8, 12, 4])
        await db.recordTraining(key, {
          nick: "Tester",
          score,
          speed: score * 9,
        });
      const report = await db.training(key);
      assert.deepEqual(
        [report.best, report.attempts, report.speed, report.history.length],
        [12, 3, 108, 3],
      );
      assert.equal(report.rows.filter((r) => r.own).length, 1);
      const p = await db.register("Gracz", key, "hash");
      const king = {
        mode: "king",
        participants: [
          { id: p.id, team: 0, nick: p.nick },
          { id: randomUUID(), team: 1, nick: "B" },
        ],
        score: [7, 1],
        winner: 0,
        settings: {
          stats: { longest: 13, sides: [{ speed: 92 }, { speed: 121 }] },
        },
      };
      assert.equal(await db.recordKing(king), 16);
      assert.equal((await db.kingRating(p.id)).elo, 1016);
      assert.equal((await db.find(key)).elo, 1000);
      assert.equal((await db.kingHistory(p.id)).length, 1);
      assert.ok((await db.kings(true)).some((r) => r.longest === 13));
      const other = king.participants[1].id;
      const initial = await db.kingRecords([p.id, other]);
      assert.equal(initial.find((r) => r.id === p.id).owners, p.nick + " + B");
      assert.equal(initial.find((r) => r.id === other).speed, 121);
      assert.equal(initial.find((r) => r.id === p.id).speed, 92);
      king.participants[1].id = null;
      king.settings.stats.sides = [{ speed: 107 }, { speed: 210 }];
      const previous = king.settings.stats.longest;
      king.settings.stats.longest = previous - 1;
      assert.equal(await db.recordKing(king), null);
      assert.deepEqual(await db.kingStats(p.id), {
        wins: 2,
        losses: 0,
        longest: 13,
        speed: 107,
        elo: 1016,
      });
      assert.equal((await db.kingRating(p.id)).elo, 1016);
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
      const results = await Promise.all(
        ["winter", "pond"].map((id) => db.claimField(p, id)),
      );
      assert.equal(results.filter(Boolean).length, 1);
      const saved = await db.resolve(key);
      assert.equal(saved.free_field_claimed, true);
      assert.equal(saved.unlocked_fields.length, 1);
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
      pick(s, 0, "shadow");
      pick(s, 1, "defense");
      s.stats.sides[0].speed = 137;
      s.stats.longest = 14;
      s.score = [7, 3];
      s.phase = "over";
      await Promise.all([finish(db, [a, b], s), finish(db, [a, b], s)]);
      assert.equal(s.result.change, 16);
      assert.equal((await db.find(a.nick_lower)).elo, 1016);
      assert.equal((await db.find(b.nick_lower)).losses, 1);
      assert.equal((await db.history(b.id))[0].change, -16);
      const { settings } = (await db.history(b.id))[0];
      assert.deepEqual(settings.draft, s.settings.draft);

      assert.equal(settings.pickups, "CLASSIC");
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
      const stats = await db.statistics(a.id);
      assert.deepEqual(
        [
          stats.speed,
          stats.longest,
          stats.matches,
          stats.bot.hard,
          stats.best,
          stats.streak,
        ],
        [137, 14, 3, 1, 1, 0],
      );
      assert.ok((await db.statistics()).speed[0].value >= 137);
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
import { tick } from "../server/game.js";
test("odbicie z dasha i wynik serii", async () => {
  const s = game(),
    p = s.paddles[0];
  s.phase = "play";
  p.dashHit = 0.15;
  Object.assign(s.balls[0], { x: p.x + 10, vx: -500 });
  tick(s, s.paddles, () => {});
  assert.equal(s.stats.longest, 1);
  assert.equal(s.stats.sides[0].dashes, 1);
  assert.ok(s.stats.sides[0].speed > 0);
  const db = memory(),
    a = await db.register("a", "a", "");
  for (const winner of [0, 0, 1, 0])
    await db.record({
      player1_id: a.id,
      bot_level: "easy",
      winner,
      settings: {},
    });
  const r = await db.statistics(a.id);
  assert.equal(r.best, 2);
  assert.equal(r.streak, 1);
});
