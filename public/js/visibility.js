export function visible(b, side) {
  return b.hiddenFor !== side || (side ? b.x < b.hideAt : b.x > b.hideAt);
}
export function fogged(paddles, side) {
  return Boolean(paddles[side]?.fog);
}
