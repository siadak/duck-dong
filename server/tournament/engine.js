import { CUP } from "../../public/shared/config.js";
export const sides = (m) => [m.player1_id, m.player2_id];
export const done = (m) => ["done", "walkover"].includes(m.status);
const active = (t) => t.players.filter((p) => !p.removed);
export function sizes(n) {
  let g = Math.ceil(n / 4);
  if (n < 3 * g) g = Math.floor(n / 3);
  return Array.from(
    { length: g },
    (_, i) => Math.floor(n / g) + Number(i < n % g),
  );
}
const compare = (a, b) =>
  b.points - a.points || b.diff - a.diff || b.goals - a.goals;
export function standings(t, group) {
  const rows = active(t)
    .filter((p) => p.group === group)
    .map((p) => ({ ...p, points: 0, goals: 0, diff: 0 }));
  const meetings = new Map();
  for (const m of t.matches.filter(
    (m) => m.group === group && m.stage === "group",
  )) {
    const ids = sides(m);
    if (m.winner_id) meetings.set(ids.slice().sort().join(), m.winner_id);
    ids.forEach((id, i) => {
      const r = rows.find((p) => p.player_id === id);
      if (m.winner_id === id) r.points++;
      for (const score of m.games) {
        r.goals += score[i];
        r.diff += score[i] - score[1 - i];
      }
    });
  }
  // A cyclic head-to-head tie falls back to the original random draw.
  for (const p of rows)
    p.direct = rows.filter(
      (q) =>
        !compare(p, q) &&
        meetings.get([p.player_id, q.player_id].sort().join()) === p.player_id,
    ).length;
  return rows.sort(
    (a, b) => compare(a, b) || b.direct - a.direct || a.seed - b.seed,
  );
}
function match(t, stage, round, slot, a, b, group = null) {
  const index = t.matches.length + 1;
  const m = {
    id: t.id + "-" + index,
    tournament_id: t.id,
    room_code: t.code + index.toString(36).toUpperCase().padStart(2, "0"),
    stage,
    round,
    slot,
    group,
    player1_id: a ?? null,
    player2_id: b ?? null,
    series: stage === "final" ? t.final_series : t.series,
    wins1: 0,
    wins2: 0,
    games: [],
    status: "pending",
  };
  t.matches.push(m);
  return m;
}
function league(t, ids, group) {
  if (ids.length % 2) ids.push(null);
  for (let round = 1; round < ids.length; round++) {
    for (let i = 0; i < ids.length / 2; i++) {
      const a = ids[i],
        b = ids.at(-i - 1);
      if (a && b) match(t, "group", round, i, a, b, group);
    }
    ids.splice(1, 0, ids.pop());
  }
}
function bracket(t, pairs) {
  let round = 1,
    previous = [];
  while (pairs.length) {
    const stage = pairs.length === 1 ? "final" : "playoff";
    const current = pairs.map(([a, b], i) => match(t, stage, round, i, a, b));
    const bronze =
      previous.length === 2 ? match(t, "third_place", round, 1) : null;
    previous.forEach((m, i) => {
      m.next_match_id = current[i >> 1].id;
      m.next_slot = (i % 2) + 1;
      if (bronze) {
        m.loser_next_match_id = bronze.id;
        m.loser_next_slot = i + 1;
      }
    });
    previous = current;
    round++;
    pairs = Array.from({ length: Math.floor(current.length / 2) }, () => []);
  }
}
function qualify(t, tables) {
  const first = tables.map((r) => r[0]).sort(compare),
    seconds = tables.map((r) => r[1]);
  const g = first.length;
  if (g === 1) return bracket(t, [[first[0].player_id, seconds[0].player_id]]);
  const byes = 2 ** Math.ceil(Math.log2(2 * g)) - 2 * g;
  // A bye consumes a whole opening slot. Rank all group winners before runners-up.
  const seeded = [...first, ...seconds.slice().sort(compare)].slice(0, byes);
  const free = seeded.map((p) => [p.player_id, null]);
  const remaining = seconds.filter((p) => !seeded.includes(p));
  const contests = [];
  for (const p of first.slice(byes)) {
    const i = tables.findIndex((r) => r[0] === p);
    const rival = g % 2 && i >= g - 3 ? (i === g - 1 ? g - 3 : i + 1) : i ^ 1;
    const q = seconds[rival];
    remaining.splice(remaining.indexOf(q), 1);
    contests.push([p.player_id, q.player_id]);
  }
  while (remaining.length)
    contests.push(remaining.splice(0, 2).map((p) => p.player_id));
  // Mirror the seeds so that 1 and 2 start in opposite halves.
  const slots = [...free, ...contests];
  let order = [1, 2];
  while (order.length < slots.length)
    order = order.flatMap((i) => [i, order.length * 2 + 1 - i]);
  const ordered = order.map((i) => slots[i - 1]);
  bracket(t, ordered);
}
function tablesOf(t) {
  return [...new Set(active(t).map((p) => p.group))]
    .filter(Boolean)
    .map((g) => standings(t, g));
}
export function start(source, now, random) {
  const t = structuredClone(source),
    ps = active(t);
  if (t.status !== "registration" || ps.length < CUP.min || ps.length > CUP.max)
    throw Error("Potrzeba co najmniej 3 graczy");
  t.status = "running";
  t.started_at = now;
  for (let i = ps.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [ps[i], ps[j]] = [ps[j], ps[i]];
  }
  ps.forEach((p, i) => (p.seed = i + 1));
  if (t.format === "single_elim") {
    const ids = ps.map((p) => p.player_id),
      size = 2 ** Math.ceil(Math.log2(ids.length));
    let seeds = [1, 2];
    while (seeds.length < size)
      seeds = seeds.flatMap((i) => [i, 2 * seeds.length + 1 - i]);
    bracket(
      t,
      Array.from({ length: size / 2 }, (_, i) => [
        ids[seeds[i * 2] - 1],
        ids[seeds[i * 2 + 1] - 1],
      ]),
    );
  } else {
    t.format = ps.length <= 4 ? "round_robin" : "groups_elim";
    sizes(ps.length).forEach((n, i) => {
      const group = String.fromCharCode(65 + i);
      league(
        t,
        ps.splice(0, n).map((p) => {
          p.group = group;
          return p.player_id;
        }),
        group,
      );
    });
  }
  return progress(t, now);
}
function place(t) {
  const tables = tablesOf(t);
  const set = (id, n) => {
    if (id) t.players.find((p) => p.player_id === id).final_place = n;
  };
  if (t.format === "round_robin")
    tables[0].forEach((p, i) => set(p.player_id, i + 1));
  else {
    const rest = tables
      .flatMap((rows) => rows.slice(2).map((p, i) => ({ ...p, rank: i })))
      .sort(
        (a, b) =>
          a.rank - b.rank ||
          b.diff - a.diff ||
          b.goals - a.goals ||
          compare(a, b) ||
          a.seed - b.seed,
      );
    rest.forEach((p, i) => set(p.player_id, tables.length * 2 + i + 1));
    const last = t.matches.find((m) => m.stage === "final").round;
    for (const m of t.matches.filter((m) => m.stage !== "group")) {
      const rank =
        m.stage === "final" ? 1 : m.stage === "third_place" ? 3 : null;
      if (rank) set(m.winner_id, rank);
      for (const id of sides(m))
        if (id !== m.winner_id)
          set(id, rank ? rank + 1 : 2 ** (last - m.round) + 1);
    }
  }
}
function ready(m, now) {
  Object.assign(m, {
    status: "ready",
    ready_at: now,
    deadline: now + CUP.wait,
    extended: false,
  });
}
function progress(t, now) {
  const groups = t.matches.filter((m) => m.stage === "group" && !done(m));
  if (groups.length) {
    const round = Math.min(...groups.map((m) => m.round));
    for (const m of groups)
      if (m.round === round && m.status === "pending") ready(m, now);
    return t;
  }
  if (t.format === "groups_elim" && !t.matches.some((m) => m.stage === "final"))
    qualify(t, tablesOf(t));
  for (const m of t.matches.slice().sort((a, b) => a.round - b.round)) {
    if (m.status !== "pending") continue;
    const feeders = t.matches.filter(
      (q) => q.next_match_id === m.id || q.loser_next_match_id === m.id,
    );

    for (const q of feeders.filter(done)) {
      const loser = q.loser_next_match_id === m.id;
      m["player" + (loser ? q.loser_next_slot : q.next_slot) + "_id"] = loser
        ? q.winner_id
          ? sides(q).find((id) => id !== q.winner_id)
          : null
        : q.winner_id;
    }
    if (!feeders.every(done)) continue;
    if (sides(m).every(Boolean)) ready(m, now);
    else {
      m.status = "done";
      m.winner_id = sides(m).find(Boolean) ?? null;
    }
  }
  if (t.matches.every(done)) {
    t.status = "finished";
    t.finished_at = now;
    place(t);
  }
  return t;
}
export function update(source, id, action, now) {
  const t = structuredClone(source),
    m = t.matches.find((q) => q.id === id);
  if (!m || done(m) || m.status === "pending") throw Error("Nieaktywny mecz");
  if (action.type === "recover") {
    ready(m, now);
    return t;
  }
  if (action.type === "game") {
    if (m.status !== "live") throw Error("Gra nie trwa");
    m.games.push(action.score);
    const count = ++m["wins" + (1 + action.winner)];
    if (count * 2 <= Number(m.series.at(-1))) {
      ready(m, now + (action.forfeit ? 0 : CUP.intermission));
      return t;
    }
    m.status = "done";
    m.winner_id = sides(m)[action.winner];
  } else {
    if (m.status !== "ready" || now < m.ready_at) return t;
    const present = action.present;
    if (present.every(Boolean)) {
      m.status = "live";
      m.field = action.field;
      return t;
    }
    if (now < m.deadline) return t;
    if (!present.some(Boolean) && !m.extended) {
      m.deadline = now + CUP.wait;
      m.extended = true;
      return t;
    }
    m.winner_id = sides(m).find((_, i) => present[i]) ?? null;
    m.status = "walkover";
  }
  return progress(t, now);
}
