export const duck = [
  ".....##..##.....",
  "......####......",
  "....########....",
  "...#wwwwwwww#...",
  "..#wwyyyyyyyy#..",
  "..#wyyyyyy##y#..",
  "..#yyyyyyy##y###",
  "..#yyyyyyyyoooo#",
  "...#yyyyyy#aaa#.",
  "##.#yyyyyyy###..",
  "#y##yyyyyyyy#...",
  "#yyywwwwyyyyy#..",
  ".#yyyyyysyyyy#..",
  ".#syyyysyyyys#..",
  "..#sssssssss#...",
  "...#########....",
];
export const colors = {
  "#": "#17112c",
  w: "#fff8b6",
  y: "#ffdb44",
  s: "#f7a52f",
  o: "#ff8737",
  a: "#dc583e",
};
export function sprite(c, x, y, size, side = 0) {
  duck.forEach((row, j) =>
    [...row].forEach((ch, i) => {
      if (ch === ".") return;
      c.fillStyle =
        side && ch === "y"
          ? "#50ecd7"
          : side && ch === "s"
            ? "#209ab2"
            : colors[ch];
      c.fillRect(x + (side ? 15 - i : i) * size, y + j * size, size, size);
    }),
  );
}
