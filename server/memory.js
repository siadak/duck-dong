import { randomUUID } from "node:crypto";
import { INITIAL_ELO } from "../public/shared/config.js";
export function memory() {
  const players = new Map(),
    sessions = new Map();
  return {
    async avatar(p, a) {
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
        elo: INITIAL_ELO,
        wins: 0,
        losses: 0,
      };
      players.set(nick_lower, p);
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
