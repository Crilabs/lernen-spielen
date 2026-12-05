// M08 Stellentafel, „Kofis Eierstand“: reine Spiellogik (spiele/mathe/m08-stellentafel/logik.js) und die Sätze aus Daten (texte.json).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const L = await import("../../../spiele/mathe/m08-stellentafel/logik.js");
const { aufgabenVon, darstellbar } = await import("../../../spiele/aufgabenarten.js");
const lies = (d) => readFileSync(new URL(`../../../spiele/mathe/m08-stellentafel/${d}`, import.meta.url), "utf8");
const TEXTE = JSON.parse(lies("texte.json"));
const SPIEL = lies("spiel.js");
const alle = ["zehn-plus", "minus-zehner"].flatMap((thema) => aufgabenVon({ art: "rechnen", thema }));

test("aufgabeAus: Plus (10 + e), Minus (c − 10, c − e); alles andere ist null", () => {
  assert.deepEqual(L.aufgabeAus("plus:4+10"), { op: "plus", e: 4, c: 14, weg: 0, antwort: 14, key: "plus:4+10" });
  assert.deepEqual(L.aufgabeAus("minus:14-10"), { op: "minus", e: 4, c: 14, weg: 10, antwort: 4, key: "minus:14-10" });
  assert.deepEqual(L.aufgabeAus("minus:14-4"), { op: "minus", e: 4, c: 14, weg: 4, antwort: 10, key: "minus:14-4" });
  assert.equal(L.aufgabeAus("plus:3+4"), null);
  assert.equal(L.aufgabeAus("minus:14-3"), null);
  assert.equal(L.aufgabeAus("mal:6*7"), null);
  assert.equal(L.aufgabeAus(null), null);
});

test("jede Aufgabe der Themen zehn-plus und minus-zehner ist darstellbar, hat Sätze und die richtige Antwort", () => {
  assert.equal(alle.length, 27);
  const spec = { art: "rechnen", max: 20, zehner: true };
  for (const x of alle) {
    assert.ok(darstellbar(x, spec), x.key);
    const a = L.aufgabeAus(x.key);
    assert.ok(a, x.key);
    assert.equal(a.antwort, x.daten.op === "plus" ? x.daten.c : x.daten.c - x.daten.b, x.key);
    assert.ok(TEXTE.gleichung[x.key], `Gleichung ${x.key}`);
    for (const k of L.KUNDEN) assert.ok(a.op === "plus" ? TEXTE.bestellung[k][a.c] : TEXTE.zuviel[k][a.weg], `${k} ${x.key}`);
  }
});

test("anzeige: Plus zeigt die Bestellung, Minus die Aufgabe mit Startzahl", () => {
  assert.equal(L.anzeige(L.aufgabeAus("plus:4+10")), "14");
  assert.equal(L.anzeige(L.aufgabeAus("minus:14-10")), "14 − 10");
  assert.equal(L.anzeige(L.aufgabeAus("minus:14-4")), "14 − 4");
});

test("Korb: Plus beginnt leer, Minus voll (ein Karton und die Einer); das Ziel ist die Antwort in Zehnern und Einern", () => {
  assert.deepEqual(L.startKorb(L.aufgabeAus("plus:4+10")), { z: 0, e: 0 });
  assert.deepEqual(L.startKorb(L.aufgabeAus("minus:14-10")), { z: 1, e: 4 });
  assert.deepEqual(L.zielKorb(L.aufgabeAus("plus:4+10")), { z: 1, e: 4 });
  assert.deepEqual(L.zielKorb(L.aufgabeAus("minus:14-10")), { z: 0, e: 4 });
  assert.deepEqual(L.zielKorb(L.aufgabeAus("minus:14-4")), { z: 1, e: 0 });
  assert.equal(L.wert({ z: 1, e: 9 }), 19);
});

test("Lernweg: in der Ablage liegen nie mehr als neun Eier, 14 Eier gehen nur als Karton und vier Eier", () => {
  assert.equal(L.MULDEN, 9);
  assert.ok(L.KARTONS >= 2);
  // Der Umweg „14 lose Eier abzählen“ gibt es nicht: Mit höchstens neun Eiern ist 14 nur mit einem Karton erreichbar.
  for (const x of alle) {
    const a = L.aufgabeAus(x.key);
    let k = L.startKorb(a);
    for (let i = 0; i < 20 && L.naechsterZug(k, a.antwort) !== "haken"; i++) {
      const z = L.naechsterZug(k, a.antwort);
      k = z === "karton-rein" ? { ...k, z: k.z + 1 } : z === "karton-raus" ? { ...k, z: k.z - 1 } : z === "ei-rein" ? { ...k, e: k.e + 1 } : { ...k, e: k.e - 1 };
      assert.ok(k.e <= L.MULDEN && k.z <= L.KARTONS && k.e >= 0 && k.z >= 0, x.key);
    }
    assert.equal(L.naechsterZug(k, a.antwort), "haken", x.key);
    assert.equal(L.wert(k), a.antwort, x.key);
  }
});

