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
- **Jak grać?** w menu i poczekalni pokazuje sterowanie i opisy z rejestrów. Pasek zyskuje 5–15% za odbicie, 10% po stracie punktu i 25% za gwiazdkę, także bez bonusów.
- Co 3 punkty rozbijaj cegły i celuj w otwory. Ściana znika po punkcie. Na dole widać szybkość najszybszej piłki w km/h. Smash i dash łączą się do 163 km/h.
- **Graj ze znajomym** otwiera ustawienia. Wybierz limit 5, 7 lub 11 punktów, bonusy, ścianę, rundy specjalne i wspólny specjal meczu (domyślnie losowy). Utwórz pokój i skopiuj link lub podaj sześcioznakowy kod. Rywal dołącza przez link albo **Dołącz kodem**, sprawdza ustawienia i klika **Graj**.
- Do testu lokalnego użyj dwóch kart jako goście lub dwóch oddzielnych profili przeglądarki, np. okna zwykłego i prywatnego. Adres localhost działa na jednym komputerze. Do gry na odległość użyj adresu HTTPS usługi.
- **Graj z botem** pozwala wybrać łatwy, średni lub trudny poziom i te same reguły. Rewanż zachowuje ustawienia.
- Po rozłączeniu wróć przez ten sam link w tym samym profilu przeglądarki przed upływem 30 s. Później tracisz mecz walkowerem. Mecze dwóch zalogowanych graczy zmieniają Elo. Bot trafia tylko do historii. Mecze z gościem są poza statystykami.

## Draft i pojedynek w wersji 0.4.0
Gospodarz wybiera tryb bonusów. **Banowanie** domyślnie usuwa 4 z 15 bonusów, **Wybieranie** pozostawia tylko 4 wskazane. **Losowe** losuje cztery bez draftu, a **Wyłączone** wyłącza bonusy. Gwiazdki pozostają dostępne.

W drafcie zaczyna gospodarz. Każdy wykonuje po dwa ruchy na zmianę. Najedź na bonus, kliknij kafelek i zatwierdź przyciskiem **Zbanuj** lub **Wybierz**. Po 20 s serwer losuje ruch. Bot odpowiada po 1–2 s. Rozłączenie zatrzymuje zegar. Rewanż rozpoczyna nowy draft lub losowanie.

Przed odliczaniem przez 4 s zobaczysz pojedynek awatarów, supermoc meczu i podsumowanie bonusów. Plansza skaluje się całkowicie, gdy mieści się co najmniej 960 × 540 px wraz z interfejsem. Osobna warstwa napisów uwzględnia gęstość pikseli ekranu.

## Sterowanie
Kliknij planszę, aby przejąć mysz. Pierwsze kliknięcie nie wywołuje ataku. Czułość 0,5–2,0 ustawisz w profilu albo przed utworzeniem pokoju. Przeglądarka zapamiętuje czułość i niezależne przełączniki muzyki oraz dźwięków. Muzyka rusza po interakcji ze stroną.

| Sterowanie | Działanie |
| --- | --- |
| Mysz | Steruj paletką we własnej strefie. Ruch pionowy podkręca piłkę, ruch do przodu wzmacnia odbicie. |
| Lewy przycisk | Przytrzymaj przez 0,25–1 s do odbicia, by wykonać smash do 2,2×. Przy kleju puść przycisk, żeby wystrzelić piłkę. |
| Prawy przycisk | Dash do środka o maks. 140 jednostek w 120 ms. Trafienie podczas zrywu lub do 80 ms później daje ×1,7. Odnowienie 1,5 s. |
| Spacja | Przy pełnym pasku uzbrój Superstrzał, Potrójny strzał lub Mur obronny. Traf w ciągu 3 s albo odzyskaj pasek. |
| Esc | Zwolnij mysz. Bot zaczeka, mecz PvP trwa dalej. Kliknij ponownie, żeby wrócić. |

Bez Pointer Lock gra korzysta z pozycji kursora nad planszą. Jeśli po Esc przeglądarka odrzuci natychmiastową próbę przejęcia myszy, odczekaj chwilę i kliknij ponownie.

## Render i Neon
1. W [Neon](https://console.neon.tech/) załóż konto i utwórz projekt na planie Free. Wybierz region blisko serwera Render. W **Connect** wybierz bazę i rolę z prawami do tworzenia tabel. Skopiuj pełny **Connection string** z hasłem, najlepiej z poolingiem, w formacie `postgresql://…`.
2. W [Render](https://dashboard.render.com/) wybierz **New → Web Service** i połącz repozytorium GitHub. Wybierz gałąź z grą, środowisko Node, plan Free i katalog główny. Ustaw **Build Command** na `npm install` oraz **Start Command** na `npm start`. Render ustawia PORT.
3. W **Environment** dodaj zmienną `DATABASE_URL` i wklej skopiowany adres bez cudzysłowów. Zachowaj go w tajemnicy. Nie dodawaj go do Git ani kodu klienta. Zapisz zmiany i uruchom wdrożenie.
4. Przy starcie serwer łączy się przez TLS z weryfikacją certyfikatu i tworzy brakujące tabele. Sprawdź log, adres `/version` i logowanie po restarcie. Błąd skonfigurowanej bazy zatrzymuje start. Wpisy utworzone wcześniej w pamięci nie przenoszą się automatycznie.
5. Udostępniaj adres HTTPS. Darmowy serwer Render zasypia po 15 minutach bez ruchu i budzi się około minuty. Pokoje i liczniki prób PIN pozostają w jednym procesie. Restart kończy aktywne mecze.
