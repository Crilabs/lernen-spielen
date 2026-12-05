// Die Kundschaft des Eierstands: Bär, Igel, Storch (Idee §1, §7) als Halbfigur im Stil der Runde – Kontur nur um die
// Silhouette (alle Konturen als Tinte unter allen Flächen), Licht von oben links in Stufen, Nähte im dunklen Ton der
// Fläche (spiele/runde/kinder/stil.js). Sie stehen hinter der Theke, nur Kopf und Brust schauen darüber; gezeichnet
// werden sie bis zur Hüfte (Feld 140 × 150) und blicken nach links, zum Korb. Keine menschliche Mimik, keine Schrift.
import { INK, form, flach, falte, naht, oval, pfad, roete, zusammen, dunkler, heller, z } from "../../runde/kinder/stil.js";

/** Stärke der Kontur in Feldeinheiten (140 Einheiten Breite ≈ 40 rem). */
const KONTUR = 4.4;
/** Augen: Knopf mit Lichtpunkt. @param {number} x @param {number} y @param {number} r */
const auge = (x, y, r) => ({ svg: `<circle cx="${z(x)}" cy="${z(y)}" r="${z(r)}" fill="#2B1B18" stroke="none"/><circle cx="${z(x - r * 0.35)}" cy="${z(y - r * 0.38)}" r="${z(r * 0.36)}" fill="#FFFFFF" stroke="none"/>`, kontur: "" });

