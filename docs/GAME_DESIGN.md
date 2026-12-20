# Duck Dong – projekt gry

Duck Dong to Pong 1 na 1 lub 2 na 2 online w przeglądarce, nastawiony na umiejętności. Gramy na komputerze, myszką, ze znajomymi przez link. Grafika: pixel art z kaczkami, rysowany w kodzie.

## Plansza
- Pozioma, jednostki logiczne 800 x 450, skalowana do okna z zachowaniem proporcji.
- Gracz lewy i prawy. Punkt zdobywa się, gdy piłka minie krawędź za przeciwnikiem.
- Mecz do 5, 7 (domyślnie) lub 11 punktów. Domyślnie wystarczy osiągnąć lub przekroczyć limit. Opcjonalnie trzeba także prowadzić dwoma punktami.

## Paletka
- Cienka pionowa linia: grubość 6, długość bazowa 80.
- Ruch w pionie po całej wysokości planszy i w poziomie w swojej strefie: od własnej krawędzi do 30% szerokości planszy.
- Paletka podąża za kursorem, ale serwer ogranicza jej maksymalną prędkość.

## Piłka
- Średnica 10. Przyrost zależy od prędkości i użytych mocy.
- Kąt odbicia zależy od miejsca uderzenia w paletkę: środek = prosto, krawędź = ostro (maks. 60 stopni).
- Hitstop: po odbiciu piłka zatrzymuje się na chwilę, 30–200 ms, dłużej przy większej prędkości.
- Cień tworzy najwyżej jedną kopię piłki.

- Licznik pokazuje największą szybkość spośród piłek po przeliczeniu ×130/MAX. Start to 40 km/h, MAX to 130 km/h, limit ULTRA to 220 km/h. Im większa szybkość, tym dłuższa smuga i cieplejszy kolor od białego przez żółty i pomarańczowy do czerwonego. Mocne uderzenia powiększają licznik.

## Sterowanie
Mysz przesuwa paletkę. LPM tylko przejmuje mysz, PPM uruchamia dash, spacja używa ulti, Esc zwalnia mysz.

## Dash (etap 2)
- Zryw w stronę środka do 140 jednostek w 120 ms w granicach strefy. W pionie paletka nadal śledzi mysz, po zrywie wraca do kursora z normalnym ograniczeniem prędkości. Odnowienie trwa 1,5 s.
- W trakcie zrywu i przez kolejne 80 ms odbicie daje mnożnik ×1,7 zamiast zwykłej premii za ruch w przód. Mnożnik łączy się z Super uderzeniem do 180 km/h lub 220 km/h w kombinacji. Hitstop trwa od 140 do 200 ms, a napis DASH!, wstrząs, dźwięk i ognista smuga sygnalizują trafienie.

## Podkręt
Zbierz Podkręt. Piłka skręca zgodnie z ruchem pionowym paletki, a przy bezruchu ku środkowi planszy. Smuga ma kolor gracza. Spin zaczyna się od 6 rad/s i słabnie o połowę co 0,6 s. Przy obrocie pozioma składowa prędkości zachowuje minimum 35%. Poniżej progu machnięcia ruch nie nadaje rotacji. Ruch do przodu poza dashem wzmacnia odbicie do 15%.

## Ulti i ładowanie
- Każdy ładuje własny pasek. Odbicie daje od 2,5% na środku do 7,5% na krawędzi, liniowo względem odległości od środka. Po stracie punktu przybywa 5%.
- Co 6–10 s niezależnie od znajdźek pojawia się gwiazdka, do dwóch naraz. Znika po 12 s i miga przez ostatnie 2 s. Trafienie piłką daje ostatniemu odbijającemu 12,5%, iskry, dźwięk i informację przy pasku.
- Przy pełnym pasku spacja uruchamia Giganta, Zamianę, Cofnięcie czasu lub Huragan od razu. Pozostałe ulti uzbraja na 3 s. Bez odbicia w tym czasie pasek wraca do pełna.
- **Superstrzał** mnoży prędkość wejściową przez 1,5 z minimum 0,9 × MAX przed zastosowaniem innych mocy i dodaje spin 6 rad/s.
- **Mur obronny** chroni własną krawędź przez 4 s od odbicia.
- **Cofnięcie czasu** cofa najbliższą nadlatującą piłkę o 1,5 s.
- **Gigant** mnoży aktualną długość paletki przez 2,5 na 5 s i współdziała z pozostałymi mnożnikami.
- **Teleport** przenosi piłkę do X = W − X przy stałym Y, z ograniczeniem do 120 jednostek przed przednią krawędzią rywala. Błysk i zatrzymanie trwają 250 ms.
- **Cień** dodaje fałszywą piłkę pod kątem różniącym się o 12°. Obaj widzą nieco przygaszoną kopię z migoczącym obrysem. Cień nie zbiera przedmiotów, nie niszczy cegieł, przenika przez paletkę i znika za planszą bez punktu.
- **Huragan** przez 4 s przyspiesza piłki poziomo w stronę rywala o 260 jednostek/s². Obowiązują limity mocy i ULTRA. Przeciwne wiatry znoszą się.

