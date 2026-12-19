import { skills } from "../shared/skills.js";
import { HZ } from "../shared/config.js";
const symbols = [
  "..##.../.####../#.#..#./######./#....#./#....#./.####..",
  "...#.../..###../#######/.#####./..###../.##.##./.#...#.",
  "...#.../..##.../.##..../######./...##../..##.../.#.....",
  "..###../..###../#######/#######/..###../..###../.......",
  "..###../.#...#./#..#..#/#..##.#/#.....#/.#...#./..###..",
  "###.###/###.###/......./#.###.#/#.###.#/......./###.###",
];
export function pixel(rows) {
  const el = document.createElement("canvas");
  el.width = rows[0].length;
  el.height = rows.length;
  const ctx = el.getContext("2d");
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === ".") return;
      ctx.fillStyle = ch === "*" ? "white" : ch === "+" ? "#625889" : "#ffdb58";
      ctx.fillRect(x, y, 1, 1);
    }),
  );
  return el;
}
export function duration(b) {
  if (b.duration === null)
    return (
      { flight: "jeden przelot", rally: "do punktu" }[b.scope] ?? "jedno użycie"
    );
  return b.duration ? b.duration / HZ + " s" : "natychmiast";
}
export function guide(data) {
  const box = document.querySelector("#guide");
  let i = 0;
  function section(title, entries) {
    const h = document.createElement("h3");
    h.append(pixel(symbols[i++].split("/")), title);
    box.append(h);
    for (const entry of entries) {
      const row = document.createElement("div"),
        name = document.createElement("strong");
      if (entry.sprite) name.append(pixel(entry.sprite));
      name.append(entry.name ?? entry[0]);
      if (entry.target && entry.duration !== undefined)
        name.append(
          " · " +
            (entry.target === "ja" ? "Ty" : "Rywal") +
            " · " +
            duration(entry),
        );
      row.append(name, entry.description ?? entry[1]);
      box.append(row);
    }
  }
  section("Sterowanie", [
    ["Mysz", "Kliknij planszę, potem poruszaj paletką w swojej strefie."],
    [
      "LPM",
      "Zbierz skill piłką, aby odblokować trzy uderzenia. Puszczenie LPM zwalnia piłkę z Kleju także bez skilla.",
    ],
    ["PPM", "Kliknij, aby wykonać dash do środka."],
    [
      "Spacja",
      "Przy pełnym pasku uruchom ulti. Gigant, Magnes i Huragan działają od razu. Pozostałe wymagają odbicia w ciągu 3 s.",
    ],
    ["Esc", "Zwolnij mysz, w meczu z botem włączysz też pauzę."],
  ]);
  section("Uderzenia i pasek", [
    [
      "Skille",
      "Co 25–40 s pojawia się skill na 15 s. Ostatni odbijający otrzymuje 3 użycia zamiast poprzednich. Tylko udane uderzenie zużywa skill.",
    ],
    ...Object.values(skills),
    [
      "Dash",
      "Do 140 jednostek w 120 ms. Traf w trakcie lub do 80 ms później, aby uderzyć ×1,7. Łączy się ze smashem. Odnowienie trwa 1,5 s.",
    ],
    [
      "Pasek",
      "Środek daje 2,5%, im bliżej krawędzi, tym więcej, do 7,5%. Po stracie punktu dostajesz 5%.",
    ],
    [
      "Gwiazdki",
      "Traf piłką, aby dostać 12,5% jako ostatni odbijający. Gwiazdy znikają po 12 s.",
    ],
  ]);
  section("Ulti meczu", [
    [
      "Bany",
      "Gospodarz i rywal banują po jednym ulti. Po 20 s serwer banuje losowo. Z pozostałych losuje wspólne ulti.",
    ],
    ...data.specials,
  ]);
  section("Bonusy", [
    [
      "Pula",
      "Wszystkie, losowe cztery albo wyłączone. Skille i gwiazdki pojawiają się zawsze.",
    ],
    ...data.bonuses,
  ]);
  section("Rundy specjalne", data.rounds);
  section("Ściana z cegieł", [
    [
      "Co 3 punkty",
      "Po sekundzie migania ściana odbija piłkę do końca wymiany. Trafienie wybija cegłę, a na styku dwie. Celuj w otwory.",
    ],
  ]);
  for (const b of document.querySelectorAll(".help"))
    b.onclick = () => {
      box.showModal();
      box.scrollTop = 0;
    };
  return box;
}
