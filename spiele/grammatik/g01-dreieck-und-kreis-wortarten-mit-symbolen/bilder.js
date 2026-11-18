// Die Kreidebilder von G01 (Stufe material): ein kleines Bild je Wort, flach im Stil der Runde (figuren.md §4: Kontur nur
// um die Silhouette, Schatten in Stufen, feine Nähte im dunklen Ton der Fläche). Jedes Bild steht in einem Feld
// 0 0 100 100 und ist naturgetreu (G11, Regeln „Bilder bleiben wahr“): Tiere sehen aus wie Tiere, keines trägt ein
// Menschengesicht. Wo ein Mensch etwas tut (stehen, liegen, rennen, springen, haben), ist es ein Kind der Runde (Figuren-
// Baukasten, spiele/runde/), kein Strichmännchen. Nur dieses Spiel braucht die Bilder, deshalb liegen sie im Spielordner.
import { form, flach, naht, zusammen, zeichner, dunkler, heller } from "../../start/zeichnen.js";
import "../../runde/runde.js";
import { pose } from "../../runde/pose.js";
import { zeichnePose } from "../../runde/zeichne.js";

const TINTE_DUNKEL = "#3B2A6B";
const ROT = "#F26B5B";
const KORALLE = "#FF9F8A";
const SONNE = "#F2C14E";
const WASSER = "#8FD3EE";
const WIESE = "#7DC28A";
const BLATT = "#5FAE74";
const HOLZ = "#C9A06E";
const HOLZ_DUNKEL = "#8F6A43";
const FELL_KATZE = "#F0A35E";
const FELL_HUND = "#C58B5B";
const CREME = "#FDE7C4";
const WEISS = "#FFFCF7";
const SCHIEFER = "#5B6472";

/** @typedef {import("../../start/zeichnen.js").Stueck} Stueck */

/** Fläche mit Schattenstufen. @param {string} geo @param {string} c @param {[number, number]} l @returns {Stueck} */
const f = (geo, c, l) => form(geo, c, l, { tiefe: 0.8 });
/** Ellipse. */
const el = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ rx, /** @type {number} */ ry, /** @type {string} */ c) =>
  f(`ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"`, c, [cx - rx * 0.4, cy - ry * 0.4]);
/** Rechteck. */
const rc = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ rx, /** @type {string} */ c) =>
  f(`rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"`, c, [x + w * 0.22, y + h * 0.22]);
/** Pfad. */
const pf = (/** @type {string} */ d, /** @type {string} */ c, /** @type {number} */ lx, /** @type {number} */ ly) => f(`path d="${d}"`, c, [lx, ly]);
/** Naht. */
const n = (/** @type {string} */ d, /** @type {string} */ c) => naht(d, c, 1.6, 0.3);
/** Punkt ohne Kontur (Auge, Nase). */
const punkt = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ r, /** @type {string} */ c = TINTE_DUNKEL) => flach(`circle cx="${cx}" cy="${cy}" r="${r}"`, c, false);
/** Strich in Tinte (Schnurrhaar, Schall) ohne Kontur. */
const strich = (/** @type {string} */ d, /** @type {number} */ w = 2.2, /** @type {string} */ c = TINTE_DUNKEL) => ({ svg: `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`, kontur: "" });
/** Dicker Strich mit Kontur (Schwanz, Henkel). */
const dick = (/** @type {string} */ d, /** @type {string} */ c, /** @type {number} */ w) => ({
  svg: `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`,
  kontur: `<path d="${d}" fill="none" stroke-width="${w + 3.4}" stroke-linecap="round"/>`,
});

/** Fünfeck um (cx, cy) mit Radius r (Fußballmuster). */
const fuenfeck = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ r) =>
  Array.from({ length: 5 }, (_, i) => {
    const w = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    return `${i ? "L" : "M"}${(cx + Math.cos(w) * r).toFixed(1)} ${(cy + Math.sin(w) * r).toFixed(1)}`;
  }).join(" ") + " Z";

/** Ein Ball um (cx, cy) mit Radius r. @returns {Stueck[]} */
function ball(cx = 50, cy = 52, r = 36) {
  const p = r * 0.34;
  return [
    el(cx, cy, r, r, WEISS),
    flach(`path d="${fuenfeck(cx, cy, p)}"`, SCHIEFER, false),
    ...Array.from({ length: 5 }, (_, i) => {
      const w = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      const x1 = cx + Math.cos(w) * p;
      const y1 = cy + Math.sin(w) * p;
      const x2 = cx + Math.cos(w) * r * 0.9;
      const y2 = cy + Math.sin(w) * r * 0.9;
      return strich(`M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`, 2, SCHIEFER);
    }),
  ];
}

