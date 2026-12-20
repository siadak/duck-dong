import { W, SWAP_HOLD } from "../config.js";
import { target } from "../physics.js";
export function swapTarget(s, p) {
  const dir = p.side ? -1 : 1;
  const ball = s.balls
    .filter((b) => !b.fake && !b.gone && b.vx * dir > 0)
    .sort((a, b) => dir * (b.x - a.x))[0];
  const y = ball?.y ?? s.height / 2;
  const rival = s.paddles
    .filter((q) => q.side !== p.side && !q.absent)
    .sort((a, b) => Math.abs(a.y - y) - Math.abs(b.y - y))[0];
  return { rival, ball };
}
export default {
  id: "swap",
  name: "Zamiana",
  instant: true,
  description:
    "Zamieniasz z rywalem wysokość i głębokość w strefie. Oboje stoicie przez 200 ms.",
  sprite: "....#../.....#./#######/.....#./.#...../#######/.#.....".split("/"),
  apply(b, speed, p, s, emit) {
    const { rival: q } = swapTarget(s, p);
    if (!q) return false;
    const moves = [p, q].map((v, i) => {
      const other = i ? p : q;
      return {
        slot: v.slot,
        from: { x: v.x, y: v.y },
        ...target(v, { x: W - other.x, y: other.y }),
        swapId: (v.swapId ?? 0) + 1,
      };
    });
    for (const { slot, x, y, swapId } of moves)
      Object.assign(s.paddles[slot], {
        x,
        y,
        swapId,
        hold: SWAP_HOLD,
        vx: 0,
        vy: 0,
        dash: 0,
        dashHit: 0,
      });
    p.swapped = true;
    emit?.("swap", { moves, owner: p.slot });
  },
};
