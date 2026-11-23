// Aufgabenarten des Lernplans – reine Logik ohne DOM (in Node testbar, siehe tests/aufgabenarten.test.mjs).
//
// Eine Aufgabe ist { key, art, daten }. Der Schlüssel bleibt stabil (Lernstand hängt daran):
//   zerlegung  "zerl:7:3+4"   daten { n, a, b }
//   rechnen    "plus:3+4" / "minus:7-4"   daten { op, a, b, c, raum }   (a + b = c)
//   menge      "menge:5"      daten { n }
//   zwillinge  "plus:6+6"     daten { op, a, b, c, raum: 20 }
//   mal        "mal:6*7"      daten { a, b, c }   (a · b = c; a = Anzahl der Gruppen, b = Größe einer Gruppe)
//              Spezifikation { art: "mal", reihe: n } (die Reihe von n) oder { art: "mal", kern: true } (Kernaufgaben
//              mal 1, 2, 5, 10 der übrigen Reihen); `faktoren` bzw. `reihen` legen die Faktoren ausdrücklich fest.
//              Nichts darin gehört einem Spiel: Kette (M37), Punktefeld (M36) und Tüten (M35) lesen dieselben daten.
//   zahlwort   "zahl:17"      daten { n }   (Zahlwort hören, Ziffern schreiben; Zahlenpost M06)
//              Spezifikation { art: "zahlwort", von, bis } (alle Zahlen von bis bis, 0 bis 100).
//   artikel    "artikel:hammer"   daten { wort: "Hammer", artikel: "der", bild: "hammer" }   (Artikel zum Nomen; Werkzeugwand G09)
//              Spezifikation { art: "artikel", wortschatz: "werkzeug" } (Wörter in spiele/woerter/artikel.js).
//   verbform   "verbform:endung:malen:du"   daten { ziel, verb, stamm, grundform, person, pronomen, form, endung, wer }
//              (Verb zur Person; Ich, du, wir G02). ziel: endung (Endung an den Stamm), pronomen (Fürwort vor das Verb),
//              grundform (aus der gebeugten Form die Grundform bilden: ich, du, er, sie, ihr; basteln nur du, er, sie, ihr). Spezifikation { art: "verbform", ziel } (Wörter in
//              spiele/woerter/verben.js); in spiele.json `ziele` nennt, welche Ziele das Spiel darstellt.
//   wortart    "wortart:nomen:katze-gaehnt"   daten { satz, woerter, ziel: ["nomen"], kopfZiel: ["nomen"] }   (Wortartensymbole über
//              die Wörter eines Satzes legen; Dreieck und Kreis G01). Der Schlüssel trägt die Wortart des Themas, denn derselbe
//              Satz dient mehreren Themen (nomen, verb, adjektiv). Spezifikation { art: "wortart", ziel: ["nomen"] }; `kopf` nennt die
//              Wortarten, die auf der Stufe kopf zusätzlich Symbole tragen ({ ziel: ["verb"], kopf: ["verb", "nomen"] }).
//              Sätze in spiele/woerter/wortarten.js.
//   schreiben  "schreiben:o" / "schreiben:ziffer-4" / "schreiben:schwung-girlande"   daten { zeichen, laut, name, art, striche,
//              punkte, baender, reihe }   (Zeichen mit dem Finger schreiben, Strichfolge; Selbst schreiben S18). striche: Linienzüge
//              in Haus-Einheiten (ein Band 100 hoch), punkte: Tupfer (i). Spezifikation { art: "schreiben", zeichen: ["l", "i"] };
//              Vorlagen in spiele/woerter/schriftzeichen.js. Schwünge zeigt das Spiel auf vorstellung und kopf als Reihe.
//   gerade     "gerade:gerade-ungerade:47"   daten { n, thema }   (Brief zur geraden oder ungeraden Seite wischen; Paare bilden M01)
//              Spezifikation { art: "gerade", thema, von, bis } (alle Zahlen von bis bis, 1 bis 99). Der Schlüssel trägt das Thema, denn
//              dieselbe Zahl dient mehreren Themen (gerade-ungerade, gerade-ungerade-begruenden), und jede Aufgabe gehört zu genau einem.
//   paket      "paket:plus-2-und-3:5+2" / "paket:minus-bis-10-gemischt:9-4"   daten { op, a, b, c, raum, kniff }   (Plus oder Minus bis 20
//              aus dem Gedächtnis abrufen; Streifenbrett M20). Wie `rechnen` (a + b = c, bei Minus c − b = a), aber mit Aufgaben, die
//              `rechnen` nicht hat (+ 0, a = b, kleine Zahl zuerst), und mit dem Thema im Schlüssel, denn 5 + 2 steht in mehreren
//              Paketen. `kniff` (null, nachbar, zwei-drei, fuenf, tausch, alles, gemischt) wählt das Bild der Hilfe Stufe 1.
//              Spezifikation { art: "paket", thema } (Pakete: PAKETE unten).
//   schreibschrift  "schreib:schreibschrift-n-m:nun"   daten { wort, thema }   (ein Wort in Schreibschrift in einem Zug schreiben;
//              Leuchtschrift S20). Spezifikation { art: "schreibschrift", thema: "schreibschrift-n-m", woerter: ["n", "m", "nun"] }
//              (kleine Buchstaben a–z, ä, ö, ü, ß; die Wörter stammen aus den Beispielen des Themas). Der Schlüssel trägt das
//              Thema, denn dasselbe Wort (on, be, ja) steht in mehreren Themen, und jede Aufgabe gehört zu genau einem. Welche Schrift (SAS oder VA) gilt, entscheidet erst das Spiel
//              (schriftPfad), nicht die Aufgabe. Ohne Zielzeit: Schreiben ist nie ein Tempo-Thema (tempo: false).

