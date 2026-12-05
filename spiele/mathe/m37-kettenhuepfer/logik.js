// Kettenhüpfer – reine Spiellogik ohne DOM (in Node testbar: tests/spiele/mathe/m37-kettenhuepfer.test.mjs).
// Idee: docs/spiele/mathe/m37-kettenhuepfer.md („Ketten für den Zoo“). Eine Aufgabe a · n (Art `mal`, daten { a, b: n, c })
// liegt auf der goldenen Kette von 100 Perlen: Das Kind schneidet hinter Perle p, das abgeschnittene Stück rastet zu
// Stäben von n Perlen zusammen. Die Antwort ist die Nummer der Perle vor dem Schnitt.

/** Perlen der Kette und Perlen zwischen zwei Knoten. */
export const PERLEN = 100;
export const ZEHN = 10;

// --- Geometrie der Kette auf dem Tresen (alle Maße in rem) -----------------------------------------------------

/**
 * Maße der Kette für eine Matte der Breite `breite` und Höhe `hoehe` (rem): zehn Zeilen zu je zehn Perlen,
 * je Zeile ein Zehner, nach der fünften Perle die kleine Lücke, am Zeilenende Platz für den Knoten.
 * @param {number} breite @param {number} hoehe
 */
export function masse(breite, hoehe) {
  const rand = 1.4; // Luft am Mattenrand
  const wende = 4.6; // vom Zeilenende bis zum Scheitel der Wende
  const lueckeAnteil = 0.5; // Lücke nach der fünften Perle in Perlenabständen
  const schritt = Math.min(6.8, (breite - 2 * rand - 2 * wende) / (10 + lueckeAnteil));
  const zeile = Math.min(7.6, (hoehe - 1.2) / 10);
  const luecke = schritt * lueckeAnteil;
  return {
    breite,
    hoehe,
    rand,
    wende,
    schritt,
    zeile,
    luecke,
    /** Durchmesser einer Perle. */
    d: Math.min(schritt, zeile) * 0.82,
    /** Breite einer Zeile von der ersten bis zur letzten Perle (Außenkante). */
    zeileBreite: 10 * schritt + luecke,
    /** x der linken Außenkante der Zeile. */
    x0: (breite - (10 * schritt + luecke)) / 2,
    /** y der Mitte von Zeile 0. */
    y0: 0.6 + zeile / 2,
  };
}

/**
 * Wo Perle p (1 bis 100) liegt: Zeile r, Platz i von links (0 bis 9), Mitte (x, y) in rem auf der Matte. Jede Zeile läuft
 * von links nach rechts (wie die Zehnerstange und das Hunderterfeld); der Faden geht am Zeilenende über den Knoten zurück
 * an den Anfang der nächsten Zeile. So liegt Perle 14 in Zeile 2 an vierter Stelle von links.
 * @param {number} p @param {ReturnType<typeof masse>} m
 * @returns {{ p: number, zeile: number, i: number, x: number, y: number }}
 */
export function perleOrt(p, m) {
  const r = Math.floor((p - 1) / ZEHN);
  const i = (p - 1) % ZEHN;
  const x = m.x0 + (i + 0.5) * m.schritt + (i >= 5 ? m.luecke : 0);
  return { p, zeile: r, i, x, y: m.y0 + r * m.zeile };
}

/**
 * Trefferfläche von Perle p: die Perle plus die Lücke dahinter (rechts); hinter der fünften die Lücke, hinter der
 * zehnten der Knoten. Rechteck (links, oben, breite, hoehe) in rem; Höhe = eine Zeile.
 * @param {number} p @param {ReturnType<typeof masse>} m
 */
export function trefferFlaeche(p, m) {
  const o = perleOrt(p, m);
  const extra = o.i === 4 ? m.luecke : o.i === 9 ? m.wende * 0.7 : 0;
  const links = o.x - m.schritt / 2;
  return { links, oben: o.y - m.zeile / 2, breite: m.schritt + extra, hoehe: m.zeile, perleX: m.schritt / 2, perleY: m.zeile / 2 };
}