/** Katzenkopf von vorn: Ohren, Fell, Augen, Nase, Schnurrhaare; offen: Maul auf. @returns {Stueck[]} */
function katzenkopf(cx, cy, r, offen = false) {
  const ohr = (/** @type {number} */ s) => pf(`M${cx + s * r * 0.95} ${cy - r * 0.2} L${cx + s * r * 0.72} ${cy - r * 1.28} L${cx + s * r * 0.18} ${cy - r * 0.86} Z`, FELL_KATZE, cx + s * r * 0.6, cy - r * 0.8);
  return [
    ohr(-1),
    ohr(1),
    pf(`M${cx + r * 0.78} ${cy - r * 0.7} L${cx + r * 0.66} ${cy - r * 1.05} L${cx + r * 0.38} ${cy - r * 0.82} Z`, KORALLE, cx + r * 0.6, cy - r * 0.86),
    pf(`M${cx - r * 0.78} ${cy - r * 0.7} L${cx - r * 0.66} ${cy - r * 1.05} L${cx - r * 0.38} ${cy - r * 0.82} Z`, KORALLE, cx - r * 0.7, cy - r * 0.86),
    el(cx, cy, r, r * 0.92, FELL_KATZE),
    n(`M${cx - r * 0.2} ${cy - r * 0.82} L${cx - r * 0.12} ${cy - r * 0.5}`, FELL_KATZE),
    n(`M${cx + r * 0.2} ${cy - r * 0.82} L${cx + r * 0.12} ${cy - r * 0.5}`, FELL_KATZE),
    punkt(cx - r * 0.38, cy - r * 0.08, r * 0.1),
    punkt(cx + r * 0.38, cy - r * 0.08, r * 0.1),
    pf(`M${cx - r * 0.1} ${cy + r * 0.12} L${cx + r * 0.1} ${cy + r * 0.12} L${cx} ${cy + r * 0.24} Z`, KORALLE, cx, cy + r * 0.15),
    offen
      ? flach(`ellipse cx="${cx}" cy="${cy + r * 0.5}" rx="${r * 0.2}" ry="${r * 0.26}"`, "#7A2E2E", false)
      : strich(`M${cx} ${cy + r * 0.24} Q${cx - r * 0.12} ${cy + r * 0.42} ${cx - r * 0.3} ${cy + r * 0.34} M${cx} ${cy + r * 0.24} Q${cx + r * 0.12} ${cy + r * 0.42} ${cx + r * 0.3} ${cy + r * 0.34}`, 1.8),
    strich(`M${cx - r * 0.55} ${cy + r * 0.16} L${cx - r * 1.12} ${cy + r * 0.04} M${cx - r * 0.55} ${cy + r * 0.3} L${cx - r * 1.1} ${cy + r * 0.38} M${cx + r * 0.55} ${cy + r * 0.16} L${cx + r * 1.12} ${cy + r * 0.04} M${cx + r * 0.55} ${cy + r * 0.3} L${cx + r * 1.1} ${cy + r * 0.38}`, 1.4),
  ];
}

/** Hundekopf von vorn mit Schlappohren; offen: Maul auf. @returns {Stueck[]} */
function hundekopf(cx, cy, r, offen = false) {
  return [
    pf(`M${cx - r * 0.78} ${cy - r * 0.6} Q${cx - r * 1.45} ${cy - r * 0.2} ${cx - r * 1.12} ${cy + r * 0.7} Q${cx - r * 0.7} ${cy + r * 0.7} ${cx - r * 0.55} ${cy - r * 0.1} Z`, HOLZ_DUNKEL, cx - r * 1.0, cy),
    pf(`M${cx + r * 0.78} ${cy - r * 0.6} Q${cx + r * 1.45} ${cy - r * 0.2} ${cx + r * 1.12} ${cy + r * 0.7} Q${cx + r * 0.7} ${cy + r * 0.7} ${cx + r * 0.55} ${cy - r * 0.1} Z`, HOLZ_DUNKEL, cx + r * 0.9, cy),
    el(cx, cy, r, r * 0.94, FELL_HUND),
    el(cx, cy + r * 0.34, r * 0.56, r * 0.46, CREME),
    punkt(cx - r * 0.38, cy - r * 0.2, r * 0.1),
    punkt(cx + r * 0.38, cy - r * 0.2, r * 0.1),
    el(cx, cy + r * 0.14, r * 0.17, r * 0.12, TINTE_DUNKEL),
    offen
      ? pf(`M${cx - r * 0.32} ${cy + r * 0.34} Q${cx} ${cy + r * 0.95} ${cx + r * 0.32} ${cy + r * 0.34} Z`, "#7A2E2E", cx, cy + r * 0.5)
      : strich(`M${cx} ${cy + r * 0.26} L${cx} ${cy + r * 0.4} M${cx} ${cy + r * 0.4} Q${cx - r * 0.18} ${cy + r * 0.56} ${cx - r * 0.34} ${cy + r * 0.42} M${cx} ${cy + r * 0.4} Q${cx + r * 0.18} ${cy + r * 0.56} ${cx + r * 0.34} ${cy + r * 0.42}`, 1.8),
  ];
}

