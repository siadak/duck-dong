import { logFailure } from "./connection.js";
import { ELO_K, ELO_SCALE } from "../public/shared/config.js";
export function elo(a, b, winner) {
  const expected = 1 / (1 + 10 ** ((b - a) / ELO_SCALE));
  return Math.round(ELO_K * ((winner === 0 ? 1 : 0) - expected));
}
export function forfeit(state, leaver) {
  if (["over", "waiting"].includes(state.phase)) return false;
  state.phase = "over";
  delete state.replay;
  state.forfeit = true;
  state.winner = 1 - (leaver % 2);
  return true;
}
export async function finish(db, players, s) {
  if (s.phase !== "over" || s.saving || s.result) return;
  const [left, right] = players;
  if (s.settings.mode === "training") {
    s.saving = true;
    try {
      const key = trainingKey(left.id, left.guest);
      await db.recordTraining(key, {
        nick: left.nick + (left.id ? "" : " (gość)"),
        score: s.score[0],
        speed: s.stats.sides[0].speed,
      });
      const { best, rank } = await db.training(key);
      s.result = { best, rank };
    } catch (err) {
      logFailure("Błąd zapisu treningu", err);
      s.result = { error: true };
    } finally {
      delete s.saving;
    }
    return;
  }
  const winner = s.winner ?? Number(s.score[1] > s.score[0]);
  s.winner = winner;
  const king = s.settings.mode === "king";
  if (king || s.settings.mode === "doubles") {
    s.saving = true;
    try {
      const participants = players.map((p, slot) => ({
        id: p.id ?? null,
        nick: p.nick,
        avatar: p.avatar,
        bot: p.bot ?? null,
        team: slot % 2,
        slot,
      }));
      const change = await db[king ? "recordKing" : "recordDouble"]({
        mode: s.settings.mode,
        participants,
        winner,
        score: s.score,
        settings: {
          ...s.settings,
          stats: s.stats,
          forfeit: !!s.forfeit,
          specials: s.paddles.map((p) => p.special),
        },
      });
      s.result = { change };
    } catch (err) {
      logFailure("Błąd zapisu meczu", err);
      s.result = { error: true };
    } finally {
      s.saving = false;
    }
    return;
  }
  if (!left.id || (!right.id && !right.bot) || left.id === right.id) {
    s.result = { change: null };
    return;
  }
  s.saving = true;
  try {
    const change = await db.record({
      mode: right.bot ? "bot" : "pvp",
      player1_id: left.id,
      player2_id: right.id ?? null,
      bot_level: right.bot ?? null,
      winner,
      score1: s.score[0],
      score2: s.score[1],
      settings: {
        ...s.settings,
        stats: s.stats,
        forfeit: !!s.forfeit,
        specials: s.paddles.map((p) => p.special),
      },
    });
    s.result = { change: right.bot ? null : change };
  } catch (err) {
    logFailure("Nie udało się zapisać wyniku", err);
    s.result = { error: true };
  } finally {
    s.saving = false;
  }
}
import { trainingKey } from "./training.js";
