# Duck Dong – projekt gry

Duck Dong to Pong 1 na 1 online w przeglądarce, nastawiony na umiejętności. Gramy na komputerze, myszką, ze znajomymi przez link. Grafika: pixel art z kaczkami, rysowany w kodzie.

## Plansza
- Pozioma, jednostki logiczne 800 x 450, skalowana do okna z zachowaniem proporcji.
- Gracz lewy i prawy. Punkt zdobywa się, gdy piłka minie krawędź za przeciwnikiem.
- Mecz do 5, 7 (domyślnie) lub 11 punktów. Wygrywa gracz, który osiągnie lub przekroczy limit.

## Paletka
- Cienka pionowa linia: grubość 6, długość bazowa 80.
- Ruch w pionie po całej wysokości planszy i w poziomie w swojej strefie: od własnej krawędzi do 30% szerokości planszy.
- Atrybuty zmieniane przez bonusy: długość (mnożnik, bazowo 1.0) i moc (mnożnik prędkości odbicia, bazowo 1.0).
- Paletka podąża za kursorem, ale serwer ogranicza jej maksymalną prędkość.

## Piłka
- Średnica 10. Każde odbicie od paletki zwiększa prędkość o 6%, z górnym limitem.
- Kąt odbicia zależy od miejsca uderzenia w paletkę: środek = prosto, krawędź = ostro (maks. 60 stopni).
- Hitstop: po odbiciu piłka zatrzymuje się na chwilę, 30–120 ms, dłużej przy większej prędkości.
- Silnik obsługuje kilka piłek naraz (multiball z bonusów).

- Licznik pokazuje największą szybkość spośród piłek po przeliczeniu ×130/MAX. Start to 40 km/h, MAX to 130 km/h, limit specjalny to 163 km/h. Im większa szybkość, tym dłuższa smuga i cieplejszy kolor od białego przez żółty i pomarańczowy do czerwonego. Mocne uderzenia powiększają licznik.

## Sterowanie
- Ruch myszy: paletka.
- LPM aktywuje zdobyty skill. Puszczenie LPM zwalnia piłkę z Kleju także bez skilla. PPM zawsze wykonuje dash, a spacja uruchamia ulti przy pełnym pasku. Na planszy menu kontekstowe jest wyłączone.

## Skille do zebrania
Co 25–40 s gry pojawia się Smash lub Podkręt, również przy wyłączonych bonusach. Na planszy może leżeć jedna taka znajdźka. Znika po 15 s i miga przez ostatnie 3 s. Trafienie piłką daje ostatniemu odbijającemu trzy użycia. Kolejny skill zastępuje poprzedni albo odnawia licznik do trzech. Licznik pozostaje po punkcie. Ikona i liczba użyć są przy wyniku i w legendzie. Tylko skuteczne odbicie ze skillem zużywa jedno użycie.

## Smash (etap 2)
- Ładowanie do 1 s; podczas ładowania paletka porusza się o 40% wolniej i świeci.
- Odbicie naładowaną paletką mnoży prędkość piłki do 2,2× od progu 0,25 s, zależnie od czasu ładowania.
- Kolejne smashe tego samego gracza w jednej wymianie dają coraz mniejszy przyrost (każdy o 25% słabszy), a punkt zeruje oba liczniki. Smash wydłuża hitstop o 60 ms, dodaje wstrząs, dźwięk i napis SMASH! Pionowy wskaźnik i poświata pokazują stan ładowania. Przy pełnym naładowaniu widać błysk i słychać sygnał. Po trafieniu pojawia się mnożnik, a piłka i smuga są czerwone do końca przelotu.

## Dash (etap 2)
- Zryw w stronę środka do 140 jednostek w 120 ms w granicach strefy. W pionie paletka nadal śledzi mysz, po zrywie wraca do kursora z normalnym ograniczeniem prędkości. Odnowienie trwa 1,5 s.
- W trakcie zrywu i przez kolejne 80 ms odbicie daje mnożnik ×1,7 zamiast zwykłej premii za ruch w przód. Mnożnik łączy się ze smashem do 1,25 × MAX. Hitstop trwa 140 ms, a napis DASH!, wstrząs, dźwięk i ognista smuga sygnalizują trafienie.

