import { elo } from "./results.js";
import { INITIAL_ELO } from "../public/shared/config.js";
export function pairKeys(m) {
  const ps = m.participants;
  if (m.mode === "king")
    return ps.length === 2 &&
      ps.every((p) => p.id && !p.bot) &&
      ps[0].id !== ps[1].id
      ? ps.map((p) => p.id)
      : [];
  if (
    m.settings.forfeit ||
    ps.some((p) => !p.id || p.bot) ||
    new Set(ps.map((p) => p.id)).size !== 4
  )
    return [];
  return [0, 1].map((side) =>
    ps
      .filter((p) => p.team === side)
      .map((p) => p.id)
      .sort()
      .join(":"),
  );
}
export function updatePairs(m, map) {
  const keys = pairKeys(m);
  if (!keys.length) return null;
  const pairs = keys.map((key, i) => ({
    ...map.get(key),
    players: m.participants.filter((p) => p.team === i),
  }));
  const change = elo(...pairs.map((p) => p.elo ?? INITIAL_ELO), m.winner);
  pairs.forEach((p, i) =>
    map.set(keys[i], {
      players: p.players,
      ...(m.mode === "king"
        ? { longest: Math.max(p.longest ?? 0, m.settings.stats.longest) }
        : {}),
      elo: (p.elo ?? INITIAL_ELO) + (i ? -change : change),
      wins: (p.wins ?? 0) + Number(i === m.winner),
      losses: (p.losses ?? 0) + Number(i !== m.winner),
    }),
  );
  return change;
}
export function doubleStats(rows, id) {
  const partners = new Map();
  let wins = 0,
    goals = 0;
  for (const m of rows) {
    const me = m.participants.find((p) => p.id === id);
    goals += m.settings.stats.sides[me.slot].goals;
    if (me.team !== m.winner) continue;
    wins++;
    const mate = m.participants.find(
      (p) => p.team === me.team && p.slot !== me.slot,
    );
    if (mate.id)
      partners.set(mate.id, {
        nick: mate.nick,
        count: (partners.get(mate.id)?.count || 0) + 1,
      });
  }
  return {
    matches: rows.length,
    wins,
    goals,
    partner:
      [...partners.values()].sort((a, b) => b.count - a.count)[0]?.nick ?? "—",
  };
}
export async function saveRated(pool, m, id) {
  const games = m.mode === "king" ? "king_matches" : "doubles_matches",
    ratings = m.mode === "king" ? "king_ratings" : "doubles_pairs";
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const added = await c.query(
      `insert into ${games}(id,data) values($1,$2) on conflict do nothing`,
      [id, m],
    );
    if (!added.rowCount) {
      const prev = await c.query(`select data from ${games} where id=$1`, [id]);
      await c.query("COMMIT");
      return prev.rows[0].data.change;
    }
    const keys = pairKeys(m).sort();
    for (const key of keys)
      await c.query(
        `insert into ${ratings}(pair,data) values($1,'{}') on conflict do nothing`,
        [key],
      );
    const map = new Map(
      (
        await c.query(
          `select * from ${ratings} where pair=any($1) order by pair for update`,
          [keys],
        )
      ).rows.map((r) => [r.pair, r.data]),
    );
    const change = updatePairs(m, map);
    for (const [key, data] of map)
      await c.query(`update ${ratings} set data=$2 where pair=$1`, [key, data]);
    await c.query(`update ${games} set data=$2 where id=$1`, [
      id,
      { ...m, change },
    ]);
    await c.query("COMMIT");
    return change;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
