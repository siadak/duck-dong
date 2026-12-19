export function visibility(b, side, time) {
  if (time >= b.from && time < b.until)
    return side === b.hiddenFor ? "hidden" : "outline";
  return "normal";
}
export const opacity = (p, viewer) =>
  !p.invisible || viewer < 0 ? 1 : viewer === p.side ? 0.45 : 0;
