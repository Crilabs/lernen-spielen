// Die nächtliche Waldlichtung (Idee §3, Rückmeldung 2026-11-23: draußen im Dunkeln statt im Zimmer): oben ein Streifen
// Nachthimmel mit Mond und Sternen über einem Waldrand, darunter das Gras der Lichtung im Mondlicht. Glas und Perlen-
// schnur stehen frei darauf (das Glas auf einem Baumstumpf, index.html), die Lichterschnur hängt an zwei Bäumen (index.html).
//
// Maße wie zuvor: viewBox 2600 × 1080 und `slice`; 1 rem (Bildhöhe / 108) sind 10 Einheiten, der Waldrand liegt bei
// 33 rem, unter der Kopfleiste (15,8 rem). Die Bildmitte ist x = 1300.
// Ruhig: nur ein langsames Funkeln einzelner Sterne und wenige, sehr kleine, blasse Glühwürmchen am Rand; sie sehen
// anders aus als die gelben Lichter im Glas und liegen nie auf der Matte.

/** Waldrand in Einheiten (= 33 rem). */
export const HORIZONT = 330;
const B = 2600;
const H = 1080;

/** Zahl zwischen 0 und 1, immer gleich für dieselbe Nummer (kein Zufall: das Bild steht fest). @param {number} i */
const zufall = (i) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** @param {number} n */
const r = (n) => Math.round(n * 10) / 10;

/** Sterne im Himmelsstreifen; einige funkeln langsam. */
function sterne() {
  const aus = [];
  for (let i = 0; i < 90; i++) {
    const x = r(zufall(i) * B);
    const y = r(165 + zufall(i + 200) * 120);
    const gr = 1.3 + zufall(i + 400) * 2;
    const funkelt = i % 6 === 0;
    aus.push(`<circle cx="${x}" cy="${y}" r="${r(gr)}" fill="#FFF6D8" opacity="${r(0.55 + zufall(i + 600) * 0.4)}"${funkelt ? ` class="funkelt" style="animation-delay:${r(zufall(i + 800) * 6)}s"` : ""}/>`);
  }
  return aus.join("");
}

/** Der Mond mit Hof; die Glühwürmchen fliegen am Rundenende zu ihm (id „mond“). */
function mond() {
  const x = 1560;
  const y = 238;
  return `<circle cx="${x}" cy="${y}" r="190" fill="url(#mondhof)"/>`
    + `<g id="mond"><circle cx="${x}" cy="${y}" r="44" fill="#FFF3CE"/>`
    + `<circle cx="${x - 14}" cy="${y - 10}" r="9" fill="#EADCAE" opacity="0.7"/><circle cx="${x + 15}" cy="${y + 14}" r="6" fill="#EADCAE" opacity="0.7"/>`
    + `<circle cx="${x + 12}" cy="${y - 18}" r="4.5" fill="#EADCAE" opacity="0.6"/></g>`;
}

/** Eine Reihe Tannen als Silhouette. @param {number} grund @param {string} farbe @param {number} seed @param {number} hMin @param {number} hMax @param {number} schritt */
function tannen(grund, farbe, seed, hMin, hMax, schritt) {
  const stuecke = [];
  for (let x = -40, i = 0; x < B + 60; x += schritt * (0.75 + zufall(seed + i) * 0.5), i++) {
    const h = hMin + zufall(seed + 50 + i) * (hMax - hMin);
    const w = h * 0.26;
    const t = (/** @type {number} */ k) => grund - h * k;
    stuecke.push(`M${r(x - w)} ${r(t(0.34))}L${r(x)} ${r(t(1))}L${r(x + w)} ${r(t(0.34))}Z`
      + `M${r(x - w * 1.35)} ${r(t(0.08))}L${r(x)} ${r(t(0.78))}L${r(x + w * 1.35)} ${r(t(0.08))}Z`
      + `M${r(x - w * 0.2)} ${grund}v${r(-h * 0.1)}h${r(w * 0.4)}v${r(h * 0.1)}Z`);
  }
  return `<path d="${stuecke.join("")}" fill="${farbe}"/>`;
}

