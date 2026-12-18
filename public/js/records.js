import { api, player } from "./account.js";
import { portrait } from "./avatar.js";
import { BOT } from "../shared/config.js";
export const delta = (n) => (n > 0 ? "+" + n : String(n));
export async function records(kind) {
  const ranking = kind === "ranking";
  const panel = document.querySelector("#records"),
    box = panel.querySelector("div");
  panel.hidden = false;
  panel.querySelector("h2").textContent = ranking ? "Ranking" : "Historia";
  box.textContent = "Ładowanie…";
  try {
    const rows = await api("/" + kind);
    if (!rows.length) {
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
