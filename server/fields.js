import { fields } from "../public/shared/fields/index.js";
export const allIds = fields.map((f) => f.id);
export function recipients(value = process.env.UNLOCK_ALL_FIELDS_FOR || "") {
  return value
    .split(",")
    .map((s) => s.trim().normalize("NFC").toLowerCase())
    .filter(Boolean);
}
export function allowed(p, id) {
  return fields.some(
    (f) => f.id === id && (f.free || p.unlocked_fields?.includes(id)),
  );
}
export function selectField(
  players,
  viewers = [],
  cup = false,
  rng = Math.random,
) {
  const p = cup
    ? players[Math.floor(rng() * 2)]
    : ([...players, ...viewers].find((q) => q?.role === "owner") ?? players[0]);
  return p?.field ?? "classic";
}
export function rewardChoices(p) {
  if (!p?.id || p.free_field_claimed) return [];
  return fields
    .filter((f) => !f.free && f.id !== "bayern" && !allowed(p, f.id))
    .map((f) => f.id);
}
