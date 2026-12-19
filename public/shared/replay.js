import {
  HZ,
  REPLAY_MS,
  FREEZE_MS,
  SLOW,
  MIN_CLIP,
  MAX_CLIP,
} from "./config.js";
export function replayPlan(end, rally, hits = []) {
  const start = Math.max(
    end - rally,
    end - (REPLAY_MS * HZ) / 1000,
    hits.at(-2)?.time ?? 0,
  );
  const duration = Math.min(
    MAX_CLIP,
    Math.max(MIN_CLIP, ((end - start) * 1000) / HZ / SLOW),
  );
  return {
    start,
    end,
    duration,
    hits: hits.slice(-2).filter((h) => h.time >= start),
    ticks: Math.ceil(((duration + FREEZE_MS) * HZ) / 1000),
  };
}
// Preserve slow motion on the outside quarters, compress the middle half.
export function replayTime({ start, end, duration }, elapsed) {
  const t = Math.max(0, Math.min(duration, elapsed)),
    span = end - start,
    rate = (SLOW * HZ) / 1000;
  if (span <= duration * rate) return start + (span * t) / duration;
  const edge = span / 4 / rate;
  if (t < edge) return start + t * rate;
  if (t > duration - edge) return end - (duration - t) * rate;
  return start + span / 4 + ((span / 2) * (t - edge)) / (duration - 2 * edge);
}