test("naechsterZug: erst Kartons, dann Eier, dann der Haken – von jedem Stand aus", () => {
  assert.equal(L.naechsterZug({ z: 0, e: 0 }, 14), "karton-rein");
  assert.equal(L.naechsterZug({ z: 1, e: 0 }, 14), "ei-rein");
  assert.equal(L.naechsterZug({ z: 1, e: 5 }, 14), "ei-raus");
  assert.equal(L.naechsterZug({ z: 2, e: 4 }, 14), "karton-raus");
  assert.equal(L.naechsterZug({ z: 1, e: 4 }, 14), "haken");
  assert.equal(L.naechsterZug({ z: 1, e: 3 }, 3), "karton-raus");
});

test("moeglicheZuege: nur Züge, die gehen; der Haken ist immer dabei", () => {
  assert.deepEqual(L.moeglicheZuege({ z: 0, e: 0 }), ["karton-rein", "ei-rein", "haken"]);
  assert.deepEqual(L.moeglicheZuege({ z: 3, e: 9 }), ["karton-raus", "ei-raus", "haken"]);
  assert.deepEqual(L.moeglicheZuege({ z: 1, e: 2 }), ["karton-rein", "karton-raus", "ei-rein", "ei-raus", "haken"]);
});

test("ratZuege: der richtige Zug und ein naheliegender falscher; leerer Korb nur der richtige", () => {
  assert.deepEqual(L.ratZuege({ z: 0, e: 0 }, 14), ["karton-rein"]);
  assert.deepEqual(L.ratZuege({ z: 1, e: 2 }, 14), ["ei-rein", "haken"]);
  assert.deepEqual(L.ratZuege({ z: 1, e: 4 }, 14), ["haken", "ei-rein"]);
  assert.deepEqual(L.ratZuege({ z: 1, e: 3 }, 3), ["karton-raus", "haken"]);
  assert.deepEqual(L.ratZuege({ z: 1, e: 9 }, 19), ["haken", "karton-rein"]);
});

test("karten: die Stellenwertkarten zu einer Zahl, ohne Nullkarten", () => {
  assert.deepEqual(L.karten(14), [{ zahl: "10", stelle: "z" }, { zahl: "4", stelle: "e" }]);
  assert.deepEqual(L.karten(3), [{ zahl: "3", stelle: "e" }]);
  assert.deepEqual(L.karten(10), [{ zahl: "10", stelle: "z" }]);
  assert.deepEqual(L.karten(20), [{ zahl: "20", stelle: "z" }]);
  assert.deepEqual(L.karten(39), [{ zahl: "30", stelle: "z" }, { zahl: "9", stelle: "e" }]);
  assert.deepEqual(L.karten(0), []);
});

test("zuViel: was über dem Ziel liegt, wackelt", () => {
  assert.deepEqual(L.zuViel({ z: 1, e: 9 }, 14), { z: 0, e: 5 });
  assert.deepEqual(L.zuViel({ z: 2, e: 4 }, 14), { z: 1, e: 0 });
  assert.deepEqual(L.zuViel({ z: 0, e: 4 }, 14), { z: 0, e: 0 });
});

test("danebenSatz: bei Plus „sind“, bei Minus „bleiben“, für jeden möglichen Korb ein Satz", () => {
  assert.deepEqual(L.danebenSatz(L.aufgabeAus("plus:4+10"), { z: 1, e: 9 }), { art: "sind", n: 19 });
  assert.deepEqual(L.danebenSatz(L.aufgabeAus("minus:14-10"), { z: 0, e: 4 }), { art: "bleiben", n: 4 });
  for (let n = 1; n <= 29; n++) assert.match(TEXTE.daneben.sind[n], /^Es (ist|sind) /);
  for (let n = 0; n <= 29; n++) assert.match(TEXTE.daneben.bleiben[n], /^Es (bleibt|bleiben) /);
  assert.equal(TEXTE.daneben.sind[19], "Es sind neunzehn Eier.");
  assert.equal(TEXTE.daneben.sind[21], "Es sind einundzwanzig Eier.");
  assert.equal(TEXTE.daneben.bleiben[3], "Es bleiben drei Eier.");
});

