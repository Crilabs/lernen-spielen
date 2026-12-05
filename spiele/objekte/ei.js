// <ls-objekt art="ei">: ein einzelnes Ei, aufrecht, die Spitze oben. Feld 0…40 × 0…50. Keine Schrift, keine Ziffer.
// Loses Ei der Ablage in M08 Stellentafel (Farbe wie in `eierkarton` und `zehnerkarton`).

import { form, naht, pfad, heller } from "../runde/kinder/stil.js";
import { EI } from "./eierkarton.js";
import { meldeObjekt, bild } from "./objekt.js";

/** Die Eiform: unten rund, oben etwas schmaler. */
const EIFORM = pfad("M20 3 C29 3 36 18 36 30 C36 41 29 47 20 47 C11 47 4 41 4 30 C4 18 11 3 20 3 Z");

meldeObjekt("ei", {
  zustaende: ["ganz"],
  zeichne: () => {
    const ei = form(EIFORM, EI, [13, 14], { s: 0.9, glanz: true });
    const licht = naht("M10 26 Q11 17 17 11", heller(EI, 0.6), 2.2);
    return bild({ breite: 40, hoehe: 50, teile: [{ stueck: ei }, { stueck: licht }], ursprung: [20, 47] });
  },
});