import { WORTSCHAETZE, wortMit } from "./woerter/artikel.js";
import { PERSONEN, PERSONEN_GRUNDFORM, VERBEN, VERBEN_PERSON, ENDUNG_VON, PRONOMEN_VON, formVon, verbMit, werVon } from "./woerter/verben.js";
import { saetzeFuer, satzMit } from "./woerter/wortarten.js";
import { aufgabenDaten, zeichenMit, zeichenSchwierigkeit } from "./woerter/schriftzeichen.js";

const VERBFORM_ZIELE = ["endung", "pronomen", "grundform"];

export const ZIEL_MS = {
  zerlegung: 8000,
  rechnen: (raum) => ({ 10: 12000, 20: 16000, 30: 20000, 100: 30000 })[raum],
  menge: 4000,
  mal: 8000, // Annahme (Entwurf M37): Abruf einer Einmaleinsaufgabe; darüber gilt sie als mühsam gelöst
  zahlwort: 6000, // Annahme (Entwurf M06): Zahlwort hören und zwei Ziffern tippen
  artikel: 6000, // Annahme (Entwurf G09): Wort ansehen, Plättchen ziehen; darüber gilt der Artikel als nicht sicher
  verbform: 6000, // Annahme (Entwurf G02): Streifen ansehen, Plättchen ziehen oder die Form schreiben
  wortart: 12000, // Annahme (Entwurf G01): je Symbol etwa 4 s (ziehen und Probe), bis zu drei Symbole je Satz
  gerade: 4000, // Annahme (Entwurf M01): Zahl ansehen, auf die Einerziffer schauen, wischen; darüber gilt es als mühsam gelöst
  schreiben: 8000, // Annahme (Entwurf S18): Zeichen ansehen, schreiben, Ela fährt; darüber gilt es als mühsam geschrieben
  paket: 6000, // Annahme (Entwurf M20): Aufgabe ansehen, Ergebnis aus dem Gedächtnis tippen; darüber gilt es als gezählt
};

// Einmaleins: die Kernaufgaben (mal 1, 2, 5, 10) und die Reihen, deren Aufgaben alle zur eigenen Reihe gehören.
export const KERN_FAKTOREN = [1, 2, 5, 10];
const KERN_REIHEN = [2, 5, 10];
const UEBRIGE_REIHEN = [3, 4, 6, 7, 8, 9];
const ALLE_FAKTOREN = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/** Faktoren a einer Reihe n: Kernreihen alle, sonst ohne die Kernaufgaben (die hat das Thema Kernaufgaben). */
export const faktorenDerReihe = (n) => (KERN_REIHEN.includes(n) ? ALLE_FAKTOREN : ALLE_FAKTOREN.filter((a) => !KERN_FAKTOREN.includes(a)));

