import { rotate } from "../../public/shared/physics.js";
import { EXTRA_ANGLE } from "../../public/shared/config.js";
export default {
  id: "multi",
  name: "Multiball",
  description: "Trzy piłki. Pierwszy gol kończy rundę.",
  start(s) {
    for (const a of [-EXTRA_ANGLE, EXTRA_ANGLE]) {
      const b = { ...s.balls[0], id: ++s.nextId };
      rotate(b, a);
      s.balls.push(b);
    }
  },
  end() {},
};
