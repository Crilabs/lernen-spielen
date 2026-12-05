// Das Schreibpult (S18): ein Holztisch in warmem Licht von links, quer liegende Bretter mit Maserung und Fugen, links ein Lichtstreifen,
// rechts unten ein Tintenfass. Reine Welt, keine Bedeutung (C3); Farben aus der Farbwelt (grundsaetze-bilder.md §6.2).
// Das Blatt, das Heft und das Stifteglas liegen als HTML darüber (index.html); das Blatt ist das Hellste.
//
// Maße wie bei m08-stellentafel/raum.js: viewBox 2600 × 1080 und `slice`, 1 rem (Bildhöhe / 108) = 10 Einheiten.
import { dunkler, flach, form, heller, naht, ton, zeichner, zusammen } from "../../start/zeichnen.js";

const B = 2600;
const H = 1080;
const HOLZ = "#C9A06E";
const TINTE_BLAU = "#2B3FA0";
const GLAS = "#8FB8C9";

/** @param {number} n */
const r = (n) => Math.round(n);

/** Tischplatte: Bretter quer, jedes Brett eine Spur anders; Fugen, Maserung, ein Lichtstreifen von links. */
function tisch() {
  const bretter = [];
  const hoehe = 150;
  for (let i = 0, y = 0; y < H; i++, y += hoehe) {
    const farbe = i % 2 ? heller(HOLZ, 0.03) : dunkler(HOLZ, 0.03);
    bretter.push(flach(`rect x="0" y="${y}" width="${B}" height="${hoehe}"`, farbe, false));
    bretter.push(naht(`M0 ${y} L${B} ${y}`, HOLZ, 3, 0.35));
    // Maserung: lange, leicht gewellte Linien, je Brett anders
    for (let k = 0; k < 4; k++) {
      const yy = y + 24 + k * 32 + ((i * 17 + k * 11) % 14);
      const x0 = ((i * 331 + k * 197) % 700) - 100;
      bretter.push(naht(`M${x0} ${yy} C${x0 + 500} ${yy - 8} ${x0 + 900} ${yy + 10} ${x0 + 1500 + k * 120} ${yy}`, farbe, 2, 0.16));
    }
    // Stoßfuge, versetzt
    const sx = r(((i * 613) % 1800) + 380);
    bretter.push(naht(`M${sx} ${y} L${sx} ${y + hoehe}`, HOLZ, 3, 0.35));
  }
  return zusammen(...bretter, ton(`M0 0 L900 0 L640 ${H} L0 ${H} Z`, heller(HOLZ, 0.1)), ton(`M${B - 500} 0 L${B} 0 L${B} ${H} L${B - 760} ${H} Z`, dunkler(HOLZ, 0.07)));
}

/** Das Tintenfass rechts unten: ein dickes Glas mit blauer Tinte, ein Korken liegt daneben. */
function tintenfass(x = 2030, y = 800) {
  return zusammen(
    form(`path d="M${x - 70} ${y + 140} Q${x - 80} ${y + 40} ${x - 40} ${y} L${x + 40} ${y} Q${x + 80} ${y + 40} ${x + 70} ${y + 140} Z"`, GLAS, [x - 40, y + 30], { tiefe: 0.8, glanz: true }),
    flach(`path d="M${x - 62} ${y + 140} Q${x - 70} ${y + 70} ${x - 40} ${y + 50} L${x + 40} ${y + 50} Q${x + 70} ${y + 70} ${x + 62} ${y + 140} Z"`, TINTE_BLAU, false),
    form(`rect x="${x - 38}" y="${y - 30}" width="76" height="34" rx="6"`, "#B98E5E", [x - 30, y - 20], { tiefe: 0.8 }),
    ton(`M${x - 50} ${y + 66} Q${x - 52} ${y + 100} ${x - 46} ${y + 124}`, "rgba(255,255,255,0.35)"),
  );
}

/** Der ganze Tisch als SVG (aria-hidden). */
export function raumSvg() {
  const zz = zeichner("s18pult", 4.5);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${B} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">`
    + zz.guss(tisch()) + zz.guss(tintenfass()) + `</svg>`;
}
