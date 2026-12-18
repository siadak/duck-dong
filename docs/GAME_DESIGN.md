# Duck Dong – projekt gry

Duck Dong to Pong 1 na 1 online w przeglądarce, nastawiony na umiejętności. Gramy na komputerze, myszką, ze znajomymi przez link. Grafika: pixel art z kaczkami, rysowany w kodzie.

## Plansza
- Pozioma, jednostki logiczne 800 x 450, skalowana do okna z zachowaniem proporcji.
- Gracz lewy i prawy. Punkt zdobywa się, gdy piłka minie krawędź za przeciwnikiem.
- Mecz do 7 punktów.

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

## Sterowanie
- Ruch myszy: paletka.
- Lewy przycisk przytrzymany: ładowanie smasha.
- Prawy przycisk: dash.
- Spacja: specjal.
- Menu kontekstowe przeglądarki wyłączone na planszy.

## Smash (etap 2)
- Ładowanie do 1 s; podczas ładowania paletka porusza się o 40% wolniej i świeci.
- Odbicie naładowaną paletką mnoży prędkość piłki do 1.8x, zależnie od czasu ładowania.
- Kolejne smashe tego samego gracza w jednej wymianie dają coraz mniejszy przyrost (każdy o 25% słabszy), żeby jeden gracz nie rozkręcał piłki w nieskończoność.

## Dash (etap 2)
- Krótki zryw paletki (ok. 120 ms) w kierunku ruchu kursora, odnowienie 2 s, widoczny wskaźnik odnowienia.

## Podkręcenie (etap 2)
- Pionowa prędkość paletki w chwili uderzenia nadaje piłce rotację. Tor piłki wygina się, rotacja słabnie z czasem.
- Ruch paletki w stronę piłki w chwili uderzenia dodaje piłce trochę prędkości.

## Pasek specjala (etap 3)
- Ładuje się z każdym odbiciem i trochę po straconym punkcie.
- Pełny pasek + spacja: najbliższe odbicie jest specjalem.
- Pierwszy specjal, Superstrzał: bardzo szybka, mocno podkręcona piłka, długi hitstop, mocne efekty.
- System ma pozwalać dodawać kolejne specjale (osobny plik na specjal).

## Ściana ze szczeliną (etap 3)
- Co kilka punktów na środku planszy pojawia się pionowa ściana ze szczeliną 2,5 raza szerszą niż piłka, w losowej wysokości.
- Ściana znika po 20 s albo po zdobyciu punktu.

## Bonusy (etap 4)
- Pojawiają się w losowych miejscach środkowej części planszy (poza strefami paletek), co 8–15 s, maks. 2 naraz.
- Zbiera się je, trafiając piłką. Bonus dostaje gracz, który ostatni odbił tę piłkę.
- Każdy bonus to osobny plik w rejestrze: id, nazwa, ikona pixel art, czas działania, cel (ja/rywal), funkcje apply i remove. Dodanie bonusu = jeden nowy plik.
- Ustawienie pokoju: bonusy włączone lub wyłączone.
- Lista startowa (do potwierdzenia):
  1. Długa paletka: +50% długości, 10 s
  2. Krótka paletka rywala: -35% długości, 10 s
  3. Moc+: Twoje odbicia +30% prędkości, 10 s
  4. Moc- rywala: odbicia rywala -25%, 10 s
  5. Multiball: +2 piłki do końca wymiany
  6. Tarcza: jednorazowa ściana za Twoją paletką
  7. Klej: następna piłka przykleja się do paletki, wystrzał lewym przyciskiem
  8. Odwrócone sterowanie rywala: 5 s
  9. Mgła na połowie rywala: 6 s
  10. Zamrożenie rywala: 1 s
  11. Niewidzialna piłka: znika w połowie drogi do rywala, jeden przelot
  12. Wielka piłka: średnica x2, 10 s
  13. Kacza piłka: piłka zmienia się w kaczkę i leci zygzakiem, jeden przelot
  14. Ładowarka: +50% paska specjala
  15. Spowolnienie: piłki lecące w Twoją stronę -30% prędkości, 6 s