## Ściana z cegieł
- Co 3 punkty łącznie, poza rundami specjalnymi, ściana miga przez sekundę, a potem stoi do końca wymiany. Ma grubość 6 i 23 pełne segmenty o wysokości ok. 19,6 jednostki.
- Piłka odbija się i wybija wszystkie cegły w miejscu kontaktu, na styku dwie. Otwór przepuszcza kolejne piłki. Bot sprawdza tor na tej samej geometrii bez uszkadzania cegieł.

## Pokój i losowanie w wersji 0.8.0

Gospodarz zajmuje A. Link lub kod prowadzi do poczekalni dla 8 widzów. Wybierz wolną drużynę A lub B i kliknij **Gotowy**. Zmiana miejsca zeruje gotowość. Gdy obaj gracze są gotowi, zaczyna się mecz. Widzowie oglądają wszystkie fazy bez sterowania. Ich rozłączenie nie pauzuje gry. Po meczu gracz może od razu wybrać **Wróć do lobby**. Pozostali oglądają wynik do własnego kliknięcia lub przez 15 s. Menu i zamknięcie karty w lobby zwalniają miejsce. Rewanż wymaga ponownej gotowości. Bot pomija lobby.

W trybie **Bany** obaj gracze jednocześnie wykluczają po jednym z 8 ulti przez wspólne 20 s. Pierwsze zgłoszenie wygrywa konflikt, druga osoba wybiera ponownie. Bot banuje losowo po 1–2 s. Rozłączenie gracza zatrzymuje zegar. Serwer uzupełnia brakujące bany i losuje z pozostałej piątki. Ruletka z tykaniem pokazuje wynik przez 2,5 s. **Losowe** pomija bany, wskazanie konkretnego ulti pomija też ruletkę. Po pojedynku (4 s) kliknij planszę, aby przejąć mysz. Po obu kliknięciach lub 10 s od końca pojedynku zaczyna się odliczanie 3–2–1. Bot zawsze czeka na kliknięcie. Te same zasady obowiązują przy rewanżu.

### Zarządzanie pokojem

W lobby Właściciel, Admin i Moderator zmieniają wszystkie reguły gry. Zmiana zeruje gotowość obu stron. Właściciel i Admin mogą nadawać i odbierać role Admina i Moderatora oraz wyrzucać uczestników przyciskiem **⋯**. Właściciel jest chroniony. Blokada do zamknięcia pokoju obejmuje ID profilu lub token gościa. Po odejściu właściciela uprawnienia przejmuje najstarszy stażem Admin, następnie Moderator, gracz A, B lub pierwszy widz.

Czat przechowuje 50 ostatnich wpisów wraz z komunikatami systemowymi. Możesz wysłać do 200 znaków raz na sekundę. W meczu Enter otwiera czat gracza i zwalnia mysz. Widzowie mają otwarty czat przy ławce. Kaczki podskakują po golu i pokazują początki wiadomości przez 3 s.

### Przywracanie ustawień

W dwukolumnowym panelu wybierz **Przywróć domyślne (CLASSIC)**. Ustawia to znajdźki na CLASSIC i włącza ścianę, ustawia wszystkie rundy z częstotliwością CLASSIC (25%), limit 7 punktów bez wymogu przewagi i bany ulti. Czułość myszy i poziom bota pozostają bez zmian. Przy tworzeniu gry zatwierdź ustawienia dolnym przyciskiem. W lobby reset działa natychmiast dla Właściciela, Admina i Moderatora. Faktyczna zmiana usuwa gotowość i trafia do czatu.

### Pula rund

Wybierz Wszystkie (domyślnie), Wyłączone, Losowe (3 różne na każdy mecz) lub Wybrane. Pusta lista wyłącza rundy. Zakładka Rundy w ustawieniach pokazuje ikony i opisy, a pojedynek faktyczną pulę zapisaną w ustawieniach meczu. Po punkcie RZADKO daje 12%, CLASSIC 25% (domyślnie), CZĘSTO 40%, CHAOS 60%. Tylko CHAOS pozwala na kolejne rundy specjalne bez przerwy i przy piłce meczowej.

### Prędkość w wersji 0.8.0

Zwykłe odbicie zwiększa szybkość o 6% do 130 km/h. Szybsza piłka przy zwykłym odbiciu zachowuje 90% prędkości, co najmniej 130 km/h. Dash, Super uderzenie, Superstrzał i Huragan mają pojedynczo limit 180 km/h. Przy dwóch lub więcej mocach w chwili odbicia mnożniki działają razem przed ograniczeniem do 220 km/h. Huragan liczy się, gdy pcha piłkę w kierunku strzału. Jego przyspieszenie działa podczas lotu.

Powyżej 130 km/h zatrzymanie po trafieniu rośnie liniowo od 120 ms (140 ms dla dasha) do 200 ms przy 220 km/h. Teleport zachowuje własną zapowiedź. Powyżej 180 km/h fioletowy licznik ULTRA i silniejszy wstrząs sygnalizują szybki strzał.

### Technika uderzenia

