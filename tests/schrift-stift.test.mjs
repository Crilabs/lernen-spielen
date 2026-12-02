// Stift im Schreibfeld (spiele/schrift/stift.js, Christian 2026-11-22; Regel „Stift aktiv“ 2026-12-02):
// Standard: Finger, Stift und Maus schreiben. Das erste Stiftsignal schaltet „Stift aktiv“ ein; dann zählen Finger und
// aufliegende Hand nicht mehr. Per Tippen auf die Schaltfläche geht es wieder aus.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { zaehltAlsStift, setzeStiftAktiv, istStiftAktiv, merkeZeiger, beiStiftAenderung } from "../spiele/schrift/stift.js";

const zeiger = (/** @type {string} */ pointerType) => /** @type {any} */ ({ pointerType });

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

test("Mit Stift aktiv zählen Finger und aufliegende Hand nicht mehr", () => {
  merkeZeiger(zeiger("pen"));
  assert.equal(zaehltAlsStift(zeiger("touch")), false);
  assert.equal(zaehltAlsStift(zeiger("pen")), true);
  assert.equal(zaehltAlsStift(zeiger("mouse")), true);
});

test("Ausgeschaltet schreibt der Finger wieder; ein weiteres Stiftsignal schaltet erneut ein", () => {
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