## Podkręt
Trzymaj LPM przy odbiciu. Piłka skręca zgodnie z ruchem pionowym paletki, a przy bezruchu ku środkowi planszy. Smuga ma kolor gracza. Spin zaczyna się od 6 rad/s i słabnie o połowę co 0,6 s. Przy obrocie pozioma składowa prędkości zachowuje minimum 35%. Zwykłe odbicie i dash nie nadają rotacji. Ruch do przodu poza dashem wzmacnia odbicie do 15%.

## Ulti i ładowanie
- Każdy ładuje własny pasek. Odbicie daje od 2,5% na środku do 7,5% na krawędzi, liniowo względem odległości od środka. Po stracie punktu przybywa 5%.
- Co 6–10 s niezależnie od bonusów pojawia się gwiazdka, do dwóch naraz. Znika po 12 s i miga przez ostatnie 2 s. Trafienie piłką daje ostatniemu odbijającemu 12,5%, iskry, dźwięk i informację przy pasku.
- Przy pełnym pasku spacja uruchamia Giganta, Magnes lub Huragan od razu. Pozostałe ulti uzbraja na 3 s. Bez odbicia w tym czasie pasek wraca do pełna. Uzbrojone ulti przy odbiciu ma pierwszeństwo przed Klejem, który czeka na kolejne odbicie.
- **Superstrzał** mnoży prędkość wejściową przez 1,5 w przedziale 0,9–1,25 × MAX, dodaje spin 6 rad/s i hitstop 220 ms.
- **Potrójny strzał** dodaje dwie piłki pod kątem ±20°.
- **Mur obronny** chroni własną krawędź przez 4 s od odbicia.
- **Magnes** przez 3 s przyciąga nadlatujące piłki pionowo do środka paletki z przyspieszeniem do 180 jednostek/s².
- **Gigant** mnoży aktualną długość paletki przez 2,5 na 5 s i współdziała z pozostałymi mnożnikami.
- **Teleport** przenosi piłkę o 75% poziomej odległości od odbicia do paletki rywala. Oba miejsca błyskają, piłka czeka 150 ms.
- **Cień** dodaje fałszywą piłkę pod kątem różniącym się o 12°. Właściciel widzi ją półprzezroczystą od razu, rywal od połowy swojej strefy. Cień nie zbiera przedmiotów, nie niszczy cegieł, przenika przez paletkę i znika za planszą bez punktu.
- **Huragan** przez 4 s przyspiesza piłki poziomo w stronę rywala o 260 jednostek/s². Limit wynosi 1,25 × MAX. Przeciwne wiatry znoszą się.

## Ściana z cegieł
- Co 3 punkty łącznie, poza rundami specjalnymi, ściana miga przez sekundę, a potem stoi do końca wymiany. Ma grubość 6 i 23 pełne segmenty o wysokości ok. 19,6 jednostki.
- Piłka odbija się i wybija wszystkie cegły w miejscu kontaktu, na styku dwie. Otwór przepuszcza kolejne piłki. Bot sprawdza tor na tej samej geometrii bez uszkadzania cegieł.

## Bonusy (etap 4)
- Pojawiają się w losowych miejscach środkowej części planszy (poza strefami paletek), co 8–15 s, maks. 2 naraz.
- Zbiera się je, trafiając piłką. Bonus dostaje gracz, który ostatni odbił tę piłkę.
- Każdy bonus to osobny plik w rejestrze: id, nazwa, ikona pixel art, czas działania, cel (ja/rywal), funkcje apply i remove. Dodanie bonusu = jeden nowy plik.
- Gospodarz ustawia tryb bonusów niezależnie od ściany i rund specjalnych. Przed potwierdzeniem gry gość widzi reguły pokoju.

### Bany ulti i pula bonusów
- Domyślne ustawienie bonusów to Wszystkie. Losowe 4 wybiera cztery różne bonusy. Wyłączone pozostawia pustą pulę. Serwer zapisuje tryb i pulę jako `settings.bonuses` i `settings.pool`.
- Domyślnie obaj gracze banują po jednym ulti, zaczynając od gospodarza. Serwer przyjmuje `draftPick` tylko w kolejce gracza, dla istniejącego, niezbanowanego ulti. Po 20 s banuje losowo, bot po 1–2 s. Rozłączenie wstrzymuje zegar i wybór.
- Po banach serwer losuje wspólne ulti z pozostałych sześciu. Ustawienie Losowe pomija bany i losuje z ośmiu. Gospodarz może też wskazać konkretne ulti. Ustawienie, bany i wynik trafiają do historii jako `settings.special`, `settings.draft` i `settings.specials`. Rewanż zachowuje tryby i zaczyna wybory od nowa.