Pionowe machnięcie powyżej 60% prędkości paletki (900 jednostek/s) nadaje rotację rosnącą liniowo do 2 rad/s przy 1500 jednostkach/s. Podkręt ma pierwszeństwo i daje 6 rad/s. Cofnięcie czasu przywraca tor nadlatującej piłki sprzed 1,5 s. Klient i serwer stosują tę samą regułę. Na boisku mogą być tylko piłka i jej Cień.

### Muzyka

Lobby i bany używają melodii meczu w tempie 85%, z łagodną falą i filtrem. Pojedynek przechodzi do głównego motywu z wyciszeniem przez 0,5 s. Przy różnicy do jednego punktu i najwyżej dwóch punktach do zwycięstwa następny takt przyspiesza o 9%, dochodzi stopa i jaśniejszy filtr. Przy wyrównanej piłce meczowej narasta cichy bas. Zmiany ustępują od następnego taktu. Przełącznik muzyki obejmuje wszystkie warstwy.

## Znajdźki

Serwer losuje znajdźki na każdą wymianę, także specjalną. Wył. daje 0%, Rzadko 25%, CLASSIC 50% (domyślnie), Często 75%, a CHAOS 100%. Po 2–6 s od serwisu na środku planszy pojawia się jedna wylosowana znajdźka lub dwie naraz w CHAOS. Znika po 10 s lub przy punkcie. Zbiera ją piłka dla ostatniego odbijającego. Gwiazdki działają niezależnie.

- Deska daje na 10 s +50% długości Tobie lub −35% rywalowi z równą szansą.
- Zamrożenie unieruchamia rywala na 1 s.
- Znikająca piłka po 1,5 s znika rywalowi na 2 s. Zbierający widzi blady zarys.
- Super uderzenie wzmacnia następne odbicie ×1,8 do 180 km/h lub 220 km/h w kombinacji. Pojawia się SUPER! i czerwona smuga.
- Podkręt nadaje następnemu odbiciu spin 6 rad/s zgodnie z ruchem pionowym, przy bezruchu ku środkowi planszy.

- Niewidzialność ukrywa Twoją paletkę przed rywalem na 4 s. Ty widzisz półprzezroczystą paletkę, widzowie i bot widzą ją normalnie. Kolizje pozostają aktywne.

Otwórz **Ustawienia pokoju → Znajdźki**. Na ekranie pojedynku widać ikony i częstotliwość.

## Wyniki i sieć

Profil i rekordy obejmują łączny czas gry w godzinach i minutach oraz gole z ulti. Gol liczy się po ostatnim odbiciu Superstrzałem, Teleportem lub Cieniem (prawdziwa piłka) albo przy aktywnym Gigancie, Huraganie lub po cofnięciu czasu w tej wymianie. Złota piłka daje dwa gole. Dane sprzed wprowadzenia pomiarów nie są odtwarzane. Dodatek Szalik kibica i emblemat Bayern znajdziesz w edytorze profilu.

Po meczu porównasz wynik, zmianę Elo, czas gry z przerwami między punktami, najdłuższą wymianę, maksymalną prędkość, trafienia z dasha, użycia ulti, znajdźki, gwiazdki i punkty w rundach specjalnych. Profil pokazuje bilans, procent wygranych, rekordy, serie zwycięstw, najczęstsze ulti w wygranych bez walkoweru i mecze według poziomu bota. **Rekordy** pokazują po 10 najlepszych profili według prędkości, liczby odbić, serii, goli z ulti i czasu gry, z datą pierwszego osiągnięcia. Liczą się zapisane gry PvP i z botem. Tylko PvP zmienia Elo. Statystyki szczegółowe są w `matches.settings.stats` od wersji 0.6.0.

Nowe kaczki to Policjant, Strażak, Tęczowa kaczka, Imprezowa diva i Złoty wojownik z animowaną aurą. Każda obsługuje dodatki.

