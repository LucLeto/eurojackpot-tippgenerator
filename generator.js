// Rechenkern des Tippgenerators, ohne Zugriff auf die Seite (läuft auch in Node).
// Eine Ziehung ist [Datum, z1, z2, z3, z4, z5, e1, e2], die Zahlen sind aufsteigend sortiert.
(() => {
  "use strict";

  // Seit diesem Tag werden 2 aus 12 Eurozahlen gezogen (vorher 8, dann 10).
  const EURO12_AB = "2022-03-25";

  // Wie viele der häufigsten Kombinationen als Kern infrage kommen (k = Größe des Kerns),
  // wie viele Eurozahlen(-Paare), und aus wie vielen besten Partnerzahlen aufgefüllt wird.
  const STRENGE = {
    streng: { kern: { 1: 10, 2: 10, 3: 3, 4: 51 }, euro: 4, euroPaare: 6, partner: 3 },
    mittel: { kern: { 1: 20, 2: 40, 3: 35, 4: 51 }, euro: 7, euroPaare: 15, partner: 8 },
    locker: { kern: { 1: 50, 2: 150, 3: 280, 4: 51 }, euro: 12, euroPaare: 33, partner: 20 },
  };

  const schluessel = (zahlen) => zahlen.reduce((s, z) => s * 51 + z, 0);
  const zahlenAus = (s) => {
    const z = [];
    for (; s > 0; s = Math.floor(s / 51)) z.unshift(s % 51);
    return z;
  };
  const sortiert = (zahlen) => [...zahlen].sort((a, b) => a - b);

  function kombis(zahlen, k) {
    if (k === 0) return [[]];
    return zahlen.flatMap((z, i) => kombis(zahlen.slice(i + 1), k - 1).map((rest) => [z, ...rest]));
  }

  // ---- Statistik ----

  const zaehle = (map, s) => map.set(s, (map.get(s) || 0) + 1);

  function neueStatistik() {
    const leer = () => ({ 1: new Map(), 2: new Map(), 3: new Map(), 4: new Map() });
    return { n: 0, nEuro: 0, zahl: leer(), euro: { 1: new Map(), 2: new Map() } };
  }

  function ergaenze(st, ziehung) {
    const z = ziehung.slice(1, 6);
    st.n++;
    for (let k = 1; k <= 4; k++) for (const c of kombis(z, k)) zaehle(st.zahl[k], schluessel(c));
    if (ziehung[0] >= EURO12_AB) {
      const e = ziehung.slice(6, 8);
      st.nEuro++;
      for (const x of e) zaehle(st.euro[1], x);
      zaehle(st.euro[2], schluessel(e));
    }
    return st;
  }

  const statistik = (ziehungen) => ziehungen.reduce(ergaenze, neueStatistik());

  /** Wie oft diese Zahlen gemeinsam gezogen wurden. art: "zahl" oder "euro". */
  const anzahl = (st, zahlen, art = "zahl") => st[art][zahlen.length].get(schluessel(sortiert(zahlen))) || 0;

  /**
   * Die n häufigsten Kombinationen der Größe k. Bei Gleichstand am Ende kommen alle
   * Gleichplatzierten mit, sonst würden kleine Zahlen durch die Sortierung bevorzugt.
   */
  function haeufigste(st, k, n, { art = "zahl", mindestens = 1, erlaubt = () => true } = {}) {
    const liste = [];
    for (const [s, mal] of st[art][k]) {
      if (mal < mindestens) continue;
      const zahlen = zahlenAus(s);
      if (erlaubt(zahlen)) liste.push({ zahlen, mal });
    }
    liste.sort((a, b) => b.mal - a.mal || schluessel(a.zahlen) - schluessel(b.zahlen));
    if (liste.length <= n) return liste;
    const grenze = liste[n - 1].mal;
    return liste.filter((x) => x.mal >= grenze);
  }

  // ---- Zufall ----

  const sicherZufall = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;

  function waehle(liste, gewicht, rng) {
    const summe = liste.reduce((s, x) => s + gewicht(x), 0);
    let r = rng() * summe;
    for (const x of liste) if ((r -= gewicht(x)) < 0) return x;
    return liste[liste.length - 1];
  }

  function zieheGleich(pool, n, rng) {
    const rest = [...pool];
    return Array.from({ length: n }, () => rest.splice(Math.floor(rng() * rest.length), 1)[0]);
  }

  const bereich = (bis, ohne) => Array.from({ length: bis }, (_, i) => i + 1).filter((z) => !ohne.includes(z));

  // ---- Tipp ----

  /** Füllt auf 5 Zahlen auf, bevorzugt Zahlen, die oft mit den vorhandenen gezogen wurden. */
  function fuelleAuf(st, start, aus, breite, rng) {
    const tipp = [...start];
    while (tipp.length < 5) {
      const partner = bereich(50, [...aus, ...tipp])
        .map((z) => ({
          z,
          mal: tipp.length ? tipp.reduce((s, x) => s + anzahl(st, [x, z]), 0) : anzahl(st, [z]),
          los: rng(), // entscheidet bei Gleichstand
        }))
        .sort((a, b) => b.mal - a.mal || a.los - b.los)
        .slice(0, breite);
      tipp.push(waehle(partner, (p) => p.mal + 1, rng).z);
    }
    return tipp;
  }

  function hauptzahlen(st, o, strenge, meide, rng, einmal) {
    const { fest, aus, modus } = o;
    if (modus === "zufall") {
      return { zahlen: [...fest, ...zieheGleich(bereich(50, [...aus, ...fest]), 5 - fest.length, rng)], kern: null };
    }
    if (modus === 1) {
      const tipp = [...fest];
      while (tipp.length < 5) {
        const frei = (z) => !aus.includes(z[0]) && !tipp.includes(z[0]);
        const pool = einmal("kern1", () => haeufigste(st, 1, strenge.kern[1], { erlaubt: (z) => !aus.includes(z[0]) })).filter((x) => frei(x.zahlen));
        // Sind die häufigsten Zahlen aufgebraucht, zählen alle übrigen.
        const auswahl = pool.length ? pool : bereich(50, [...aus, ...tipp]).map((z) => ({ zahlen: [z], mal: anzahl(st, [z]) + 1 }));
        tipp.push(waehle(auswahl, (x) => x.mal, rng).zahlen[0]);
      }
      return { zahlen: tipp, kern: null };
    }
    // Kern: eine mehrfach gezogene Kombination, die alle Wunschzahlen enthält.
    for (let k = modus; k > fest.length && k >= 2; k--) {
      const kerne = einmal(`kern${k}`, () => haeufigste(st, k, strenge.kern[k], {
        mindestens: 2,
        erlaubt: (z) => fest.every((f) => z.includes(f)) && !z.some((x) => aus.includes(x)),
      }));
      if (!kerne.length) continue;
      const frisch = kerne.filter((x) => !meide.has(schluessel(x.zahlen)));
      const kern = waehle(frisch.length ? frisch : kerne, (x) => x.mal, rng);
      return { zahlen: fuelleAuf(st, kern.zahlen, aus, strenge.partner, rng), kern: kern.zahlen };
    }
    // Kein Kern außer den Wunschzahlen selbst: sie gelten als Kern, wenn sie mehrfach zusammen kamen.
    const festIstKern = fest.length >= 2 && fest.length <= 4 && anzahl(st, fest) >= 2;
    return { zahlen: fuelleAuf(st, fest, aus, strenge.partner, rng), kern: festIstKern ? [...fest] : null };
  }

  function eurozahlen(st, o, strenge, rng, einmal) {
    const { festEuro: fest, ausEuro: aus, modus } = o;
    if (fest.length === 2) return fest;
    const passt = (z) => !z.some((x) => aus.includes(x));
    if (modus === 1) {
      const tipp = [...fest];
      while (tipp.length < 2) {
        const pool = einmal("euro1", () => haeufigste(st, 1, strenge.euro, { art: "euro", erlaubt: passt })).filter((x) => !tipp.includes(x.zahlen[0]));
        if (!pool.length) break;
        tipp.push(waehle(pool, (x) => x.mal, rng).zahlen[0]);
      }
      if (tipp.length === 2) return tipp;
    } else if (modus !== "zufall") {
      const pool = einmal("euro2", () => haeufigste(st, 2, strenge.euroPaare, {
        art: "euro",
        erlaubt: (z) => passt(z) && fest.every((f) => z.includes(f)),
      }));
      if (pool.length) return waehle(pool, (x) => x.mal, rng).zahlen;
    }
    return [...fest, ...zieheGleich(bereich(12, [...aus, ...fest]), 2 - fest.length, rng)];
  }

  /** Die jeweils häufigste Kombination im Tipp: Vierling (wenn mehrfach gezogen), Drilling, Paar, Euro-Paar. */
  function belege(st, tipp) {
    const gefunden = [];
    for (let k = 4; k >= 2; k--) {
      let best = { zahlen: [], mal: 0 };
      for (const zahlen of kombis(tipp.zahlen, k)) {
        const mal = anzahl(st, zahlen);
        const istKern = tipp.kern && tipp.kern.length === k && schluessel(tipp.kern) === schluessel(zahlen);
        if (mal > best.mal || (istKern && mal === best.mal)) best = { zahlen, mal };
      }
      if (best.mal >= (k === 4 ? 2 : 1)) gefunden.push(best);
    }
    return { zahlen: gefunden, euro: { zahlen: tipp.euro, mal: anzahl(st, tipp.euro, "euro") } };
  }

  const VORGABE = { modus: 3, strenge: "mittel", fest: [], aus: [], festEuro: [], ausEuro: [] };
  const gleich = (a, b) => schluessel(a.zahlen) === schluessel(b.zahlen) && schluessel(a.euro) === schluessel(b.euro);

  /**
   * Erzeugt bis zu n verschiedene Tipps. modus: 2, 3 oder 4 (Kern aus Paar, Drilling, Vierling),
   * 1 (häufige Einzelzahlen) oder "zufall". behalten: Tipps, die nicht noch einmal vorkommen sollen.
   * Es werden weniger als n, wenn die Wunschzahlen nicht mehr zulassen.
   */
  function erzeuge(st, n, optionen, { rng = sicherZufall, behalten = [] } = {}) {
    const o = { ...VORGABE, ...optionen };
    const strenge = STRENGE[o.strenge];
    // Die Ranglisten sind für alle Tipps dieses Aufrufs gleich, deshalb nur einmal berechnen.
    const listen = new Map();
    const einmal = (name, berechne) => {
      if (!listen.has(name)) listen.set(name, berechne());
      return listen.get(name);
    };
    const tipps = [];
    const meide = new Set(behalten.filter((t) => t.kern).map((t) => schluessel(t.kern)));
    for (let versuch = 0; tipps.length < n && versuch < n * 60; versuch++) {
      const { zahlen, kern } = hauptzahlen(st, o, strenge, meide, rng, einmal);
      const tipp = { zahlen: sortiert(zahlen), euro: sortiert(eurozahlen(st, o, strenge, rng, einmal)), kern };
      if ([...behalten, ...tipps].some((t) => gleich(t, tipp))) continue;
      if (kern) meide.add(schluessel(kern));
      tipps.push(tipp);
    }
    return tipps;
  }

  // ---- Losnummer ----

  // Aus wie vielen der häufigsten Ziffern je Stelle gewählt wird.
  const ZIFFERN = { streng: 2, mittel: 4, locker: 7, zufall: 10 };

  /**
   * Wie oft jede Ziffer an jeder der 7 Stellen der Losnummer gezogen wurde.
   * quelle: "spiel77", "super6" oder "beide". SUPER 6 zählt nur für die letzten 6 Stellen.
   */
  function ziffernStatistik(los, quelle = "beide") {
    return Array.from({ length: 7 }, (_, stelle) => {
      const teile = [];
      if (quelle !== "super6") teile.push(los.spiel77.ziffern[stelle]);
      if (quelle !== "spiel77" && stelle > 0) teile.push(los.super6.ziffern[stelle - 1]);
      return Array.from({ length: 10 }, (_, ziffer) => teile.reduce((s, t) => s + t[ziffer], 0));
    });
  }

  /**
   * Bildet eine siebenstellige Losnummer aus häufigen Ziffern je Stelle. fest: je Stelle eine
   * vorgegebene Ziffer oder null. Gleichplatzierte am Ende der Auswahl kommen alle infrage.
   */
  function losnummer(haeufigkeit, { strenge = "mittel", fest = [] } = {}, rng = sicherZufall) {
    return haeufigkeit.map((mal, stelle) => {
      if (Number.isInteger(fest[stelle])) return fest[stelle];
      const ziffern = mal.map((_, ziffer) => ziffer);
      if (strenge === "zufall") return zieheGleich(ziffern, 1, rng)[0];
      const grenze = [...mal].sort((a, b) => b - a)[ZIFFERN[strenge] - 1];
      // Ohne Daten (Stelle 1 bei SUPER 6) sind alle Ziffern gleichplatziert und gleich wahrscheinlich.
      return waehle(ziffern.filter((z) => mal[z] >= grenze), (z) => mal[z] || 1, rng);
    });
  }

  // ---- Rückblick ----

  /** Chance auf genau k Richtige bei 5 aus 50. */
  function chance(k) {
    const ueber = (n, r) => Array.from({ length: r }, (_, i) => (n - i) / (i + 1)).reduce((a, b) => a * b, 1);
    return (ueber(5, k) * ueber(45, 5 - k)) / ueber(50, 5);
  }

  /**
   * Spielt die Vergangenheit nach: Vor jeder Ziehung ab Nummer `ab` entstehen Tipps nur aus
   * den Ziehungen davor. Liefert nach jeder Ziehung den Zwischenstand, damit die Seite nicht hängt.
   */
  function* rueckblick(ziehungen, optionen, { ab = 300, tippsProZiehung = 10, rng = sicherZufall } = {}) {
    const st = neueStatistik();
    // quadrat: Summe der quadrierten Abweichungen je Ziehung, daraus folgt die normale Schwankung.
    const stand = { ziehungen: 0, tipps: 0, treffer: [0, 0, 0, 0, 0, 0], richtige: 0, quadrat: 0 };
    for (let i = 0; i < ziehungen.length; i++) {
      if (i >= ab) {
        const gezogen = ziehungen[i].slice(1, 6);
        const tipps = erzeuge(st, tippsProZiehung, optionen, { rng });
        let richtige = 0;
        for (const t of tipps) {
          const r = t.zahlen.filter((z) => gezogen.includes(z)).length;
          stand.treffer[r]++;
          richtige += r;
        }
        stand.richtige += richtige;
        stand.tipps += tipps.length;
        stand.quadrat += (richtige / tipps.length - 0.5) ** 2;
        stand.ziehungen++;
      }
      ergaenze(st, ziehungen[i]);
      if (i >= ab) yield stand;
    }
  }

  globalThis.Generator = {
    EURO12_AB, STRENGE, kombis, statistik, anzahl, haeufigste, erzeuge, belege, chance, rueckblick,
    ZIFFERN, ziffernStatistik, losnummer,
  };
})();