### Rejestr
- Lista bonusów:
  1. Długa paletka: +50% długości, 10 s
  2. Krótka paletka rywala: -35% długości, 10 s
  3. Moc+: Twoje odbicia +30% prędkości, 10 s
  4. Moc- rywala: odbicia rywala -25%, 10 s
  5. Multiball: dwie kopie z pozycji trafienia pod kątem ±25° z zachowaniem minimum poziomej prędkości. Pierwsza piłka za krawędzią daje punkt i kończy wymianę.
  6. Tarcza: jednorazowa ściana za Twoją paletką
  7. Klej: następna piłka przykleja się do paletki, wystrzał po puszczeniu LPM niezależnie od skilla lub automatycznie po 2 s
  8. Odwrócone sterowanie rywala: serwer odbija pionowy cel względem środka przez 5 s
  9. Mgła na połowie rywala: 6 s
  10. Zamrożenie rywala: przez 1 s paletka zmienia kolor i ignoruje ruch
  11. Niewidzialna piłka: znika w połowie drogi do rywala, jeden przelot
  12. Wielka piłka: średnica x2, 10 s
  13. Kacza piłka: piłka zmienia się w kaczkę i zmienia pionowy kierunek co 0,25 s pod kątem 30° przez jeden przelot
  14. Ładowarka: +25% paska ulti
  15. Spowolnienie: piłki lecące w Twoją stronę -30% prędkości, 6 s

### Działanie efektów
- Przedmioty omijają ścianę i mają promień zbierania 12 jednostek. Piłka po zebraniu kontynuuje lot. Serwer zapamiętuje ostatniego odbijającego osobno dla każdej piłki.
- Lista aktywnych efektów zawiera moment wygaśnięcia w krokach symulacji. Czas biegnie podczas gry, także w trakcie hitstopu. Ponowne zebranie takiego samego efektu czasowego dla tego samego celu odnawia czas. Przeciwne mnożniki długości i mocy działają łącznie.
- Przelot kończy się przy paletce, tarczy, ścianie środkowej lub po punkcie. Po punkcie pozostały czas powiększenia piłki przechodzi na serwis. Przy kilku powiększonych piłkach obowiązuje najpóźniejszy termin wygaśnięcia.
- Tylko rywal widzi mgłę na swojej połowie lub traci z oczu niewidzialną piłkę w połowie drogi od zebrania do swojej paletki. Pozycja pozostaje w stanie sieciowym.
- Ikony 24×24 przy wyniku mają ramki zielone dla efektów korzystnych i czerwone dla wrogich. Pasek pokazuje czas, a dla efektów bez zegara pozostaje pełny do zużycia. Ikony na planszy pulsują. Nazwa i opis pojawiają się w kolorze odbiorcy na 2 s.
- „Jak grać?” w menu i poczekalni pobiera ulti, bonusy i rundy z serwerowego GET /catalog. Dodaj do każdego wpisu jednozdaniowy opis po polsku w polu description.

## Wygląd i dźwięk
- Pixel art: gra rysowana na niskiej rozdzielczości wewnętrznej (480 x 270) i skalowana bez wygładzania (imageSmoothingEnabled = false, image-rendering: pixelated). Fizyka liczy się w jednostkach 800 x 450, niezależnie od rysowania.
- Plansza zajmuje największą całkowitą wielokrotność 480 × 270 mieszczącą się wraz z interfejsem. Poniżej skali 2× gra dopuszcza skalę ułamkową. Nałożony canvas HUD ma rozmiar planszy w CSS pomnożony przez devicePixelRatio. Po zmianie rozmiaru okna lub gęstości ekranu przelicza rozdzielczość. Napisy trafiają na pełne piksele. Press Start 2P używa wielokrotności 8 px. Długi tekst zmniejszamy lub skracamy.
- Sprite'y zapisane w kodzie jako tablice znaków z paletą kolorów.
- Kaczka-maskotka na ekranie startowym, mała kaczka cieszy się po zdobytym punkcie.
- Kolory graczy: lewy żółty, prawy turkusowy. Ciemne tło.
- Czcionka pixel: „Press Start 2P” z Google Fonts.
- Efekty: ślad za piłką, iskry przy odbiciu, wstrząs ekranu przy mocnych uderzeniach (siła zależna od prędkości), błysk przy punkcie.
- Dźwięki generowane przez Web Audio (bez plików): odbicie, ściana, punkt, odliczanie. Przycisk wyciszenia.