Ping RTT jest mierzony co 2 s. Zielony oznacza poniżej 60 ms, żółty 60–119 ms, czerwony od 120 ms. F3 pokazuje ping, FPS, czas ostatniego kroku serwera i błąd pozycji dla potwierdzonego wejścia. Przekroczenie 16 ms trafia do logu. Limit ruchu paletki wynosi 1500 jednostek/s.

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
- Pokój przez link (/?room=KOD), kod 4 znaki. Zaproszenie przechodzi przez profil lub tryb gościa prosto do poczekalni. Dołączenie wymaga wyboru wolnego miejsca.
- Po potwierdzeniu przez obu graczy pokój przechodzi z `waiting` przez opcjonalne `draft` i `roulette`, następnie `intro`, `start`, `count` i `play`. Podczas 4 s zapowiedzi wjeżdżają awatary z emblematami i nickami. Profile mają Elo, bot ma poziom. Na dole widać wspólne ulti i przekreślone bany. Po sekundzie pojawia się VS z błyskiem i wstrząsem. Werbel, bęben i talerz korzystają z przełącznika efektów, muzyka z osobnego ustawienia. Przez 3 s odliczania pozostaje widoczne ulti. Każda cyfra ma uderzenie bębna, a start akcent.
- Rozłączenie: gra pauzuje, drugi gracz widzi komunikat. Powrót w tej samej karcie w ciągu 30 s przywraca gracza na jego miejsce; potem aktywny mecz kończy się walkowerem. Po powrocie podczas wymiany lub przerwy po punkcie gra wznawia się po 3 s odliczania z zachowaniem wyniku i pozycji piłki.
## Technika
- Node.js 20+, Express, Socket.IO. Jeden serwer serwuje też frontend.
- Frontend: czysty HTML, CSS, JavaScript (moduły ES), canvas, bez frameworków i bundlera.
- Serwer jest jedynym źródłem prawdy: symulacja 60 razy na sekundę, wysyłka stanu 30 razy na sekundę.
- Klient wysyła `{x,y,seq}` z klatki animacji do 60 Hz. Dash jest przewidywany lokalnie, serwer wykonuje go po odebraniu celu o wskazanym numerze. Historia pozycji obejmuje 2 s. Podczas swobodnego ruchu potwierdzenie odbioru nie oznacza dotarcia do celu, więc pozycję wyznacza lokalna fizyka. Po ustaniu ruchu klient koryguje 20% błędu względem pozycji z chwili wysłania. Brak wpisu lub błąd powyżej 100 jednostek przy korekcie oznacza pełną synchronizację.
- Tylko paletka rywala korzysta z bufora interpolacji 100 ms. Klient ekstrapoluje piłki z najnowszego stanu przez maksymalnie 150 ms od odbioru, uwzględniając hitstop i odbicia od górnej i dolnej ściany. Przy przewidywanym kontakcie z paletką zatrzymuje piłkę na jej przedniej krawędzi do kolejnej aktualizacji.
- Kolizje piłki z paletką liczone tak, żeby szybka piłka ani szybka paletka nie przelatywały przez siebie (podkroki symulacji albo test odcinka ruchu).
- Stałe gry (prędkości, rozmiary, czasy) w jednym pliku konfiguracyjnym.
- Hosting: Render.com, darmowy plan.

## Profile i statystyki
- Nick ma 3–16 znaków i jest unikalny bez względu na wielkość liter. Serwer wyprowadza skrót PIN-u z czterech cyfr przez scrypt i losową sól. Pięć błędnych prób na nick w ciągu 10 minut blokuje dalsze próby do zwolnienia miejsca w oknie. Sesja używa 32 losowych bajtów. W przeglądarce token trafia do localStorage, w bazie przechowywany jest jego skrót SHA-256. Wylogowanie unieważnia sesję.
- Profil ma kaczkę (15 wariantów), dodatek (11 lub brak) i emblemat (9 lub brak). Gra składa warstwy sprite’ów w edytorze, poczekalni, przy wyniku, w rankingu i historii.
- Elo startuje od 1000. Dla gracza A oczekiwany wynik to 1 / (1 + 10^((EloB − EloA)/400)). Zmiana to zaokrąglone 32 × (wynik − oczekiwanie), dla rywala z przeciwnym znakiem. Ranking obejmuje 50 najwyższych pozycji i własną poza listą. Historia obejmuje ostatnich 30 meczów.
- Ukończone PvP dwóch profili i walkowery aktualizują ranking. Przy walkowerze zachowujemy faktyczne punkty i oznaczenie WO. Gra z botem trafia do historii i statystyk. Mecze z gościem nie trafiają do bazy. Postgres przechowuje players, sessions i matches. Bez DATABASE_URL dane żyją do restartu.

## Bot
Bot przewiduje tor z uwzględnieniem ściany, spinu i Huraganu. Poziomy łatwy, średni i trudny mają czas reakcji 300, 180 i 90 ms oraz maksymalny błąd 75, 40 i 9 jednostek. Łatwy używa ruchu. Średni i trudny wykonują dash. Trudny dodatkowo używa ulti i celuje w znajdźki.

## Rundy specjalne
Szansa zależy od częstotliwości wybranej w lobby. Przez 2 s widać zapowiedź. Podczas takiej wymiany nie pojawia się standardowa ściana. Trwające efekty czasowe zachowują swoje zegary.

- Rozbijana ściana ma takie same cegły jak zwykła ściana, ale zaczyna z jednym losowym otworem.
- Złota piłka daje 2 punkty.
- Hipertempo zaczyna się przy 70% MAX.
- Ciemność odsłania koła o promieniu 48 pikseli obrazu wokół piłek i paletek.
- Mini paletki skracają obie paletki o 40% na czas jednej wymiany.

## Mysz, dźwięk i wersja
Kliknięcie podczas odliczania lub gry przejmuje mysz bez ataku. Pointer Lock najpierw prosi o ruch bez akceleracji, potem próbuje standardowego trybu. Wirtualny kursor startuje na paletce. Każdy ruch jest przeliczany ze skali canvasa na jednostki planszy, mnożony przez czułość i przycinany do strefy. Esc zwalnia mysz i pauzuje tylko mecz z botem. Po zakończeniu meczu blokada znika. Przy braku API działa sterowanie absolutne z ukrytym kursorem.

