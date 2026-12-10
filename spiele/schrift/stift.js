// Stift im Schreibfeld (Christian, 2026-11-22; geändert 2026-12-02 und 2026-12-06): In den Schreibspielen (S18, S20 und alle
// weiteren mit Freihand-Strich) schreiben Stift, Maus und Finger. Eingabestifte melden sich oft wie ein Finger
// (pointerType "touch"); die Schaltfläche „Stift aktiv“ am Schreibfeld schaltet sich beim ersten echten Stiftsignal von selbst
// ein: pointerType "pen" oder ein Touch mit veränderlichem Druck (aktive Stifte liefern Druck).
// Unterschieden wird nach der Auflagefläche, IMMER (auch mit „Stift aktiv“ aus): Ein Touch mit großer Fläche
// (Math.max(width, height) > 28 CSS-Pixel: Handballen, aufliegende Hand) schreibt nie und stört keinen laufenden Strich. Ein
// kleiner Touch ist der Stift; meldet das Gerät keine Fläche (width und height ≤ 1), zählt er auch (sonst wäre der Stift
// ausgesperrt). Während ein Strich läuft, zählt nur der Zeiger, der ihn begonnen hat (pointerId; Sache des Spiels), also auch
// im Stift-Modus kein zweiter kleiner Touch.
// Der Zustand gilt je Seite (Modulvariable), nicht am Gerät.
// Knöpfe und Figuren (Beenden, Hilfe, Pause, Ela, Lena …) sind eigene Elemente und gehen immer mit dem Finger.
// Die Maus zählt wie ein Stift: am Computer gibt es keinen Stift, und der Prüfstand schreibt mit synthetischen Ereignissen.
// Diagnose: Die ersten 20 Kontakte je Seite im Schreibfeld gehen ins Fehlerprotokoll und ins Test-Protokoll des Servers
// (art „schreib-kontakt“), damit sich am echten Gerät nachsehen lässt, was Stift, Finger und Hand melden.
//
// Hand oder Stift? (Christian 2026-12-10: mit fester Grenze von 28 px schrieb auf seinem Gerät weder Stift noch Finger.)
// Eine feste kleine Grenze passt nicht zu jedem Gerät. Darum: Jeder Kontakt darf schreiben, außer einer wirklich großen
// Fläche (GROSSER_KONTAKT, etwa eine flache Hand). Die aufliegende Hand erkennt das Spiel im Verhältnis: Kommt zu einem
// laufenden Strich ein deutlich kleinerer Kontakt oder ein echter Stift dazu, war der laufende die Hand (`stattDessen`).

import { protokoll } from "../kern/protokoll.js";
import { notiere } from "../kern/testprotokoll.js";

/** Ab dieser Auflagefläche (CSS-Pixel, größte Seite, etwa 2,6 cm) ist ein Touch sicher eine Hand. */
export const GROSSER_KONTAKT = 100;
/** Ein neuer Kontakt ist „deutlich kleiner“, wenn er höchstens so groß ist wie dieser Anteil des laufenden. */
export const KLEINER_ANTEIL = 0.6;

/** Größte Seite der Auflagefläche (0, wenn das Gerät keine meldet). @param {PointerEvent} e */
export const kontaktGroesse = (e) => Math.max(e.width ?? 0, e.height ?? 0);

/**
 * Löst ein neuer Kontakt den laufenden Strich ab (der laufende war die Hand)? Ja, wenn der neue ein echter Stift ist und
 * der laufende ein Touch, oder wenn beide Touch sind und der neue deutlich kleiner ist (beide mit gemeldeter Fläche).
 * @param {PointerEvent} neu @param {{ typ: string, groesse: number }} laufend
 */
export function stattDessen(neu, laufend) {
  if (neu.pointerType === "pen" && laufend.typ === "touch") return true;
  if (neu.pointerType !== "touch" || laufend.typ !== "touch") return false;
  const g = kontaktGroesse(neu);
  return g > 1 && laufend.groesse > 1 && g <= KLEINER_ANTEIL * laufend.groesse;
}

let stiftAktiv = false;
/** @type {Set<(an: boolean) => void>} */
const hoerer = new Set();

/** Ist „Stift aktiv“ an? (Dann schreibt der Finger nicht.) */
export const istStiftAktiv = () => stiftAktiv;

/** Schaltet „Stift aktiv“; Hörer hören nur echte Änderungen. @param {boolean} an */
export function setzeStiftAktiv(an) {
  if (an === stiftAktiv) return;
  stiftAktiv = an;
  for (const f of hoerer) f(an);
}

/** @param {(an: boolean) => void} f @returns {() => void} Abmelden */
export function beiStiftAenderung(f) {
  hoerer.add(f);
  return () => hoerer.delete(f);
}

/** Hat ein Touch eine große Auflagefläche (Hand)? Pen und Maus nie. Ohne gemeldete Fläche (≤ 1) nicht. @param {PointerEvent} e */
export function istGrosserKontakt(e) {
  if (e.pointerType !== "touch") return false;
  return Math.max(e.width ?? 0, e.height ?? 0) > GROSSER_KONTAKT;
}

/** Jedes Zeigerereignis im Schreibfeld: das erste Stiftsignal (pen oder Touch mit veränderlichem Druck) schaltet „Stift aktiv“ ein. @param {PointerEvent} e */
export function merkeZeiger(e) {
  if (e.pointerType === "pen") setzeStiftAktiv(true);
  else if (e.pointerType === "touch" && !istGrosserKontakt(e) && e.pressure !== undefined && e.pressure !== 0 && e.pressure !== 0.5) setzeStiftAktiv(true);
}

