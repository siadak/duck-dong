import { DEFENSE } from "../config.js";
export default {
  id: "defense",
  name: "Mur obronny",
  apply(b, incoming, p) {
    p.defense = DEFENSE;
  },
};