const malAufgabe = (a, b) => ({ key: `mal:${a}*${b}`, art: "mal", daten: { a, b, c: a * b } });

/** "mal:6*7" → { a: 6, b: 7, c: 42 }, sonst null. */
export function malAus(key) {
  const m = /^mal:(\d+)\*(\d+)$/.exec(String(key ?? ""));
  return m ? { a: Number(m[1]), b: Number(m[2]), c: Number(m[1]) * Number(m[2]) } : null;
}

/** "zahl:17" → { n: 17 }, sonst null. */
export function zahlAus(key) {
  const m = /^zahl:(\d+)$/.exec(String(key ?? ""));
  return m && Number(m[1]) <= 100 ? { n: Number(m[1]) } : null;
}

/** "artikel:hammer" → { id, wort, artikel }, sonst null. */
export function artikelAus(key) {
  const m = /^artikel:([a-z]+)$/.exec(String(key ?? ""));
  const w = m ? wortMit(m[1]) : null;
  return w ? { id: w.id, wort: w.wort, artikel: w.artikel } : null;
}

/**
 * Die Aufgabe zu Ziel, Verb und Person (daten wie im Kopf der Datei), oder null.
 * @param {string} ziel @param {string} verbId @param {string} person
 */
function verbformAufgabe(ziel, verbId, person) {
  const v = verbMit(verbId);
  if (!v || !VERBFORM_ZIELE.includes(ziel) || !PERSONEN.includes(/** @type {any} */ (person))) return null;
  const p = /** @type {import("./woerter/verben.js").Person} */ (person);
  if (ziel === "grundform" ? !PERSONEN_GRUNDFORM.includes(p) || (v.nurGrundform && p === "ich") : v.nurGrundform) return null;
  return {
    key: `verbform:${ziel}:${v.id}:${p}`,
    art: "verbform",
    daten: {
      ziel, verb: v.id, stamm: v.stamm, grundform: v.grundform, person: p, pronomen: PRONOMEN_VON[p],
      form: ziel === "grundform" ? `${v.stamm}${ENDUNG_VON[p]}` : formVon(v, p), endung: ziel === "grundform" ? (v.grundform.endsWith("eln") || v.grundform.endsWith("ern") ? "n" : "en") : ENDUNG_VON[p],
      wer: werVon(p, v.id),
    },
  };
}

/** "verbform:endung:malen:du" → { ziel, verb, person }, sonst null. */
export function verbformAus(key) {
  const m = /^verbform:([a-z]+):([a-z]+):([a-z-]+)$/.exec(String(key ?? ""));
  const a = m ? verbformAufgabe(m[1], m[2], m[3]) : null;
  return a ? a.daten : null;
}

/** "wortart:nomen:katze-gaehnt" → { key, ziel, id }, sonst null. */
export function wortartAus(key) {
  const m = /^wortart:(nomen|verb|adjektiv):([a-z-]+)$/.exec(String(key ?? ""));
  return m && satzMit(m[2]) ? { key: m[0], ziel: m[1], id: m[2] } : null;
}

/** "gerade:gerade-ungerade:47" → { thema: "gerade-ungerade", n: 47 }, sonst null. */
export function geradeAus(key) {
  const m = /^gerade:([a-z]+(?:-[a-z]+)*):(\d{1,2})$/.exec(String(key ?? ""));
  return m && Number(m[2]) >= 1 ? { thema: m[1], n: Number(m[2]) } : null;
}

/** "schreib:schreibschrift-n-m:nun" → { thema: "schreibschrift-n-m", wort: "nun" }, sonst null. */
export function schreibAus(key) {
  const m = /^schreib:([a-z0-9]+(?:-[a-z0-9]+)*):([a-zäöüß]+)$/.exec(String(key ?? ""));
  return m ? { thema: m[1], wort: m[2] } : null;
}

