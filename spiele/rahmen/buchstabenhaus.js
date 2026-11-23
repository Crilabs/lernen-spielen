// <ls-buchstabenhaus breite="640" [frei]>
// Lernzeichen Buchstabenhaus (D10, docs/grundsaetze-bilder.md; Christian 2026-11-22 mit S18, als Baustein 2026-11-23):
// die feste Lineatur der Druckschrift – Dach, Erdgeschoss (am hellsten), Keller, nur Hell-Dunkel. Jedes Schreib- und
// Lesespiel, in dem das Kind Druckschrift schreibt oder Buchstabengrößen liest, nimmt dieses Zeichen.
//
// - Füllt seinen Platz (CSS-Größe am Host, Vorgabe 100 % × 100 %); das Spiel gibt ihm das Seitenverhältnis
//   breite : 300. Die Einheit ist BAND (100, wie spiele/woerter/schriftzeichen.js): Striche in einem SVG darüber mit
//   viewBox „0 0 breite 300“ liegen genau in den Bändern.
// - `breite` in Band-Einheiten (Vorgabe 640). `frei`: nur die helle Fläche ohne Bänder (Schwünge frei auf der Fläche).
// - Rein zum Ansehen: aria-hidden, keine Zeigerereignisse, kein Ton. Das Schreibfeld legt das Spiel darüber.

import { definiere } from "./stil.js";
import { buchstabenhausInhalt, breiteAus, HAUS_HOEHE } from "./buchstabenhaus-geometrie.js";

export { BAND, HAUS_HOEHE, HAUS_BREITE } from "./buchstabenhaus-geometrie.js";

const CSS = `
:host { display: block; width: 100%; height: 100%; pointer-events: none; line-height: 0; }
:host([hidden]) { display: none; }
svg { display: block; width: 100%; height: 100%; overflow: visible; }
`;

export class LsBuchstabenhaus extends HTMLElement {
  static observedAttributes = ["breite", "frei"];

  constructor() {
    super();
    const wurzel = this.attachShadow({ mode: "open" });
    wurzel.innerHTML = `<style>${CSS}</style><svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none"></svg>`;
    this.svg = /** @type {SVGSVGElement} */ (wurzel.querySelector("svg"));
    this.zeichne();
  }

  connectedCallback() {
    this.setAttribute("aria-hidden", "true");
  }

  attributeChangedCallback() {
    this.zeichne();
  }

  /** Mit Bändern (true) oder frei (false). */
  get lineatur() {
    return !this.hasAttribute("frei");
  }
  set lineatur(an) {
    this.toggleAttribute("frei", !an);
  }

  zeichne() {
    const breite = breiteAus(this.getAttribute("breite"));
    this.svg.setAttribute("viewBox", `0 0 ${breite} ${HAUS_HOEHE}`);
    this.svg.innerHTML = buchstabenhausInhalt({ breite, lineatur: this.lineatur });
  }
}

definiere("ls-buchstabenhaus", LsBuchstabenhaus);
