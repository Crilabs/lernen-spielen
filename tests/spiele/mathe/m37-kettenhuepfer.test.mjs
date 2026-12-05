// M37 Kettenhüpfer: reine Spiellogik (spiele/mathe/m37-kettenhuepfer/logik.js) und die Sätze aus Daten (texte.json).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const L = await import("../../../spiele/mathe/m37-kettenhuepfer/logik.js");
const T = JSON.parse(readFileSync(new URL("../../../spiele/mathe/m37-kettenhuepfer/texte.json", import.meta.url), "utf8"));
const satz = (teile) => teile.join(" ");

test("hilfeVon: Probe über eine nahe Kernaufgabe, nie die Lösung selbst", () => {
  assert.deepEqual(L.hilfeVon(1), { kern: null, hell: [1] });
  assert.deepEqual(L.hilfeVon(2), { kern: 1, hell: [2] });
  assert.deepEqual(L.hilfeVon(4), { kern: 5, hell: [5] });
  assert.deepEqual(L.hilfeVon(5), { kern: 10, hell: [1, 2, 3, 4, 5] });
  assert.deepEqual(L.hilfeVon(7), { kern: 5, hell: [6, 7] });
  assert.deepEqual(L.hilfeVon(10), { kern: 5, hell: [6, 7, 8, 9, 10] });
  for (let a = 2; a <= 10; a++) assert.notEqual(L.hilfeVon(a).kern, a);
});

test("Geometrie: 100 Perlen liegen verschieden, in der Matte, jede Zeile läuft von links nach rechts", () => {
  const m = L.masse(72, 73.4);
  const orte = Array.from({ length: 100 }, (_, i) => L.perleOrt(i + 1, m));
  assert.equal(new Set(orte.map((o) => `${o.x.toFixed(2)}/${o.y.toFixed(2)}`)).size, 100);
  for (const o of orte) {
    assert.ok(o.x > 0 && o.x < m.breite, `x von ${o.p}`);
    assert.ok(o.y > 0 && o.y < m.hoehe, `y von ${o.p}`);
  }
  for (let r = 0; r < 10; r++) {
    for (let i = 1; i < 10; i++) assert.ok(orte[r * 10 + i].x > orte[r * 10 + i - 1].x, `Zeile ${r + 1}: Perle ${i + 1} rechts von ${i}`);
    assert.ok(Math.abs(orte[r * 10].x - orte[0].x) < 1e-9, `Zeile ${r + 1} beginnt links wie Zeile 1`);
    if (r > 0) assert.ok(orte[r * 10].y > orte[r * 10 - 1].y, "nächste Zeile liegt tiefer");
  }
  assert.ok(orte[4].x < orte[5].x, "Lücke nach der fünften");
});

test("Perle 14 liegt in Zeile 2 an vierter Stelle von links; bei 7 · 2 nimmt das Stück die 4 linken Perlen von Zeile 2", () => {
  const m = L.masse(72, 73.4);
  const o = L.perleOrt(14, m);
  assert.equal(o.zeile, 1);
  assert.equal(o.i, 3);
  assert.ok(Math.abs(o.x - L.perleOrt(4, m).x) < 1e-9, "unter Perle 4");
  const s = L.schnitt(14, 7, 2);
  assert.equal(s.art, "richtig");
  assert.equal(L.perleOrt(11, m).x < L.perleOrt(14, m).x && L.perleOrt(14, m).x < L.perleOrt(15, m).x, true);
});

test("Trefferflächen: gleich hoch, überlappen sich nicht in einer Zeile, tragen ihre Perle", () => {
  const m = L.masse(72, 73.4);
  for (let p = 1; p <= 100; p++) {
    const f = L.trefferFlaeche(p, m);
    assert.ok(f.breite >= m.schritt - 1e-9);
    assert.ok(f.perleX >= 0 && f.perleX <= f.breite, `Perle ${p} liegt in ihrer Fläche`);
    if (p % 10 !== 0) {
      const n = L.trefferFlaeche(p + 1, m);
      assert.ok(f.links + f.breite <= n.links + 1e-6, `Flächen ${p} und ${p + 1} überlappen`);
    }
  }
  const o = L.perleOrt(5, m);
  const s = L.schnittOrt(5, m);
  assert.ok(s.x > o.x, "Schnitt hinter Perle 5 liegt in der Lücke rechts");
});

test("schnitt: richtig, zu lang, zu kurz, Stäbe und Rest", () => {
  assert.deepEqual(L.schnitt(42, 6, 7), { c: 42, art: "richtig", staebe: 6, rest: 0 });
  assert.deepEqual(L.schnitt(44, 6, 7), { c: 42, art: "zuLang", staebe: 6, rest: 2 });
  assert.deepEqual(L.schnitt(35, 6, 7), { c: 42, art: "zuKurz", staebe: 5, rest: 0 });
  assert.deepEqual(L.schnitt(3, 6, 7), { c: 42, art: "zuKurz", staebe: 0, rest: 3 });
});

