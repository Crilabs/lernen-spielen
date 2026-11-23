// M14 Zauberhände: reine Spiellogik (spiele/mathe/m14-zwei-tonnen/logik.js) und die Sätze aus Daten (texte.json).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const L = await import("../../../spiele/mathe/m14-zwei-tonnen/logik.js");
const { laenge, LUECKE } = await import("../../../spiele/rahmen/perlen-geometrie.js");
const { aufgabenVon, darstellbar } = await import("../../../spiele/aufgabenarten.js");
const TEXTE = JSON.parse(readFileSync(new URL("../../../spiele/mathe/m14-zwei-tonnen/texte.json", import.meta.url), "utf8"));
const SPIELE = JSON.parse(readFileSync(new URL("../../../spiele/spiele.json", import.meta.url), "utf8"));

test("zerlegungAus: zerl:7:3+4 → { n, a, b }, alles andere null", () => {
  assert.deepEqual(L.zerlegungAus("zerl:7:3+4"), { n: 7, a: 3, b: 4 });
  assert.deepEqual(L.zerlegungAus("zerl:2:1+1"), { n: 2, a: 1, b: 1 });
  assert.deepEqual(L.zerlegungAus("zerl:10:9+1"), { n: 10, a: 9, b: 1 });
  assert.equal(L.zerlegungAus("zerl:7:3+5"), null); // Summe stimmt nicht
  assert.equal(L.zerlegungAus("zerl:11:5+6"), null); // über 10
  assert.equal(L.zerlegungAus("zerl:1:0+1"), null); // Teil 0 gibt es nicht
  assert.equal(L.zerlegungAus("menge:7"), null);
  assert.equal(L.zerlegungAus(undefined), null);
});

test("jede Aufgabe der Lernsteuerung (zerlegen-2 bis zerlegen-10) ist darstellbar und hat ihre Zeile in der Liste", () => {
  for (let n = 2; n <= 10; n++) {
    const alle = aufgabenVon({ art: "zerlegung", zahl: n });
    assert.equal(alle.length, n - 1);
    for (const a of alle) {
      const z = L.zerlegungAus(a.key);
      assert.ok(z, a.key);
      assert.ok(L.zeilen(n).includes(z.a), a.key);
      assert.ok(z.b >= 1 && z.b <= L.TREPPE, `${a.key}: der Stab b liegt in der Treppe`);
    }
  }
});

test("zeilen: geordnet von 1 + (n − 1) bis (n − 1) + 1", () => {
  assert.deepEqual(L.zeilen(2), [1]);
  assert.deepEqual(L.zeilen(7), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(L.zeilen(10), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test("wirkung: passt, steht über oder lässt eine Lücke", () => {
  assert.deepEqual(L.wirkung(7, 3, 4), { art: "passt", ueber: 0, fehlt: 0, summe: 7 });
  assert.deepEqual(L.wirkung(7, 3, 5), { art: "ueber", ueber: 1, fehlt: 0, summe: 8 });
  assert.deepEqual(L.wirkung(7, 3, 2), { art: "luecke", ueber: 0, fehlt: 2, summe: 5 });
  // Jeder Stab der Treppe außer b passt nicht: der Prüfstand findet immer genau einen richtigen.
  for (let n = 2; n <= 10; n++) for (let a = 1; a < n; a++) {
    const passt = Array.from({ length: L.TREPPE }, (_, i) => i + 1).filter((t) => L.wirkung(n, a, t).art === "passt");
    assert.deepEqual(passt, [n - a], `${n} = ${a} + ?`);
  }
});

test("fuge: die Lücke nach der fünften Perle liegt nur zwischen zwei kurzen Teilen, die zusammen mehr als fünf sind", () => {
  assert.equal(L.fuge(3, 4), LUECKE);
  assert.equal(L.fuge(5, 5), LUECKE);
  assert.equal(L.fuge(2, 3), 0); // zusammen nur fünf
  assert.equal(L.fuge(6, 2), 0); // der lange Teil trägt die Lücke selbst
  assert.equal(L.fuge(2, 6), 0);
});

test("zwei Teile liegen nebeneinander so lang wie der ganze Stab (bündig, die Lücke an derselben Stelle)", () => {
  for (let n = 2; n <= 10; n++) for (let a = 1; a < n; a++) {
    assert.ok(Math.abs(L.laengeNebeneinander(a, n - a) - laenge(n)) < 1e-9, `${n} = ${a} + ${n - a}`);
  }
});

test("Liste: doppelt, voll, geordnet", () => {
  assert.equal(L.istDoppelt([1, 3], 3), true);
  assert.equal(L.istDoppelt([1, 3], 2), false);
  assert.equal(L.listeVoll(4, [1, 2]), false);
  assert.equal(L.listeVoll(4, [3, 1, 2, 2]), true);
  assert.deepEqual(L.geordnet([3, 1, 2, 2]), [1, 2, 3]);
});

test("texte.json: zu jeder Zerlegung ein Satz „n gleich a plus b“, zu jedem Stab neben dem offenen Teil „a plus t gleich Summe“", () => {
  assert.equal(TEXTE.richtig["7:3"], "Sieben gleich drei plus vier.");
  assert.equal(TEXTE.richtig["2:1"], "Zwei gleich eins plus eins.");
  assert.equal(TEXTE.richtig["10:9"], "Zehn gleich neun plus eins.");
  assert.equal(TEXTE.daneben["3:5"], "Drei plus fünf gleich acht.");
  assert.equal(TEXTE.daneben["9:9"], "Neun plus neun gleich achtzehn.");
  for (let n = 2; n <= 10; n++) for (let a = 1; a < n; a++) assert.ok(TEXTE.richtig[`${n}:${a}`], `${n}:${a}`);
  for (let a = 1; a <= 9; a++) for (let t = 1; t <= 9; t++) assert.ok(TEXTE.daneben[`${a}:${t}`], `${a}:${t}`);
  for (const satz of [...Object.values(TEXTE.richtig), ...Object.values(TEXTE.daneben)]) assert.ok(satz.split(" ").length <= 8, satz);
});

test("spiele.json: Zauberhände ist eingetragen, die Arten sind darstellbar", () => {
  const s = SPIELE.spiele.find((x) => x.id === "zauberhaende");
  assert.ok(s);
  assert.equal(s.kategorie, "mathe");
  assert.equal(s.datei, "mathe/m14-zwei-tonnen/index.html");
  assert.equal(s.regal, null);
  for (let n = 2; n <= 10; n++) assert.ok(aufgabenVon({ art: "zerlegung", zahl: n }).every((a) => darstellbar(a, s.arten[0])), `zerlegen-${n}`);
});