/** Wo die Schere schnippt: in der Lücke hinter Perle p (rechts davon). @param {number} p @param {ReturnType<typeof masse>} m */
export function schnittOrt(p, m) {
  const o = perleOrt(p, m);
  const halb = o.i === 4 ? (m.schritt + m.luecke) / 2 : m.schritt / 2;
  return { x: o.x + halb, y: o.y };
}

// --- Schnitt und Folge -----------------------------------------------------------------------------------------

/**
 * Was ein Schnitt hinter Perle p ergibt: `staebe` volle Stäbe zu je n Perlen, dazu `rest` lose Perlen.
 * @param {number} p @param {number} a @param {number} n
 * @returns {{ c: number, art: "richtig" | "zuLang" | "zuKurz", staebe: number, rest: number }}
 */
export function schnitt(p, a, n) {
  const c = a * n;
  return { c, art: p === c ? "richtig" : p > c ? "zuLang" : "zuKurz", staebe: Math.floor(p / n), rest: p % n };
}

/** Tier nach Kettenlänge (Idee §7): Maus bis 12, Pinguin bis 24, Zebra bis 39, Giraffe ab 40. @param {number} c */
export function tierFuer(c) {
  return c <= 12 ? "maus" : c <= 24 ? "pinguin" : c <= 39 ? "zebra" : "giraffe";
}

/**
 * Hilfe Stufe 1, die Probe über eine nahe Kernaufgabe (nie Hochzählen, Idee §4): die Perlen der Kernaufgabe `kern`
 * bekommen Stabumrisse, an ihrem Ende der Sonnenring. Bei 1 · n leuchtet nur das erste Stäbchen (ohne Ring).
 * Bei 10 · n ist die Probe 5 · n (die Hälfte der Kette), nicht die Tauschaufgabe – die wäre schon die Lösung.
 * @param {number} a
 * @returns {{ kern: number | null, hell: number[] }}
 */
export function hilfeVon(a) {
  const zwischen = (/** @type {number} */ von, /** @type {number} */ bis) => {
    const l = [];
    for (let k = Math.min(von, bis) + 1; k <= Math.max(von, bis); k++) l.push(k);
    return l;
  };
  /** @type {Record<number, number>} */
  const KERN = { 2: 1, 3: 2, 4: 5, 6: 5, 7: 5, 8: 10, 9: 10, 10: 5 };
  if (a === 1) return { kern: null, hell: [1] };
  if (a === 5) return { kern: 10, hell: [1, 2, 3, 4, 5] };
  const kern = KERN[a];
  if (!kern) return { kern: null, hell: [] };
  return { kern, hell: kern < a ? zwischen(kern, a) : zwischen(a, kern) };
}

/**
 * Perlen, die ein ratendes Kind am ehesten antippt: das Ergebnis und die Nachbarn um einen Stab (nur für die
 * Test-Schnittstelle; das Kind kann jede Perle antippen).
 * @param {number} a @param {number} n @returns {number[]}
 */
export function kandidaten(a, n) {
  return [a * n, (a - 1) * n, (a + 1) * n].filter((x) => x > 0 && x <= PERLEN);
}

/**
 * Reihe der Einführung (Idee §6): Timo macht 2 · n vor, das Kind tippt 3 · n. Das Beispiel des Kindes geht über den ersten
 * Knoten (3n > 10, also n ab 4), damit es einmal sieht, wie nach dem Knoten weitergezählt wird. Ist die erste Aufgabe selbst
 * 2 · n oder 3 · n, nimmt die Einführung eine andere Reihe, damit das Kind nie nachtippt, was es eben gesehen hat (L1).
 * @param {number} a @param {number} n @returns {number}
 */
export function einfuehrungsReihe(a, n) {
  const reihe = Math.max(4, n);
  if (a !== 2 && a !== 3) return reihe;
  if (reihe !== n) return reihe;
  return n === 10 ? 9 : n + 1;
}

// --- Sätze aus Stücken (texte.json) ----------------------------------------------------------------------------

/** Wörter, die mitten im Satz klein stehen, neben den Zahlwörtern. */
const KLEIN = new Set(["mal", "ist", "und", "ein", "eine", "weniger?"]);

