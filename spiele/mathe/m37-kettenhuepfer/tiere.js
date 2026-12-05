// Die vier Zootiere des Perlenstands (Idee §7): Maus, Pinguin, Zebra, Giraffe, alle im Profil bzw. von vorn nach links
// zu Timo gewandt, im Stil der Runde (Silhouette mit einer Tintenlinie, eine Schattenstufe; docs/figuren.md §4). Die Maus
// ist die der Runde (spiele/runde/tiere/maus.js), die anderen drei sind spieleigen. Das Zeichnen folgt tiere.js der Runde.
import { INK, form, flach, falte, naht, oval, pfad } from "../../runde/kinder/stil.js";
import { tierSvg } from "../../runde/tiere/tiere.js";

/**
 * @typedef {{ id: string, name: string, hoehe: number, breite: number, hals: [number, number], halsBreite: number, svg: string }} Zootier
 * hoehe: Bildhöhe in rem; breite: Breite in rem; hals: Mitte des Halses, wo die Kette liegt (rem von links oben); halsBreite: wie dick der Hals ist (rem).
 */

/** @param {import("../../runde/kinder/stil.js").Stueck[]} teile @param {number} b @param {number} h @param {string} name */
function zeichne(teile, b, h, name) {
  return `<svg class="tier-bild" viewBox="0 0 ${b} ${h}" overflow="visible" role="img" aria-label="${name}" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">`
    + `<g fill="${INK}" stroke="${INK}" stroke-width="5">${teile.map((t) => t.kontur).join("")}</g>`
    + `<g>${teile.map((t) => t.svg).join("")}</g></svg>`;
}
const AUGE = (/** @type {number} */ x, /** @type {number} */ y, r = 2.6) =>
  ({ svg: `<circle cx="${x}" cy="${y}" r="${r}" fill="#1E1614" stroke="none"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.32}" fill="#fff" stroke="none"/>`, kontur: "" });

// --- Pinguin: von vorn, nach links schauend -------------------------------------------------------------------
const PINGUIN = [
  form(oval(46, 24, 7, 11), "#33405C", [43, 17]), // Flosse hinten
  form(oval(26, 60, 22, 33), "#33405C", [18, 40], { glanz: true }),
  form(oval(22, 64, 14, 26), "#FBF6EA", [16, 48]),
  form(oval(22, 26, 16, 15), "#33405C", [15, 18]),
  form(oval(18, 29, 9, 9), "#FBF6EA", [14, 24], { kontur: false }),
  form(pfad("M12 30 L1 33 C0 35 2 37 5 37 L14 36Z"), "#F2A33C", [6, 32]),
  AUGE(16, 24),
  form(oval(8, 66, 6, 17), "#2B3550", [6, 56]), // Flosse vorn
  flach(oval(14, 92, 8, 3.2), "#F2A33C"), flach(oval(32, 92, 8, 3.2), "#F2A33C"),
];

// --- Zebra: Profil nach links -----------------------------------------------------------------------------------
const ZEBRA = [
  form(pfad("M100 34 C108 38 112 52 110 62 C106 56 104 46 100 34Z"), "#2B2430", [104, 42]), // Schweif
  form(pfad("M82 66 L88 66 L88 94 L80 94Z"), "#EFEBE2", [82, 72]), // Hinterbein fern
  form(pfad("M48 66 L56 66 L54 94 L46 94Z"), "#EFEBE2", [49, 72]),
  form(oval(72, 54, 38, 22), "#F7F3EA", [60, 44], { glanz: true }),
  ...[50, 60, 70, 80, 90].map((x) => flach(oval(x, 54, 3.4, x === 90 ? 14 : 17), "#2B2430")),
  form(pfad("M90 66 L98 66 L98 94 L90 94Z"), "#F7F3EA", [92, 72]), // Hinterbein nah
  form(pfad("M56 66 L64 66 L64 94 L56 94Z"), "#F7F3EA", [58, 72]),
  flach(pfad("M90 90 L98 90 L98 95 L90 95Z"), "#2B2430"), flach(pfad("M56 90 L64 90 L64 95 L56 95Z"), "#2B2430"),
  form(pfad("M44 46 C40 36 30 28 24 22 L36 14 C44 22 54 34 58 44Z"), "#F7F3EA", [38, 26]), // Hals
  flach(oval(46, 36, 2.6, 8), "#2B2430"),
  form(pfad("M26 20 C20 14 10 16 4 24 C0 30 2 36 8 38 C14 40 22 36 30 28Z"), "#F7F3EA", [14, 22], { glanz: true }), // Kopf
  form(oval(7, 32, 6, 5.4), "#6A5A52", [5, 29]),
  form(pfad("M26 14 L24 4 L32 12Z"), "#F7F3EA", [26, 10]), // Ohr
  flach(pfad("M27 12 L25.6 7 L30 11Z"), "#2B2430"),
  flach(pfad("M34 14 C40 18 46 28 50 38 L44 36 C40 28 36 20 30 16Z"), "#2B2430"), // Mähne
  AUGE(15, 24, 2.4),
  flach(oval(14, 30, 1.2, 1.2), "#2B2430"),
];

