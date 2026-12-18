import { INPUT_HISTORY_MS } from "../shared/config.js";
import { reconcile, syncPaddle } from "../shared/physics.js";

export class InputHistory {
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

  correct(predicted, actual, ack, now) {
    this.prune(now, ack);
    // A snapshot can arrive twice for the same input. Apply its error only once.
    if (ack <= this.lastAck) return syncPaddle(predicted, actual);
    this.lastAck = ack;
    return reconcile(predicted, actual, this.positions.get(ack));
  }
}
