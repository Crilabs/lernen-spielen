// Der Hofladen von M08 („Kofis Eierstand“, Idee §3): ein Holzstand unter einem gestreiften Vordach, dahinter die Wiese, ein
// Hühnerstall mit Hennen, ein Zaun, ein Baum und weit hinten rechts die Höhle des Bären. Die Theke (das Lernfeld, das
// Hellste im Bild) liegt als HTML darüber (index.html, .theke); dieses Bild ist nur die Welt dahinter.
//
// Maße: viewBox 2600 × 1080 und `slice`, wie raum.js der alten Fassung: 1 rem (Bildhöhe / 108) sind genau 10 Einheiten.
// Die Kopfleiste (15,8 rem) deckt die oberen 158 Einheiten, die Theke beginnt bei etwa 538. Die Mitte (x = 1300) ist die
// Bildschirmmitte. Farben aus den Farbwelten (Garten, Wiese, Holz), keine Bedeutungsfarben (C3).
// Stil der Runde: Kontur nur um Silhouetten (guss), Schatten in Stufen (form), Fugen im dunklen Ton der Fläche (naht).
import { dunkler, flach, form, heller, naht, zeichner, zusammen } from "../../start/zeichnen.js";

const B = 2600;
const H = 1080;
/** Sichtbare Kontur etwas leiser als bei den Figuren. */
const KONTUR = 4.5;
/** Linie, an der Wiese und Himmel sich treffen. */
const HORIZONT = 420;

const HIMMEL = "#EAF3F3";
const WIESE = "#B7D28F";
const WIESE_TIEF = "#9CBF78";
const HUEGEL = "#C9DDB0";
const HOLZ = "#CFA46A";
const DACH = "#C8553D";
const STREIFEN = "#FFF6E6";
const LAUB = "#7FA36C";
const STEIN = "#A39A8E";

/** @param {number} n */
const r = (n) => Math.round(n);

/** Das Vordach: Streifen in Koralle und Papier, unten in Bögen (Girlande). */
function vordach() {
  const oben = 150;
  const unten = 228;
  const bogen = 56;
  const stuecke = [];
  const breite = 112;
  for (let x = -20, i = 0; x < B + breite; x += breite, i++) {
    const farbe = i % 2 ? STREIFEN : DACH;
    stuecke.push(form(`path d="M${x} ${oben} L${x + breite} ${oben} L${x + breite} ${unten} Q${x + breite / 2} ${unten + bogen} ${x} ${unten} Z"`, farbe, [x + 12, oben + 10], { tiefe: 0.7 }));
  }
  return stuecke;
}

/** Hügel in der Ferne, blass. */
function huegel() {
  return zusammen(
    flach(`path d="M0 ${HORIZONT} Q300 ${HORIZONT - 90} 640 ${HORIZONT - 40} Q980 ${HORIZONT - 100} 1300 ${HORIZONT - 30} Q1700 ${HORIZONT - 110} 2100 ${HORIZONT - 40} Q2400 ${HORIZONT - 90} ${B} ${HORIZONT - 20} L${B} ${HORIZONT + 4} L0 ${HORIZONT + 4} Z"`, HUEGEL, false),
  );
}

/** Der Hühnerstall: ein kleines Holzhaus mit Satteldach und einer Leiter. */
function stall(x = 1010, y = HORIZONT + 30) {
  const w = 200;
  const h = 120;
  return [
    form(`rect x="${x}" y="${y - h}" width="${w}" height="${h}" rx="6"`, HOLZ, [x + 14, y - h + 10], { tiefe: 0.8 }),
    naht(`M${x + 50} ${y - h + 6} L${x + 50} ${y - 4} M${x + 100} ${y - h + 6} L${x + 100} ${y - 4} M${x + 150} ${y - h + 6} L${x + 150} ${y - 4}`, HOLZ, 2.4, 0.3),
    form(`path d="M${x - 22} ${y - h + 10} L${x + w / 2} ${y - h - 62} L${x + w + 22} ${y - h + 10} Z"`, "#B5503A", [x + 20, y - h - 20], { tiefe: 0.8 }),
    flach(`rect x="${x + w / 2 - 20}" y="${y - 62}" width="40" height="50" rx="20"`, dunkler(HOLZ, 0.55)),
    form(`path d="M${x + w / 2 - 36} ${y} L${x + w / 2 - 20} ${y - 14} L${x + w / 2 + 20} ${y - 14} L${x + w / 2 + 36} ${y} Z"`, HOLZ, [x + w / 2 - 20, y - 12], { tiefe: 0.6 }),
  ];
}

/** Eine Henne von der Seite (rund, Kamm, Schnabel). @param {number} x @param {number} y @param {string} farbe @param {number} k Größe */
function henne(x, y, farbe, k = 1) {
  const s = (/** @type {number} */ n) => r(n * k);
  return [
    form(`ellipse cx="${x}" cy="${y - s(26)}" rx="${s(36)}" ry="${s(28)}"`, farbe, [x - s(14), y - s(40)], { tiefe: 0.8 }),
    form(`path d="M${x + s(18)} ${y - s(40)} C${x + s(22)} ${y - s(68)} ${x + s(46)} ${y - s(66)} ${x + s(46)} ${y - s(46)} C${x + s(46)} ${y - s(36)} ${x + s(32)} ${y - s(30)} ${x + s(20)} ${y - s(30)} Z"`, farbe, [x + s(26), y - s(58)], { tiefe: 0.8 }),
    flach(`path d="M${x + s(46)} ${y - s(52)} L${x + s(60)} ${y - s(47)} L${x + s(46)} ${y - s(42)} Z"`, "#E8A83A"),
    flach(`path d="M${x + s(28)} ${y - s(68)} Q${x + s(32)} ${y - s(80)} ${x + s(36)} ${y - s(68)} Q${x + s(40)} ${y - s(78)} ${x + s(44)} ${y - s(66)} Z"`, "#D2503C"),
    flach(`path d="M${x - s(32)} ${y - s(34)} Q${x - s(52)} ${y - s(50)} ${x - s(44)} ${y - s(18)} Z"`, dunkler(farbe, 0.2)),
    { svg: `<circle cx="${x + s(34)}" cy="${y - s(52)}" r="${k * 2.6}" fill="#2B1B18" stroke="none"/>`, kontur: "" },
    naht(`M${x - s(6)} ${y - s(2)} L${x - s(6)} ${y + s(14)} M${x + s(8)} ${y - s(2)} L${x + s(8)} ${y + s(14)}`, "#E8A83A", 3, 0.2),
  ];
}

