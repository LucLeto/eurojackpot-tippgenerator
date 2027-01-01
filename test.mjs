// Aufruf: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

globalThis.window = globalThis;
await import("./ziehungen.js");
await import("./losnummern.js");
await import("./generator.js");
const G = globalThis.Generator;
const Z = globalThis.ZIEHUNGEN;
const st = G.statistik(Z);
const LOS = globalThis.LOSNUMMERN;
const LOS_CSV = readFileSync(new URL("./losnummern.csv", import.meta.url), "utf8").trim().split(/\r?\n/).slice(1).map((z) => z.split(";"));

// Reproduzierbarer Zufall (mulberry32)
const zufall = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};
const MODI = [1, 2, 3, 4, "zufall"];
const STUFEN = Object.keys(G.STRENGE);

function gueltig(t) {
  assert.equal(new Set(t.zahlen).size, 5);
  assert.equal(new Set(t.euro).size, 2);
  assert.ok(t.zahlen.every((z, i) => Number.isInteger(z) && z >= 1 && z <= 50 && (!i || z > t.zahlen[i - 1])));
  assert.ok(t.euro.every((z) => Number.isInteger(z) && z >= 1 && z <= 12) && t.euro[0] < t.euro[1]);
}

test("Ziehungen sind vollständig, sortiert und regelkonform", () => {
  assert.ok(Z.length >= 1020);
  Z.forEach((z, i) => {
    assert.equal(z.length, 8);
    if (i) assert.ok(z[0] > Z[i - 1][0], z[0]);
    const pool = z[0] < "2014-10-10" ? 8 : z[0] < G.EURO12_AB ? 10 : 12;
    gueltig({ zahlen: z.slice(1, 6), euro: z.slice(6) });
    assert.ok(z[7] <= pool, z[0]);
  });
  const csv = readFileSync(new URL("./ziehungen.csv", import.meta.url), "utf8").trim().split(/\r?\n/).slice(1);
  assert.deepEqual(csv, Z.map((z) => z.join(";")));
});

test("Häufigkeiten stimmen mit der Statistik von Lotto Hessen überein (Stand 29.12.2026)", () => {
  const alt = G.statistik(Z.filter((z) => z[0] <= "2026-12-29"));
  const hessen = [108, 97, 95, 102, 94, 102, 108, 105, 101, 93, 112, 101, 103, 104, 105, 111, 120, 109, 102, 118, 116, 101, 111, 92, 91,
    93, 92, 89, 101, 110, 94, 98, 97, 118, 120, 88, 104, 101, 106, 99, 107, 96, 103, 97, 103, 104, 100, 80, 110, 89];
  assert.deepEqual(hessen.map((_, i) => G.anzahl(alt, [i + 1])), hessen);
});

test("Summen gehen auf", () => {
  const summe = (m) => [...m.values()].reduce((a, b) => a + b, 0);
  assert.equal(summe(st.zahl[1]), 5 * st.n);
  assert.equal(summe(st.zahl[2]), 10 * st.n);
  assert.equal(summe(st.zahl[3]), 10 * st.n);
  assert.equal(summe(st.zahl[4]), 5 * st.n);
  assert.equal(summe(st.euro[2]), st.nEuro);
  assert.equal(st.nEuro, Z.filter((z) => z[0] >= "2022-03-25").length);
});

test("Kombinationen stimmen mit direktem Nachzählen überein", () => {
  const direkt = (c) => Z.filter((z) => c.every((x) => z.slice(1, 6).includes(x))).length;
  for (const k of [2, 3, 4])
    for (const { zahlen, mal } of G.haeufigste(st, k, 10)) assert.equal(direkt(zahlen), mal, zahlen.join("-"));
});

test("Gleichplatzierte am Listenende bleiben vollständig", () => {
  const liste = G.haeufigste(st, 3, 10);
  const grenze = liste.at(-1).mal;
  assert.equal(liste.length, [...st.zahl[3].values()].filter((m) => m >= grenze).length);
});

