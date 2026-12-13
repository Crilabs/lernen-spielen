// S18 Selbst schreiben: reine Logik ohne DOM (getestet in tests/spiele/schreiben/s18-selbst-schreiben-strichfolge-sehen-frei-schreiben.test.mjs).
// Das Blatt ist ein Buchstabenhaus in Haus-Einheiten (ein Band 100 hoch, siehe spiele/woerter/schriftzeichen.js), BREITE × HOEHE.
// Das Kind fährt die Ideallinie nach. Geprüft wird in dieser Reihenfolge (Christian, 2026-12-05): Ansatz (Start im Radius des
// Startpunkts), Strichrichtung, Strichfolge, Nähe zur Ideallinie, Größe (Lage im Haus). Schönheit, Druck und Tempo zählen nicht.
// Dazu die Größenleiter (Bandhöhe in Millimetern und Genauigkeit wachsen mit dem Können) und das Heft des Kindes.

import { strichePunkte, zeichenMit } from "../../woerter/schriftzeichen.js";
import { gespiegelt, laenge, erkenne, bereit, saeubere, gleichmaessig, tinte, MAX_ANTEIL, TOLERANZ, TIPP } from "../../schrift/erkennen.js";

export { erkenne, bereit, gespiegelt, laenge, saeubere, TIPP };

/** Das Blatt in Haus-Einheiten. */
export const BREITE = 640;
export const HOEHE = 300;
/** Linke Kante der Vorlage im Blatt. */
export const LINKS = 110;

/** @typedef {[number, number]} Punkt */

/** Hat das Blatt Lineatur? Schwünge liegen zuerst frei auf der Fläche. @param {{ art?: string }} daten @param {string} stufe */
export const mitLineatur = (daten, stufe) => daten.art !== "schwung" || stufe !== "material";

/** Schwünge sind auf vorstellung eine Reihe in der Zeile; auf kopf ist ein Schwung ein einziges Element (die Zahl der Wiederholungen wäre nicht zu sehen). @param {{ art?: string, reihe?: boolean }} daten @param {string} stufe */
export const alsReihe = (daten, stufe) => daten.art === "schwung" && stufe === "vorstellung" && daten.reihe === true;

/**
 * Die Ideallinie im Blatt: die Striche der Aufgabe, bei Reihen die ganze Reihe, nach rechts an LINKS gerückt.
 * @param {{ zeichen: string, striche: Punkt[][], art?: string, reihe?: boolean }} daten @param {string} stufe
 * @returns {Punkt[][]}
 */
export function vorlageImBlatt(daten, stufe) {
  const z = zeichenMit(daten.zeichen);
  const roh = alsReihe(daten, stufe) && z ? strichePunkte(z, true) : daten.striche;
  const links = Math.min(...roh.flat().map((p) => p[0]));
  return roh.map((s) => s.map(([x, y]) => /** @type {Punkt} */ ([x - links + LINKS, y])));
}

/** Der Anfang der Vorlage (erster Startpunkt). @param {Punkt[][]} striche @returns {Punkt} */
export const startVon = (striche) => striche[0][0];

/** Wie weit die Vorlage im Blatt von links nach rechts reicht. @param {Punkt[][]} striche */
export const breiteVon = (striche) => Math.max(...striche.flat().map((p) => p[0])) - Math.min(...striche.flat().map((p) => p[0]));

// --- Abstand zur Ideallinie ---------------------------------------------------------------------------------------

/** Kürzester Abstand eines Punkts zu einem Linienzug (ein Punkt allein: sein Abstand). @param {Punkt} p @param {Punkt[]} linie */
export function abstandZu(p, linie) {
  if (linie.length === 1) return Math.hypot(p[0] - linie[0][0], p[1] - linie[0][1]);
  let best = Infinity;
  for (let i = 1; i < linie.length; i++) {
    const [ax, ay] = linie[i - 1];
    const [bx, by] = linie[i];
    const dx = bx - ax;
    const dy = by - ay;
    const l2 = dx * dx + dy * dy;
    const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / l2));
    best = Math.min(best, Math.hypot(p[0] - (ax + dx * t), p[1] - (ay + dy * t)));
  }
  return best;
}

