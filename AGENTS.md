# Duck Dong
Przeglądarkowa gra 1 na 1 online. Przed każdą zmianą przeczytaj pełny projekt w docs/GAME_DESIGN.md.

- server/ liczy grę i zarządza pokojami. Klient w public/ i public/js/ wysyła tylko dane wejściowe i rysuje grę.
- public/shared/ zawiera fizykę i konfigurację. Stałe gry umieszczaj wyłącznie w public/shared/config.js.
- Bez frameworków frontendowych i bundlera bez wyraźnej potrzeby.
- Każda nowa mechanika wymaga testu w tests/.
- Instalacja `npm install`, uruchomienie `npm start`, testy `npm test`.
- Po każdym zadaniu krótko podsumuj zmiany, wyniki testów i znane problemy.

## Wersja 0.2
- Profile, sesje, wynik i Elo obsługuje serwer. Nie odsyłaj PIN-u ani skrótu PIN-u. Nie zapisuj sekretów i adresów baz w repozytorium.
- Utrzymuj identyczny interfejs server/memory.js i server/postgres.js. Produkcja używa DATABASE_URL z TLS. Integrację sprawdzaj na oddzielnej bazie TEST_DATABASE_URL. Wynik i aktualizacja obu graczy to jedna transakcja.
- server/bot.js korzysta ze wspólnej fizyki. Rundy są w server/rounds/, specjale, bonusy i warstwy awatara w public/shared/. Rejestry wczytują moduły na serwerze.
- public/js/pointer.js obsługuje przejęcie myszy. Testuj też sterowanie bez blokady. Pauza po Esc dotyczy tylko bota.
- Przy zmianach w UI sprawdź ścieżki gościa, profilu i zaproszenia. Zachowaj zgodność GET /version ze stopką.
