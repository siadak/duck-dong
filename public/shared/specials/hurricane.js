import { WIND_TIME } from "../config.js";
export default {
  id: "hurricane",
  name: "Huragan",
  description: "Wiatr przez 4 s. Z inną mocą w kierunku wiatru do 220 km/h.",
  sprite: "....##./.....##/######./......./#######/.....##/...###.".split("/"),
  instant: true,
  apply(b, incoming, p) {
    p.hurricane = WIND_TIME;
  },
};
