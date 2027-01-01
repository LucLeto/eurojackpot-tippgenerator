"""Holt neue Eurojackpot-Ziehungen und schreibt ziehungen.csv und ziehungen.js.

Quelle:       Veikkaus (finnische Lotterie, in Helsinki wird gezogen), öffentliche JSON-Schnittstelle
Gegenprobe:   euro-jackpot.net (Jahresarchive), nur mit --pruefen

Aufruf:
    python aktualisieren.py              nur neue Ziehungen nachladen
    python aktualisieren.py --pruefen    zusätzlich alle Ziehungen mit der Zweitquelle vergleichen
    python aktualisieren.py --komplett   alles seit März 2012 neu laden

Benötigt nur Python 3.9 oder neuer, keine weiteren Pakete.
"""
import argparse
import csv
import http.client
import json
import re
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

ORDNER = Path(__file__).resolve().parent
CSV_DATEI = ORDNER / "ziehungen.csv"
JS_DATEI = ORDNER / "ziehungen.js"
ERSTE_ZIEHUNG = date(2012, 3, 23)

VEIKKAUS = "https://www.veikkaus.fi/api/draw-results/v1/games/EJACKPOT/draws/by-week/{}-W{:02d}"
ARCHIV = "https://www.euro-jackpot.net/de/gewinnzahlen-archiv-{}"


def euro_pool(tag):
    """Anzahl der Eurozahlen, aus denen an diesem Tag gezogen wurde."""
    if tag < date(2014, 10, 10):
        return 8
    if tag < date(2022, 3, 25):
        return 10
    return 12


def lade(url, kopf):
    for versuch in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=kopf), timeout=30) as antwort:
                return antwort.read().decode("utf-8")
        except urllib.error.HTTPError as fehler:
            if fehler.code == 404 or versuch == 3:
                raise
        except (OSError, http.client.HTTPException):
            if versuch == 3:
                raise
        time.sleep(2 * (versuch + 1))


def pruefe(tag, zahlen, euro):
    if tag.weekday() not in (1, 4):
        # Feiertage haben Ziehungen in Einzelfällen verschoben, deshalb nur ein Hinweis.
        print(f"  Hinweis: {tag} ist weder Dienstag noch Freitag")
    if len(set(zahlen)) != 5 or not all(1 <= z <= 50 for z in zahlen):
        raise ValueError(f"{tag}: ungültige Gewinnzahlen {zahlen}")
    if len(set(euro)) != 2 or not all(1 <= z <= euro_pool(tag) for z in euro):
        raise ValueError(f"{tag}: ungültige Eurozahlen {euro}")


def lade_woche(jahr_woche):
    jahr, woche = jahr_woche
    text = lade(VEIKKAUS.format(jahr, woche), {"X-ESA-API-Key": "ROBOT", "Accept": "application/json"})
    gefunden = {}
    for ziehung in json.loads(text):
        if ziehung.get("gameName") != "EJACKPOT" or not ziehung.get("results"):
            continue
        ergebnis = ziehung["results"][0]
        zahlen = sorted(int(z) for z in ergebnis.get("primary") or [])
        euro = sorted(int(z) for z in ergebnis.get("secondary") or [])
        if not zahlen:
            continue  # noch nicht gezogen
        # Helsinki liegt 2 bis 3 Stunden vor UTC; +3 h trifft sommers wie winters den richtigen Tag.
        tag = (datetime.fromtimestamp(ziehung["drawTime"] / 1000, timezone.utc) + timedelta(hours=3)).date()
        pruefe(tag, zahlen, euro)
        gefunden[tag] = (zahlen, euro)
    return gefunden


def wochen(von, bis):
    montag = von - timedelta(days=von.weekday())
    while montag <= bis:
        yield montag.isocalendar()[:2]
        montag += timedelta(days=7)


def lies_csv():
    if not CSV_DATEI.exists():
        return {}
    with CSV_DATEI.open(encoding="utf-8", newline="") as datei:
        zeilen = list(csv.reader(datei, delimiter=";"))[1:]
    return {date.fromisoformat(z[0]): ([int(x) for x in z[1:6]], [int(x) for x in z[6:8]]) for z in zeilen}


