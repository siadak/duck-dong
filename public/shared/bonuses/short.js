import { STANDARD, SHORT } from "../config.js";
export default {
  id: "short",
  name: "Krótka paletka",
  target: "rywal",
  duration: STANDARD,
  scope: "player",
  sprite: [
    "..########..",
    ".#++++++++#.",
    "#+...**...+#",
    "#+.******.+#",
    "#+..****..+#",
    "#+...**...+#",
    "#+...**...+#",
    "#+..****..+#",
    "#+.******.+#",
    "#+...**...+#",
    ".#++++++++#.",
    "..########..",
  ],
  apply({ s, p, b, e }) {
    p.length *= SHORT;
  },
  remove({ s, p, b, e }) {
    p.length /= SHORT;
  },
};
