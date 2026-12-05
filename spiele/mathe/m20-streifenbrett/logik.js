// Streifenbrett – reine Spiellogik ohne DOM (in Node testbar: tests/spiele/mathe/m20-streifenbrett.test.mjs).
// Idee: docs/spiele/mathe/m20-streifenbrett.md („Timo versteckt sich“). Eine Aufgabe (Art `paket`, daten { op, a, b, c, raum, kniff })
// ist eine Plus- oder Minusaufgabe bis 20. Das Kind tippt den Busch in der Hecke, hinter dem Timo steckt: Der Ort ist das Ergebnis
// (0 ist das Gartentor, 1 bis 20 die Büsche). Danach zeigt Timos Radspur auf dem Kiesweg, wie die Aufgabe dorthin führt: bei Plus
// a helle und b dunkle Abschnitte, bei Minus c helle Abschnitte vor und b dunkle zurück.

// --- Zahlwörter (für die Sätze in texte.json und ihre Prüfung) -----------------------------------------------------

const WORT = ["Null", "Eins", "Zwei", "Drei", "Vier", "Fünf", "Sechs", "Sieben", "Acht", "Neun", "Zehn", "Elf", "Zwölf",
  "Dreizehn", "Vierzehn", "Fünfzehn", "Sechzehn", "Siebzehn", "Achtzehn", "Neunzehn", "Zwanzig"];

/** Das Zahlwort von 0 bis 20, groß geschrieben („Siebzehn“). @param {number} n */
export function zahlwort(n) {
  if (!Number.isInteger(n) || n < 0 || n > 20) throw new RangeError(`zahlwort: ${n}`);
  return WORT[n];
}

/** Die Hecke hat 20 Büsche; Ort 0 ist das Gartentor am Anfang. */
export const PLAETZE = 20;
/** Nach jedem fünften Busch steht eine Laterne (material und vorstellung). */
export const LATERNEN = Object.freeze([5, 10, 15]);

/** Wo Timo steckt: der Ort ist das Ergebnis (bei Minus der Rest a). @param {{ op: string, a: number, c: number }} d */
export const ortVon = (d) => (d.op === "plus" ? d.c : d.a);

// --- Sätze aus Daten -----------------------------------------------------------------------------------------------

/**
 * Die Sätze, die aus Daten kommen (texte.json). Zahlen stehen als Wörter, denn die Stimme spricht keine Ziffern. Ein
 * Satz zur Aufgabe, zur Hilfe oder zum Ort besteht aus kurzen Stücken, die nacheinander gesprochen werden („Acht“,
 * „Plus“, „Fünf.“); so reichen 21 Zahlwörter statt jeder Aufgabe ein eigener Satz (siehe `satzTeile`).
 */
export function texteErzeugen() {
  const zahl = {}, ende = {}, frage = {};
  for (let n = 0; n <= PLAETZE; n++) {
    zahl[n] = zahlwort(n);
    ende[n] = `${zahlwort(n)}.`;
    frage[n] = `${zahlwort(n)}?`;
  }
  return {
    hinweis: "Sätze von M20 Streifenbrett, die aus Daten kommen (Zahlen ausgeschrieben). Ein Satz zur Aufgabe, zum Ort oder zur Hilfe besteht aus kurzen Stücken, die nacheinander gesprochen werden: zahl (Zahlwort ohne Punkt), zahlEnde (am Satzende), zahlFrage (am Ende einer Frage) und die Wörter dazwischen. wechsel: der eine Satz beim Wechsel der Lernstufe. Feste Sätze stehen im Aufruf blase.sage in spiel.js.",
    zahl,
    zahlEnde: ende,
    zahlFrage: frage,
    wort: {
      plus: "Plus",
      minus: "Minus",
      gleich: "Gleich",
      hierIst: "Hier ist",
      bisHier: "Bis hier sind es",
      undNoch: "Und noch",
      und: "Und",
      zurueck: "zurück?",
      nullPlus: "Es kommt nichts dazu.",
      nullMinus: "Es geht nichts weg.",
    },
    wechsel: {
      "laternen-ab": "Timo nimmt die Laternen ab.",
    },
  };
}

