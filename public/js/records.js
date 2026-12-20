import { api, player, trainingReport } from "./account.js";
import { portrait } from "./avatar.js";
import { HZ, BOT } from "../shared/config.js";
function hours(ticks) {
  const min = Math.floor(ticks / HZ / 60);
  return Math.floor(min / 60) + " godz. " + (min % 60) + " min";
}
export const delta = (n) => (n > 0 ? "+" + n : String(n));
export async function records(kind, mode = "classic") {
  const doubles = mode === "doubles";
  const tabs = document.querySelector("#recordTabs");
  tabs.hidden = !["ranking", "history", "best", "statistics"].includes(kind);
  tabs.replaceChildren(
    ...Object.entries(modes).map(([id, [name]]) => {
      const b = document.createElement("button");
      b.textContent = name;
      b.classList.toggle("alt", id !== mode);
      b.onclick = () => records(kind, id);
      return b;
    }),
  );
  const request = Symbol();
  tabs.request = request;
  const ranking = kind === "ranking";
  const panel = document.querySelector("#records"),
    box = panel.querySelector("div");
  panel.hidden = false;
  panel.querySelector("h2").textContent = {
    ranking: "Ranking",
    history: "Historia",
    statistics: "Statystyki",
    best: "Rekordy",
  }[kind];
  box.textContent = "Ładowanie…";
  try {
    if (kind === "statistics" && mode !== "classic") {
      const table = document.createElement("table");
      function row(values) {
        const tr = table.insertRow();
        for (const v of values) tr.insertCell().textContent = v;
      }
      if (doubles) {
        const d = await api("/double-stats");
        if (request !== tabs.request) return;
        row(["Debel", "Mecze · " + d.matches]);
        row(["Wygrane", d.wins]);
        row(["Najlepszy partner", d.partner]);
        row(["Gole z ulti", d.goals]);
      } else if (mode === "king") {
        const k = await api("/king-stats");
        if (request !== tabs.request) return;
        row(["Król · mecze", k.wins + k.losses]);
        row(["Wygrane / przegrane", k.wins + " / " + k.losses]);
        row(["Najdłuższa wymiana", k.longest]);
        row(["Maks. prędkość", k.speed + " km/h"]);
        row(["Elo Króla", k.elo]);
      } else {
        const solo = await trainingReport();
        if (request !== tabs.request) return;
        row(["Trening · rekord", solo.best]);
        row(["Próby", solo.attempts]);
        row(["Maks. prędkość", solo.speed + " km/h"]);
      }
      return box.replaceChildren(table);
    }
    if (mode === "king") {
      const history = kind === "history";
      const rows = await api(
        history
          ? "/king-history"
          : kind === "best"
            ? "/king-records"
            : "/kings",
      );
      if (request !== tabs.request) return;
      const table = document.createElement("table");
      function line(values, own = false) {
        const tr = table.insertRow();
        if (own) tr.className = "own";
        for (const v of values) tr.insertCell().append(v);
      }
      if (kind === "best") {
        line(["#", "Wymiana", "Odbicia", "Maks. prędkość", "km/h"]);
        const n = Math.max(rows.longest.length, rows.speed.length);
        for (let i = 0; i < n; i++) {
          const a = rows.longest[i],
            b = rows.speed[i];
          line([
            i + 1,
            a?.nick ?? "—",
            a?.value ?? "—",
            b?.nick ?? "—",
            b?.value ?? "—",
          ]);
        }
        if (!n) line(["Brak rekordów"]);
        return box.replaceChildren(table);
      }
      if (history) {
        line(["Data", "Rywal", "Wynik", "Seria", "Elo"]);
        for (const r of rows) {
          const me = r.participants.findIndex((p) => p.id === player.id);
          line([
            new Date(r.created_at).toLocaleDateString("pl-PL"),
            r.participants[1 - me].nick,
            r.score[me] +
              " : " +
              r.score[1 - me] +
              (r.settings.forfeit ? " WO" : ""),
            r.settings.stats.longest,
            r.change == null ? "—" : delta(me ? -r.change : r.change),
          ]);
        }
      } else {
        line(["#", "", "Gracz", "Elo", "W/L", "Odbicia"]);
        rows.forEach((r, i) => {
          const p = r.players[0];
          line(
            [
              i + 1,
              portrait(p.avatar),
              p.nick,
              r.elo,
              r.wins + "/" + r.losses,
              r.longest,
            ],
            p.id === player.id,
          );
        });
      }
      if (!rows.length) line(["Brak meczów"]);
      return box.replaceChildren(table);
    }
    if (mode === "training") {
      const data = await trainingReport();
      if (request !== tabs.request) return;
      const table = document.createElement("table");
      function line(values, own = false) {
        const tr = table.insertRow();
        if (own) tr.className = "own";
        for (const v of values) tr.insertCell().textContent = v;
      }
      if (kind === "history") {
        line(["Data", "Odbicia", "km/h"]);
        for (const r of data.history)
          line([new Date(r.date).toLocaleString("pl-PL"), r.score, r.speed]);
      } else {
        line(["#", "Gracz", "Odbicia"]);
        for (const r of kind === "best" ? data.rows.slice(0, 10) : data.rows)
          line([r.rank, r.nick, r.score], r.own);
      }
      if (table.rows.length === 1) line(["Brak prób"]);
      return box.replaceChildren(table);
    }
    const rows = await api(
      "/" + (doubles ? (kind !== "history" ? "pairs" : "doubles") : kind),
    );
    if (request !== tabs.request) return;
    if (rows.length === 0) {
      box.textContent = ranking
        ? "Brak graczy"
        : "Nie masz jeszcze rozegranych meczów.";
      return;
    }
    const table = document.createElement("table");
    function row(values, own = false) {
      const tr = table.insertRow();
      if (own) tr.className = "own";
      for (const value of values) tr.insertCell().append(value);
    }
    if (doubles) {
      if (kind !== "history") {
        row(["#", "", "Gracz", "", "Partner", "Elo", "W", "L"]);
        rows.slice(0, ranking ? rows.length : 10).forEach((r, i) =>
          row(
            [
              i + 1,
              ...r.players.flatMap((p) => [portrait(p.avatar), p.nick]),
              r.elo,
              r.wins,
              r.losses,
            ],
            r.players.some((p) => p.id === player.id),
          ),
        );
      } else {
        row(["Data", "A", "B", "Wynik", "Rezultat", "Elo"]);
        for (const r of rows) {
          const team = r.participants.find((p) => p.id === player.id).team;
          row([
            new Date(r.created_at).toLocaleDateString("pl-PL"),
            ...[0, 1].map((t) =>
              r.participants
                .filter((p) => p.team === t)
                .map((p) => p.nick)
                .join(" + "),
            ),
            r.score.join(" : "),
            team === r.winner ? "Wygrana" : "Porażka",
            r.change == null ? "—" : delta(team ? -r.change : r.change),
          ]);
        }
      }
      return box.replaceChildren(table);
    }
    if (kind === "statistics") {
      const p = rows;
      row(["Wszystkie mecze", p.matches]);
      row(["Wygrane / przegrane", p.wins + " / " + (p.matches - p.wins)]);
      row([
        "Odsetek wygranych",
        Math.round((100 * p.wins) / (p.matches || 1)) + "%",
      ]);
      row(["Najdłuższa wymiana", p.longest]);
      row(["Najszybsza piłka", p.speed + " km/h"]);
      row(["Łączny czas gry", hours(p.totalTicks)]);
      row(["Gole z ulti", p.goals]);
      row(["Najdłuższy mecz", clock(p.seconds)]);
      row(["Seria wygranych · najlepsza / obecna", p.best + " / " + p.streak]);
      row(["Ulti w wygranych", p.favorite]);
      for (const [key, value] of Object.entries(p.bot))
        row(["Bot · " + BOT[key].name, value]);
      return box.replaceChildren(table);
    }
    if (kind === "best") {
      row(["Top 10", "", "Gracz", "Rekord", "Data"]);
      for (const [key, title] of Object.entries({
        speed: "Piłka · km/h",
        longest: "Odbicia",
        best: "Seria zwycięstw",
        goals: "Gole z ulti",
        totalTicks: "Łączny czas gry",
      })) {
        const heading = table.insertRow().insertCell();
        heading.colSpan = 5;
        heading.className = "own";
        heading.textContent =
          title + (rows[key].length ? "" : " · brak wyników");
        rows[key].forEach((r, i) =>
          row([
            i + 1,
            portrait(r.avatar),
            r.nick,
            key === "totalTicks" ? hours(r.value) : r.value,
            new Date(r.date).toLocaleDateString("pl-PL"),
          ]),
        );
      }
      return box.replaceChildren(table);
    }
    row(
      ranking
        ? ["#", "", "Gracz", "Elo", "Wygrane", "Porażki"]
        : ["Data", "", "Rywal", "Wynik", "Rezultat", "Elo"],
    );
    for (const r of rows) {
      if (ranking)
        row(
          [r.rank, portrait(r.avatar), r.nick, r.elo, r.wins, r.losses],
          r.id === player.id,
        );
      else
        row([
          new Date(r.created_at).toLocaleDateString("pl-PL"),
          portrait(r.avatar || { duck: 9, hat: 2 }),
          r.bot_level ? "Bot · " + BOT[r.bot_level].name : r.nick,
          r.mine + " : " + r.theirs,
          (r.win ? "Wygrana" : "Porażka") + (r.forfeit ? " (WO)" : ""),
          r.bot_level ? "—" : delta(r.change),
        ]);
    }
    box.replaceChildren(table);
  } catch (e) {
    box.textContent = e.message;
  }
}

