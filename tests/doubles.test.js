import test from "node:test";
import assert from "node:assert/strict";
import { game, tick, onHit } from "../server/game.js";
import { pick, begin, advanceDraft } from "../server/draft.js";
import {
  seat,
  ready,
  botSeat,
  expireSeat,
  restoreSeat,
  canGiveUp,
} from "../server/lobby.js";
import { forfeit } from "../server/results.js";
import { grant, collect } from "../server/bonuses.js";
import { simulate } from "../public/shared/physics.js";
import { HZ, STAR_METER } from "../public/shared/config.js";
const doubles = () => game({ mode: "doubles" });
const room = () => ({
  players: Array.from({ length: 4 }, (_, i) => ({
    online: true,
    role: i ? "member" : "owner",
  })),
  viewers: new Set(),
  state: doubles(),
});
test("cztery miejsca, role, boty i gotowość", () => {
  const r = room(),
    [a, b, c, d] = r.players;
  assert.ok(seat(r, d, -1));
  assert.ok(!botSeat(r, b, 3, "easy"));
  assert.ok(botSeat(r, a, 3, "hard"));
  assert.ok(botSeat(r, a, 3, null));
  assert.ok(seat(r, d, 3));
  for (const p of [a, b, c]) ready(r, p);
  assert.equal(r.state.phase, "waiting");
  ready(r, d);
  assert.equal(r.state.phase, "draft");
  const s = r.state;
  assert.ok(pick(s, 2, "super"));
  assert.ok(!pick(s, 0, "rewind"));
  assert.ok(pick(s, 3, "rewind"));
  assert.equal(new Set(s.paddles.map((p) => p.special)).size, 4);
  assert.ok(s.paddles.every((p) => !s.settings.draft.includes(p.special)));
});
test("bot banuje w 15 s, druga drużyna po 20 s", () => {
  const s = doubles();
  s.paddles[2].bot = true;
  begin(s);
  for (let i = 0; i < 15 * HZ - 1; i++) advanceDraft(s);
  assert.deepEqual(s.settings.draft, [null, null]);
  advanceDraft(s);
  assert.ok(s.settings.draft[0]);
  assert.equal(s.settings.draft[1], null);
  for (let i = 0; i < 5 * HZ; i++) advanceDraft(s);
  assert.equal(s.phase, "roulette");
});
test("przenikanie, jedno odbicie, pierwsza krawędź i remis", () => {
  for (const [x, y, slot] of [
    [41, 120, 2],
    [40, 100, 2],
    [40, 132, 0],
  ]) {
    const s = doubles();
    Object.assign(s.paddles[0], { y: 110 });
    Object.assign(s.paddles[2], { x, y });
    const b = s.balls[0];
    Object.assign(b, { x: 50, y: 100, vx: -500 });
    let hits = 0;
    simulate(
      s,
      structuredClone(s.paddles),
      1 / HZ,
      () => {},
      () => {
        hits++;
        return false;
      },
    );
    assert.equal(hits, 1);
    assert.equal(b.last, slot);
    assert.equal(s.paddles[2].y, y);
  }
});
test("gwiazda i znajdźka dla A2, zamrożenie obu B, podwójny pasek", () => {
  const s = doubles(),
    p = s.paddles[2],
    q = game().paddles[0],
    b = s.balls[0];
  b.last = 2;
  onHit({}, p, 100, s);
  onHit({}, q, 100, game());
  assert.equal(p.meter, 2 * q.meter);
  p.meter = 0;
  s.stars = [{ x: b.x, y: b.y }];
  collect(s, b, () => {});
  assert.equal(p.meter, 2 * STAR_METER);
  assert.equal(s.paddles[0].meter, 0);
  grant(s, b, "boost");
  assert.ok(s.effects.some((e) => e.side === 2));
  grant(s, b, "freeze");
  assert.deepEqual(
    s.paddles.map((p) => !!p.frozen),
    [false, true, false, true],
  );
});
test("po upływie pauzy gra 2 na 1, powrót w nowej wymianie, poddanie i walkower", () => {
  for (const action of ["return", "giveUp", "out"]) {
    const r = room(),
      s = r.state;
    s.phase = "play";
    r.players[2].online = false;
    expireSeat(r, 2);
    assert.ok(canGiveUp(s, 0));
    assert.ok(!canGiveUp(s, 1));
    if (action === "return") {
      r.players[2].online = true;
      restoreSeat(r, 2);
      assert.ok(s.paddles[2].absent);
      Object.assign(s.balls[0], { x: -7, vx: -500 });
      tick(s, structuredClone(s.paddles), () => {});
      assert.ok(!s.paddles[2].absent);
      continue;
    }
    if (action === "giveUp") forfeit(s, 0);
    else {
      r.players[0].online = false;
      expireSeat(r, 0);
    }
    assert.equal(s.winner, 1);
    assert.equal(s.phase, "over");
  }
});
import { runBot, makeBot } from "../server/bot.js";
test("trzy boty w meczu treningowym bronią obu bramek", () => {
  const s = doubles();
  s.phase = "play";
  for (const i of [1, 2, 3]) {
    const bot = makeBot("hard");
    bot.wait = 0;
    runBot(s, bot, () => {}, i);
    assert.ok(Number.isFinite(bot.input.y));
    assert.equal(bot.input.x, s.paddles[i].x);
  }
});