// --- paket (Streifenbrett M20): Plus und Minus bis 20 in Paketen ---------------------------------------------------------

/** [a, b] mit a + b = c, c von bis (a und b dürfen 0 sein, außer es steht anders). */
function plusPaare(filter, maxC = 20) {
  const l = [];
  for (let a = 0; a <= maxC; a++) for (let b = 0; a + b <= maxC; b++) if (a + b > 0 && filter(a, b, a + b)) l.push([a, b]);
  return l;
}
/** [c, b] mit c − b = a (0 ≤ b ≤ c ≤ maxC, c ≥ 1). */
function minusPaare(filter, maxC = 20) {
  const l = [];
  for (let c = 1; c <= maxC; c++) for (let b = 0; b <= c; b++) if (filter(c - b, b, c)) l.push([c, b]);
  return l;
}

/**
 * Die Pakete (Themen des Streifenbretts): welche Aufgaben, und welcher Kniff das Bild der Hilfe bestimmt.
 * plus/minus: Listen [a, b] bzw. [c, b]; `kniff` je Aufgabe (op, a, b, c) → Name.
 * @type {Record<string, { plus: number[][], minus: number[][], kniff: (op: string, a: number, b: number, c: number) => string }>}
 */
const PAKETE = {
  "plus-0-und-1": {
    plus: [...plusPaare((a, b, c) => c <= 10 && (b === 0 || b === 1) && a >= 1), ...plusPaare((a, b, c) => c <= 10 && a <= 1 && b >= 2)],
    minus: [],
    kniff: (_op, a, b) => (a === 0 || b === 0 ? "null" : "nachbar"),
  },
  "plus-2-und-3": { plus: plusPaare((a, b, c) => c <= 10 && (b === 2 || b === 3) && a >= 1), minus: [], kniff: () => "zwei-drei" },
  "plus-mit-5": { plus: plusPaare((a, b, c) => c <= 10 && (b === 5 ? a >= 1 : a === 5 && b >= 1 && b <= 5)), minus: [], kniff: () => "fuenf" },
  "tauschaufgaben-bis-10": { plus: plusPaare((a, b, c) => c <= 10 && a >= 1 && a <= 3 && b > 3), minus: [], kniff: () => "tausch" },
  "plus-bis-10-gemischt": { plus: plusPaare((_a, _b, c) => c <= 10), minus: [], kniff: () => "gemischt" },
  "minus-0-1-alles-weg": {
    plus: [],
    minus: minusPaare((a, b, c) => c <= 10 && (b === 0 || b === 1 || a === 0)),
    kniff: (_op, a, b) => (b === 0 ? "null" : a === 0 ? "alles" : "nachbar"),
  },
  "minus-bis-10-gemischt": { plus: [], minus: minusPaare((_a, _b, c) => c <= 10), kniff: () => "gemischt" },
  "blitzrechnen-bis-20": {
    plus: plusPaare((a, b) => a >= 1 && b >= 1),
    minus: minusPaare((_a, b) => b >= 1),
    kniff: () => "gemischt",
  },
};

const paketAufgabe = (thema, op, x, b) => {
  const [a, c] = op === "plus" ? [x, x + b] : [x - b, x];
  return {
    key: `paket:${thema}:${op === "plus" ? `${a}+${b}` : `${c}-${b}`}`,
    art: "paket",
    daten: { op, a, b, c, raum: raumVon(c), kniff: PAKETE[thema].kniff(op, a, b, c) },
  };
};

/** Der Kniff einer Aufgabe eines Pakets (daten.kniff). @param {string} thema @param {string} op @param {number} a @param {number} b @param {number} c */
export const paketKniff = (thema, op, a, b, c) => (Object.hasOwn(PAKETE, thema) ? PAKETE[thema].kniff(op, a, b, c) : "gemischt");

