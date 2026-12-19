import { FAST } from "../../public/shared/config.js";
export default {
  sprite: "#..#.../.#..#../..#..#./...#..#/..#..#./.#..#../#..#...".split("/"),
  id: "fast",
  name: "Hipertempo",
  description: "Serwis z 70% maksymalnej prędkości.",
  start(s) {
    s.balls[0].vx = Math.sign(s.balls[0].vx) * FAST;
  },
  end() {},
};
