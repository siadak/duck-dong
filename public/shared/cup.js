export function stageName(m) {
  return m.stage === "group"
    ? "Grupa " + m.group
    : m.stage === "final"
      ? "FINAŁ"
      : m.stage === "third_place"
        ? "Mecz o 3. miejsce"
        : m.loser_next_match_id
          ? "Półfinał"
          : "Runda " + m.round;
}
export const seriesLabel = (m) =>
  stageName(m) +
  " · " +
  m.series.toUpperCase() +
  " · gra " +
  (m.games.length + 1) +
  " · " +
  m.wins1 +
  ":" +
  m.wins2;