def schreibe(ziehungen):
    tage = sorted(ziehungen)
    with CSV_DATEI.open("w", encoding="utf-8", newline="") as datei:
        aus = csv.writer(datei, delimiter=";")
        aus.writerow(["Datum", "Z1", "Z2", "Z3", "Z4", "Z5", "Euro1", "Euro2"])
        for tag in tage:
            aus.writerow([tag.isoformat(), *ziehungen[tag][0], *ziehungen[tag][1]])
    zeilen = ",\n".join(
        f'["{tag.isoformat()}",{",".join(map(str, ziehungen[tag][0] + ziehungen[tag][1]))}]' for tag in tage
    )
    JS_DATEI.write_text(
        "// Erzeugt von aktualisieren.py: Datum, 5 Gewinnzahlen, 2 Eurozahlen\n"
        f"window.ZIEHUNGEN = [\n{zeilen}\n];\n",
        encoding="utf-8",
    )


def lies_archiv(jahr):
    html = lade(ARCHIV.format(jahr), {"User-Agent": "Mozilla/5.0"})
    gefunden = {}
    for zeile in re.findall(r"<tr\b.*?</tr>", html, re.S):
        treffer = re.search(r"/gewinnzahlen/(\d\d)-(\d\d)-(\d{4})", zeile)
        if not treffer:
            continue
        t, m, j = map(int, treffer.groups())
        gefunden[date(j, m, t)] = (
            sorted(int(z) for z in re.findall(r'class="ball"><span>(\d+)<', zeile)),
            sorted(int(z) for z in re.findall(r'class="euro"><span>(\d+)<', zeile)),
        )
    return gefunden


def vergleiche(ziehungen):
    zweit = {}
    for jahr in range(ERSTE_ZIEHUNG.year, max(ziehungen).year + 1):
        zweit.update(lies_archiv(jahr))
        time.sleep(0.5)
    abweichungen = 0
    for tag in sorted(set(ziehungen) | set(zweit)):
        if (tag in ziehungen) != (tag in zweit) and tag >= date.today() - timedelta(days=2):
            print(f"  Hinweis: {tag} steht erst in einer der beiden Quellen")
        elif ziehungen.get(tag) != zweit.get(tag):
            abweichungen += 1
            print(f"  Abweichung {tag}: Veikkaus {ziehungen.get(tag)} / Archiv {zweit.get(tag)}")
    print(f"Gegenprobe: {len(ziehungen)} Ziehungen bei uns, {len(zweit)} im Archiv, {abweichungen} Abweichungen")
    return abweichungen


def main():
    parser = argparse.ArgumentParser(description="Eurojackpot-Ziehungen aktualisieren")
    parser.add_argument("--komplett", action="store_true", help="alles seit 2012 neu laden")
    parser.add_argument("--pruefen", action="store_true", help="mit der Zweitquelle vergleichen")
    wahl = parser.parse_args()

    bestand = {} if wahl.komplett else lies_csv()
    start = max(bestand) if bestand else ERSTE_ZIEHUNG
    liste = list(wochen(start, date.today()))
    print(f"Lade {len(liste)} Woche(n) ab {start} ...")
    neu = {}
    with ThreadPoolExecutor(max_workers=4) as pool:
        for ergebnis in pool.map(lade_woche, liste):
            neu.update(ergebnis)

    for tag in sorted(set(neu) & set(bestand)):
        if neu[tag] != bestand[tag]:
            print(f"  Korrigiert {tag}: {bestand[tag]} -> {neu[tag]}")
    dazu = sorted(set(neu) - set(bestand))
    bestand.update(neu)
    if not bestand:
        sys.exit("Keine Ziehungen gefunden, Dateien bleiben unverändert.")
    schreibe(bestand)
    print(f"{len(dazu)} neue Ziehung(en), insgesamt {len(bestand)}, letzte vom {max(bestand):%d.%m.%Y}")
    if wahl.pruefen and vergleiche(bestand):
        sys.exit(1)


if __name__ == "__main__":
    main()