/** Kürzester Abstand zu allen Strichen der Ideallinie. @param {Punkt} p @param {Punkt[][]} striche */
export const abstandZuAllen = (p, striche) => Math.min(...striche.map((s) => abstandZu(p, s)));

/**
 * Der Punkt bei dem Anteil t (0 bis 1) der Weglänge eines Linienzugs, mit der Richtung dort in Grad (für den Pfeil).
 * @param {Punkt[]} s @param {number} t @returns {{ x: number, y: number, winkel: number }}
 */
export function punktBei(s, t) {
  if (s.length === 1) return { x: s[0][0], y: s[0][1], winkel: 0 };
  const ziel = laenge(s) * Math.max(0, Math.min(1, t));
  let weg = 0;
  for (let i = 1; i < s.length; i++) {
    const l = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
    if (weg + l >= ziel || i === s.length - 1) {
      const u = l === 0 ? 0 : Math.max(0, Math.min(1, (ziel - weg) / l));
      return { x: s[i - 1][0] + (s[i][0] - s[i - 1][0]) * u, y: s[i - 1][1] + (s[i][1] - s[i - 1][1]) * u, winkel: (Math.atan2(s[i][1] - s[i - 1][1], s[i][0] - s[i - 1][0]) * 180) / Math.PI };
    }
    weg += l;
  }
  return { x: s[0][0], y: s[0][1], winkel: 0 };
}

// --- Wann wird bewertet? (Christian, 2026-12-06: „Während ich noch fahre, bricht er ständig ab“) ----------------------------------

/** Der Stift bleibt so lange oben, dann wird das ganze Zeichen bewertet (nicht eher; setzt er vorher wieder auf, geht es weiter). */
export const ABSCHLUSS_MS = 800;
/** Ein abgebrochener Strich (pointercancel) geht weiter, wenn der Stift innerhalb dieser Zeit wieder aufsetzt … */
export const WEITER_MS = 3000;
/** … und zwar nahe seinem Ende (Haus-Einheiten). */
export const WEITER_RADIUS = 45;

/**
 * Ist das ganze Zeichen geschrieben (alle Striche der Vorlage gezogen und genug Tinte)? Erst dann beginnt die Wartezeit vor dem Urteil.
 * Wer viel zu viel geschrieben hat, ist auch „fertig“ (sonst bliebe es ohne Antwort). Der erste Strich einer 7 reicht nie.
 * @param {Punkt[][]} striche @param {Punkt[][]} vorlage
 */
export const ganzGeschrieben = (striche, vorlage) => bereit(striche, vorlage) && (striche.length >= vorlage.length || tinte(striche) > MAX_ANTEIL * tinte(vorlage));

/**
 * Geht der abgebrochene Strich weiter? Der Stift setzt innerhalb von WEITER_MS nahe am letzten Punkt wieder auf.
 * @param {Punkt} ende letzter Punkt des abgebrochenen Strichs @param {Punkt} neu Auflagepunkt @param {number} vergangenMs seit dem Abbruch
 */
export const setztWeiter = (ende, neu, vergangenMs, fensterMs = WEITER_MS, radius = WEITER_RADIUS) => vergangenMs <= fensterMs && Math.hypot(neu[0] - ende[0], neu[1] - ende[1]) <= radius;

/**
 * Manche Eingabestifte reißen beim Schreiben ständig kurz ab (Protokoll 2026-12-13, Christians Gerät: pointerup und
 * pointerdown alle 100–150 ms mitten im Bogen). Setzt der Stift innerhalb dieser Zeit nahe am Ende wieder auf, geht derselbe
 * Strich weiter; erst danach wird der Strich bewertet.
 */