## Online
- Pokój przez link (/?room=KOD), kod 6 znaków. Zaproszenie przechodzi przez profil lub tryb gościa prosto do poczekalni. Drugi gracz widzi ustawienia i potwierdza start.
- Po potwierdzeniu przez obu graczy pokój przechodzi z `waiting` przez opcjonalny `draft`, następnie `intro`, `count` i `play`. Podczas 4 s zapowiedzi wjeżdżają awatary z emblematami i nickami. Profile mają Elo, bot ma poziom. Na dole widać wspólne ulti i przekreślone bany. Po sekundzie pojawia się VS z błyskiem i wstrząsem. Werbel, bęben i talerz korzystają z przełącznika efektów, muzyka z osobnego ustawienia. Przez 3 s odliczania pozostaje widoczne ulti. Każda cyfra ma uderzenie bębna, a start akcent. Trzecia osoba widzi „Pokój jest pełny”.
- Rozłączenie: gra pauzuje, drugi gracz widzi komunikat. Powrót tym samym linkiem w ciągu 30 s przywraca gracza na jego miejsce; potem aktywny mecz kończy się walkowerem. Po powrocie podczas wymiany lub przerwy po punkcie gra wznawia się po 3 s odliczania z zachowaniem wyniku i pozycji piłki.
- Po meczu ekran wyniku i „Rewanż”, nowa gra startuje, gdy obaj klikną.

## Technika
- Node.js 20+, Express, Socket.IO. Jeden serwer serwuje też frontend.
- Frontend: czysty HTML, CSS, JavaScript (moduły ES), canvas, bez frameworków i bundlera.
- Serwer jest jedynym źródłem prawdy: symulacja 60 razy na sekundę, wysyłka stanu 30 razy na sekundę.
- Klient wysyła `{x, y, seq, charging}` ok. 30 razy na sekundę i przy zmianie przycisków. Jednorazowe akcje to `dash` i `special`. Przy prawym kliknięciu klient wysyła cel, natychmiast rozpoczyna lokalny dash i przekazuje jego `seq` w zdarzeniu `dash`. Serwer czeka na odpowiadający mu cel i odrzuca spóźnione akcje ze starszym numerem. Łagodna korekta zachowuje lokalny kierunek, czas dasha i odnowienia. Pełna korekta przywraca cały stan serwera. Serwer rozstrzyga ładowanie, odnowienie, pasek, bonusy i kolizje. Co klatkę przewiduje ruch własnej paletki z takim samym limitem prędkości jak serwer. Każdej wysłanej pozycji docelowej nadaje rosnący numer `seq` i przez maksymalnie 2 s pamięta przewidzianą pozycję z chwili wysłania. Serwer odsyła ostatni przyjęty numer dla każdego gracza w `acks`. Przy nowym potwierdzeniu klient dodaje do bieżącej pozycji 20% różnicy między pozycją serwera a zapamiętaną i usuwa starsze wpisy. Przy błędzie powyżej 100 jednostek lub braku wpisu przyjmuje pozycję serwera.
- Tylko paletka rywala korzysta z bufora interpolacji 100 ms. Klient ekstrapoluje piłki z najnowszego stanu przez maksymalnie 150 ms od odbioru, uwzględniając hitstop i odbicia od górnej i dolnej ściany. Przy przewidywanym kontakcie z paletką zatrzymuje piłkę na jej przedniej krawędzi do kolejnej aktualizacji.
- Kolizje piłki z paletką liczone tak, żeby szybka piłka ani szybka paletka nie przelatywały przez siebie (podkroki symulacji albo test odcinka ruchu).
- Stałe gry (prędkości, rozmiary, czasy) w jednym pliku konfiguracyjnym.
- Hosting: Render.com, darmowy plan.

