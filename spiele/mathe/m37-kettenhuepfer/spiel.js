// M37 Kettenhüpfer (Idee: docs/spiele/mathe/m37-kettenhuepfer.md, Neubau 2026-12-05, „Ketten für den Zoo“). Timo hat am Zoo
// einen Perlenstand. Ein Tier bestellt eine Halskette als Malaufgabe (Tafel „6 · 7“); über den Tresen läuft eine lange goldene
// Perlenkette mit 100 Perlen, nach je zehn ein Knoten, sonst ohne Zahlen. Das Kind tippt auf eine Perle: Die Schere schnippt
// dahinter, das abgeschnittene Stück springt hoch und rastet zu Stäben von so vielen Perlen zusammen, wie die zweite Zahl
// sagt (je Stab ein Klick, jeder einen Ton höher). Passt es, legt Timo dem Tier die Kette um, das Schloss schnappt zu, das
// Tier freut sich. Sonst bleiben Perlen übrig oder ein Stab fehlt, die Kette rutscht oder erreicht sich nicht, und die Perlen
// laufen in die Kette zurück; das Kind schneidet neu. Die Kette ist das Einmaleins.
//
// Aufbau wie die Spielvorlage (spiele/vorlage/spiel.js, dort die Schritte zum eigenen Spiel):
//   SPIELWELT  Kennung, Aufgabenarten, Sätze des Erzählers, Klänge
//   STAND      Plätze (Tresen, Matte, Tafel, Tier, Timo), die Kette aus 100 Perlen, Läufe (überspringbare Wirkungen)
//   WIRKUNG    Schnitt, Stäbe, Kette um den Hals, Rücklauf, Freude, Szenen bei Stufenwechsel
//   AUFGABE    eine Aufgabe darstellen, prüfen (die Kette urteilt), Hilfe-Stufen
//   EINFÜHRUNG im echten Spielbild (docs/spielbau.md §8): Timo macht 2 · n vor, das Kind schneidet 3 · n
//   RAHMEN     aus der Vorlage; die Lernsteuerung bestimmt die Länge der Runde
//
// Vorschau-Parameter wie in der Vorlage (?pause, ?hinweis, ?eltern, ?einfuehrung, ?thema=, ?pruefen, ?stufe=, ?aufgaben=).

import "../../rahmen/leiste.js";
import "../../rahmen/blase.js";
import "../../rahmen/hilfe.js";
import "../../rahmen/pause.js";
import "../../rahmen/gekonnt.js";
import "../../rahmen/knopf.js";
import "../../rahmen/perlenstab.js";
import * as Runde from "../../runde/runde.js";
import { malAus } from "../../aufgabenarten.js";
import { LERNFARBE } from "../../rahmen/stil.js";
import { laenge as stabLaenge, perlenstab, HOEHE as STAB_HOEHE } from "../../rahmen/perlen-geometrie.js";
import { meldePruefSchnittstelle, selektor, testbetrieb } from "../../rahmen/pruefen.js";
import { einfuehrungsLauf } from "../../rahmen/einfuehrung-lauf.js";
import { sperreTouch, protokoll, esc } from "../../lernspiel.js";
import { sprich } from "../../kern/stimme.js";
import { runde, einmal } from "../../lernsteuerung.js";
import { starteSpielzeit, amRundenende, sage } from "../../rahmen/spielzeit.js";
import { ZOOTIERE } from "./tiere.js";
import {
  PERLEN, masse, perleOrt, trefferFlaeche, schnittOrt, schnitt, tierFuer, hilfeVon, kandidaten, einfuehrungsReihe,
  aufgabeTeile, anzeigeText, gleichungTeile, danebenTeile, hilfeTeile, naechsteFreude, witz, bildWechsel, klickTon, klickZeiten,
} from "./logik.js";

sperreTouch();

const $ = (/** @type {string} */ id) => /** @type {any} */ (document.getElementById(id));
const leiste = $("leiste");
const blase = $("blase");
const hilfe = $("hilfe");
const pause = $("pause");
const gekonntEl = $("gekonnt");
const ebene = $("ebene");
const vorn = $("vorn");
const markiseEl = $("markise");
const tresenEl = $("tresen");
const matteEl = $("matte");
const spuleEl = $("spule");
const stapelEl = $("stapel");
const tafelEl = $("tafel");
const tAEl = $("t-a");
const tBEl = $("t-b");
const tierEl = $("tier");
const tierKoerper = $("tier-koerper");
const tierSchatten = $("tier-schatten");
const halskette = $("halskette");
const timoEl = $("timo");
const timoKoerper = $("timo-koerper");
const schattenEl = $("schatten");

// =====================================================================================================
// SPIELWELT
// =====================================================================================================

/** Kennung des Spiels: steht einmal in der HTML-Datei an <ls-leiste spiel>. */
const SPIEL_ID = leiste.getAttribute("spiel");

/** Aufgabenarten (gilt nur, solange das Spiel nicht in spiele.json steht; dort steht dasselbe). */
const ARTEN = [{ art: "mal", reihen: [2, 10], stufen: ["material", "vorstellung", "kopf"] }];

/** Längstens so lange wartet die Folge auf das Ende der Wirkung (Regeln §1: etwa 2,5 s, höchstens 3 s). */
const FOLGE_MAX_MS = 3300;
const NACH_WIRKUNG_MS = 150;
/** So lange wartet die Pause längstens auf die letzten Sätze (eine Notbremse, falls die Stimme hängt). */
const SATZ_WARTE_MS = 5000;
/** Der Satz zu einem Wechsel (Stufe) steht mindestens so lange, auch ohne Ton. */
const WECHSEL_SATZ_MS = 1300;

/** Nur Vorschau: Aufgaben, falls die Lernsteuerung nichts liefert. */
const VORSCHAU = { thema: "Siebenerreihe", aufgaben: ["mal:6*7", "mal:3*7", "mal:8*7", "mal:4*7"] };

/** Sätze aus Daten (Zahlen ausgeschrieben, texte.json). */
const TEXTE = await fetch(new URL("texte.json", import.meta.url)).then((r) => r.json()).catch(() => null);

/**
 * Alle Sätze des Spiels sprechen nacheinander: ein neuer Satz beginnt erst, wenn der vorige zu Ende ist, damit keiner
 * abgeschnitten wird (spielbau.md §8). Ein Tipp des Kindes darf einen Satz abbrechen, das Spiel nie.
 * @type {Promise<any>}
 */
let sprechSchlange = Promise.resolve();
/** Zählt die Tipps des Kindes: ein Satz, der noch nicht begonnen hat und verwerfbar ist, fällt nach einem Tipp weg. */
let tippZaehler = 0;
document.addEventListener("pointerdown", () => { tippZaehler++; }, true);
/** Ruhe zwischen zwei Sätzen (ohne Abstand wirkte die Stimme gehetzt, Christian 2026-11-16). */
const SATZ_PAUSE_MS = 600;
/** Ruhe zwischen den Stücken eines Satzes („Sechs“ – „mal“ – „Sieben.“). */
const STUECK_PAUSE_MS = 60;
/** Wann der letzte Satz zu Ende war (performance.now()). */
let satzEnde = -Infinity;
/** Die Stücke des zuletzt gesagten Satzes, wenn er aus Stücken besteht („Noch mal hören“ spricht sie wieder). @type {string[] | null} */
let letzteFolge = null;
/** @param {() => Promise<any>} sag @param {boolean} [verwerfbar] @returns {Promise<any>} */
function spricht(sag, verwerfbar = false) {
  const tipps = tippZaehler;
  const p = sprechSchlange.catch(() => undefined)
    .then(() => new Promise((ok) => setTimeout(ok, Math.max(0, SATZ_PAUSE_MS - (performance.now() - satzEnde)))))
    .then(() => (verwerfbar && tipps !== tippZaehler ? "still" : sag()))
    .then((e) => {
      if (e !== "still") satzEnde = performance.now();
      return e;
    });
  sprechSchlange = p;
  return p;
}
/** @param {string | undefined} text @param {{ zeigen?: boolean, verwerfbar?: boolean }} [o] */
const sagt = (text, { zeigen = false, verwerfbar = false } = {}) =>
  text ? spricht(() => { letzteFolge = null; return blase.sage(text, { zeigen }); }, verwerfbar) : Promise.resolve("still");

/**
 * Ein Satz aus Stücken: jedes Stück ist eine feste Aufnahme aus texte.json, die Stücke folgen dicht aufeinander. Der Satz
 * steht ganz in der Blase (Vorleser, ohne Ton als Blase), „Noch mal hören“ spricht ihn wieder.
 * @param {(string | undefined)[]} teile @param {{ zeigen?: boolean, verwerfbar?: boolean }} [o]
 */
function sagtTeile(teile, { zeigen = false, verwerfbar = false } = {}) {
  const l = teile.filter((t) => typeof t === "string" && t);
  if (!l.length) return Promise.resolve("still");
  return spricht(async () => {
    letzteFolge = l;
    blase.sage(anzeige(l), { sprechen: false, zeigen });
    return spricheFolge(l);
  }, verwerfbar);
}
/** Die Stücke als Text zum Lesen (logik.js: Nomen behalten den Großbuchstaben). @param {string[]} l */
const anzeige = (l) => anzeigeText(TEXTE, l);
/** @param {string[]} l */
async function spricheFolge(l) {
  let ergebnis = "still";
  for (const t of l) {
    const e = await blase.spricht(t, undefined);
    if (e === "still" && ergebnis === "still") return "still";
    ergebnis = e;
    await new Promise((ok) => setTimeout(ok, STUECK_PAUSE_MS));
  }
  return ergebnis;
}
// „Noch mal hören“ spricht bei einem Satz aus Stücken alle Stücke (die Blase kennt nur einen Text).
blase.shadowRoot?.addEventListener("click", (/** @type {Event} */ e) => {
  if (!letzteFolge || !e.composedPath().includes(blase.knopf)) return;
  e.stopPropagation();
  const l = letzteFolge;
  spricht(() => spricheFolge(l));
}, true);


/** Der Erzähler (docs/stimme.md): beschreibt, was zu sehen ist, nie ein Urteil (grundsaetze.md 3.2). */
const erzaehler = {
  /** Die Aufgabe zum Anhören („Sechs mal sieben.“); nur auf Wunsch gesprochen, der Text steht für „Noch mal hören“ bereit. */
  aufgabe: (/** @type {number} */ a, /** @type {number} */ n) => {
    if (!TEXTE) return;
    const l = aufgabeTeile(TEXTE, a, n);
    blase.sage(anzeige(l), { sprechen: false });
    letzteFolge = l;
  },
  /** Nach Fehlversuch oder Hilfe gelöst: die Gleichung. */
  gleichung: (/** @type {number} */ a, /** @type {number} */ n) => (TEXTE ? sagtTeile(gleichungTeile(TEXTE, a, n), { verwerfbar: true }) : Promise.resolve("still")),
  /** Was die Kette nach einem Schnitt zeigt, der nicht passt: „Sechs Siebener und sechs Perlen.“ */
  daneben: (/** @type {number} */ n, /** @type {number} */ staebe, /** @type {number} */ rest) =>
    (TEXTE ? sagtTeile(danebenTeile(TEXTE, n, staebe, rest), { verwerfbar: true }) : Promise.resolve("still")),
  /** Hilfe 1: die Probe als Satz. */
  probe: (/** @type {number} */ a, /** @type {number} */ n) => (TEXTE ? sagtTeile(hilfeTeile(TEXTE, a, n)) : Promise.resolve("still")),
  /** Hilfe 2: wo die Schere wartet. */
  schere: (/** @type {number} */ c) => (TEXTE ? sagtTeile([TEXTE.wort.schere, TEXTE.zahlEnde[c]]) : Promise.resolve("still")),
  /** Wechsel der Stufe (staebe-weg, staebe-hin, tuch-hin, tuch-weg). @param {string} art */
  wechsel: (art) => sagt(TEXTE?.wechsel?.[art]),
  gehtNicht: () => blase.sage("Das Spiel geht gerade nicht."),
};

/**
 * Die Sätze der Einführung (docs/spielbau.md §8): in Ruhe, als kleine Geschichte. Die festen stehen als Zeichenkette in
 * blase.sage (für `npm run audio`), die mit Zahlen sind Stücke aus texte.json; jeder Schritt wartet, bis der Satz zu Ende ist.
 */