Czułość 0,5–2,0 (krok 0,1, start 1,0) jest ustawiana w profilu i zapisywana lokalnie. Legenda pokazuje gotowość ulti i odnowienie dasha. Web Audio generuje oddzielne zapętlone motywy menu i gry. Przeglądarka pamięta przełączniki muzyki i efektów oraz czułość. Stopka pobiera wersję i skrót wdrożenia z GET /version.

## Końcówka meczu i oglądanie w wersji 0.9.0

- **Przewaga 2 punktów** jest domyślnie wyłączona. Po jej włączeniu trzeba osiągnąć limit i prowadzić co najmniej dwoma punktami. Przy grze do 7 wynik 7–6 nie kończy meczu, 8–6 kończy. Nie ma górnej granicy. Złota piłka daje 2 punkty.
- Przy serwisie napis **PIŁKA MECZOWA** trwa 1,5 s. Ramka pulsuje do końca wymiany w kolorze gracza, który może wygrać, lub na biało przy szansie obu. Muzyka wyrównanej końcówki korzysta z tej samej reguły. Wysokość dźwięku odbicia rośnie o oktawę od serwisu do 220 km/h. Ściany i cegły brzmią ciszej.
- Po rozłączeniu widać nick i licznik do walkowera po 30 s. Po powrocie do wymiany obowiązuje odliczanie 3 s. **F** przełącza pełny ekran. Urządzenia bez precyzyjnego wskaźnika pozwalają oglądać z linku, korzystać z konta i pisać na czacie.
- **1–4** wysyła emotkę nad paletką lub na ławce na 1,5 s, najwyżej raz na 3 s. W profilu można ukryć emotki innych osób.
- **Niewidzialność** pokazuje rywalowi dym, kolor całej strefy i upływ czasu zamiast pozycji paletki. **Znikająca piłka** po 1,5 s znika na 2 s. Widać dym, winietę, przekreślone oko z licznikiem i błysk powrotu. Właściciel widzi półprzezroczysty obiekt, widz pełny.
- Po golu z ulti lub zwycięskim punkcie serwer wstrzymuje grę. Powtórka zaczyna się przy przedostatnim odbiciu lub na początku krótszej wymiany i obejmuje do 4 s akcji. Trwa 5–8 s łącznie z końcowym zatrzymaniem na 0,5 s. Zwykłe tempo to 0,4×. Krótkie akcje zwalniają bardziej, a przy długich przyspiesza środek. Napisy po odbiciach pokazują km/h i nazwę aktywnego ulti. **Spacja** lub **Pomiń** oddaje głos za zakończeniem powtórki. Potrzebne są oba głosy, bot głosuje automatycznie. Widzowie nie głosują.

Klient przechowuje 4,5 s stanów według czasu symulacji. Podczas gry serwer usuwa ukryte współrzędne z pakietów rywala. Dopiero zdarzenie gola z powtórką uzupełnia próbki według czasu serwera. Opóźnienie obejmuje również podsumowanie, a serwer ignoruje sterowanie w czasie powtórki. Helmet ustawia CSP z zasobami lokalnymi, obrazami data: i połączeniami Socket.IO do tego samego hosta. Osadzanie strony w ramkach jest wyłączone.

## Turnieje

Od wersji 0.10.0 nowy gracz najpierw widzi rejestrację. Po użyciu konta na danym urządzeniu formularz otwiera logowanie. Można zmienić tryb bez kasowania pól. Gość i użytkownik telefonu mogą oglądać turniej i pisać na czacie. Tworzenie i udział w grze wymagają profilu i komputera z precyzyjnym wskaźnikiem. Boty nie uczestniczą.

Organizator wybiera nazwę, pojemność od 4 do 32 osób, format, serie i ustawienia pokoju z resetem CLASSIC. Udostępnia link `/t/KOD`. Udział organizatora jest opcjonalny. Przed startem gracz może się wypisać, organizator może usunąć uczestnika z blokadą ponownego zapisu lub odwołać turniej. Start od trzech zapisów losuje rozstawienie. Format automatyczny zależy od faktycznej liczby uczestników.

