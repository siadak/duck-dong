import { KING_NOTICE } from "../public/shared/config.js";

export function kingLeaders(rows, key) {
  return rows
    .filter((r) => r[key] > 0)
    .sort((a, b) => b[key] - a[key] || a.id.localeCompare(b.id))
    .slice(0, 10);
}

export function kingBoard(rows, players) {
  const board = {
    personal: players.map((p) =>
      p.id ? { nick: p.nick, longest: 0, speed: 0 } : null,
    ),
    global: {},
  };
  for (const key of ["longest", "speed"]) {
    const best = kingLeaders(rows, key)[0];
    board.global[key] = { nick: best?.nick ?? "—", value: best?.[key] ?? 0 };
    players.forEach((p, i) => {
      if (p.id)
        board.personal[i][key] = rows.find((r) => r.id === p.id)?.[key] ?? 0;
    });
  }
  return board;
}

export function updateKingRecords(s, slot) {
  const board = s.kingBoard;
  if (!board) return;
  for (const key of ["longest", "speed"]) {
    const global = board.global[key];
    const value = key === "longest" ? s.stats.rally : s.stats.sides[slot].speed;
    for (const [i, p] of board.personal.entries()) {
      if (!p || (key === "speed" && i !== slot) || value <= p[key]) continue;
      p[key] = value;
      p[key + "Notice"] = KING_NOTICE;
      if (value > global.value)
        Object.assign(global, { nick: p.nick, value, notice: KING_NOTICE });
    }
  }
}

export function fadeKingRecords(board) {
  if (!board) return;
  for (const key of ["longest", "speed"]) {
    if (board.global[key].notice) board.global[key].notice--;
    for (const p of board.personal)
      if (p?.[key + "Notice"]) p[key + "Notice"]--;
  }
}
