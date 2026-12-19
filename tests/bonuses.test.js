import test from "node:test";
import assert from "node:assert/strict";
import { game, tick, playersConnected } from "../server/game.js";
import {
  grant,
  collect,
  advanceBonuses,
  endFlight,
} from "../server/bonuses.js";
import { bonuses, registry } from "../public/shared/bonuses/index.js";
import { move, fly } from "../public/shared/physics.js";
import { W, H, HZ, ZONE, ITEM_RADIUS } from "../public/shared/config.js";
function rally(settings) {
  const s = game({ rounds: false, ...settings });
  s.phase = "play";
  const [b] = s.balls;
  Object.assign(b, { last: 0, vx: 300 });
  return {
    s,
    b,
    p: s.paddles[0],
    q: s.paddles[1],
    step: (inputs = s.paddles) => tick(s, inputs, () => {}),
  };
}
test("15 bonusów z ikonami, poprawnym celem i odwracalnym działaniem", () => {
  assert.equal(registry.size, 15);
  for (const def of bonuses) {
    const { s, b, p, q } = rally();
    const before = structuredClone([s.paddles, s.balls]);
    assert.ok(def.name && def.id && ["ja", "rywal"].includes(def.target));
    assert.ok(def.duration === null || def.duration >= 0);
    assert.equal(def.sprite.length, 12);
    assert.ok(def.sprite.every((row) => row.length === 12));
    const ctx = { s, b, p: def.target === "ja" ? p : q, e: {} };
    def.apply(ctx);
    assert.notDeepEqual([s.paddles, s.balls], before, def.id);
    def.remove(ctx);
    assert.deepEqual([s.paddles, s.balls], before, def.id);
  }
});
test("zebranie przez ostatniego odbijającego i niezależne wygasanie", () => {
  const { s, b, p } = rally();
  s.items = [{ id: "long", x: b.x, y: b.y }];
  collect(s, b, () => {});
  assert.equal(p.length, 1.5);
  assert.equal(b.vx, 300);
  b.last = 1;
  advanceBonuses(s);
  grant(s, b, "short");
  for (let i = 1; i < 10 * HZ; i++) advanceBonuses(s);
  assert.ok(Math.abs(p.length - 0.65) < 1e-8);
  advanceBonuses(s);
  assert.ok(Math.abs(p.length - 1) < 1e-8);
});
test("spawn, limit i wyłączenie bonusów oraz ściany", () => {
  for (const enabled of [false, true]) {
    const { s, b, step } = rally({
      wall: enabled,
      bonuses: enabled ? "random" : "off",
    });
    s.phase = "waiting";
    playersConnected(s);
    s.phase = "play";
    assert.ok(s.spawn >= 8 * HZ && s.spawn <= 15 * HZ);
    for (let i = 0; i < 120 * HZ; i++) advanceBonuses(s);
    assert.ok(
      enabled ? s.items.length > 0 && s.items.length <= 2 : !s.items.length,
    );
    for (const item of s.items) {
      assert.ok(
        item.x >= ZONE + ITEM_RADIUS && item.x <= W - ZONE - ITEM_RADIUS,
      );
      assert.ok(Math.abs(item.x - W / 2) > ITEM_RADIUS);
    }
    s.score = [2, 0];
    b.x = W + 20;
    step();
    assert.equal(!!s.wall, enabled);
  }
});
test("multiball ±25 stopni, pierwszy gol kończy wymianę", () => {
  const { s, b, step } = rally();
  grant(s, b, "multi");
  assert.equal(s.balls.length, 3);
  assert.ok(
    Math.abs(Math.atan2(s.balls[2].vy, s.balls[2].vx) - (25 * Math.PI) / 180) <
      1e-9,
  );
  s.balls[1].x = -20;
  s.balls[2].x = W + 20;
  step();
  assert.deepEqual(s.score, [0, 1]);
  assert.equal(s.balls.length, 1);
  assert.equal(s.effects.length, 0);
});
test("odwrócenie, zamrożenie i spowolnienie tylko w stronę gracza", () => {
  const { s, b, q, step } = rally();
  grant(s, b, "reverse");
  move(q, { x: q.x, y: 100 }, 1);
  assert.equal(q.y, H - 100);
  grant(s, b, "freeze");
  move(q, { x: q.x, y: 300 }, 1);
  assert.equal(q.y, H - 100);
  for (let i = 0; i < HZ; i++) advanceBonuses(s);
  assert.ok(!q.frozen);
  grant(s, b, "slow");
  step();
  assert.ok(Math.abs(b.x - W / 2 - 5) < 1e-7);
  b.vx = -300;
  step();
  assert.ok(Math.abs(b.x - W / 2 - 1.5) < 1e-7);
});
test("tarcza działa raz, ładowarka ma limit", () => {
  const { s, b, p, step } = rally();
  grant(s, b, "shield");
  Object.assign(b, { x: 6, y: 80, vx: -300 });
  step();
  assert.ok(b.vx > 0 && !p.shield);
  p.meter = 0;
  grant(s, b, "charger");
  assert.equal(p.meter, 25);
  p.meter = 90;
  grant(s, b, "charger");
  assert.equal(p.meter, 100);
});
test("Klej bez skilla reaguje na puszczenie LPM także po kliknięciu po odbiciu", () => {
  for (const pressedAtHit of [true, false]) {
    const { s, b, p, q, step } = rally();
    grant(s, b, "glue");
    Object.assign(b, { x: p.x + 9, vx: -300 });
    const input = (charging) => step([{ ...p, charging }, q]);
    input(pressedAtHit);
    assert.equal(b.held, 0);
    if (!pressedAtHit) input(true);
    assert.equal(b.held, 0);
    input(false);
    assert.equal(b.held, undefined);
    assert.ok(b.vx > 0);
    assert.equal(p.charge, 0);
  }
});
test("klej puszcza po zwolnieniu przycisku lub automatycznie", () => {
  for (const release of [false, true]) {
    const { s, b, p, q, step } = rally();
    if (release) {
      p.skill = "curve";
      p.uses = 3;
    }
    grant(s, b, "glue");
    Object.assign(b, { x: p.x + 9, vx: -300 });
    step([{ ...p, charging: true }, q]);
    assert.equal(b.held, 0);
    assert.ok(!p.glue);
    for (let i = 0; i < (release ? 1 : 2 * HZ + 1); i++)
      step([{ ...p, charging: !release }, q]);
    assert.equal(b.held, undefined);
    assert.ok(b.vx > 0);
  }
});
test("kaczka, niewidzialność, mgła i rozmiar", () => {
  const { s, b, q } = rally();
  for (const id of ["duck", "hide", "fog", "big"]) grant(s, b, id);
  assert.equal(b.hiddenFor, 1);
  assert.equal(b.hideAt, (b.x + q.x) / 2);
  assert.ok(q.fog);
  assert.equal(b.radius, 10);
  fly(b, 0.25);
  assert.ok(b.vy < 0);
  fly(b, 0.25);
  assert.ok(b.vy > 0);
  endFlight(s, b);
  assert.equal(b.duck, undefined);
  assert.equal(b.hiddenFor, undefined);
  assert.ok(q.fog);
  assert.equal(b.radius, 10);
});
test("rozmiar piłki trwa 10 sekund gry, rewanż zeruje efekty i zachowuje ustawienia", () => {
  const { s, b, step } = rally({ wall: false });
  grant(s, b, "big");
  b.x = W + 30;
  step();
  assert.equal(s.balls[0].radius, 10);
  const fresh = game(s.settings);
  assert.deepEqual(fresh.settings, s.settings);
  assert.equal(fresh.effects.length, 0);
  assert.equal(fresh.balls[0].radius, undefined);
  for (let i = 1; i < 10 * HZ; i++) advanceBonuses(s);
  assert.equal(s.balls[0].radius, undefined);
});
import { visible, fogged } from "../public/js/visibility.js";
test("mgła i zniknięcie piłki tylko na ekranie przeciwnika, po połowie lotu", () => {
  for (const side of [0, 1]) {
    const { s, b } = rally();
    b.last = side;
    grant(s, b, "fog");
    grant(s, b, "hide");
    assert.ok(!fogged(s.paddles, side) && fogged(s.paddles, 1 - side));
    assert.ok(visible(b, 1 - side));
    b.x = b.hideAt;
    assert.ok(visible(b, side) && !visible(b, 1 - side));
    endFlight(s, b);
    assert.ok(visible(b, 1 - side));
  }
});
import { collect as pickup } from "../server/bonuses.js";
test("komunikat o zamrożeniu wskazuje rywala i zawiera opis", () => {
  const s = game(),
    b = { x: 300, y: 200, last: 0 };
  s.items = [{ ...b, id: "freeze" }];
  const events = [];
  pickup(s, b, (type, e) => events.push({ type, ...e }));
  assert.equal(events[0].side, 1);
  assert.equal(events[0].description, registry.get("freeze").description);
});