## Wygląd i dźwięk
- Pixel art: gra rysowana na niskiej rozdzielczości wewnętrznej (480 x 270) i skalowana bez wygładzania (imageSmoothingEnabled = false, image-rendering: pixelated). Fizyka liczy się w jednostkach 800 x 450, niezależnie od rysowania.
- Sprite'y zapisane w kodzie jako tablice znaków z paletą kolorów.
- Kaczka-maskotka na ekranie startowym, mała kaczka cieszy się po zdobytym punkcie.
- Kolory graczy: lewy żółty, prawy turkusowy. Ciemne tło.
- Czcionka pixel: „Press Start 2P” z Google Fonts.
- Efekty: ślad za piłką, iskry przy odbiciu, wstrząs ekranu przy mocnych uderzeniach (siła zależna od prędkości), błysk przy punkcie.
- Dźwięki generowane przez Web Audio (bez plików): odbicie, ściana, punkt, odliczanie. Przycisk wyciszenia.

## Online
- Pokój przez link (/?room=KOD), kod 6 znaków. Nick zapamiętany w localStorage.
- Gra startuje po odliczaniu 3, 2, 1, gdy jest dwóch graczy. Trzecia osoba widzi „Pokój jest pełny”.
- Rozłączenie: gra pauzuje, drugi gracz widzi komunikat. Powrót tym samym linkiem w ciągu 30 s przywraca gracza na jego miejsce; potem pokój się zamyka. Po powrocie podczas wymiany lub przerwy po punkcie gra wznawia się po 3 s odliczania z zachowaniem wyniku i pozycji piłki.
- Po meczu ekran wyniku i „Rewanż”, nowa gra startuje, gdy obaj klikną.

## Technika
- Node.js 20+, Express, Socket.IO. Jeden serwer serwuje też frontend.
- Frontend: czysty HTML, CSS, JavaScript (moduły ES), canvas, bez frameworków i bundlera.
- Serwer jest jedynym źródłem prawdy: symulacja 60 razy na sekundę, wysyłka stanu 30 razy na sekundę.
- Klient wysyła docelową pozycję paletki (ok. 30 razy na sekundę) i akcje (przyciski). Co klatkę przewiduje ruch własnej paletki z takim samym limitem prędkości jak serwer. Każdej wysłanej pozycji docelowej nadaje rosnący numer `seq` i przez maksymalnie 2 s pamięta przewidzianą pozycję z chwili wysłania. Serwer odsyła ostatni przyjęty numer dla każdego gracza w `acks`. Przy nowym potwierdzeniu klient dodaje do bieżącej pozycji 20% różnicy między pozycją serwera a zapamiętaną i usuwa starsze wpisy. Przy błędzie powyżej 100 jednostek lub braku wpisu przyjmuje pozycję serwera.
- Tylko paletka rywala korzysta z bufora interpolacji 100 ms. Klient ekstrapoluje piłki z najnowszego stanu przez maksymalnie 150 ms od odbioru, uwzględniając hitstop i odbicia od górnej i dolnej ściany. Potem zatrzymuje je do kolejnej aktualizacji.
- Kolizje piłki z paletką liczone tak, żeby szybka piłka ani szybka paletka nie przelatywały przez siebie (podkroki symulacji albo test odcinka ruchu).
- Stałe gry (prędkości, rozmiary, czasy) w jednym pliku konfiguracyjnym.
- Hosting: Render.com, darmowy plan.

## Etapy
1. Podstawa: pokoje, ruch paletki 2D, piłka z przyspieszaniem i hitstopem, punkty, pixel art, efekty, dźwięki.
2. Smash, dash, podkręcenie.
3. Pasek specjala i Superstrzał, ściana ze szczeliną.
4. Bonusy i ustawienia pokoju.
