// G01 Dreieck und Kreis: reine Spiellogik ohne DOM (in Node testbar, tests/spiele/grammatik/g01-dreieck-und-kreis-wortarten-mit-symbolen.test.mjs).
import { wortartAus } from "../../aufgabenarten.js";
import { satzMit, probeText, danebenText } from "../../woerter/wortarten.js";

/** Die Wortarten, die ein Symbol auf dem Tablett tragen, in fester Reihe (Dreieck vor Kreis vor Adjektiv). */
export const SYMBOLE = Object.freeze(["nomen", "verb", "adjektiv"]);
/**
 * Wie G01 ein Wort zeigt: in Versalien („DIE KATZE SCHLÄFT“). Die Großschreibung darf nicht verraten, welches Wort ein
 * Nomen ist (Rückmeldung Christian, 2026-11-22); die Wortdaten bleiben unverändert. ß bleibt ß (toUpperCase machte „SS“
 * daraus), Umlaute bleiben Umlaute. @param {string} text
 */
export const versalien = (text) => text.split("ß").map((t) => t.toUpperCase()).join("ß");

/** Wortarten, deren Wörter in der Stufe „material“ einzeln mit Bild stehen (der Artikel und Füllwörter bleiben weg). */
const INHALT = new Set(["nomen", "verb", "adjektiv"]);

/**
 * @typedef {import("../../woerter/wortarten.js").Wort} Wort
 * @typedef {{ i: number, wort: Wort, bild: string | null }} Karte
 * @typedef {{ key: string, ziel: string, satz: string, stufe: string, text: string, karten: Karte[], symbole: ("nomen" | "verb" | "adjektiv")[] }} Plan
 */

/**
 * Eine feste Zufallsfolge zu einem Text (Rückmeldung 2026-11-17, Schwierigkeit): Dieselbe Aufgabe mischt sich immer gleich
 * (neu stellen, Einführung und Test sehen dieselbe Reihe), verschiedene Aufgaben mischen sich verschieden.
 * @param {string} text @returns {() => number}
 */