test("tierFuer: Maus bis 12, Pinguin bis 24, Zebra bis 39, Giraffe ab 40", () => {
  assert.equal(L.tierFuer(12), "maus");
  assert.equal(L.tierFuer(13), "pinguin");
  assert.equal(L.tierFuer(24), "pinguin");
  assert.equal(L.tierFuer(25), "zebra");
  assert.equal(L.tierFuer(39), "zebra");
  assert.equal(L.tierFuer(40), "giraffe");
  assert.equal(L.tierFuer(100), "giraffe");
});

test("kandidaten: Ergebnis und Nachbarn, immer auf der Kette", () => {
  assert.deepEqual(L.kandidaten(6, 7), [42, 35, 49]);
  assert.deepEqual(L.kandidaten(10, 10), [100, 90]);
  assert.deepEqual(L.kandidaten(1, 7), [7, 14]);
});

test("einfuehrungsReihe: nie dieselbe Aufgabe wie die erste", () => {
  assert.equal(L.einfuehrungsReihe(5, 7), 7);
  assert.equal(L.einfuehrungsReihe(2, 7), 8);
  assert.equal(L.einfuehrungsReihe(3, 10), 9);
  // Das Beispiel des Kindes (3 · n) geht über den ersten Knoten: 3n > 10.
  for (let a = 1; a <= 10; a++) for (let n = 2; n <= 10; n++) {
    const e = L.einfuehrungsReihe(a, n);
    assert.ok(3 * e > 10, `3 · ${e} liegt hinter dem ersten Knoten (${a} · ${n})`);
    if (a === 2 || a === 3) assert.notEqual(e, n, `Einführung wiederholt ${a} · ${n} nicht`);
  }
});

test("Sätze: Zahlen aus texte.json, alle Stücke vorhanden", () => {
  assert.equal(satz(L.aufgabeTeile(T, 6, 7)).includes("undefined"), false);
  for (let n = 2; n <= 10; n++) {
    for (let a = 1; a <= 10; a++) {
      for (const teile of [L.aufgabeTeile(T, a, n), L.gleichungTeile(T, a, n), L.hilfeTeile(T, a, n)]) {
        assert.ok(teile.every((t) => typeof t === "string" && t.length > 0), `Stück fehlt bei ${a}·${n}: ${JSON.stringify(teile)}`);
      }
    }
    for (const [s, r] of [[0, 3], [1, 0], [6, 0], [6, 1], [6, 2], [0, 1]]) {
      const teile = L.danebenTeile(T, n, s, r);
      assert.ok(teile.every((t) => typeof t === "string" && t.length > 0), `daneben ${n} ${s} ${r}`);
    }
  }
});

test("Freude: nie zweimal dieselbe, Witz erst nach fünf richtigen", () => {
  let v = null;
  for (let i = 0; i < 200; i++) {
    const f = L.naechsteFreude(v);
    assert.ok(L.FREUDE.includes(f));
    assert.notEqual(f, v);
    v = f;
  }
  assert.equal(L.witz("giraffe", 4), null);
  assert.equal(L.witz("giraffe", 5), "hals-beugen");
  assert.equal(L.witz("pinguin", 9), null);
});

test("bildWechsel: nur sichtbare Schritte, in der Reihenfolge", () => {
  assert.deepEqual(L.bildWechsel(null, "kopf"), []);
  assert.deepEqual(L.bildWechsel("kopf", "kopf"), []);
  assert.deepEqual(L.bildWechsel("material", "vorstellung"), ["staebe-weg"]);
  assert.deepEqual(L.bildWechsel("material", "kopf"), ["staebe-weg", "tuch-hin"]);
  assert.deepEqual(L.bildWechsel("kopf", "material"), ["tuch-weg", "staebe-hin"]);
});

test("klickZeiten und klickTon: steigend, höchstens die Gesamtzeit", () => {
  const z = L.klickZeiten(10);
  assert.equal(z.length, 10);
  assert.ok(z.every((t, i) => i === 0 || t > z[i - 1]));
  assert.ok(z.at(-1) <= 1150);
  assert.ok(L.klickTon(2) > L.klickTon(1));
  assert.ok(L.klickTon(6) > L.klickTon(5));
});

test("anzeigeText: Nomen bleiben groß, nur mal, ist, und, ein und Zahlwörter werden klein", () => {
  assert.equal(L.anzeigeText(T, L.hilfeTeile(T, 3, 2)), "Zwei mal zwei ist vier. Und noch ein Zweier?");
  assert.equal(L.anzeigeText(T, L.hilfeTeile(T, 7, 7)), "Fünf mal sieben ist fünfunddreißig. Und noch zwei Siebener?");
  assert.equal(L.anzeigeText(T, L.hilfeTeile(T, 4, 7)), "Fünf mal sieben ist fünfunddreißig. Und ein Siebener weniger?");
  assert.equal(L.anzeigeText(T, L.danebenTeile(T, 7, 6, 6)), "Sechs Siebener und sechs Perlen.");
  assert.equal(L.anzeigeText(T, L.danebenTeile(T, 7, 6, 1)), "Sechs Siebener und eine Perle.");
  assert.equal(L.anzeigeText(T, L.gleichungTeile(T, 6, 7)), "Sechs mal sieben ist zweiundvierzig.");
  assert.equal(L.anzeigeText(T, [T.wort.schere, T.zahlEnde[42]]), "Die Schere wartet hinter Perle zweiundvierzig.");
});
