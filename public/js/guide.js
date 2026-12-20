import { HZ } from "../shared/config.js";
const symbols = [
  "..###../###.###/#.###.#/.#####./...#.../...#.../..###..",
  "#######/#..#..#/#.###.#/#.#.#.#/#.###.#/#..#..#/#######",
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
    h.append(pixel(symbols[i++ % symbols.length].split("/")), title);
    box.append(h);
    for (const entry of entries) {
      const row = document.createElement("div"),
        name = document.createElement("strong");
      if (entry.sprite) name.append(pixel(entry.sprite));
      name.append(entry.name ?? entry[0]);
      if (entry.target && entry.duration !== undefined)
        name.append(
          " · " +
            (entry.target === "losowo"
              ? "Ty lub rywal"
              : entry.target === "ja"
                ? "Ty"
                : "Rywal") +
            " · " +
            duration(entry),
        );
      row.append(name, entry.description ?? entry[1]);
      box.append(row);
    }
  }
  section("Klasyczny", [
    [
      "1 na 1",
      "Wybierz GRAJ, potem Ze znajomym lub Z botem. Broń swojej bramki i odbijaj na stronę rywala.",
    ],
  ]);
  section("Debel", [
    [
      "2 na 2",
      "Obie pary bronią swoich bramek. Każda drużyna banuje jedno ulti, każdy gracz dostaje własną moc.",
    ],
  ]);
  section("Król", [
    [
      "Na zmianę",
      "Obaj po lewej. Pulsująca paletka z napisem RUCH odbiera piłkę. Traf w środkową połowę ściany. Po odbiciu od niej kolor piłki wskaże drugiego gracza. Piłka odchodzi od paletki pod kątem co najmniej 10°. Przy trafieniu środkiem kierunek wyznacza ruch paletki w pionie.",
    ],
    [
      "Utrata punktu",
      "Pudło to „Nie odbił”. Po strzale tracisz punkt za aut za ścianą lub ponowny kontakt przed ścianą („Bez ściany”). Jeśli rywal zablokuje strzał, to on traci punkt („Poza kolejką”). Przy dwóch kontaktach liczy się pierwsza paletka na torze piłki.",
    ],
    [
      "Serwis",
      "Po stracie punktu odbierasz serwis. Używaj dasha i podkrętu, bez ulti i bonusów. Elo Króla jest oddzielne.",
    ],
    [
      "Rekordy",
      "Wymiana liczy odbicia obu graczy. Przy wspólnym rekordzie panel pokazuje oba nicki. Prędkość należy do autora uderzenia. Panel AUT pokazuje rekordy na żywo. Po meczu serwer zapisuje wyniki zalogowanych graczy, również w grze z gościem.",
    ],
  ]);
  section("Trening", [
    [
      "Jedno życie",
      "Kliknij planszę. Odbijaj od pełnego muru na środku. Każde odbicie daje punkt i 6% prędkości do 999 km/h. Możesz używać dasha i podkręcać piłkę machnięciem.",
    ],
    [
      "Kąt odbicia",
      "Minimalny kąt to 10°. Przy trafieniu środkiem porusz paletką w górę lub w dół, żeby wybrać kierunek. Gdy kolejne odbicia nastąpią na tej samej wysokości paletki (różnica poniżej 1 jednostki), kąt zmieni się losowo o 4–8°.",
    ],
    [
      "Wyniki",
      "Po próbie naciśnij spację lub Enter. W rankingu liczy się najlepsza próba. Goście mają oddzielne wpisy na tym urządzeniu.",
    ],
  ]);
  section("Turnieje", [
    [
      "Konto",
      "Pierwszy raz? Zarejestruj się, podając nick i własny czterocyfrowy PIN. Masz profil? Wybierz Zaloguj się. Gość i telefon mogą oglądać.",
    ],
    [
      "Zapisy",
      "W Otwartych zapisach kliknij Dołącz lub wpisz kod w menu i wybierz Zapisz się. Po finale organizator może powtórzyć turniej i zaprosić uczestników. Organizator też zapisuje się osobno. Do startu potrzeba co najmniej 3 graczy. Przed startem możesz się wypisać.",
    ],
    [
      "Format",
      "3–4 graczy gra każdy z każdym. Od 5 osób z grupy wychodzą dwie najlepsze osoby. Organizator może wybrać pojedynczą eliminację. Przegrani półfinałów grają o brąz.",
    ],
    [
      "Tabela",
      "Wygrana seria daje punkt. Przy remisie liczą się bilans bramek, zdobyte bramki, bezpośrednie spotkanie i losowanie.",
    ],
    [
      "Serie",
      "BO1, BO3 i finałowe BO5 wymagają 1, 2 i 3 zwycięstw. Po każdej grze zmienia się Elo. Przerwa trwa 10 s. Bany i kliknięcie startowe wracają w każdej grze.",
    ],
    [
      "Graj",
      "Wejdź w 2 minuty. Jedyny obecny wygrywa serię. Gdy nie ma nikogo, po kolejnych 2 minutach obaj przegrywają. Rozłączenie w grze na 30 s kosztuje jedną grę.",
    ],
    [
      "Kibicowanie",
      "Kliknij Oglądaj przy trwającym meczu. Po serii wrócisz do tabel i czatu turnieju.",
    ],
  ]);
  section("Boiska", [
    [
      "Wybór",
      "Boisko wybierzesz w profilu. W pokoju decyduje właściciel, z botem gracz. W turnieju serwer losuje jeden z dwóch wyborów. Zmiana wyglądu nie wpływa na fizykę.",
    ],
    [
      "Efekty tła",
      "Wyłącz je w profilu, żeby zatrzymać animacje i wyciszyć efekty boiska po golu. Kłódka oznacza niedostępne boisko. Zakupy są wyłączone.",
    ],
    ...fields,
  ]);
  section("Sterowanie", [
    [
      "F",
      "Włącz lub wyłącz pełny ekran. Esc zwalnia mysz. Na urządzeniach bez precyzyjnego wskaźnika możesz kibicować z linku i pisać na czacie.",
    ],
    [
      "1–4",
      "Wyślij emotkę na 1,5 s nad paletką lub na ławce. Kolejna po 3 s. Emotki innych wyłączysz w profilu.",
    ],
    [
      "Przewaga",
      "Opcjonalnie po osiągnięciu limitu trzeba prowadzić dwoma punktami. Gramy bez górnej granicy. Złota piłka nadal daje dwa punkty.",
    ],
    [
      "Piłka meczowa",
      "Ramka wskazuje, kto może wygrać tę wymianę i cały mecz. Biała oznacza szansę obu graczy.",
    ],
    [
      "Powtórka",
      "Po golu z ulti i po zwycięskim punkcie zobaczysz ostatnie dwa odbicia (do 4 s akcji) w zwolnieniu z prędkością i nazwą użytej mocy, także ukryte obiekty. Spacja lub Pomiń oddaje głos. Potrzeba wszystkich graczy, bot zgadza się od razu.",
    ],
    [
      "Rozłączenie",
      "Licznik pokazuje pozostały czas na powrót. Po 30 s rywal wygrywa walkowerem.",
    ],
    [
      "Dźwięk",
      "Szybsze piłki brzmią wyżej, do oktawy przy 220 km/h. Ściany i cegły słychać ciszej.",
    ],
    [
      "CLASSIC",
      "Przywraca znajdźki, przeszkody, wszystkie rundy z szansą 25%, mecz do 7 bez wymogu przewagi i bany ulti. Poziom bota i czułość zostają. W lobby reset działa od razu i zmiana zeruje gotowość.",
    ],
    [
      "Kaczork",
      "W profilu wybierz zielonego Kaczorka z kłami, kolcami i toporem. Możesz dołożyć własny dodatek i emblemat.",
    ],
    [
      "Arnold",
      "Kaczka kulturysta z czarną opaską i hantlem. Znajdziesz ją na końcu listy skórek w profilu.",
    ],
    [
      "Statystyki",
      "Porównaj wynik, czas, rekord wymiany i osiągnięcia obu graczy. Mecze z botem liczą się do statystyk i rekordów, Elo zmieniają tylko mecze dwóch profili.",
    ],
    [
      "Zamiana",
      "Zamień z rywalem wysokość i odległość od bramki. Po 200 ms ruszacie z nowych miejsc. W deblu celem jest rywal najbliższy w pionie piłce lecącej do jego bramki, a bez takiej piłki najbliższy środka.",
    ],
    [
      "Debel 2 na 2",
      "Wybierz tryb w ustawieniach meczu. A1 i A2 bronią lewej strony, B1 i B2 prawej. Możecie się mijać. Przy wspólnym odbiciu wygrywa pierwsza krawędź, potem bliższy środek. Ostatni odbijający zbiera nagrodę, utrudnienia dotyczą obu rywali. Pasek ładuje się dwa razy szybciej.",
    ],
    [
      "Debel · powrót i Elo",
      "Po 30 s grasz sam lub wybierasz Poddaj mecz po Esc. Partner może wrócić od następnej wymiany. Brak obu graczy oznacza walkower. Para zaczyna od 1000 Elo. Liczą się ukończone mecze czterech kont bez botów.",
    ],
    [
      "Pokój",
      "Z linku trafiasz do poczekalni dla 8 widzów. Zajmij miejsce A lub B i kliknij Gotowy. Wróć do lobby od razu po meczu lub po 15 s. Rewanż wymaga głosów wszystkich, powrót lub wyjście anuluje go. Bot pomija lobby.",
    ],
    [
      "F3",
      "Ping, FPS, czas kroku serwera i błąd predykcji. Zielony ping poniżej 60 ms, żółty poniżej 120 ms, czerwony od 120 ms.",
    ],
    [
      "Mysz",
      "Limit 1500 jednostek/s. Kliknij planszę, potem poruszaj paletką w swojej strefie.",
    ],
    [
      "LPM",
      "Po pojedynku obaj kliknijcie planszę. Odliczanie rusza po obu kliknięciach lub 10 s. Bot czeka na Ciebie.",
    ],
    [
      "Role",
      "Każdy może przejrzeć Ustawienia pokoju i opisy w zakładkach. Właściciel, Admin i Moderator mogą zmieniać zasady. Zmiana zeruje gotowość. Właściciel i Admin przyciskiem ⋯ zarządzają rolami i wyrzucają do zamknięcia pokoju.",
    ],
    [
      "Czat",
      "Enter otwiera czat. Limit 200 znaków co sekundę. Widzowie na ławce pokazują początek wpisu przez 3 s.",
    ],
    [
      "Gole z ulti",
      "Po Superstrzale, Teleporcie, Cieniu lub z aktywnym Gigantem, Huraganem albo po cofnięciu czasu w tej wymianie. Złota piłka liczy się podwójnie. Rekordy obejmują też łączny czas gry.",
    ],
    [
      "Muzyka",
      "Spokojny motyw lobby przyspiesza w meczu i przy wyrównanej końcówce. Przy bliskiej piłce meczowej usłyszysz bas.",
    ],
    ["PPM", "Kliknij, aby wykonać dash do środka."],
    [
      "Spacja",
      "Przy pełnym pasku uruchom ulti. Gigant, Zamiana, Cofnięcie czasu i Huragan działają od razu. Pozostałe wymagają odbicia w ciągu 3 s.",
    ],
    ["Esc", "Zwolnij mysz, w meczu z botem włączysz też pauzę."],
  ]);
  section("Uderzenia i pasek", [
    [
      "Prędkość",
      "Zwykłe odbicie dodaje 6% do 130 km/h. Powyżej tego progu zwykłe odbicie zachowuje 90% prędkości, co najmniej 130 km/h.",
    ],
    [
      "ULTRA",
      "Dash, Super uderzenie, Superstrzał lub Huragan dają limit 180 km/h. Połącz moce przy odbiciu, aby osiągnąć 220 km/h. Mnożniki działają razem. Powyżej 180 km/h licznik świeci na fioletowo. Pauza po trafieniu rośnie do 200 ms.",
    ],
    [
      "Machnięcie",
      "Pionowy ruch powyżej 60% prędkości nadaje do 2 rad/s rotacji. Podkręt daje 6 rad/s.",
    ],
    [
      "Dash",
      "Do 140 jednostek w 120 ms. Traf w trakcie lub do 80 ms później, aby uderzyć ×1,7. Odnowienie trwa 1,5 s.",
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
      "Obaj banujecie jednocześnie. Przy konflikcie wybierz inne ulti. Po 20 s serwer banuje losowo. W singlu ruletka pokazuje wspólne ulti. W deblu liczy się pierwszy ban drużyny, bot pomaga po 15 s. Każdy dostaje inne ulti.",
    ],
    ...data.specials,
  ]);
  section("Znajdźki", [
    [
      "Częstotliwość",
      "Wył. 0%, Rzadko 25%, CLASSIC 50%, Często 75%, CHAOS 100% i dwie naraz. Znajdźka pojawia się 2–6 s po serwisie, znika po 10 s lub punkcie. Zbiera ostatni odbijający.",
    ],
    ...data.bonuses,
  ]);
  section("Rundy specjalne", [
    [
      "Pula",
      "Wszystkie, losowe 3, wybrane lub wyłączone. Pusty wybór wyłącza rundy.",
    ],
    [
      "Szansa",
      "RZADKO 12%, CLASSIC 25%, CZĘSTO 40%, CHAOS 60%. Tylko CHAOS pozwala na rundy pod rząd i przy piłce meczowej.",
    ],
    ...data.rounds,
  ]);
  section("Przeszkody", [
    [
      "Co 3 punkty",
      "Na zmianę mur i trzy skupiska po trzy bloczki na połowę. Paletki przenikają bloczki. Po sekundzie migania ściana odbija piłkę do końca wymiany. Trafienie wybija cegłę, a na styku dwie. Celuj w otwory.",
    ],
  ]);
  for (const b of document.querySelectorAll(".help"))
    b.onclick = () => {
      box.showModal();
      box.scrollTop = 0;
    };
  return box;
}
import { fields } from "../shared/fields/index.js";