/** "paket:plus-2-und-3:5+2" → { thema, op, a, b, c }, sonst null. */
export function paketAus(key) {
  const m = /^paket:([a-z0-9]+(?:-[a-z0-9]+)*):(\d+)([+-])(\d+)$/.exec(String(key ?? ""));
  if (!m || !Object.hasOwn(PAKETE, m[1])) return null;
  const [x, b] = [Number(m[2]), Number(m[4])];
  const plus = m[3] === "+";
  if (x > 20 || b > 20 || (plus && x + b > 20) || (!plus && b > x)) return null;
  const a = plus ? x : x - b;
  return { thema: m[1], op: plus ? "plus" : "minus", a, b, c: plus ? x + b : x };
}

const UEBERGANG_AB = 20; // darüber kein Übertrag der Einer
const MAX = 100;

const raumVon = (c) => (c <= 10 ? 10 : c <= 20 ? 20 : c <= 30 ? 30 : 100);

// Alle Plus- und Minusaufgaben bis 100 (für die Prüfung, dass jede Aufgabe ein Thema hat)
export function poolRechnen() {
  const plus = [];
  for (let a = 1; a < MAX; a++) {
    for (let b = a + 1; a + b <= MAX; b++) {
      if (a + b > UEBERGANG_AB && (a % 10) + (b % 10) >= 10) continue;
      plus.push([a, b]);
    }
  }
  return [
    ...plus.map(([a, b]) => `plus:${a}+${b}`),
    ...plus.flatMap(([a, b]) => [`minus:${a + b}-${b}`, `minus:${a + b}-${a}`]),
  ];
}

// Schlüssel -> { op, a, b, c }; bei Minus ist c die Ausgangszahl, c - b = a
function zerlegeKey(key) {
  const [op, rest] = key.split(":");
  if (op === "plus") {
    const [a, b] = rest.split("+").map(Number);
    return { op, a, b, c: a + b };
  }
  const [c, b] = rest.split("-").map(Number);
  return { op, a: c - b, b, c };
}

const rechenAufgabe = (key) => {
  const t = zerlegeKey(key);
  return { key, art: "rechnen", daten: { ...t, raum: raumVon(t.c) } };
};

// Thema-ID für einen Rechen-Schlüssel (plus:/minus:)
export function klasseRechnen(key) {
  const { op, a, b, c } = zerlegeKey(key);
  const plus = op === "plus";
  if (c <= 10) return `rechnen-${c}`;
  if (c > 20) return c <= 30 ? `${op}-bis-30` : `${op}-bis-100`;
  if (plus) {
    if (a === 10 || b === 10) return "zehn-plus";
    if (a <= 9 && b <= 9) return `ueber-10-mit-${Math.max(a, b) <= 7 ? 7 : Math.max(a, b)}`;
    return c === 20 ? "plus-zur-20" : "plus-ohne-20";
  }
  if (b === 10 || c - b === 10) return "minus-zehner";
  if (c === 20) return "minus-von-20";
  if (c % 10 >= b % 10) return "minus-ohne-20";
  return b <= 5 ? "minus-ueber-10-bis-5" : "minus-ueber-10-ab-6";
}