## Etapy
1. Podstawa: pokoje, ruch paletki 2D, piłka z przyspieszaniem i hitstopem, punkty, pixel art, efekty, dźwięki.
2. Smash, dash, podkręcenie.
3. Pasek ulti i Superstrzał, ściana z cegieł.
4. Bonusy i ustawienia pokoju.

## Profile i statystyki
- Nick ma 3–16 znaków i jest unikalny bez względu na wielkość liter. Serwer wyprowadza skrót PIN-u z czterech cyfr przez scrypt i losową sól. Pięć błędnych prób na nick w ciągu 10 minut blokuje dalsze próby do zwolnienia miejsca w oknie. Sesja używa 32 losowych bajtów. W przeglądarce token trafia do localStorage, w bazie przechowywany jest jego skrót SHA-256. Wylogowanie unieważnia sesję.
- Profil ma kaczkę (10 wariantów), dodatek (10 lub brak) i emblemat (8 lub brak). Gra składa warstwy sprite’ów w edytorze, poczekalni, przy wyniku, w rankingu i historii.
- Elo startuje od 1000. Dla gracza A oczekiwany wynik to 1 / (1 + 10^((EloB − EloA)/400)). Zmiana to zaokrąglone 32 × (wynik − oczekiwanie), dla rywala z przeciwnym znakiem. Ranking obejmuje 50 najwyższych pozycji i własną poza listą. Historia obejmuje ostatnich 30 meczów.
- Ukończone PvP dwóch profili i walkowery aktualizują ranking. Przy walkowerze zachowujemy faktyczne punkty i oznaczenie WO. Gra z botem trafia tylko do historii. Mecze z gościem nie trafiają do bazy. Postgres przechowuje players, sessions i matches. Bez DATABASE_URL dane żyją do restartu.

## Bot
Bot przewiduje tor z uwzględnieniem ściany, spinu, Magnesu i Huraganu. Poziomy łatwy, średni i trudny mają czas reakcji 300, 180 i 90 ms oraz maksymalny błąd 75, 40 i 9 jednostek. Łatwy używa ruchu. Średni i trudny wykonują dash i korzystają ze zdobytych skilli. Trudny dodatkowo używa ulti i celuje w bonusy.

## Rundy specjalne
Po punkcie szansa wynosi 25%, z wyłączeniem wymiany po rundzie specjalnej oraz piłki meczowej. Przez 2 s widać zapowiedź. Podczas takiej wymiany nie pojawiają się bonusy ani standardowa ściana. Trwające efekty czasowe zachowują swoje zegary.

- Rozbijana ściana ma takie same cegły jak zwykła ściana, ale zaczyna z jednym losowym otworem.
- Złota piłka daje 2 punkty.
- Hipertempo zaczyna się przy 70% MAX.
- Ciemność odsłania koła o promieniu 48 pikseli obrazu wokół piłek i paletek.
- Multiball zaczyna się z trzema piłkami. Pierwszy gol kończy rundę.
- Mini paletki skracają obie paletki o 40% na czas jednej wymiany.

## Mysz, dźwięk i wersja
Kliknięcie podczas odliczania lub gry przejmuje mysz bez ataku. Pointer Lock najpierw prosi o ruch bez akceleracji, potem próbuje standardowego trybu. Wirtualny kursor startuje na paletce. Każdy ruch jest przeliczany ze skali canvasa na jednostki planszy, mnożony przez czułość i przycinany do strefy. Esc zwalnia mysz i pauzuje tylko mecz z botem. Po zakończeniu meczu blokada znika. Przy braku API działa sterowanie absolutne z ukrytym kursorem.

Czułość 0,5–2,0 (krok 0,1, start 1,0) jest wspólna dla profilu i ustawień na urządzeniu. Legenda pokazuje gotowość ulti i odnowienie dasha. Web Audio generuje oddzielne zapętlone motywy menu i gry. Przeglądarka pamięta przełączniki muzyki i efektów oraz czułość. Stopka pobiera wersję i skrót wdrożenia z GET /version.