/**
 * Die Stücke eines Satzes als Text zum Lesen: nach einem Satzzeichen und am Anfang groß, mitten im Satz nur „mal“, „ist“,
 * „und“, „ein“, „weniger“ und Zahlwörter klein; Nomen (Zweier, Perlen) behalten ihren Großbuchstaben.
 * „Eins mal zwei ist zwei. Und noch ein Zweier?“ @param {Record<string, any> | null} T @param {string[]} l
 */
export function anzeigeText(T, l) {
  const zahlen = new Set(T ? [...Object.values(T.zahl), ...Object.values(T.zahlEnde)].map((z) => String(z).toLowerCase()) : []);
  const klein = (/** @type {string} */ t) => KLEIN.has(t.toLowerCase()) || zahlen.has(t.toLowerCase());
  const gross = (/** @type {string} */ t) => t.charAt(0).toUpperCase() + t.slice(1);
  return l.map((t, i) => (i > 0 && !/[.?!]$/.test(l[i - 1]) && klein(t) ? t.charAt(0).toLowerCase() + t.slice(1) : gross(t))).join(" ");
}

/**
 * Stücke der Aufgabe auf Wunsch: „Sechs mal sieben.“ @param {Record<string, any>} T @param {number} a @param {number} n
 */
export function aufgabeTeile(T, a, n) {
  return [T.zahl[a], T.wort.mal, T.zahlEnde[n]];
}

/** Stücke der Gleichung: „Sechs mal sieben ist zweiundvierzig.“ @param {Record<string, any>} T @param {number} a @param {number} n */
export function gleichungTeile(T, a, n) {
  return [T.zahl[a], T.wort.mal, T.zahl[n], T.wort.ist, T.zahlEnde[a * n]];
}

/**
 * Stücke des Satzes nach einem Schnitt, der nicht passt (beschreibt, was die Kette zeigt): „Sechs Siebener.“ ·
 * „Sechs Siebener und sechs Perlen.“ · „Sechs Perlen.“ @param {Record<string, any>} T @param {number} n @param {number} staebe @param {number} rest
 */
export function danebenTeile(T, n, staebe, rest) {
  const perlen = rest === 1 ? T.wort.perle : T.wort.perlen;
  const anzahl = rest === 1 ? T.wort.eine : T.zahl[rest];
  if (staebe === 0) return rest === 1 ? [T.wort.einePerle] : [T.zahl[rest], perlen];
  const stab = staebe === 1 ? T.wort.ein : T.zahl[staebe];
  if (rest === 0) return [stab, T.reiheEnde[n]];
  return [stab, T.reihe[n], T.wort.und, anzahl, perlen];
}

/**
 * Stücke der Probe (Hilfe Stufe 1): „Fünf mal sieben ist fünfunddreißig. Und noch zwei Siebener?“ ·
 * „… Und zwei Siebener weniger?“ · „Zehn mal sieben ist siebzig. Und die Hälfte?“ · „Nur ein Siebener.“
 * @param {Record<string, any>} T @param {number} a @param {number} n
 */
export function hilfeTeile(T, a, n) {
  const h = hilfeVon(a);
  if (h.kern === null) return [T.wort.nurEin, T.reiheEnde[n]];
  const probe = [T.zahl[h.kern], T.wort.mal, T.zahl[n], T.wort.ist, T.zahlEnde[h.kern * n]];
  if (a === 5) return [...probe, T.wort.haelfte];
  const d = Math.abs(a - h.kern);
  const zahl = d === 1 ? T.wort.ein : T.zahl[d];
  return h.kern < a ? [...probe, T.wort.undNoch, zahl, T.reiheFrage[n]] : [...probe, T.wort.und, zahl, T.reihe[n], T.wort.weniger];
}

// --- Freude und Witz (Idee §7) ---------------------------------------------------------------------------------

/** Freude des Tiers nach einer richtigen Kette: stolzieren, drehen, hüpfen (selten, der eigentliche „Kettenhüpfer“). */
export const FREUDE = Object.freeze(["stolzieren", "drehen", "huepfen"]);