- 3–4 osoby grają ligę każdy z każdym. Miejsca końcowe wynikają z tabeli.
- Przy 5–32 osobach liczba grup to sufit z n/4, a jeśli najmniejsza miałaby mniej niż trzy osoby, podłoga z n/3. Grupy są możliwie równe. Dla pięciu osób powstaje jedna grupa i finał dwóch najlepszych. Kolejne miejsca wyznacza tabela.
- Każda wygrana seria daje punkt. Rozstrzygają kolejno bilans bramek ze wszystkich gier, zdobyte bramki, zwycięstwa bezpośrednie wśród remisujących i losowa kolejność rozstawienia.
- Z każdej grupy awansują dwie osoby. Rozmiar drabinki to najmniejsza wystarczająca potęga dwóch. Wolne losy otrzymują najlepsi zwycięzcy według punktów, bilansu i goli, potem ewentualnie najlepsi wicemistrzowie. Pozostałe pary krzyżują grupy A1–B2, B1–A2 itd. Przy nieparzystej liczbie grup ostatnia trójka rotuje. W pierwszej rundzie rywale nie pochodzą z tej samej grupy.
- Zamiast automatycznego formatu można wybrać pojedynczą eliminację z losową kolejnością i lustrzanym układem rozstawienia. Wolne losy nie spotykają się ze sobą. Zwycięzca przechodzi do następnego meczu, przegrani półfinałów do meczu o trzecie miejsce. Brak przeciwnika daje automatyczny awans. Finał i mecz o brąz ustalają miejsca 1–4, dalej pozycje są współdzielone według rundy odpadnięcia (5–8, 9–16, 17–32). Odpadających w grupie porządkuje miejsce, następnie bilans i gole.
- BO1 i BO3 wymagają jednej lub dwóch wygranych. Tylko finał korzysta z osobnego wyboru BO1, BO3 albo BO5 (trzy wygrane). Pary tej samej kolejki grają równolegle. Kolejki grupowe unikają podwójnego przydziału. Miejsca w pokoju są przypisane do kont. Wejście obu graczy wystarcza do startu. Po każdej grze obowiązuje 10 s przerwy, ponowny wybór ulti według ustawień i start po kliknięciu.
- Gotowość sygnalizują okno z przyciskiem Graj, dźwięk, migający tytuł karty i powiadomienie systemowe po zgodzie. Po 120 s jedyny obecny wygrywa serię. Brak obu daje jedną dogrywkę czasową 120 s. Po niej obaj przegrywają bez dodatkowych bramek i bez awansu za ten mecz. Przeciwnik w kolejnej rundzie przechodzi automatycznie. Rozłączenie w grze na 30 s kosztuje jedną grę. Jeśli seria trwa, kolejna gra dostaje nowy termin 120 s.
- Widok turnieju pokazuje ustawienia, uczestników online, tabele, drabinkę, drogę zwycięzcy, następny mecz i listę spotkań. Widz może przejść na ławkę. Po serii wszyscy wracają do turnieju. Osobny czat turnieju ma limit 200 znaków, jedną wiadomość na sekundę, historię 50 wpisów oraz komunikaty o startach i wynikach.
- Socket.IO rozsyła aktualizacje w pokoju `t:KOD`. Jeden proces serwera szereguje zmiany. PostgreSQL zapisuje turnieje w `tournaments`, uczestników w `tournament_players`, serie i przejścia w `tournament_matches`. Każda gra ma `matches.tournament_match_id` i zmienia Elo oraz statystyki w tej samej transakcji co seria. Po restarcie gra w toku wraca do gotowości z nowym zegarem i stanem 0:0. Zakończone gry zostają w serii. Tryb pamięciowy nie przetrwa wyłączenia procesu.

## Boiska

Rejestr `public/shared/fields/` określa paletę, rysowanie, animację i celebrację każdego boiska. Przeglądarka zapamiętuje statyczny obraz, przyciemnia tło i rysuje grę oraz HUD na wierzchu. Efekty tła można lokalnie wyłączyć razem z dźwiękami stadionu i alarmu. Powtórki zachowują boisko. Podium korzysta z tła finału lub ostatniego meczu ligi.

Klasyczne jest darmowe. Bayern ma trybuny z szalikami, bawarskie romby, fajerwerki i szum tłumu, bez herbu. Plaża ma fale i mewę, Więzienie reflektor i syrenę, Dżungla świetliki, papugę i małpę, Kosmos paralaksę, kometę i UFO, Staw lilie i żabę, a Zima śnieżycę i bałwana.

W profilu widać wszystkie miniatury. Zablokowane boiska pokazują kłódkę i informację „Płatne”. Płatności nie są obsługiwane. Serwer sprawdza uprawnienia przed zapisem. Pokój używa boiska właściciela, gra z botem boiska człowieka, a w turnieju serwer losuje jeden z wyborów pary na serię. Obie strony i widzowie widzą ten sam wybór.

## Interfejs 1.0.0-alpha

**Profil → Ustawienia** grupuje czułość myszy, widoczność emotek i efekty tła. Muzyka i dźwięki pozostają w nagłówku. Kaczka i dodatki mają ten sam stopień powiększenia. Czerwono-biała odznaka Bayern zachowuje identyfikator dawnego emblematu.

W lobby każdy może otworzyć **Ustawienia pokoju** i przejrzeć zakładki Mecz, Znajdźki, Rundy oraz Ulti. Korona oznacza właściciela, tarcza administratora, klucz moderatora. Te trzy role pozwalają edytować zasady. Kolor słupków pokazuje jakość połączenia. Najedź na ikonę, aby odczytać szczegóły. Przy ustawieniach możesz też kliknąć znak zapytania. Okna zamkniesz krzyżykiem lub Esc. W meczu Esc zwalnia mysz.

Po zmianie `UNLOCK_ALL_FIELDS_FOR` uruchom ponownie proces z nową konfiguracją. W logu startowym sprawdź liczbę kont. Serwer sprawdza uprawnienia także podczas rozpoznania tokena w `/me` i przy dołączeniu do pokoju. Po logowaniu i zapisie profilu klient pobiera aktualną listę boisk.

## Wersja 1.0.2-alpha

