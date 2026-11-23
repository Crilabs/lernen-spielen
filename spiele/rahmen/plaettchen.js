// <ls-plaettchen anzahl="7" gestellt>
// Lernzeichen Plättchen (grundsaetze-bilder §4 M1, M7; M01 Paare bilden): so viele flache, runde Scheiben, wie `anzahl`
// sagt (0 bis 9), in Montessori-Rot, mit Tinte-Kontur, ohne Glanz und Gesicht. Jedes Spiel nimmt dieses Zeichen.
//
// - Ohne `gestellt` liegen sie lose verstreut, mit `gestellt` stehen sie in zwei Reihen zu Paaren, und bleibt eins
//   übrig, steht es allein und abgesetzt hinter den Paaren. Beide Anordnungen haben denselben Rahmen
//   (plaettchen-geometrie.js), nichts springt beim Wechsel.
// - Wechselt `gestellt`, rücken die Scheiben ruhig an ihren Platz (0,7 s; bei prefers-reduced-motion sofort). Nur
//   transform wird animiert. `ordne()` tut dasselbe und wartet, bis die Scheiben stehen (oder `ueberspringe()` sie
//   an ihr Ziel setzt).
// - `wackle()`: die allein stehende Scheibe wackelt einmal (nur wenn gestellt und n ungerade).
// - `hell`: Sonnenring um die allein stehende Scheibe (Hilfe, markiert nichts anderes); Klassen dafür am Shadow-Baum
//   nicht nötig, das Attribut genügt.
// - Größe bestimmt das Spiel per CSS `height` am Host (Vorgabe 6 rem für die zwei Reihen); die Breite folgt dem Rahmen.
//   Der Name („7 Plättchen“) steht als aria-label am Bild. Kein Ton.
// - Ungültige Anzahl (nicht 0 bis 9) oder fehlend: nichts gezeichnet, einmal ins Protokoll. 0 zeichnet nichts, ohne Fehler.

import { protokoll } from "../kern/protokoll.js";
import { TOKENS, LERNFARBE, definiere } from "./stil.js";
import { plaettchen, anzahlAus, HOEHE } from "./plaettchen-geometrie.js";

const TOKEN_CSS = Object.entries(TOKENS).map(([name, wert]) => `${name}: ${wert};`).join(" ");
/** Dauer, in der die Scheiben an ihren Platz rücken (ms). */
export const ORDNEN_MS = 700;

const CSS = `
:host { ${TOKEN_CSS} display: inline-block; vertical-align: bottom; height: 6rem; line-height: 0; }
:host([hidden]) { display: none; }
svg { display: block; height: 100%; width: auto; overflow: visible; }
svg.leer { display: none; }
.scheibe { transform-box: fill-box; transform-origin: center; }
.scheibe circle { fill: ${LERNFARBE.perle[1]}; stroke: var(--ls-tinte); stroke-width: var(--ls-kontur); vector-effect: non-scaling-stroke; }
.ring { fill: none; stroke: var(--ls-sonne); stroke-width: 0.22; }
.ring-aussen { fill: none; stroke: var(--ls-tinte); stroke-width: 0.06; }
@keyframes wackeln { 0%, 100% { transform: var(--lage) rotate(0deg); } 20% { transform: var(--lage) rotate(-16deg) scale(1.08); } 45% { transform: var(--lage) rotate(14deg) scale(1.08); } 70% { transform: var(--lage) rotate(-8deg); } }
.scheibe.wackelt { animation: wackeln 0.7s ease-in-out; }
`;

/** @param {number} x */
const z = (x) => String(Math.round(x * 1000) / 1000);

export class LsPlaettchen extends HTMLElement {
  static observedAttributes = ["anzahl", "gestellt", "hell"];

  constructor() {
    super();
    const wurzel = this.attachShadow({ mode: "open" });
    wurzel.innerHTML = `<style>${CSS}</style><style class="mass"></style><svg xmlns="http://www.w3.org/2000/svg"></svg>`;
    this.svg = /** @type {SVGSVGElement} */ (wurzel.querySelector("svg"));
    this.mass = /** @type {HTMLStyleElement} */ (wurzel.querySelector("style.mass"));
    this.gemeldet = false;
    /** @type {{ n: number, gestellt: boolean } | null} */
    this.gezeigt = null;
    /** @type {(() => void) | null} */
    this.fertig = null;
    this.zeichne();
  }

  /** @returns {number | null} die gezeigte Anzahl (null bei ungültigem Attribut) */
  get anzahl() {
    return anzahlAus(this.getAttribute("anzahl"));
  }

  connectedCallback() {
    if (!this.hasAttribute("anzahl")) this.melde("keine Anzahl");
  }

  attributeChangedCallback() {
    this.zeichne();
  }

  /** @param {string} grund */
  melde(grund) {
    if (this.gemeldet) return;
    this.gemeldet = true;
    protokoll(`ls-plaettchen: ${grund}`);
  }

