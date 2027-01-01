# Eurojackpot-Tippgenerator

Eine Webseite, die Eurojackpot-Tipps aus Kombinationen baut, die schon öfter gemeinsam gezogen wurden: Paare, Drillinge oder Vierlinge, aufgefüllt mit ihren häufigsten Partnerzahlen.

Die Gewinnchance ändert sich dadurch nicht. Jeder Tipp hat dieselbe Jackpot-Chance von 1 zu 139.838.160.

## Benutzen

`index.html` im Browser öffnen. Die Seite braucht keinen Server und keine Installation. Nur die Schriftart kommt aus dem Internet, ohne Verbindung erscheint eine Ersatzschrift.

## Neue Ziehungen laden

Benötigt Python 3.9 oder neuer, keine weiteren Pakete.

```powershell
python aktualisieren.py
```

| Option | Wirkung |
|---|---|
| ohne | lädt nur neue Ziehungen nach |
| `--pruefen` | vergleicht zusätzlich alle Ziehungen mit euro-jackpot.net |
| `--komplett` | lädt alles seit März 2012 neu |

Das Skript schreibt `ziehungen.csv` und `ziehungen.js`. Einzelne Ziehungen lassen sich auch unten auf der Seite eintragen, sie bleiben dann nur in diesem Browser gespeichert.

## Tests

Benötigt Node.js.

```powershell
node --test
```

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | Seite mit Bedienung und Darstellung |
| `generator.js` | Statistik, Tipp-Erzeugung und Rückblick-Test |
| `aktualisieren.py` | lädt und prüft die Ziehungen |
| `ziehungen.js`, `ziehungen.csv` | alle Ziehungen seit dem 23.03.2012 |
| `test.mjs` | Tests für `generator.js` und die Ziehungsdaten |

## Datenquellen

Die Ziehungen stammen von [Veikkaus](https://www.veikkaus.fi/) und werden mit [euro-jackpot.net](https://www.euro-jackpot.net/de/gewinnzahlen-archiv-2026) abgeglichen. Die Häufigkeiten sind gegen die [Statistik von Lotto Hessen](https://www.lotto-hessen.de/eurojackpot/gewinnzahlen-quoten/statistiken) geprüft (Stand 29.12.2026).

Eurozahlen zählen erst ab dem 25.03.2022. Vorher wurden sie aus 8, dann aus 10 Zahlen gezogen, die 11 und 12 gab es noch nicht.
