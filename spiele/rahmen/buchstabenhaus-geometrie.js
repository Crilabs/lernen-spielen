// Das Buchstabenhaus als SVG-Text, ohne DOM (getestet in tests/rahmen-buchstabenhaus.test.mjs); das Element dazu ist
// buchstabenhaus.js. Lernzeichen D10 (docs/grundsaetze-bilder.md): drei gleich hohe Bänder, oben Dach (Oberlänge),
// Mitte Erdgeschoss (Mittelband), unten Keller (Unterlänge). Das Erdgeschoss ist am hellsten, sonst nur Hell-Dunkel,
// keine Bandfarben.
//
// Einheit: ein Band ist BAND (100) hoch, wie die Schriftzeichen in spiele/woerter/schriftzeichen.js; das Haus ist also
// immer 300 hoch und `breite` breit. Wer Striche darüber legt, nimmt dieselbe Einheit (viewBox 0 0 breite 300).

/** Höhe eines Bandes. */
export const BAND = 100;
/** Höhe des ganzen Hauses (Dach, Erdgeschoss, Keller). */
export const HAUS_HOEHE = 3 * BAND;
/** Vorgabebreite (S18: 6,4 Bänder). */
export const HAUS_BREITE = 640;

/** Die Töne des Hauses: nur Hell-Dunkel, das Erdgeschoss am hellsten. */
export const TOENE = Object.freeze({
  dach: "#E6E1EF",
  erdgeschoss: "#FFFCF7",
  keller: "#D3CCE0",
  /** gestrichelte Linie zwischen Dach und Erdgeschoss */
  oberlinie: "#B9AED3",
  /** feste Grundlinie zwischen Erdgeschoss und Keller */
  grundlinie: "#6B5C96",
  /** Kreiderand */
  rand: "#FFFFFF",
});

/** Gültige Breite (positiv, endlich), sonst die Vorgabe. @param {unknown} roh */
export function breiteAus(roh) {
  const n = typeof roh === "number" ? roh : Number(String(roh ?? "").trim());
  return Number.isFinite(n) && n > 0 && String(roh ?? "").trim() !== "" ? n : HAUS_BREITE;
}

/**
 * Der Inhalt des Hauses (ohne <svg>-Hülle) in der Einheit BAND.
 * @param {{ breite?: number, lineatur?: boolean, klammer?: string }} [o]
 *   lineatur false: nur die helle Fläche (z. B. Schwünge frei auf der Fläche); klammer: id des clipPath
 * @returns {string}
 */
export function buchstabenhausInhalt({ breite = HAUS_BREITE, lineatur = true, klammer = "hausclip" } = {}) {
  const b = breiteAus(breite);
  const h = HAUS_HOEHE;
  const flaechen = lineatur
    ? `<rect x="0" y="0" width="${b}" height="${BAND}" fill="${TOENE.dach}"/>` +
      `<rect x="0" y="${BAND}" width="${b}" height="${BAND}" fill="${TOENE.erdgeschoss}"/>` +
      `<rect x="0" y="${2 * BAND}" width="${b}" height="${BAND}" fill="${TOENE.keller}"/>` +
      `<path d="M0 ${BAND} L${b} ${BAND}" stroke="${TOENE.oberlinie}" stroke-width="2.4" stroke-dasharray="10 8" fill="none"/>` +
      `<path d="M0 ${2 * BAND} L${b} ${2 * BAND}" stroke="${TOENE.grundlinie}" stroke-width="3.4" fill="none"/>`
    : `<rect x="0" y="0" width="${b}" height="${h}" fill="${TOENE.erdgeschoss}"/>`;
  return (
    `<clipPath id="${klammer}"><rect width="${b}" height="${h}" rx="22"/></clipPath>` +
    `<g clip-path="url(#${klammer})">${flaechen}</g>` +
    `<rect x="1.5" y="1.5" width="${b - 3}" height="${h - 3}" rx="21" fill="none" stroke="${TOENE.rand}" stroke-width="3" opacity="0.9"/>`
  );
}

/**
 * Das ganze Haus als <svg> (z. B. für Bilder außerhalb eines Spiels).
 * @param {{ breite?: number, lineatur?: boolean }} [o]
 */
export function buchstabenhausSvg(o = {}) {
  const b = breiteAus(o.breite);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${b} ${HAUS_HOEHE}" preserveAspectRatio="none" aria-hidden="true">${buchstabenhausInhalt(o)}</svg>`;
}