// aufgabenSpec = Feld `aufgaben` eines Themas
export function aufgabenVon(spec) {
  if (!spec) return []; // geplantes Thema ohne Aufgaben
  switch (spec.art) {
    case "zerlegung": {
      const n = spec.zahl;
      return Array.from({ length: n - 1 }, (_, i) => ({
        key: `zerl:${n}:${i + 1}+${n - i - 1}`, art: "zerlegung", daten: { n, a: i + 1, b: n - i - 1 },
      }));
    }
    case "rechnen":
      return poolRechnen().filter((k) => klasseRechnen(k) === spec.thema).map(rechenAufgabe);
    case "menge":
      return Array.from({ length: spec.bis }, (_, i) => ({ key: `menge:${i + 1}`, art: "menge", daten: { n: i + 1 } }));
    case "zwillinge":
      return [6, 7, 8, 9].map((a) => ({
        key: `plus:${a}+${a}`, art: "zwillinge", daten: { op: "plus", a, b: a, c: 2 * a, raum: 20 },
      }));
    case "mal": {
      if (spec.kern) {
        const faktoren = spec.faktoren ?? KERN_FAKTOREN;
        return (spec.reihen ?? UEBRIGE_REIHEN).flatMap((b) => faktoren.map((a) => malAufgabe(a, b)));
      }
      const n = spec.reihe;
      if (!Number.isInteger(n) || n < 1) return [];
      return (spec.faktoren ?? faktorenDerReihe(n)).map((a) => malAufgabe(a, n));
    }
    case "zahlwort": {
      const { von, bis } = spec;
      if (!Number.isInteger(von) || !Number.isInteger(bis) || von < 0 || bis > 100 || von > bis) return [];
      return Array.from({ length: bis - von + 1 }, (_, i) => ({ key: `zahl:${von + i}`, art: "zahlwort", daten: { n: von + i } }));
    }
    case "artikel": {
      const liste = Object.hasOwn(WORTSCHAETZE, spec.wortschatz) ? WORTSCHAETZE[/** @type {keyof typeof WORTSCHAETZE} */ (spec.wortschatz)] : [];
      return liste.map((w) => ({ key: `artikel:${w.id}`, art: "artikel", daten: { wort: w.wort, artikel: w.artikel, bild: w.id } }));
    }
    case "verbform": {
      if (!VERBFORM_ZIELE.includes(spec.ziel)) return [];
      const verben = spec.ziel === "grundform" ? VERBEN : VERBEN_PERSON;
      const personen = spec.ziel === "grundform" ? PERSONEN_GRUNDFORM : PERSONEN;
      return verben.flatMap((v) => personen.map((p) => verbformAufgabe(spec.ziel, v.id, p))).filter((x) => x !== null);
    }
    case "gerade": {
      const { von, bis } = spec;
      const thema = String(spec.thema ?? "");
      if (!Number.isInteger(von) || !Number.isInteger(bis) || von < 1 || bis > 99 || von > bis || !geradeAus(`gerade:${thema}:${von}`)) return [];
      return Array.from({ length: bis - von + 1 }, (_, i) => ({ key: `gerade:${thema}:${von + i}`, art: "gerade", daten: { n: von + i, thema } }));
    }
    case "wortart": {
      const ziel = Array.isArray(spec.ziel) ? spec.ziel : [];
      const kopfZiel = Array.isArray(spec.kopf) ? spec.kopf : ziel;
      return ziel.length
        ? saetzeFuer(ziel[0]).map((s) => ({ key: `wortart:${ziel[0]}:${s.id}`, art: "wortart", daten: { satz: s.id, woerter: s.woerter, ziel, kopfZiel } }))
        : [];
    }
    case "schreiben": {
      const ids = Array.isArray(spec.zeichen) ? spec.zeichen : [];
      return ids.map((id) => zeichenMit(id)).filter((z) => z !== null).map((z) => ({ key: `schreiben:${z.id}`, art: "schreiben", daten: aufgabenDaten(z) }));
    }
    case "paket": {
      const p = Object.hasOwn(PAKETE, spec.thema) ? PAKETE[spec.thema] : null;
      if (!p) return [];
      const l = [...p.plus.map(([a, b]) => paketAufgabe(spec.thema, "plus", a, b)), ...p.minus.map(([c, b]) => paketAufgabe(spec.thema, "minus", c, b))];
      return [...new Map(l.map((x) => [x.key, x])).values()];
    }
    case "schreibschrift": {
      const woerter = Array.isArray(spec.woerter) ? spec.woerter : [];
      const thema = String(spec.thema ?? "");
      return [...new Set(woerter)].filter((w) => schreibAus(`schreib:${thema}:${w}`))
        .map((w) => ({ key: `schreib:${thema}:${w}`, art: "schreibschrift", daten: { wort: w, thema } }));
    }
    default:
      return [];
  }
}

/**
 * Schwierigkeit eines Zahlworts: Einer-zuerst im Wort (13 bis 19, später 21 bis 99 mit zwei verschiedenen Ziffern) ist
 * am schwersten; elf, zwölf und zwanzig sind eigene Wörter (1); Zehnerzahlen darüber 1; gleiche Ziffern 2.
 */