/** Die Stücke der Aufgabe als Satz: „Acht plus fünf.“ / „Fünfzehn minus zwei.“ @param {Record<string, any>} T @param {{ op: string, a: number, b: number, c: number }} d */
export function aufgabeTeile(T, d) {
  return d.op === "plus"
    ? [T.zahl[d.a], T.wort.plus, T.zahlEnde[d.b]]
    : [T.zahl[d.c], T.wort.minus, T.zahlEnde[d.b]];
}

/** Die Stücke der Gleichung: „Acht plus fünf gleich dreizehn.“ @param {Record<string, any>} T @param {{ op: string, a: number, b: number, c: number }} d */
export function gleichungTeile(T, d) {
  return d.op === "plus"
    ? [T.zahl[d.a], T.wort.plus, T.zahl[d.b], T.wort.gleich, T.zahlEnde[d.c]]
    : [T.zahl[d.c], T.wort.minus, T.zahl[d.b], T.wort.gleich, T.zahlEnde[d.a]];
}

/** Daneben: wo die getippte Zahl liegt, „Hier ist zwölf.“ @param {Record<string, any>} T @param {number} x */
export const hierTeile = (T, x) => [T.wort.hierIst, T.zahlEnde[x]];

// --- Hilfe Stufe 1 (Probe) -----------------------------------------------------------------------------------------

/**
 * Hilfe Stufe 1: eine Probe, nicht die Lösung, nie bloßes Hochzählen (L12). Die helle Spur rollt bis zu dem Busch, der
 * bekannt ist (bei Plus bis a, bei Minus bis c), und hält dort; das Kind rechnet den Rest selbst. Bei „plus 0“ und
 * „minus 0“ wäre dieser Halt schon die Lösung: dann glimmen nur die Laternen und der Satz sagt, dass nichts geschieht.
 * @param {{ op: string, a: number, b: number, c: number }} d
 * @returns {{ art: "null" | "bis", bis: number }} bis: bis zu welchem Busch die helle Spur rollt (0 = nur die Laternen)
 */
export function hilfeVon(d) {
  if (d.b === 0) return { art: "null", bis: 0 };
  return { art: "bis", bis: d.op === "plus" ? d.a : d.c };
}

/**
 * Der Satz der Hilfe 1 als Stücke (texte.json): „Bis hier sind es acht. Und noch fünf?“ / „… Und fünf zurück?“
 * @param {Record<string, any>} T @param {{ op: string, a: number, b: number, c: number }} d @returns {string[]}
 */
export function hilfeTeile(T, d) {
  const plus = d.op === "plus";
  if (d.b === 0) return [plus ? T.wort.nullPlus : T.wort.nullMinus];
  return plus
    ? [T.wort.bisHier, T.zahlEnde[d.a], T.wort.undNoch, T.zahlFrage[d.b]]
    : [T.wort.bisHier, T.zahlEnde[d.c], T.wort.und, T.zahl[d.b], T.wort.zurueck];
}

// --- Die Radspur ---------------------------------------------------------------------------------------------------

/**
 * Die Abschnitte der Radspur in der Reihenfolge, in der sie entstehen. Jeder Abschnitt gehört zu einem Busch
 * (`busch` 1 bis 20: er liegt auf dem Kiesweg unter ihm) und zu einer Bahn (`bahn` 0 vorwärts, 1 zurück).
 * Plus: Abschnitt 1 bis a hell, a + 1 bis c dunkel, alle auf Bahn 0. Minus: Abschnitt 1 bis c hell auf Bahn 0, dann b dunkle
 * von c abwärts auf Bahn 1 (Timo hat sich zurückgeschlichen). Bei Minus mit a = 0 endet die Spur am Tor.
 * @param {{ op: string, a: number, b: number, c: number }} d
 * @returns {{ busch: number, art: "hell" | "dunkel", bahn: 0 | 1 }[]}
 */
export function spurVon(d) {
  /** @type {{ busch: number, art: "hell" | "dunkel", bahn: 0 | 1 }[]} */
  const l = [];
  if (d.op === "plus") {
    for (let i = 1; i <= d.c; i++) l.push({ busch: i, art: i <= d.a ? "hell" : "dunkel", bahn: 0 });
    return l;
  }
  for (let i = 1; i <= d.c; i++) l.push({ busch: i, art: "hell", bahn: 0 });
  for (let j = 0; j < d.b; j++) l.push({ busch: d.c - j, art: "dunkel", bahn: 1 });
  return l;
}

