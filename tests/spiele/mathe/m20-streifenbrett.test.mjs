// M20 Streifenbrett („Timo versteckt sich“): reine Spiellogik (spiele/mathe/m20-streifenbrett/logik.js), die Sätze aus Daten
// (texte.json) und die Aufgabenart `paket` (spiele/aufgabenarten.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const L = await import("../../../spiele/mathe/m20-streifenbrett/logik.js");
const { aufgabenVon, paketAus, paketKniff, schwierigkeit, darstellbar, ZIEL_MS } = await import("../../../spiele/aufgabenarten.js");
const TEXTE = JSON.parse(readFileSync(new URL("../../../spiele/mathe/m20-streifenbrett/texte.json", import.meta.url), "utf8"));
const THEMEN = ["plus-0-und-1", "plus-2-und-3", "plus-mit-5", "tauschaufgaben-bis-10", "plus-bis-10-gemischt", "minus-0-1-alles-weg", "minus-bis-10-gemischt", "blitzrechnen-bis-20"];
const alle = THEMEN.flatMap((t) => aufgabenVon({ art: "paket", thema: t }));

test("texte.json ist das, was texteErzeugen liefert (nichts von Hand geändert)", () => {
  assert.deepEqual(TEXTE, L.texteErzeugen());
});

test("zahlwort: null bis zwanzig, groß geschrieben; sonst ein Fehler", () => {
  assert.deepEqual([0, 1, 11, 12, 17, 20].map(L.zahlwort), ["Null", "Eins", "Elf", "Zwölf", "Siebzehn", "Zwanzig"]);
  assert.throws(() => L.zahlwort(21));
  assert.throws(() => L.zahlwort(-1));
});

test("ortVon: bei Plus das Ergebnis, bei Minus der Rest; jeder Ort liegt im Garten (0 bis 20)", () => {
  assert.equal(L.ortVon({ op: "plus", a: 8, c: 13 }), 13);
  assert.equal(L.ortVon({ op: "minus", a: 13, c: 15 }), 13);
  for (const a of alle) {
    const o = L.ortVon(a.daten);
    assert.ok(Number.isInteger(o) && o >= 0 && o <= L.PLAETZE, a.key);
  }
  assert.deepEqual([...L.LATERNEN], [5, 10, 15]);
});

test("paket: jede Aufgabe aller Themen hat Sätze, Hilfe und Spur (alle Stücke stehen in texte.json)", () => {
  const stuecke = new Set([
    ...Object.values(TEXTE.zahl), ...Object.values(TEXTE.zahlEnde), ...Object.values(TEXTE.zahlFrage), ...Object.values(TEXTE.wort),
  ]);
  for (const a of alle) {
    const d = a.daten;
    for (const teile of [L.aufgabeTeile(TEXTE, d), L.gleichungTeile(TEXTE, d), L.hilfeTeile(TEXTE, d), L.hierTeile(TEXTE, L.ortVon(d))]) {
      assert.ok(teile.length > 0, a.key);
      for (const t of teile) assert.ok(stuecke.has(t), `${a.key}: Stück „${t}“ fehlt in texte.json`);
    }
    const spur = L.spurVon(d);
    const bis = d.op === "plus" ? d.c : d.c + d.b;
    assert.equal(spur.length, bis, `${a.key}: Abschnitte`);
    assert.ok(spur.every((s) => s.busch >= 1 && s.busch <= 20), a.key);
  }
});

test("Sätze: Aufgabe, Gleichung, Hilfe, Daneben als Stücke", () => {
  const plus = { op: "plus", a: 8, b: 5, c: 13 };
  const minus = { op: "minus", a: 13, b: 2, c: 15 };
  assert.deepEqual(L.aufgabeTeile(TEXTE, plus), ["Acht", "Plus", "Fünf."]);
  assert.deepEqual(L.aufgabeTeile(TEXTE, minus), ["Fünfzehn", "Minus", "Zwei."]);
  assert.deepEqual(L.gleichungTeile(TEXTE, plus), ["Acht", "Plus", "Fünf", "Gleich", "Dreizehn."]);
  assert.deepEqual(L.gleichungTeile(TEXTE, minus), ["Fünfzehn", "Minus", "Zwei", "Gleich", "Dreizehn."]);
  assert.deepEqual(L.hilfeTeile(TEXTE, plus), ["Bis hier sind es", "Acht.", "Und noch", "Fünf?"]);
  assert.deepEqual(L.hilfeTeile(TEXTE, minus), ["Bis hier sind es", "Fünfzehn.", "Und", "Zwei", "zurück?"]);
  assert.deepEqual(L.hilfeTeile(TEXTE, { op: "plus", a: 6, b: 0, c: 6 }), ["Es kommt nichts dazu."]);
  assert.deepEqual(L.hilfeTeile(TEXTE, { op: "minus", a: 6, b: 0, c: 6 }), ["Es geht nichts weg."]);
  assert.deepEqual(L.hierTeile(TEXTE, 12), ["Hier ist", "Zwölf."]);
});

