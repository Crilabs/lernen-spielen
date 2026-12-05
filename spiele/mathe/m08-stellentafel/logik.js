// Eierstand (M08 Stellentafel) – reine Spiellogik ohne DOM (in Node testbar: tests/spiele/mathe/m08-stellentafel.test.mjs).
// Idee: docs/spiele/mathe/m08-stellentafel.md („Kofis Eierstand“, 2026-12-05). Eine Aufgabe 10 + e, c − 10 oder c − e
// (Art `rechnen`, Themen zehn-plus und minus-zehner): Das Kind packt ganze Zehnerkartons und einzelne Eier in den Korb,
// so viele, wie bestellt sind. In der Ablage liegen nie mehr als neun lose Eier – Zehner und Einer sind Dinge des Ortes.

/**
 * @typedef {{ op: "plus" | "minus", e: number, c: number, weg: number, antwort: number, key: string }} Aufgabe
 * plus: 10 + e = c (antwort c; weg 0). minus: c − weg = antwort; weg ist 10 oder die Einerzahl e (dann bleibt 10).
 * e: die Einer von c (1 bis 9).
 * @typedef {{ z: number, e: number }} Korb Zehnerkartons und lose Eier im Korb.
 */

/** Zehnerkartons im Regal (der dritte kommt erst in der Einführung dazu) und Mulden in der Ablage: Mehr Eier als Mulden liegen nie lose da. */
export const KARTONS = 3;
export const MULDEN = 9;

/**
 * "plus:4+10" → { op: "plus", e: 4, c: 14 }; "minus:14-10" → { op: "minus", e: 4, c: 14, weg: 10, antwort: 4 };
 * "minus:14-4" → { …, weg: 4, antwort: 10 }. Alles andere (kein ganzer Zehner, Zahl über 19) ist null.
 * @param {string | null | undefined} key @returns {Aufgabe | null}
 */
export function aufgabeAus(key) {
  const p = /^plus:(\d+)\+(\d+)$/.exec(String(key ?? ""));
  if (p) {
    const [a, b] = [Number(p[1]), Number(p[2])];
    const e = a === 10 ? b : b === 10 ? a : 0;
    return e >= 1 && e <= 9 ? { op: "plus", e, c: 10 + e, weg: 0, antwort: 10 + e, key: String(key) } : null;
  }
  const m = /^minus:(\d+)-(\d+)$/.exec(String(key ?? ""));
  if (m) {
    const [c, weg] = [Number(m[1]), Number(m[2])];
    const e = c - 10;
    if (e < 1 || e > 9 || (weg !== 10 && weg !== e)) return null;
    return { op: "minus", e, c, weg, antwort: c - weg, key: String(key) };
  }
  return null;
}

/** Was auf dem Zettel steht: bei Plus die Bestellung („14“), bei Minus die Aufgabe („13 − 10“). @param {Aufgabe} a */
export const anzeige = (a) => (a.op === "plus" ? String(a.c) : `${a.c} − ${a.weg}`);

/** Zehner und Einer einer Zahl bis 99. @param {number} w @returns {{ z: number, e: number }} */
export const teile = (w) => ({ z: Math.floor(w / 10), e: w % 10 });

/** Wie viele Eier im Korb liegen. @param {Korb} k */
export const wert = (k) => k.z * 10 + k.e;

/** Der Korb, wenn die Kundschaft ihn hinstellt: bei Plus leer, bei Minus voll (ein Karton und die Einer von c). @param {Aufgabe} a @returns {Korb} */
export const startKorb = (a) => (a.op === "plus" ? { z: 0, e: 0 } : { z: 1, e: a.e });

/** Der Korb, wenn die Aufgabe gelöst ist. @param {Aufgabe} a @returns {Korb} */
export const zielKorb = (a) => teile(a.antwort);

/**
 * @typedef {"karton-rein" | "karton-raus" | "ei-rein" | "ei-raus" | "haken"} ZugArt
 */