test("probeVon: nie die Lösung, nur die Ziffer, die bei ihrem Fach steht", () => {
  assert.deepEqual(L.probeVon(L.aufgabeAus("plus:4+10")), [{ ziffer: 1, stelle: "z" }, { ziffer: 4, stelle: "e" }]);
  assert.deepEqual(L.probeVon(L.aufgabeAus("minus:14-10")), [{ ziffer: 1, stelle: "z" }]);
  assert.deepEqual(L.probeVon(L.aufgabeAus("minus:14-4")), [{ ziffer: 4, stelle: "e" }]);
  assert.equal(TEXTE.hilfe1.zehner, "Die Eins steht bei den Zehnern.");
  for (let e = 1; e <= 9; e++) assert.equal(TEXTE.hilfe1.einer[e], `Die ${L.ziffernWort(e)} steht bei den Einern.`);
});

test("Kundschaft: reihum, nie zweimal dieselbe hintereinander", () => {
  assert.deepEqual([1, 2, 3, 4].map(L.kundeFuer), ["baer", "igel", "storch", "baer"]);
  assert.equal(L.kundeName("storch"), "Der Storch");
});

test("Eier klingen: jedes Ei einen Ton höher, ab dem fünften heller", () => {
  for (let i = 1; i < 9; i++) assert.ok(L.eiTon(i + 1) > L.eiTon(i));
  assert.equal(L.eiHell(4), false);
  assert.equal(L.eiHell(5), true);
});

test("Freude: nie zweimal dieselbe hintereinander; Witz und Macke selten und nie zu früh", () => {
  let v = null;
  for (let i = 0; i < 200; i++) {
    const f = L.naechsteFreude(v);
    assert.notEqual(f, v);
    v = f;
  }
  assert.equal(L.witz(1, () => 0), null);
  assert.equal(L.witz(4, () => 0), "fangen");
  assert.equal(L.witz(4, () => 0.9), null);
  assert.equal(L.macke(1, () => 0), false);
  assert.equal(L.macke(4, () => 0), true);
  assert.equal(L.macke(4, () => 0.9), false);
});

test("bildWechsel: nur beim Wechsel von Plus zu Minus und zurück eine Szene", () => {
  assert.equal(L.bildWechsel(null, "plus"), null);
  assert.equal(L.bildWechsel("plus", "plus"), null);
  assert.equal(L.bildWechsel("plus", "minus"), "voll");
  assert.equal(L.bildWechsel("minus", "plus"), "leer");
});

// Review Christian 2026-11-16: Ein Kind der Klasse 1 kennt „Z“ und „E“ nicht – die Köpfe heißen ausgeschrieben.
test("Fächer ausgeschrieben: Zehner und Einer, nicht Z und E", () => {
  const html = lies("index.html");
  assert.match(html, /class="kopf"[^>]*>Zehner</);
  assert.match(html, /class="kopf"[^>]*>Einer</);
  assert.doesNotMatch(html, /class="kopf"[^>]*>\s*[ZE]\s*</);
});

