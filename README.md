# Duck Dong
Pong dla dwóch osób przy komputerach z myszką. [Projekt gry](docs/GAME_DESIGN.md) opisuje wszystkie etapy. Obecna wersja obejmuje etap 1.

## Lokalnie
Zainstaluj Node.js 20 lub nowszy i wykonaj w katalogu projektu

```sh
npm install
npm start
```

Otwórz http://localhost:3000 (lub port ustawiony w zmiennej PORT). Wpisz nick, utwórz pokój i skopiuj link. Otwórz go w drugiej karcie, podaj drugi nick i kliknij „Dołącz”. Do równoczesnej gry wygodniejsze są dwa okna obok siebie. Adres localhost działa tylko na tym samym komputerze.

Poruszaj myszką po planszy. Lewy gracz jest żółty, prawy turkusowy. Wygrywa pierwszy gracz z 7 punktami. Obaj wybierają „Rewanż”, aby zagrać ponownie. Po rozłączeniu otwórz ten sam link w tym samym profilu przeglądarki i dołącz w ciągu 30 sekund. Jeśli obie osoby grają w jednym profilu, najlepiej wrócić w oryginalnej karcie.

Uruchom `npm test` w katalogu projektu. Test sieciowy sam uruchamia serwer na wolnym porcie.

## Render.com
1. W panelu Render wybierz **New → Web Service** i połącz repozytorium GitHub.
2. Wybierz gałąź z grą, środowisko **Node** i darmowy plan **Free**. Pozostaw katalog główny repozytorium.
3. Ustaw **Build Command** na `npm install` i **Start Command** na `npm start`. Render ustawia PORT automatycznie.
4. Kliknij **Create Web Service**. Po wdrożeniu otwórz adres HTTPS usługi i wyślij znajomemu link z pokoju.

Darmowy serwer zasypia po 15 minutach bez ruchu i budzi się około minuty. Pokoje istnieją w pamięci jednego procesu. Restart lub ponowne wdrożenie kończy mecze.
