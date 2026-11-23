// Geometrie der Plättchen ohne DOM (in Node testbar: tests/rahmen-plaettchen.test.mjs).
// Lernzeichen Plättchen (grundsaetze-bilder §4 M1): flache runde Scheiben, Maßeinheit ist ihr Durchmesser (1).
//
// Zwei Anordnungen für dieselbe Anzahl n (1 bis 9), im selben Rahmen (Breite und Höhe hängen nur von n ab, damit nichts
// springt, wenn das Spiel von der einen zur anderen wechselt):
//   gestellt  in zwei Reihen zu Paaren, Paar k steht in Spalte k (oben und unten); bleibt eins übrig, steht es allein
//             und abgesetzt hinter den Paaren, auf der Höhe zwischen den Reihen.
//   lose      verstreut: die Scheiben liegen auf einem Raster, das etwas mehr Platz hat als die Paare, jede leicht
//             versetzt (immer gleich für dasselbe n, keine Zufallszahlen), nie übereinander.
// Scheibe i wandert beim Ordnen von lose[i] nach gestellt[i]; die Paare sind also (0,1), (2,3) …, die allein stehende ist
// die letzte, wenn n ungerade ist.

/** Höchste Anzahl (Einer einer Zahl). */
export const MAX = 9;
/** Abstand der Spalten gestellter Paare und der Raster-Spalten loser Scheiben. */
const SPALTE = 1.3;
/** Mittelpunkte der beiden Reihen (Durchmesser 1, dazwischen ein Spalt von 0,15; oben und unten 0,05 Luft für die Verschiebung der losen). */
const REIHE_OBEN = 0.55;
const REIHE_UNTEN = 1.7;
/** Abstand der allein stehenden Scheibe von den Paaren. */
const ABSATZ = 0.7;
/** Höhe des Rahmens. */
export const HOEHE = REIHE_UNTEN + 0.55;

/**
 * Anzahl aus einem Attribut oder einer Zahl: ganze Zahl 0 bis 9, sonst null.
 * @param {unknown} roh
 * @returns {number | null}
 */
export function anzahlAus(roh) {
  const text = typeof roh === "number" ? String(roh) : typeof roh === "string" ? roh.trim() : "";
  return /^\d$/.test(text) ? Number(text) : null;
}

/** Breite der gestellten Anordnung (Paare, Absatz, die allein stehende) von n. @param {number} n */
function breiteGestellt(n) {
  const paare = Math.floor(n / 2);
  const allein = n % 2;
  if (paare === 0) return allein ? 1 : 0;
  return paare === 0 ? 0 : 1 + (paare - 1) * SPALTE + (allein ? ABSATZ + 1 : 0);
}

/** Zahl der Raster-Spalten der losen Anordnung. @param {number} n */
const spaltenLose = (n) => (n <= 1 ? 1 : Math.max(2, Math.ceil(n / 2) + 1));

/** Breite der losen Anordnung von n. @param {number} n */
const breiteLose = (n) => 1.2 + (spaltenLose(n) - 1) * SPALTE;

/** Breite des Rahmens von n (für beide Anordnungen gleich). @param {number} n */
export function breite(n) {
  return n <= 0 ? 0 : Math.max(breiteGestellt(n), breiteLose(n));
}

/**
 * Feste Reihenfolge, in der die Raster-Plätze belegt werden: links und rechts gemischt, oben und unten gemischt, damit
 * die losen Scheiben nicht nach Reihen aussehen. Abhängig nur von n.
 * @param {number} n @returns {number[]}
 */
function platzFolge(n) {
  const spalten = spaltenLose(n);
  const plaetze = Array.from({ length: spalten * 2 }, (_, i) => i);
  // fester Schritt, teilerfremd zur Platzzahl (gerade Zahl): ungerade Schrittweite, die nie 1 oder die Platzzahl − 1 ist
  const schritt = [3, 5, 7, 9, 11].find((s) => s % 2 === 1 && gcd(s, plaetze.length) === 1 && s < plaetze.length - 1) ?? 1;
  return plaetze.map((_, i) => plaetze[(i * schritt + n) % plaetze.length]);
}
/** @param {number} a @param {number} b @returns {number} */
const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));

/**
 * Mittelpunkte der Scheiben von n.
 * @param {number} n @param {"gestellt" | "lose"} art
 * @returns {{ x: number, y: number }[]}
 */
export function punkte(n, art) {
  if (n <= 0) return [];
  const rahmen = breite(n);
  if (art === "gestellt") {
    const links = (rahmen - breiteGestellt(n)) / 2;
    const paare = Math.floor(n / 2);
    /** @type {{ x: number, y: number }[]} */
    const aus = [];
    for (let k = 0; k < paare; k++) {
      const x = links + 0.5 + k * SPALTE;
      aus.push({ x, y: REIHE_OBEN }, { x, y: REIHE_UNTEN });
    }
    if (n % 2) aus.push({ x: links + 0.5 + (paare ? (paare - 1) * SPALTE + 1 + ABSATZ : 0), y: (REIHE_OBEN + REIHE_UNTEN) / 2 });
    return aus;
  }
  const links = (rahmen - breiteLose(n)) / 2;
  const spalten = spaltenLose(n);
  return platzFolge(n).slice(0, n).map((platz, i) => {
    const s = platz % spalten;
    const r = Math.floor(platz / spalten);
    // kleine, feste Abweichung je Scheibe: seitlich bis ±0,1, senkrecht ±0,05 (die Reihen haben 0,15 Spalt)
    const dx = [0.08, -0.06, 0.1, -0.09, 0.03, -0.1, 0.06, -0.03, 0.09][i % 9];
    const dy = [0.04, -0.04, 0.02, -0.03, 0.05, -0.05, 0.03, -0.02, 0.0][i % 9];
    return { x: links + 0.6 + s * SPALTE + dx, y: (r ? REIHE_UNTEN : REIHE_OBEN) + dy };
  });
}

/**
 * Der Aufbau von n Plättchen.
 * @param {unknown} anzahl ganze Zahl 0 bis 9
 * @param {boolean} gestellt
 * @returns {{ n: number, paare: number, allein: number, breite: number, hoehe: number, punkte: { x: number, y: number }[] } | null} null bei ungültiger Anzahl
 */
export function plaettchen(anzahl, gestellt) {
  const n = anzahlAus(anzahl);
  if (n === null) return null;
  return { n, paare: Math.floor(n / 2), allein: n % 2, breite: breite(n), hoehe: HOEHE, punkte: punkte(n, gestellt ? "gestellt" : "lose") };
}