Po zalogowaniu możesz odblokować na stałe jedno z sześciu płatnych boisk. Wybierz miniaturę i kliknij **Odblokuj**. Po zamknięciu okna wrócisz do niego przez **Profil i awatar → Odbierz darmowe boisko**. Odblokowane tło ustawisz w profilu. Klasyczne pozostaje darmowe, a Bayern jest poza promocją. Goście i konta z pełnym dostępem nie widzą oferty. Trwały zapis po restarcie wymaga PostgreSQL.

Kod pokoju działa niezależnie od wielkości liter. Zwykłe kody mają cztery litery lub cyfry bez 0, O, 1, I i L. Z szansą 25% serwer wybiera wolne słowo z listy `ROOM_WORDS` w `public/shared/config.js`. Słowa mogą zawierać I lub L. Gdy wszystkie są zajęte, serwer generuje zwykły kod. Zamknięcie pokoju zwalnia kod. Od wersji 1.1 nowe turnieje korzystają z tej samej puli kodów.

Najedź na plakietkę „Stworzone przez siaduck” pod wersją gry, żeby przywołać kaczkę. Pojawia się też sama co 20–40 sekund w menu, lobby i podczas gry. Dymek jest bezgłośny.

## Wersja 1.1.0-alpha

Cofnięcie czasu nie odnawia cegieł ani znajdźek. Przy krótkim locie wraca do serwisu. Po 0,5 s przewijania piłka czeka jeszcze 250 ms. Bez celu pasek zostaje pełny.

Co trzy punkty poza rundami specjalnymi pojawia się na zmianę mur albo po trzy skupiska trzech bloczków na każdej połowie. Pierwszy wariant jest losowy. Po sekundzie ostrzeżenia piłka rozbija bloczki. Paletki przechodzą przez nie swobodnie.

W podsumowaniu PvP wszyscy mogą wybrać Rewanż. Miejsca i ustawienia zostają, bany zaczynają się od nowa. Wyjście lub powrót do lobby anuluje głosowanie. Bot zawsze się zgadza.

Otwarte zapisy pokazują publiczne turnieje. Pole Kod rozpoznaje pokoje i turnieje. Nowe turnieje mają cztery znaki, stare linki nadal działają. Etykieta kodu kopiuje link. Powtórz turniej otwiera kolejną edycję z tymi samymi ustawieniami. Zaproszeni gracze zapisują się samodzielnie.

Silnik przypisuje każdej drużynie listę miejsc. W singlu są to A1 i B1. Historia debla zawiera uczestników wraz z drużyną i miejscem, a wyniki singla pozostają oddzielne.

### Debel 2 na 2

Wybierz tryb w ustawieniach przed utworzeniem pokoju. Domyślnie grasz 1 na 1. Turnieje pozostają singlowe. W deblu właściciel, admin i moderator mogą posadzić lub usunąć bota na wolnym miejscu. Gdy A1, A2, B1 i B2 są zajęte, wszyscy ludzie klikają Gotowy. Gra treningowa dobiera trzy boty z wybranego poziomu.

Obie drużyny banują równocześnie. Liczy się pierwszy prawidłowy wybór drużyny. Bot pomaga po 15 s, serwer po 20 s. Ruletka przydziela cztery różne ulti. Każdy ładuje własny pasek dwa razy szybciej. Cofnięcie czasu i Mur obronny chronią drużynę, Huragan działa w stronę rywali. Gwiazdki i znajdźki przypadają ostatniej odbijającej osobie. Zamrożenie i skrócenie działają na obu rywali. Obaj tracą też widoczność przy ukryciu piłki lub gracza.

Plansza ma 800 × 585 jednostek. Partnerzy startują w ¼ i ¾ wysokości, mogą się mijać w całej strefie 30%. Pierwsza napotkana krawędź odbija piłkę. Przy remisie decyduje odległość środka paletki od piłki. Serwis leci do drużyny, która straciła punkt.

Po 30 s pauzy gra toczy się bez brakującej paletki. Partner może się poddać po Esc. Powracający gracz wchodzi od kolejnej wymiany. Utrata obu graczy to walkower. Ranking par jest niezależny od singla. Ukończone mecze czterech zalogowanych osób zmieniają Elo pary od 1000 z K równym 32, niezależnie od kolejności partnerów. Mecze z gośćmi i botami oraz walkowery trafiają tylko do historii i statystyk debla.

**Zamiana** działa od razu. Wymieniasz z rywalem wysokość i odległość od własnej bramki. Obie paletki stoją 200 ms i ruszają z nowych pozycji. W deblu decyduje odległość w pionie od piłki najbliższej bramki rywali spośród lecących w jej stronę. Bez takiej piłki wybierany jest rywal najbliżej środka. Punkt drużyny w tej wymianie liczy się jako gol z ulti.

**Arnold** to opalona kaczka kulturysta z czarną opaską, napiętym skrzydłem i hantlem. Zajmuje ostatnie miejsce na liście skórek.

**Kaczork** to dostępny dla wszystkich oliwkowy ork z wysuniętą szczęką, kłami skierowanymi w górę, czarnym kokiem, jednym kolczastym naramiennikiem i toporem. W profilu możesz łączyć go z dodatkami i emblematami.

## Wersja 1.2.0-alpha

