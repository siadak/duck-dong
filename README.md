# Duck Dong
Przeglądarkowy Pong 1 na 1 ze znajomym lub botem. Gra wymaga myszy i klawiatury. [Projekt gry](docs/GAME_DESIGN.md) opisuje mechaniki i synchronizację.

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
- **Graj ze znajomym** otwiera ustawienia. Wybierz limit 5, 7 lub 11 punktów, znajdźki, ścianę, rundy specjalne i wspólne ulti (domyślnie Bany). Utwórz pokój i skopiuj link lub podaj sześcioznakowy kod. Rywal dołącza przez link albo **Dołącz kodem**, sprawdza ustawienia i zajmuje wolne miejsce.
- Do testu lokalnego użyj dwóch kart jako goście lub dwóch oddzielnych profili przeglądarki, np. okna zwykłego i prywatnego. Adres localhost działa na jednym komputerze. Do gry na odległość użyj adresu HTTPS usługi.
- **Graj z botem** pozwala wybrać łatwy, średni lub trudny poziom i te same reguły. Rewanż zachowuje ustawienia.
- Po rozłączeniu wróć przez ten sam link w tej samej karcie przed upływem 30 s. Później tracisz mecz walkowerem. Mecze dwóch zalogowanych graczy zmieniają Elo. Mecze z botem są w historii i statystykach. Mecze z gościem są poza statystykami.

## Pokój i losowanie w wersji 0.6.0

Gospodarz zajmuje A. Link lub kod prowadzi do poczekalni dla 8 widzów. Wybierz wolną drużynę A lub B i kliknij **Gotowy**. Zmiana miejsca zeruje gotowość. Gdy obaj gracze są gotowi, zaczyna się mecz. Widzowie oglądają wszystkie fazy bez sterowania. Ich rozłączenie nie pauzuje gry. Po 15 s podsumowania wszyscy wracają do lobby. Rewanż wymaga ponownej gotowości. Bot pomija lobby.

W trybie **Bany** obaj gracze jednocześnie wykluczają po jednym z 7 ulti przez wspólne 20 s. Pierwsze zgłoszenie wygrywa konflikt, druga osoba wybiera ponownie. Bot banuje losowo po 1–2 s. Rozłączenie gracza zatrzymuje zegar. Serwer uzupełnia brakujące bany i losuje z pozostałej piątki. Ruletka z tykaniem pokazuje wynik przez 2,5 s. **Losowe** pomija bany, wskazanie konkretnego ulti pomija też ruletkę. Potem następują pojedynek (4 s) i odliczanie (3 s).

## Znajdźki

Domyślnie włączone. Każda wymiana, także specjalna, ma 50% szans na jedną znajdźkę w środkowej części planszy po 2–6 s od serwisu. Znika po 10 s lub przy punkcie. Zbiera ją piłka dla ostatniego odbijającego. Gwiazdki działają niezależnie.

- Deska daje na 10 s +50% długości Tobie lub −35% rywalowi z równą szansą.
- Zamrożenie unieruchamia rywala na 1 s.
- Znikająca piłka po 1,5 s znika rywalowi na 2 s. Zbierający widzi blady zarys.
- Super uderzenie wzmacnia następne odbicie ×1,8 do 1,25 × MAX. Pojawia się SUPER! i czerwona smuga.
- Podkręt nadaje następnemu odbiciu spin 6 rad/s zgodnie z ruchem pionowym, przy bezruchu ku środkowi planszy.

## Wyniki i sieć

Po meczu porównasz wynik, zmianę Elo, czas gry z przerwami między punktami, najdłuższą wymianę, maksymalną prędkość, trafienia z dasha, użycia ulti, znajdźki, gwiazdki i punkty w rundach specjalnych. Profil pokazuje bilans, procent wygranych, rekordy, serie zwycięstw, najczęstsze ulti w wygranych bez walkoweru i mecze według poziomu bota. **Rekordy** pokazują po 10 najlepszych profili według prędkości, liczby odbić i serii, z datą pierwszego osiągnięcia. Liczą się zapisane gry PvP i z botem. Tylko PvP zmienia Elo. Statystyki szczegółowe są w `matches.settings.stats` od wersji 0.6.0.