test("Jede Einstellung liefert gültige, verschiedene Tipps", () => {
  const rng = zufall(1);
  for (const daten of [Z, Z.filter((z) => z[0] >= G.EURO12_AB), Z.slice(-100)]) {
    const s = G.statistik(daten);
    for (const modus of MODI)
      for (const strenge of STUFEN) {
        const tipps = G.erzeuge(s, 12, { modus, strenge }, { rng });
        assert.equal(tipps.length, 12, `${modus} ${strenge}`);
        tipps.forEach(gueltig);
        assert.equal(new Set(tipps.map((t) => [...t.zahlen, ...t.euro].join())).size, 12);
      }
  }
});

test("Wunschzahlen sind immer drin, ausgeschlossene nie", () => {
  const rng = zufall(2);
  for (let i = 0; i < 600; i++) {
    const mische = (n) => Array.from({ length: n }, (_, j) => [rng(), j + 1]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    const m = mische(50), e = mische(12);
    const f = Math.floor(rng() * 6), a = Math.floor(rng() * 46), fe = Math.floor(rng() * 3), ae = Math.floor(rng() * 11);
    const o = {
      modus: MODI[i % 5], strenge: STUFEN[i % 3],
      fest: m.slice(0, f), aus: m.slice(5, 5 + a), festEuro: e.slice(0, fe), ausEuro: e.slice(2, 2 + ae),
    };
    const tipps = G.erzeuge(st, 3, o, { rng });
    assert.ok(tipps.length >= 1, JSON.stringify(o));
    for (const t of tipps) {
      gueltig(t);
      assert.ok(o.fest.every((z) => t.zahlen.includes(z)) && !o.aus.some((z) => t.zahlen.includes(z)), JSON.stringify(o));
      assert.ok(o.festEuro.every((z) => t.euro.includes(z)) && !o.ausEuro.some((z) => t.euro.includes(z)), JSON.stringify(o));
    }
  }
});

test("Der Kern ist wirklich eine häufige Kombination und steht im Tipp", () => {
  const rng = zufall(3);
  for (const modus of [2, 3, 4])
    for (const strenge of STUFEN) {
      const erlaubt = G.haeufigste(st, modus, G.STRENGE[strenge].kern[modus], { mindestens: 2 }).map((x) => x.zahlen.join());
      for (const t of G.erzeuge(st, 20, { modus, strenge }, { rng })) {
        assert.ok(erlaubt.includes(t.kern.join()));
        assert.ok(t.kern.every((z) => t.zahlen.includes(z)));
      }
    }
});

test("Belege nennen echte Häufigkeiten", () => {
  for (const t of G.erzeuge(st, 20, { modus: 3 }, { rng: zufall(4) })) {
    const belege = G.belege(st, t);
    for (const b of belege.zahlen)
      assert.equal(b.mal, Z.filter((z) => b.zahlen.every((x) => z.slice(1, 6).includes(x))).length);
    assert.equal(
      belege.euro.mal,
      Z.filter((z) => z[0] >= G.EURO12_AB && t.euro.every((x) => z.slice(6).includes(x))).length,
    );
  }
});

test("Sind alle sieben Zahlen festgelegt, gibt es genau einen Tipp", () => {
  const o = { fest: [1, 2, 3, 4, 5], festEuro: [1, 2] };
  for (const modus of MODI) assert.equal(G.erzeuge(st, 5, { ...o, modus }, { rng: zufall(5) }).length, 1);
});

test("Mehrfach gezogene Wunschzahlen gelten als Kern, fünf Wunschzahlen stören nicht", () => {
  for (const modus of [2, 3, 4]) {
    const t = G.erzeuge(st, 1, { modus, fest: [14, 16, 34] }, { rng: zufall(9) })[0];
    if (modus < 4) assert.deepEqual(t.kern, [14, 16, 34]);
    assert.equal(G.erzeuge(st, 1, { modus, fest: [1, 2, 3, 4, 5] }, { rng: zufall(9) })[0].kern, null);
  }
});

test("Behaltene Tipps werden nicht wiederholt", () => {
  const o = { fest: [1, 2, 3, 4, 5], festEuro: [1, 2] };
  const behalten = G.erzeuge(st, 1, o);
  assert.equal(G.erzeuge(st, 5, o, { behalten }).length, 0);
});

test("Zufallsmodus zieht alle Zahlen gleich oft", () => {
  const rng = zufall(6), n = 20000, treffer = new Array(51).fill(0);
  for (const t of Array.from({ length: n }, () => G.erzeuge(st, 1, { modus: "zufall" }, { rng })[0])) t.zahlen.forEach((z) => treffer[z]++);
  const chi2 = treffer.slice(1).reduce((s, t) => s + (t - n / 10) ** 2 / (n / 10), 0) / 0.9;
  assert.ok(chi2 < 85, `Chi² ${chi2}`); // 99,9-%-Grenze bei 49 Freiheitsgraden
});

test("Trefferchancen summieren sich zu 1 und ergeben im Mittel 0,5 Richtige", () => {
  const c = [0, 1, 2, 3, 4, 5].map(G.chance);
  assert.ok(Math.abs(c.reduce((a, b) => a + b) - 1) < 1e-12);
  assert.ok(Math.abs(c.reduce((s, x, k) => s + k * x, 0) - 0.5) < 1e-12);
});

test("Rückblick nutzt nur frühere Ziehungen und endet", () => {
  // Eine Zukunft, die in der Vergangenheit nie vorkam, darf die Tipps davor nicht ändern.
  const lauf = (daten) => { let s; for (s of G.rueckblick(daten, { modus: 3 }, { ab: 300, tippsProZiehung: 2, rng: zufall(7) })); return structuredClone(s); };
  const kurz = Z.slice(0, 340);
  const s = lauf(kurz);
  assert.equal(s.ziehungen, 40);
  assert.equal(s.tipps, 80);
  assert.equal(s.treffer.reduce((a, b) => a + b), 80);
  const erste = (daten) => structuredClone(G.rueckblick(daten, { modus: 3 }, { ab: 300, tippsProZiehung: 5, rng: zufall(8) }).next().value);
  assert.deepEqual(erste(kurz), erste([...kurz.slice(0, 301), ...Z.slice(900, 950)]));
});

test("Losnummern: Ziehungstage sind lückenlos und die Nummern gültig", () => {
  LOS_CSV.forEach(([tag, spiel77, super6], i) => {
    const wochentag = new Date(tag + "T12:00Z").getUTCDay();
    assert.ok(wochentag === 3 || wochentag === 6, tag);
    assert.match(spiel77, /^\d{7}$/, tag);
    assert.match(super6, tag < "1991-09-04" ? /^$/ : /^\d{6}$/, tag);
    assert.ok(!/^0+$/.test(spiel77) && !/^0+$/.test(super6), tag);
    // Samstags seit 1975, mittwochs seit dem 28.04.1982
    if (i) assert.ok((Date.parse(tag) - Date.parse(LOS_CSV[i - 1][0])) / 864e5 <= (tag > "1982-05-01" ? 4 : 7), tag);
  });
});

test("Losnummern: bekannte Fehler von lotto.de sind korrigiert", () => {
  const am = (tag) => LOS_CSV.find((z) => z[0] === tag).slice(1).join();
  assert.equal(am("2000-08-02"), "3835611,804461");
  assert.equal(am("2000-12-16"), "8137818,203353");
  assert.equal(am("2005-12-28"), "5033491,839733");
});

test("Losnummern: Häufigkeiten stimmen mit den Ziehungen überein", () => {
  for (const [spiel, spalte, stellen] of [["spiel77", 1, 7], ["super6", 2, 6]]) {
    const nummern = LOS_CSV.map((z) => z[spalte]).filter(Boolean);
    assert.equal(LOS[spiel].n, nummern.length);
    assert.equal(LOS[spiel].bis, LOS_CSV.at(-1)[0]);
    assert.equal(LOS[spiel].ziffern.length, stellen);
    LOS[spiel].ziffern.forEach((mal, stelle) =>
      assert.deepEqual(mal, mal.map((_, ziffer) => nummern.filter((x) => x[stelle] === String(ziffer)).length)));
  }
});

test("SUPER 6 zählt für die letzten sechs Stellen der Losnummer", () => {
  const beide = G.ziffernStatistik(LOS, "beide");
  assert.deepEqual(beide[0], LOS.spiel77.ziffern[0]);
  assert.equal(beide[6][3], LOS.spiel77.ziffern[6][3] + LOS.super6.ziffern[5][3]);
  assert.deepEqual(G.ziffernStatistik(LOS, "super6")[0], new Array(10).fill(0));
  assert.deepEqual(G.ziffernStatistik(LOS, "super6")[1], LOS.super6.ziffern[0]);
});

test("Losnummer nutzt nur die häufigsten Ziffern und achtet feste Stellen", () => {
  const rng = zufall(10);
  for (const quelle of ["beide", "spiel77", "super6"]) {
    const h = G.ziffernStatistik(LOS, quelle);
    for (const strenge of Object.keys(G.ZIFFERN)) {
      const gesehen = h.map(() => new Set());
      for (let i = 0; i < 400; i++) {
        const nr = G.losnummer(h, { strenge, fest: [null, null, 0, null, null, null, 9] }, rng);
        assert.equal(nr.length, 7);
        assert.equal(nr[2], 0);
        assert.equal(nr[6], 9);
        nr.forEach((z, stelle) => gesehen[stelle].add(z));
      }
      for (const stelle of [0, 1, 3, 4, 5]) {
        const grenze = [...h[stelle]].sort((a, b) => b - a)[G.ZIFFERN[strenge] - 1];
        const erwartet = [...Array(10).keys()].filter((z) => h[stelle][z] >= grenze);
        assert.deepEqual([...gesehen[stelle]].sort(), erwartet, `${quelle} ${strenge} Stelle ${stelle + 1}`);
      }
    }
  }
});

// ---- Sprachen ----

const SEITE = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const CODES = readdirSync(new URL("./sprachen/", import.meta.url)).map((datei) => datei.replace(".js", ""));
for (const code of CODES) await import(`./sprachen/${code}.js`);
const DE = globalThis.SPRACHEN.de;

test("Die Seite lädt jede Sprachdatei und kennt jeden verwendeten Text", () => {
  const geladen = [...SEITE.matchAll(/src="sprachen\/(\w+)\.js"/g)].map((m) => m[1]);
  assert.deepEqual(geladen.sort(), [...CODES].sort());
  const direkt = [...SEITE.matchAll(/data-t="(\w+)"|\bT\.(\w+)|\bt\("(\w+)"/g)].map((m) => m[1] || m[2] || m[3]);
  // Diese Namen setzt die Seite erst beim Laufen zusammen.
  const gebaut = "text1 text2 text3 text4 textzufall kern43 kern42 kern32 keinKern gezogen gemeinsam paare drillinge vierlinge euroPaare"
    + " schwankungNormal schwankungGroesser fehlerDatum fehlerZahlen fehlerEuro fehlerEnthalten fehlerZukunft fehlerDoppelt fehlerTag";
  // „code“ ergänzt die Seite selbst, „name“ liest sie aus jeder Sprachdatei für das Menü.
  const verwendet = new Set([...direkt, ...gebaut.split(" "), "name"]);
  verwendet.delete("code");
  assert.deepEqual([...verwendet].sort(), Object.keys(DE).sort());
  assert.equal(new Set(CODES.map((code) => globalThis.SPRACHEN[code].name)).size, CODES.length);
});

for (const code of CODES) test(`Sprache ${code} ist vollständig`, () => {
  const texte = globalThis.SPRACHEN[code], regel = new Intl.PluralRules(code);
  const platzhalter = (s) => [...new Set(s.match(/\{\w+\}/g))].sort();
  const zahlen = {};
  for (let n = 0; n <= 3000; n++) (zahlen[regel.select(n)] ??= []).push(n);
  assert.deepEqual(Object.keys(texte).sort(), Object.keys(DE).sort());
  for (const [name, text] of Object.entries(texte)) {
    const mehrzahl = typeof DE[name] === "object";
    if (mehrzahl) assert.deepEqual(Object.keys(text).sort(), Object.keys(zahlen).sort(), name);
    for (const [form, s] of mehrzahl ? Object.entries(text) : [["", text]]) {
      assert.ok(s.trim(), name);
      // {n} darf nur fehlen, wenn die Form für eine einzige Zahl gilt, etwa „once“.
      const ohneN = zahlen[form]?.length === 1 && !s.includes("{n}");
      assert.deepEqual(platzhalter(s), platzhalter(mehrzahl ? DE[name].other : DE[name]).filter((x) => !ohneN || x !== "{n}"), name);
      // Die Texte stehen auch in HTML-Attributen.
      assert.ok(!/["<]/.test(name === "einleitung" ? s.replace(/<\/?strong>/g, "") : s), name);
    }
  }
});
