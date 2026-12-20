import { elo } from "./results.js";
import { TOP, RECENT } from "../public/shared/config.js";
import { profile } from "./auth.js";
import { randomUUID } from "node:crypto";
import { INITIAL_ELO } from "../public/shared/config.js";
export function memory() {
  const kings = new Map(),
    kingGames = [];
  const pairs = new Map(),
    doubles = [];
  const cups = new Map(),
    matches = [],
    byId = new Map();
  const players = new Map(),
    sessions = new Map();
  return {
    ...memoryTraining(),
    async recordKing(m) {
      const change = updatePairs({ ...m, mode: "king" }, kings);
      kingGames.unshift(
        structuredClone({ ...m, change, created_at: Date.now() }),
      );
      return change;
    },
    async kingHistory(id) {
      return kingGames
        .filter((m) => m.participants.some((p) => p.id === id))
        .slice(0, RECENT);
    },
    async kingRecords() {
      const rows = new Map();
      for (const m of kingGames)
        m.participants.forEach(({ id, nick }, slot) => {
          if (!id) return;
          const r = rows.get(id) ?? { id, nick, longest: 0, speed: 0 };
          const { stats } = m.settings;
          if (stats.longest >= r.longest) {
            r.longest = stats.longest;
            r.owners = m.participants
              .filter((p) => p.id)
              .map((p) => p.nick)
              .join(" + ");
          }
          r.speed = Math.max(r.speed, stats.sides?.[slot]?.speed ?? 0);
          rows.set(id, r);
        });
      return [...rows.values()];
    },
    async kingStats(id) {
      const games = kingGames.filter((m) =>
        m.participants.some((p) => p.id === id),
      );
      const wins = games.filter(
        (m) => m.participants[m.winner].id === id,
      ).length;
      return {
        wins,
        losses: games.length - wins,
        speed: (await this.kingRecords()).find((r) => r.id === id)?.speed ?? 0,
        longest: games.reduce(
          (n, m) => Math.max(n, m.settings.stats.longest),
          0,
        ),
        elo: kings.get(id)?.elo ?? INITIAL_ELO,
      };
    },
    async kingRating(id) {
      return kings.get(id);
    },
    async kings(best = false) {
      const key = best ? "longest" : "elo";
      return [...kings.values()]
        .sort(
          (a, b) =>
            b[key] - a[key] || a.players[0].id.localeCompare(b.players[0].id),
        )
        .slice(0, best ? 10 : TOP);
    },
    async recordDouble(m) {
      const change = updatePairs(m, pairs);
      doubles.unshift(
        structuredClone({ ...m, change, created_at: Date.now() }),
      );
      return change;
    },
    async doubles(id) {
      return doubles.filter((m) => m.participants.some((p) => p.id === id));
    },
    async pairs() {
      return [...pairs.values()].sort((a, b) => b.elo - a.elo).slice(0, TOP);
    },
    async saveCup(t) {
      cups.set(t.id, structuredClone(t));
    },
    async cups() {
      return structuredClone([...cups.values()]);
    },
    async record(m, t) {
      if (m.id) {
        const prev = matches.find((x) => x.id === m.id);
        if (prev) return prev.elo_change;
      }
      if (t) cups.set(t.id, structuredClone(t));
      const a = byId.get(m.player1_id),
        b = byId.get(m.player2_id);
      const change = b ? elo(a.elo, b.elo, m.winner) : 0;
      if (b) {
        a.elo += change;
        b.elo -= change;
        (m.winner ? b : a).wins++;
        (m.winner ? a : b).losses++;
      }
      matches.unshift({ ...m, created_at: new Date(), elo_change: change });
      return change;
    },
    async statistics(id) {
      return aggregate(
        matches
          .slice()
          .reverse()
          .map((m) => {
            const a = byId.get(m.player1_id),
              b = byId.get(m.player2_id);
            return {
              ...m,
              a: a.nick,
              b: b?.nick,
              ava: a.avatar,
              avb: b?.avatar,
            };
          }),
        id,
      );
    },
    async ranking(id) {
      return [...players.values()]
        .sort((a, b) => b.elo - a.elo || a.id.localeCompare(b.id))
        .map((p, i) => ({ ...profile(p), rank: i + 1 }))
        .filter((p) => p.rank <= TOP || p.id === id);
    },
    async history(id) {
      return matches
        .filter((m) => [m.player1_id, m.player2_id].includes(id))
        .slice(0, RECENT)
        .map((m) => {
          const right = m.player2_id === id,
            opponent = byId.get(right ? m.player1_id : m.player2_id);
          return {
            nick: opponent?.nick ?? null,
            avatar: opponent?.avatar ?? null,
            bot_level: m.bot_level,
            created_at: m.created_at,
            mine: right ? m.score2 : m.score1,
            theirs: right ? m.score1 : m.score2,
            win: m.winner === Number(right),
            change: right ? -m.elo_change : m.elo_change,
            settings: m.settings,
            forfeit: m.settings.forfeit,
          };
        });
    },

    async claimField(p, field) {
      if (p.free_field_claimed || p.unlocked_fields.includes(field)) return;
      p.free_field_claimed = true;
      p.unlocked_fields.push(field);
      return p;
    },
    async unlock(p) {
      p.unlocked_fields = [...allIds];
    },
    async avatar(p, a, field) {
      if (field) p.field = field;
      p.avatar = a;
    },
    async close() {},
    async register(nick, nick_lower, pin_hash) {
      if (players.has(nick_lower)) return;
      const p = {
        id: randomUUID(),
        nick,
        nick_lower,
        pin_hash,
        avatar: {},
        field: "classic",
        unlocked_fields: [],
        elo: INITIAL_ELO,
        wins: 0,
        losses: 0,
      };
      players.set(nick_lower, p);
      byId.set(p.id, p);
      return p;
    },
    async find(key) {
      return players.get(key);
    },
    async session(key, p) {
      sessions.set(key, p);
    },
    async resolve(key) {
      return sessions.get(key);
    },
    async logout(key) {
      sessions.delete(key);
    },
  };
}

import { aggregate } from "./stats.js";
import { allIds } from "./fields.js";
import { updatePairs } from "./pairs.js";
import { memoryTraining } from "./training.js";