function clock(n) {
  return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
}
export function summary(table, s) {
  table.hidden = false;
  table.replaceChildren();
  function row(name, values, best = false) {
    const tr = table.insertRow();
    tr.insertCell().textContent = name;
    for (const value of values) {
      const td = tr.insertCell();
      td.textContent = value;
      if (best && value > 0 && value === Math.max(...values))
        td.className = "own";
    }
  }
  row(
    clock(Math.round(s.stats.ticks / HZ)) + " · " + s.stats.longest + " odbić",
    s.names,
  );
  if (s.result?.change != null)
    row(
      "Elo",
      s.names.map((_, i) => delta(i % 2 ? -s.result.change : s.result.change)),
    );
  if (s.settings.mode === "king") {
    for (const key of ["speed", "dashes"])
      row(
        key === "speed" ? "Max km/h" : "Trafienia z dasha",
        s.stats.sides.map((p) => p[key]),
        true,
      );
    return;
  }
  for (const [key, name] of Object.entries({
    speed: "Max km/h",
    dashes: "Trafienia z dasha",
    ultis: "Użycia ulti",
    goals: "Gole z ulti",
    items: "Znajdźki",
    stars: "Gwiazdki",
    points: "Punkty specjalne",
  }))
    row(
      name,
      s.stats.sides.map((p) => p[key]),
      true,
    );
}
import { modes } from "./modes.js";
