import { test } from "node:test";
import assert from "node:assert/strict";
import { game, tick, playersConnected } from "../server/game.js";
import { target, dash, move } from "../public/shared/physics.js";
import { KING_ZONE, THICK, MAX, GAIN, START } from "../public/shared/config.js";
function king() {
  const s = game({ mode: "king", limit: 5, advantage: true });
  playersConnected(s);
  assert.equal(s.phase, "start");
  assert.ok([0, 1].includes(s.turn));
  s.phase = "play";
  s.turn = 0;
  return s;
}
function step(s, x, y, vx) {
  Object.assign(s.balls[0], { x, y, vx, vy: 0, stop: 0 });
  tick(s, structuredClone(s.paddles), () => {});
}
test("Król — obie paletki po lewej i dash do granicy 40%", () => {
  const s = king();
  for (const p of s.paddles) {
    assert.equal(target(p, { x: 800, y: 200 }).x, KING_ZONE - THICK / 2);
    dash(p, p);
    move(p, { x: 320, y: 100 }, 0.2);
    assert.ok(p.x > 40 && p.x <= 317);
  }
});
test("Król — zmiana ruchu tylko na ścianie, obie paletki odbijają w prawo", () => {
  const s = king();
  const b = s.balls[0];
  assert.deepEqual([b.x, b.y, b.vx], [440, 225, -START]);
  for (const i of [0, 1]) {
    step(s, 49, s.paddles[i].y, -START);
    assert.equal(s.turn, i);
    assert.ok(s.waitingWall);
    assert.ok(Math.abs(Math.hypot(b.vx, b.vy) - START * GAIN) < 1e-6);
    assert.ok(Math.abs(Math.atan2(b.vy, b.vx)) >= Math.PI / 18 - 1e-10);
    step(s, 551, 225, 400);
    assert.equal(s.turn, 1 - i);
    assert.ok(!s.waitingWall);
    assert.ok(b.vx < 0);
  }
  assert.equal(s.wallHits, 2);
  assert.equal(s.stats.longest, 2);
});
for (const [reason, shot, x, y, vx, loser] of [
  ["Nie odbił", false, -4, 310, -400, 0],
  ["Aut za ścianą", true, 558, 40, 400, 0],
  ["Bez ściany", true, 49, 112, -400, 0],
  ["Bez ściany", true, -4, 100, -400, 0],
  ["Poza kolejką", false, 49, 337, -400, 1],
])
  test("Król — " + reason + " i serwis do przegrywającego przy x=" + x, () => {
    const s = king();
    s.waitingWall = shot;
    if (shot) s.balls[0].last = s.turn;
    step(s, x, y, vx);
    assert.equal(s.reason, reason);
    assert.equal(s.phase, "break");
    assert.equal(s.score[1 - loser], 1);
    assert.equal(s.turn, loser);
    assert.equal(s.balls[0].x, 440);
  });
test("Król — przewaga dwóch punktów i limit zwykłego uderzenia", () => {
  const s = king();
  s.score = [4, 4];
  step(s, 49, s.paddles[0].y, -MAX);
  assert.ok(Math.abs(Math.hypot(s.balls[0].vx, s.balls[0].vy) - MAX) < 1e-6);
  step(s, 558, 42, 500);
  assert.equal(s.phase, "break");
  s.phase = "play";
  step(s, -4, 120, -500);
  assert.equal(s.phase, "over");
  assert.equal(s.winner, 1);
});

test("Król — blokujący traci punkt przed ścianą", () => {
  const s = king();
  step(s, 49, s.paddles[0].y, -START);
  Object.assign(s.paddles[1], { x: 120, y: s.paddles[0].y });
  for (let i = 0; i < 20 && s.phase === "play"; i++)
    tick(s, structuredClone(s.paddles), () => {});
  assert.equal(s.reason, "Poza kolejką");
  assert.deepEqual(s.score, [1, 0]);
  assert.equal(s.turn, 1);
});

test("Król — ponowny kontakt po odłączeniu piłki obciąża strzelca", () => {
  const s = king();
  const y = s.paddles[0].y;
  step(s, 49, y, -START);
  step(s, 90, y, START);
  assert.ok(!s.balls[0].leaving);
  s.paddles[0].x = 105;
  step(s, 99, y, START);
  assert.equal(s.reason, "Bez ściany");
  assert.deepEqual(s.score, [0, 1]);
});

for (const vx of [START, -START])
  test("Król — kolejność kontaktów przy vx=" + vx, () => {
    const s = king();
    s.waitingWall = true;
    s.balls[0].last = 0;
    Object.assign(s.paddles[0], { x: 102, y: 225 });
    Object.assign(s.paddles[1], { x: 98, y: 225 });
    step(s, 100, 225, vx);
    assert.equal(s.reason, vx > 0 ? "Poza kolejką" : "Bez ściany");
    assert.deepEqual(s.score, vx > 0 ? [1, 0] : [0, 1]);
  });

test("Król — zwykła wymiana zmienia kolejkę dopiero na ścianie", () => {
  const s = king();
  Object.assign(s.paddles[0], { x: 180, y: 225 });
  step(s, 189, 225, -START);
  assert.equal(s.turn, 0);
  s.paddles[0].y = 100;
  s.paddles[1].y =
    225 + (2 * s.wall.x - 180 - s.paddles[1].x) * Math.tan(Math.PI / 18);
  for (let i = 0; i < 200 && s.stats.rally < 2 && s.phase === "play"; i++)
    tick(s, structuredClone(s.paddles), () => {});
  assert.equal(s.wallHits, 1);
  assert.equal(s.turn, 1);
  assert.equal(s.balls[0].last, 1);
  assert.equal(s.stats.rally, 2);
  assert.deepEqual(s.score, [0, 0]);
});

