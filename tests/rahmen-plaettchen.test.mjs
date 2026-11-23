import { test } from "node:test";
import assert from "node:assert/strict";
import { plaettchen, punkte, anzahlAus, breite, HOEHE } from "../spiele/rahmen/plaettchen-geometrie.js";

const abstand = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);

test("anzahlAus: ganze Zahlen 0 bis 9, als Zahl oder Text; alles andere wird abgewiesen, nicht geklemmt", () => {
  for (let n = 0; n <= 9; n++) {
    assert.equal(anzahlAus(n), n);
    assert.equal(anzahlAus(String(n)), n);
  }
  for (const roh of [10, -1, 7.5, "7.5", "", " ", "abc", "1e1", "+3", null, undefined, NaN, {}]) {
    assert.equal(anzahlAus(roh), null, String(roh));
    assert.equal(plaettchen(roh, true), null, String(roh));
  }
});

test("plaettchen: n Scheiben in beiden Anordnungen, nie übereinander, alle innerhalb des Rahmens, der Rahmen ist derselbe", () => {
  for (let n = 1; n <= 9; n++) {
    const g = plaettchen(n, true);
    const l = plaettchen(n, false);
    assert.equal(g.punkte.length, n);
    assert.equal(l.punkte.length, n);
    assert.equal(g.breite, l.breite, `${n}: gleicher Rahmen`);
    assert.equal(g.hoehe, HOEHE);
    for (const p of [g, l]) {
      for (const q of p.punkte) {
        assert.ok(q.x - 0.5 >= -1e-9 && q.x + 0.5 <= p.breite + 1e-9, `${n}: Scheibe in der Breite`);
        assert.ok(q.y - 0.5 >= -1e-9 && q.y + 0.5 <= HOEHE + 1e-9, `${n}: Scheibe in der Höhe`);
      }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) assert.ok(abstand(p.punkte[i], p.punkte[j]) >= 1, `${n}: Scheiben ${i} und ${j} berühren sich nicht`);
    }
  }
});

test("gestellt: Paare in zwei Reihen (oben, unten, gleiche Spalte), bei ungerader Zahl steht die letzte allein und abgesetzt dahinter", () => {
  const p7 = punkte(7, "gestellt");
  for (let k = 0; k < 3; k++) {
    assert.equal(p7[2 * k].x, p7[2 * k + 1].x, `Paar ${k} steht in einer Spalte`);
    assert.ok(p7[2 * k].y < p7[2 * k + 1].y, `Paar ${k}: oben, dann unten`);
  }
  const allein = p7[6];
  const naechste = Math.max(...p7.slice(0, 6).map((q) => q.x));
  assert.ok(allein.x - naechste > 1.2, "allein und abgesetzt: mehr Luft als zwischen zwei Paaren");
  assert.ok(allein.y > p7[0].y && allein.y < p7[1].y, "auf der Höhe zwischen den Reihen");
  const p6 = punkte(6, "gestellt");
  assert.equal(new Set(p6.map((q) => q.x)).size, 3, "sechs: drei Spalten, keins allein");
  assert.equal(plaettchen(7, true).allein, 1);
  assert.equal(plaettchen(8, true).allein, 0);
  assert.equal(plaettchen(9, true).paare, 4);
});

test("lose: dieselbe Anzahl liegt immer gleich (keine Zufallszahlen) und nicht in zwei sauberen Reihen", () => {
  assert.deepEqual(punkte(7, "lose"), punkte(7, "lose"));
  for (let n = 3; n <= 9; n++) {
    const ys = new Set(punkte(n, "lose").map((q) => Math.round(q.y * 100)));
    assert.ok(ys.size > 2, `${n}: die losen Scheiben liegen nicht exakt in zwei Reihen`);
  }
});

test("breite: wächst mit der Zahl, 0 ist leer", () => {
  assert.equal(breite(0), 0);
  assert.equal(plaettchen(0, true).punkte.length, 0);
  for (let n = 2; n <= 9; n++) assert.ok(breite(n) >= breite(n - 1) - 1e-9, `${n}`);
});
