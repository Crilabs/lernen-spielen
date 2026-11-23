// Zauberhände (M14 Zwei Tonnen) – reine Spiellogik ohne DOM (in Node testbar: tests/spiele/mathe/m14-zwei-tonnen.test.mjs).
// Idee: docs/spiele/mathe/m14-zwei-tonnen.md. Eine Aufgabe (Art `zerlegung`, "zerl:7:3+4", daten { n, a, b }): Lena wirft den
// Perlenstab n hoch, er teilt sich, sie fängt zwei Teile. Der Teil a liegt offen unter dem ganzen Stab, der Teil b steckt in ihrer
// Faust; das Kind tippt den Stab b in der Perlentreppe (Stäbe 1 bis 9) oder auf der Stufe kopf die Ziffer b.

import { LUECKE, SCHRITT, laenge } from "../../rahmen/perlen-geometrie.js";

/** Kleinste und größte Zahl, die das Spiel zerlegt; die Treppe hat die Stäbe 1 bis TREPPE. */
export const MIN = 2;
export const MAX = 10;
export const TREPPE = 9;

/** "zerl:7:3+4" → { n: 7, a: 3, b: 4 }, sonst null (n von 2 bis 10, beide Teile mindestens 1, Summe n). @param {string} key */
export function zerlegungAus(key) {
  const m = /^zerl:(\d+):(\d+)\+(\d+)$/.exec(String(key ?? ""));
  if (!m) return null;
  const [n, a, b] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return n >= MIN && n <= MAX && a >= 1 && b >= 1 && a + b === n ? { n, a, b } : null;
}

/** Die Zeilen der Liste einer Zahl: der linke Teil a von 1 bis n − 1, geordnet von 1 + (n − 1) bis (n − 1) + 1. @param {number} n */
export const zeilen = (n) => Array.from({ length: n - 1 }, (_, i) => i + 1);

/**
 * Liegen zwei Teile nebeneinander, bekommt die Fuge die Lücke nach der fünften Perle des ganzen Stabs: nur wenn beide Teile
 * höchstens fünf Perlen haben und zusammen mehr als fünf (sonst trägt einer der Teile die Lücke selbst).
 * @param {number} a @param {number} b
 */
export const fuge = (a, b) => (a <= 5 && b <= 5 && a + b > 5 ? LUECKE : 0);

/** Länge zweier nebeneinander liegender Teile in Perlendurchmessern (a, Fuge, b). @param {number} a @param {number} b */
export const laengeNebeneinander = (a, b) => laenge(a) + fuge(a, b) + laenge(b);

/**
 * Was zeigt der getippte Stab t neben dem Teil a unter dem ganzen Stab n?
 * passt: füllt die Lücke genau; ueber: so viele Perlen stehen über das Ende hinaus; luecke: so viele Perlen fehlen noch.
 * @param {number} n @param {number} a @param {number} t
 * @returns {{ art: "passt" | "ueber" | "luecke", ueber: number, fehlt: number, summe: number }}
 */
export function wirkung(n, a, t) {
  const summe = a + t;
  if (summe === n) return { art: "passt", ueber: 0, fehlt: 0, summe };
  if (summe > n) return { art: "ueber", ueber: summe - n, fehlt: 0, summe };
  return { art: "luecke", ueber: 0, fehlt: n - summe, summe };
}

/** Steht die Zeile a schon in der Liste? @param {Iterable<number>} gefunden @param {number} a */
export const istDoppelt = (gefunden, a) => new Set(gefunden).has(a);

/** Ist die Liste einer Zahl voll? @param {number} n @param {Iterable<number>} gefunden */
export const listeVoll = (n, gefunden) => new Set(gefunden).size >= n - 1;

/** Alle Zeilen der Liste, die schon stehen, geordnet (links eins mehr). @param {Iterable<number>} gefunden */
export const geordnet = (gefunden) => [...new Set(gefunden)].sort((x, y) => x - y);

export { SCHRITT };