export const ABRISS_MS = 250;
/** … und so nahe am Ende (Haus-Einheiten); enger als beim Abbruch, damit zwei gewollte Striche nicht verschmelzen. */
export const ABRISS_RADIUS = 25;
/** Ein einzelner Satz zwischen zwei Messpunkten über diese Weite (Haus-Einheiten) ist kein Schreiben, sondern ein Sprung der
 * Position (etwa zwischen Stiftspitze und Hand unter derselben Kennung); der Punkt wird verworfen. */
export const SPRUNG = 120;
/** Ein kurzer Kontakt (unter HAND_KURZ Einheiten Weg), der weiter als HAND_WEIT vom erwarteten Startpunkt beginnt, ist die
 * Hand: kein Hinweis „hier fängt es an“, kein falscher Ansatz. */
export const HAND_KURZ = 80;
export const HAND_WEIT = 200;

// --- Ansatz, Richtung, Folge (je Strich) --------------------------------------------------------------------------

/** Radius um den Startpunkt (Haus-Einheiten): halbe Bandhöhe, bei hoher Genauigkeit enger (nie unter 0,7). @param {number} faktor */
export const startRadius = (faktor) => TOLERANZ.start * Math.max(faktor, 0.7);

/**
 * Wo setzt das Kind an? richtig: am Startpunkt des erwarteten Strichs; reihenfolge: am Startpunkt eines späteren Strichs;
 * daneben: sonst (Ansatz falsch, die Tinte fließt nicht).
 * @param {Punkt} p @param {Punkt[][]} vorlage @param {number} n Index des erwarteten Strichs @param {number} faktor
 * @returns {"richtig" | "reihenfolge" | "daneben"}
 */
export function ansatz(p, vorlage, n, faktor) {
  const r = startRadius(faktor);
  const nah = (/** @type {number} */ i) => i < vorlage.length && Math.hypot(p[0] - vorlage[i][0][0], p[1] - vorlage[i][0][1]) <= r;
  if (nah(n)) return "richtig";
  for (let i = n + 1; i < vorlage.length; i++) if (nah(i)) return "reihenfolge";
  return "daneben";
}

/**
 * Ein Strich des Kindes gegen den erwarteten Strich der Ideallinie, großzügig (der strenge Abstand kommt erst nach dem
 * ganzen Zeichen): stimmt Weg und Richtung? richtung: der Strich läuft andersherum; kurz: richtiger Weg, aber nicht zu Ende;
 * form: sonst.
 * @param {Punkt[]} kind @param {Punkt[]} soll
 * @returns {"ok" | "richtung" | "kurz" | "form"}
 */
export function strichUrteil(kind, soll) {
  if (soll.length === 1) return "ok";
  const lk = laenge(kind);
  const ls = laenge(soll);
  const lose = { mittel: TOLERANZ.mittel * 1.6, groesst: TOLERANZ.groesst * 1.6 };
  const d = (/** @type {Punkt[]} */ a, /** @type {Punkt[]} */ b) => {
    const x = gleichmaessig(a);
    const y = gleichmaessig(b);
    let s = 0;
    let m = 0;
    for (let i = 0; i < x.length; i++) {
      const e = Math.hypot(x[i][0] - y[i][0], x[i][1] - y[i][1]);
      s += e;
      m = Math.max(m, e);
    }
    return { mittel: s / x.length, groesst: m };
  };
  const passt = (/** @type {{ mittel: number, groesst: number }} */ e) => e.mittel <= lose.mittel && e.groesst <= lose.groesst;
  if (lk > 1.7 * ls) return "form";
  if (lk < 0.85 * ls) {
    // Richtiger Weg, aber zu früh abgesetzt: alle Punkte liegen an der Linie und der Strich läuft vorwärts.
    const nah = kind.every((p) => abstandZu(p, soll) <= TOLERANZ.mittel * 1.5);
    const k0 = kind[0];
    const k1 = kind[kind.length - 1];
    const vor = (k1[0] - k0[0]) * (soll[soll.length - 1][0] - soll[0][0]) + (k1[1] - k0[1]) * (soll[soll.length - 1][1] - soll[0][1]);
    if (nah && vor > 0) return "kurz";
  }
  if (passt(d(kind, soll))) return "ok";
  if (passt(d([...kind].reverse(), soll))) return "richtung";
  return "form";
}