/**
 * Der nächste Zug auf dem Weg zum Ziel (Hilfe 2, Einführung, Prüfstand): erst die Kartons, dann die Eier, dann der Haken.
 * @param {Korb} k @param {number} antwort @returns {ZugArt}
 */
export function naechsterZug(k, antwort) {
  const t = teile(antwort);
  if (k.z < t.z) return "karton-rein";
  if (k.z > t.z) return "karton-raus";
  if (k.e < t.e) return "ei-rein";
  if (k.e > t.e) return "ei-raus";
  return "haken";
}

/**
 * Alle Züge, die ein Kind jetzt machen kann (Prüfstand: ratende Kinder tippen irgendetwas davon). Der Haken ist immer
 * dabei, bei leerem Korb aber ohne Wirkung (Korb wackelt).
 * @param {Korb} k @returns {ZugArt[]}
 */
export function moeglicheZuege(k) {
  /** @type {ZugArt[]} */
  const z = [];
  if (k.z < KARTONS) z.push("karton-rein");
  if (k.z > 0) z.push("karton-raus");
  if (k.e < MULDEN) z.push("ei-rein");
  if (k.e > 0) z.push("ei-raus");
  z.push("haken");
  return z;
}

/**
 * Die Züge, die ein ratendes Kind am ehesten macht (nur für die Test-Schnittstelle; das Kind kann jedes Stück jederzeit
 * bewegen): der richtige Zug und ein naheliegender falscher – der Haken, bevor es stimmt, oder ein Stück zu viel, wenn
 * es schon stimmt. Ein leerer Korb bietet nur den richtigen Zug an (der Haken wackelt dort nur).
 * @param {Korb} k @param {number} antwort @returns {ZugArt[]}
 */
export function ratZuege(k, antwort) {
  const r = naechsterZug(k, antwort);
  if (wert(k) === 0) return [r];
  if (r !== "haken") return [r, "haken"];
  return [r, k.e < MULDEN ? "ei-rein" : "karton-rein"];
}

/**
 * Die Stellenwertkarten zu einer Zahl bis 99, die nicht Null sind: 14 → „10“ (Zehner) und „4“ (Einer), 3 → „3“, 20 → „20“.
 * Die Einerkarte liegt über der Null der Zehnerkarte. @param {number} w @returns {{ zahl: string, stelle: "z" | "e" }[]}
 */
export function karten(w) {
  const t = teile(w);
  return [...(t.z ? [{ zahl: `${t.z}0`, stelle: /** @type {const} */ ("z") }] : []), ...(t.e ? [{ zahl: String(t.e), stelle: /** @type {const} */ ("e") }] : [])];
}

/**
 * Was zu viel im Korb liegt (die Stücke wackeln): Kartons und Eier über dem Ziel.
 * @param {Korb} k @param {number} antwort @returns {{ z: number, e: number }}
 */
export function zuViel(k, antwort) {
  const t = teile(antwort);
  return { z: Math.max(0, k.z - t.z), e: Math.max(0, k.e - t.e) };
}

/**
 * Welcher Satz sagt, wie viele Eier im Korb sind (texte.json › daneben): bei Plus „sind“, bei Minus „bleiben“.
 * @param {Aufgabe} a @param {Korb} k @returns {{ art: "sind" | "bleiben", n: number }}
 */
export const danebenSatz = (a, k) => ({ art: a.op === "plus" ? "sind" : "bleiben", n: wert(k) });

/**
 * Hilfe Stufe 1, die Probe (nie die Lösung, nie Hochzählen): die Ziffern des Zettels schweben über ihre Fächer. Bei Plus
 * beide Ziffern der Bestellung, bei Minus die Ziffer dessen, was weggeht.
 * @param {Aufgabe} a @returns {{ ziffer: number, stelle: "z" | "e" }[]}
 */