import { kingBoard, kingLeaders } from "../server/king-records.js";
import { musicMode } from "../public/js/music-mode.js";

test("Król — rekordy wymiany obu graczy, prędkość tylko strzelca", () => {
  const s = king();
  const players = [
    { id: "a", nick: "Ada" },
    { id: "b", nick: "Bob" },
  ];
  const rows = [
    { ...players[0], longest: 0, speed: 0 },
    { ...players[1], longest: 0, speed: 20 },
  ];
  const { personal, global } = (s.kingBoard = kingBoard(rows, players));
  assert.equal(global.speed.nick, "Bob");
  step(s, 49, s.paddles[0].y, -START);
  assert.equal(global.longest.value, 1);
  assert.equal(global.longest.nick, "Ada + Bob");
  assert.ok(personal.every((p) => p.longest === 1 && p.longestNotice > 0));
  assert.equal(personal[1].speed, 20);
  assert.equal(personal[0].speed, s.stats.sides[0].speed);
  assert.equal(global.speed.nick, "Ada");
  assert.ok(
    global.speed.notice && personal[0].speedNotice && global.longest.notice,
  );
  assert.equal(personal[1].speedNotice, undefined);
  step(s, 551, 225, 400);
  step(s, 49, s.paddles[1].y, -MAX);
  assert.equal(global.speed.nick, "Bob");
  assert.equal(global.speed.value, s.stats.sides[1].speed);
  assert.equal(global.longest.value, 2);
});
test("Król — gość bez rekordu, osobiste wyniki nie nadpisują wyższych ogólnych", () => {
  const s = king();
  const rows = [
    { id: "a", nick: "A", longest: 10, speed: 55 },
    { id: "b", nick: "B", longest: 3, speed: 130 },
  ];
  const { personal, global } = (s.kingBoard = kingBoard(rows, [
    { nick: "Gość" },
    { id: "c", nick: "C" },
  ]));
  assert.equal(personal[0], null);
  assert.equal(kingLeaders(rows, "speed")[0].id, "b");
  assert.equal(global.longest.nick, "A");
  step(s, 49, s.paddles[0].y, -MAX);
  assert.equal(global.speed.value, 130);
  assert.equal(global.speed.notice, undefined);
  assert.ok(personal[1].longestNotice);
  assert.equal(personal[1].speed, 0);
});
test("Muzyka Króla tylko przy odliczaniu, grze i przerwie, również w końcówce", () => {
  const mode = (phase, score = [0, 0], mode = "king") =>
    musicMode({ phase, score, settings: { mode, limit: 7 } });
  for (const phase of ["count", "play", "break"]) {
    assert.equal(mode(phase), "king");
    assert.equal(mode(phase, [5, 5]), "king-close");
    assert.equal(mode(phase, [5, 6]), "king-point");
    for (const other of ["classic", "training", "doubles"])
      assert.equal(mode(phase, [0, 0], other), "normal");
  }
  assert.equal(mode("waiting"), "lobby");
  assert.equal(mode("over"), "menu");
  assert.equal(mode("start"), "normal");
});

import { loadKingBoard } from "../server/king-records.js";
import { reflect, extrapolateBall } from "../public/shared/physics.js";

test("Król — start po 3 s bez rekordów, spóźniona odpowiedź jest ignorowana", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const s = game({ mode: "king" });
  playersConnected(s);
  const players = [
    { id: "a", nick: "Ada" },
    { id: "b", nick: "Bob" },
  ];
  const logs = [];
  let resolve;
  const db = {
    kingRecords: () =>
      new Promise((done) => {
        resolve = done;
      }),
  };
  const loaded = loadKingBoard(db, players, (_, e) => logs.push(e.code)).then(
    (board) => {
      s.kingBoard = board;
    },
  );
  t.mock.timers.tick(2999);
  await Promise.resolve();
  assert.equal(s.kingBoard, undefined);
  t.mock.timers.tick(1);
  await loaded;
  assert.deepEqual(logs, ["ETIMEDOUT"]);
  assert.equal(s.kingBoard, null);
  s.clicked = [true, true];
  tick(s, s.paddles, () => {});
  assert.equal(s.phase, "count");
  resolve([{ id: "a", nick: "Ada", longest: 100, speed: 130 }]);
  await new Promise((done) => setImmediate(done));
  assert.equal(s.kingBoard, null);
});

for (const burst of [false, true])
  test(
    "Król — limit zatrzymania i ekstrapolacja " +
      (burst ? "po dashu" : "przy 130 km/h"),
    () => {
      const s = king(),
        p = s.paddles[0];
      p.dashHit = burst ? 0.15 : 0;
      Object.assign(s.balls[0], { x: 49, y: p.y, vx: -MAX, vy: 0, stop: 0 });
      let atHit;
      tick(s, structuredClone(s.paddles), (type, b) => {
        if (type === "hit" || type === "dashHit") atHit = b.stop;
      });
      assert.equal(atHit, burst ? 60 : 40);
      const b = s.balls[0];
      assert.ok(b.stop > 0 && b.stop <= atHit);
      assert.equal(extrapolateBall(b, b.stop, s.paddles, s.wall).x, b.x);
      assert.ok(extrapolateBall(b, b.stop + 5, s.paddles, s.wall).x > b.x);
    },
  );
test("Klasyczny — zachowuje 120 ms przy MAX i 140 ms po zwykłym dashu", () => {
  const p = game().paddles[0],
    b = { vx: -MAX, vy: 0, y: p.y };
  reflect(b, p);
  assert.equal(b.stop, 120);
  p.dashHit = 0.15;
  b.vx = -START;
  reflect(b, p);
  assert.equal(b.stop, 140);
});
