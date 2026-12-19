import { MAGNET_TIME } from "../config.js";
export default {
  id: "magnet",
  name: "Magnes",
  description: "Przez 3 s przyciąga nadlatujące piłki do środka paletki.",
  sprite: "##...##/##...##/......./##...##/##...##/.#####./..###..".split("/"),
  instant: true,
  apply(b, incoming, p) {
    p.magnet = MAGNET_TIME;
  },
};
