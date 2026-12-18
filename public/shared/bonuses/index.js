// Server imports the rules. Browsers receive only the display metadata on join.
import { readdirSync } from "node:fs";
export const bonuses = [];
for (const file of readdirSync(new URL(".", import.meta.url))) {
  if (file === "index.js" || !file.endsWith(".js")) continue;
  const { default: entry } = await import("./" + file);
  bonuses.push(entry);
}
export const registry = new Map(bonuses.map((def) => [def.id, def]));
export const icons = bonuses.map(({ id, target, sprite, duration }) => ({
  id,
  target,
  sprite,
  duration,
}));
