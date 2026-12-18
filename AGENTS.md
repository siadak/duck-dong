# Duck Dong
Przeglądarkowa gra 1 na 1 online. Przed każdą zmianą przeczytaj pełny projekt w docs/GAME_DESIGN.md.

- server/ liczy grę i zarządza pokojami. Klient w public/ i public/js/ wysyła tylko dane wejściowe i rysuje grę.
- public/shared/ zawiera fizykę i konfigurację. Stałe gry umieszczaj wyłącznie w public/shared/config.js.
- Bez frameworków frontendowych i bundlera bez wyraźnej potrzeby.
- Każda nowa mechanika wymaga testu w tests/.
- Instalacja `npm install`, uruchomienie `npm start`, testy `npm test`.
- Po każdym zadaniu krótko podsumuj zmiany, wyniki testów i znane problemy.
