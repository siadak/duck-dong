export const hats = [
  ["Brak"],
  ["Okulary słoneczne", 4, 5, "###########/.#w##..###./..##...##.."],
  ["Okulary kujona", 4, 5, ".####..####/#w..####..#/.####..####"],
  [
    "Czapka z daszkiem",
    4,
    -1,
    "..rrrrr.../.rrrrrrr../rrrwrrrrr./rrrrrrrrrrrrr",
  ],
  ["Cylinder", 3, -4, "..######../..######../..######../..rrrrrr../##########"],
  ["Korona", 4, -2, "g...g...g/gg.ggg.gg/ggggggggg/ggrgggrgg/ggggggggg"],
  [
    "Kask",
    3,
    -1,
    "...bbbb.../.bbwwbbbb./bbbwwbbbbbb/bbbbbbbbbbb/bb......./bb.......",
  ],
  [
    "Opaska ninja",
    0,
    3,
    "...rrrrrrrrrr/r..rrrrrrrrrr/.rrr........./rr...........",
  ],
  [
    "Kapelusz kowbojski",
    1,
    -2,
    "....oo.oo...../...ooooooo..../...o#####o..../o.oooooooooo.o/.oooooooooooo.",
  ],
  [
    "Słuchawki",
    2,
    0,
    "...######../.##......##/#.........#/#.........#/bbb.......b/bwb.......b/bbb.......b",
  ],
  ["Wąsy", 7, 8, "..##.##../.#######./##.....##"],
  [
    "Szalik kibica",
    2,
    9,
    "rrwwrrwwrrww/rrwwrrwwrrww/.......rrw../.......wwr../.......rrw../.......www..",
  ],
];

const orcOffsets = {
  1: [-2, -2],
  2: [-3, -2],
  4: [-1, -1],
  7: [0, -2],
  9: [0, -2],
  10: [-1, -1],
  11: [-1, 0],
};
export function positionedHat(duck, id) {
  const hat = hats[id] ?? hats[0];
  if (duck !== 15 || !hat[3]) return hat;
  const [name, x, y, art] = hat;
  const [dx, dy] = orcOffsets[id] ?? [-1, -2];
  return [name, x + dx, y + dy, art];
}