/** Menschenkopf neutral (nur für Tätigkeiten: gähnen). */
function kopfGaehnen() {
  const haut = "#D9A06E";
  return [
    el(50, 52, 34, 36, haut),
    pf("M17 48 Q16 16 50 14 Q84 16 83 48 Q76 30 50 30 Q24 30 17 48 Z", "#4A3426", 40, 24),
    strich("M31 46 Q37 41 43 46", 2.4),
    strich("M57 46 Q63 41 69 46", 2.4),
    flach(`ellipse cx="50" cy="69" rx="10" ry="13"`, "#7A2E2E", false),
    flach(`ellipse cx="50" cy="75" rx="6" ry="5"`, "#E57B7B", false),
    pf("M64 70 Q76 70 74 82 Q70 90 60 86 Q56 80 64 70 Z", haut, 64, 76),
    n("M66 80 Q68 76 72 78", haut),
  ];
}

/** Schall: drei Bögen rechts neben einem Kopf. @param {number} x @param {number} y @returns {Stueck[]} */
const schall = (x, y) => [
  strich(`M${x} ${y - 7} Q${x + 7} ${y} ${x} ${y + 7}`, 2.6),
  strich(`M${x + 8} ${y - 13} Q${x + 19} ${y} ${x + 8} ${y + 13}`, 2.6),
  strich(`M${x + 16} ${y - 19} Q${x + 31} ${y} ${x + 16} ${y + 19}`, 2.6),
];


const HAUT = "#D9A06E";
const HAAR = "#4A3426";
const GLAS = "#EAF6FB";
const WOLKE = "#C9D1DE";

/** Kopf eines Menschen (nur für Tätigkeiten), cx/cy Mitte, r Halbmesser. @returns {Stueck[]} */
const mkopf = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ r) => [
  el(cx, cy, r, r * 1.08, HAUT),
  pf(`M${cx - r} ${cy - r * 0.1} Q${cx - r * 1.05} ${cy - r * 1.2} ${cx} ${cy - r * 1.12} Q${cx + r * 1.05} ${cy - r * 1.2} ${cx + r} ${cy - r * 0.1} Q${cx + r * 0.5} ${cy - r * 0.55} ${cx} ${cy - r * 0.55} Q${cx - r * 0.5} ${cy - r * 0.55} ${cx - r} ${cy - r * 0.1} Z`, HAAR, cx - r * 0.3, cy - r * 0.8),
  punkt(cx - r * 0.38, cy + r * 0.05, r * 0.1),
  punkt(cx + r * 0.38, cy + r * 0.05, r * 0.1),
  strich(`M${cx - r * 0.3} ${cy + r * 0.5} Q${cx} ${cy + r * 0.7} ${cx + r * 0.3} ${cy + r * 0.5}`, 1.8),
];
/** Ein Mensch aus Strichen: Rumpf, Arme, Beine (je ein Pfad); Kopf bei (kx, ky). @returns {Stueck[]} */
const mensch = (/** @type {number} */ kx, /** @type {number} */ ky, /** @type {string} */ rumpf, /** @type {string[]} */ arme, /** @type {string[]} */ beine) => [
  ...beine.map((d) => dick(d, SCHIEFER, 8)),
  dick(rumpf, KORALLE, 15),
  ...arme.map((d) => dick(d, HAUT, 6)),
  ...mkopf(kx, ky, 9),
];
/** Wassertropfen mit Spitze oben, Mitte (x, y), Höhe h. @returns {Stueck} */
const tropfen = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ h) =>
  pf(`M${x} ${y - h / 2} Q${x + h * 0.42} ${y + h * 0.05} ${x + h * 0.3} ${y + h * 0.28} Q${x} ${y + h * 0.62} ${x - h * 0.3} ${y + h * 0.28} Q${x - h * 0.42} ${y + h * 0.05} ${x} ${y - h / 2} Z`, WASSER, x - h * 0.1, y + h * 0.1);
