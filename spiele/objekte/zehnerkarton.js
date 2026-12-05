// <ls-objekt art="zehnerkarton">: ein Zehnerkarton, von oben gesehen: flache Eierpappe mit zehn Mulden in zwei Reihen zu fünf
// (die Reihen mit einer Lücke dazwischen, wie die Zehnerstange nach der fünften Perle), in jeder ein Ei, darüber ein
// Klarsichtdeckel, durch den man die Eier sieht. Feld 0…100 × 0…66. Keine Schrift, keine Ziffer.
// Zehner des Eierstands in M08 Stellentafel: Der Karton ist das Päckchen aus zehn losen Eiern, die Eier in ihm sind zu sehen
// (Regeln §8: die Packung ist gemalt, und man sieht, was in ihr liegt). Farben der Eierpappe (`eierkarton`, `eierpappe`).

import { form, flach, naht, oval, pfad, zusammen, heller, dunkler } from "../runde/kinder/stil.js";
import { PAPPE, EI } from "./eierkarton.js";
import { meldeObjekt, bild } from "./objekt.js";

/** @typedef {import("../runde/kinder/stil.js").Stueck} Stueck */

/** Spalten und Reihen der Mulden. */
const SPALTEN = [16, 33, 50, 67, 84];
const REIHEN = [22, 45];

/** Mulde mit Ei, Mitte (cx, cy). @param {number} cx @param {number} cy @returns {Stueck} */
function mulde(cx, cy) {
  return zusammen(
    flach(oval(cx, cy + 1, 8.2, 8.6), dunkler(PAPPE, 0.28)),
    form(oval(cx, cy - 0.6, 6.4, 7.6), EI, [cx - 2.4, cy - 5], { s: 0.88, kontur: false }),
    naht(`M${cx - 3.2} ${cy - 3.4} Q${cx - 2.6} ${cy - 6.2} ${cx - 0.2} ${cy - 6.8}`, heller(EI, 0.5), 1.3),
  );
}

/** Zehnerkarton als Stück im Feld 0…100 × 0…66. @returns {Stueck} */
export function zehnerkartonStueck() {
  const schale = form(pfad("M8 4 L92 4 Q97 4 97 9 L97 57 Q97 62 92 62 L8 62 Q3 62 3 57 L3 9 Q3 4 8 4 Z"), PAPPE, [14, 10], { s: 0.94 });
  const mulden = [];
  for (const cy of REIHEN) for (const cx of SPALTEN) mulden.push(mulde(cx, cy));
  // Klarsichtdeckel: heller Schleier mit Rand und zwei Lichtstreifen (ohne Kontur, damit die Eier zu sehen bleiben).
  const deckel = {
    svg: `<path d="M8 4 L92 4 Q97 4 97 9 L97 57 Q97 62 92 62 L8 62 Q3 62 3 57 L3 9 Q3 4 8 4 Z" fill="#FFFFFF" opacity="0.28" stroke="none"/>`
      + `<path d="M10 9 L30 9 M10 14 L19 14" fill="none" stroke="#FFFFFF" stroke-width="2.2" opacity="0.8"/>`,
    kontur: "",
  };
  const rand = naht("M8 4 L92 4 Q97 4 97 9", dunkler(PAPPE, 0.35), 1.6);
  return zusammen(schale, ...mulden, deckel, rand);
}

meldeObjekt("zehnerkarton", {
  zustaende: ["zu"],
  zeichne: () => bild({ breite: 100, hoehe: 66, teile: [{ stueck: zehnerkartonStueck() }], ursprung: [50, 33] }),
});
