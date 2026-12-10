// Stift im Schreibfeld (spiele/schrift/stift.js, Christian 2026-11-22; Regel „Stift aktiv“ 2026-12-02):
// Standard: Finger, Stift und Maus schreiben. Das erste Stiftsignal schaltet „Stift aktiv“ ein; dann zählen Finger und
// aufliegende Hand nicht mehr. Per Tippen auf die Schaltfläche geht es wieder aus.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { zaehltAlsStift, setzeStiftAktiv, istStiftAktiv, merkeZeiger, beiStiftAenderung, istGrosserKontakt, kontaktProtokoll, kontaktZaehlerNull, GROSSER_KONTAKT, stattDessen, KLEINER_ANTEIL } from "../spiele/schrift/stift.js";

const zeiger = (/** @type {string} */ pointerType, /** @type {Record<string, number>} */ mehr = {}) => /** @type {any} */ ({ pointerType, ...mehr });

beforeEach(() => setzeStiftAktiv(false));

test("Standard: Finger, Stift und Maus schreiben", () => {
  assert.equal(istStiftAktiv(), false);
  assert.equal(zaehltAlsStift(zeiger("touch")), true);
  assert.equal(zaehltAlsStift(zeiger("pen")), true);
  assert.equal(zaehltAlsStift(zeiger("mouse")), true);
  assert.equal(zaehltAlsStift(zeiger("")), false);
});

test("Das erste Stiftsignal schaltet Stift aktiv ein", () => {
  merkeZeiger(zeiger("touch"));
  assert.equal(istStiftAktiv(), false, "ein Finger schaltet nichts ein");
  merkeZeiger(zeiger("mouse"));
  assert.equal(istStiftAktiv(), false, "die Maus auch nicht");
  merkeZeiger(zeiger("pen"));
  assert.equal(istStiftAktiv(), true);
});

test("Mit Stift aktiv zählen Pen, Maus und kleine Touches, die große Hand nicht", () => {
  merkeZeiger(zeiger("pen"));
  assert.equal(zaehltAlsStift(zeiger("touch", { width: 12, height: 12 })), true, "ein kleiner Touch ist der Stift (Christians Stift meldet sich als touch)");
  assert.equal(zaehltAlsStift(zeiger("touch", { width: 180, height: 140 })), false, "die flache Hand nicht");
  assert.equal(zaehltAlsStift(zeiger("pen")), true);
  assert.equal(zaehltAlsStift(zeiger("mouse")), true);
});

test("Finger und Stift mit großer gemeldeter Fläche schreiben (Christian 2026-12-10: bei 28 px schrieb nichts)", () => {
  setzeStiftAktiv(false);
  for (const g of [30, 45, 60, 99]) assert.equal(zaehltAlsStift(zeiger("touch", { width: g, height: g })), true, `${g} px`);
  setzeStiftAktiv(true);
  for (const g of [30, 45, 60, 99]) assert.equal(zaehltAlsStift(zeiger("touch", { width: g, height: g })), true, `${g} px im Stift-Modus`);
  assert.equal(GROSSER_KONTAKT, 100);
  assert.equal(zaehltAlsStift(zeiger("touch", { width: 100, height: 10 })), true, "an der Grenze noch");
  assert.equal(zaehltAlsStift(zeiger("touch", { width: 10, height: 101 })), false, "darüber die flache Hand");
});

test("stattDessen: ein deutlich kleinerer Kontakt oder ein Stift löst die aufliegende Hand ab", () => {
  assert.equal(KLEINER_ANTEIL, 0.6);
  const hand = { typ: "touch", groesse: 80 };
  assert.equal(stattDessen(zeiger("touch", { width: 20, height: 20 }), hand), true, "Stiftspitze nach aufliegender Hand");
  assert.equal(stattDessen(zeiger("touch", { width: 48, height: 40 }), hand), true, "an der Grenze 0,6");
  assert.equal(stattDessen(zeiger("touch", { width: 60, height: 60 }), hand), false, "ähnlich groß: zweiter Finger, nicht ablösen");
  assert.equal(stattDessen(zeiger("pen"), hand), true, "ein echter Stift löst jeden Touch ab");
  assert.equal(stattDessen(zeiger("touch", { width: 20, height: 20 }), { typ: "touch", groesse: 0 }), false, "ohne gemeldete Fläche nie");
  assert.equal(stattDessen(zeiger("touch", { width: 0, height: 0 }), hand), false);
  assert.equal(stattDessen(zeiger("touch", { width: 10, height: 10 }), { typ: "pen", groesse: 0 }), false, "ein Stift wird nie abgelöst");
});