GRAJ otwiera wybór trybu. Klasyczny i Debel pozwalają wybrać grę ze znajomym lub botem. Turnieje pozostają klasyczne. W Rankingu, Rekordach i Historii każdy tryb ma własną zakładkę. Na telefonie możesz obejrzeć dostępne tryby i kibicować przez link lub kod.

### Trening

W Treningu i Królu piłka po odbiciu od paletki odchodzi pod kątem co najmniej 10° od poziomu. Przy trafieniu dokładnie w środek kierunek wyznacza pionowy ruch paletki. Przy nieruchomej paletce piłka leci tam, gdzie jest więcej miejsca, a przy remisie na przemian w dół i w górę.

Tylko w Treningu serwer porównuje wysokość środka paletki przy kolejnych odbiciach. Gdy różnica jest mniejsza niż 1 jednostka, zmienia kąt o losowe 4–8°. Jeśli wylosowany kierunek naruszyłby minimum 10°, odchylenie działa w drugą stronę. Pierwsze odbicie i odbicia po zmianie wysokości o co najmniej 1 jednostkę pozostają przewidywalne.

Start, kliknięcie na planszy i odliczanie rozpoczynają próbę z jednym życiem. Każde odbicie paletką daje punkt i podnosi prędkość o 6% do 999 km/h. Pełny mur stoi na środku. Działają dash i podkręt z machnięcia, bez ulti i losowych wydarzeń. Spacja lub Enter po próbie pozwala spróbować ponownie.

Serwer oblicza wynik i zapisuje próby. Ranking pokazuje po jednym najlepszym wyniku na konto lub identyfikator gościa w przeglądarce, top 50 i własne miejsce. Rekordy pokazują pierwszą dziesiątkę. Profil zawiera rekord, liczbę prób i maksymalną prędkość.

### Król

Dwóch graczy po lewej stronie dzieli strefę do 40% szerokości. Nie ma botów, ulti, znajdźek ani rund specjalnych. Działają dash i podkręt z machnięcia. Serwis z 55% szerokości leci do losowego gracza, potem do osoby, która straciła punkt. Gra toczy się do 5, 7 lub 11, opcjonalnie z przewagą dwóch.

Paletka z napisem RUCH odbiera piłkę. Traf w ścianę na 70% szerokości między 25% i 75% wysokości. Dopiero odbicie od niej zmienia kolejkę i kolor piłki. Jeśli rywal zablokuje piłkę lecącą do ściany, traci punkt („Poza kolejką”). Uderzający odpowiada za aut oraz za ponowny kontakt lub wylot za lewą krawędź przed odbiciem od ściany („Bez ściany”). Ciągły kontakt z paletką podczas oddalania się piłki jest częścią uderzenia. Gdy piłka wraca w lewo, kontakt liczy się ponownie. Przy dwóch kontaktach w jednym podkroku rozstrzyga przednia krawędź paletki mijana jako pierwsza w kierunku lotu. Po odbiciu od ściany pudło obciąża gracza w kolejce. Dotknięcie poza kolejką obciąża osobę, która dotknęła piłki. Elo Króla startuje od 1000 z K równym 32 i zmienia się tylko przy dwóch zalogowanych graczach.

Panel AUT pokazuje bieżącą wymianę i prędkość oraz rekordy osobiste i ogólne. Do wymiany liczą się odbicia obu paletek. Jej długość przypisujemy obu zalogowanym uczestnikom. Prędkość po odbiciu należy wyłącznie do autora strzału. Gość i widz widzą kreski zamiast własnych rekordów. Zalogowany gracz może ustanowić rekord także przeciw gościowi. W trakcie meczu panel pokazuje nowe wyniki od razu. Po meczu dwie listy top 10 korzystają ze statystyk wszystkich zapisanych meczów Króla.

Podczas odliczania, wymian i przerw po punkcie gra motyw w d-moll w tempie 156 BPM. W wyrównanej końcówce przyspiesza o 9%, a przy piłce meczowej dochodzi akcent basowy. Muzykę wraz z perkusją wyłącza przełącznik Muzyka.

W Królu obaj zalogowani uczestnicy rekordowej wymiany są podpisani w panelu AUT. Prędkość nadal przypisujemy tylko autorowi uderzenia. Serwer czeka na rekordy najwyżej 3 sekundy. Po przekroczeniu limitu zapisuje błąd i rozpoczyna mecz bez panelu rekordów osobistych i ogólnych. Późniejsze odpowiedzi nie zmieniają już stanu meczu.

W Królu i Treningu zatrzymanie piłki przy paletce trwa najwyżej 40 ms, a przy odbiciu z dasha 60 ms. Serwer wysyła stan w tym samym kroku symulacji co odbicie. Klient odejmuje pozostały czas zatrzymania z tego stanu przed ekstrapolacją.

### Reset Treningu w 1.2.3-alpha

Pierwszy start serwera z PostgreSQL po aktualizacji usuwa wszystkie dotychczasowe próby Treningu, w tym historię, rekordy i statystyki wynikające z tych prób. Wpis `reset-training-2026-12` w `app_migrations` i usunięcie prób są atomowe. Kolejne uruchomienia zachowują nowe wyniki. Reset nie obejmuje innych trybów.
