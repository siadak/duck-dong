import {
  W,
  H,
  WALL_WIDTH as w,
  BLOCK_HEIGHT as h,
  CLUSTER_GAP,
  SERVE_GAP,
  EDGE_GAP,
  GOAL_GAP,
  WALL_WARN,
  BRICKS,
} from "./config.js";
const shapes = [
  [
    [0, 0],
    [0, 1],
    [0, 2],
  ],
  [
    [0, 0],
    [1, 0],
    [2, 0],
  ],
  [
    [0, 0],
    [0, 1],
    [1, 1],
  ],
  [
    [0.5, 0],
    [0, 1],
    [1, 1],
  ],
];
export const distance = (b, x, y) =>
  Math.hypot(
    Math.max(0, Math.abs(b.x - x) - w / 2),
    Math.max(0, Math.abs(b.y - y) - h / 2),
  );
export function obstacles(random = Math.random, height = H) {
  const blocks = [];
  for (const side of [0, 1]) {
    for (let group = 0; group < 3; group++) {
      const shape = shapes[Math.floor(random() * 4)];
      for (let i = 0; ; i++) {
        const dx = (Math.max(...shape.map((v) => v[0])) + 1) * w,
          dy = (Math.max(...shape.map((v) => v[1])) + 1) * h;
        const x =
          GOAL_GAP +
          (((W / 2 - GOAL_GAP - dx) * (random() + i * 0.618)) %
            (W / 2 - GOAL_GAP - dx));
        const y =
          EDGE_GAP + ((random() + i * 0.37) % 1) * (height - 2 * EDGE_GAP - dy);
        const cluster = shape.map(([u, v]) => ({
          x: side ? W - x - (u + 0.5) * w : x + (u + 0.5) * w,
          y: y + (v + 0.5) * h,
        }));
        if (
          cluster.some(
            (b) =>
              distance(b, W / 2, height / 2) < SERVE_GAP ||
              blocks.some(
                (a) =>
                  Math.hypot(
                    Math.max(0, Math.abs(a.x - b.x) - w),
                    Math.max(0, Math.abs(a.y - b.y) - h),
                  ) < CLUSTER_GAP,
              ),
          )
        )
          continue;
        blocks.push(...cluster);
        break;
      }
    }
  }
  return { warn: WALL_WARN, blocks };
}
export function nextObstacle(s, random = Math.random) {
  const clusters = s.clustersNext ?? random() < 0.5;
  s.clustersNext = !clusters;
  return clusters
    ? obstacles(random, s.height)
    : {
        warn: WALL_WARN,
        height: s.height,
        bricks: Array(Math.round((s.height || H) / h)).fill(1),
      };
}
export function bounceBlock(b, wall, r, damage) {
  const index = wall.blocks.findIndex((a) => distance(a, b.x, b.y) <= r);
  if (index < 0) return false;
  const a = wall.blocks[index],
    dx = b.x - a.x,
    dy = b.y - a.y;
  if (Math.abs(dx) - w / 2 >= Math.abs(dy) - h / 2) {
    b.x = a.x + Math.sign(dx || -b.vx) * (w / 2 + r + 0.001);
    b.vx = -b.vx;
  } else {
    b.y = a.y + Math.sign(dy || -b.vy) * (h / 2 + r + 0.001);
    b.vy = -b.vy;
  }
  b.fire = false;
  if (damage) wall.blocks.splice(index, 1);
  return true;
}