/** Wie viele Abschnitte die helle Spur der Probe zeigt (Hilfe 1). @param {{ op: string, a: number, b: number, c: number }} d */
export const probeAbschnitte = (d) => hilfeVon(d).bis;

/**
 * So lange (ms) dauert ein Abschnitt der Spur: höchstens 110 ms, bei langen Spuren kürzer, damit die ganze Spur in etwa
 * 1,4 s entsteht (Idee §1).
 * @param {number} n Zahl der Abschnitte
 */
export const abschnittMs = (n) => (n <= 0 ? 0 : Math.round(Math.min(110, 1400 / n)));

/** Tonhöhen beim Spurlegen: fünf Töne einer Dur-Leiter, jede Fünfergruppe etwas höher, jeder Abschnitt einen Schritt höher als der vorige (der Absatz nach fünf macht das Spiel selbst). @param {number} i Abschnitt ab 1 */
export function tonHoehe(i) {
  const leiter = [0, 2, 4, 5, 7];
  const o = Math.floor((i - 1) / 5);
  return 330 * 2 ** ((leiter[(i - 1) % 5] + 8 * o) / 12);
}

// --- Stufen --------------------------------------------------------------------------------------------------------

/**
 * Wie die Hecke in einer Lernstufe aussieht: material mit Laternen und schwachen Lücken zwischen den Fünfergruppen,
 * vorstellung nur mit Laternen, kopf ganz ohne (nur Tor und Pfosten).
 * @param {string} stufe @returns {{ laternen: boolean, luecken: boolean }}
 */
export function stufeBild(stufe) {
  if (stufe === "kopf") return { laternen: false, luecken: false };
  if (stufe === "vorstellung") return { laternen: true, luecken: false };
  return { laternen: true, luecken: true };
}

// --- Zahlen, die ein ratendes Kind am ehesten tippt (Test-Schnittstelle) -------------------------------------------

/**
 * Orte, die ein ratendes Kind am ehesten wählt (nur für die Test-Schnittstelle; das Kind kann jeden Busch tippen): der
 * richtige, die Nachbarn und das Rechenzeichen verwechselt.
 * @param {{ op: string, a: number, b: number, c: number }} d @returns {number[]}
 */
export function kandidaten(d) {
  const e = ortVon(d);
  const falsch = d.op === "plus" ? Math.abs(d.a - d.b) : d.c + d.b;
  return [...new Set([e, e + 1, e - 1, falsch])].filter((x) => x >= 0 && x <= PLAETZE);
}

// --- Freude und Witz (Idee §7) -------------------------------------------------------------------------------------

export const FREUDEN = ["hoch", "augen", "blaetter"];
export const TIERE = ["frosch", "amsel", "katze"];

/**
 * Wie sich Timo beim Fund freut: nie zweimal gleich; die Blätter im Haar nur selten (etwa jedes fünfte Mal).
 * @param {string | null} vorige @param {() => number} [zufall]
 */
export function naechsteFreude(vorige, zufall = Math.random) {
  const selten = vorige !== "blaetter" && zufall() < 0.2;
  if (selten) return "blaetter";
  const ohne = FREUDEN.filter((f) => f !== vorige && f !== "blaetter");
  return ohne[Math.floor(zufall() * ohne.length)] ?? "hoch";
}

/** Das Tier im falschen Busch: nie zweimal dasselbe hintereinander. @param {string | null} vorige @param {() => number} [zufall] */
export function naechstesTier(vorige, zufall = Math.random) {
  const moegliche = TIERE.filter((t) => t !== vorige);
  return moegliche[Math.floor(zufall() * moegliche.length)] ?? "frosch";
}

/**
 * Ein kleiner Witz, höchstens jede fünfte Lösung, nie bei daneben: Timo parkt beim Wegsausen zu schwungvoll, ein Busch
 * wackelt nach.
 * @param {number} seit Lösungen seit dem letzten Witz @param {() => number} [zufall]
 * @returns {"parkt" | null}
 */
export function witz(seit, zufall = Math.random) {
  if (seit < 4) return null;
  return zufall() < 0.5 ? "parkt" : null;
}