/**
 * Nächste Freude: nie zweimal dieselbe hintereinander, zufällig; das Hüpfen etwa jedes vierte Mal.
 * @param {string | null} vorige @param {() => number} [rnd] @returns {string}
 */
export function naechsteFreude(vorige, rnd = Math.random) {
  const gross = rnd() < 0.25;
  const wahl = gross ? ["huepfen"] : ["stolzieren", "drehen"];
  const frei = wahl.filter((f) => f !== vorige);
  const liste = frei.length ? frei : FREUDE.filter((f) => f !== vorige);
  return liste[Math.floor(rnd() * liste.length) % liste.length];
}

/**
 * Ein kleiner Witz des Tiers statt der Freude, höchstens jede fünfte richtige Aufgabe: die Giraffe beugt den Hals zu
 * Timo, die Maus trägt ihre Kette als Gürtel, das Zebra betrachtet sich in der Schere. Sonst null.
 * @param {string} tier @param {number} seitWitz richtig gelöste Aufgaben seit dem letzten Witz
 * @returns {string | null}
 */
export function witz(tier, seitWitz) {
  if (seitWitz < 5) return null;
  return tier === "giraffe" ? "hals-beugen" : tier === "maus" ? "guertel" : tier === "zebra" ? "spiegel" : null;
}

// --- Aufgabe wählen, Bildwechsel -------------------------------------------------------------------------------

/** Reihe n einer Aufgabe „mal:a*n“ (null, wenn der Schlüssel keine Malaufgabe ist). @param {string | undefined} key */
const reiheVon = (key) => {
  const m = /^mal:(\d+)\*(\d+)$/.exec(key ?? "");
  return m ? Number(m[2]) : null;
};

/**
 * Aufgabe aus dem Angebot der Lernsteuerung { ziel, auch, stufe }: Das Spiel darf statt des Ziels eine Aufgabe aus `auch`
 * nehmen (dasselbe Thema, ein Angebot). Die Kette ist immer dieselbe goldene; das Tier bestellt nur anders. Deshalb
 * bleibt das Angebot, wie es ist.
 * @template A @param {A | null} angebot @returns {A | null}
 */
export function waehleAufgabe(angebot) {
  return angebot;
}

/**
 * Was zwischen zwei Aufgaben im Bild geschieht, wenn die Stufe wechselt (Regeln §8: nichts ändert sich, was man nicht
 * sieht; ein Reihenwechsel braucht keine Szene, die Kette ist immer dieselbe). Schritte nacheinander, je mit einem Satz
 * (Schlüssel in `wechsel` von texte.json):
 *   "staebe-weg" Timo wischt die Stäbe von der Tafel   "staebe-hin" Timo malt sie wieder hin
 *   "tuch-hin"   Timo legt das Tuch über die Kette     "tuch-weg"   Timo nimmt das Tuch weg
 * @param {string | null} von @param {string} nach
 * @returns {string[]}
 */
export function bildWechsel(von, nach) {
  if (von === null || von === nach) return [];
  const schritte = [];
  if (von === "material") schritte.push("staebe-weg");
  if (von === "kopf") schritte.push("tuch-weg");
  if (nach === "material") schritte.push("staebe-hin");
  if (nach === "kopf") schritte.push("tuch-hin");
  return schritte;
}

/** Pentatonik ab c'' (Hz): Klick k eines Stabs klingt eine Stufe höher als Klick k − 1. @param {number} k 1 … 10 */
export function klickTon(k) {
  const STUFEN = [0, 2, 4, 7, 9];
  const i = Math.max(0, k - 1);
  const halbton = 12 * Math.floor(i / 5) + STUFEN[i % 5];
  return 523.25 * 2 ** (halbton / 12);
}

/**
 * Wann die Stäbe einrasten (ms nach Beginn der Stab-Phase): je Stab ein Klick, bei vielen Stäben dichter, damit die
 * ganze Phase höchstens `gesamt` ms dauert. @param {number} staebe @param {number} [gesamt]
 * @returns {number[]}
 */
export function klickZeiten(staebe, gesamt = 1150) {
  const je = Math.min(230, gesamt / Math.max(1, staebe));
  return Array.from({ length: staebe }, (_, i) => Math.round(i * je));
}
