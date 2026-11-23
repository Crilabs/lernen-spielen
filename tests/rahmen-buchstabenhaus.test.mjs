import { test } from "node:test";
import assert from "node:assert/strict";
import { buchstabenhausInhalt, buchstabenhausSvg, breiteAus, BAND, HAUS_HOEHE, HAUS_BREITE, TOENE } from "../spiele/rahmen/buchstabenhaus-geometrie.js";

const hell = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

test("Maße: drei Bänder zu 100 (wie die Schriftzeichen), Vorgabebreite 640", () => {
  assert.equal(BAND, 100);
  assert.equal(HAUS_HOEHE, 300);
  assert.equal(HAUS_BREITE, 640);
});

test("D10: das Erdgeschoss ist am hellsten, Dach und Keller nur dunkler (keine Bandfarben)", () => {
  assert.ok(hell(TOENE.erdgeschoss) > hell(TOENE.dach));
  assert.ok(hell(TOENE.erdgeschoss) > hell(TOENE.keller));
  for (const ton of [TOENE.dach, TOENE.erdgeschoss, TOENE.keller]) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(ton.slice(i, i + 2), 16));
    assert.ok(Math.max(r, g, b) - Math.min(r, g, b) <= 40, `${ton} ist kaum gesättigt`);
  }
});

test("mit Lineatur: Dach, Erdgeschoss, Keller in der Reihenfolge, Linien bei 100 und 200", () => {
  const s = buchstabenhausInhalt({ breite: 640 });
  const iDach = s.indexOf(`y="0" width="640" height="100" fill="${TOENE.dach}"`);
  const iEg = s.indexOf(`y="100" width="640" height="100" fill="${TOENE.erdgeschoss}"`);
  const iKeller = s.indexOf(`y="200" width="640" height="100" fill="${TOENE.keller}"`);
  assert.ok(iDach >= 0 && iEg > iDach && iKeller > iEg);
  assert.match(s, /M0 100 L640 100/);
  assert.match(s, /M0 200 L640 200/);
});

test("frei: nur die helle Fläche, keine Bänder", () => {
  const s = buchstabenhausInhalt({ lineatur: false });
  assert.ok(!s.includes(TOENE.dach) && !s.includes(TOENE.keller));
  assert.match(s, new RegExp(`height="300" fill="${TOENE.erdgeschoss}"`));
});

test("breiteAus: ungültige Breite fällt auf 640 zurück; svg hat die passende viewBox", () => {
  for (const roh of [null, undefined, "", "abc", 0, -5, NaN]) assert.equal(breiteAus(roh), 640, String(roh));
  assert.equal(breiteAus("480"), 480);
  assert.match(buchstabenhausSvg({ breite: 480 }), /viewBox="0 0 480 300"/);
});
