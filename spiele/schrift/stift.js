// Stift im Schreibfeld (Christian, 2026-11-22; geändert 2026-12-02): In den Schreibspielen (S18, S20 und alle weiteren
// mit Freihand-Strich) schreibt im Schreibfeld standardmäßig auch der Finger. Eingabestifte melden sich manchmal wie
// ein Finger (pointerType "touch"); darum gibt es die Schaltfläche „Stift aktiv“ am Schreibfeld: Sie schaltet sich beim
// ersten echten Stiftsignal (pointerType "pen") von selbst ein, dann zählen Finger und aufliegende Hand im Schreibfeld
// nicht mehr. Tippen (auch mit dem Finger) schaltet sie aus, dann schreibt der Finger wieder.
// Der Zustand gilt je Seite (Modulvariable), nicht am Gerät: Ein ungewollt gemerkter Zustand würde den Finger beim
// nächsten Start aussperren; der Stift schaltet sich ohnehin mit seinem ersten Signal wieder ein.
// Knöpfe und Figuren (Beenden, Hilfe, Pause, Ela, Lena …) sind eigene Elemente und gehen immer mit dem Finger.
// Während ein Strich läuft, zählt nur der Zeiger, der ihn begonnen hat (pointerId; Sache des Spiels).
//
// Die Maus zählt wie ein Stift: am Computer gibt es keinen Stift, und der Prüfstand schreibt mit synthetischen
// Ereignissen.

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

/** Jedes Zeigerereignis im Schreibfeld: das erste Stiftsignal schaltet „Stift aktiv“ ein. @param {PointerEvent} e */
export function merkeZeiger(e) {
  if (e.pointerType === "pen") setzeStiftAktiv(true);
}

/** Zählt dieses Zeigerereignis im Schreibfeld? @param {PointerEvent} e */
export function zaehltAlsStift(e) {
  if (e.pointerType === "pen" || e.pointerType === "mouse") return true;
  return e.pointerType === "touch" && !stiftAktiv;
}

const STIFT_SVG =
  '<svg viewBox="0 0 48 48" width="56" height="56" aria-hidden="true">' +
  '<path d="M33 7l8 8-22 22-10 2 2-10z" fill="#fffaf0" stroke="#3b3a36" stroke-width="3" stroke-linejoin="round"/>' +
  '<path d="M29 11l8 8" stroke="#3b3a36" stroke-width="3"/>' +
  '<path d="M11 29l8 8" stroke="#3b3a36" stroke-width="3"/></svg>';

let letzterStift = -Infinity;
let letzterHinweis = -Infinity;

/**
 * Hängt an ein Schreibfeld: das erste Stiftsignal (pointerdown oder pointermove mit pointerType "pen") schaltet
 * „Stift aktiv“ ein. Solange es an ist, zeigt ein Finger allein einen kleinen Stift an der berührten Stelle (kein Satz,
 * keine Stimme), denn er schreibt nicht; liegt die Hand beim Schreiben auf, erscheint nichts: 2 s nach dem letzten
 * Stiftsignal bleibt der Hinweis aus, und er kommt höchstens alle 2 s. Ist „Stift aktiv“ aus, schreibt der Finger und
 * es erscheint kein Hinweis.
 * Muss vor den eigenen pointerdown-Hörern des Spiels registriert werden (Erfassungsphase, damit es immer zuerst läuft).
 * @param {HTMLElement | SVGElement} feld
 */
export function stiftFeld(feld) {
  /** @type {HTMLElement & { style: CSSStyleDeclaration }} */ (feld).style.touchAction = "none";
  feld.addEventListener("pointerdown", (ev) => {
    const e = /** @type {PointerEvent} */ (ev);
    merkeZeiger(e);
    const jetzt = performance.now();
    if (zaehltAlsStift(e)) {
      if (e.pointerType === "pen") letzterStift = jetzt;
      return;
    }
    if (e.pointerType !== "touch") return;
    e.preventDefault();
    if (jetzt - letzterStift < 2000 || jetzt - letzterHinweis < 2000) return;
    letzterHinweis = jetzt;
    zeigeStift(e.clientX, e.clientY);
  }, true);
  for (const typ of ["pointermove", "pointerup"])
    feld.addEventListener(typ, (ev) => {
      const e = /** @type {PointerEvent} */ (ev);
      merkeZeiger(e);
      if (e.pointerType === "pen") letzterStift = performance.now();
    }, true);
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

/** Ein kleiner Stift wackelt an der Stelle und verschwindet (≈ 1,2 s). @param {number} x @param {number} y */
function zeigeStift(x, y) {
  const el = document.createElement("div");
  el.className = "stift-hinweis";
  el.innerHTML = STIFT_SVG;
  Object.assign(el.style, {
    position: "fixed", left: `${x - 8}px`, top: `${y - 52}px`, pointerEvents: "none", zIndex: "50",
    filter: "drop-shadow(0 2px 3px rgba(0,0,0,.25))",
  });
  document.body.append(el);
  const ani = el.animate(
    [
      { opacity: 0, transform: "translateY(6px) rotate(0deg)" },
      { opacity: 1, transform: "translateY(0) rotate(-12deg)", offset: 0.2 },
      { opacity: 1, transform: "rotate(10deg)", offset: 0.4 },
      { opacity: 1, transform: "rotate(-8deg)", offset: 0.6 },
      { opacity: 0, transform: "rotate(0deg)" },
    ],
    { duration: 1200, easing: "ease-out" },
  );
  ani.onfinish = () => el.remove();
}