/** @type {Record<string, { name: string, teile: () => import("../../runde/kinder/stil.js").Stueck[] }>} */
const KUNDEN = {
  baer: {
    name: "Bär",
    teile: () => {
      const FELL = "#8D5E3C";
      const HELL = "#D4AE82";
      return [
        form(pfad("M16 150 C12 112 30 92 70 90 C110 92 128 112 124 150 Z"), FELL, [40, 100], { s: 0.9 }),
        form(oval(70, 128, 27, 24), HELL, [60, 114], { s: 0.9, kontur: false }),
        form(oval(36, 36, 13, 13), FELL, [32, 30], { s: 0.86 }),
        form(oval(104, 36, 13, 13), FELL, [100, 30], { s: 0.86 }),
        { svg: `<ellipse cx="36" cy="37" rx="7" ry="7" fill="${HELL}" stroke="none"/><ellipse cx="104" cy="37" rx="7" ry="7" fill="${HELL}" stroke="none"/>`, kontur: "" },
        form(oval(70, 62, 42, 36), FELL, [52, 40], { s: 0.9, glanz: true }),
        form(oval(70, 76, 21, 16), HELL, [62, 68], { s: 0.9, kontur: false }),
        { svg: `<ellipse cx="70" cy="68" rx="8" ry="5.6" fill="#35241C" stroke="none"/><ellipse cx="68" cy="66.4" rx="2.6" ry="1.5" fill="#FFFFFF" opacity="0.7" stroke="none"/>`, kontur: "" },
        naht("M70 73 L70 80 M70 80 Q64 86 58 82 M70 80 Q76 86 82 82", HELL, 2),
        auge(52, 52, 3.8),
        auge(88, 52, 3.8),
        roete(44, 66, 7, 4.5),
        roete(96, 66, 7, 4.5),
      ];
    },
  },
  igel: {
    name: "Igel",
    teile: () => {
      const STACHEL = "#6B4E3A";
      const HAUT = "#E6CBA2";
      // Stachelkranz: Zacken auf einem Bogen über dem Rücken.
      const punkte = [];
      const n = 15;
      for (let i = 0; i <= n; i++) {
        const w = Math.PI + (Math.PI * i) / n;
        const rx = 64;
        const ry = 66;
        punkte.push([70 + Math.cos(w) * rx, 100 + Math.sin(w) * ry]);
        if (i < n) {
          const w2 = Math.PI + (Math.PI * (i + 0.5)) / n;
          punkte.push([70 + Math.cos(w2) * (rx + 13), 100 + Math.sin(w2) * (ry + 13)]);
        }
      }
      const kranz = `M${z(punkte[0][0])} 150 L${punkte.map((p) => `${z(p[0])} ${z(p[1])}`).join(" L")} L${z(punkte[punkte.length - 1][0])} 150 Z`;
      return [
        form(pfad(kranz), STACHEL, [40, 60], { s: 0.9 }),
        { svg: `<path d="${kranz}" fill="none" stroke="${heller(STACHEL, 0.3)}" stroke-width="2" stroke-dasharray="3 7" transform="translate(0 -4) scale(1 0.92) translate(0 5)" opacity="0.7"/>`, kontur: "" },
        form(pfad("M26 150 C24 120 40 108 70 108 C100 108 116 120 114 150 Z"), HAUT, [48, 116], { s: 0.9 }),
        form(oval(70, 84, 36, 30), HAUT, [54, 66], { s: 0.9, glanz: true }),
        form(oval(42, 64, 8, 9), HAUT, [38, 60], { s: 0.86 }),
        form(oval(98, 64, 8, 9), HAUT, [94, 60], { s: 0.86 }),
        { svg: `<ellipse cx="70" cy="62" rx="22" ry="9" fill="${STACHEL}" stroke="none"/>`, kontur: "" },
        form(oval(70, 96, 11, 8), "#B98C6C", [66, 92], { s: 0.9, kontur: false }),
        { svg: `<ellipse cx="70" cy="93.6" rx="5.6" ry="4" fill="#35241C" stroke="none"/><ellipse cx="68.6" cy="92.4" rx="1.8" ry="1.1" fill="#FFFFFF" opacity="0.7" stroke="none"/>`, kontur: "" },
        naht("M70 99 Q66 104 61 101 M70 99 Q74 104 79 101", HAUT, 1.8),
        auge(54, 82, 3.6),
        auge(86, 82, 3.6),
        roete(46, 94, 6, 4),
        roete(94, 94, 6, 4),
      ];
    },
  },
  storch: {
    name: "Storch",
    teile: () => {
      const FEDER = "#F7F2EA";
      const SCHWINGE = "#3F3A4A";
      const SCHNABEL = "#D8472E";
      return [
        form(pfad("M18 150 C16 118 34 98 66 96 C98 98 120 118 122 150 Z"), FEDER, [40, 108], { s: 0.9 }),
        // Schwingen seitlich, dunkle Spitzen
        form(pfad("M18 150 C14 126 22 108 36 102 C34 120 36 138 44 150 Z"), SCHWINGE, [24, 118], { s: 0.9 }),
        form(pfad("M122 150 C126 126 118 108 104 102 C106 120 104 138 96 150 Z"), SCHWINGE, [110, 118], { s: 0.9 }),
        // Hals und Kopf
        form(pfad("M56 104 C54 80 56 60 60 46 L80 46 C82 60 84 80 82 104 Z"), FEDER, [58, 60], { s: 0.92 }),
        form(oval(70, 36, 17, 15), FEDER, [62, 28], { s: 0.9, glanz: true }),
        // Schnabel, nach links
        form(pfad("M56 34 L8 44 Q4 45.4 8 47 L56 46 Z"), SCHNABEL, [40, 38], { s: 0.9 }),
        naht("M56 40 L12 45.6", SCHNABEL, 1.6),
        { svg: `<path d="M54 30 C58 26 66 26 70 30" fill="none" stroke="${SCHWINGE}" stroke-width="2.6" stroke-linecap="round"/>`, kontur: "" },
        auge(62, 33, 3.2),
        falte("M60 62 C66 66 74 66 80 62 L80 72 C74 76 66 76 60 72 Z", FEDER, 0.1),
      ];
    },
  },
};

/** Die Kundschaften. */
export const KUNDEN_IDS = Object.keys(KUNDEN);

/**
 * Eine Kundschaft als SVG-Text (Halbfigur, blickt nach links).
 * @param {string} id
 * @returns {string}
 */
export function kundeSvg(id) {
  const k = KUNDEN[id];
  if (!k) throw new Error(`Eierstand: unbekannte Kundschaft „${id}“`);
  const teile = k.teile();
  const s = zusammen(...teile);
  return `<svg class="kunde-bild" viewBox="0 0 140 150" overflow="visible" role="img" aria-label="${k.name}" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">`
    + `<g data-schicht="kontur" fill="${INK}" stroke="${INK}" stroke-width="${KONTUR}">${s.kontur}</g>`
    + `<g data-schicht="flaeche">${s.svg}</g></svg>`;
}

export { dunkler };