const einleitung = {
  stand: (/** @type {any} */ o) => spricht(() => blase.sage("Timo hat einen Perlenstand am Zoo.", o)),
  tiere: (/** @type {any} */ o) => spricht(() => blase.sage("Die Tiere wollen Halsketten.", o)),
  mausWill: (/** @type {number} */ n, /** @type {any} */ o) => sagtTeile([TEXTE.wort.mausWill, TEXTE.zahl[2], TEXTE.reiheEnde[n]], o),
  schneidet: (/** @type {number} */ n, /** @type {any} */ o) => sagtTeile([TEXTE.wort.schneidet, TEXTE.zahlEnde[2 * n]], o),
  passt: (/** @type {number} */ k, /** @type {number} */ n, /** @type {any} */ o) => sagtTeile([TEXTE.zahl[k], TEXTE.reiheEnde[n], TEXTE.wort.kettePasst], o),
  knoten: (/** @type {any} */ o) => spricht(() => blase.sage("Nach zehn Perlen kommt immer ein Knoten.", o)),
  dran: (/** @type {any} */ o) => spricht(() => blase.sage("Jetzt bist du dran.", o)),
  pinguinWill: (/** @type {number} */ n, /** @type {any} */ o) => sagtTeile([TEXTE.wort.pinguinWill, TEXTE.zahl[3], TEXTE.reiheEnde[n]], o),
  tippe: (/** @type {any} */ o) => spricht(() => blase.sage("Tipp auf die leuchtende Perle.", o)),
  zuLang: (/** @type {any} */ o) => spricht(() => blase.sage("Ist sie zu lang, bleiben Perlen übrig.", o)),
  nochmal: (/** @type {any} */ o) => spricht(() => blase.sage("Dann probierst du es einfach noch einmal.", o)),
  los: (/** @type {any} */ o) => spricht(() => blase.sage("Jetzt geht es los.", o)),
};

/** Elternansicht (?eltern): beschreibend, von Stärken aus, kein Vergleich (3.3). @param {HTMLElement} feld */
function fuelleEltern(feld) {
  feld.innerHTML = `<p>Timo hat am Zoo einen Perlenstand, und die Tiere bestellen Halsketten als Malaufgabe, etwa 6 · 7. Über den Tresen
    läuft eine lange goldene Perlenkette, die nur nach jeweils zehn Perlen einen Knoten hat. Ihr Kind schneidet sie mit einem Tipp dort ab,
    wo die Kette für das Tier lang genug ist. Das Stück rastet zu Stäben zusammen (6 Stäbe zu je 7 Perlen); passt es, legt Timo es dem
    Tier um. Sonst bleiben Perlen übrig oder ein Stab fehlt, man sieht es an der Kette, und Ihr Kind schneidet noch einmal.</p>
    <p>Wer in Siebenern über die Kette zählt, ist langsam: Wer 42 weiß, schneidet nach vier Knoten bei der zweiten Perle. Welche Reihen
    dran sind und was Ihr Kind schon kann, steht bei den Themen im Elternbereich.</p>`;
}

/**
 * Sachmoment der Pause (K1, K8, L13): ein Mach-mit-Satz, ruhig, nie Bedingung.
 * @param {HTMLElement} karte @param {boolean} ton
 */
function fuelleSachmoment(karte, ton) {
  karte.replaceChildren();
  const satz = document.createElement("p");
  satz.textContent = "Legt zu zweit eine Kette aus Büroklammern.";
  karte.append(satz);
  // Derselbe Satz steht als feste Zeichenkette im Aufruf sprich, damit `npm run audio` ihn findet.
  if (ton) spricht(() => sprich("Legt zu zweit eine Kette aus Büroklammern."));
}

