import { FOG_TIME } from "../config.js";
export default {
  id: "fog",
  description: "Mgła zasłania połowę rywala.",
  name: "Mgła",
  target: "rywal",
  duration: FOG_TIME,
  scope: "player",
  sprite: [
    "..########..",
    ".#++++++++#.",
    "#+........+#",
    "#+..***...+#",
    "#+.**..**.+#",
    "#+........+#",
    "#+...***..+#",
    "#+.**..**.+#",
    "#+........+#",
    "#+.*****..+#",
    ".#++++++++#.",
    "..########..",
  ],
  apply({ s, p, b, e }) {
    e.previous = p.fog;
    p.fog = true;
  },
  remove({ s, p, b, e }) {
    if (e.previous === undefined) delete p.fog;
    else p.fog = e.previous;
  },
};
