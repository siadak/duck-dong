import { INPUT_HISTORY_MS } from "../shared/config.js";
import { reconcile, syncPaddle } from "../shared/physics.js";

export class InputHistory {
  error = 0;
  seq = 0;
  positions = new Map();
  lastAck = 0;

  record({ x, y }, now) {
    this.positions.set(++this.seq, { x, y, time: now });
    this.prune(now, 0);
    return this.seq;
  }

  prune(now, ack) {
    for (const [seq, entry] of this.positions) {
      if (seq >= ack && now - entry.time <= INPUT_HISTORY_MS) break;
      this.positions.delete(seq);
    }
  }

  correct(predicted, actual, ack, now, input) {
    this.prune(now, ack);
    // A snapshot can arrive twice for the same input. Apply its error only once.
    if (ack <= this.lastAck) return syncPaddle(predicted, actual);
    this.lastAck = ack;
    const past = this.positions.get(ack);
    this.error = past ? Math.hypot(actual.x - past.x, actual.y - past.y) : 0;
    // An ack confirms receipt, not arrival at the target. During free motion
    // the local speed limit already determines the path, even on lost frames.
    if (
      input &&
      past &&
      !actual.frozen &&
      !predicted.frozen &&
      !actual.dash &&
      !predicted.dash &&
      actual.length === predicted.length &&
      (past.x !== predicted.x ||
        past.y !== predicted.y ||
        actual.vx ||
        actual.vy)
    )
      return syncPaddle(predicted, actual);
    return reconcile(predicted, actual, past);
  }
}
import { SWAP_HOLD } from "../shared/config.js";
export function resetSwap(p, history, mouse, { x, y, swapId }) {
  history.positions.clear();
  history.lastAck = history.seq;
  history.error = 0;
  Object.assign(p, {
    x,
    y,
    swapId,
    hold: SWAP_HOLD,
    dash: 0,
    dashHit: 0,
    vx: 0,
    vy: 0,
  });
  mouse.reset({ x, y });
  return { x, y };
}