// --- Giraffe: Profil nach links ---------------------------------------------------------------------------------
const FLECK = "#B06B2C";
const GIRAFFE = [
  form(pfad("M100 100 C108 108 108 124 104 136 L100 136 C102 124 100 112 96 104Z"), "#D9A04A", [100, 108]), // Schwanz
  flach(oval(102, 138, 4, 6), "#6B3F1E"),
  form(pfad("M78 118 L86 118 L86 168 L77 168Z"), "#E5B25A", [79, 126]),
  form(pfad("M44 118 L52 118 L50 168 L42 168Z"), "#E5B25A", [45, 126]),
  form(oval(66, 108, 34, 22), "#F0C066", [54, 98], { glanz: true }),
  form(pfad("M88 118 L96 118 L96 168 L87 168Z"), "#F0C066", [89, 126]),
  form(pfad("M54 118 L62 118 L60 168 L52 168Z"), "#F0C066", [55, 126]),
  flach(pfad("M87 163 L96 163 L96 169 L87 169Z"), "#6B3F1E"), flach(pfad("M52 163 L60 163 L60 169 L52 169Z"), "#6B3F1E"),
  form(pfad("M44 100 C40 80 34 52 28 28 L42 24 C48 48 56 78 62 98Z"), "#F0C066", [38, 50], { glanz: true }), // Hals
  flach(oval(62, 104, 6, 5), FLECK), flach(oval(78, 112, 5.5, 4.6), FLECK), flach(oval(70, 96, 4.4, 3.8), FLECK), flach(oval(84, 104, 4, 3.4), FLECK),
  flach(oval(46, 80, 4.4, 5.6), FLECK), flach(oval(41, 56, 3.8, 5), FLECK), flach(oval(37, 38, 3.2, 4), FLECK), flach(oval(50, 92, 3.6, 4), FLECK),
  form(pfad("M42 24 C34 14 20 14 10 20 C4 24 4 32 10 34 C18 36 30 34 42 28Z"), "#F0C066", [22, 18], { glanz: true }), // Kopf
  form(oval(9, 29, 6.4, 5.4), "#E2A95A", [7, 26]),
  form(pfad("M40 18 L46 10 L48 20Z"), "#F0C066", [42, 16]), // Ohr
  flach(pfad("M36 14 L35 4"), "#6B3F1E"), flach(oval(35, 3.5, 2.6, 2.6), "#6B3F1E"),
  flach(pfad("M28 12 L26 3"), "#6B3F1E"), flach(oval(26, 2.5, 2.6, 2.6), "#6B3F1E"),
  AUGE(21, 22, 2.4),
  flach(oval(6, 28, 1, 1), "#6B3F1E"),
];

/** @param {string} id @param {string} name @param {number} hoehe Höhe in rem @param {number} b @param {number} h viewBox @param {[number, number]} hals Hals in viewBox-Einheiten @param {number} halsBreite @param {string} svg @returns {Zootier} */
const tier = (id, name, hoehe, b, h, hals, halsBreite, svg) => {
  const s = hoehe / h;
  return { id, name, hoehe, breite: b * s, hals: [hals[0] * s, hals[1] * s], halsBreite, svg };
};

/** @type {Readonly<Record<string, Zootier>>} */
export const ZOOTIERE = Object.freeze({
  maus: tier("maus", "Maus", 12, 80, 44, [25, 27], 5, tierSvg("maus", { blick: "links" })),
  pinguin: tier("pinguin", "Pinguin", 22, 52, 100, [22, 40], 8, zeichne(PINGUIN, 52, 100, "Pinguin")),
  zebra: tier("zebra", "Zebra", 26, 114, 100, [38, 30], 5.5, zeichne(ZEBRA, 114, 100, "Zebra")),
  giraffe: tier("giraffe", "Giraffe", 35, 110, 172, [36, 62], 4.6, zeichne(GIRAFFE, 110, 172, "Giraffe")),
});

void falte; void naht;
