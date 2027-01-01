"""Holt neue Ziehungen und schreibt sie als CSV (alle Ziehungen) und JS (für die Seite).

Eurojackpot:          ziehungen.csv, ziehungen.js
    Quelle:           Veikkaus (finnische Lotterie, in Helsinki wird gezogen), öffentliche JSON-Schnittstelle
    Gegenprobe:       euro-jackpot.net (Jahresarchive), nur mit --pruefen
Spiel 77 und SUPER 6: losnummern.csv, losnummern.js
    Quelle:           lotto.de, öffentliche JSON-Schnittstelle

Aufruf:
    python aktualisieren.py              nur neue Ziehungen nachladen
    python aktualisieren.py --pruefen    zusätzlich alle Eurojackpot-Ziehungen mit der Zweitquelle vergleichen
    python aktualisieren.py --komplett   alles neu laden (rund 6000 Abrufe, dauert einige Minuten)

Benötigt nur Python 3.9 oder neuer, keine weiteren Pakete.
"""
import argparse
import csv
import http.client
import json
import os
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
LOS_CSV = ORDNER / "losnummern.csv"
LOS_JS = ORDNER / "losnummern.js"
ERSTES_SPIEL77 = date(1975, 1, 4)

VEIKKAUS = "https://www.veikkaus.fi/api/draw-results/v1/games/EJACKPOT/draws/by-week/{}-W{:02d}"
ARCHIV = "https://www.euro-jackpot.net/de/gewinnzahlen-archiv-{}"
LOTTO_DE = "https://www.lotto.de/api/stats/entities.lotto/draws/{}"

# An diesen Tagen liefert lotto.de Platzhalter oder die Nummer einer anderen Ziehung.
# Richtige Werte laut WestLotto-Archiv, bestätigt durch weitere Archive.
KORREKTUREN = {
    (date(2000, 8, 2), "super6"): "804461",
    (date(2000, 12, 16), "game77"): "8137818",
    (date(2005, 12, 28), "game77"): "5033491",
}


def melde(art, text):
    """Gibt einen Hinweis oder Fehler aus. Auf GitHub steht er dann auch in der Übersicht des Laufs."""
    if os.environ.get("GITHUB_ACTIONS"):
        print(f"::{'error' if art == 'Fehler' else 'warning'}::{text}")
    else:
        print(f"  {art}: {text}")


def euro_pool(tag):
    """Anzahl der Eurozahlen, aus denen an diesem Tag gezogen wurde."""
    if tag < date(2014, 10, 10):
        return 8
    if tag < date(2022, 3, 25):
        return 10
    return 12


def lade(url, kopf, pausen=(3, 15, 45)):
    """Ruft die Adresse ab. Nach einem Fehler folgt je Pause (in Sekunden) ein neuer Versuch."""
    for pause in (*pausen, None):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=kopf), timeout=30) as antwort:
                return antwort.read().decode("utf-8")
        except urllib.error.HTTPError as fehler:
            if fehler.code == 404 or pause is None:
                raise
        except (OSError, http.client.HTTPException):
            if pause is None:
                raise
        time.sleep(pause)


def pruefe_alter(spiel, letzte):
    """Zwischen zwei Ziehungen liegen höchstens 4 Tage. Sind es mehr, liefert die Quelle nichts Neues."""
    if (date.today() - letzte).days > 4:
        raise ValueError(f"{spiel}: letzte Ziehung vom {letzte:%d.%m.%Y}, seitdem fehlt mindestens eine")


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
    html = lade(ARCHIV.format(jahr), {"User-Agent": "Mozilla/5.0"}, pausen=(3,))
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
    leer = not gefunden and jahr < date.today().year
    if leer or any(len(zahlen) != 5 or len(euro) != 2 for zahlen, euro in gefunden.values()):
        raise OSError(f"Archivseite {jahr} nicht lesbar")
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


def lade_losnummer(tag):
    """Gewinnnummern von Spiel 77 und SUPER 6 an diesem Tag, leerer Text bei keiner Ziehung."""
    zeit = int(datetime(tag.year, tag.month, tag.day, tzinfo=timezone.utc).timestamp() * 1000)
    antwort = json.loads(lade(LOTTO_DE.format(zeit), {"User-Agent": "Mozilla/5.0", "Accept": "application/json"}))
    nummern = []
    for spiel, stellen in (("game77", 7), ("super6", 6)):
        nummer = next((z[spiel]["numbers"] for z in antwort if z.get(spiel) and z[spiel].get("numbers")), "")
        nummer = KORREKTUREN.get((tag, spiel), nummer)
        if nummer and not re.fullmatch(rf"\d{{{stellen}}}", nummer):
            raise ValueError(f"{tag}: ungültige Nummer {nummer!r} ({spiel})")
        if nummer and not nummer.strip("0"):
            print(f"  Hinweis: {tag} hat bei lotto.de nur Nullen ({spiel}), wird übersprungen")
            nummer = ""
        nummern.append(nummer)
    return tag, tuple(nummern)


def lies_losnummern():
    if not LOS_CSV.exists():
        return {}
    with LOS_CSV.open(encoding="utf-8", newline="") as datei:
        return {date.fromisoformat(z[0]): (z[1], z[2]) for z in list(csv.reader(datei, delimiter=";"))[1:]}


