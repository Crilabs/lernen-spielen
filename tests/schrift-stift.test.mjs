// Stift im Schreibfeld (spiele/schrift/stift.js, Christian 2026-11-22; Regel „Stift aktiv“ 2026-12-02):
// Standard: Finger, Stift und Maus schreiben. Das erste Stiftsignal schaltet „Stift aktiv“ ein; dann zählen Finger und
// aufliegende Hand nicht mehr. Per Tippen auf die Schaltfläche geht es wieder aus.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { zaehltAlsStift, setzeStiftAktiv, istStiftAktiv, merkeZeiger, beiStiftAenderung, istGrosserKontakt, kontaktProtokoll, kontaktZaehlerNull, GROSSER_KONTAKT } from "../spiele/schrift/stift.js";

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
  assert.equal(zaehltAlsStift(zeiger("touch", { width: 90, height: 80 })), false, "die aufliegende Hand nicht");
  assert.equal(zaehltAlsStift(zeiger("pen")), true);
  assert.equal(zaehltAlsStift(zeiger("mouse")), true);
});

test("Kleiner Touch zählt im Stift-Modus, an der Grenze (28 px) noch, darüber nicht", () => {
  setzeStiftAktiv(true);
  assert.equal(GROSSER_KONTAKT, 28);
  assert.equal(zaehltAlsStift(zeiger("touch", { width: 28, height: 10 })), true);
  assert.equal(zaehltAlsStift(zeiger("touch", { width: 10, height: 28 })), true);
  assert.equal(zaehltAlsStift(zeiger("touch", { width: 10, height: 28.5 })), false);
  assert.equal(zaehltAlsStift(zeiger("touch", { width: 29, height: 5 })), false);
});

test("Touch ohne gemeldete Fläche zählt (sonst wäre der Stift ausgesperrt)", () => {
  setzeStiftAktiv(true);
  assert.equal(zaehltAlsStift(zeiger("touch", { width: 1, height: 1 })), true);
  assert.equal(zaehltAlsStift(zeiger("touch", { width: 0, height: 0 })), true);
  assert.equal(zaehltAlsStift(zeiger("touch")), true);
});

test("Große Auflagefläche schreibt nie, auch mit Stift-Modus aus (Hand auflegen)", () => {
  assert.equal(istStiftAktiv(), false);
  assert.equal(istGrosserKontakt(zeiger("touch", { width: 60, height: 60 })), true);
  assert.equal(zaehltAlsStift(zeiger("touch", { width: 60, height: 60 })), false);
  assert.equal(zaehltAlsStift(zeiger("touch", { width: 20, height: 20 })), true, "ein Finger oder Stift schreibt");
  assert.equal(istGrosserKontakt(zeiger("pen", { width: 60, height: 60 })), false, "ein Stift ist nie die Hand");
  assert.equal(zaehltAlsStift(zeiger("mouse", { width: 60, height: 60 })), true);
});

test("Ein Touch mit veränderlichem Druck schaltet Stift aktiv ein; Druck 0 oder 0,5 nicht", () => {
  merkeZeiger(zeiger("touch", { width: 10, height: 10, pressure: 0 }));
  assert.equal(istStiftAktiv(), false);
  merkeZeiger(zeiger("touch", { width: 10, height: 10, pressure: 0.5 }));
  assert.equal(istStiftAktiv(), false, "0,5 ist der Standard der Maus und vieler Finger");
  merkeZeiger(zeiger("touch", { width: 90, height: 90, pressure: 0.8 }));
  assert.equal(istStiftAktiv(), false, "die Hand schaltet nichts ein");
  merkeZeiger(zeiger("touch", { width: 10, height: 10, pressure: 0.37 }));
  assert.equal(istStiftAktiv(), true);
});

test("Diagnose: die ersten 8 Kontakte kommen ins Protokoll, mit Art, Fläche, Druck, Stift-Modus und gezählt", () => {
  /** @type {string[]} */
  const zeilen = [];
  setzeStiftAktiv(false);
  kontaktZaehlerNull();
  for (let n = 0; n < 12; n++) kontaktProtokoll(zeiger("touch", { width: 12, height: 14, pressure: 0.5 }), true, (t) => zeilen.push(t));
  assert.equal(zeilen.length, 8);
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
  kontaktProtokoll(zeiger("touch", { width: 90, height: 90, pressure: 0 }), false, (t) => mehr.push(t));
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
