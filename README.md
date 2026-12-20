# Duck Dong

[Historia wydań](CHANGELOG.md) · [Zrzuty ekranów](docs/alpha/)

Przeglądarkowy Pong 1 na 1 lub 2 na 2 ze znajomymi i botami. Gra wymaga myszy i klawiatury. [Projekt gry](docs/GAME_DESIGN.md) opisuje mechaniki i synchronizację.

## Lokalnie
Zainstaluj Node.js 20 lub nowszy. W katalogu projektu wykonaj

```sh
npm install
npm start
```

Otwórz http://localhost:3000 (lub port wskazany w `PORT`). Stopka i `GET /version` pokazują wersję pakietu oraz pierwsze siedem znaków `RENDER_GIT_COMMIT` albo `dev`.

Bez `DATABASE_URL` serwer ostrzega o użyciu pamięci. Restart usuwa wtedy także profile, sesje, historię i ranking. Uruchom `npm test`, żeby sprawdzić grę lokalnie. Podanie `TEST_DATABASE_URL` włącza dodatkowe testy integracyjne na osobnej, pustej bazie testowej. Testy tworzą tabele i wpisy. Nie wskazuj bazy produkcyjnej.

## Profil i mecz
- Załóż profil z nickiem długości 3–16 znaków i czterocyfrowym PIN-em albo wybierz **Graj jako gość**. Nie używaj PIN-u do banku. Nie ma odzyskiwania PIN-u przez e-mail. Pięć nieudanych prób logowania blokuje następne na dany nick w oknie 10 minut.
- Na innym urządzeniu użyj tego samego nicku i PIN-u. Na współdzielonym komputerze wyloguj się z menu po grze. W profilu możesz zmienić kaczkę, dodatek i emblemat.
- **Jak grać?** w menu i poczekalni pokazuje ulti, znajdźki i rundy. Za odbicie dostajesz 2,5–7,5% paska ulti, po stracie punktu 5%, za gwiazdkę 12,5%.
- Co 3 punkty rozbijaj cegły i celuj w otwory. Ściana znika po punkcie. Na dole widać szybkość najszybszej piłki w km/h.
- **GRAJ → Klasyczny lub Debel → Ze znajomym** otwiera ustawienia. Wybierz limit 5, 7 lub 11 punktów, znajdźki, przeszkody, rundy specjalne i w singlu wspólne ulti (domyślnie Bany). Utwórz pokój i skopiuj link lub podaj czteroznakowy kod. Rywal dołącza przez link albo **Dołącz kodem**, sprawdza ustawienia i zajmuje wolne miejsce.
- Do testu lokalnego użyj dwóch kart jako goście lub dwóch oddzielnych profili przeglądarki, np. okna zwykłego i prywatnego. Adres localhost działa na jednym komputerze. Do gry na odległość użyj adresu HTTPS usługi.
- **GRAJ → Klasyczny lub Debel → Z botem** pozwala wybrać łatwy, średni lub trudny poziom i te same reguły. Rewanż zachowuje ustawienia.
- Po rozłączeniu wróć przez ten sam link w tej samej karcie przed upływem 30 s. Później tracisz mecz walkowerem. Mecze dwóch zalogowanych graczy zmieniają Elo. Mecze z botem są w historii i statystykach. Mecze z gościem są poza statystykami.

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

Teleport przenosi piłkę do lustrzanego X z odstępem co najmniej 120 jednostek przed rywalem i błyskiem 250 ms. Cień leci pod kątem różniącym się o 12°, jest lekko przygaszony i migocze. Nie odbija się od paletki, nie zbiera przedmiotów i nie punktuje.

## Sterowanie
Kliknij planszę, aby przejąć mysz. Pierwsze kliknięcie nie wywołuje ataku. Czułość 0,5–2,0 ustawisz w profilu. Przeglądarka zapamiętuje czułość i niezależne przełączniki muzyki oraz dźwięków. Muzyka rusza po interakcji ze stroną.

| Sterowanie | Działanie |
| --- | --- |
| Mysz | Steruj paletką we własnej strefie. Ruch do przodu wzmacnia odbicie. |
| Lewy przycisk | Przejmij mysz. |
| Prawy przycisk | Dash do środka o maks. 140 jednostek w 120 ms. Trafienie podczas zrywu lub do 80 ms później daje ×1,7. Odnowienie 1,5 s. |
| Spacja | Przy pełnym pasku Cofnięcie czasu, Zamiana, Gigant i Huragan działają od razu. Superstrzał, Mur obronny, Teleport i Cień wymagają odbicia w ciągu 3 s. |
| Esc | Zwolnij mysz. Bot zaczeka, mecz PvP trwa dalej. Kliknij ponownie, żeby wrócić. |

Bez Pointer Lock gra korzysta z pozycji kursora nad planszą. Jeśli po Esc przeglądarka odrzuci natychmiastową próbę przejęcia myszy, odczekaj chwilę i kliknij ponownie.