// Christian 2026-12-05: Ort und Lernfeld sind eins – keine Matte, kein Werkraum, kein Timo, keine Tastatur.
test("Kein Lernfeld auf einer Matte: der Hofladen ist die Welt, die Theke das Lernfeld", () => {
  const html = lies("index.html");
  assert.match(html, /id="theke"/);
  assert.doesNotMatch(html, /class="matte"|ls-tastatur|raum\.js/);
  assert.doesNotMatch(SPIEL, /Timo|Runde\.zeichne\("timo"/);
});

// Farbwelt C3: Die Welt schmückt nie mit Bedeutungsfarben (Perlen, Stellenwerte).
test("Hofladen ohne Bedeutungsfarben (C3)", async () => {
  const { hofladenSvg } = await import("../../../spiele/mathe/m08-stellentafel/hofladen.js");
  const svg = hofladenSvg().toUpperCase();
  assert.match(svg, /^<SVG/);
  for (const f of ["#E5484D", "#3FA34D", "#F4A3C0", "#F7D038", "#6CB8F0", "#9B5DE5", "#2F5BC4", "#D9A520", "#0FA3A3", "#F07C1E", "#5B6478"])
    assert.ok(!svg.includes(f), f);
});

test("Kundschaft: jede der drei ist gezeichnet, im Stil der Runde, ohne Schrift", async () => {
  const { kundeSvg, KUNDEN_IDS } = await import("../../../spiele/mathe/m08-stellentafel/kunden.js");
  assert.deepEqual([...KUNDEN_IDS].sort(), [...L.KUNDEN].sort());
  for (const id of KUNDEN_IDS) {
    const svg = kundeSvg(id);
    assert.match(svg, /data-schicht="kontur"/);
    assert.ok(svg.indexOf('data-schicht="kontur"') < svg.indexOf('data-schicht="flaeche"'), id);
    assert.doesNotMatch(svg, /<text|NaN|undefined|Gradient/, id);
  }
  assert.throws(() => kundeSvg("hase"), /unbekannt/);
});

// Regeln §8 / Idee §6: Die Einführung erzählt in Ruhe eine kleine Geschichte (alle Sätze wörtlich aus der Idee).
test("Einführung erzählt eine kleine Geschichte (alle Sätze wörtlich)", () => {
  for (const satz of [
    "Kofi hat einen Eierstand.",
    "Die Hennen legen jeden Tag Eier.",
    "Hier ist Platz für neun Eier.",
    "Das zehnte Ei passt nicht mehr.",
    "Kofi packt zehn Eier in einen Karton.",
    "Die Kartons stehen bei den Zehnern.",
    "Der Bär möchte zwölf Eier.",
    "Kofi legt einen Karton in den Korb.",
    "Und zwei Eier.",
    "Dann tippt er den Knopf mit dem Haken.",
    "Der Igel möchte fünfzehn Eier.",
    "Jetzt packst du.",
    "Zu viel im Korb? Tipp es an.",
    "Passt es nicht, siehst du es am Korb.",
    "Dann probierst du es einfach noch einmal.",
    "Jetzt geht es los.",
    "Manchmal ist zu viel im Korb.",
    "Der Storch hat zehn Eier zu viel.",
    "Tipp den Karton an.",
    "Tipp, wo es leuchtet.",
  ]) assert.ok(SPIEL.includes(`blase.sage("${satz}"`), satz);
  // Die neue Sache wird gezeigt, nicht nur gesagt: Kofi packt die Eier der Ablage mit dem zehnten in einen Karton (kein Abprallen).
  assert.ok(!SPIEL.includes("So lernst du Zehner und Einer."));
  assert.match(SPIEL, /const packt = kofiPacktZehn\(\);\n\s+await satz\(e\.zehntes\);\n\s+await packt;\n\s+await satz\(e\.karton\);/);
  assert.ok(!SPIEL.includes("boing"));
  // Der Mach-mit-Satz der Pause passt zum Bild (Kartons und Eier).
  assert.ok(SPIEL.includes("Leg eine Zahl mit Kartons und einzelnen Eiern."));
  // Die Hilfe wirkt in der Einführung (sagt den Schritt noch einmal).
  assert.match(SPIEL, /if \(!E\.hilfeGedrueckt\(\)\) hilfeTippen\?\.\(\)/);
  // Das Beispiel spielt das Kind selbst (Zug für Zug im Sonnenring), nicht gebucht.
  assert.match(SPIEL, /kindPackt\(igel\.antwort, true\)/);
});

// Review Christian 2026-11-16 (Regel spielbau.md §8 aus M06): nach einem Fehlversuch ein klarer Auftrag, kein Urteil;
// er fällt weg, wenn das Kind schon wieder tippt.
test("Fehlversuch: nach dem Daneben-Satz „Versuch es noch einmal.“, nur ohne neuen Tipp", () => {
  assert.ok(SPIEL.includes('blase.sage("Versuch es noch einmal.")'));
  const daneben = SPIEL.slice(SPIEL.indexOf("async function wirkungDaneben"), SPIEL.indexOf("function wackeltKorb"));
  assert.match(daneben, /erzaehler\.nochmal\(\)/);
  assert.match(daneben, /tippZaehler/);
});

test("Ein Wirkung, die ein Tipp abbricht, prüft vor jedem Schritt, ob ihr Bild noch steht (bildNr)", () => {
  const daneben = SPIEL.slice(SPIEL.indexOf("async function wirkungDaneben"), SPIEL.indexOf("function wackeltKorb"));
  assert.ok((daneben.match(/nr !== bildNr/g) ?? []).length >= 3);
});

test("Feste Texte zusammen unter 2 500 Zeichen (Regeln §3, ohne die Sätze aus Daten)", () => {
  const saetze = [...SPIEL.matchAll(/blase\.sage\("([^"]+)"/g)].map((m) => m[1]);
  const zeichen = saetze.join("").length;
  assert.ok(zeichen < 2500, `${zeichen} Zeichen`);
});
