import { MAGNET_TIME } from "../config.js";
export default {
  id: "magnet",
  name: "Magnes",
  description:
    "Przez 3 s odpycha paletkę rywala od nadlatującej piłki (500 jedn./s).",
  sprite: "##...##/##...##/......./##...##/##...##/.#####./..###..".split("/"),
  instant: true,
  apply(b, incoming, p) {
    p.magnet = MAGNET_TIME;
  },
};