/** Ein Blatt im Wind. */
const blatt = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ s = 1) =>
  pf(`M${x} ${y} Q${x + 9 * s} ${y - 10 * s} ${x + 18 * s} ${y - 2 * s} Q${x + 8 * s} ${y + 8 * s} ${x} ${y} Z`, BLATT, x + 7 * s, y - 3 * s);
/** Ein Quadrat mit Pfeilen: aussen (wächst) oder innen (schrumpft). */
const kasten = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {string} */ c) => rc(x, y, w, w, 4, c);

/** Aufnahmen der Wörter ohne Tiere und Dinge, die schon ein Bild haben. @type {Record<string, Stueck[]>} */
const WEITERE = {
  // Nomen
  // Wasserhahn mit Strahl und Pfütze: das Wasser selbst, kein Glas (das Glas gehört zum Durst).
  wasser: [
    rc(2, 12, 58, 14, 5, SCHIEFER),
    rc(48, 22, 18, 20, 4, SCHIEFER),
    rc(20, 4, 24, 8, 4, ROT),
    pf("M53 42 L62 42 L64 80 L51 80 Z", WASSER, 56, 56),
    strich("M55 46 Q56 60 55 74", 2.2, heller(WASSER, 0.6)),
    el(58, 86, 36, 9, WASSER),
    strich("M34 86 Q58 78 82 86", 2, heller(WASSER, 0.6)),
    tropfen(86, 52, 12),
  ],
  milch: [
    el(50, 92, 28, 4, "#D8D2E3"),
    rc(26, 36, 48, 56, 3, WEISS),
    pf("M26 36 L40 14 L60 14 L74 36 Z", heller(WASSER, 0.35), 44, 24),
    rc(40, 8, 20, 8, 2, KORALLE),
    rc(32, 50, 36, 26, 4, WASSER),
    tropfen(50, 63, 18),
  ],
  teller: [
    el(50, 80, 40, 6, "#D8D2E3"),
    el(50, 62, 44, 22, WEISS),
    el(50, 62, 32, 13, CREME),
    strich("M20 58 Q34 52 46 53", 2, WEISS),
  ],
  tisch: [
    rc(12, 44, 9, 46, 2, HOLZ_DUNKEL),
    rc(79, 44, 9, 46, 2, HOLZ_DUNKEL),
    rc(6, 32, 88, 14, 4, HOLZ),
    n("M16 38 L40 38 M52 40 L84 40", HOLZ),
  ],
  zaun: [
    el(50, 92, 46, 5, WIESE),
    rc(6, 56, 88, 7, 2, HOLZ_DUNKEL),
    rc(6, 74, 88, 7, 2, HOLZ_DUNKEL),
    ...[10, 30, 50, 70].map((x) => pf(`M${x} 90 L${x} 30 L${x + 10} 18 L${x + 20} 30 L${x + 20} 90 Z`, HOLZ, x + 6, 44)),
  ],
  // Leeres Glas in der Hitze, ein Tropfen noch in der Luft: es fehlt Wasser.
  durst: [
    el(50, 90, 26, 4, "#D8D2E3"),
    pf("M24 28 L76 28 L70 88 Q50 94 30 88 Z", GLAS, 38, 42),
    n("M36 34 L40 80", "#C9D6DD"),
    ...Array.from({ length: 5 }, (_, i) => {
      const w = (i * Math.PI) / 4 - Math.PI / 2 + Math.PI / 8;
      return dick(`M${(84 + Math.cos(w) * 11).toFixed(1)} ${(16 + Math.sin(w) * 11).toFixed(1)} L${(84 + Math.cos(w) * 17).toFixed(1)} ${(16 + Math.sin(w) * 17).toFixed(1)}`, SONNE, 3.4);
    }),
    el(84, 16, 8, 8, SONNE),
    tropfen(50, 12, 14),
    strich("M12 40 Q6 48 12 56 Q18 64 12 72", 2.4),
  ],
  hunger: [
    el(50, 52, 34, 34, WEISS),
    el(50, 52, 23, 23, CREME),
    rc(6, 24, 4, 50, 2, SCHIEFER),
    rc(2, 22, 12, 22, 3, SCHIEFER),
    pf("M90 24 Q98 36 92 52 L92 74 L86 74 L86 24 Z", SCHIEFER, 90, 40),
  ],
  wind: [
    strich("M6 34 H58 Q74 34 74 22 Q74 12 64 12", 3.2),
    strich("M6 52 H74 Q90 52 90 62 Q90 72 80 72", 3.2),
    strich("M14 70 H44 Q56 70 56 80 Q56 88 48 88", 3.2),
    blatt(66, 40, 1),
    blatt(20, 22, 0.8),
  ],
  sonne: [
    ...Array.from({ length: 8 }, (_, i) => {
      const w = (i * Math.PI) / 4;
      return dick(`M${(50 + Math.cos(w) * 33).toFixed(1)} ${(50 + Math.sin(w) * 33).toFixed(1)} L${(50 + Math.cos(w) * 46).toFixed(1)} ${(50 + Math.sin(w) * 46).toFixed(1)}`, SONNE, 6);
    }),
    el(50, 50, 24, 24, SONNE),
  ],
  regen: [
    ...[22, 42, 62].map((x, i) => tropfen(x + 4 * i, 76 + (i % 2) * 6, 13)),
    tropfen(80, 78, 13),
    el(34, 36, 18, 14, WOLKE),
    el(56, 30, 22, 18, WOLKE),
    el(76, 38, 15, 12, WOLKE),
    rc(24, 36, 60, 14, 7, WOLKE),
  ],
  // Verben
  rauschen: [
    pf("M42 94 L44 56 L56 56 L58 94 Z", HOLZ, 46, 72),
    el(30, 52, 19, 17, BLATT),
    el(66, 50, 19, 17, BLATT),
    el(46, 32, 25, 22, WIESE),
    strich("M76 20 Q86 30 76 40 M84 14 Q98 30 84 46", 2.6),
    blatt(70, 76, 0.9),
    blatt(10, 80, 0.8),
  ],
  jagen: [
    ...katzenkopf(34, 52, 22),
    ...ball(80, 60, 15),
    strich("M2 40 L8 40 M0 54 L6 54 M2 68 L9 68", 3),
    strich("M60 52 L66 52 M60 62 L64 62", 2.4),
  ],
  holen: [
    ...hundekopf(46, 40, 25),
    ...ball(46, 76, 13),
    strich("M10 86 L24 86 M80 86 L94 86", 3),
  ],
  trinken: [
    ...mkopf(34, 50, 24).slice(0, 2),
    strich("M18 50 Q23 46 28 50", 2.4),
    strich("M40 50 Q45 46 50 50", 2.4),
    pf("M52 30 L82 30 L78 82 Q67 86 56 82 Z", GLAS, 60, 44),
    pf("M54 48 L81 48 L78 82 Q67 86 56 82 Z", WASSER, 60, 62),
    pf("M44 54 Q56 58 54 66 Q48 70 42 64 Z", HAUT, 46, 60),
  ],
  wehen: [
    rc(14, 8, 6, 84, 2, HOLZ_DUNKEL),
    pf("M20 14 Q42 6 58 16 Q76 26 94 16 L94 50 Q76 60 58 50 Q42 42 20 50 Z", ROT, 40, 24),
    n("M20 32 Q42 24 58 34 Q76 44 94 34", ROT),
    strich("M30 70 H60 Q72 70 72 78 Q72 86 64 86", 2.8),
  ],
  scheinen: [
    pf("M30 36 L84 90 L56 90 L24 44 Z", "#FFF1B8", 46, 70),
    ...Array.from({ length: 8 }, (_, i) => {
      const w = (i * Math.PI) / 4;
      return dick(`M${(24 + Math.cos(w) * 22).toFixed(1)} ${(24 + Math.sin(w) * 22).toFixed(1)} L${(24 + Math.cos(w) * 32).toFixed(1)} ${(24 + Math.sin(w) * 32).toFixed(1)}`, SONNE, 5);
    }),
    el(24, 24, 15, 15, SONNE),
    rc(4, 88, 92, 8, 3, WIESE),
  ],
  tropfen: [
    rc(14, 6, 72, 10, 4, HOLZ_DUNKEL),
    tropfen(50, 34, 20),
    el(50, 88, 34, 6, WASSER),
    strich("M26 88 Q50 80 74 88", 2, heller(WASSER, 0.6)),
    strich("M38 88 Q50 85 62 88", 2, WEISS),
  ],
  // Adjektive
  gross: [
    kasten(14, 16, 62, WASSER),
    kasten(80, 62, 14, heller(WASSER, 0.35)),
    strich("M6 12 L6 84 M2 18 L6 12 L10 18 M2 78 L6 84 L10 78", 2.8),
    strich("M20 92 H72 M26 88 L20 92 L26 96 M66 88 L72 92 L66 96", 2.8),
  ],
  klein: [
    kasten(8, 6, 62, "#E4DEEF"),
    kasten(56, 58, 26, WASSER),
    strich("M40 40 L52 52 M42 52 L52 52 L52 42", 2.6),
    strich("M96 46 L86 56 M96 56 L86 56 L86 46", 2.6),
  ],
  rot: [
    dick("M10 58 Q30 30 52 52 T90 40", ROT, 26),
    strich("M16 54 Q30 38 44 50", 3, heller(ROT, 0.5)),
    dick("M60 92 L88 70", HOLZ, 7),
    pf("M50 84 L62 94 L54 100 Q42 96 44 88 Z", ROT, 52, 90),
  ],
  // Altes Häuschen: schiefes Dach, graue Bretter, Risse, Moos, Spinnweben (kein Holzstück, das war „Holz“).
  alt: [
    el(50, 93, 42, 4, WIESE),
    pf("M14 48 L86 46 L88 92 L12 92 Z", "#A89B8A", 30, 64),
    n("M14 62 L87 60 M13 76 L88 75", "#7D7366"),
    n("M30 48 L30 92 M62 47 L62 92", "#7D7366"),
    pf("M2 54 L44 14 L98 52 L88 54 L46 26 L12 58 Z", HOLZ_DUNKEL, 30, 34),
    el(68, 33, 9, 4, BLATT),
    el(30, 40, 7, 3, BLATT),
    rc(70, 8, 8, 18, 2, "#7D7366"),
    rc(38, 62, 18, 30, 2, HOLZ_DUNKEL),
    el(52, 78, 1.8, 1.8, HOLZ),
    rc(64, 58, 18, 16, 2, "#5B6472"),
    strich("M62 60 L84 72 M62 72 L84 60", 3, HOLZ),
    strich("M16 66 L22 72 L18 80 L26 86", 2.2, "#5C5348"),
    strich("M14 50 Q24 52 26 62 M14 50 Q18 56 14 66 M14 50 Q26 50 34 56", 1.6, WEISS),
  ],
  heiss: [
    pf("M50 6 Q70 28 84 52 Q92 80 66 92 Q50 98 34 92 Q8 80 18 52 Q26 36 38 22 Q40 36 48 40 Q54 24 50 6 Z", ROT, 40, 50),
    pf("M50 44 Q66 62 68 76 Q66 90 50 92 Q34 90 32 76 Q36 62 50 44 Z", SONNE, 44, 70),
    pf("M50 66 Q58 76 56 84 Q52 90 46 86 Q42 78 50 66 Z", heller(SONNE, 0.5), 50, 78),
  ],
  // Kugel neben einem Würfel: rund und eckig nebeneinander (ein Ring mit Pfeil las sich als „drehen“).
  rund: [
    el(68, 92, 26, 4, "#D8D2E3"),
    el(26, 90, 22, 3.6, "#D8D2E3"),
    el(68, 58, 30, 30, WASSER),
    el(58, 46, 11, 8, heller(WASSER, 0.5)),
    pf("M8 60 L32 60 L32 88 L8 88 Z", "#B8AECB", 16, 68),
    pf("M8 60 L16 50 L40 50 L32 60 Z", heller("#B8AECB", 0.3), 22, 55),
    pf("M32 60 L40 50 L40 78 L32 88 Z", dunkler("#B8AECB", 0.18), 36, 68),
  ],
};