/** Ein Zaun mit Pfosten und zwei Latten. @param {number} von @param {number} bis @param {number} y */
function zaun(von, bis, y) {
  const teile = [];
  for (let x = von; x <= bis; x += 70) teile.push(form(`rect x="${x}" y="${y - 54}" width="16" height="64" rx="4"`, HOLZ, [x + 3, y - 50], { tiefe: 0.7 }));
  teile.unshift(flach(`rect x="${von - 6}" y="${y - 44}" width="${bis - von + 28}" height="10" rx="3"`, heller(HOLZ, 0.1)), flach(`rect x="${von - 6}" y="${y - 20}" width="${bis - von + 28}" height="10" rx="3"`, heller(HOLZ, 0.1)));
  return teile;
}

/** Ein Baum: Stamm und drei runde Kronen. @param {number} x @param {number} y */
function baum(x, y) {
  return [
    form(`path d="M${x - 14} ${y} L${x - 10} ${y - 110} L${x + 10} ${y - 110} L${x + 14} ${y} Z"`, "#9A7048", [x - 8, y - 100], { tiefe: 0.8 }),
    form(`ellipse cx="${x}" cy="${y - 150}" rx="76" ry="62"`, LAUB, [x - 28, y - 190], { tiefe: 0.8 }),
    form(`ellipse cx="${x - 52}" cy="${y - 118}" rx="52" ry="44"`, heller(LAUB, 0.1), [x - 72, y - 144], { tiefe: 0.8 }),
    form(`ellipse cx="${x + 56}" cy="${y - 124}" rx="48" ry="42"`, dunkler(LAUB, 0.08), [x + 38, y - 148], { tiefe: 0.8 }),
  ];
}

/** Die Höhle des Bären, weit hinten: ein Felshügel mit dunklem Eingang (klein, blass). @param {number} x @param {number} y */
function hoehle(x, y) {
  return [
    form(`path d="M${x - 130} ${y} Q${x - 120} ${y - 90} ${x - 30} ${y - 112} Q${x + 60} ${y - 120} ${x + 120} ${y - 56} Q${x + 150} ${y - 24} ${x + 140} ${y} Z"`, STEIN, [x - 60, y - 96], { tiefe: 0.7 }),
    flach(`path d="M${x - 44} ${y} Q${x - 46} ${y - 56} ${x} ${y - 62} Q${x + 46} ${y - 56} ${x + 44} ${y} Z"`, "#5A4A44"),
  ];
}

/** Der Hofladen als SVG (aria-hidden; reine Welt, keine Bedeutung). */
export function hofladenSvg() {
  const zz = zeichner("hof", KONTUR);
  const himmel = `<rect x="0" y="0" width="${B}" height="${HORIZONT + 4}" fill="${HIMMEL}"/>`;
  const wiese = `<rect x="0" y="${HORIZONT}" width="${B}" height="${H - HORIZONT}" fill="${WIESE}"/>`
    + `<path d="M0 ${HORIZONT + 74} Q650 ${HORIZONT + 46} 1300 ${HORIZONT + 80} T${B} ${HORIZONT + 60} L${B} ${H} L0 ${H} Z" fill="${WIESE_TIEF}" opacity="0.55"/>`;
  const wolken = `<g fill="#FFFFFF" opacity="0.8"><ellipse cx="700" cy="300" rx="90" ry="26"/><ellipse cx="770" cy="286" rx="60" ry="24"/><ellipse cx="1760" cy="262" rx="100" ry="28"/><ellipse cx="1840" cy="248" rx="60" ry="22"/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${B} ${H}" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">`
    + himmel + wolken + zz.guss(huegel()) + wiese
    + zz.guss(...hoehle(2040, HORIZONT + 18))
    + zz.guss(...baum(780, HORIZONT + 60))
    + zz.guss(...stall(1090, HORIZONT + 42))
    + zz.guss(...zaun(1340, 1760, HORIZONT + 56))
    + zz.guss(...henne(1360, HORIZONT + 86, "#C9854E", 1.1))
    + zz.guss(...henne(1530, HORIZONT + 98, "#E8D5B0", 1))
    + zz.guss(...henne(1680, HORIZONT + 84, "#A8563A", 0.95))
    + zz.guss(...vordach())
    + `</svg>`;
}

/** Die Henne einzeln, für den Witz „guckt über die Theke“. @returns {string} */
export function henneSvg() {
  const zz = zeichner("henne", KONTUR);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-60 -90 130 110" overflow="visible" aria-hidden="true" focusable="false">${zz.guss(...henne(0, 0, "#C9854E", 1))}</svg>`;
}
