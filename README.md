# Eurojackpot-Tippgenerator

Eine Webseite, die Eurojackpot-Tipps aus Kombinationen baut, die schon öfter gemeinsam gezogen wurden: Paare, Drillinge oder Vierlinge, aufgefüllt mit ihren häufigsten Partnerzahlen. Dazu gibt es eine Losnummer für Spiel 77 und SUPER 6 aus den Ziffern, die an jeder Stelle am häufigsten gezogen wurden.

Die Gewinnchance ändert sich dadurch nicht. Jeder Tipp hat dieselbe Jackpot-Chance von 1 zu 139.838.160, und auch jede Losnummer ist gleich wahrscheinlich.

## Benutzen

`index.html` im Browser öffnen. Die Seite braucht keinen Server und keine Installation. Nur die Schriftart kommt aus dem Internet, ohne Verbindung erscheint eine Ersatzschrift.

## Sprachen

Die Seite gibt es in den Sprachen aller 19 Teilnehmerländer und auf Englisch. Sie richtet sich nach dem Browser und lässt sich oben umstellen. Passt keine Sprache, erscheint Englisch. Die Losnummer gibt es nur auf Deutsch, weil Spiel 77 und SUPER 6 nur in Deutschland gespielt werden.

Die Texte stehen in `sprachen/`, je Sprache eine Datei. `de.js` ist die Vorlage: Ein neuer Text kommt zuerst dort hinein, dann in die anderen Dateien. Fehlt er irgendwo, schlagen die Tests fehl. Für eine weitere Sprache genügt eine neue Datei und ihre Zeile in `index.html`.

## Neue Ziehungen laden

Eine [GitHub Action](.github/workflows/aktualisieren.yml) lädt neue Ziehungen von selbst: mittwochs und samstags früh die Eurojackpot-Ziehung vom Vorabend, donnerstags und sonntags Spiel 77 und SUPER 6. Sie vergleicht die Eurojackpot-Ziehungen mit der Zweitquelle, führt die Tests aus und schreibt Neues direkt auf `main`. Danach genügt `git pull`.

Unter Actions → „Ziehungen aktualisieren“ → „Run workflow“ startet sie auch von Hand. Schlägt ein Lauf fehl, steht der Grund in seiner Übersicht:

| Meldung | Was zu tun ist |
|---|---|
| Lottoseite antwortet nicht, oder eine Ziehung fehlt | meist nichts, der nächste Lauf holt sie nach |
| Abweichung zur Zweitquelle | Ziehung nachsehen. Die Zahlen von Veikkaus sind schon gespeichert |
| Nummer von Spiel 77 oder SUPER 6 fehlt oder ist doppelt | bleibt es dabei, die richtige Nummer in `aktualisieren.py` unter `KORREKTUREN` eintragen |

Ist nur die Zweitquelle nicht erreichbar oder nicht lesbar, erscheint eine Warnung, und der nächste Lauf holt den Vergleich nach.

Von Hand geht es auch auf dem eigenen Rechner. Vor dem nächsten `git pull` die so geladenen Daten mit `git restore *.csv ziehungen.js losnummern.js` verwerfen, sonst bricht es ab. Benötigt Python 3.9 oder neuer, keine weiteren Pakete.

```powershell
python aktualisieren.py
```

| Option | Wirkung |
|---|---|
| ohne | lädt nur neue Ziehungen nach |
| `--pruefen` | vergleicht zusätzlich alle Eurojackpot-Ziehungen mit euro-jackpot.net |
| `--komplett` | lädt alles neu, rund 6000 Abrufe in einigen Minuten |

Das Skript schreibt `ziehungen.csv` und `ziehungen.js` für Eurojackpot, `losnummern.csv` und `losnummern.js` für Spiel 77 und SUPER 6. Einzelne Eurojackpot-Ziehungen lassen sich auch unten auf der Seite eintragen, sie bleiben dann nur in diesem Browser gespeichert.

## Tests

Benötigt Node.js.

```powershell
node --test
```

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | Seite mit Bedienung und Darstellung |
| `sprachen/` | Texte der Seite, je Sprache eine Datei |
| `generator.js` | Statistik, Tipp-Erzeugung, Losnummer und Rückblick-Test |
| `aktualisieren.py` | lädt und prüft die Ziehungen |
| `.github/workflows/aktualisieren.yml` | führt `aktualisieren.py` viermal pro Woche auf GitHub aus |
| `ziehungen.js`, `ziehungen.csv` | alle Eurojackpot-Ziehungen seit dem 23.03.2012 |
| `losnummern.csv` | alle Gewinnnummern von Spiel 77 (seit 1975) und SUPER 6 (seit 1991) |
| `losnummern.js` | daraus gezählte Ziffern je Stelle |
| `test.mjs` | Tests für `generator.js`, die Ziehungsdaten und die Sprachdateien |

## Datenquellen

Die Ziehungen stammen von [Veikkaus](https://www.veikkaus.fi/) und werden mit [euro-jackpot.net](https://www.euro-jackpot.net/de/gewinnzahlen-archiv-2026) abgeglichen. Die Häufigkeiten sind gegen die [Statistik von Lotto Hessen](https://www.lotto-hessen.de/eurojackpot/gewinnzahlen-quoten/statistiken) geprüft (Stand 29.12.2026).

Eurozahlen zählen erst ab dem 25.03.2022. Vorher wurden sie aus 8, dann aus 10 Zahlen gezogen, die 11 und 12 gab es noch nicht.

Die Gewinnnummern von Spiel 77 und SUPER 6 stammen von lotto.de. Sie sind mit dem [WestLotto-Archiv](https://www.westlotto.de/service/downloads/downloads.html) (bis Ende 2021) und mit lottozahlen.cloud abgeglichen (Stand 30.12.2026). An drei Tagen (02.08.2000, 16.12.2000 und 28.12.2005) liefert lotto.de falsche Nummern, das Skript ersetzt sie durch die Werte von WestLotto.