test("Touch ohne gemeldete Fläche zählt (sonst wäre der Stift ausgesperrt)", () => {
  setzeStiftAktiv(true);
  assert.equal(zaehltAlsStift(zeiger("touch", { width: 1, height: 1 })), true);
  assert.equal(zaehltAlsStift(zeiger("touch", { width: 0, height: 0 })), true);
  assert.equal(zaehltAlsStift(zeiger("touch")), true);
});

test("Große Auflagefläche schreibt nie, auch mit Stift-Modus aus (Hand auflegen)", () => {
  setzeStiftAktiv(false);
  assert.equal(istGrosserKontakt(zeiger("touch", { width: 160, height: 120 })), true);
  assert.equal(zaehltAlsStift(zeiger("touch", { width: 160, height: 120 })), false);
  assert.equal(zaehltAlsStift(zeiger("touch", { width: 20, height: 20 })), true, "ein Finger oder Stift schreibt");
  assert.equal(istGrosserKontakt(zeiger("pen", { width: 160, height: 160 })), false, "ein Stift ist nie die Hand");
  assert.equal(zaehltAlsStift(zeiger("mouse", { width: 60, height: 60 })), true);
});

test("Ein Touch mit veränderlichem Druck schaltet Stift aktiv ein; Druck 0 oder 0,5 nicht", () => {
  merkeZeiger(zeiger("touch", { width: 10, height: 10, pressure: 0 }));
  assert.equal(istStiftAktiv(), false);
  merkeZeiger(zeiger("touch", { width: 10, height: 10, pressure: 0.5 }));
  assert.equal(istStiftAktiv(), false, "0,5 ist der Standard der Maus und vieler Finger");
  merkeZeiger(zeiger("touch", { width: 190, height: 190, pressure: 0.8 }));
  assert.equal(istStiftAktiv(), false, "die Hand schaltet nichts ein");
  merkeZeiger(zeiger("touch", { width: 10, height: 10, pressure: 0.37 }));
  assert.equal(istStiftAktiv(), true);
});

test("Diagnose: die ersten 20 Kontakte kommen ins Protokoll und auf den Server, mit Art, Fläche, Druck, Stift-Modus und gezählt", () => {
  /** @type {string[]} */
  const zeilen = [];
  setzeStiftAktiv(false);
  kontaktZaehlerNull();
  /** @type {any[]} */
  const server = [];
  for (let n = 0; n < 25; n++) kontaktProtokoll(zeiger("touch", { width: 12, height: 14, pressure: 0.5 }), true, (t) => zeilen.push(t), (art, d) => server.push({ art, ...d }));
  assert.equal(zeilen.length, 20);
  assert.equal(server.length, 20);
  assert.deepEqual([server[0].art, server[0].typ, server[0].width, server[0].height, server[0].pressure, server[0].gezaehlt], ["schreib-kontakt", "touch", 12, 14, 0.5, true]);
  assert.match(zeilen[0], /touch/);
  assert.match(zeilen[0], /12/);
  assert.match(zeilen[0], /14/);
  assert.match(zeilen[0], /0\.5/);
  assert.match(zeilen[0], /Stift-Modus aus/);
  assert.match(zeilen[0], /gezählt ja/);
  setzeStiftAktiv(true);
  /** @type {string[]} */
  const mehr = [];
  kontaktZaehlerNull();
  kontaktProtokoll(zeiger("touch", { width: 190, height: 190, pressure: 0 }), false, (t) => mehr.push(t), () => {});
  assert.match(mehr[0], /Stift-Modus an/);
  assert.match(mehr[0], /gezählt nein/);
});

test("Ausgeschaltet schreibt der Finger weiter; ein weiteres Stiftsignal schaltet erneut ein", () => {
  merkeZeiger(zeiger("pen"));
  setzeStiftAktiv(false);
  assert.equal(zaehltAlsStift(zeiger("touch")), true);
  merkeZeiger(zeiger("pen"));
  assert.equal(istStiftAktiv(), true);
});

test("Die Schaltfläche wird nur bei einer Änderung benachrichtigt", () => {
  /** @type {boolean[]} */
  const gemeldet = [];
  const weg = beiStiftAenderung((an) => gemeldet.push(an));
  setzeStiftAktiv(false);
  merkeZeiger(zeiger("pen"));
  merkeZeiger(zeiger("pen"));
  setzeStiftAktiv(false);
  weg();
  setzeStiftAktiv(true);
  assert.deepEqual(gemeldet, [true, false]);
});