/** @type {Record<string, Stueck[]>} */
const BILDER = {
  ...WEITERE,
  ball: ball(),
  katze: [
    dick("M70 86 Q96 80 90 52", FELL_KATZE, 9),
    pf("M26 88 Q22 56 50 54 Q78 56 74 88 Q50 98 26 88 Z", FELL_KATZE, 38, 66),
    n("M32 70 L40 72 M30 80 L38 80 M68 70 L60 72", FELL_KATZE),
    el(36, 90, 9, 5, heller(FELL_KATZE, 0.1)),
    el(64, 90, 9, 5, heller(FELL_KATZE, 0.1)),
    ...katzenkopf(50, 38, 21),
  ],
  hund: [
    dick("M72 80 Q92 74 88 56", FELL_HUND, 8),
    pf("M26 90 Q20 58 50 56 Q80 58 74 90 Q50 98 26 90 Z", FELL_HUND, 38, 68),
    el(37, 91, 9, 5, heller(FELL_HUND, 0.1)),
    el(63, 91, 9, 5, heller(FELL_HUND, 0.1)),
    ...hundekopf(50, 36, 21),
  ],
  baum: [
    pf("M42 94 L44 54 L56 54 L58 94 Z", HOLZ, 46, 70),
    n("M48 62 L49 88", HOLZ),
    el(30, 50, 19, 17, BLATT),
    el(70, 50, 19, 17, BLATT),
    el(50, 32, 25, 22, WIESE),
    el(50, 56, 18, 12, BLATT),
  ],
  haus: [
    rc(14, 46, 72, 46, 3, CREME),
    pf("M6 50 L50 12 L94 50 Z", ROT, 30, 32),
    rc(42, 64, 17, 28, 3, HOLZ),
    el(55, 78, 1.8, 1.8, HOLZ_DUNKEL),
    rc(21, 58, 14, 14, 2, WASSER),
    rc(65, 58, 14, 14, 2, WASSER),
    n("M28 58 L28 72 M21 65 L35 65", WASSER),
    n("M72 58 L72 72 M65 65 L79 65", WASSER),
    rc(66, 18, 8, 16, 2, KORALLE),
  ],
  apfel: [
    pf("M50 30 Q22 20 14 48 Q8 78 34 90 Q44 96 50 92 Q56 96 66 90 Q92 78 86 48 Q78 20 50 30 Z", ROT, 32, 48),
    n("M50 31 Q50 22 53 14", ROT),
    pf("M52 22 Q66 6 80 14 Q68 28 52 22 Z", BLATT, 62, 16),
    strich("M30 52 Q31 44 38 40", 2.4, heller(ROT, 0.5)),
  ],
  schuh: [
    pf("M10 54 Q10 34 28 34 L46 34 Q50 48 70 52 Q92 56 92 72 L92 80 L10 80 Z", WASSER, 30, 46),
    rc(8, 74, 86, 12, 6, WEISS),
    pf("M10 54 Q10 34 28 34 L34 34 L34 60 L10 60 Z", heller(WASSER, 0.2), 18, 44),
    strich("M38 40 L48 46 M42 46 L52 52 M47 52 L56 57", 2.6, WEISS),
    el(30, 80, 2, 2, WEISS),
  ],
  tasse: [
    ...[0].map(() => ({ svg: `<path d="M64 42 Q94 40 90 62 Q86 78 64 72" fill="none" stroke="${WEISS}" stroke-width="8" stroke-linecap="round"/>`, kontur: `<path d="M64 42 Q94 40 90 62 Q86 78 64 72" fill="none" stroke-width="11.4" stroke-linecap="round"/>` })),
    el(50, 86, 38, 7, heller(KORALLE, 0.1)),
    pf("M16 30 L78 30 L72 72 Q47 90 22 72 Z", WEISS, 32, 42),
    pf("M16 30 L78 30 L78 38 Q47 46 16 38 Z", KORALLE, 30, 32),
    el(47, 31, 31, 5, dunkler(KORALLE, 0.15)),
    flach(`circle cx="34" cy="58" r="3"`, KORALLE, false),
    flach(`circle cx="52" cy="64" r="3"`, KORALLE, false),
    flach(`circle cx="44" cy="50" r="3"`, KORALLE, false),
  ],
  gaehnen: kopfGaehnen(),
  bellen: [...hundekopf(36, 54, 26, true), ...schall(70, 50)],
  miauen: [...katzenkopf(38, 54, 25, true), ...schall(72, 50)],
  rollen: [
    ...ball(60, 62, 27),
    strich("M6 48 L24 48 M2 62 L20 62 M8 76 L26 76", 3.2),
    strich("M34 28 Q60 10 88 30", 2.6),
    pf("M86 20 L92 34 L78 33 Z", TINTE_DUNKEL, 86, 28),
  ],
  huepfen: [
    el(50, 90, 24, 5, "#D8D2E3"),
    ...ball(50, 44, 24),
    strich("M12 80 Q22 40 34 28", 2.6),
    strich("M88 80 Q78 40 66 28", 2.6),
    strich("M42 74 L42 68 M50 76 L50 68 M58 74 L58 68", 2.4),
  ],
};