Nowe kaczki to Policjant, Strażak, Tęczowa kaczka, Imprezowa diva i Złoty wojownik z animowaną aurą. Każda obsługuje dodatki.

Ping RTT jest mierzony co 2 s. Zielony oznacza poniżej 60 ms, żółty 60–119 ms, czerwony od 120 ms. F3 pokazuje ping, FPS, czas ostatniego kroku serwera i błąd pozycji dla potwierdzonego wejścia. Przekroczenie 16 ms trafia do logu. Limit ruchu paletki wynosi 1500 jednostek/s.

Teleport przenosi piłkę do lustrzanego X z odstępem co najmniej 120 jednostek przed rywalem i błyskiem 250 ms. Cień leci pod kątem różniącym się o 12°, jest lekko przygaszony i migocze. Nie odbija się od paletki, nie zbiera przedmiotów i nie punktuje.

## Sterowanie
Kliknij planszę, aby przejąć mysz. Pierwsze kliknięcie nie wywołuje ataku. Czułość 0,5–2,0 ustawisz w profilu albo przed utworzeniem pokoju. Przeglądarka zapamiętuje czułość i niezależne przełączniki muzyki oraz dźwięków. Muzyka rusza po interakcji ze stroną.

| Sterowanie | Działanie |
| --- | --- |
| Mysz | Steruj paletką we własnej strefie. Ruch do przodu wzmacnia odbicie. |
| Lewy przycisk | Przejmij mysz. |
| Prawy przycisk | Dash do środka o maks. 140 jednostek w 120 ms. Trafienie podczas zrywu lub do 80 ms później daje ×1,7. Odnowienie 1,5 s. |
| Spacja | Przy pełnym pasku Magnes, Gigant i Huragan działają od razu. Superstrzał, Mur obronny, Teleport i Cień wymagają odbicia w ciągu 3 s. |
| Esc | Zwolnij mysz. Bot zaczeka, mecz PvP trwa dalej. Kliknij ponownie, żeby wrócić. |

Bez Pointer Lock gra korzysta z pozycji kursora nad planszą. Jeśli po Esc przeglądarka odrzuci natychmiastową próbę przejęcia myszy, odczekaj chwilę i kliknij ponownie.

## Render i Neon
1. W [Neon](https://console.neon.tech/) załóż konto i utwórz projekt na planie Free. Wybierz region blisko serwera Render. W **Connect** wybierz bazę i rolę z prawami do tworzenia tabel. Skopiuj pełny **Connection string** z hasłem, najlepiej z poolingiem, w formacie `postgresql://…`.
2. W [Render](https://dashboard.render.com/) wybierz **New → Web Service** i połącz repozytorium GitHub. Wybierz gałąź z grą, środowisko Node, plan Free i katalog główny. Ustaw **Build Command** na `npm install` oraz **Start Command** na `npm start`. Render ustawia PORT.
3. W **Environment** dodaj zmienną `DATABASE_URL` i wklej skopiowany adres bez cudzysłowów. Zachowaj go w tajemnicy. Nie dodawaj go do Git ani kodu klienta. Zapisz zmiany i uruchom wdrożenie.
4. Przy starcie serwer łączy się przez TLS z weryfikacją certyfikatu i tworzy brakujące tabele. Sprawdź log, adres `/version` i logowanie po restarcie. Błąd skonfigurowanej bazy zatrzymuje start. Wpisy utworzone wcześniej w pamięci nie przenoszą się automatycznie.
5. Udostępniaj adres HTTPS. Darmowy serwer Render zasypia po 15 minutach bez ruchu i budzi się około minuty. Pokoje i liczniki prób PIN pozostają w jednym procesie. Restart kończy aktywne mecze.