/**
 * Welcher feste Satz (Idee §4, jeder höchstens acht Wörter) zu einem Befund gehört; die Sätze selbst stehen in spiel.js.
 * @param {string} grund start | richtung | spiegel | reihenfolge | form | kurz
 * @param {string} zeichenId
 * @returns {"hierFaengt" | "hierWeiter" | "andersherum" | "erstStrich" | "erstBogen" | "nochmal"}
 */
export function satzZu(grund, zeichenId) {
  const z = zeichenMit(zeichenId);
  if (grund === "start") return "hierFaengt";
  if (grund === "kurz") return "hierWeiter";
  if (grund === "richtung" || grund === "spiegel") return "andersherum";
  if (grund === "reihenfolge") {
    if (z?.erstStab) return "erstStrich";
    if (z && z.art === "buchstabe" && z.striche.length > 1) return "erstBogen";
  }
  return "nochmal";
}

// --- Nähe: die eigene Linie Abschnitt für Abschnitt (Idee §3) ------------------------------------------------------

/** Farbklasse eines Abstands: nah = satt, etwas daneben = heller, weit daneben = orange und gestrichelt. @param {number} d @param {number} faktor @returns {"nah" | "mittel" | "weit"} */
export function naeheKlasse(d, faktor) {
  if (d <= TOLERANZ.mittel * faktor) return "nah";
  if (d <= TOLERANZ.groesst * faktor) return "mittel";
  return "weit";
}

/**
 * Die Ideallinie so verschoben, dass sie unter der Linie des Kindes liegt: bei ausrichten links an die Linie (frei auch in der
 * Höhe), sonst bleibt sie, wo sie ist.
 * @param {Punkt[][]} vorlage @param {Punkt[][]} kind @param {boolean} frei @param {boolean} ausrichten
 */
export function aufKind(vorlage, kind, frei, ausrichten = true) {
  if (!ausrichten) return vorlage;
  const v = vorlage.flat();
  const k = kind.flat();
  const dx = Math.min(...k.map((p) => p[0])) - Math.min(...v.map((p) => p[0]));
  const dy = frei ? Math.min(...k.map((p) => p[1])) - Math.min(...v.map((p) => p[1])) : 0;
  return vorlage.map((s) => s.map(([x, y]) => /** @type {Punkt} */ ([x + dx, y + dy])));
}

/**
 * Jeder Strich des Kindes in Läufe gleicher Nähe zerlegt (zum Zeichnen): je Lauf die Klasse und die Punkte.
 * @param {Punkt[][]} kind @param {Punkt[][]} ideal die Ideallinie dort, wo sie unter der Linie liegt @param {number} faktor
 * @returns {{ klasse: "nah" | "mittel" | "weit", punkte: Punkt[] }[][]}
 */
