// Server-side discovery. Each sibling module exports one special.
import { readdirSync } from "node:fs";
export const specials = new Map();
for (const file of readdirSync(new URL(".", import.meta.url))) {
  if (file === "index.js" || !file.endsWith(".js")) continue;
  const { default: entry } = await import("./" + file);
  specials.set(entry.id, entry);
}
