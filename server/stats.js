import { HZ, RECORD_LIMIT } from "../public/shared/config.js";
import { kmh } from "../public/shared/physics.js";
import { specials } from "../public/shared/specials/index.js";
export function newStats(count = 2) {
  return {
    ticks: 0,
    rally: 0,
    longest: 0,
    sides: Array.from({ length: count }).map(() => ({
      speed: 0,
      dashes: 0,
      goals: 0,
      ultis: 0,
      items: 0,
      stars: 0,
      points: 0,
    })),
  };
}
export function measure(stats, b) {
  if (b.last != null && !b.fake) {
    const side = stats.sides[b.last];
    side.speed = Math.max(side.speed, kmh(Math.hypot(b.vx, b.vy)));
  }
}
export function event(stats, type, b) {
  if (type === "bonus") stats.sides[b.collector].items++;
  if (type === "star") stats.sides[b.side].stars++;
  if (["hit", "super", "dashHit"].includes(type)) {
    stats.longest = Math.max(stats.longest, ++stats.rally);
    if (b.fire) stats.sides[b.last].dashes++;
    measure(stats, b);
  }
}
// Rows are ordered oldest first. Keep the date of the first personal best.
export function aggregate(rows, id) {
  const people = new Map();
  function person(id) {
    if (!people.has(id))
      people.set(id, {
        matches: 0,
        wins: 0,
        streak: 0,
        best: 0,
        speed: 0,
        longest: 0,
        goals: 0,
        totalTicks: 0,
        seconds: 0,
        bot: { easy: 0, medium: 0, hard: 0 },
        favorites: {},
        dates: {},
      });
    return people.get(id);
  }
  for (const m of rows)
    for (const side of [0, 1]) {
      const key = side ? m.player2_id : m.player1_id;
      if (!key || (id && key !== id)) continue;
      const p = person(key),
        stats = m.settings.stats;
      p.nick = side ? m.b : m.a;
      p.avatar = side ? m.avb : m.ava;
      p.matches++;
      if (m.bot_level) p.bot[m.bot_level]++;
      if (m.winner === side) {
        p.wins++;
        p.streak++;
        const id = m.settings.specials?.[side];
        const name = id === "magnet" ? "Magnes" : specials.get(id)?.name;
        if (name && !m.settings.forfeit)
          p.favorites[name] = (p.favorites[name] || 0) + 1;
      } else p.streak = 0;
      p.seconds = Math.max(p.seconds, Math.round((stats?.ticks || 0) / HZ));
      for (const [field, value] of Object.entries({
        goals: p.goals + (stats?.sides[side].goals || 0),
        totalTicks: p.totalTicks + (stats?.ticks || 0),
        speed: stats?.sides[side].speed,
        longest: stats?.longest,
        best: p.streak,
      })) {
        if (value > p[field]) {
          p[field] = value;
          p.dates[field] = m.created_at;
        }
      }
    }
  if (id) {
    const p = person(id);
    return {
      ...p,
      favorite:
        Object.entries(p.favorites).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—",
    };
  }
  return Object.fromEntries(
    ["speed", "longest", "best", "goals", "totalTicks"].map((field) => [
      field,
      [...people.values()]
        .filter((p) => p[field])
        .sort((a, b) => b[field] - a[field])
        .slice(0, RECORD_LIMIT)
        .map((p) => ({
          nick: p.nick,
          avatar: p.avatar,
          value: p[field],
          date: p.dates[field],
        })),
    ]),
  );
}
