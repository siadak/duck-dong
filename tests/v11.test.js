import { test } from "node:test";
import assert from "node:assert/strict";
import { game, tick, arm } from "../server/game.js";
import { FULL, HZ } from "../public/shared/config.js";
import { rememberBalls } from "../server/rewind.js";
test("cofanie przez odbicie i ścianę bez przywracania planszy", () => {
  const s = game(),
    b = s.balls[0],
    p = s.paddles[0];
  Object.assign(p, { meter: FULL, special: "rewind" });
  Object.assign(b, { x: 630, y: 20, vx: 100, vy: -200, last: 0, spin: 2 });
  assert.equal(arm(p, s), false);
  assert.equal(p.meter, FULL);
  s.items = [{ x: 700, y: 30 }];
  s.wall = { bricks: [1] };
  for (let i = 0; i < 150; i++) {
    if (i === 80) {
      s.items = [];
      s.wall = null;
    }
    rememberBalls(s);
    b.x++;
    if (i === 61) b.vy = 200;
    if (i === 70) {
      b.vx = -100;
      b.last = 1;
    }
  }
  arm(p, s);
  assert.deepEqual([b.x, b.vx, b.vy, b.last, b.spin], [690, 100, -200, 0, 2]);
  assert.equal(s.items.length, 0);
  assert.ok(!s.wall);
});
test("krótka piłka wraca do serwisu", () => {
  const s = game(),
    b = s.balls[0];
  b.vx = -100;
  rememberBalls(s);
  const x = b.x;
  b.x -= 25;
  arm(Object.assign(s.paddles[0], { special: "rewind", meter: FULL }), s);
  assert.equal(b.x, x);
  assert.equal(b.stop, 750);
});
import { nextObstacle, obstacles, distance } from "../public/shared/blocks.js";
import { wallBounce } from "../public/shared/physics.js";
import {
  W,
  H,
  WALL_WIDTH as w,
  BLOCK_HEIGHT as h,
} from "../public/shared/config.js";
test("500 losowań przeszkód i naprzemienność", () => {
  let n = 123;
  const rand = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 500; i++) {
    const { blocks } = obstacles(rand);
    assert.equal(blocks.length, 18);
    blocks.forEach(({ x, y }, k) => {
      assert.ok(
        (k < 9 ? x : W - x) >= 160 + w / 2 &&
          (k < 9 ? x : W - x) <= 400 - w / 2,
      );
      assert.ok(y >= 20 + h / 2 && y <= H - 20 - h / 2);
      assert.ok(distance({ x, y }, 400, 225) >= 40);
      for (const a of blocks.slice(0, k - (k % 3)))
        assert.ok(
          Math.hypot(
            Math.max(0, Math.abs(x - a.x) - w),
            Math.max(0, Math.abs(y - a.y) - h),
          ) >= 30,
        );
    });
  }
  const s = {};
  const wall = nextObstacle(s, () => 0);
  assert.ok(nextObstacle(s).bricks);
  assert.ok(nextObstacle(s).blocks);
  wall.warn = 0;
  const b = { ...wall.blocks[0], vx: 100 };
  b.x -= 5;
  assert.ok(wallBounce(b, b.x - 1, wall, true));
  assert.equal(wall.blocks.length, 17);
  assert.equal(b.vx, -100);
});
import { rematch, back } from "../server/lobby.js";
test("rewanż, reset banów i anulowanie", () => {
  const players = [{ online: true }, { online: true }],
    room = { state: game({ limit: 11 }), players, viewers: new Set() };
  Object.assign(room.state, { phase: "over", result: {} });
  assert.ok(!rematch(room, players[0]));
  back(room, players[0]);
  assert.ok(!rematch(room, players[1]));
  room.returning = false;
  rematch(room, players[0]);
  assert.ok(rematch(room, players[1]));
  assert.equal(room.state.settings.limit, 11);
  assert.deepEqual(room.state.settings.draft, [null, null]);
  assert.equal(room.state.phase, "draft");
});
import {
  create,
  openCups,
  codeType,
  repeatCup,
  invited,
} from "../server/tournament/registration.js";
test("wspólne kody, lista i kolejna edycja", () => {
  const p = { id: "p", nick: "P" },
    a = create(
      p,
      { name: "Liga", max_players: 4, series: "bo1", final_series: "bo3" },
      1,
    ),
    cups = new Map([[a.code, a]]);
  assert.equal(a.code.length, 4);
  assert.equal(openCups(cups)[0].owner, "P");
  a.status = "finished";
  assert.equal(openCups(cups).length, 0);
  a.players.push({ player_id: "x" }, { player_id: "y", removed: true });
  assert.ok(invited(a, "x"));
  assert.ok(!invited(a, "y"));
  assert.ok(!invited(a, "z"));
  const b = repeatCup(a, p, 2, cups);
  assert.deepEqual(b.players, []);
  assert.equal(b.previous, a.code);
  assert.equal(b.name, "Liga #2");
  assert.deepEqual(a.settings, b.settings);
  assert.notEqual(a.code, b.code);
  assert.equal(codeType(cups, new Set(), a.code), "cup");
  assert.equal(
    codeType(cups, new Set(["ABCD"]), "ABCD"),
    a.code === "ABCD" ? "cup" : "room",
  );
});
test("pełny mecz 1 na 1 z ziarnem 73", (t) => {
  let n = 73;
  t.mock.method(
    Math,
    "random",
    () => (n = (n * 16807) % 2147483647) / 2147483647,
  );
  const s = game({ limit: 5, wall: false, rounds: false, pickups: false });
  s.phase = "play";
  for (let i = 0; i < 5000 && s.phase !== "over"; i++)
    tick(
      s,
      s.paddles.map((p) => ({ x: p.x, y: Math.random() * 450 })),
      () => {},
    );
  assert.deepEqual(
    [s.score, s.stats.ticks, s.stats.longest],
    [[4, 5], 2852, 3],
  );
});
import { simulate, extrapolateBall } from "../public/shared/physics.js";
import { ULTRA_MAX } from "../public/shared/config.js";
test("bloczki przepuszczają paletkę i odbijają ULTRA na kliencie i serwerze, po punkcie znikają", () => {
  const s = game({ rounds: "off" }),
    p = s.paddles[0],
    b = s.balls[0];
  s.phase = "play";
  s.wall = {
    blocks: [
      { x: 200, y: 100 },
      { x: 200, y: 300 },
    ],
  };
  Object.assign(p, { x: 200, y: 300 });
  Object.assign(b, { x: 180, y: 100, vx: ULTRA_MAX });
  assert.ok(extrapolateBall(b, 16, s.paddles, s.wall).vx < 0);
  assert.equal(s.wall.blocks.length, 2);
  simulate(s, structuredClone(s.paddles), 1 / HZ, () => {});
  assert.ok(b.vx < 0);
  assert.equal(s.wall.blocks.length, 1);
  assert.equal(p.x, 200);
  b.x = -10;
  tick(s, s.paddles, () => {});
  assert.equal(s.wall, null);
});