export function probeVon(a) {
  if (a.op === "plus") return [{ ziffer: 1, stelle: "z" }, { ziffer: a.e, stelle: "e" }];
  return a.weg === 10 ? [{ ziffer: 1, stelle: "z" }] : [{ ziffer: a.e, stelle: "e" }];
}

/** Ziffer als Wort am Satzanfang („Die Vier steht bei den Einern.“). @param {number} n */
export const ziffernWort = (n) => ["Null", "Eins", "Zwei", "Drei", "Vier", "Fünf", "Sechs", "Sieben", "Acht", "Neun"][n] ?? String(n);

// --- Kundschaft -----------------------------------------------------------------------------------------
/** Wer an den Stand kommt (Idee §1: je eine, nie eine Schlange). */
export const KUNDEN = ["baer", "igel", "storch"];
/** Die Kundschaft der n-ten Aufgabe (n ab 1): reihum, nie zweimal dieselbe hintereinander. @param {number} n */
export const kundeFuer = (n) => KUNDEN[(Math.max(1, n) - 1) % KUNDEN.length];
/** Name mit Artikel am Satzanfang. @param {string} id */
export const kundeName = (id) => ({ baer: "Der Bär", igel: "Der Igel", storch: "Der Storch" })[id] ?? id;

// --- Klang ------------------------------------------------------------------------------------------------
/** Pentatonik (C-Dur ab C5): jedes Ei im Korb einen Ton höher. */
const PENTATONIK = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];
/** Ton des i-ten Eis (1 bis 9). @param {number} i */
export const eiTon = (i) => PENTATONIK[Math.min(PENTATONIK.length, Math.max(1, i)) - 1];
/** Ab dem fünften Ei klingt ein heller Oberton mit. @param {number} i */
export const eiHell = (i) => i >= 5;

// --- Freude und Witz --------------------------------------------------------------------------------------
/** Bewegungen für eine richtige Antwort (Idee §7): nie zweimal dieselbe hintereinander. */
export const FREUDE = ["nicken", "huepfen"];
/**
 * Nächste Freude, zufällig; der Hüpfer seltener. @param {string | null} vorige @param {() => number} [zufall]
 */
export function naechsteFreude(vorige, zufall = Math.random) {
  const wahl = zufall() < 0.4 ? "huepfen" : "nicken";
  if (wahl !== vorige) return wahl;
  return wahl === "nicken" ? "huepfen" : "nicken";
}

/**
 * Die Macke der Kundschaft beim Abgang (Idee §7): selten, höchstens jede fünfte Aufgabe, nie bei Daneben.
 * @param {number} seit Aufgaben seit der letzten Macke oder dem letzten Witz @param {() => number} [zufall]
 */
export const macke = (seit, zufall = Math.random) => seit >= 4 && zufall() < 0.5;

/**
 * Ein kleiner Witz, höchstens jede fünfte Aufgabe, nie bei Daneben (Idee §7): Kofi fängt das zehnte Ei im Flug, eine
 * Henne guckt über die Theke. @param {number} seit @param {() => number} [zufall] @returns {"fangen" | "henne" | null}
 */
export function witz(seit, zufall = Math.random) {
  if (seit < 4 || zufall() > 0.6) return null;
  return zufall() < 0.5 ? "fangen" : "henne";
}

/**
 * Was zwischen zwei Aufgaben gezeigt werden muss, wenn die Rechenart wechselt (Regeln §8, Idee §5): null am
 * Rundenanfang und ohne Wechsel, sonst die Szene (die Kundschaft bringt einen vollen Korb mit, bzw. kommt wieder
 * mit leerem).
 * @param {"plus" | "minus" | null} vorher @param {"plus" | "minus"} jetzt @returns {"voll" | "leer" | null}
 */
export function bildWechsel(vorher, jetzt) {
  if (vorher === null || vorher === jetzt) return null;
  return jetzt === "minus" ? "voll" : "leer";
}