export function naeheLaeufe(kind, ideal, faktor) {
  return kind.map((s) => {
    if (s.length === 1) return [{ klasse: naeheKlasse(abstandZuAllen(s[0], ideal), faktor), punkte: [s[0], [s[0][0] + 0.01, s[0][1]]] }];
    const dicht = gleichmaessig(s, Math.max(8, Math.min(90, Math.round(laenge(s) / 4))));
    /** @type {{ klasse: "nah" | "mittel" | "weit", punkte: Punkt[] }[]} */
    const laeufe = [];
    for (let i = 1; i < dicht.length; i++) {
      const mitte = /** @type {Punkt} */ ([(dicht[i - 1][0] + dicht[i][0]) / 2, (dicht[i - 1][1] + dicht[i][1]) / 2]);
      const klasse = naeheKlasse(abstandZuAllen(mitte, ideal), faktor);
      const letzter = laeufe[laeufe.length - 1];
      if (letzter && letzter.klasse === klasse) letzter.punkte.push(dicht[i]);
      else laeufe.push({ klasse, punkte: [dicht[i - 1], dicht[i]] });
    }
    return laeufe;
  });
}

// --- Größenleiter (Bauheft Nr. 4): Bandhöhe in Millimetern und Genauigkeit wachsen automatisch ----------------------

/** Bandhöhe in Millimetern, Druck (Lineatur 1). */
export const DRUCK_MM = Object.freeze([30, 20, 12, 8, 5]);
/** Genauigkeit als Faktor auf die Abstandstoleranz: großzügig, genau, sehr genau. */
export const GENAU = Object.freeze([1, 0.67, 0.4]);
/** Leiter (Größe, Genauigkeit). */
export const LEITER = Object.freeze(/** @type {[number, number][]} */ ([[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2], [4, 2]]));
/** Aufstieg: so viele der letzten FENSTER gelungen ohne Hilfe. */
export const AUFSTIEG = 8;
export const FENSTER = 10;
/** Rückfall: so viele Fehlversuche in einer Aufgabe. */
export const RUECKFALL = 3;
/** Bildschirm ohne Eichung: 96 Pixel je Zoll. */
export const PX_PRO_MM_STANDARD = 96 / 25.4;

/** @typedef {{ stufe: number, ergebnisse: boolean[] }} Leiter */
/** @returns {Leiter} */
export const leiterStart = () => ({ stufe: 0, ergebnisse: [] });

/** Wunschgröße in Millimetern und Genauigkeitsfaktor einer Sprosse. @param {Leiter} l */
export function sprosse(l) {
  const [g, n] = LEITER[Math.max(0, Math.min(LEITER.length - 1, l.stufe))];
  return { mm: DRUCK_MM[g], faktor: GENAU[n] };
}

/** Bandhöhe in Pixeln: Millimeter mal Pixel je Millimeter (Eichung), nicht größer als der Platz. @param {number} mm @param {number} pxProMm @param {number} maxPx */
export const bandPixel = (mm, pxProMm, maxPx) => Math.min(mm * pxProMm, maxPx);

/**
 * Nach einer Aufgabe: Aufstieg bei 8 von den letzten 10 ohne Hilfe, Rückfall bei 3 Fehlversuchen in der Aufgabe. Die erste Aufgabe
 * nach einem Wechsel der Lernstufe (Mini-Einführung) zählt nicht.
 * @param {Leiter} l @param {{ hilfe: number, fehlversuche: number, schonung?: boolean }} e
 * @returns {{ leiter: Leiter, wechsel: -1 | 0 | 1 }}
 */
export function nachAufgabe(l, { hilfe, fehlversuche, schonung = false }) {
  if (schonung) return { leiter: l, wechsel: 0 };
  if (fehlversuche >= RUECKFALL && l.stufe > 0) return { leiter: { stufe: l.stufe - 1, ergebnisse: [] }, wechsel: -1 };
  const ergebnisse = [...l.ergebnisse, hilfe === 0].slice(-FENSTER);
  if (ergebnisse.filter(Boolean).length >= AUFSTIEG && ergebnisse.length >= AUFSTIEG && l.stufe < LEITER.length - 1) {
    return { leiter: { stufe: l.stufe + 1, ergebnisse: [] }, wechsel: 1 };
  }
  return { leiter: { stufe: l.stufe, ergebnisse }, wechsel: 0 };
}

// --- Mein Heft ---------------------------------------------------------------------------------------------------