/** Zählt dieses Zeigerereignis im Schreibfeld? Pen und Maus ja; ein Touch, wenn seine Auflagefläche nicht groß ist. @param {PointerEvent} e */
export function zaehltAlsStift(e) {
  if (e.pointerType === "pen" || e.pointerType === "mouse") return true;
  return e.pointerType === "touch" && !istGrosserKontakt(e);
}

let kontakte = 0;
/** Setzt den Zähler der Diagnose zurück (nur Tests). */
export const kontaktZaehlerNull = () => { kontakte = 0; };

/**
 * Diagnose: Die ersten 8 Kontakte je Seite ins Protokoll: Art, Fläche, Druck, Stift-Modus, gezählt.
 * @param {PointerEvent} e @param {boolean} gezaehlt @param {(text: string) => void} [schreibe]
 */
export function kontaktProtokoll(e, gezaehlt, schreibe = protokoll, server = notiere) {
  if (kontakte >= 20) return;
  kontakte++;
  schreibe(`Kontakt ${kontakte}: pointerType ${e.pointerType}, width ${e.width}, height ${e.height}, pressure ${e.pressure}, Stift-Modus ${stiftAktiv ? "an" : "aus"}, gezählt ${gezaehlt ? "ja" : "nein"}`);
  server("schreib-kontakt", { nr: kontakte, typ: e.pointerType, width: e.width, height: e.height, pressure: e.pressure,
    tiltX: e.tiltX, tiltY: e.tiltY, primaer: e.isPrimary, stiftModus: stiftAktiv, gezaehlt });
}

/**
 * Hängt an ein Schreibfeld: Stiftsignale (pointerdown, pointermove, pointerup) schalten „Stift aktiv“ ein, jeder Kontakt
 * kommt (die ersten 8) ins Protokoll, und ein Touch mit großer Auflagefläche (Hand) wird abgewiesen: kein Strich, keine
 * Geste des Systems. Auch mit „Stift aktiv“ aus.
 * Muss vor den eigenen pointerdown-Hörern des Spiels registriert werden (Erfassungsphase, damit es immer zuerst läuft).
 * @param {HTMLElement | SVGElement} feld
 */
export function stiftFeld(feld) {
  /** @type {HTMLElement & { style: CSSStyleDeclaration }} */ (feld).style.touchAction = "none";
  /** @type {HTMLElement & { style: CSSStyleDeclaration }} */ (feld).style.userSelect = "none";
  feld.addEventListener("pointerdown", (ev) => {
    const e = /** @type {PointerEvent} */ (ev);
    merkeZeiger(e);
    const gezaehlt = zaehltAlsStift(e);
    kontaktProtokoll(e, gezaehlt);
    if (!gezaehlt && e.pointerType === "touch") e.preventDefault();
  }, true);
  for (const typ of ["pointermove", "pointerup"])
    feld.addEventListener(typ, (ev) => merkeZeiger(/** @type {PointerEvent} */ (ev)), true);
}

const PLATZ_CSS = {
  position: "fixed", bottom: "0", left: "max(0rem, calc((100vw - 192rem) / 2))", width: "min(100vw, 192rem)",
  height: "0", zIndex: "50", pointerEvents: "none",
};

/**
 * Die Schaltfläche „Stift aktiv“ am Schreibfeld: Nebenknopf mit dem Symbol eines Stifts an einem festen Platz
 * (unten links, spiegelbildlich zur Hilfe, docs/bedienung.md §3), verdeckt das Schreibfeld nicht. Ein Sonnenring zeigt,
 * dass der Stift aktiv ist (aria-pressed). Tippen schaltet um; sie folgt auch dem ersten Stiftsignal von selbst.
 * @param {{ spiel?: string }} [o]
 * @returns {HTMLElement} der Platz (für `ausser` von verbindeTippen)
 */
export function stiftKnopf({ spiel } = {}) {
  import("../rahmen/knopf.js");
  const platz = document.createElement("div");
  platz.id = "stift-platz";
  Object.assign(platz.style, PLATZ_CSS);
  const ring = document.createElement("div");
  Object.assign(ring.style, {
    position: "absolute", left: "2.4rem", bottom: "2.4rem", width: "11rem", height: "11rem", borderRadius: "50%",
    pointerEvents: "auto",
  });
  // Als Text, damit die Audio-Sammlung (werkzeuge/audio/texte.mjs) den Namen findet: Er wird beim ersten Tippen gesprochen.
  ring.innerHTML = '<ls-knopf id="stift-knopf" symbol="stift.svg" name="Stift aktiv"></ls-knopf>';
  const knopf = /** @type {HTMLElement} */ (ring.firstElementChild);
  if (spiel) knopf.setAttribute("spiel", spiel);
  knopf.style.display = "block";
  const sonne = document.createElement("div");
  Object.assign(sonne.style, {
    position: "absolute", inset: "-0.8rem", border: "0.8rem solid var(--ls-sonne)", borderRadius: "50%",
    boxShadow: "0 0 0 0.3rem var(--ls-tinte)", pointerEvents: "none",
  });
  ring.append(sonne);
  platz.append(ring);
  /** @param {boolean} an */
  const zeige = (an) => {
    knopf.setAttribute("aria-pressed", String(an));
    knopf.dataset.aktiv = String(an);
    sonne.style.opacity = an ? "1" : "0";
  };
  zeige(stiftAktiv);
  beiStiftAenderung(zeige);
  knopf.addEventListener("click", () => setzeStiftAktiv(!stiftAktiv));
  document.body.append(platz);
  return platz;
}
