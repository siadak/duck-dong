export function visibility(b, side, time) {
  if (time >= b.from && time < b.until)
    return side === b.hiddenFor ? "hidden" : "outline";
  return "normal";
}