function zahlwortSchwer(n) {
  if (n <= 10) return 0;
  if (n === 11 || n === 12 || n === 20) return 1;
  if (n <= 19) return 2;
  if (n % 10 === 0) return 1;
  return Math.floor(n / 10) === n % 10 ? 2 : 3;
}

// größer = schwerer
export function schwierigkeit(aufgabe) {
  const d = aufgabe.daten;
  if (aufgabe.art === "zerlegung") return Math.min(d.a, d.b);
  if (aufgabe.art === "menge") return d.n;
  if (aufgabe.art === "zahlwort") return zahlwortSchwer(d.n);
  // gerade: 1 bis 9 Plättchen allein (0), Zehnerstange mit Einern bis 20 (1), darüber entscheidet nur die Einerziffer (2); die leere Einerstelle (10, 20 …) ist eine Stufe schwerer
  if (aufgabe.art === "gerade") return (d.n < 10 ? 0 : d.n <= 20 ? 1 : 2) + (d.n >= 10 && d.n % 10 === 0 ? 1 : 0);
  if (aufgabe.art === "artikel") return wortMit(d.bild)?.schwierigkeit ?? 1;
  // verbform: ich und du verraten ihre Endung am Fürwort (0); er, sie, wir (1); ihr und sie (Mehrzahl) teilen die Endung (2)
  if (aufgabe.art === "verbform") return d.ziel === "grundform" ? (d.grundform.endsWith("eln") ? 2 : 1) : { ich: 0, du: 0, er: 1, sie: 1, wir: 1, ihr: 2, "sie-pl": 2 }[/** @type {"ich"} */ (d.person)] ?? 1;
  if (aufgabe.art === "wortart") return satzMit(d.satz)?.schwierigkeit ?? 1;
  if (aufgabe.art === "schreiben") return zeichenSchwierigkeit(zeichenMit(d.zeichen) ?? { id: "", striche: [] });
  // schreibschrift: je Buchstabe eins mehr (mehr Verbindungen, mehr Weg); mit Umlaut, ß oder Unterlänge-Buchstaben (g, j, y, q, p, z) etwas schwerer
  if (aufgabe.art === "schreibschrift") return [...d.wort].length + ([...d.wort].some((c) => "äöüßgjyqpz".includes(c)) ? 1 : 0) - 1;
  // mal: Kernaufgabe 0, eine Gruppe neben einer Kernaufgabe (3, 4, 6, 9) 1, zwei Gruppen daneben (7, 8) 2
  if (aufgabe.art === "mal") return KERN_FAKTOREN.includes(d.a) ? 0 : [7, 8].includes(d.a) ? 2 : 1;
  if (d.op === "plus") return Math.min(d.a, d.b) + ((d.a % 10) + (d.b % 10) >= 10 ? 5 : 0);
  return (d.b % 10) + (d.c % 10 < d.b % 10 ? 5 : 0);
}

// Kann das Spiel (artSpec aus spiele.json "arten") diese Aufgabe darstellen?
export function darstellbar(aufgabe, artSpec) {
  const zwilling = aufgabe.art === "zwillinge" && artSpec.art === "rechnen" && artSpec.gleiche === true;
  if (aufgabe.art !== artSpec.art && !zwilling) return false;
  const d = aufgabe.daten;
  if (artSpec.zahlen && !(d.n >= artSpec.zahlen[0] && d.n <= artSpec.zahlen[1])) return false;
  if (artSpec.ziele && !artSpec.ziele.includes(d.ziel)) return false;
  if (artSpec.zeichen && !artSpec.zeichen.includes(d.zeichen)) return false;
  if (artSpec.max !== undefined && d.raum > artSpec.max) return false;
  if (artSpec.reihen && !(d.b >= artSpec.reihen[0] && d.b <= artSpec.reihen[1])) return false;
  // zehner: nur Aufgaben mit einem ganzen Zehner (10 + x, c − 10, c − x mit c − x = 10); Stellentafel (M08)
  if (artSpec.zehner === true && !(d.op === "plus" ? d.a === 10 || d.b === 10 : d.b === 10 || d.a === 10)) return false;
  return true;
}