/** Zeichen je Heftseite: 4 Spalten × 6 Zeilen. */
export const HEFT_SPALTEN = 4;
export const HEFT_ZEILEN = 6;
export const HEFT_SEITE = HEFT_SPALTEN * HEFT_ZEILEN;

/**
 * Ein gelungenes Zeichen in der Handschrift des Kindes, klein gespeichert: Striche ab der linken Kante, höchstens 40 Punkte je Strich.
 * @param {string} id @param {Punkt[][]} striche
 * @returns {{ id: string, striche: Punkt[][] }}
 */
export function heftEintrag(id, striche) {
  const minX = Math.min(...striche.flat().map((p) => p[0]));
  const rund = (/** @type {number} */ n) => Math.round(n * 10) / 10;
  return {
    id,
    striche: striche.map((s) => (s.length === 1 ? [[rund(s[0][0] - minX), rund(s[0][1])]] : gleichmaessig(s, Math.max(2, Math.min(40, Math.round(laenge(s) / 5)))).map(([x, y]) => /** @type {Punkt} */ ([rund(x - minX), rund(y)])))),
  };
}

/** Ist die Seite voll (dann blättert sie um, bevor das nächste Zeichen kommt)? @param {{ eintraege: unknown[] }} h */
export const heftVoll = (h) => h.eintraege.length >= HEFT_SEITE;

/** Das Heft nach einem neuen Eintrag; ist die Seite voll, beginnt eine neue. @param {{ eintraege: any[], seiten?: number }} h @param {any} eintrag */
export function heftMit(h, eintrag) {
  if (heftVoll(h)) return { eintraege: [eintrag], seiten: (h.seiten ?? 0) + 1 };
  return { eintraege: [...h.eintraege, eintrag], seiten: h.seiten ?? 0 };
}

// --- Prüfstand ----------------------------------------------------------------------------------------------------

/** Das Zeichen, das der Prüfstand wie ein Kind schreibt. @typedef {"richtig" | "gegenlauf" | "reihenfolge"} PruefWie */

/**
 * Striche für den Prüfstand. richtig: die Ideallinie; gegenlauf: jeder Strich umgekehrt und mit seinem Anfang an den Startpunkt des
 * Strichs gelegt (der Ansatz stimmt, die Richtung nicht); reihenfolge: die Striche in umgekehrter Folge.
 * @param {Punkt[][]} vorlage @param {PruefWie} wie
 * @returns {Punkt[][]}
 */
export function pruefZug(vorlage, wie) {
  if (wie === "gegenlauf") {
    return vorlage.map((s) => {
      const [sx, sy] = s[0];
      const [ex, ey] = s[s.length - 1];
      return [...s].reverse().map(([x, y]) => /** @type {Punkt} */ ([x - ex + sx, y - ey + sy]));
    });
  }
  if (wie === "reihenfolge") return [...vorlage].reverse();
  return vorlage;
}

/**
 * Welche Prüfzüge gibt es jetzt? Nur Züge, die sicher als Fehlversuch zählen (Ansatz daneben zählt nicht, es kommt nur keine Tinte).
 * @param {Punkt[][]} vorlage @returns {PruefWie[]}
 */
export function pruefZuege(vorlage) {
  return vorlage.length > 1 ? ["richtig", "gegenlauf", "reihenfolge"] : ["richtig", "gegenlauf"];
}

/**
 * Das Urteil über das ganze Zeichen nach allen Strichen: erkenne() mit Genauigkeit; auf material und vorstellung liegt das
 * Kind dort, wo es geschrieben hat (es fährt die Ideallinie nach), auf kopf wird links an die Vorlage gelegt.
 * @param {Punkt[][]} striche @param {Punkt[][]} vorlage @param {{ frei: boolean, faktor: number, ausrichten: boolean }} o
 */
export const urteil = (striche, vorlage, o) => erkenne(striche, vorlage, o);
