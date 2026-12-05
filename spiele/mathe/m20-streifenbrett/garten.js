// Der Garten von M20 Streifenbrett: Hecke aus 20 Büschen (jeder ein Tippziel), Gartentor, Pfosten, Laternen, Radspur,
// Pflock, Bändel, Tiere. Nur Zeichnung und Maße (alles in rem, 1 rem = Bildhöhe / 108); die Bewegung steht in spiel.js.
// Die Büsche tragen keine Zahlen: Wer den Ort kennt, findet ihn mit einem Blick (Fünfergruppen, Laternen).

const INK = "#3B2A6B";
const NS = "http://www.w3.org/2000/svg";

/** Breite eines Busches, linker Rand des ersten Busches, Höhe der Hecke (oben, unten), Kiesweg (oben, unten). */
export let W = 8.2;
export const X0 = 14;
export const HECKE_OBEN = 40;
export const HECKE_UNTEN = 70;
export const WEG_OBEN = 70;
export const WEG_UNTEN = 92;
/**
 * Passt die Buschbreite an die Breite des Bildschirms an (Bildhöhe = 108 rem): Hecke, Tor und Pfosten müssen ganz ins Bild, auch bei 4:3 (144 rem)
 * und 16:10 (172,8 rem). Vor baueHecke aufrufen; W ist ein „lebendiger“ Export, alle Maße folgen.
 */
export function passeAn() {
  const rem = Math.min(192, (innerWidth / Math.max(1, innerHeight)) * 108);
  W = Math.max(3.2, Math.min(8.2, (rem - X0 - 7.8 - 1) / 20));
}
passeAn();
/** Mitte der beiden Bahnen der Radspur (vorwärts, zurück). */
export const BAHN_Y = [77.5, 85];
/** Die Mitte von Ort i in rem: 0 ist das Tor, 1 bis 20 die Büsche. @param {number} i */
export const ortX = (i) => (i <= 0 ? 7.5 : X0 + (i - 0.5) * W);
/** Rechter Rand des Busches i (Ende des Abschnitts auf dem Weg). @param {number} i */
export const randX = (i) => X0 + i * W;