def schreibe_losnummern(nummern):
    tage = sorted(nummern)
    with LOS_CSV.open("w", encoding="utf-8", newline="") as datei:
        aus = csv.writer(datei, delimiter=";")
        aus.writerow(["Datum", "Spiel77", "SUPER6"])
        aus.writerows([tag.isoformat(), *nummern[tag]] for tag in tage)
    # Die Seite braucht nur die Häufigkeit jeder Ziffer an jeder Stelle.
    spiele = []
    for i, (name, stellen) in enumerate((("spiel77", 7), ("super6", 6))):
        gezogen = [tag for tag in tage if nummern[tag][i]]
        ziffern = [[0] * 10 for _ in range(stellen)]
        for tag in gezogen:
            for stelle, ziffer in enumerate(nummern[tag][i]):
                ziffern[stelle][int(ziffer)] += 1
        zeilen = ",\n".join(f"    {json.dumps(z)}" for z in ziffern)
        spiele.append(
            f'  {name}: {{ n: {len(gezogen)}, von: "{gezogen[0]}", bis: "{gezogen[-1]}", ziffern: [\n{zeilen}\n  ] }}'
        )
    LOS_JS.write_text(
        "// Erzeugt von aktualisieren.py: je Stelle von links, wie oft die Ziffern 0 bis 9 gezogen wurden\n"
        "window.LOSNUMMERN = {\n" + ",\n".join(spiele) + "\n};\n",
        encoding="utf-8",
    )


def aktualisiere_losnummern(komplett):
    bisher = lies_losnummern()
    bestand = {} if komplett else dict(bisher)
    start = max(bestand) if bestand else ERSTES_SPIEL77
    tage = [start + timedelta(days=i) for i in range((date.today() - start).days + 1)]
    tage = [tag for tag in tage if tag.weekday() in (2, 5)]  # gezogen wird mittwochs und samstags
    print(f"Spiel 77 und SUPER 6: prüfe {len(tage)} Tag(e) ab {start} ...")
    with ThreadPoolExecutor(max_workers=5) as pool:
        neu = {tag: nummern for tag, nummern in pool.map(lade_losnummer, tage) if any(nummern)}
    dazu = len(set(neu) - set(bisher))
    bestand.update(neu)
    sortiert = sorted(bestand)
    for i, name in enumerate(("Spiel 77", "SUPER 6")):
        vorher, jetzt = (sum(1 for nummern in stand.values() if nummern[i]) for stand in (bisher, bestand))
        if jetzt < max(vorher, 1):
            raise ValueError(f"{name}: nur {jetzt} statt mindestens {max(vorher, 1)} Ziehungen gefunden, nichts geändert")
        # lotto.de führte schon einmal die Nummer der Nachbarziehung.
        for a, b in zip(sortiert, sortiert[1:]):
            if (a in neu or b in neu) and bestand[a][i] and bestand[a][i] == bestand[b][i]:
                raise ValueError(
                    f"{name} hat am {b} dieselbe Nummer wie am {a}, nichts geändert. "
                    "Bitte prüfen und die richtige Nummer in KORREKTUREN eintragen"
                )
    vergangen = [tag for tag in tage if tag <= max(bestand) and tag < date.today()]
    luecke = next((tag for tag in vergangen if not all(bestand.get(tag, [""]))), None)
    if luecke and not komplett:
        raise ValueError(
            f"Am {luecke} fehlt eine Nummer, nichts geändert. "
            "Bleibt das so, bitte die richtige Nummer in KORREKTUREN eintragen"
        )
    schreibe_losnummern(bestand)
    print(f"{dazu} neue Ziehung(en), insgesamt {len(bestand)}, letzte vom {max(bestand):%d.%m.%Y}")
    pruefe_alter("Spiel 77 und SUPER 6", max(bestand))


def aktualisiere_eurojackpot(komplett, pruefen):
    bestand = {} if komplett else lies_csv()
    # Zwei Wochen zurück, damit auch spät gemeldete oder berichtigte Ziehungen ankommen.
    start = max(bestand) - timedelta(days=14) if bestand else ERSTE_ZIEHUNG
    liste = list(wochen(start, date.today()))
    print(f"Eurojackpot: lade {len(liste)} Woche(n) ab {start} ...")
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
        raise ValueError("keine Ziehungen gefunden, nichts geändert")
    schreibe(bestand)
    print(f"{len(dazu)} neue Ziehung(en), insgesamt {len(bestand)}, letzte vom {max(bestand):%d.%m.%Y}")
    if pruefen:
        try:
            abweichungen = vergleiche(bestand)
        except (OSError, http.client.HTTPException) as grund:
            # Die Zweitquelle sperrt manche Server. Der nächste Vergleich umfasst wieder alle Ziehungen.
            abweichungen = 0
            melde("Hinweis", f"Gegenprobe mit euro-jackpot.net nicht möglich: {grund}")
        if abweichungen:
            raise ValueError(f"{abweichungen} Abweichung(en) zur Zweitquelle, bitte prüfen")
    pruefe_alter("Eurojackpot", max(bestand))


def main():
    parser = argparse.ArgumentParser(description="Eurojackpot-Ziehungen aktualisieren")
    parser.add_argument("--komplett", action="store_true", help="alles neu laden")
    parser.add_argument("--pruefen", action="store_true", help="Eurojackpot mit der Zweitquelle vergleichen")
    wahl = parser.parse_args()

    fehler = False
    for quelle, aktualisiere, *optionen in (
        ("Veikkaus", aktualisiere_eurojackpot, wahl.komplett, wahl.pruefen),
        ("lotto.de", aktualisiere_losnummern, wahl.komplett),
    ):
        try:
            aktualisiere(*optionen)
        except Exception as grund:  # Fällt eine Quelle aus, soll die andere trotzdem aktualisiert werden.
            melde("Fehler", f"{quelle}: {grund if isinstance(grund, (OSError, ValueError)) else repr(grund)}")
            fehler = True
    sys.exit(1 if fehler else 0)


if __name__ == "__main__":
    main()