  /** Setzt `gestellt` und wartet, bis die Scheiben an ihrem Platz stehen. @param {boolean} [gestellt] @returns {Promise<void>} */
  ordne(gestellt = true) {
    this.toggleAttribute("gestellt", gestellt);
    return new Promise((ok) => {
      this.fertig = ok;
      const ms = this.bewegt() ? ORDNEN_MS : 0;
      setTimeout(() => this.ueberspringe(), ms);
    });
  }

  /** Die Scheiben stehen sofort an ihrem Platz. */
  ueberspringe() {
    for (const s of this.svg.querySelectorAll(".scheibe")) /** @type {SVGElement} */ (s).style.transition = "none";
    const ok = this.fertig;
    this.fertig = null;
    ok?.();
  }

  /** Die allein stehende Scheibe wackelt einmal. */
  wackle() {
    const letzte = this.svg.querySelector(".scheibe.allein");
    if (!letzte || !this.bewegt()) return;
    letzte.classList.remove("wackelt");
    void /** @type {SVGElement} */ (letzte).getBoundingClientRect();
    letzte.classList.add("wackelt");
  }

  /** @returns {boolean} Bewegung erlaubt */
  bewegt() {
    return typeof matchMedia !== "function" || !matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  zeichne() {
    const gestellt = this.hasAttribute("gestellt");
    const p = plaettchen(this.getAttribute("anzahl"), gestellt);
    const svg = this.svg;
    if (!p || p.n === 0) {
      const roh = this.getAttribute("anzahl");
      if (!p && roh !== null) this.melde(`ungültige Anzahl ${roh}`);
      svg.setAttribute("class", "leer");
      svg.setAttribute("aria-hidden", "true");
      svg.removeAttribute("role");
      svg.removeAttribute("aria-label");
      svg.innerHTML = "";
      this.mass.textContent = "";
      this.gezeigt = null;
      return;
    }
    const gleicheMenge = this.gezeigt?.n === p.n;
    const scheiben = [...svg.querySelectorAll(".scheibe")];
    const alleinHell = this.hasAttribute("hell") && gestellt && p.allein === 1;
    if (!gleicheMenge || scheiben.length !== p.n) {
      // neu aufbauen: jede Scheibe an ihrem Platz, ohne Bewegung
      svg.innerHTML = p.punkte.map((q, i) => {
        const allein = gestellt && p.allein === 1 && i === p.n - 1;
        return `<g class="scheibe${allein ? " allein" : ""}" style="transform: translate(${z(q.x - 0.5)}px, ${z(q.y - 0.5)}px); --lage: translate(${z(q.x - 0.5)}px, ${z(q.y - 0.5)}px)"><circle cx="0.5" cy="0.5" r="0.5"/></g>`;
      }).join("");
    } else {
      // gleiche Menge, andere Anordnung: die Scheiben rücken (transition auf transform)
      const dauer = this.bewegt() ? `transform ${ORDNEN_MS}ms cubic-bezier(0.3, 1.3, 0.5, 1)` : "none";
      scheiben.forEach((el, i) => {
        const q = p.punkte[i];
        const s = /** @type {SVGElement} */ (el);
        s.style.transition = dauer;
        s.style.transform = `translate(${z(q.x - 0.5)}px, ${z(q.y - 0.5)}px)`;
        s.style.setProperty("--lage", `translate(${z(q.x - 0.5)}px, ${z(q.y - 0.5)}px)`);
        s.classList.toggle("allein", gestellt && p.allein === 1 && i === p.n - 1);
        s.classList.remove("wackelt");
      });
    }
    // Sonnenring um die allein stehende Scheibe
    svg.querySelectorAll(".ring, .ring-aussen").forEach((r) => r.remove());
    if (alleinHell) {
      const q = p.punkte[p.n - 1];
      svg.insertAdjacentHTML("beforeend", `<circle class="ring-aussen" cx="${z(q.x)}" cy="${z(q.y)}" r="0.82"/><circle class="ring" cx="${z(q.x)}" cy="${z(q.y)}" r="0.7"/>`);
    }
    svg.setAttribute("viewBox", `0 0 ${z(p.breite)} ${z(HOEHE)}`);
    svg.setAttribute("class", "plaettchen");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", `${p.n} Plättchen${gestellt ? (p.allein ? `: ${p.paare} ${p.paare === 1 ? "Paar" : "Paare"} und eins allein` : `: ${p.paare} ${p.paare === 1 ? "Paar" : "Paare"}`) : ""}`);
    svg.removeAttribute("aria-hidden");
    this.mass.textContent = `svg { aspect-ratio: ${z(p.breite)} / ${z(HOEHE)}; }`;
    this.gezeigt = { n: p.n, gestellt };
  }
}

definiere("ls-plaettchen", LsPlaettchen);