/** @param {string} tag @param {Record<string, string | number>} [attr] */
function el(tag, attr = {}) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attr)) e.setAttribute(k, String(v));
  return e;
}
/** Ein einfacher Zufall mit Samen (gleiche Hecke bei jedem Start). @param {number} s */
function zufall(s) {
  let x = (s * 9301 + 49297) % 233280;
  return () => {
    x = (x * 9301 + 49297) % 233280;
    return x / 233280;
  };
}
/** Glatte Kurve durch Punkte (Catmull-Rom als Bézier). @param {[number, number][]} p */
function glatt(p) {
  let d = `M${p[0][0]} ${p[0][1]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i], b = p[i], c = p[i + 1], e = p[i + 2] ?? c;
    d += ` C${(b[0] + (c[0] - a[0]) / 6).toFixed(2)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(2)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(2)} ${(c[1] - (e[1] - b[1]) / 6).toFixed(2)} ${c[0]} ${c[1]}`;
  }
  return d;
}

const GRUEN = "#5E9B5A";

/** Das Bild eines Busches: runde Krone mit Licht von rechts oben, unten bündig an den Weg. @param {number} i */
function buschSvg(i) {
  const r = zufall(i + 3);
  const hoehe = HECKE_UNTEN - HECKE_OBEN + 2;
  // Das Bild ist immer 9 breit gezeichnet und wird auf die Buschbreite gestaucht (schmale Bildschirme).
  const s = el("svg", { viewBox: `0 0 9 ${hoehe}`, preserveAspectRatio: "none", "aria-hidden": "true" });
  s.setAttribute("overflow", "visible");
  // Eine runde Krone (Halbellipse) mit zwei Blattbüscheln an den Schultern; jeder Busch ist etwas anders hoch.
  // Jeder fünfte Busch ist höher und blüht: die Hecke trägt die Fünfergruppen selbst, auch ohne Laternen (Stufe kopf).
  const fuenfter = i % 5 === 0;
  const t = fuenfter ? -1.6 + r() * 0.8 : 2.4 + r() * 2.6;
  const form = `M0.5 ${hoehe} L0.5 ${t + 5} A4 5 0 0 1 8.5 ${t + 5} L8.5 ${hoehe} Z`;
  const g = el("g", { "stroke-linejoin": "round", "stroke-linecap": "round" });
  g.append(el("path", { d: form, fill: GRUEN, stroke: INK, "stroke-width": 0.3 }));
  // Schatten unten, Licht oben rechts: Flecken aus Blattgruppen
  g.append(el("path", { d: `M0.5 ${hoehe} L0.5 ${hoehe - 9} Q4 ${hoehe - 11} 8.5 ${hoehe - 8} L8.5 ${hoehe} Z`, fill: "#3F7A47", opacity: 0.55 }));
  for (let k = 0; k < 5; k++) {
    const cx = 1.6 + r() * 6, cy = 5.5 + r() * 9;
    g.append(el("ellipse", { cx, cy, rx: 1 + r() * 0.8, ry: 0.7 + r() * 0.5, fill: "#8CC57E", opacity: 0.6 }));
  }
  for (let k = 0; k < 4; k++) {
    const cx = 1.2 + r() * 6.6, cy = 8 + r() * 12;
    g.append(el("ellipse", { cx, cy, rx: 0.7, ry: 0.45, fill: "#3F7A47", opacity: 0.45 }));
  }
  if (fuenfter) {
    for (const [cx, cy, f] of [[2.2, t + 7, "#F2B8C6"], [4.4, t + 5.4, "#FFF3C4"], [6.6, t + 7.4, "#F2B8C6"], [3.4, t + 10.5, "#FFF3C4"], [5.8, t + 11, "#F2B8C6"], [4.6, t + 14, "#F2B8C6"], [2.4, t + 14.4, "#FFF3C4"]]) {
      g.append(el("circle", { cx, cy, r: 0.8, fill: f, stroke: INK, "stroke-width": 0.2 }));
    }
  }
  s.append(g);
  return s;
}

/** Das Gartentor: zwei Pfosten, Latten, oben ein Querbrett. Es ist Ort 0. */
function torSvg() {
  const h = HECKE_UNTEN - HECKE_OBEN + 2;
  const s = el("svg", { viewBox: `0 0 ${X0 - 0.5} ${h}`, "aria-hidden": "true" });
  s.setAttribute("overflow", "visible");
  const g = el("g", { stroke: INK, "stroke-width": 0.3, "stroke-linejoin": "round" });
  g.append(el("rect", { x: 3.2, y: 6, width: 8.2, height: h - 6, rx: 0.4, fill: "#D6A769" }));
  for (const x of [5.2, 7.3, 9.3]) g.append(el("line", { x1: x, y1: 6.4, x2: x, y2: h - 0.4 }));
  g.append(el("rect", { x: 3.2, y: 11, width: 8.2, height: 1.6, fill: "#B88650" }), el("rect", { x: 3.2, y: h - 9, width: 8.2, height: 1.6, fill: "#B88650" }));
  g.append(el("rect", { x: 1.6, y: 2.6, width: 2.2, height: h - 2.6, rx: 0.4, fill: "#8A6A4B" }), el("rect", { x: 10.8, y: 2.6, width: 2.2, height: h - 2.6, rx: 0.4, fill: "#8A6A4B" }));
  g.append(el("path", { d: "M1.2 3 L2.7 0.4 L4.2 3 Z", fill: "#8A6A4B" }), el("path", { d: "M10.4 3 L11.9 0.4 L13.4 3 Z", fill: "#8A6A4B" }));
  g.append(el("circle", { cx: 9.4, cy: 25, r: 0.7, fill: "#F4EAD2" }));
  s.append(g);
  return s;
}

/**
 * Baut die Hecke: Ort 0 (Tor) und die Büsche 1 bis 20 als Knöpfe in `feld`. Jeder Knopf ist die ganze Säule (Hecke und das
 * Stück Weg darunter), mindestens W rem breit.
 * @param {HTMLElement} feld @returns {HTMLButtonElement[]}
 */
export function baueHecke(feld) {
  /** @type {HTMLButtonElement[]} */
  const knoepfe = [];
  for (let i = 0; i <= 20; i++) {
    const k = document.createElement("button");
    k.type = "button";
    k.className = "busch";
    k.tabIndex = 0; // WebKit (Safari) überspringt Knöpfe ohne tabindex
    k.dataset.ort = String(i);
    k.setAttribute("aria-label", i === 0 ? "Gartentor" : "Busch");
    const links = i === 0 ? 0.5 : X0 + (i - 1) * W - 0.4;
    const breite = i === 0 ? X0 - 0.5 : W + 0.8;
    k.style.left = `${links}rem`;
    k.style.width = `${breite}rem`;
    k.style.top = `${HECKE_OBEN - 2}rem`;
    k.style.height = `${WEG_UNTEN - HECKE_OBEN + 2}rem`;
    if (i > 0 && i % 5 === 0 && i < 20) k.classList.add("l-rand");
    if (i > 1 && i % 5 === 1) k.classList.add("f-rand");
    const laub = document.createElement("div");
    laub.className = "laub";
    laub.append(i === 0 ? torSvg() : buschSvg(i));
    k.append(laub);
    feld.append(k);
    knoepfe.push(k);
  }
  return knoepfe;
}

/** Der Pfosten am Ende der Hecke (Ort 20 hört hier auf). Nur Bild. */
export function pfostenSvg() {
  const h = HECKE_UNTEN - HECKE_OBEN + 6;
  const s = el("svg", { viewBox: `0 0 8 ${h}`, "aria-hidden": "true" });
  s.setAttribute("overflow", "visible");
  const g = el("g", { stroke: INK, "stroke-width": 0.3, "stroke-linejoin": "round" });
  g.append(el("rect", { x: 1.8, y: 3, width: 4.4, height: h - 3, rx: 0.4, fill: "#8A6A4B" }), el("rect", { x: 1.2, y: 0.6, width: 5.6, height: 2.8, rx: 0.5, fill: "#A98259" }));
  g.append(el("line", { x1: 3.2, y1: 4, x2: 3.2, y2: h - 1, opacity: 0.4 }));
  s.append(g);
  return s;
}

/** Eine Laterne an einem Pfosten, der Pfosten reicht bis in die Hecke. */
export function laterneSvg() {
  const s = el("svg", { viewBox: "0 0 8 46", "aria-hidden": "true" });
  s.setAttribute("overflow", "visible");
  s.append(el("circle", { cx: 4, cy: 7, r: 9, fill: "#FFD95A", opacity: 0.28, class: "schein" }));
  const g = el("g", { stroke: INK, "stroke-width": 0.3, "stroke-linejoin": "round" });
  g.append(el("rect", { x: 3.1, y: 11, width: 1.8, height: 35, fill: "#6B5C96" }));
  g.append(el("path", { d: "M1.2 2.4 L4 0.2 L6.8 2.4 Z", fill: "#6B5C96" }));
  g.append(el("rect", { x: 1.4, y: 2.4, width: 5.2, height: 7, rx: 0.8, fill: "#FFE699", class: "glas" }));
  g.append(el("rect", { x: 1, y: 9.2, width: 6, height: 1.6, rx: 0.5, fill: "#6B5C96" }));
  s.append(g);
  return s;
}

/**
 * Ein Abschnitt der Radspur: zwei Rillen nebeneinander, hell oder dunkel, nach jedem fünften ein Absatz.
 * @param {number} busch 1 bis 20 @param {"hell" | "dunkel"} art @param {0 | 1} bahn
 */
export function spurAbschnitt(busch, art, bahn) {
  const d = document.createElement("div");
  d.className = `spur ${art}`;
  d.dataset.busch = String(busch);
  d.style.left = `${X0 + (busch - 1) * W + 0.45}rem`;
  d.style.width = `${W - 0.9}rem`;
  d.style.top = `${BAHN_Y[bahn] - 1.9}rem`;
  if (bahn === 0 && busch % 5 === 0) {
    const a = document.createElement("span");
    a.className = "absatz";
    d.append(a);
  }
  return d;
}

/** Der Pflock mit der Zahl unter dem Busch: „Hier ist …“ (Fehlerkontrolle, nur Ziffer im Bild). @param {number} zahl */
export function pflock(zahl) {
  const p = document.createElement("div");
  p.className = "pflock";
  p.style.left = `${ortX(zahl)}rem`;
  p.style.top = `${WEG_OBEN + 3}rem`;
  p.innerHTML = `<span class="zahl">${zahl}</span><span class="stiel"></span>`;
  return p;
}

const BAENDER = ["#E8744F", "#4F8FB3", "#F2C94C", "#8E6BB8", "#E6638C"];
/** Ein Bändel am gefundenen Busch (bleibt bis zum Rundenende). @param {number} nr */
export function baendelSvg(nr) {
  const f = BAENDER[nr % BAENDER.length];
  const s = el("svg", { viewBox: "0 0 6 8", "aria-hidden": "true", class: "baendel" });
  s.setAttribute("overflow", "visible");
  const g = el("g", { stroke: INK, "stroke-width": 0.25, "stroke-linejoin": "round", fill: f });
  g.append(el("path", { d: "M3 2.2 C1.6 6 1 7 0.6 7.6 L2.6 6.4 Z", class: "t1" }), el("path", { d: "M3 2.2 C4.4 6 5 7 5.4 7.6 L3.4 6.4 Z", class: "t2" }));
  g.append(el("path", { d: "M3 2 C1.6 0.2 0.2 0.6 0.4 2.2 C0.8 3 2 2.8 3 2 Z" }), el("path", { d: "M3 2 C4.4 0.2 5.8 0.6 5.6 2.2 C5.2 3 4 2.8 3 2 Z" }), el("circle", { cx: 3, cy: 2.1, r: 0.7 }));
  s.append(g);
  return s;
}

/** Die Hand über der Hecke (Hilfe 2): ein Arm, der von hinten hochragt und winkt. */
export function handSvg() {
  const s = el("svg", { viewBox: "0 0 8 18", "aria-hidden": "true" });
  s.setAttribute("overflow", "visible");
  const g = el("g", { stroke: INK, "stroke-width": 0.3, "stroke-linejoin": "round", "stroke-linecap": "round" });
  g.append(el("rect", { x: 2.6, y: 6, width: 2.8, height: 14, rx: 1.2, fill: "#E2B47A" }));
  g.append(el("rect", { x: 2.6, y: 6, width: 2.8, height: 14, rx: 1.2, fill: "#E8C39E" }));
  g.append(el("ellipse", { cx: 4, cy: 4.6, rx: 2.3, ry: 2.8, fill: "#E8C39E" }));
  for (const [x, a] of [[1.8, -22], [3, -8], [4.4, 6], [5.7, 20]]) {
    g.append(el("rect", { x: x - 0.45, y: 0.2, width: 0.9, height: 3.2, rx: 0.45, fill: "#E8C39E", transform: `rotate(${a} ${x} 3.6)` }));
  }
  s.append(g);
  return s;
}

/** Die Tiere, die im falschen Busch sitzen: Frosch, Amsel, Katze. Jedes schaut mit dem Oberkörper über die Hecke. @param {string} art */
export function tierSvg(art) {
  const s = el("svg", { viewBox: "0 0 12 12", "aria-hidden": "true" });
  s.setAttribute("overflow", "visible");
  const g = el("g", { stroke: INK, "stroke-width": 0.3, "stroke-linejoin": "round", "stroke-linecap": "round" });
  if (art === "frosch") {
    g.append(el("ellipse", { cx: 6, cy: 8, rx: 5, ry: 4, fill: "#7CC070" }));
    g.append(el("circle", { cx: 3.4, cy: 4.4, r: 1.7, fill: "#7CC070" }), el("circle", { cx: 8.6, cy: 4.4, r: 1.7, fill: "#7CC070" }));
    g.append(el("circle", { cx: 3.4, cy: 4.2, r: 0.9, fill: "#FFFCF7" }), el("circle", { cx: 8.6, cy: 4.2, r: 0.9, fill: "#FFFCF7" }));
    g.append(el("circle", { cx: 3.6, cy: 4.3, r: 0.4, fill: INK, stroke: "none" }), el("circle", { cx: 8.4, cy: 4.3, r: 0.4, fill: INK, stroke: "none" }));
    g.append(el("path", { d: "M2.6 8.4 Q6 11 9.4 8.4", fill: "none" }));
    g.append(el("ellipse", { cx: 6, cy: 10.4, rx: 1.8, ry: 1, fill: "#B9E3AE", class: "kehle" }));
  } else if (art === "amsel") {
    g.append(el("ellipse", { cx: 6, cy: 8, rx: 4.6, ry: 3.8, fill: "#3A3344" }));
    g.append(el("circle", { cx: 7.4, cy: 4.2, r: 2.6, fill: "#3A3344" }));
    g.append(el("path", { d: "M9.6 3.8 L12 4.6 L9.7 5.5 Z", fill: "#F2A93B" }));
    g.append(el("circle", { cx: 7.8, cy: 3.6, r: 0.55, fill: "#FFFCF7", stroke: "none" }), el("circle", { cx: 7.9, cy: 3.6, r: 0.25, fill: INK, stroke: "none" }));
    g.append(el("circle", { cx: 7.8, cy: 3.6, r: 1.1, fill: "none", stroke: "#F2A93B", "stroke-width": 0.35 }));
    g.append(el("path", { d: "M2 8.4 C0 8 -0.4 10 0.2 11 C2 11 3.6 10 3.8 9 Z", fill: "#4A4256" }));
    g.append(el("path", { d: "M3.6 7 C5 5.6 7 6 8 7.4 C6.6 9 4.6 9 3.6 7 Z", fill: "#4A4256", class: "fluegel" }));
  } else {
    g.append(el("path", { d: "M2.4 11.6 C2 6 3.4 3.6 6 3.6 C8.6 3.6 10 6 9.6 11.6 Z", fill: "#E9A55B" }));
    g.append(el("path", { d: "M2.8 5 L2.2 1.2 L5 3.4 Z M9.2 5 L9.8 1.2 L7 3.4 Z", fill: "#E9A55B" }));
    g.append(el("path", { d: "M2.9 3.8 L2.7 2.2 L3.9 3.2 Z M9.1 3.8 L9.3 2.2 L8.1 3.2 Z", fill: "#F3B6B0", stroke: "none" }));
    g.append(el("path", { d: "M3.8 6.2 Q4.8 5.4 5.6 6.2 M6.4 6.2 Q7.2 5.4 8.2 6.2", fill: "none" }));
    g.append(el("ellipse", { cx: 6, cy: 8.8, rx: 1.4, ry: 1.7, fill: "#C9566B", class: "gaehn" }));
    g.append(el("path", { d: "M5.4 7.4 L6.6 7.4 L6 8 Z", fill: "#F3B6B0" }));
    g.append(el("path", { d: "M4.2 8 L1.4 7.4 M4.2 8.6 L1.6 9.2 M7.8 8 L10.6 7.4 M7.8 8.6 L10.4 9.2", fill: "none", "stroke-width": 0.2 }));
    g.append(el("path", { d: "M3.6 4.8 Q6 3.6 8.4 4.8", fill: "none", stroke: "#C77F3C", "stroke-width": 0.35 }));
  }
  s.append(g);
  return s;
}

/** Ein Blatt für Timos Haar (Variante „Blätter“). */
export function blattSvg() {
  const s = el("svg", { viewBox: "0 0 4 4", "aria-hidden": "true" });
  s.append(el("path", { d: "M0.4 3.6 C0.2 1.4 1.6 0.3 3.6 0.4 C3.6 2.4 2.4 3.8 0.4 3.6 Z", fill: "#7FBF6E", stroke: INK, "stroke-width": 0.22, "stroke-linejoin": "round" }));
  return s;
}