/** Gras, ein paar blasse Blumen und der Mondlichtfleck auf dem Boden. */
function wiese() {
  const aus = [];
  for (let i = 0; i < 70; i++) {
    const x = r(zufall(i + 900) * B);
    const y = r(HORIZONT + 30 + zufall(i + 1000) * (H - HORIZONT - 50));
    const hoch = 14 + zufall(i + 1100) * 18;
    aus.push(`M${x} ${y}q${r(-5)} ${r(-hoch * 0.6)} ${r(-9)} ${r(-hoch)}M${x} ${y}q${r(2)} ${r(-hoch * 0.7)} ${r(3)} ${r(-hoch * 1.1)}M${x} ${y}q${r(6)} ${r(-hoch * 0.5)} ${r(10)} ${r(-hoch * 0.9)}`);
  }
  const blumen = [];
  for (let i = 0; i < 16; i++) {
    const x = r(zufall(i + 1300) * B);
    const y = r(HORIZONT + 60 + zufall(i + 1400) * (H - HORIZONT - 90));
    blumen.push(`<circle cx="${x}" cy="${y}" r="${r(4 + zufall(i + 1500) * 3)}" fill="${["#E9C8DA", "#C9D8F2", "#F4E2A8"][i % 3]}" opacity="0.7"/>`);
  }
  return `<path d="${aus.join("")}" fill="none" stroke="#6FA08C" stroke-width="3" stroke-linecap="round" opacity="0.55"/>` + blumen.join("");
}

/** Wenige blasse Glühwürmchen weit am Rand, klein und langsam. */
function gluehwuermchen() {
  const orte = [[150, 520], [330, 420], [2420, 480], [2230, 380], [640, 372], [2460, 760], [90, 900]];
  return orte.map(([x, y], i) =>
    `<g class="schweb" style="animation-delay:${i * 1.3}s;animation-duration:${9 + (i % 3) * 3}s"><circle cx="${x}" cy="${y}" r="13" fill="#D8F0A8" opacity="0.14"/><circle cx="${x}" cy="${y}" r="3.6" fill="#EAF6B8"/></g>`).join("");
}

/** Die ganze Lichtung als SVG (aria-hidden; reine Welt, keine Bedeutung). */
export function zimmerSvg() {
  const defs = `<defs>
    <linearGradient id="himmel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141A4A"/><stop offset="1" stop-color="#3C4586"/></linearGradient>
    <linearGradient id="gras" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F5560"/><stop offset="1" stop-color="#1F3D4A"/></linearGradient>
    <radialGradient id="mondhof"><stop offset="0" stop-color="#FFF3CE" stop-opacity="0.38"/><stop offset="1" stop-color="#FFF3CE" stop-opacity="0"/></radialGradient>
    <radialGradient id="mondfleck"><stop offset="0" stop-color="#B7D3E4" stop-opacity="0.42"/><stop offset="1" stop-color="#B7D3E4" stop-opacity="0"/></radialGradient>
  </defs>`;
  const himmel = `<rect x="0" y="0" width="${B}" height="${HORIZONT + 10}" fill="url(#himmel)"/>`;
  const boden = `<rect x="0" y="${HORIZONT}" width="${B}" height="${H - HORIZONT}" fill="url(#gras)"/>`;
  const fleck = `<ellipse cx="1300" cy="760" rx="1150" ry="360" fill="url(#mondfleck)"/>`
    + `<ellipse cx="520" cy="840" rx="420" ry="230" fill="url(#mondfleck)"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${B} ${H}" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">`
    + defs + himmel + sterne() + mond()
    + tannen(HORIZONT + 6, "#1D2A5E", 10, 50, 105, 62)
    + tannen(HORIZONT + 14, "#16224C", 70, 60, 130, 96)
    + boden + fleck + wiese() + gluehwuermchen()
    + `</svg>`;
}
