# Historia wydań Duck Dong

## 0.1.0

- Pierwsze pokoje dla dwóch graczy, zaproszenia i powrót po rozłączeniu.
- Serwerowa fizyka, predykcja ruchu i testy opóźnienia.
- Dash, ładowane uderzenia i bonusy na planszy.

## 0.2.0

- Profile z PIN-em, awatary, Elo i zapis w PostgreSQL.
- Gra z botem, rundy specjalne, muzyka i przejmowanie myszy.
- Obsługa chwilowej utraty połączenia z bazą.

## 0.3.0

- Czytelniejsze moce i zmieniony dash.
- Wspólny specjal meczu oraz rozbijana ściana.

## 0.4.0

- Draft bonusów i animowana zapowiedź pojedynku.
- Osobne płótno na wynik i napisy w rozdzielczości ekranu.

## 0.5.0

- Smash i Podkręt do zebrania oraz dash pod prawym przyciskiem.
- Bany wspólnego ulti i osiem mocy pod spacją.
- Wolniejsze ładowanie paska oraz zwalnianie piłki z Kleju lewym przyciskiem.

## 0.6.0

- Lobby z poczekalnią dla widzów i gotowością graczy.
- Nowe znajdźki, zmiany ulti i statystyki po meczu.

## 0.7.0

- Role, czat, ławka widzów i start po kliknięciu.
- Niewidzialność, delikatna rotacja po mocnym ruchu oraz usunięcie potrójnego strzału.
- Pule i częstotliwości rund specjalnych oraz muzyka reagująca na wynik.

## 0.8.0

- Łączenie efektów mocy, progi POWER i ULTRA oraz stopniowe wytracanie prędkości.
- Dwukolumnowe ustawienia i reset CLASSIC.

## 0.9.0

- Przewaga dwóch punktów, sygnalizacja piłki meczowej i emotki.
- Powtórki najważniejszych goli i poprawiona widoczność efektów.

## 0.10.0

- Turnieje z ligą, grupami, drabinką i seriami spotkań.
- Wybór boisk w profilu i wskazówki rejestracji dla nowych osób.

## 1.0.0-alpha

- Wspólna czcionka pixelowa, suwaki, dymki i zamykanie okien przez X lub Esc.
- Większy podgląd awatara, odznaka Bayern i lokalne ustawienia w profilu.
- Odświeżanie uprawnień do boisk przy sesjach z tokenem.
- Prostsze lobby i pięć częstotliwości znajdźek, w tym dwie naraz w CHAOS.
- Powtórki dwóch ostatnich odbić z prędkością i nazwą mocy.

## 1.0.1-alpha

- Przywrócono odstępy w menu i wyrównano przyciski, pole kodu pokoju oraz awatar z nickiem.
- Legenda ma równe ikony i separatory, a na węższych ekranach zajmuje dwa wiersze. Stopka zachowuje wyśrodkowany przycisk wylogowania.
- Połączono arkusze stylów i ograniczono reguły formularzy do odpowiednich paneli.

## 1.0.2-alpha

- Dodano podpis Siaduck i animowaną kaczkę w stopce.
- Konta bez pełnego dostępu mogą jednorazowo odblokować wybrane boisko poza Bayernem.
- Ustawiono tytuł strony DUCKDONG.
- Skrócono kody pokoi do czterech znaków i dodano losowanie słów.

## 1.1.0-alpha

- Cofnięcie czasu zastępuje Magnes. Przeszkody i mur pojawiają się na zmianę.
- Rewanż po zgodzie graczy, wspólne pole kodu, otwarte zapisy i kolejne edycje turniejów.
- Silnik drużynowy i debel 2 na 2 z botami, banami drużyn, historią, statystykami i Elo par. Domyślnym trybem pozostaje 1 na 1.
- Zamiana jako ósme ulti, z przeniesieniem sterowania i blokadą ruchu na 200 ms.
- Kaczork do wyboru w profilu, z obsługą dodatków i emblematów.

## 1.2.0-alpha

- GRAJ z czterema kafelkami i osobnymi zakładkami wyników.
- Trening z jednym życiem, rekordami gości i kont oraz limitem technicznym 999 km/h.
- Król z naprzemiennym odbijaniem o ścianę, sygnalizacją kolejki i osobnym Elo.

## 1.2.1-alpha

- Król pokazuje bieżącą wymianę, osobiste i ogólne rekordy wymian i prędkości oraz dwa zestawienia top 10. Profil podaje maksymalną prędkość.
- Nowy motyw muzyczny Króla i poprawione położenie opcji przewagi w formularzu.
- Kaczork ma nową sylwetkę, kły skierowane w górę, jeden naramiennik i topór.

## 1.2.2-alpha

- Król wysyła stan od razu po odbiciu i ogranicza zatrzymanie piłki do 40 ms lub 60 ms po dashu.
- Wspólny rekord wymiany pokazuje oba nicki. Odczyt rekordów trwa najwyżej 3 sekundy.
- Nowa skórka Arnold i dopasowane dodatki Kaczorka.
- Plakietka „Stworzone przez siaduck” pod numerem wersji. Kaczka pojawia się także podczas meczu.

## 1.2.3-alpha

- **Jednorazowy reset rekordów Treningu.** Pierwszy start z PostgreSQL usuwa wszystkie wcześniejsze próby, historię i powiązane statystyki Treningu. Poprzednia wersja pozwalała zdobywać punkty bez poruszania paletką. Kolejne restarty zachowują nowe wyniki.
- Trening i Król mają minimalny kąt odbicia 10°. Tylko w Treningu kolejne trafienia przy niezmienionej wysokości paletki dostają losowe odchylenie 4–8°.
- W Treningu serwer od razu wysyła stan po odbiciu. Zatrzymanie trwa do 40 ms lub do 60 ms po dashu, jak w Królu.