function festerZufall(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** @template T @param {T[]} liste @param {() => number} rnd @returns {T[]} */
function mische(liste, rnd) {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Was auf dem Hof liegt: die Kästchen mit ihren Wörtern und die Symbole auf dem Tablett.
 * material: nur die Inhaltswörter, einzeln, mit Kreidebild, ein Symbol (die Wortart des Themas); die Reihe ist gemischt
 * (fest je Aufgabe), sonst verriete die Stelle die Wortart. `reihenfolge: "satz"` lässt sie in Satzreihenfolge (Einführung).
 * vorstellung: der Satz ohne Bilder, die Wortart des Themas. kopf: der Satz, dazu die Wortarten aus `kopfZiel`
 * (tunwoerter: auch die Nomen). Je Wort der Wortart ein Symbol.
 * @param {{ key: string, daten?: { ziel?: string[], kopfZiel?: string[], reihenfolge?: "satz" | "gemischt" } }} aufgabe @param {string} [stufe]
 * @param {{ reihenfolge?: "satz" | "gemischt" }} [o]
 * @returns {Plan | null}
 */
export function plan(aufgabe, stufe = "material", { reihenfolge = "gemischt" } = {}) {
  const a = wortartAus(aufgabe?.key);
  const s = a ? satzMit(a.id) : null;
  if (!a || !s) return null;
  reihenfolge = aufgabe.daten?.reihenfolge ?? reihenfolge;
  const ziele = stufe === "kopf" ? aufgabe.daten?.kopfZiel ?? aufgabe.daten?.ziel ?? [a.ziel] : aufgabe.daten?.ziel ?? [a.ziel];
  const arten = SYMBOLE.filter((x) => ziele.includes(x));
  const woerter = s.woerter.map((wort, i) => ({ i, wort, bild: stufe === "material" ? wort.bild ?? null : null }));
  const inhalt = stufe === "material" ? woerter.filter((k) => k.wort.art && INHALT.has(k.wort.art)) : woerter;
  const karten = stufe === "material" && reihenfolge === "gemischt" ? mische(inhalt, festerZufall(a.key + "c")) : inhalt;
  const symbole = /** @type {("nomen" | "verb" | "adjektiv")[]} */ (
    arten.flatMap((art) => karten.filter((k) => k.wort.art === art).map(() => art))
  );
  return { key: a.key, ziel: a.ziel, satz: a.id, stufe, text: s.text, karten, symbole };
}

/** Passt das Symbol zum Wort? Die Sache urteilt: nur die Wortart des Wortes. @param {Karte} karte @param {string} symbol */
export const passt = (karte, symbol) => karte.wort.art === symbol;

/**
 * Das Wort, auf das ein Symbol gehört. Ohne `i`: das erste unbelegte Kästchen, das zum Symbol passt (für Hilfe 2 und den
 * Prüfstand). Mit `i`: genau dieses Kästchen, wenn es frei ist und passt – jedes Dreieck passt auf jedes Nomen, jeder Kreis
 * auf jedes Verb, in jeder Reihenfolge (Rückmeldung 2026-11-17, Punkt 3).
 * @param {Karte[]} karten @param {Set<number>} belegt @param {string} symbol @param {number} [i]
 */
export const richtigesKaestchen = (karten, belegt, symbol, i) =>
  karten.find((k) => (i === undefined || k.i === i) && !belegt.has(k.i) && passt(k, symbol)) ?? null;

/**
 * Kästchen, an denen Hilfe 1 die Probe zeigt: die unbelegten Inhaltswörter, an denen ein anderes Symbol etwas täte (die
 * Gegenprobe). @param {Karte[]} karten @param {Set<number>} belegt
 */
export const probeKaesten = (karten, belegt) => karten.filter((k) => !belegt.has(k.i) && k.wort.art && INHALT.has(k.wort.art));

/**
 * Wie ein Wort auf dem Hof steht: alles in Großbuchstaben (Rückmeldung 2026-11-17, Punkt 1), damit die Schreibung die
 * Wortart nicht verrät („Katze“ und „gähnt“ sehen gleich aus; ß wird SS). @param {string} text
 */
export const anzeige = versalien;

/** Sprechtext der Probe am richtigen Wort (die Wirkung): „Die Katze.“, „Ich gähne, du gähnst.“ @param {Wort} w */
export const richtigText = (w) => probeText(w) ?? "";

/** Sprechtext der Probe am falschen Wort: „Der gähnt?“, „Ich Katze?“ @param {string} symbol @param {Wort} w */
export const falschText = (symbol, w) => danebenText(/** @type {"nomen" | "verb" | "adjektiv"} */ (symbol), w);

/** Das Wort, das als Kreideprobe vor dem Wort steht: „die“, „ich“, „du“, „der große“. @param {Wort} w @param {"ich" | "du"} [person] */
export function probeKreide(w, person = "ich") {
  if (w.art === "nomen") return w.artikel ?? "";
  if (w.art === "verb") return person;
  if (w.art === "adjektiv") return `${w.artikel ?? ""} ${w.wort}`;
  return "";
}

/**
 * Welcher Wechsel steht an? null = keiner. „ohneBilder“: die Kästchen verlieren ihre Bilder (von material zu einer
 * anderen Stufe); „mitBildern“: sie bekommen wieder welche; „zweitesSymbol“: auf dem Tablett liegt jetzt auch das
 * Symbol einer zweiten Wortart (kopf). Nie bei der ersten Aufgabe.
 * @param {string | null} vorher @param {string} jetzt @param {string[]} ziele @param {string[]} kopfZiele
 * @returns {"ohneBilder" | "mitBildern" | "zweitesSymbol" | null}
 */
export function bildWechsel(vorher, jetzt, ziele, kopfZiele) {
  if (!vorher || vorher === jetzt) return null;
  if (vorher === "material") return "ohneBilder";
  if (jetzt === "material") return "mitBildern";
  if (jetzt === "kopf" && kopfZiele.length > ziele.length) return "zweitesSymbol";
  return null;
}

/** Tonhöhe des k-ten Hüpfers beim Abhüpfen des Satzes (Pentatonik, C-Dur, steigend). @param {number} k */
export function huepfTon(k) {
  const halbtoene = [0, 2, 4, 7, 9, 12, 14, 16];
  return 392 * 2 ** (halbtoene[k % halbtoene.length] / 12);
}

/**
 * Die Freude nach einer richtigen Antwort: nie zweimal dieselbe, meist klein; jede dritte bis vierte ein höherer
 * Sprung (Idee §7). @param {string | null} vorige @param {number} seitHuepfen Aufgaben seit dem letzten Sprung @param {() => number} [rnd]
 * @returns {"nicken" | "klopfen" | "huepfen"}
 */
export function naechsteFreude(vorige, seitHuepfen, rnd = Math.random) {
  if (seitHuepfen >= 3 && vorige !== "huepfen" && rnd() < (seitHuepfen >= 4 ? 1 : 0.5)) return "huepfen";
  const klein = /** @type {("nicken" | "klopfen")[]} */ (["nicken", "klopfen"]).filter((f) => f !== vorige);
  return klein[Math.floor(rnd() * klein.length)] ?? "nicken";
}

/**
 * Der Witz: höchstens jede fünfte Aufgabe, nie nach einem Fehlversuch (Idee §7). Bei „gähnt“ gähnt Kofi mit; nach einer
 * langen Reihe (mehr als vier Wörter) landet er wackelig.
 * @param {number} seitWitz Aufgaben seit dem letzten Witz @param {boolean} nachFehler @param {Wort[]} woerter @param {() => number} [rnd]
 * @returns {"gaehnen" | "fast-umfallen" | null}
 */
export function witz(seitWitz, nachFehler, woerter, rnd = Math.random) {
  if (nachFehler || seitWitz < 5 || rnd() >= 0.6) return null;
  if (woerter.some((w) => w.art === "verb" && w.wort === "gähnt")) return "gaehnen";
  return woerter.length > 4 ? "fast-umfallen" : null;
}

/**
 * Die Zeiten von Probe und Satz (ms). Erst sehen, was sich ändert, kurze Pause, dann hören (Rückmeldung 2026-11-17, Punkt 4),
 * und zugleich in 3 s vom Zug bis zur nächsten Aufgabe (Regeln §1): Symbol, Kofis Sprung und die Ergänzung beginnen gleichzeitig;
 * kreideMs: so lange steht die Ergänzung mindestens, bevor etwas gesprochen wird; vorLesenMs: Pause zwischen Sehen und Lesen
 * (kurz bei der zweiten Probe derselben Art); satzHuepfMs: Mindestdauer von Kofis Hüpfer über ein Wort des fertigen Satzes (sonst richten
 * sich die Hüpfer nach der Länge der Aufnahme, `huepfPlan`); letztesZeigenMs/letztesPauseMs: beim letzten Symbol steht die
 * Ergänzung schon seit dem Zug, und der ganze Satz beginnt früh, damit er vor der nächsten Aufgabe zu Ende ist (Sätze bis 28
 * Zeichen, etwa 2 s).
 */
export const ZEIT = Object.freeze({ symbolMs: 200, kofiMs: 240, kofiKurzMs: 200, kreideMs: 300, vorLesenMs: 300, vorLesenKurzMs: 200, satzHuepfMs: 170, letztesZeigenMs: 60, letztesPauseMs: 140 });

/**
 * Der Ablauf der Probe an einem richtig belegten Wort: die Ergänzung zeigen (Nomen: das Artikelwort, Verb: ich und du), eine
 * Pause, dann vorlesen. Ist das Wort das letzte Symbol des Satzes, entfällt das Vorlesen der Probe und die Pause ist kurz: Gleich danach wird der ganze
 * Satz gelesen, ein Satz statt zwei (Schritte nur zeigen und Pause, kein „lesen“). @param {"nomen" | "verb" | "adjektiv"} art @param {boolean} kurz @param {boolean} [letztes]
 * @returns {{ schritt: "zeigen" | "pause" | "lesen", ms: number }[]}
 */
export function probeAblauf(art, kurz, letztes = false) {
  if (letztes) return [{ schritt: /** @type {const} */ ("zeigen"), ms: ZEIT.letztesZeigenMs }, { schritt: /** @type {const} */ ("pause"), ms: ZEIT.letztesPauseMs }];
  const zeigen = { schritt: /** @type {const} */ ("zeigen"), ms: ZEIT.kreideMs };
  return [
    ...(art === "verb" ? [zeigen, zeigen] : [zeigen]),
    { schritt: "pause", ms: kurz ? ZEIT.vorLesenKurzMs : ZEIT.vorLesenMs },
    { schritt: /** @type {const} */ ("lesen"), ms: 0 },
  ];
}

/**
 * Kofis Hüpfer über die Wörter des fertigen Satzes, an die Länge der Aufnahme gekoppelt (Rückmeldung 2026-11-17, Punkt 4):
 * Er hüpft nicht schneller als die Stimme, jedes Wort bekommt seinen Teil der Sprechzeit nach Länge des Wortes. `hopp` ist
 * die Dauer des Sprungs, `halt` die Zeit, die Kofi am Wort bleibt (bis das Wort gesprochen ist). Die Summe ist `dauer`.
 * @param {string[]} woerter die Wörter, über die er hüpft @param {number} dauer Länge der Aufnahme in ms
 * @returns {{ hopp: number, halt: number }[]}
 */
export function huepfPlan(woerter, dauer) {
  if (!woerter.length) return [];
  const gewicht = woerter.map((w) => Math.max(2, w.length));
  const summe = gewicht.reduce((a, b) => a + b, 0);
  return gewicht.map((g) => {
    const teil = (dauer * g) / summe;
    const hopp = Math.min(teil, Math.max(ZEIT.satzHuepfMs, Math.min(420, teil * 0.8)));
    return { hopp, halt: Math.max(0, teil - hopp) };
  });
}
