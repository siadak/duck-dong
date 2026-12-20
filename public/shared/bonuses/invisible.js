import { INVISIBLE } from "../config.js";
export default {
  id: "invisible",
  name: "Niewidzialność",
  description:
    "Przeciwnicy nie widzą Twojej paletki przez 4 s. Widzą dym, poświatę całej strefy i pasek czasu. Bot nadal widzi paletkę.",
  target: "ja",
  duration: INVISIBLE,
  sprite:
    "....****..../..**++++**../.*++++++++*./*++**++**++*/*++**++**++*/*++++++++++*/*++++++++++*/*++++++++++*/*++++++++++*/*++*++++*++*/*+*.*++*.*+*/*....**....*".split(
      "/",
    ),
  apply(p) {
    p.invisible = true;
  },
  remove(p) {
    delete p.invisible;
  },
};
