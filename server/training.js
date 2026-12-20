import { createHash } from "node:crypto";
import { TOP, RECENT } from "../public/shared/config.js";
export function trainingKey(id, guest) {
  return id
    ? "user:" + id
    : "guest:" + createHash("sha256").update(String(guest)).digest("hex");
}
export function trainingReport(rows, key, history) {
  const ranked = rows.map(({ owner, ...row }, i) => ({
    ...row,
    rank: row.rank ?? i + 1,
    own: owner === key,
  }));
  const mine = ranked.find((r) => r.own);
  return {
    rows: ranked.filter((r) => r.rank <= TOP || r.own),
    best: mine?.score ?? 0,
    rank: mine?.rank,
    attempts: mine?.attempts ?? 0,
    speed: mine?.speed ?? 0,
    history: history.slice(0, RECENT),
  };
}
export function memoryTraining() {
  const results = new Map();
  return {
    async recordTraining(key, { nick, score, speed }) {
      const r = results.get(key) ?? {
        owner: key,
        score: 0,
        attempts: 0,
        speed: 0,
        history: [],
      };
      r.nick = nick;
      r.score = Math.max(r.score, score);
      r.speed = Math.max(r.speed, speed);
      r.attempts++;
      r.history.unshift({ score, speed, date: Date.now() });
      r.history.length = Math.min(RECENT, r.attempts);
      results.set(key, r);
    },
    async training(key) {
      const sorted = [...results.values()]
        .map(({ history, ...r }) => r)
        .sort((a, b) => b.score - a.score || (a.owner < b.owner ? -1 : 1));
      return trainingReport(sorted, key, results.get(key)?.history ?? []);
    },
  };
}
