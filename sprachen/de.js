// Deutsch, zugleich Vorlage für die anderen Sprachen.
// {name} ist ein Platzhalter. Ein Eintrag mit one/other (je nach Sprache auch two/few/many) richtet sich nach {n}.
(globalThis.SPRACHEN ??= {}).de = {
  name: "Deutsch",
  sprache: "Sprache",
  titel: "Eurojackpot-Tippgenerator",
  einleitung: "Baut Tipps aus Zahlen, die schon öfter <strong>gemeinsam</strong> gezogen wurden.",
  stand: {
    one: "Grundlage: {n} Ziehung vom {von} bis {bis}.",
    other: "Grundlage: {n} Ziehungen vom {von} bis {bis}.",
  },

  // Einstellungen
  aufbauen: "Tipps aufbauen auf",
  modus2: "Paaren",
  modus3: "Drillingen",
  modus4: "Vierlingen",
  modus1: "Einzelzahlen",
  moduszufall: "Reinem Zufall",
  text2: "Kern ist ein häufig gezogenes Paar. Dazu kommen Zahlen, die oft mit ihm gezogen wurden.",
  text3: "Kern sind drei Zahlen, die schon mehrfach zusammen kamen. Dazu kommen ihre häufigsten Partner.",
  text4: "Kern sind vier Zahlen, die mindestens zweimal zusammen kamen. Davon gibt es nur wenige. Passt keiner, wird ein Drilling oder Paar genommen.",
  text1: "Jede Zahl wird für sich nach Häufigkeit gewählt, ohne auf Kombinationen zu achten.",
  textzufall: "Alle Zahlen sind gleich wahrscheinlich, wie beim normalen Quicktipp. Gut zum Vergleichen.",
  auswahl: "Auswahl",
  streng: "Nur Spitzenreiter",
  mittel: "Häufige",
  locker: "Breiter gestreut",
  zeitraum: "Zeitraum",
  alle: "Alle seit 2012",
  neu: "Seit {ab}",
  letzte100: "Letzte 100",
  anzahl: "Anzahl Tipps",
  neueTipps: "Neue Tipps",
  vorherige: "Vorherige",
  alleKopieren: "Alle kopieren",
  tippsAlsText: "Tipps als Text",

  // Tipps
  tipp: "Tipp {nr}",
  mal: { one: "{n}-mal", other: "{n}-mal" },
  euro: "Euro",
  behalten: "Behalten",
  tippBehalten: "Tipp {nr} behalten",
  tippAnsage: "Tipp {nr}: {zahlen}. Eurozahlen: {euro}.",
  kernAnsage: "Kern: {zahlen}.",
  aufSchein: "Auf dem Schein zeigen",
  erklaerung: "Gefüllte Kugeln sind der Kern: Diese Zahlen kamen schon mehrfach zusammen. Tippe einen Tipp an, um ihn auf dem Schein zu sehen. „{behalten}“ schützt ihn beim nächsten Erzeugen.",

  // Meldungen
  neueAnsage: {
    one: "Ein neuer Tipp: {zahlen}.",
    other: "{n} neue Tipps. Der erste: {zahlen}.",
  },
  geaendert: "Einstellungen geändert. Sie gelten ab den nächsten Tipps.",
  alleBehalten: "Alle Tipps sind auf „{behalten}“ gestellt. Löse einen oder erhöhe die Anzahl.",
  keinTipp: "Mit diesen Wunschzahlen und dieser Auswahl gibt es keinen weiteren Tipp.",
  wenigerTipps: {
    one: "Mit diesen Wunschzahlen und dieser Auswahl gibt es nur einen weiteren Tipp.",
    other: "Mit diesen Wunschzahlen und dieser Auswahl gibt es nur {n} weitere Tipps.",
  },
  kern43: "Hier kam kein passender Vierling mehrfach vor. Kern ist deshalb ein Drilling.",
  kern42: "Hier kam kein passender Vierling mehrfach vor. Kern ist deshalb ein Paar.",
  kern32: "Hier kam kein passender Drilling mehrfach vor. Kern ist deshalb ein Paar.",
  keinKern: "Mit diesen Wunschzahlen kam keine Kombination mehrfach vor. Aufgefüllt wird mit ihren häufigsten Partnern.",
  kopiert: "Tipps kopiert.",
  kopierenGesperrt: "Kopieren ist hier gesperrt. Der Text unten ist schon markiert.",

  // Spielschein
  oftAlle: "So oft wurde jede Zahl gezogen",
  oftMit: "So oft kam jede Zahl zusammen mit {zahlen}",
  kreuze: "Kreuze: Tipp {nr}. Je kräftiger die Farbe, desto öfter.",
  antippen: "Einmal antippen: Zahl ist immer dabei (dicker Rand). Zweimal: nie dabei. Dreimal: wieder frei. Gilt ab den nächsten Tipps.",
  freigeben: "Alle freigeben",
  eurozahlen: "Eurozahlen",
  eurozahlenMit: "Eurozahlen zusammen mit {zahl}",
  euroHinweis: "Eurozahlen zählen erst ab dem {ab}. Vorher gab es nur 8, dann 10 davon; 11 und 12 wirkten sonst zu Unrecht selten.",
  gezogen: { one: "{n}-mal gezogen", other: "{n}-mal gezogen" },
  gemeinsam: { one: "{n}-mal gemeinsam gezogen", other: "{n}-mal gemeinsam gezogen" },
  immerDabei: "immer dabei",
  nieDabei: "nie dabei",
  angekreuzt: "angekreuzt",

  // Ranglisten
  spitzenpaar: {
    one: "{zahlen} sind das häufigste Paar: {n}-mal zusammen gezogen",
    other: "{zahlen} sind das häufigste Paar: {n}-mal zusammen gezogen",
  },
  haeufigste: "Die häufigsten Kombinationen",
  listenHinweis: "Antippen übernimmt die Kombination als Wunschzahlen auf den Schein.",
  paare: "Paare",
  drillinge: "Drillinge",
  vierlinge: "Vierlinge",
  euroPaare: "Eurozahlen-Paare",
  uebernehmen: "Als Wunschzahlen übernehmen",
  gleichauf: {
    one: "Eine weitere kam ebenfalls {mal}.",
    other: "{n} weitere kamen ebenfalls {mal}.",
  },
  keineKombi: "In diesem Zeitraum kam keine Kombination mehrfach vor.",

  // Gewinnchance
  chanceTitel: "Die Gewinnchance bleibt immer gleich",
  chanceText: "So stehen die Chancen auf den Jackpot bei jedem Tipp, ob häufig gezogen oder nie. Die Kugeln haben kein Gedächtnis. Der Generator wählt nach Statistik aus, er sagt nichts voraus.",
  musterText: "Auch ein Spitzenpaar ist kein Muster: 34 und 49 kamen in den ersten {ziehungen} Ziehungen 20-mal zusammen. In {lotterien} simulierten Lotterien mit je {ziehungen} rein zufälligen Ziehungen kam das häufigste Paar in {anteil} der Fälle ebenfalls auf 20 oder mehr.",

  // Rückblick-Test
  testTitel: "Rückblick-Test",
  wirdBerechnet: "Wird berechnet …",
  neuBerechnet: "Wird neu berechnet …",
  frageMethode: "Hätte diese Methode früher geholfen?",
  frageZufall: "Hätte der reine Zufall früher geholfen?",
  testErgebnis: {
    one: "Für {n} Ziehung seit {datum} wurden je 5 Tipps nur aus den Ziehungen davor gebaut. Ergebnis: {schnitt} Richtige pro Tipp, der Zufall bringt {zufall}.",
    other: "Für {n} Ziehungen seit {datum} wurden je 5 Tipps nur aus den Ziehungen davor gebaut. Ergebnis: {schnitt} Richtige pro Tipp, der Zufall bringt {zufall}.",
  },
  richtige: { one: "{n} Richtige", other: "{n} Richtige" },
  dreiOderMehr: "3 oder mehr",
  testErklaerung: "Obere Balken: dein Aufbau und deine Auswahl, mit allen Ziehungen davor und ohne Wunschzahlen. Untere Balken: reiner Zufall, rechnerisch.",
  schwankungNormal: "Abweichungen bis etwa {spanne} Richtige sind normale Schwankung.",
  schwankungGroesser: "Die Abweichung ist etwas größer als üblich ({spanne}). Das kommt in etwa einem von 20 Durchläufen auch bei reinem Zufall vor.",

  // Ziehung nachtragen
  nachtragTitel: "Ziehung nachtragen",
  nachtragText: "Fehlt die neueste Eurojackpot-Ziehung, kannst du sie hier eintragen. Sie zählt sofort mit und bleibt in diesem Browser gespeichert.",
  datum: "Datum",
  fuenfZahlen: "5 Gewinnzahlen",
  zweiEuro: "2 Eurozahlen",
  eintragen: "Eintragen",
  entfernen: "Entfernen",
  fehlerDatum: "Bitte ein Datum angeben.",
  fehlerZahlen: "Bitte 5 verschiedene Gewinnzahlen von 1 bis 50 angeben.",
  fehlerEuro: "Bitte 2 verschiedene Eurozahlen von 1 bis 12 angeben.",
  fehlerEnthalten: "Die Ziehungen bis {datum} sind schon enthalten.",
  fehlerZukunft: "Dieses Datum liegt in der Zukunft.",
  fehlerDoppelt: "Diese Ziehung ist schon eingetragen.",
  fehlerTag: "Der {datum} ist ein {wochentag}. Gezogen wird dienstags und freitags.",
  keinSpeicher: "Dein Browser erlaubt hier kein Speichern. Der Eintrag gilt nur, bis du die Seite schließt.",

  // Fußzeile
  quellen: "Eurojackpot-Ziehungen: {veikkaus}, abgeglichen mit {archiv} und der Statistik von {hessen}.",
  gewaehr: "Privates Werkzeug ohne Verbindung zu einer Lotteriegesellschaft, alle Angaben ohne Gewähr.",
};
