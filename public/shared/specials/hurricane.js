import { WIND_TIME } from "../config.js";
export default {
  id: "hurricane",
  name: "Huragan",
  description: "Przez 4 s wiatr pcha wszystkie piłki w stronę rywala.",
  sprite: "....##./.....##/######./......./#######/.....##/...###.".split("/"),
  instant: true,
  apply(b, incoming, p) {
    p.hurricane = WIND_TIME;
  },
};