// --- Kinder der Runde als Bild (stehen, liegen, rennen, springen, haben) -------------------------------------------------
/** Boden unter den Füßen der Figur (Feld 320 × 280, Füße bei 160/254). */
const BODEN = `<ellipse cx="160" cy="258" rx="58" ry="9" fill="#D8D2E3"/>`;
/**
 * Ein Kind der Runde in einer Pose, mit Schatten, als Bild. `box`: Ausschnitt des Feldes (x y breite höhe).
 * @param {string} kind @param {"dreiviertel" | "profil"} ansicht @param {string} haltung
 * @param {(p: ReturnType<typeof pose>) => void} [f] @param {{ box?: string, davor?: string, boden?: string }} [o]
 */
function kindBild(kind, ansicht, haltung, f, { box = "50 0 220 280", davor = "", boden = BODEN } = {}) {
  const p = pose(kind, haltung, ansicht);
  f?.(p);
  const figur = zeichnePose(kind, p, { haltung, ohneLuft: true }).replace("<svg class=\"runde\"", "<svg x=\"0\" y=\"0\" width=\"320\" height=\"280\" class=\"runde\"");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" overflow="visible" aria-hidden="true" focusable="false">${boden}${figur}${davor}</svg>`;
}
/** Ein Geschenk, das beide Hände halten (haben): rote Schachtel, gelbes Band. */
const GESCHENK = `<g stroke="#3B2A6B" stroke-width="4" stroke-linejoin="round"><rect x="128" y="132" width="64" height="48" rx="5" fill="#F26B5B"/><rect x="153" y="132" width="14" height="48" fill="#F2C14E"/><path d="M160 132 Q142 108 134 124 Q132 134 160 132 Q188 134 186 124 Q178 108 160 132 Z" fill="#F2C14E" stroke-linejoin="round"/></g>`;
/** Rennen im Profil: weiter Schritt, Arme angewinkelt, leicht nach vorn gelehnt, die Füße über dem Boden. @param {ReturnType<typeof pose>} p */
const renne = (p) => {
  Object.assign(p.winkel, { "bein-vorn": -58, "bein-vorn-unten": 52, "bein-hinten": 38, "bein-hinten-unten": 72, "arm-vorn-oben": -38, "arm-vorn-unten": -40, "arm-hinten-oben": 42, "arm-hinten-unten": -30, koerper: -6 });
  p.versatz = [0, -14];
  p.gesicht = "freuen-klein";
};
/** @type {Record<string, () => string>} Bilder der Verben, in denen ein Mensch etwas tut */
const FIGUREN = {
  stehen: () => kindBild("ela", "dreiviertel", "stehen"),
  liegen: () => kindBild("lena", "dreiviertel", "stehen", (p) => { p.winkel.koerper = -90; p.versatz = [112, -8]; p.gesicht = "freuen-klein"; }, {
    box: "0 80 320 200", boden: `<ellipse cx="160" cy="262" rx="115" ry="9" fill="#D8D2E3"/>`,
  }),
  rennen: () => kindBild("ela", "profil", "stehen", renne, { box: "40 0 240 280", boden: `<ellipse cx="160" cy="258" rx="62" ry="8" fill="#D8D2E3"/>` }),
  springen: () => kindBild("lena", "dreiviertel", "freuen-gross", (p) => { p.versatz = [0, -54]; }, { box: "50 -30 220 310", boden: `<ellipse cx="160" cy="258" rx="40" ry="6" fill="#D8D2E3"/>` }),
  haben: () => kindBild("ela", "dreiviertel", "tragen", undefined, { davor: GESCHENK }),
};

const zz = zeichner("g01bild", 2);

/** Gibt es zu dieser Kennung ein Bild? @param {string | null | undefined} id */
export const hatBild = (id) => !!id && (Object.hasOwn(BILDER, id) || Object.hasOwn(FIGUREN, id));

/** Alle Kennungen. */
export const BILD_IDS = [...Object.keys(BILDER), ...Object.keys(FIGUREN)];

/** Das Bild als SVG-Text (Feld 0 0 100 100, aria-hidden). @param {string} id */
export function bildSvg(id) {
  if (Object.hasOwn(FIGUREN, id)) return FIGUREN[id]();
  const teile = BILDER[id];
  if (!teile) throw new Error(`G01: kein Bild „${id}“`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 104 104" aria-hidden="true" focusable="false">${zz.guss(zusammen(...teile))}</svg>`;
}