## Render i Neon
1. W [Neon](https://console.neon.tech/) załóż konto i utwórz projekt na planie Free. Wybierz region blisko serwera Render. W **Connect** wybierz bazę i rolę z prawami do tworzenia tabel. Skopiuj pełny **Connection string** z hasłem, najlepiej z poolingiem, w formacie `postgresql://…`.
2. W [Render](https://dashboard.render.com/) wybierz **New → Web Service** i połącz repozytorium GitHub. Wybierz gałąź z grą, środowisko Node, plan Free i katalog główny. Ustaw **Build Command** na `npm install` oraz **Start Command** na `npm start`. Render ustawia PORT.
3. W **Environment** dodaj zmienną `DATABASE_URL` i wklej skopiowany adres bez cudzysłowów. Zachowaj go w tajemnicy. Nie dodawaj go do Git ani kodu klienta. Zapisz zmiany i uruchom wdrożenie.
4. Przy starcie serwer łączy się przez TLS z weryfikacją certyfikatu i tworzy brakujące tabele. Sprawdź log, adres `/version` i logowanie po restarcie. Błąd skonfigurowanej bazy zatrzymuje start. Wpisy utworzone wcześniej w pamięci nie przenoszą się automatycznie.
5. Udostępniaj adres HTTPS. Darmowy serwer Render zasypia po 15 minutach bez ruchu i budzi się około minuty. Pokoje i liczniki prób PIN pozostają w jednym procesie. Restart kończy aktywne mecze.

## Końcówka meczu i oglądanie w wersji 0.9.0

- **Przewaga 2 punktów** jest domyślnie wyłączona. Po jej włączeniu trzeba osiągnąć limit i prowadzić co najmniej dwoma punktami. Przy grze do 7 wynik 7–6 nie kończy meczu, 8–6 kończy. Nie ma górnej granicy. Złota piłka daje 2 punkty.
- Przy serwisie napis **PIŁKA MECZOWA** trwa 1,5 s. Ramka pulsuje do końca wymiany w kolorze gracza, który może wygrać, lub na biało przy szansie obu. Muzyka wyrównanej końcówki korzysta z tej samej reguły. Wysokość dźwięku odbicia rośnie o oktawę od serwisu do 220 km/h. Ściany i cegły brzmią ciszej.
- Po rozłączeniu widać nick i licznik do walkowera po 30 s. Po powrocie do wymiany obowiązuje odliczanie 3 s. **F** przełącza pełny ekran. Urządzenia bez precyzyjnego wskaźnika pozwalają oglądać z linku, korzystać z konta i pisać na czacie.
- **1–4** wysyła emotkę nad paletką lub na ławce na 1,5 s, najwyżej raz na 3 s. W profilu można ukryć emotki innych osób.
- **Niewidzialność** pokazuje rywalowi dym, kolor całej strefy i upływ czasu zamiast pozycji paletki. **Znikająca piłka** po 1,5 s znika na 2 s. Widać dym, winietę, przekreślone oko z licznikiem i błysk powrotu. Właściciel widzi półprzezroczysty obiekt, widz pełny.
- Po golu z ulti lub zwycięskim punkcie serwer wstrzymuje grę. Powtórka zaczyna się przy przedostatnim odbiciu lub na początku krótszej wymiany i obejmuje do 4 s akcji. Trwa 5–8 s łącznie z końcowym zatrzymaniem na 0,5 s. Zwykłe tempo to 0,4×. Krótkie akcje zwalniają bardziej, a przy długich przyspiesza środek. Napisy po odbiciach pokazują km/h i nazwę aktywnego ulti. **Spacja** lub **Pomiń** oddaje głos za zakończeniem powtórki. Potrzebne są oba głosy, bot głosuje automatycznie. Widzowie nie głosują.

## Turnieje i boiska w wersji 0.10.0

Pierwszy raz na stronie? Wybierz nick i PIN, a następnie **Zarejestruj się**. Jeśli masz konto, wybierz **Masz już konto? Zaloguj się**. Na urządzeniu, na którym używano konta, domyślnie otwiera się logowanie. Gość nadal może rozegrać zwykły mecz i kibicować.

1. W menu wybierz **Turnieje → Utwórz turniej**. Ustaw nazwę, pojemność 4–32, format, BO1 lub BO3, osobną serię finałową do BO5 i zasady meczu. Udostępnij link `/t/KOD`.
2. Każdy zawodnik wybiera **Zapisz się**, także organizator, jeśli chce grać. Przed startem można się wypisać. Organizator może usuwać graczy i odwołać turniej. Start od trzech osób.
3. Domyślnie 3–4 osoby grają ligę, od 5 osób są grupy z awansem dwóch najlepszych i drabinka. Można też od razu zagrać pojedynczą eliminację. Za serię jest jeden punkt. Remisy rozstrzygają bilans, zdobyte bramki, bezpośrednie spotkania i losowanie. Przegrani półfinałów grają o brąz.
4. Po wezwaniu kliknij **Graj** w ciągu 2 minut. Jeśli nie wejdzie nikt, po kolejnych 2 minutach obaj przegrywają. Rozłączenie na 30 s oznacza przegraną jednej gry. Przerwa między grami trwa 10 s. Każda gra liczy się do Elo i statystyk. Telefon i gość mają dostęp do tabel, czatu oraz opcji **Oglądaj**.

**Profil i awatar → Boisko** pozwala wybrać darmowe Klasyczne lub odblokowane tło. W pokoju decyduje właściciel, z botem gracz, w turnieju losujemy spośród dwóch wyborów. **Efekty tła** wyłączają animacje i dźwięki boiska lokalnie. Zakupy nie są dostępne.

Opcjonalna zmienna serwera `UNLOCK_ALL_FIELDS_FOR` zawiera nicki oddzielone przecinkami, bez rozróżniania wielkości liter. Przy starcie, logowaniu, każdym `/me` i dołączeniu z tokenem serwer zapisuje wszystkie odblokowania w `players.unlocked_fields`. Usunięcie nicku z listy nie cofa zapisanego dostępu. Wybrane boisko przechowuje `players.field`.

Uruchamiaj jedną instancję serwera. Do trwałego zapisu turniejów ustaw `DATABASE_URL`. Schemat aktualizuje się przy starcie. Po restarcie trwające gry zaczynają się od 0:0 z nowym terminem zgłoszenia i dotychczasowym wynikiem serii. Bez PostgreSQL restart usuwa dane. Testy integracyjne używają wyłącznie osobnej bazy `TEST_DATABASE_URL`.

### Zrzuty z Chromium

Ta sama sytuacja na każdym boisku pozwala porównać widoczność piłki, paletek, znajdźki, gwiazdki, ściany i wyniku.

| Klasyczne | Bayern |
| --- | --- |
| ![Klasyczne](docs/fields/classic.png) | ![Bayern](docs/fields/bayern.png) |
| Plaża | Więzienie |
| ![Plaża](docs/fields/beach.png) | ![Więzienie](docs/fields/prison.png) |
| Dżungla | Kosmos |
| ![Dżungla](docs/fields/jungle.png) | ![Kosmos](docs/fields/space.png) |
| Staw | Zima |
| ![Staw](docs/fields/pond.png) | ![Zima](docs/fields/winter.png) |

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

**Kaczork** to dostępny dla wszystkich oliwkowy ork z kłami, kolczastym naramiennikiem i toporem. W profilu możesz łączyć go z dodatkami i emblematami.

## Wersja 1.2.0-alpha

GRAJ otwiera wybór trybu. Klasyczny i Debel pozwalają wybrać grę ze znajomym lub botem. Turnieje pozostają klasyczne. W Rankingu, Rekordach i Historii każdy tryb ma własną zakładkę. Na telefonie możesz obejrzeć dostępne tryby i kibicować przez link lub kod.

### Trening

W Treningu i Królu piłka po odbiciu od paletki odchodzi pod kątem co najmniej 10° od poziomu. Przy trafieniu dokładnie w środek kierunek wyznacza pionowy ruch paletki. Przy nieruchomej paletce piłka leci tam, gdzie jest więcej miejsca, a przy remisie na przemian w dół i w górę.

Tylko w Treningu serwer porównuje wysokość środka paletki przy kolejnych odbiciach. Gdy różnica jest mniejsza niż 1 jednostka, zmienia kąt o losowe 4–8°. Jeśli wylosowany kierunek naruszyłby minimum 10°, odchylenie działa w drugą stronę. Pierwsze odbicie i odbicia po zmianie wysokości o co najmniej 1 jednostkę pozostają przewidywalne.

Start, kliknięcie na planszy i odliczanie rozpoczynają próbę z jednym życiem. Każde odbicie paletką daje punkt i podnosi prędkość o 6% do 999 km/h. Pełny mur stoi na środku. Działają dash i podkręt z machnięcia, bez ulti i losowych wydarzeń. Spacja lub Enter po próbie pozwala spróbować ponownie.

Serwer oblicza wynik i zapisuje próby. Ranking pokazuje po jednym najlepszym wyniku na konto lub identyfikator gościa w przeglądarce, top 50 i własne miejsce. Rekordy pokazują pierwszą dziesiątkę. Profil zawiera rekord, liczbę prób i maksymalną prędkość.

### Król

Dwóch graczy po lewej stronie dzieli strefę do 40% szerokości. Nie ma botów, ulti, znajdźek ani rund specjalnych. Działają dash i podkręt z machnięcia. Serwis z 55% szerokości leci do losowego gracza, potem do osoby, która straciła punkt. Gra toczy się do 5, 7 lub 11, opcjonalnie z przewagą dwóch.

Paletka z napisem RUCH odbiera piłkę. Traf w ścianę na 70% szerokości między 25% i 75% wysokości. Dopiero odbicie od niej zmienia kolejkę i kolor piłki. Za aut lub ponowny kontakt przed ścianą odpowiada uderzający. Po odbiciu od ściany pudło obciąża gracza w kolejce. Dotknięcie poza kolejką obciąża osobę, która dotknęła piłki. Elo Króla startuje od 1000 z K równym 32 i zmienia się tylko przy dwóch zalogowanych graczach.
