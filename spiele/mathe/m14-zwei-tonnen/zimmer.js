// Lenas Zimmer am Nachmittag (Idee §3, Vorbild m08-stellentafel/raum.js und m04-blitzblick/zimmer.js): hoher Blick, oben ein
// Streifen Wand mit Fenster und Sonne (rechts, halb hinter der Matte) und einem kleinen Regal mit Jonglierbällen (ganz links),
// dazwischen frei: über Lenas Kopf steigt der Wurf in die leere Wand, darunter heller Holzboden mit einem
// Lichtfleck vom Fenster und einem Sitzsack. Die Matte mit Stab, Treppe und Liste liegt als HTML darüber (index.html) und ist
// das Hellste; Lena steht links davor.
//
// Maße wie raum.js: viewBox 2600 × 1080 und `slice`; 1 rem (Bildhöhe / 108) sind 10 Einheiten, die Wandkante liegt bei 29 rem.
// Keine Bedeutungsfarben (C3), nur ruhige Töne der Farbwelt; Verläufe nur hier in der Welt.
import { dunkler, flach, form, heller, naht, zeichner, zusammen } from "../../start/zeichnen.js";

/** Wandkante in Einheiten (= 29 rem). */
export const HORIZONT = 290;
const B = 2600;
const H = 1080;
const KONTUR = 4.5;

const WAND = "#F8EDDD";
const AHORN = "#EAD5B5";
const KANTE = "#B98E5E";
const BODEN = heller(AHORN, 0.12);
const HIMMEL_OBEN = "#CFE6EC";
const HIMMEL_UNTEN = "#F3F7EA";
const LAUB = "#7FA36C";
const KORB = "#C9A06E";
const SITZSACK = "#8CBDB6";

/** @param {number} n */
const r = (n) => Math.round(n);

/** Holzboden: Dielen laufen leicht auf einen Fluchtpunkt über der Mitte zu. */
function boden() {
  const fx = B / 2;
  const fy = -2400;
  const fugen = [];
  for (let x = -1400; x <= B + 1400; x += 170) {
    const t0 = (HORIZONT - fy) / (H - fy);
    const xo = fx + (x - fx) * t0;
    fugen.push(naht(`M${r(xo)} ${HORIZONT} L${x} ${H}`, BODEN, 2.4, 0.16));
  }
  for (let i = 0; i < 18; i++) {
    const x = 200 + ((i * 397) % (B - 400));
    const y = HORIZONT + 90 + ((i * 233) % (H - HORIZONT - 140));
    fugen.push(naht(`M${x} ${y} l70 0`, BODEN, 2.4, 0.16));
  }
  return zusammen(flach(`rect x="0" y="${HORIZONT}" width="${B}" height="${H - HORIZONT}"`, BODEN, false), ...fugen);
}

/** Der Lichtfleck des Fensters: ein schräges Viereck auf dem Boden, blass und warm. */
function licht() {
  return `<path d="M470 ${HORIZONT} L770 ${HORIZONT} L1010 ${H} L330 ${H} Z" fill="#FFF3C9" opacity="0.5"/>`;
}

/** Ein großes Fenster mit Sonne und einer Baumkrone; unten das Fensterbrett. */
function fenster(zz) {
  const x = 1060;
  const w = 330;
  const oben = 168;
  const unten = 270;
  const rahmen = 16;
  const scheiben = zz.innen([`rect x="${x + rahmen}" y="${oben}" width="${w - 2 * rahmen}" height="${unten - oben - rahmen}"`],
    `<rect x="${x}" y="${oben}" width="${w}" height="${unten - oben}" fill="url(#himmel)"/>`
    + `<circle cx="${x + 235}" cy="${oben + 46}" r="30" fill="#FFE9A8"/><circle cx="${x + 235}" cy="${oben + 46}" r="46" fill="#FFE9A8" opacity="0.4"/>`
    + `<ellipse cx="${x + 70}" cy="${unten + 10}" rx="110" ry="64" fill="${heller(LAUB, 0.45)}"/>`);
  return zz.guss(
    form(`rect x="${x}" y="${oben}" width="${w}" height="${unten - oben}" rx="6"`, KANTE, [x + 10, oben + 10], { tiefe: 0.6 }),
    scheiben,
    flach(`rect x="${x + w / 2 - 7}" y="${oben}" width="14" height="${unten - oben}"`, KANTE, false),
    form(`rect x="${x - 26}" y="${unten - 4}" width="${w + 52}" height="18" rx="5"`, AHORN, [x, unten], { tiefe: 0.7 }),
  );
}

/** Ein kleines Wandbrett mit drei Jonglierbällen (Ahorn- und Wandtöne, keine Bedeutungsfarben). */
function brett(zz) {
  const x = 480;
  const y = HORIZONT - 60;
  const ball = (/** @type {number} */ bx, /** @type {string} */ farbe) =>
    form(`circle cx="${bx}" cy="${y - 24}" r="24"`, farbe, [bx - 8, y - 34], { tiefe: 0.6 });
  return zz.guss(
    ball(x + 46, "#E9B68C"), ball(x + 100, "#9CC5BF"), ball(x + 154, "#E7C8D2"),
    form(`rect x="${x}" y="${y}" width="200" height="20" rx="6"`, AHORN, [x + 8, y + 3], { tiefe: 0.7 }),
  );
}

/** Der Sitzsack links am Boden, hinter Lena. */
function sitzsack(zz) {
  return zz.guss(
    form(`path d="M360 1030 C330 900 380 800 500 780 C620 770 700 850 690 1030 Z"`, SITZSACK, [440, 820], { tiefe: 0.8 }),
  );
}

/** Der ganze Raum als SVG (aria-hidden; reine Welt, keine Bedeutung). */
export function zimmerSvg() {
  const zz = zeichner("zimmer", KONTUR);
  const defs = `<defs><linearGradient id="himmel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${HIMMEL_OBEN}"/><stop offset="1" stop-color="${HIMMEL_UNTEN}"/></linearGradient></defs>`;
  const wand = `<rect x="0" y="0" width="${B}" height="${HORIZONT}" fill="${WAND}"/>`;
  const sockel = zz.guss(flach(`rect x="-10" y="${HORIZONT - 12}" width="${B + 20}" height="14"`, AHORN));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${B} ${H}" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">`
    + defs + wand + fenster(zz) + zz.guss(boden()) + licht() + sockel + brett(zz) + sitzsack(zz) + `</svg>`;
}

export { dunkler };