test("hilfeVon: die Probe hält vor dem Ergebnis und ist nie die Lösung; bei ± 0 glimmen nur die Laternen", () => {
  assert.deepEqual(L.hilfeVon({ op: "plus", a: 8, b: 5, c: 13 }), { art: "bis", bis: 8 });
  assert.deepEqual(L.hilfeVon({ op: "minus", a: 13, b: 2, c: 15 }), { art: "bis", bis: 15 });
  assert.deepEqual(L.hilfeVon({ op: "plus", a: 6, b: 0, c: 6 }), { art: "null", bis: 0 });
  assert.deepEqual(L.hilfeVon({ op: "minus", a: 8, b: 0, c: 8 }), { art: "null", bis: 0 });
  for (const a of alle) {
    const h = L.hilfeVon(a.daten);
    assert.notEqual(h.bis, L.ortVon(a.daten), `${a.key}: die Probe hielte schon beim Ergebnis`);
    assert.equal(L.probeAbschnitte(a.daten), h.bis);
  }
});

test("spurVon: Plus a helle und b dunkle Abschnitte vorwärts; Minus c helle vor und b dunkle zurück", () => {
  const p = L.spurVon({ op: "plus", a: 8, b: 5, c: 13 });
  assert.equal(p.length, 13);
  assert.deepEqual(p.map((s) => s.art), [...Array(8).fill("hell"), ...Array(5).fill("dunkel")]);
  assert.deepEqual(p.map((s) => s.busch), Array.from({ length: 13 }, (_, i) => i + 1));
  assert.ok(p.every((s) => s.bahn === 0));
  const m = L.spurVon({ op: "minus", a: 13, b: 2, c: 15 });
  assert.equal(m.length, 17);
  assert.ok(m.slice(0, 15).every((s) => s.art === "hell" && s.bahn === 0));
  assert.deepEqual(m.slice(15), [{ busch: 15, art: "dunkel", bahn: 1 }, { busch: 14, art: "dunkel", bahn: 1 }]);
  // c − c: die Spur kommt zum Tor zurück
  const alles = L.spurVon({ op: "minus", a: 0, b: 3, c: 3 });
  assert.deepEqual(alles.slice(3).map((s) => s.busch), [3, 2, 1]);
  // + 0 und − 0: keine dunklen Abschnitte
  assert.ok(L.spurVon({ op: "plus", a: 6, b: 0, c: 6 }).every((s) => s.art === "hell"));
  assert.equal(L.spurVon({ op: "minus", a: 6, b: 0, c: 6 }).filter((s) => s.art === "dunkel").length, 0);
});

test("abschnittMs und tonHoehe: die ganze Spur entsteht in etwa 1,4 s; jeder Abschnitt einen Ton höher", () => {
  assert.equal(L.abschnittMs(0), 0);
  assert.equal(L.abschnittMs(5), 110);
  assert.equal(L.abschnittMs(20), 70);
  for (const n of [1, 5, 13, 17, 20]) assert.ok(L.abschnittMs(n) * n <= 1500, String(n));
  for (let i = 1; i < 20; i++) assert.ok(L.tonHoehe(i + 1) > L.tonHoehe(i), String(i));
});

test("stufeBild: material mit Laternen und Lücken, vorstellung nur Laternen, kopf nichts", () => {
  assert.deepEqual(L.stufeBild("material"), { laternen: true, luecken: true });
  assert.deepEqual(L.stufeBild("vorstellung"), { laternen: true, luecken: false });
  assert.deepEqual(L.stufeBild("kopf"), { laternen: false, luecken: false });
});

test("kandidaten: Ort, Nachbarn und das verwechselte Rechenzeichen, im Garten bis 20", () => {
  assert.deepEqual(L.kandidaten({ op: "plus", a: 6, b: 3, c: 9 }), [9, 10, 8, 3]);
  assert.deepEqual(L.kandidaten({ op: "minus", a: 5, b: 4, c: 9 }), [5, 6, 4, 13]);
  assert.ok(L.kandidaten({ op: "plus", a: 20, b: 0, c: 20 }).every((x) => x >= 0 && x <= 20));
});

test("naechsteFreude: nie zweimal gleich, Blätter nur selten; naechstesTier: nie zweimal dasselbe; witz: höchstens jede fünfte Lösung", () => {
  for (const v of [null, "hoch", "augen", "blaetter"]) for (let i = 0; i < 40; i++) assert.notEqual(L.naechsteFreude(v), v);
  assert.equal(L.naechsteFreude("hoch", () => 0.1), "blaetter");
  assert.equal(L.naechsteFreude("blaetter", () => 0.1), "hoch");
  let blaetter = 0;
  for (let i = 0; i < 1000; i++) if (L.naechsteFreude(null) === "blaetter") blaetter++;
  assert.ok(blaetter > 100 && blaetter < 300, String(blaetter));
  for (const v of [null, "frosch", "amsel", "katze"]) for (let i = 0; i < 40; i++) assert.notEqual(L.naechstesTier(v), v);
  assert.equal(L.witz(3), null);
  assert.equal(L.witz(4, () => 0.9), null);
  assert.equal(L.witz(4, () => 0.1), "parkt");
});