// --- Klänge (Web Audio, leise; Ton aus gilt) ---------------------------------------------------------
/** @type {AudioContext | null} */
let audio = null;
/** Der Audio-Kontext, erst nach der ersten Eingabe des Kindes (davor erlaubt der Browser keinen Ton). */
function kontext() {
  try {
    if (!audio && navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
    return audio;
  } catch {
    return null;
  }
}
/** @param {number} hz @param {{ dauer?: number, typ?: OscillatorType, laut?: number, gleiten?: number, spaeter?: number }} [o] */
function ton(hz, { dauer = 0.13, typ = "triangle", laut = 0.07, gleiten = 0, spaeter = 0 } = {}) {
  if (!leiste.ton) return;
  const a = kontext();
  if (!a) return;
  try {
    const t = a.currentTime + spaeter;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = typ;
    o.frequency.setValueAtTime(hz, t);
    if (gleiten) o.frequency.exponentialRampToValueAtTime(hz * gleiten, t + dauer);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(laut, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + dauer + 0.03);
  } catch {
    // ohne Web Audio: still
  }
}
/** Rauschen durch einen Filter, das abklingt. @param {number} dauer @param {BiquadFilterType} typ @param {number} hz @param {number} laut @param {number} [spaeter] */
function rauschen(dauer, typ, hz, laut, spaeter = 0) {
  if (!leiste.ton) return;
  const a = kontext();
  if (!a) return;
  try {
    const n = Math.max(1, Math.floor(a.sampleRate * dauer));
    const puffer = a.createBuffer(1, n, a.sampleRate);
    const d = puffer.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const quelle = a.createBufferSource();
    quelle.buffer = puffer;
    const filter = a.createBiquadFilter();
    filter.type = typ;
    filter.frequency.value = hz;
    const g = a.createGain();
    g.gain.value = laut;
    quelle.connect(filter).connect(g).connect(a.destination);
    quelle.start(a.currentTime + spaeter);
  } catch {
    // still
  }
}
const klang = {
  /** Die Schere schnippt: zwei helle, kurze Klicks. */
  schnipp: () => { ton(2200, { dauer: 0.04, typ: "square", laut: 0.025 }); ton(1700, { dauer: 0.05, typ: "square", laut: 0.025, spaeter: 0.05 }); rauschen(0.05, "highpass", 4000, 0.05); },
  /** Ein Stab rastet ein, je Stab eine Stufe höher. @param {number} k */
  klick: (k) => { ton(klickTon(k), { dauer: 0.09, typ: "triangle", laut: 0.06 }); ton(klickTon(k) * 2, { dauer: 0.04, typ: "sine", laut: 0.025 }); },
  /** Das Schloss schnappt zu: weich, mit hellem Nachklang. */
  schnapp: () => { ton(330, { dauer: 0.08, typ: "sine", laut: 0.09, gleiten: 0.6 }); ton(1320, { dauer: 0.18, typ: "triangle", laut: 0.04, spaeter: 0.05 }); },
  /** Perlen rieseln in die Kette zurück. */
  rieseln: () => rauschen(0.4, "bandpass", 3200, 0.04),
  boing: () => ton(196, { dauer: 0.38, typ: "sine", laut: 0.06, gleiten: 1.5 }),
  tuch: () => rauschen(0.18, "highpass", 1200, 0.04),
  wisch: () => rauschen(0.22, "lowpass", 800, 0.06),
  kurbel: () => { for (let i = 0; i < 4; i++) ton(520 + i * 40, { dauer: 0.05, typ: "square", laut: 0.015, spaeter: i * 0.09 }); },
};

// =====================================================================================================
// STAND: Plätze, Kette, Läufe
// =====================================================================================================

const wenigBewegung = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const remPx = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 10;
/** @param {number} x rem */
const px = (x) => x * remPx();

/**
 * Ein Lauf: alle überspringbaren Wirkungen und Wartezeiten einer Szene. Ein Tipp (`skip`) lässt alles sofort an seinem
 * Ende stehen; danach laufen die übrigen Schritte der Szene ohne Zeit zu Ende (`ende` ist erst dann erfüllt).
 */
class Lauf {
  fertig = false;
  /** Wirkung eines Schnitts (nicht Ankunft oder Szene): ein Tipp darauf überspringt sie nur, er ist keine neue Antwort. */
  wirkung = false;
  /** Wann der Lauf endete (ms, performance.now). */
  fertigAm = 0;
  /** @type {Set<() => void>} */
  #aus = new Set();
  /** @type {Promise<any>} */
  ende = Promise.resolve();
  skip() {
    if (this.fertig) return;
    this.fertig = true;
    this.fertigAm = performance.now();
    for (const f of [...this.#aus]) f();
    this.#aus.clear();
  }
  /** Ruft f beim Überspringen auf (sofort, wenn schon übersprungen). @param {() => void} f @returns {() => void} abmelden */
  bei(f) {
    if (this.fertig) {
      f();
      return () => {};
    }
    this.#aus.add(f);
    return () => this.#aus.delete(f);
  }
}
/** Der laufende Lauf (die Wirkung der letzten Aufgabe oder eine Szene). @type {Lauf | null} */
let aktuell = null;
/** Beendet den laufenden Lauf (alles an seinem Ende) und gibt einen neuen. */
async function beginne() {
  const alt = aktuell;
  alt?.skip();
  await alt?.ende.catch(() => undefined);
  aktuell = new Lauf();
  return aktuell;
}
/** Ein Versprechen, das nach ms erfüllt ist. @param {number} ms */
const zeitlimit = (ms) => new Promise((ok) => setTimeout(ok, ms));
/** Tipp irgendwo: die Wirkung springt ans Ende. */
const ueberspringeAlles = () => aktuell?.skip();
/** Beendet den laufenden Lauf und wartet, bis seine Schritte durch sind. */
async function raeumeLauf() {
  const alt = aktuell;
  alt?.skip();
  await alt?.ende.catch(() => undefined);
}

/** Wartet ms oder bis zum Überspringen. @param {Lauf} w @param {number} ms */
const warte = (w, ms) => new Promise((ok) => {
  if (w.fertig || ms <= 0) return ok(undefined);
  const fertig = () => {
    clearTimeout(uhr);
    ab();
    ok(undefined);
  };
  const uhr = setTimeout(fertig, ms);
  const ab = w.bei(fertig);
});
/** Ruft fn nach ms auf, beim Überspringen sofort (einmal). @param {Lauf} w @param {number} ms @param {() => void} fn */
function plane(w, ms, fn) {
  if (w.fertig) return fn();
  let getan = false;
  const los = () => {
    if (getan) return;
    getan = true;
    clearTimeout(uhr);
    ab();
    fn();
  };
  const uhr = setTimeout(los, ms);
  const ab = w.bei(los);
}

/** Eigenschaften, die am Ende einer Animation ins Style geschrieben werden (die Endlage bleibt ohne haltende Animation). */
const ENDE = ["transform", "opacity", "backgroundColor"];
/**
 * Eine Web-Animation, die beim Überspringen ans Ende springt; die Endlage steht danach im Style. Ohne Animation (wenig
 * Bewegung) steht sie sofort da. @param {Lauf} w @param {HTMLElement} el @param {Keyframe[]} kf @param {KeyframeAnimationOptions} [opt]
 * @returns {Promise<void>}
 */
function fl(w, el, kf, opt = {}) {
  const letzte = /** @type {Record<string, any>} */ (kf[kf.length - 1]);
  const schreibe = () => {
    for (const k of ENDE) if (k in letzte) /** @type {any} */ (el.style)[k] = String(letzte[k]);
  };
  if (w.fertig || typeof el.animate !== "function" || wenigBewegung() || (Number(opt.duration) || 0) <= 0) {
    schreibe();
    return Promise.resolve();
  }
  const a = el.animate(kf, { fill: "both", ...opt });
  let fertig = false;
  const abschluss = () => {
    if (fertig) return;
    fertig = true;
    ab();
    schreibe();
    try {
      a.cancel();
    } catch {
      // schon weg
    }
  };
  const ab = w.bei(() => {
    try {
      a.finish();
    } catch {
      // schon fertig
    }
    abschluss();
  });
  return a.finished.then(abschluss, abschluss).then(() => undefined);
}

/** Welche Stufe das Bild gerade zeigt (null: noch keine Aufgabe gestellt). @type {string | null} */
let bildStufe = null;

// --- Plätze (rem im Feld 192 × 108; die Breite ist höchstens 192) -----------------------------------------------
const BODEN = 100;
const L = {
  W: 192, matL: 36, matT: 24, matB: 80, matH: 73.4,
  tafelL: 147, tafelT: 29, tafelB: 40, stapelT: 46.6,
  timoX: 20, tierR: 183,
};
let M = masse(L.matB, L.matH);

/** @param {HTMLElement} el @param {number} x @param {number} y @param {number} [b] @param {number} [h] */
function setze(el, x, y, b, h) {
  el.style.left = `${x.toFixed(2)}rem`;
  el.style.top = `${y.toFixed(2)}rem`;
  if (b !== undefined) el.style.width = `${b.toFixed(2)}rem`;
  if (h !== undefined) el.style.height = `${h.toFixed(2)}rem`;
}

/** Die Markise: gestreifte Bahn über dem Stand, unten Bögen. @param {number} W */
function zeichneMarkise(W) {
  const n = Math.ceil(W / 8);
  const streifen = Array.from({ length: n }, (_, i) =>
    `<path d="M${i * 8} 0 H${i * 8 + 8} V21.4 Q${i * 8 + 4} 25.6 ${i * 8} 21.4 Z" fill="${i % 2 ? "#F6EBD0" : "#D98C5F"}" stroke="#3B2A6B" stroke-width="0.4" stroke-linejoin="round"/>`).join("");
  markiseEl.innerHTML = `<svg viewBox="0 0 ${W} 26" preserveAspectRatio="none" aria-hidden="true">${streifen}</svg>`;
}

/** Setzt alle Plätze nach der Bildbreite; baut die Kette neu, wenn sich ihre Maße ändern. */
function layout() {
  const W = Math.min(innerWidth / remPx(), 192);
  const links = 36;
  const rechts = 52;
  const matB = Math.min(W - links - rechts, 90);
  const matL = links + (W - links - rechts - matB) / 2;
  Object.assign(L, { W, matB, matL, tafelL: W - 49, tierR: W - 17, timoX: matL - 14.5 });
  const neu = masse(matB, L.matH);
  const geaendert = Math.abs(neu.schritt - M.schritt) > 0.01 || Math.abs(neu.breite - M.breite) > 0.01;
  M = neu;
  zeichneMarkise(W);
  setze(tresenEl, matL - 3.2, L.matT - 3.2, matB + 6.4, 108 - (L.matT - 3.2));
  setze(matteEl, matL, L.matT, matB, L.matH);
  const y0 = L.matT + M.y0;
  setze(spuleEl, matL - 9.5, y0 - 5.5, 11, 11);
  spuleEl.innerHTML = SPULE;
  setze(tafelEl, L.tafelL, L.tafelT, L.tafelB, 15.6);
  if (geaendert || !keteEl) baueKette();
  platziereTier();
  platziereTimo();
  plazierePole();
}

/** Spule: Holzrolle mit goldener Kette, Kurbel; auf einem Ständer bis zum Boden. */
const SPULE = `<svg viewBox="0 0 110 110"><g stroke="#3B2A6B" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
  <g id="spule-dreh" style="transform-origin: 55px 55px">
    <circle cx="55" cy="55" r="50" fill="#C99A5B"/>
    <circle cx="55" cy="55" r="36" fill="#D9A520"/>
    <circle cx="55" cy="55" r="22" fill="#E3BC82"/>
    <circle cx="55" cy="55" r="7" fill="#8A5F33"/>
    <path d="M55 20 V35 M55 75 V90 M20 55 H35 M75 55 H90" stroke="#8A5F33" stroke-width="4" fill="none"/>
    <path d="M55 55 L88 38" stroke="#8A5F33" stroke-width="7" fill="none"/>
    <circle cx="90" cy="37" r="7" fill="#8A5F33"/>
  </g></g></svg>`;
/** Ständer der Spule (Holzpfosten bis zum Boden), in der Ebene hinter allem. */
const pfahl = document.createElement("div");
pfahl.style.cssText = "position:absolute;background:#8A5F33;border:var(--ls-kontur) solid var(--ls-tinte);border-radius:0.8rem 0.8rem 0 0;box-sizing:border-box;z-index:0";
vorn.insertBefore(pfahl, spuleEl);
function plazierePole() {
  const y0 = L.matT + M.y0;
  setze(pfahl, L.matL - 4.8, y0 + 2, 2.6, BODEN - (y0 + 2));
}

// --- Kette: 100 goldene Perlen auf der Matte ---------------------------------------------------------------------
/** @type {HTMLElement | null} */
let keteEl = null;
/** @type {HTMLElement[]} */
let perlen = [];
/** @type {HTMLElement[]} */
let treffer = [];
/** Schnurstücke: Eintrag i verbindet Perle i mit Perle i + 1 (0: Spule bis Perle 1, 100: Endstück). @type {SVGGElement[]} */
let schnuere = [];
/** @type {HTMLElement | null} */
let ringEl = null;
/** @type {HTMLElement | null} */
let kursorEl = null;
let kursorBei = 0;
/** Perle p als Mitte in rem im Feld. @param {number} p */
const perleAbs = (p) => {
  const o = perleOrt(p, M);
  return { x: L.matL + o.x, y: L.matT + o.y };
};

/**
 * Pfad des Schnurstücks i und, am Zeilenende, die Lage des Knotens (rem auf der Matte). Jede Zeile läuft von links nach
 * rechts; am Zeilenende geht der Faden über den Knoten rechts im Spalt zwischen den Zeilen schräg zurück und kommt von links
 * an den Anfang der nächsten Zeile.
 * @param {number} i
 */
function schnurStueck(i) {
  if (i === 0) {
    const o = perleOrt(1, M);
    return { d: `M-4.2 ${o.y} H${o.x}`, knoten: null };
  }
  if (i >= PERLEN) {
    const o = perleOrt(PERLEN, M);
    const xe = o.x + 3.4;
    return { d: `M${o.x} ${o.y} H${xe}`, knoten: { x: xe, y: o.y } };
  }
  const a = perleOrt(i, M);
  const b = perleOrt(i + 1, M);
  if (i % 10 !== 0) return { d: `M${a.x} ${a.y} H${b.x}`, knoten: null };
  const xr = a.x + M.d / 2 + 1.8; // der Knoten rechts hinter der letzten Perle
  const xl = b.x - M.d / 2 - 1.8; // der Faden kommt links vor der ersten Perle an
  const lane = (a.y + b.y) / 2;
  return {
    d: `M${a.x} ${a.y} C${xr} ${a.y} ${xr} ${lane - 0.4} ${xr - 1} ${lane - 0.1} L${xl + 1} ${lane + 0.1} C${xl} ${lane + 0.4} ${xl} ${b.y} ${b.x} ${b.y}`,
    knoten: { x: xr - 0.4, y: lane - 0.3 },
  };
}

/** @param {string} tag @param {string} [klasse] @param {HTMLElement} [eltern] */
function neu(tag, klasse = "", eltern) {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  eltern?.append(e);
  return e;
}

/** Baut die Kette aus 100 Perlen mit Schnur, Knoten und Trefferflächen neu auf. */
function baueKette() {
  keteEl?.remove();
  keteEl = neu("div", "kette", ebene);
  setze(keteEl, L.matL, L.matT, L.matB, L.matH);
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("class", "schnur");
  svg.setAttribute("viewBox", `0 0 ${L.matB} ${L.matH}`);
  svg.setAttribute("aria-hidden", "true");
  schnuere = [];
  for (let i = 0; i <= PERLEN; i++) {
    const g = /** @type {SVGGElement} */ (document.createElementNS(svgNS, "g"));
    g.style.transition = "opacity 0.2s";
    const s = schnurStueck(i);
    const pf = document.createElementNS(svgNS, "path");
    pf.setAttribute("d", s.d);
    g.append(pf);
    if (s.knoten) {
      const k = s.knoten;
      const fleck = document.createElementNS(svgNS, "circle");
      fleck.setAttribute("class", "knoten-fleck");
      fleck.setAttribute("cx", String(k.x));
      fleck.setAttribute("cy", String(k.y));
      fleck.setAttribute("r", "1.45");
      const rille = document.createElementNS(svgNS, "path");
      rille.setAttribute("class", "knoten-rille");
      rille.setAttribute("d", `M${k.x - 0.8} ${k.y - 1} L${k.x + 0.8} ${k.y + 1} M${k.x + 0.8} ${k.y - 1} L${k.x - 0.8} ${k.y + 1}`);
      g.append(fleck, rille);
    }
    svg.append(g);
    schnuere.push(g);
  }
  keteEl.append(svg);
  perlen = [/** @type {any} */ (null)];
  treffer = [/** @type {any} */ (null)];
  const d = M.d;
  for (let p = 1; p <= PERLEN; p++) {
    const o = perleOrt(p, M);
    const pe = neu("div", "perle", keteEl);
    setze(pe, o.x - d / 2, o.y - d / 2, d, d);
    perlen.push(pe);
  }
  for (let p = 1; p <= PERLEN; p++) {
    const t = trefferFlaeche(p, M);
    const h = neu("div", "treffer", keteEl);
    h.id = `perle-${p}`;
    h.dataset.p = String(p);
    h.setAttribute("role", "button");
    h.setAttribute("aria-label", `Perle ${p}`);
    setze(h, t.links, t.oben, t.breite, t.hoehe);
    h.style.setProperty("--px", `${t.perleX}rem`);
    h.style.setProperty("--py", `${t.perleY}rem`);
    treffer.push(h);
  }
  ringEl = neu("div", "ring", keteEl);
  ringEl.style.width = ringEl.style.height = `${d * 1.16}rem`;
  kursorEl = neu("div", "ring", keteEl);
  kursorEl.style.width = kursorEl.style.height = `${d * 1.16}rem`;
  keteEl.addEventListener("focusin", (e) => {
    const t = /** @type {HTMLElement | null} */ ((/** @type {Element} */ (e.target)).closest?.(".treffer"));
    if (!t || !perleHandler) return;
    kursorBei = Number(t.dataset.p);
    legeRing(kursorEl, kursorBei);
    kursorEl?.classList.add("cursor");
  });
  keteEl.addEventListener("pointerdown", (e) => {
    const t = /** @type {HTMLElement | null} */ ((/** @type {Element} */ (e.target)).closest?.(".treffer"));
    if (!t) return;
    // Ein Tipp, der eine laufende Wirkung überspringt, ist nur das: kein neuer Schnitt (Regeln §1).
    const w = aktuell;
    if (w?.wirkung && (!w.fertig || performance.now() - w.fertigAm < 80)) {
      w.skip();
      return;
    }
    beiPerle(Number(t.dataset.p));
  });
  stelleVerhuellt(bildStufe === "kopf");
}

/** Der Ring (Sonnenring) auf Perle p oder weg. @param {HTMLElement | null} ring @param {number | null} p */
function legeRing(ring, p) {
  if (!ring) return;
  if (p === null) return void ring.classList.remove("an", "cursor");
  const o = perleOrt(p, M);
  const r = M.d * 1.16;
  ring.style.left = `${(o.x - r / 2).toFixed(2)}rem`;
  ring.style.top = `${(o.y - r / 2).toFixed(2)}rem`;
  ring.classList.add("an");
}
/** Ring an einem Knoten (nach Perle 10 · k), für die Einführung. @param {number | null} k */
function legeRingKnoten(k) {
  if (!ringEl) return;
  if (k === null) return void ringEl.classList.remove("an");
  const s = schnurStueck(10 * k).knoten;
  if (!s) return;
  const r = 4.2;
  ringEl.style.width = ringEl.style.height = `${r}rem`;
  ringEl.style.left = `${(s.x - r / 2).toFixed(2)}rem`;
  ringEl.style.top = `${(s.y - r / 2).toFixed(2)}rem`;
  ringEl.classList.add("an");
}
const ringGroesse = () => {
  if (ringEl) ringEl.style.width = ringEl.style.height = `${M.d * 1.16}rem`;
};

/** Mit Tuch bedeckt (Stufe kopf): die Perlen sind nur Buckel, die Knoten schauen heraus. @param {boolean} an */
function stelleVerhuellt(an) {
  for (let p = 1; p <= PERLEN; p++) perlen[p]?.classList.toggle("verhuellt", an);
}

/** Alles an der Kette in den Ruhezustand: Perlen an ihrem Platz, Schnur da, keine Ringe und Umrisse. */
function ruheKette() {
  for (let p = 1; p <= PERLEN; p++) {
    const s = perlen[p].style;
    s.transform = s.opacity = s.backgroundColor = "";
    perlen[p].getAnimations().forEach((a) => a.cancel());
  }
  for (const g of schnuere) g.style.opacity = "";
  legeRing(ringEl, null);
  ringGroesse();
  legeRing(kursorEl, null);
  for (const t of treffer) t?.classList.remove("markiert");
  keteEl?.querySelectorAll(".umriss").forEach((u) => u.remove());
}

/**
 * Stabumrisse (Hilfe Stufe 1): die Perlen der Stäbe `bis` bekommen weiße Umrisse, je Stab und Zeile ein Streifen.
 * @param {number} bis Stäbe 1 … bis @param {number} n
 */
function legeUmrisse(bis, n) {
  keteEl?.querySelectorAll(".umriss").forEach((u) => u.remove());
  for (let s = 0; s < bis; s++) {
    let von = s * n + 1;
    const ende = (s + 1) * n;
    while (von <= ende) {
      const zeile = Math.floor((von - 1) / 10);
      const bisP = Math.min(ende, (zeile + 1) * 10);
      const a = perleOrt(von, M);
      const b = perleOrt(bisP, M);
      const x1 = Math.min(a.x, b.x) - M.d / 2 - 0.55;
      const x2 = Math.max(a.x, b.x) + M.d / 2 + 0.55;
      const u = neu("div", "umriss", keteEl ?? undefined);
      setze(u, x1, a.y - M.d / 2 - 0.6, x2 - x1, M.d + 1.2);
      requestAnimationFrame(() => u.classList.add("an"));
      von = bisP + 1;
    }
  }
}

// =====================================================================================================
// WIRKUNG: Tier, Timo, Tafel, Stäbe; Schnitt, Kette um den Hals, Rücklauf, Freude, Szenen
// =====================================================================================================

// --- Timo --------------------------------------------------------------------------------------------------------
timoKoerper.innerHTML = Runde.zeichne("timo", { haltung: "stehen", ansicht: "profil", blick: "rechts" });
const timo = Runde.steuere(timoKoerper.querySelector("svg"), { tempo: 0.7 });
/** @param {string} h @param {number} [ms] */
const timoHaltung = (h, ms = 200) => Promise.resolve(timo.haltung(h, { ms })).catch(() => undefined);
function platziereTimo() {
  setze(timoEl, L.timoX - 21.7, BODEN - 34.5, 43.4, 38);
  setze(schattenEl, L.timoX - 9, BODEN - 1.2, 18, 2.2);
}

// --- Tier --------------------------------------------------------------------------------------------------------
/** Welches Tier steht am Stand (null: keins). @type {string | null} */
let tierId = null;
function platziereTier() {
  const t = tierId ? ZOOTIERE[tierId] : null;
  if (!t) return;
  setze(tierEl, L.tierR - t.breite, BODEN - t.hoehe, t.breite, t.hoehe);
  setze(tierSchatten, L.tierR - t.breite * 0.92, BODEN - 1.2, t.breite * 0.84, 2.2);
}
/** Mitte des Halses im Feld (rem). @param {string} id */
function halsOrt(id) {
  const t = ZOOTIERE[id];
  return { x: L.tierR - t.breite + t.hals[0], y: BODEN - t.hoehe + t.hals[1] };
}

/**
 * Das nächste Tier kommt an den Tresen: das alte geht nach rechts hinaus, das neue kommt von rechts herein.
 * @param {Lauf} w @param {string} id
 */
async function kommtTier(w, id) {
  const hinaus = px(L.W - L.tierR + 60);
  if (tierId) {
    const weg = [{ transform: "translateX(0px)" }, { transform: `translateX(${hinaus}px)` }];
    await Promise.all([
      fl(w, tierEl, weg, { duration: 360, easing: "ease-in" }),
      fl(w, tierSchatten, weg, { duration: 360, easing: "ease-in" }),
    ]);
  }
  tierId = id;
  loeseHalskette();
  tierKoerper.innerHTML = ZOOTIERE[id].svg;
  tierKoerper.style.transform = "";
  platziereTier();
  const hin = [
    { transform: `translateX(${hinaus}px)` },
    { transform: `translateX(${hinaus * 0.5}px) translateY(-0.9rem)`, offset: 0.5 },
    { transform: "translateX(0px)" },
  ];
  await Promise.all([
    fl(w, tierEl, hin, { duration: 520, easing: "cubic-bezier(0.25, 0.8, 0.35, 1)" }),
    fl(w, tierSchatten, [hin[0], hin[2]], { duration: 520, easing: "cubic-bezier(0.25, 0.8, 0.35, 1)" }),
  ]);
}
/** Das Tier steht sofort da (ohne Gang). @param {string} id */
function stelleTier(id) {
  tierId = id;
  loeseHalskette();
  tierKoerper.innerHTML = ZOOTIERE[id].svg;
  tierKoerper.style.transform = "";
  tierEl.style.transform = tierSchatten.style.transform = "";
  platziereTier();
}

// --- Tafel und Stäbe ---------------------------------------------------------------------------------------------
/** Die Bestellung an der Tafel; mit `ergebnis` bleibt „= 42“ stehen. @param {number} a @param {number} n @param {number | null} [ergebnis] */
function zeigeTafel(a, n, ergebnis = null) {
  tAEl.textContent = String(a);
  const zeichen = `${a} · ${n}${ergebnis === null ? "" : ` = ${ergebnis}`}`.length;
  tafelEl.style.fontSize = `${Math.min(9, 36 / (zeichen * 0.62)).toFixed(2)}rem`;
  tBEl.textContent = ergebnis === null ? String(n) : `${n} = ${ergebnis}`;
  tafelEl.classList.remove("leer");
}
/** Die Tafel ist leer (während einer Szene). */
const leereTafel = () => tafelEl.classList.add("leer");

/**
 * Maße des Stapels aus `reihen` Stäben zu je n Perlen: bis fünf Stäbe untereinander, darüber in zwei Spalten, damit er
 * nicht bis zum Tier herunterreicht. Die Perlengröße `ds` richtet sich nach der Breite. @param {number} reihen @param {number} n
 */
function stapelMasse(reihen, n) {
  const spalten = reihen > 5 ? 2 : 1;
  const zeilen = Math.ceil(Math.max(1, reihen) / spalten);
  const pad = 1.5;
  const luft = 1.6;
  const ds = Math.min(2, (37 - 2 * pad - (spalten - 1) * luft) / (spalten * stabLaenge(n)));
  const H = STAB_HOEHE * ds;
  const pitch = H + 0.7;
  const stabB = stabLaenge(n) * ds;
  const b = spalten * stabB + (spalten - 1) * luft + 2 * pad;
  const h = zeilen * pitch - 0.7 + 2 * pad;
  return { ds, H, pitch, pad, stabB, luft, spalten, zeilen, b, h, links: L.tafelL + (L.tafelB - b) / 2, oben: L.stapelT };
}
/** Links und oben von Stab s im Stapel (rem im Stapel). @param {ReturnType<typeof stapelMasse>} m @param {number} s */
function stabEcke(m, s) {
  return { x: m.pad + (s % m.spalten) * (m.stabB + m.luft), y: m.pad + Math.floor(s / m.spalten) * m.pitch };
}
let stapelN = 0;
let stapelReihen = 0;
/** Ein Stab im Stapel, Reihe s. @param {number} s @param {number} n @param {boolean} geist */
function legeStab(s, n, geist) {
  const m = stapelMasse(stapelReihen, n);
  const e = stabEcke(m, s);
  const st = neu("ls-perlenstab", geist ? "geist" : "stab");
  st.setAttribute("wert", String(n));
  stapelEl.append(st);
  st.style.cssText = `left:${e.x.toFixed(2)}rem;top:${e.y.toFixed(2)}rem;height:${m.H.toFixed(2)}rem`;
  if (geist) st.style.opacity = "0.5";
  st.dataset.reihe = String(s);
  return st;
}
/**
 * Baut den Stapel für `reihen` Stäbe zu je n Perlen; `geister` Stäbe der Bestellung stehen blass darin.
 * @param {number} reihen @param {number} n @param {number} geister
 */
function stapelBauen(reihen, n, geister) {
  stapelEl.getAnimations().forEach((a) => a.cancel());
  stapelEl.replaceChildren();
  stapelN = n;
  stapelReihen = reihen;
  const m = stapelMasse(reihen, n);
  setze(stapelEl, m.links, m.oben, m.b, m.h);
  for (let s = 0; s < geister; s++) legeStab(s, n, true);
  stapelEl.classList.toggle("da", geister > 0);
  stapelEl.style.opacity = "";
  stapelEl.style.transform = "";
}
/** Mitte von Perle j im Stab s des Stapels (rem im Feld). @param {number} s @param {number} j @param {number} n */
function stabPerle(s, j, n) {
  const m = stapelMasse(stapelReihen, n);
  const e = stabEcke(m, s);
  const geo = /** @type {NonNullable<ReturnType<typeof perlenstab>>} */ (perlenstab(n));
  return { x: m.links + e.x + geo.perlen[j] * m.ds, y: m.oben + e.y + m.H / 2 };
}

// --- Kette um den Hals: das abgeschnittene Stück selbst -----------------------------------------------------------
// Die Stäbe in der Farbe der Reihe (und lose Perlen) bilden ein Bündel; es entsteht bei Timo, wandert an den Hals des
// Tiers und hängt dort an einer Schnur. Das Bündel ist die Halskette, es gibt keine zweite Darstellung des Ergebnisses.
const BUENDEL_SPALT = 0.5; // zwischen zwei Spalten, in Perlendurchmessern
const BUENDEL_ZEILE = 0.35; // zwischen zwei Stäben untereinander, in Perlendurchmessern

/** Die Schnur um den Hals: halbe Breite und Höhe der Ellipse (rem). @param {string} id */
function ringMasse(id) {
  const rx = ZOOTIERE[id].halsBreite * 0.6 + 0.8;
  return { rx, ry: rx * 0.5 };
}

/**
 * Maße des Bündels aus g Stäben zu je n Perlen und r losen Perlen: so groß wie möglich (höchstens 2 rem je Perle), bis
 * zu vier Stäbe nebeneinander, es hängt unter der Schnur und reicht nicht unter den Boden. `top` ist der Abstand der
 * Oberkante von der Mitte des Halses. @param {number} g @param {number} r @param {number} n @param {string} id @param {number} tief
 */
function buendelMasse(g, r, n, id, tief) {
  const t = ZOOTIERE[id];
  const { ry } = ringMasse(id);
  const halsY = BODEN - t.hoehe + t.hals[1];
  const top = ry + 0.3;
  const stuecke = g + (r ? 1 : 0);
  const lu = stabLaenge(n);
  const maxH = Math.max(3.5, Math.min(24, BODEN + 5 - halsY - top - tief));
  let best = { c: 1, ds: 0, rows: 1, wu: lu, hu: STAB_HOEHE };
  for (let c = 1; c <= Math.min(4, Math.max(1, stuecke)); c++) {
    const rows = Math.ceil(Math.max(1, stuecke) / c);
    const wu = c * lu + (c - 1) * BUENDEL_SPALT;
    const hu = rows * STAB_HOEHE + (rows - 1) * BUENDEL_ZEILE;
    const ds = Math.min(2, 22 / wu, maxH / hu);
    if (ds > best.ds + 1e-6) best = { c, ds, rows, wu, hu };
  }
  const ds = best.ds;
  return {
    ds, top, g, r, n,
    c: best.c,
    w: best.wu * ds,
    h: best.hu * ds,
    H: STAB_HOEHE * ds,
    /** Links und oben von Stück s im Bündel (rem im Bündel). @param {number} s */
    ecke: (/** @type {number} */ s) => ({
      x: (s % best.c) * (lu + BUENDEL_SPALT) * ds,
      y: Math.floor(s / best.c) * (STAB_HOEHE + BUENDEL_ZEILE) * ds,
    }),
  };
}
/** @typedef {ReturnType<typeof buendelMasse>} Buendel */

/**
 * Mitte von Perle i des abgeschnittenen Stücks im Bündel, wenn dessen Schnur-Mitte bei `o` liegt (rem im Feld).
 * @param {Buendel} m @param {{ x: number, y: number }} o @param {number} i 1 … p
 */
function buendelPerle(m, o, i) {
  const st = Math.floor((i - 1) / m.n);
  const lose = st >= m.g;
  const j = lose ? i - 1 - m.g * m.n : (i - 1) % m.n;
  const geo = /** @type {NonNullable<ReturnType<typeof perlenstab>>} */ (perlenstab(lose ? m.r : m.n));
  const e = m.ecke(st);
  return { x: o.x - m.w / 2 + e.x + geo.perlen[j] * m.ds, y: o.y + m.top + e.y + m.H / 2 };
}

/** @type {HTMLElement | null} */
let buendelEl = null;
/** Baut die Schnur (leer an Stäben) auf; die Schnur blendet beim Hinüberreichen ein. @param {"richtig" | "zuLang" | "zuKurz"} art @param {string} id @param {Buendel} m */
function bauHalskette(art, id, m) {
  const { rx: rx0, ry: ry0 } = ringMasse(id);
  const rx = art === "zuLang" ? rx0 * 1.6 : rx0;
  const ry = art === "zuLang" ? ry0 * 1.6 : ry0;
  const luecke = art === "zuKurz" ? [-0.35 * Math.PI, -0.05 * Math.PI] : null;
  const punkt = (/** @type {number} */ aw) => `${(Math.cos(aw) * rx).toFixed(2)} ${(Math.sin(aw) * ry).toFixed(2)}`;
  let schnur;
  if (luecke) {
    // Offene Schnur: dort, wo das Schloss sein müsste, steht gestrichelt die Lücke eines Stabs.
    schnur = `<path d="M${punkt(luecke[1])} A${rx.toFixed(2)} ${ry.toFixed(2)} 0 1 1 ${punkt(luecke[0])}" fill="none" stroke="#8A6A3B" stroke-width="0.5" stroke-linecap="round"/>`
      + `<path d="M${punkt(luecke[0])} L${punkt(luecke[1])}" stroke="#3B2A6B" stroke-width="0.4" stroke-dasharray="0.7 0.7" fill="none"/>`;
  } else {
    schnur = `<ellipse cx="0" cy="0" rx="${rx.toFixed(2)}" ry="${ry.toFixed(2)}" fill="none" stroke="#8A6A3B" stroke-width="0.5"/>`
      + `<g transform="translate(0 ${ry.toFixed(2)})"><rect x="-1.1" y="-0.9" width="2.2" height="1.8" rx="0.5" fill="#E3BC82" stroke="#3B2A6B" stroke-width="0.32"/><circle cx="0" cy="0" r="0.32" fill="#3B2A6B"/></g>`;
  }
  halskette.innerHTML = `<div class="hs" style="opacity:0"><svg viewBox="-15 -10 30 20" aria-hidden="true">${schnur}</svg></div><div class="buendel"></div>`;
  halskette.style.cssText = "position:absolute;left:-15rem;top:-10rem;width:30rem;height:20rem;opacity:1;z-index:5";
  buendelEl = /** @type {HTMLElement} */ (halskette.querySelector(".buendel"));
  buendelEl.style.cssText = `left:${(15 - m.w / 2).toFixed(2)}rem;top:${(10 + m.top).toFixed(2)}rem;width:${m.w.toFixed(2)}rem;height:${m.h.toFixed(2)}rem`;
  ebene.append(halskette);
}
/** Stab s des Bündels (Farbe der Reihe) erscheint. @param {Buendel} m @param {number} s */
function legeBuendelStab(m, s) {
  const e = m.ecke(s);
  const st = neu("ls-perlenstab", "stab");
  st.setAttribute("wert", String(m.n));
  buendelEl?.append(st);
  st.style.cssText = `left:${e.x.toFixed(2)}rem;top:${e.y.toFixed(2)}rem;height:${m.H.toFixed(2)}rem`;
  return st;
}
/** Die losen goldenen Perlen (zu lang) erscheinen im Bündel. @param {Buendel} m */
function legeBuendelLose(m) {
  const geo = /** @type {NonNullable<ReturnType<typeof perlenstab>>} */ (perlenstab(m.r));
  const e = m.ecke(m.g);
  for (let j = 0; j < m.r; j++) {
    const le = neu("div", "lose", buendelEl ?? undefined);
    const d = m.ds * 0.92;
    le.style.cssText = `left:${(e.x + geo.perlen[j] * m.ds - d / 2).toFixed(2)}rem;top:${(e.y + m.H / 2 - d / 2).toFixed(2)}rem;width:${d.toFixed(2)}rem;height:${d.toFixed(2)}rem`;
  }
}
/** Die Halskette hängt am Hals des Tiers und geht mit seinen Bewegungen mit. @param {string} id @param {number} [tiefer] */
function haengeAnTier(id, tiefer = 0) {
  const t = ZOOTIERE[id];
  halskette.style.transform = "none";
  halskette.style.left = `${(t.hals[0] - 15).toFixed(2)}rem`;
  halskette.style.top = `${(t.hals[1] + tiefer - 10).toFixed(2)}rem`;
  tierKoerper.append(halskette);
}
/** Die Halskette ist weg (vor dem Wechsel des Tiers, nach dem Rücklauf). */
function loeseHalskette() {
  halskette.getAnimations().forEach((x) => x.cancel());
  halskette.replaceChildren();
  halskette.style.cssText = "position:absolute;left:-15rem;top:-10rem;width:30rem;height:20rem;opacity:0;z-index:5";
  buendelEl = null;
  ebene.append(halskette);
}

/** Freude des Tiers nach einer richtigen Kette (Idee §7). @param {Lauf} w @param {string} art */
function freudeTier(w, art) {
  if (art === "stolzieren") {
    klang.schnapp();
    return fl(w, tierKoerper, [
      { transform: "none" },
      { transform: "translateY(-1.4rem) rotate(-3deg)", offset: 0.25 },
      { transform: "translateY(0)", offset: 0.5 },
      { transform: "translateY(-0.9rem) rotate(2deg)", offset: 0.75 },
      { transform: "none" },
    ], { duration: 560, easing: "ease-in-out" });
  }
  if (art === "drehen") {
    return fl(w, tierKoerper, [
      { transform: "scaleX(1)" },
      { transform: "scaleX(0.04) translateY(-1rem)", offset: 0.4 },
      { transform: "scaleX(1)" },
    ], { duration: 500, easing: "ease-in-out" });
  }
  return fl(w, tierKoerper, [
    { transform: "none" },
    { transform: "translateY(-4.2rem) scaleY(1.04)", offset: 0.22 },
    { transform: "translateY(0) scaleY(0.9)", offset: 0.44 },
    { transform: "translateY(-3rem)", offset: 0.7 },
    { transform: "translateY(0) scaleY(0.94)", offset: 0.88 },
    { transform: "none" },
  ], { duration: 720, easing: "ease-in-out" });
}

/** Wie lange die Kette bei einem Schnitt, der nicht passt, am Tier hängt, bevor sie zurückläuft. */
const HAENGT_MS = 1500;
let vorigeFreude = /** @type {string | null} */ (null);
let seitWitz = 0;

/** Die Schere: offen und zu (zwei Lagen, `wirkungSchnitt` blendet um). */
const SCHERE = `<svg viewBox="0 0 120 120"><g stroke="#3B2A6B" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
  <g class="offen"><path d="M22 14 L62 62 L72 52 Z" fill="#DCE3EA"/><path d="M98 14 L58 62 L48 52 Z" fill="#C5CFDA"/>
    <circle cx="26" cy="100" r="13" fill="#F07C1E"/><circle cx="94" cy="100" r="13" fill="#F07C1E"/><path d="M33 90 L60 62 M87 90 L60 62" fill="none"/></g>
  <g class="zu" style="opacity:0"><path d="M58 12 L66 70 L56 70 Z" fill="#DCE3EA"/><path d="M62 12 L64 70 L54 70 Z" fill="#C5CFDA"/>
    <circle cx="40" cy="100" r="13" fill="#F07C1E"/><circle cx="80" cy="100" r="13" fill="#F07C1E"/><path d="M44 90 L60 68 M76 90 L60 68" fill="none"/></g>
  <circle cx="60" cy="64" r="4" fill="#8A5F33"/></g></svg>`;

/**
 * Die Wirkung eines Schnitts hinter Perle p bei a · n (Idee §4): Schnipp, das Stück springt hoch und rastet bei Timo zu
 * einem Bündel aus Stäben zusammen (je Stab ein Klick); Timo reicht es dem Tier hinüber, es hängt am Hals: Das Stück ist die
 * Halskette. Passt es, schnappt das Schloss, das Tier freut sich. Sonst bleiben Perlen übrig bzw. fehlt ein Stab, die Kette
 * rutscht oder erreicht sich nicht, und die Perlen laufen zurück. Am Ende ist die Kette wieder ganz.
 * @param {Lauf} w @param {{ a: number, n: number, p: number, freude?: boolean }} o
 */
async function wirkungSchnitt(w, { a, n, p, freude = true }) {
  const s = schnitt(p, a, n);
  const g = s.staebe;
  const r = s.rest;
  const richtig = s.art === "richtig";
  const id = tierId ?? tierFuer(s.c);
  const col = LERNFARBE.perle[/** @type {keyof typeof LERNFARBE.perle} */ (n)] ?? "#D9A520";
  const gold = LERNFARBE.perle[10];
  const rem = remPx();
  legeRing(ringEl, null);
  legeRing(kursorEl, null);
  keteEl?.querySelectorAll(".umriss").forEach((u) => u.remove());
  const verwendetWitz = richtig && freude ? witz(id, seitWitz) : null;
  if (richtig && freude) seitWitz = verwendetWitz ? 0 : seitWitz + 1;

  // 0 · Schnipp: die Schere schnappt hinter Perle p zu, die Schnur des Stücks verschwindet
  klang.schnipp();
  const ort = schnittOrt(p, M);
  const schere = neu("div", "schere", keteEl ?? undefined);
  schere.style.left = `${ort.x}rem`;
  schere.style.top = `${ort.y}rem`;
  schere.innerHTML = SCHERE;
  const blitz = neu("div", "blitz", keteEl ?? undefined);
  blitz.style.left = `${ort.x}rem`;
  blitz.style.top = `${ort.y}rem`;
  fl(w, schere, [
    { opacity: 0, transform: "translateY(-2rem) rotate(-14deg)" },
    { opacity: 1, transform: "translateY(0) rotate(0deg)", offset: 0.35 },
    { opacity: 1, transform: "translateY(0) rotate(0deg)", offset: 0.75 },
    { opacity: 0, transform: "translateY(-1rem) rotate(6deg)" },
  ], { duration: 460, easing: "ease-out" }).then(() => schere.remove());
  plane(w, 150, () => {
    schere.querySelector(".zu")?.setAttribute("style", "opacity:1");
    schere.querySelector(".offen")?.setAttribute("style", "opacity:0");
  });
  fl(w, blitz, [{ opacity: 0, transform: "scale(0.3)" }, { opacity: 1, transform: "scale(1.1)", offset: 0.4 }, { opacity: 0, transform: "scale(1.5)" }], { duration: 300, delay: 120 }).then(() => blitz.remove());
  for (let i = 0; i < p; i++) schnuere[i].style.opacity = "0";
  for (let i = 1; i <= p; i++) perlen[i].classList.remove("verhuellt"); // unter dem Tuch hebt sich das Stück hervor

  // Das Bündel entsteht über Timo, er hält es hoch.
  const tief = s.art === "zuLang" ? ZOOTIERE[id].hoehe * 0.2 : 0;
  const m = buendelMasse(g, r, n, id, tief);
  const start = { x: L.timoX + 1.5, y: 62 - m.h - m.top };
  bauHalskette(s.art, id, m);
  halskette.style.transform = `translate(${px(start.x)}px, ${px(start.y)}px)`;
  timoHaltung("tragen", 160);
  const klick = klickZeiten(g, 800);
  const LAND0 = 480;
  const land = klick.map((t) => LAND0 + t);
  const ende = (g ? land[g - 1] : LAND0) + (r ? 140 : 0);

  // 1 · Springen und Zusammenrasten: Perle i fliegt an ihren Platz im Bündel und wird farbig
  const sk = m.ds / M.d;
  for (let i = 1; i <= p; i++) {
    const st = Math.floor((i - 1) / n);
    const j = (i - 1) % n;
    const von = perleAbs(i);
    const ziel = buendelPerle(m, start, i);
    const dx = (ziel.x - von.x) * rem;
    const dy = (ziel.y - von.y) * rem;
    const lose = st >= g;
    const landen = lose ? ende + 60 : land[st];
    const t1 = 60 + (i / p) * 160 + 160; // oben angekommen
    const t2 = Math.max(landen - 380 + j * 9, t1 + 20); // Abflug
    const t3 = t2 + 200; // Scheitel des Bogens
    const dauer = Math.max(landen + 20, t3 + 100);
    const hoch = `translate(0px, ${(-2.6 * rem).toFixed(1)}px)`;
    const off = (/** @type {number} */ t) => Math.min(1, t / dauer);
    perlen[i].style.zIndex = "3";
    fl(w, perlen[i], [
      { transform: "none", backgroundColor: gold, offset: 0 },
      { transform: hoch, backgroundColor: gold, offset: off(t1) },
      { transform: hoch, backgroundColor: gold, offset: off(t2) },
      { transform: `translate(${(dx * 0.5).toFixed(1)}px, ${(dy * 0.5 - 5 * rem).toFixed(1)}px) scale(${(0.5 + sk * 0.5).toFixed(3)})`, backgroundColor: gold, offset: off(t3) },
      { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${sk.toFixed(3)})`, backgroundColor: lose ? gold : col, offset: 1 },
    ], { duration: dauer, easing: "cubic-bezier(0.4, 0, 0.3, 1)" });
  }
  // Je Stab ein Klick; dann ist er fest (der echte Stab ersetzt die Flugperlen)
  for (let st = 0; st < g; st++) {
    plane(w, land[st], () => {
      klang.klick(st + 1);
      const stab = legeBuendelStab(m, st);
      fl(w, stab, [{ transform: "scale(1.08)" }, { transform: "none" }], { duration: 140 });
      for (let j = 0; j < n; j++) perlen[st * n + j + 1].style.opacity = "0";
    });
  }
  if (r) {
    plane(w, ende + 60, () => {
      klang.klick(1);
      legeBuendelLose(m);
      for (let k = 1; k <= r; k++) perlen[g * n + k].style.opacity = "0";
    });
  }
  await warte(w, ende + 40);

  // 2 · Timo reicht das Bündel hinüber, es hängt am Hals
  const hals = halsOrt(id);
  if (verwendetWitz === "guertel") hals.y += ZOOTIERE[id].hoehe * 0.2;
  const wohin = `translate(${px(hals.x)}px, ${px(hals.y)}px)`;
  const mitte = `translate(${px((start.x + hals.x) / 2)}px, ${px(Math.min(start.y, hals.y) - 9)}px)`;
  const schnurEl = /** @type {HTMLElement} */ (halskette.querySelector(".hs"));
  fl(w, schnurEl, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 120 });
  if (richtig) klang.kurbel();
  const nach = richtig ? fuelleNach(w, p) : Promise.resolve();
  await fl(w, halskette, [
    { transform: `translate(${px(start.x)}px, ${px(start.y)}px)` },
    { transform: mitte, offset: 0.5 },
    { transform: wohin },
  ], { duration: 360, easing: "ease-in-out" });
  haengeAnTier(id, verwendetWitz === "guertel" ? ZOOTIERE[id].hoehe * 0.2 : 0);

  if (richtig) {
    zeigeTafel(a, n, s.c);
    klang.schnapp();
    fl(w, halskette, [{ transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 200, easing: "ease-out" });
    timoHaltung("freuen-klein", 220);
    /** @type {Promise<any>} */
    let freu = Promise.resolve();
    if (freude) {
      if (verwendetWitz === "hals-beugen" || verwendetWitz === "spiegel") {
        const wi = verwendetWitz === "hals-beugen" ? "rotate(-12deg) translateX(-1.6rem)" : "rotate(-7deg) translateY(0.4rem)";
        freu = fl(w, tierKoerper, [{ transform: "none" }, { transform: wi, offset: 0.4 }, { transform: wi, offset: 0.75 }, { transform: "none" }], { duration: 760, easing: "ease-in-out" });
      } else {
        const f = verwendetWitz ? "stolzieren" : naechsteFreude(vorigeFreude);
        if (!verwendetWitz) vorigeFreude = f;
        freu = freudeTier(w, f);
      }
    }
    await Promise.all([nach, freu]);
    ruheKette();
    stelleVerhuellt(bildStufe === "kopf");
    return;
  }

  // Passt nicht: die Kette rutscht (zu lang) oder erreicht sich nicht (zu kurz), das Tier schaut hin
  if (s.art === "zuLang") {
    klang.boing();
    fl(w, halskette, [{ transform: "none" }, { transform: `translateY(${(tief * 1.1).toFixed(2)}rem) scale(1.04, 0.94)`, offset: 0.7 }, { transform: `translateY(${tief.toFixed(2)}rem)` }], { duration: 520, easing: "ease-in" });
    await fl(w, tierKoerper, [{ transform: "none" }, { transform: "rotate(5deg) translateY(0.6rem)" }], { duration: 400, easing: "ease-out" });
  } else {
    await fl(w, tierKoerper, [{ transform: "none" }, { transform: "rotate(-6deg) translateY(0.3rem)" }], { duration: 400, easing: "ease-out" });
  }
  await warte(w, HAENGT_MS - 400);

  // Timo nimmt sie zurück, die Perlen laufen in die Kette zurück
  timoHaltung("stehen", 200);
  klang.rieseln();
  fl(w, tierKoerper, [{ transform: "none" }], { duration: 300 });
  const ursprung = { x: hals.x, y: hals.y + tief };
  await fuelleZurueck(w, { p, m, o: ursprung, gold, col });
}

/**
 * Perlen laufen vom Bündel am Hals des Tiers in die Kette zurück (der Schnitt passte nicht); das Bündel blendet aus.
 * @param {Lauf} w @param {{ p: number, m: Buendel, o: { x: number, y: number }, gold: string, col: string }} o
 */
async function fuelleZurueck(w, { p, m, o, gold, col }) {
  const rem = remPx();
  const sk = m.ds / M.d;
  const g = m.g;
  /** @type {Promise<void>[]} */
  const alle = [];
  // Die Flugperlen erscheinen an den Plätzen der Bündelperlen; das Bündel verschwindet unter ihnen.
  for (let i = 1; i <= p; i++) {
    const ziel = buendelPerle(m, o, i);
    const von = perleAbs(i);
    const dx = (ziel.x - von.x) * rem;
    const dy = (ziel.y - von.y) * rem;
    const st = Math.floor((i - 1) / m.n);
    perlen[i].style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${sk.toFixed(3)})`;
    perlen[i].style.opacity = "1";
    perlen[i].style.backgroundColor = st < g ? col : gold;
    alle.push(fl(w, perlen[i], [
      { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${sk.toFixed(3)})`, opacity: 1, backgroundColor: st < g ? col : gold },
      { transform: `translate(${(dx * 0.5).toFixed(1)}px, ${(dy * 0.5 - 4 * rem).toFixed(1)}px) scale(${(0.5 + sk * 0.5).toFixed(3)})`, opacity: 1, backgroundColor: gold, offset: 0.5 },
      { transform: "none", opacity: 1, backgroundColor: gold },
    ], { duration: 520, delay: (i / p) * 380, easing: "cubic-bezier(0.4, 0, 0.3, 1)" }));
  }
  loeseHalskette();
  await Promise.all(alle);
  ruheKette();
  stelleVerhuellt(bildStufe === "kopf");
  await warte(w, 100);
}

/**
 * Die Kette läuft wieder voll nach: die Perlen 1 … p kommen von der Spule her, eine nach der anderen.
 * @param {Lauf} w @param {number} p @returns {Promise<any>}
 */
function fuelleNach(w, p) {
  const rem = remPx();
  const gold = LERNFARBE.perle[10];
  const von = { x: L.matL - 4, y: L.matT + M.y0 };
  const kopf = bildStufe === "kopf";
  /** @type {Promise<any>[]} */
  const alle = [];
  for (let i = 1; i <= p; i++) {
    const hier = perleAbs(i);
    const dx = (von.x - hier.x) * rem;
    const dy = (von.y - hier.y) * rem;
    perlen[i].classList.toggle("verhuellt", kopf);
    alle.push(fl(w, perlen[i], [
      { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(0.3)`, opacity: 0, backgroundColor: gold },
      { transform: "none", opacity: 1, backgroundColor: gold },
    ], { duration: 360, delay: (i / p) * 460, easing: "ease-out" }));
  }
  plane(w, 560, () => {
    klang.rieseln();
    for (let i = 0; i < p; i++) schnuere[i].style.opacity = "1";
  });
  const dreh = /** @type {HTMLElement} */ (spuleEl.querySelector("#spule-dreh") ?? spuleEl);
  alle.push(fl(w, dreh, [{ transform: "rotate(0deg)" }, { transform: "rotate(-300deg)" }], { duration: 760, easing: "ease-in-out" }));
  return Promise.all(alle);
}

// --- Szenen beim Wechsel der Stufe (Regeln §8: nichts ändert sich ohne Bild) -------------------------------------
/** Die Stufe steht sofort da (ohne Szene). @param {string} stufe @param {{ a: number, b: number }} z */
function stelleStufe(stufe, z) {
  stelleVerhuellt(stufe === "kopf");
  stapelBauen(stufe === "material" ? z.a : 0, z.b, stufe === "material" ? z.a : 0);
}

/**
 * Eine Szene beim Stufenwechsel: Timo wischt die Stäbe weg oder malt sie hin, legt das Tuch oder nimmt es weg.
 * @param {Lauf} w @param {string} art @param {{ a: number, b: number }} z
 */
async function szene(w, art, z) {
  timoHaltung("zeigen", 140);
  if (art === "staebe-weg") {
    klang.wisch();
    const alle = [...stapelEl.querySelectorAll(".geist")];
    await Promise.all(alle.map((e, i) => fl(w, /** @type {HTMLElement} */ (e), [{ opacity: 0.5, transform: "none" }, { opacity: 0, transform: `translateX(${px(-5)}px)` }], { duration: 380, delay: i * 50 })));
    stapelEl.classList.remove("da");
    stapelEl.replaceChildren();
  } else if (art === "staebe-hin") {
    klang.wisch();
    stapelBauen(z.a, z.b, z.a);
    const alle = [...stapelEl.querySelectorAll(".geist")];
    await Promise.all(alle.map((e, i) => fl(w, /** @type {HTMLElement} */ (e), [{ opacity: 0, transform: `translateX(${px(-5)}px)` }, { opacity: 0.5, transform: "none" }], { duration: 380, delay: i * 50 })));
  } else {
    const an = art === "tuch-hin";
    for (let zl = 0; zl < 10; zl++) {
      plane(w, zl * 110, () => {
        if (zl % 3 === 0) klang.tuch();
        for (let k = 1; k <= 10; k++) perlen[zl * 10 + k].classList.toggle("verhuellt", an);
      });
    }
    await warte(w, 1100);
  }
  timoHaltung("stehen", 200);
}

// =====================================================================================================
// AUFGABE
// =====================================================================================================

/** Tasten, die eine Folge oder Szene abkürzen (wie ein Tipp). */
const KUERZT = new Set(["Enter", " ", "Escape"]);
/**
 * Ruft fn beim nächsten Tipp irgendwo auf der Seite oder bei Enter, Leertaste, Escape (Regeln §1: der nächste Tipp
 * überspringt Folge und Szene). @param {() => void} fn @returns {() => void} abmelden
 */
function beimTippen(fn) {
  const hoer = (/** @type {Event} */ e) => {
    if (e instanceof KeyboardEvent && !KUERZT.has(e.key)) return;
    fn();
  };
  document.addEventListener("pointerdown", hoer, true);
  document.addEventListener("keydown", hoer, true);
  return () => {
    document.removeEventListener("pointerdown", hoer, true);
    document.removeEventListener("keydown", hoer, true);
  };
}

/** Die Wirkung der letzten Lösung (die Folge wartet darauf). @type {Promise<any>} */
let wirkungFertig = Promise.resolve();
/** Die Einführung läuft: die Aufgabe nimmt keine Tipps an. */
let einfuehrungLaeuft = false;
/** Reihe der Aufgabe, die gerade gestellt ist (für „Anleitung“). */
let aktuelleReihe = 2;
/** Wer die getippte Perle bekommt: die offene Aufgabe oder die Einführung. @type {((p: number) => void) | null} */
let perleHandler = null;
const beiPerle = (/** @type {number} */ p) => perleHandler?.(p);

/** Tab erreicht nur diese Perlen (die anderen wählen die Pfeiltasten); WebKit braucht dafür tabindex. @param {number[]} liste */
function tabStopps(liste) {
  for (let p = 1; p <= PERLEN; p++) {
    const h = treffer[p];
    if (!h) continue;
    if (liste.includes(p)) h.tabIndex = 0;
    else h.removeAttribute("tabindex");
  }
}

/** Sichtbare Antwort auf jeden Tipp (G12): ein Ring um die getippte Perle. @param {number} p */
function tippRing(p) {
  if (!keteEl || wenigBewegung()) return;
  const o = perleOrt(p, M);
  const r = M.d * 1.3;
  const ring = neu("div", "tipp-ring", keteEl);
  setze(ring, o.x - r / 2, o.y - r / 2, r, r);
  ring.animate([{ opacity: 0.9, transform: "scale(0.7)" }, { opacity: 0, transform: "scale(1.25)" }], { duration: 320, easing: "ease-out" }).finished.then(() => ring.remove(), () => ring.remove());
}

// Tastatur: Pfeiltasten wählen eine Perle (Ring), Enter oder Leertaste schneidet dahinter (G12: alles auch ohne Zeiger).
/** Platz einer Perle von links (0 bis 9) und ihre Zeile. @param {number} p */
const platzVon = (p) => {
  const o = perleOrt(p, M);
  return { zeile: o.zeile, k: o.i };
};
/** Perle in Zeile z auf Platz k von links. @param {number} z @param {number} k */
const perleBei = (z, k) => z * 10 + k + 1;
document.addEventListener("keydown", (e) => {
  if (!perleHandler || e.ctrlKey || e.metaKey || e.altKey) return;
  const pfeil = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[/** @type {"ArrowRight"} */ (e.key)];
  if (pfeil) {
    e.preventDefault();
    const von = kursorBei ? platzVon(kursorBei) : { zeile: 0, k: 0 };
    const z = kursorBei ? Math.max(0, Math.min(9, von.zeile + pfeil[0])) : 0;
    const k = kursorBei ? Math.max(0, Math.min(9, von.k + pfeil[1])) : 0;
    kursorBei = perleBei(z, k);
    legeRing(kursorEl, kursorBei);
    kursorEl?.classList.add("cursor");
  } else if ((e.key === "Enter" || e.key === " ") && kursorBei) {
    e.preventDefault();
    beiPerle(kursorBei);
  }
});

/**
 * Stellt eine Aufgabe a · n und gibt ihre Bedienung zurück: tippen (Schnitt hinter Perle p), prüfen (die Kette urteilt),
 * Hilfe-Stufen und die Test-Schnittstelle. @param {any} aufgabe @param {{ passtNicht(): void, geloest(key: string): void }} melde
 */
function stelleAufgabe(aufgabe, melde) {
  const z = malAus(aufgabe?.ziel?.key);
  if (!z) throw new Error(`Aufgabe ${aufgabe?.ziel?.key}: keine Malaufgabe`);
  const { a, b: n, c } = z;
  const stufe = aufgabe.stufe ?? "material";
  const tier = tierFuer(c);
  aktuelleReihe = n;
  let fertig = false;
  let versuche = 0;
  let hilfeGezeigt = false;
  let loesungGezeigt = false;
  let beschaeftigt = false;
  /** Perlen, die schon einmal nicht passten (ein ratendes Kind tippt sie nicht noch einmal). */
  const versucht = new Set();

  const zeige = () => {
    bildStufe = stufe;
    ruheKette();
    stelleStufe(stufe, z);
    zeigeTafel(a, n);
    erzaehler.aufgabe(a, n);
    kursorBei = 0;
    tabStopps(kandidaten(a, n));
  };
  zeige();
  // Das nächste Tier kommt an den Tresen (die Aufgabe steht schon da; Tippen kürzt ab).
  const kommt = neuLauf();
  kommt.ende = kommtTier(kommt, tier);

  const handler = async (/** @type {number} */ p) => {
    if (fertig || einfuehrungLaeuft || beschaeftigt || p < 1 || p > PERLEN) return;
    beschaeftigt = true;
    try {
      const w = await beginne(); // eine Wirkung davor (Ankunft, Rücklauf) steht sofort am Ende
      tippRing(p);
      const s = schnitt(p, a, n);
      if (s.art === "richtig") {
        fertig = true;
        perleHandler = null;
        tabStopps([]);
        ohneMarkierung();
        // Gemeldet wird sofort (die Zeit der Aufgabe endet mit dem Schnitt); die Wirkung läuft in der Zeit der Folge.
        w.wirkung = true;
        wirkungFertig = w.ende = wirkungSchnitt(w, { a, n, p });
        if (versuche > 0 || hilfeGezeigt) erzaehler.gleichung(a, n);
        melde.geloest(aufgabe.ziel.key);
        return;
      }
      versuche++;
      versucht.add(p);
      melde.passtNicht();
      w.wirkung = true;
      w.ende = wirkungSchnitt(w, { a, n, p });
      erzaehler.daneben(n, s.staebe, s.rest);
    } finally {
      beschaeftigt = false;
    }
  };
  perleHandler = handler;

  const ohneMarkierung = () => {
    legeRing(ringEl, null);
    for (const t of treffer) t?.classList.remove("markiert");
  };
  const markiere = (/** @type {number} */ p) => {
    legeRing(ringEl, p);
    treffer[p]?.classList.add("markiert");
  };

  aufraeumen = () => {
    perleHandler = null;
    tabStopps([]);
    ohneMarkierung();
    legeRing(kursorEl, null);
  };

  const zug = (/** @type {number} */ p) => ({ art: "tippen", von: selektor(/** @type {Element} */ (treffer[p])) });
  return {
    // Prüfstand: die Perlen, die ein ratendes Kind hier am ehesten antippt (Ergebnis und Nachbarn um einen Stab); eine
    // Perle, die eben nicht passte, tippt es nicht noch einmal.
    zuege() {
      if (fertig) return [];
      const l = kandidaten(a, n).filter((p) => !versucht.has(p));
      return (l.length ? l : [c]).map(zug);
    },
    richtigerZug() {
      return fertig ? null : zug(c);
    },
    /** Nach der Einführung über „Anleitung“: die Aufgabe steht wieder da. */
    async zeigeWieder() {
      await raeumeLauf();
      zeige();
      stelleTier(tier);
      perleHandler = fertig ? null : handler;
      if (!fertig) tabStopps(kandidaten(a, n));
      if (hilfeGezeigt || loesungGezeigt) await this.hilfe(loesungGezeigt ? 2 : 1);
    },
    /** @param {1 | 2} hilfeStufe */
    async hilfe(hilfeStufe) {
      if (fertig) return;
      await raeumeLauf();
      hilfeGezeigt = true;
      if (stufe === "kopf") stelleVerhuellt(false);
      const h = hilfeVon(a);
      // Probe (Stufe 1): die Perlen der Kernaufgabe bekommen Stabumrisse, an ihrem Ende der Sonnenring.
      legeUmrisse(h.kern ?? 1, n);
      if (h.kern !== null) legeRing(ringEl, h.kern * n);
      if (hilfeStufe === 1) return erzaehler.probe(a, n);
      // Lösung: der Sonnenring auf der Perle, hinter der die Schere schnippt; das Kind schneidet selbst (L12).
      loesungGezeigt = true;
      ohneMarkierung();
      markiere(c);
      return erzaehler.schere(c);
    },
  };
}

/** Räumt die Bedienung der letzten Aufgabe ab (die Kette bleibt, wie sie ist). @type {() => void} */
let aufraeumen = () => {};
function raeumeAuf() {
  ueberspringeAlles();
  aufraeumen();
  aufraeumen = () => {};
}

/** Ein neuer Lauf, ohne auf den alten zu warten (nur dort, wo der alte schon zu Ende ist). */
function neuLauf() {
  aktuell?.skip();
  aktuell = new Lauf();
  return aktuell;
}

/**
 * Vor einer Aufgabe: Wechselt die Stufe, geschieht es sichtbar in einer kurzen Szene (Regeln §8): Timo wischt die Stäbe
 * weg oder malt sie hin, legt das Tuch über die Kette oder nimmt es weg, dazu höchstens ein Satz. Erst danach erscheint
 * die Aufgabe (die Zeit läuft erst dann). Ein Tipp irgendwo kürzt ab. Ein Reihenwechsel braucht keine Szene: Die Kette ist
 * immer dieselbe goldene, nur das nächste Tier bestellt anders. @param {string} stufe @param {{ a: number, b: number }} z
 */
async function bereiteBild(stufe, z) {
  stand.phase = "folge";
  const w = await beginne();
  leereTafel();
  const schritte = bildWechsel(bildStufe, stufe);
  if (!schritte.length) return;
  /** @type {() => void} */
  let getippt = () => {};
  const tipp = new Promise((ok) => { getippt = () => ok(undefined); });
  const abmelden = beimTippen(() => {
    w.skip();
    getippt();
  });
  w.ende = (async () => {
    let erster = true;
    for (const art of schritte) {
      // Ein Rückstau an Sätzen (nach Fehlversuchen) hält die Szene nicht länger als eine Sekunde auf.
      if (erster) await Promise.race([sprechSchlange, tipp, zeitlimit(1000)]);
      erster = false;
      const gesagt = erzaehler.wechsel(art).catch(() => undefined);
      // Der Satz steht, bis er gesprochen ist (mindestens WECHSEL_SATZ_MS, höchstens 2,5 s); ein Tipp kürzt ab.
      const satzZeit = Promise.race([Promise.all([gesagt, warte(w, WECHSEL_SATZ_MS)]), tipp, zeitlimit(2500)]);
      await Promise.all([szene(w, art, z), satzZeit]);
    }
    stelleStufe(stufe, z);
    bildStufe = stufe;
  })();
  try {
    await w.ende;
  } finally {
    abmelden();
  }
}

// =====================================================================================================
// EINFÜHRUNG im echten Spielbild (docs/spielbau.md §8, Idee §6)
// =====================================================================================================
// Timo hat einen Perlenstand, die Maus will 2 · n, er schneidet vor (Schnipp, Stäbe, Kette um den Hals); der Sonnenring
// zeigt den ersten Knoten; dann der Pinguin: 3 · n, der Sonnenring liegt auf der Perle, die das Kind antippt. Weiter geht
// es nur mit dem Tipp des Kindes, nie nach einer Zeit. Nicht gebucht.

/** Das Kind tippt die Perle p (im Sonnenring); andere Perlen tun nichts. @param {number} p @returns {Promise<void>} */
function kindTippt(p) {
  return new Promise((ok) => {
    legeRing(ringEl, p);
    treffer[p]?.classList.add("markiert");
    tabStopps([p]);
    perleHandler = (/** @type {number} */ q) => {
      if (q !== p) return tippRing(q);
      perleHandler = null;
      tabStopps([]);
      legeRing(ringEl, null);
      treffer[p]?.classList.remove("markiert");
      ok(undefined);
    };
  });
}

/**
 * Spielt die Einführung auf der Reihe n (rahmen/einfuehrung-lauf.js: Sätze, Lesezeit ohne Ton, Hilfe, Prüfstand). Mit `r`
 * gilt sie danach als gesehen, und die Rundenzeit beginnt. @param {number} n @param {{ einfuehrungGesehen(): void, beginneZeit(): void }} [r]
 */
function einfuehrung(n, r) {
  const e = einleitung;
  const satz = E.satz;
  return E.spiele(async () => {
    einfuehrungLaeuft = true;
    try {
      let w = await beginne();
      ruheKette();
      leereTafel();
      bildStufe = "material";
      stelleVerhuellt(false);
      stapelBauen(0, n, 0);
      stapelEl.classList.remove("da");
      tierId = null;
      loeseHalskette();
      tierKoerper.innerHTML = "";
      // Die Geschichte: Timo, der Stand, die Tiere.
      await satz(e.stand);
      w = await beginne();
      await Promise.all([satz(e.tiere), kommtTier(w, "maus")]);
      stapelBauen(2, n, 2);
      zeigeTafel(2, n);
      await satz((o) => e.mausWill(n, o));
      // Timo macht vor: Schnipp, Stäbe, Kette um den Hals.
      w = await beginne();
      stand.phase = "einfuehrung";
      const lauf = wirkungSchnitt(w, { a: 2, n, p: 2 * n, freude: false });
      w.ende = lauf;
      await Promise.all([satz((o) => e.schneidet(n, o)), lauf]);
      await satz((o) => e.passt(2, n, o));
      // Nach zehn Perlen kommt immer ein Knoten.
      legeRingKnoten(1);
      await satz(e.knoten);
      legeRingKnoten(null);
      ringGroesse();
      await satz(e.dran);
      // Jetzt das Kind: der Pinguin will 3 · n.
      w = await beginne();
      await kommtTier(w, "pinguin");
      stapelBauen(3, n, 3);
      zeigeTafel(3, n);
      await satz((o) => e.pinguinWill(n, o));
      const ziel = 3 * n;
      const getippt = kindTippt(ziel);
      // Die Hilfe gilt schon während der Sätze des Schritts, bis das Kind getippt hat.
      E.hilfe(() => satz(e.tippe), { bis: getippt });
      const sagt = satz(e.tippe);
      await E.kind({ art: "tippen", von: `#perle-${ziel}` }, getippt);
      void sagt;
      w = await beginne();
      const lauf2 = wirkungSchnitt(w, { a: 3, n, p: ziel, freude: false });
      w.ende = lauf2;
      await Promise.all([satz((o) => e.passt(3, n, o)), lauf2]);
      // Was bei einer anderen Zahl passiert, wie man korrigiert, was man lernt.
      await satz(e.zuLang);
      await satz(e.nochmal);
      await satz(e.los);
    } finally {
      perleHandler = null;
      tabStopps([]);
      einfuehrungLaeuft = false;
      legeRing(ringEl, null);
      legeRingKnoten(null);
      ringGroesse();
      await raeumeLauf();
      ruheKette();
      stelleVerhuellt(false);
      leereTafel();
      stapelEl.classList.remove("da");
      stapelEl.replaceChildren();
    }
  }, r);
}

// =====================================================================================================
// RAHMEN (aus der Vorlage)
// =====================================================================================================

const params = new URLSearchParams(location.search);
const wunsch = einmal(params.get("thema")); // ?thema= gilt nur für die erste Runde der Seite
// ?stufe=<id> nur im Testbetrieb: jede Aufgabe auf dieser Lernstufe; die Runde ist dann eine Vorschau (schreibt nicht).
const PRUEF_STUFE = testbetrieb() ? params.get("stufe") || null : null;
/** ?aufgaben=<Schlüssel,Schlüssel> nur im Testbetrieb: genau diese Aufgaben nacheinander (Vorschau, schreibt nicht). */
const PRUEF_AUFGABEN = testbetrieb() && params.get("aufgaben") ? String(params.get("aufgaben")).split(",") : null;
/** @param {any} a */
const aufStufe = (a) => (a && PRUEF_STUFE ? { ...a, stufe: PRUEF_STUFE } : a);

/** @type {{ plan: any, spiele: any } | null} */
let ctx = null;
async function ladeCtx() {
  if (ctx) return ctx;
  const [plan, spiele] = await Promise.all(["lernplan.json", "spiele.json"].map((f) => fetch(new URL(`../../${f}`, import.meta.url)).then((r) => r.json())));
  ctx = { plan, spiele };
  return ctx;
}
/** Steht das Spiel in spiele.json? Sonst (ein Spiel vor dem Eintrag) läuft es als Vorschau. */
const eingetragen = (/** @type {{ spiele: any }} */ c) => c.spiele.spiele.some((/** @type {any} */ s) => s.id === SPIEL_ID);

// --- Prüfstand (rahmen/pruefen.js, nur im Testbetrieb ?pruefen) ------------------------------------
// In der Einführung ist der richtige Zug die Taste im Sonnenring (das Kind tippt selbst), sonst wie in der Vorlage.
const stand = { phase: "laden", aufgabe: /** @type {string | null} */ (null), nr: 0, versuche: 0, hilfeStufe: 0, vorschau: true, lernstufe: /** @type {string | null} */ (null) };
/** @type {{ zuege: () => any[], richtigerZug: () => any, zeigeWieder: () => Promise<void> } | null} */
let offeneAufgabe = null;
const ORTE = { hilfe: "#hilfe >>> ls-knopf", haus: "#leiste >>> a.haus", weiter: "#pause >>> ls-knopf.weiter" };
/** Wo Weiter liegt: in der Pause oder auf dem Bildschirm „Gekonnt“. */
let weiterOrt = ORTE.weiter;
const weiterZug = () => ({ art: "tippen", von: weiterOrt });
/** Die Einführung: Sätze, Hilfe und Zug für den Prüfstand (rahmen/einfuehrung-lauf.js). */
const E = einfuehrungsLauf({ ton: () => leiste.ton, text: () => blase.text, stand });
// Ohne Ton kürzt nur ein Tipp des Kindes die Lesezeit ab, nie die Einstellung (spielbau.md §8). Hilfe, Pause und
// Leiste nicht – die Hilfe sagt den Schritt noch einmal.
E.verbindeTippen(document, { ausser: [hilfe, pause, leiste] });
const einfuehrungsZug = () => E.zug;
meldePruefSchnittstelle({
  zustand: () => ({ ...stand }),
  zuege: () => (stand.phase === "aufgabe" ? offeneAufgabe?.zuege() ?? [] : stand.phase === "pause" ? [weiterZug()] : stand.phase === "einfuehrung" ? [einfuehrungsZug()].filter(Boolean) : []),
  richtigerZug: () => (stand.phase === "aufgabe" ? offeneAufgabe?.richtigerZug() ?? null : stand.phase === "pause" ? weiterZug() : stand.phase === "einfuehrung" ? einfuehrungsZug() : null),
  orte: ORTE,
});

// --- Hilfe-Leiter (grundsaetze.md L12, bedienung.md 6) ---------------------------------------------
/** @type {(() => void) | null} */
let hilfeTippen = null;
// In der Einführung sagt die Hilfe den Schritt noch einmal (sonst hörte das Kind nur den Namen „Hilfe“).
hilfe.addEventListener("hilfe", () => { if (!E.hilfeGedrueckt()) hilfeTippen?.(); });

/**
 * Spielt eine Aufgabe bis zur Lösung.
 * @param {any} aufgabe
 * @returns {Promise<{ key: string, versuche: number, hilfe: number, ms: number }>}
 */
function spieleAufgabe(aufgabe) {
  return new Promise((fertig, fehler) => {
    const start = Date.now();
    let versuche = 0;
    let stufe = 0;
    Object.assign(stand, { phase: "aufgabe", aufgabe: aufgabe?.ziel?.key ?? null, nr: stand.nr + 1, versuche, hilfeStufe: stufe, lernstufe: aufgabe?.stufe ?? null });
    /** @type {ReturnType<typeof stelleAufgabe>} */
    let a;
    try {
      a = stelleAufgabe(aufgabe, {
        passtNicht() {
          versuche++;
          stand.versuche = versuche;
          if (versuche === 2 && stufe === 0) hilfe.leuchte();
        },
        geloest(key) {
          hilfeTippen = null;
          offeneAufgabe = null;
          stand.phase = "folge";
          fertig({ key, versuche, hilfe: stufe, ms: Date.now() - start });
        },
      });
    } catch (e) {
      hilfeTippen = null;
      fehler(e);
      return;
    }
    offeneAufgabe = a;
    hilfeTippen = () => {
      stufe = Math.min(2, stufe + 1);
      stand.hilfeStufe = stufe;
      a.hilfe(/** @type {1 | 2} */ (stufe));
    };
  });
}

// --- Folge nach einer Lösung (bedienung.md 7.1, B6) ----------------------------------------------
// Kein Weiter-Knopf: die Folge wartet, bis die Wirkung fertig ist (höchstens FOLGE_MAX_MS), dann NACH_WIRKUNG_MS;
// ein Tipp irgendwo (oder Enter) überspringt beides, dann kommt die nächste Aufgabe.
function warteFolge() {
  return new Promise((ok) => {
    let vorbei = false;
    const fertig = () => {
      if (vorbei) return;
      vorbei = true;
      clearTimeout(uhr);
      abmelden();
      ok(undefined);
    };
    const uhr = setTimeout(fertig, FOLGE_MAX_MS + NACH_WIRKUNG_MS);
    const abmelden = beimTippen(() => {
      ueberspringeAlles();
      fertig();
    });
    wirkungFertig.catch(() => undefined).then(() => new Promise((w) => setTimeout(w, NACH_WIRKUNG_MS))).then(fertig);
  });
}

// --- Pause am Rundenende (bedienung.md 7.1) --------------------------------------------------------
// Der Mach-mit-Satz (L13) steht als Sachmoment in der Pause; sonst nur „Weiter“ und „Alle Spiele“. Der Satz der Spielzeit bleibt.
/** @param {{ zeit?: { schluss: boolean, satz: string | null } }} [optionen] */
async function zeigePause({ zeit = { schluss: false, satz: null } } = {}) {
  fuelleSachmoment($("sachmoment"), leiste.ton && !zeit.satz);
  if (zeit.satz && leiste.ton) sage(zeit.satz);
  stand.phase = "pause";
  weiterOrt = ORTE.weiter;
  await pause.zeige({ ...zeit, echteDinge: null }); // „Alle Spiele“ navigiert selbst (speichert vorher), „Weiter“ löst auf
  stand.phase = "laden";
}

/**
 * Ein Thema ist gekonnt: statt der Pause der Bildschirm „Gekonnt“, Timo feiert mit dem Kind.
 * @param {{ name: string, sprich?: string }} thema
 */
async function zeigeGekonnt(thema) {
  stand.phase = "pause"; // für den Prüfstand wie die Pause: der nächste Zug ist Weiter
  weiterOrt = "#gekonnt >>> ls-knopf.weiter";
  await gekonntEl.zeige({ thema, figur: "timo" });
  weiterOrt = ORTE.weiter;
  stand.phase = "laden";
}

// --- Elternansicht (?eltern): beschreibend, kein Vergleich -----------------------------------------
async function elternansicht() {
  const e = document.createElement("section");
  e.className = "eltern auswahl";
  const eintrag = (await ladeCtx().catch(() => null))?.spiele.spiele.find((/** @type {any} */ s) => s.id === SPIEL_ID);
  const beschreibung = typeof eintrag?.beschreibung === "string" ? eintrag.beschreibung.trim() : "";
  e.innerHTML = `<h1>${esc(leiste.getAttribute("titel"))}</h1>${beschreibung ? `<p class="beschreibung">${esc(beschreibung)}</p>` : ""}<div class="eigenes"></div>
    <p><a href="../../eltern.html">Themen im Elternbereich</a> · <a href="${esc(location.pathname.split("/").pop())}">Zum Spiel</a></p>`;
  fuelleEltern(/** @type {HTMLElement} */ (e.querySelector(".eigenes")));
  document.body.append(e);
}

// --- Runde: Lernsteuerung oder (nur Vorschau) die festen Aufgaben ----------------------------------

/** @param {boolean} vorschau */
async function starteRunde(vorschau) {
  const c = await ladeCtx();
  const mitSpiel = eingetragen(c) ? c : { plan: c.plan, spiele: { ...c.spiele, spiele: [...c.spiele.spiele, { id: SPIEL_ID, arten: ARTEN }] } };
  // Keine feste Rundenlänge: die Lernsteuerung beendet die Runde (gekonnt, Zeit; G14).
  const r = await runde(SPIEL_ID, { wunsch: wunsch(), ctx: mitSpiel, nurAnsehen: vorschau });
  const plan = r.thema ? c.plan.themen.find((/** @type {any} */ t) => t.id === r.thema?.id) : null;
  return {
    thema: r.thema?.name ?? "",
    themaId: plan?.id ?? null,
    /** Sprechname des Themas (aufgenommen über lernplan.json). */
    sprich: plan?.sprich ?? null,
    echteDinge: plan ? { thema: plan.id, fach: plan.strang, titel: plan.name, text: plan.eltern ?? "" } : null,
    einfuehrungGesehen: () => r.einfuehrungGesehen(),
    beginneZeit: () => r.beginneZeit(),
    naechste: () => r.naechste(),
    melde: (/** @type {string} */ key, /** @type {any} */ e) => r.melde(key, e),
    ende: () => r.ende(),
  };
}

/** Feste Aufgaben ohne Lernsteuerung, nur in der Vorschau. */
function vorschauRunde() {
  const keys = [...(PRUEF_AUFGABEN ?? VORSCHAU.aufgaben)];
  return {
    thema: VORSCHAU.thema,
    themaId: null,
    sprich: null,
    echteDinge: { titel: VORSCHAU.thema },
    einfuehrungGesehen() {},
    beginneZeit() {},
    naechste() {
      const key = keys.shift();
      return key ? { ziel: { key }, auch: [], stufe: "material" } : null;
    },
    melde() { return null; },
    async ende() { return { hinweisSpiel: null }; },
  };
}

/** Name eines Themas des Lernplans (für die Leiste). @param {string | undefined} id */
const themaName = (id) => (id ? ctx?.plan?.themen?.find((/** @type {any} */ t) => t.id === id)?.name ?? null : null);

/** Die Einführung lief schon (sie kommt bei jedem Start einmal, danach über „Anleitung“). */
let einfuehrungGespielt = false;
/** Thema der letzten Runde (für den Satz am Rundenanfang). */
let letztesThema = /** @type {string | null} */ (null);

// „Anleitung“: die Einführung im Spielbild jederzeit wieder (während einer Aufgabe); danach steht die Aufgabe wieder da.
$("anleitung")?.addEventListener("click", async () => {
  if (stand.phase !== "aufgabe" || E.laeuft) return;
  const merke = { aufgabe: offeneAufgabe };
  await einfuehrung(einfuehrungsReihe(2, aktuelleReihe));
  await merke.aufgabe?.zeigeWieder();
  stand.phase = "aufgabe";
});

/** @param {boolean} vorschau */
async function spieleRunde(vorschau) {
  /** @type {any} */
  let r;
  try {
    r = PRUEF_AUFGABEN ? vorschauRunde() : await starteRunde(vorschau);
  } catch (e) {
    protokoll(`${SPIEL_ID}: Runde starten: ${/** @type {any} */ (e)?.message ?? e}`);
    if (!vorschau) {
      stand.phase = "fehler";
      return erzaehler.gehtNicht();
    }
    r = vorschauRunde();
  }

  // Die Rundenzeit beginnt nach der Einführung (E.spiele ruft r.beginneZeit(), G14); in den letzten 30 s gibt die
  // Lernsteuerung keine neue Aufgabe mehr.
  const naechste = () => aufStufe(r.naechste());
  let aufgabe = naechste();
  if (!aufgabe && vorschau) {
    r = vorschauRunde();
    aufgabe = naechste();
  }
  leiste.setAttribute("thema", r.thema);
  const erste = malAus(aufgabe?.ziel?.key);

  // Das Spiel beginnt mit der Einführung im echten Spielbild (bei jedem Start; in der Vorschau nur mit ?einfuehrung).
  if (!einfuehrungGespielt && erste && (!vorschau || params.has("einfuehrung"))) {
    einfuehrungGespielt = true;
    await einfuehrung(einfuehrungsReihe(erste.a, erste.b), r);
  } else if (aufgabe) {
    // Später: hat sich das Thema geändert, sagt die Stimme es (ein Satz).
    if (r.themaId && letztesThema && r.themaId !== letztesThema && r.sprich) await E.satz((o) => spricht(() => blase.sage(r.sprich, o)));
  }
  if (r.themaId) letztesThema = r.themaId;
  $("anleitung")?.removeAttribute("hidden");

  while (aufgabe) {
    raeumeAuf();
    const z = malAus(aufgabe.ziel.key);
    if (z) {
      leiste.setAttribute("thema", themaName(aufgabe.ziel.thema) ?? r.thema);
      await bereiteBild(aufgabe.stufe ?? "material", { a: z.a, b: z.b });
    }
    const e = await spieleAufgabe(aufgabe);
    const ergebnis = { key: e.key, ok: e.versuche === 0, hilfe: e.hilfe, ms: e.ms };
    r.melde(e.key, ergebnis);
    document.dispatchEvent(new CustomEvent("ls-ergebnis", { detail: ergebnis })); // für die Browser-Prüfung
    await warteFolge();
    aufgabe = naechste();
  }

  raeumeAuf();
  // Die Wirkung der letzten Lösung läuft zu Ende, dann spricht die Pause erst, wenn der letzte Satz zu Ende ist (kein Satz
  // wird abgeschnitten); steht die Stimme länger still als ein Satz dauert, geht es weiter.
  await wirkungFertig.catch(() => undefined);
  await Promise.race([sprechSchlange, new Promise((ok) => setTimeout(ok, SATZ_WARTE_MS))]);
  const { gekonnt } = await r.ende();
  const zeit = vorschau ? undefined : await amRundenende();
  if (gekonnt) {
    await zeigeGekonnt(gekonnt);
    if (zeit?.schluss) await zeigePause({ zeit });
  } else {
    await zeigePause({ zeit });
  }
  return spieleRunde(vorschau);
}

// --- Start ---------------------------------------------------------------------------------------
async function start() {
  await leiste.bereit(); // Ton-Einstellung geladen
  if (params.has("eltern")) return elternansicht();
  const c = await ladeCtx().catch(() => null);
  const nichtEingetragen = c !== null && !eingetragen(c);
  if (nichtEingetragen) protokoll(`${SPIEL_ID}: nicht in spiele.json – Vorschau, schreibt nicht`);
  const vorschau = ["pause", "hinweis", "eltern", "einfuehrung", "gekonnt"].some((p) => params.has(p)) || PRUEF_STUFE !== null || PRUEF_AUFGABEN !== null || !c || nichtEingetragen;
  stand.vorschau = vorschau;
  if (!(await starteSpielzeit({ zaehlen: !vorschau }))) return;
  await new Promise((ok) => requestAnimationFrame(() => ok(undefined)));
  layout();
  addEventListener("resize", layout);
  // ?gekonnt: der Bildschirm „Gekonnt“ mit einem Beispielthema (Vorschau)
  if (params.has("gekonnt")) await zeigeGekonnt({ name: "Siebenerreihe", sprich: "Siebenerreihe" });
  if (params.has("pause") || params.has("hinweis")) await zeigePause();
  await spieleRunde(vorschau);
}

start().catch((e) => {
  protokoll(`${SPIEL_ID}: ${/** @type {any} */ (e)?.message ?? e}`);
  stand.phase = "fehler";
  erzaehler.gehtNicht();
});
