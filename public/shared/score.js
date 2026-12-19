export function wins(mine, theirs, { limit, advantage }) {
  return mine >= limit && mine - theirs >= (advantage ? 2 : 1);
}
export function matchPoints({ score, settings, round }) {
  const value = round?.id === "gold" ? 2 : 1;
  return score.map((n, i) => wins(n + value, score[1 - i], settings));
}