// --- Aufgabenart paket ------------------------------------------------------------------------------------------------

test("paket: Schlüssel mit Thema, daten wie rechnen plus Kniff; paketAus liest ihn zurück", () => {
  const a = aufgabenVon({ art: "paket", thema: "plus-2-und-3" });
  assert.ok(a.length > 0);
  const x = a.find((t) => t.key === "paket:plus-2-und-3:5+2");
  assert.deepEqual(x, { key: "paket:plus-2-und-3:5+2", art: "paket", daten: { op: "plus", a: 5, b: 2, c: 7, raum: 10, kniff: "zwei-drei" } });
  const m = aufgabenVon({ art: "paket", thema: "minus-bis-10-gemischt" }).find((t) => t.key === "paket:minus-bis-10-gemischt:9-4");
  assert.deepEqual(m?.daten, { op: "minus", a: 5, b: 4, c: 9, raum: 10, kniff: "gemischt" });
  assert.deepEqual(paketAus("paket:minus-bis-10-gemischt:9-4"), { thema: "minus-bis-10-gemischt", op: "minus", a: 5, b: 4, c: 9 });
  assert.deepEqual(paketAus("paket:plus-2-und-3:5+2"), { thema: "plus-2-und-3", op: "plus", a: 5, b: 2, c: 7 });
  for (const k of ["paket:gibt-es-nicht:1+1", "paket:plus-2-und-3:15+9", "paket:minus-bis-10-gemischt:3-4", "plus:1+1", "", null]) assert.equal(paketAus(k), null, String(k));
  assert.deepEqual(aufgabenVon({ art: "paket", thema: "gibt-es-nicht" }), []);
  assert.deepEqual(aufgabenVon({ art: "paket" }), []);
  assert.equal(paketKniff("plus-mit-5", "plus", 5, 3, 8), "fuenf");
  assert.equal(paketKniff("gibt-es-nicht", "plus", 5, 3, 8), "gemischt");
});

test("paket: die Pools der Themen (Pakete, Tausch mit der kleinen Zahl zuerst, c − 0, c − 1, c − c, alles bis 20 ohne ± 0)", () => {
  const keys = (t) => aufgabenVon({ art: "paket", thema: t }).map((x) => x.key.split(":")[2]);
  assert.ok(keys("plus-0-und-1").includes("6+0") && keys("plus-0-und-1").includes("6+1") && keys("plus-0-und-1").includes("0+6") && keys("plus-0-und-1").includes("1+6"));
  assert.ok(keys("plus-2-und-3").every((k) => /\+(2|3)$/.test(k)));
  assert.ok(keys("plus-mit-5").includes("5+3") && keys("plus-mit-5").includes("2+5") && keys("plus-mit-5").includes("5+5"));
  assert.ok(keys("tauschaufgaben-bis-10").every((k) => { const [a, b] = k.split("+").map(Number); return a <= 3 && b > 3 && a + b <= 10; }));
  assert.ok(keys("plus-bis-10-gemischt").every((k) => k.split("+").map(Number).reduce((s, x) => s + x, 0) <= 10));
  assert.ok(keys("plus-bis-10-gemischt").includes("0+9") && keys("plus-bis-10-gemischt").includes("5+5"));
  assert.ok(keys("minus-0-1-alles-weg").every((k) => { const [c, b] = k.split("-").map(Number); return b === 0 || b === 1 || b === c; }));
  assert.ok(keys("minus-0-1-alles-weg").includes("8-0") && keys("minus-0-1-alles-weg").includes("8-1") && keys("minus-0-1-alles-weg").includes("8-8"));
  assert.ok(keys("minus-bis-10-gemischt").includes("10-6") && keys("minus-bis-10-gemischt").includes("7-0"));
  const blitz = keys("blitzrechnen-bis-20");
  assert.ok(blitz.includes("7+8") && blitz.includes("13-6") && blitz.includes("9+9") && blitz.includes("16-7"));
  assert.ok(!blitz.some((k) => /[+-]0$/.test(k) || /^0\+/.test(k)));
  // jede Aufgabe kommt je Thema nur einmal vor, und der Schlüssel ist über alle Themen eindeutig
  assert.equal(new Set(alle.map((a) => a.key)).size, alle.length);
});

test("paket: Schwierigkeit, Zielzeit und darstellbar nach Zahlenraum", () => {
  assert.equal(ZIEL_MS.paket, 6000);
  const a = aufgabenVon({ art: "paket", thema: "blitzrechnen-bis-20" });
  const leicht = a.find((x) => x.key.endsWith(":1+1"));
  const schwer = a.find((x) => x.key.endsWith(":9+9"));
  assert.ok(schwierigkeit(schwer) > schwierigkeit(leicht));
  assert.equal(darstellbar(leicht, { art: "paket", max: 20 }), true);
  assert.equal(darstellbar(schwer, { art: "paket", max: 10 }), false);
  assert.equal(darstellbar(leicht, { art: "rechnen", max: 20 }), false);
});
