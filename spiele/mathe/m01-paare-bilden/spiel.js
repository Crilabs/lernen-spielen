// M01 Paare bilden „Zu zweit“ (Idee: docs/spiele/mathe/m01-paare-bilden.md). Kofi fährt auf dem Roller Post aus. In der Straße
// wohnen links nur gerade, rechts nur ungerade Nummern. Auf der Straße liegt der Brief groß und flach: die Zahl, die ganzen
// goldenen Zehnerstangen, die Einer als Plättchen (zu Paaren gestellt, verstreut oder gar nicht). Das Kind wischt den Brief nach
// links oder rechts (oder tippt ihn an, dann die Seite). Kofi klingelt, saust zu einem Haus der Seite und hält; das Schild
// leuchtet, der Brief fliegt im Bogen in den Briefkasten, die Klappe schnappt zu, im Fenster geht ein Licht an. Passt die Seite nicht,
// hält Kofi bei der Nachbarnummer (46 statt 47), die Plättchen rücken zu Paaren, eins bleibt allein, und das Kind wischt selbst
// zur anderen Seite.
//
// Aufbau wie die Spielvorlage (spiele/vorlage/spiel.js, dort die Schritte zum eigenen Spiel):
//   SPIELWELT  Kennung, Aufgabenarten, Sätze des Erzählers, Klänge
//   STRASSE    Häuser, Kofi, Hilfsfunktionen für Animationen
//   BRIEF      der Brief mit Zahl und Material, die Wirkungen
//   AUFGABE    eine Aufgabe darstellen, prüfen (die Straße urteilt), Hilfe-Stufen
//   EINFÜHRUNG im echten Spielbild (docs/spielbau.md §8): eine kleine Geschichte, das Kind wischt
//   RAHMEN     aus der Vorlage; die Lernsteuerung bestimmt die Länge der Runde
//
// Vorschau-Parameter wie in der Vorlage (?pause, ?hinweis, ?eltern, ?einfuehrung, ?thema=, ?pruefen, ?stufe=), dazu ?gekonnt.

import "../../rahmen/leiste.js";
import "../../rahmen/blase.js";
import "../../rahmen/hilfe.js";
import "../../rahmen/pause.js";
import "../../rahmen/gekonnt.js";
import "../../rahmen/knopf.js";
import "../../rahmen/goldmaterial.js";
import "../../rahmen/plaettchen.js";
import * as Runde from "../../runde/runde.js";
import { geradeAus } from "../../aufgabenarten.js";
import { gold } from "../../rahmen/gold-geometrie.js";
import { ziehbar, zurueck } from "../../rahmen/ziehen.js";
import { meldePruefSchnittstelle, selektor, testbetrieb } from "../../rahmen/pruefen.js";
import { einfuehrungsLauf } from "../../rahmen/einfuehrung-lauf.js";
import { sperreTouch, protokoll, esc } from "../../lernspiel.js";
import { runde, einmal } from "../../lernsteuerung.js";
import { starteSpielzeit, amRundenende, sage } from "../../rahmen/spielzeit.js";
import { HAEUSER, seiteVon, andere, haltNummer, waehleHaus, materialVon, naechsteFreude, witz, sagtWohnt, fahrtDauer, seitenZuege } from "./logik.js";

sperreTouch();

const $ = (/** @type {string} */ id) => /** @type {any} */ (document.getElementById(id));
const leiste = $("leiste");
const blase = $("blase");
const hilfe = $("hilfe");
const pause = $("pause");
const gekonntEl = $("gekonnt");
const szene = $("szene");
const vorne = $("vorne");
const figuren = $("figuren");
const kofiEl = $("kofi");
const kofiKoerper = $("kofi-koerper");
const kofiSchatten = $("kofi-schatten");
const zonen = { links: $("seite-links"), rechts: $("seite-rechts") };
const kreiden = { links: $("kreide-links"), rechts: $("kreide-rechts") };

// =====================================================================================================
// SPIELWELT
// =====================================================================================================

/** Kennung des Spiels: steht einmal in der HTML-Datei an <ls-leiste spiel>. */
const SPIEL_ID = leiste.getAttribute("spiel");

/** Aufgabenarten (gilt nur, solange das Spiel nicht in spiele.json steht; dort steht dasselbe). */
const ARTEN = [{ art: "gerade", zahlen: [1, 20], stufen: ["material", "vorstellung", "kopf"] }];

/** Längstens so lange wartet die Folge auf das Ende der Wirkung (Regeln §1: etwa 2,5 s, höchstens 3 s). */
const FOLGE_MAX_MS = 2900;
const NACH_WIRKUNG_MS = 150;
/** So lange wartet die Pause längstens auf die letzten Sätze (eine Notbremse, falls die Stimme hängt). */
const SATZ_WARTE_MS = 7000;
/** Der Stufenwechsel des Briefs (Plättchen verstreuen, Material in die Tasche) dauert so lange; ein Tipp kürzt ab. */
const WECHSEL_MS = 1200;

/** Nur Vorschau: Aufgaben, falls die Lernsteuerung nichts liefert. */
const VORSCHAU = { thema: "Gerade und ungerade", aufgaben: ["gerade:gerade-ungerade:7", "gerade:gerade-ungerade:12", "gerade:gerade-ungerade:5", "gerade:gerade-ungerade:20"] };

/** Sätze aus Daten (je Zahl ausgeschrieben, texte.json). */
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
/** Ruhe zwischen zwei Sätzen (Christian, 2026-11-16: ohne Abstand wirkte die Stimme gehetzt). */
const SATZ_PAUSE_MS = 600;
/** Wann der letzte Satz zu Ende war (performance.now()). */
let satzEnde = -Infinity;
/** @param {() => Promise<any>} sag @param {boolean} [verwerfbar] Sätze zur Wirkung (nicht das Zahlwort der Aufgabe) @returns {Promise<any>} */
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
const sagt = (text, { zeigen = false, verwerfbar = false } = {}) => (text ? spricht(() => blase.sage(text, { zeigen }), verwerfbar) : Promise.resolve("still"));

/** Der Erzähler (docs/stimme.md): beschreibt, was zu sehen ist, nie ein Urteil (grundsaetze.md 3.2). */
const erzaehler = {
  /** Das Zahlwort der Brief-Nummer als Aufnahme. @param {number} n */
  wort: (n) => sagt(TEXTE?.wort?.[n]),
  /** Nach einem Fehlversuch oder einer Hilfe: auf welcher Seite die Nummer wohnt. @param {number} n */
  wohnt: (n) => sagt(TEXTE?.wohnt?.[n], { verwerfbar: true }),
  /** Kofi steht bei der Nachbarnummer. @param {number} h */
  haelt: (h) => sagt(TEXTE?.haelt?.[h], { verwerfbar: true }),
  /** Was bei der Zahl auf dem Brief passiert: eins bleibt allein oder keins. @param {number} n */
  allein: (n) => sagt(TEXTE?.allein?.[n], { verwerfbar: true }),
  /** Nach einem Fehlversuch ein klarer Auftrag (Christian, 2026-11-16); fällt nach einem Tipp weg. */
  nochmal: () => spricht(() => blase.sage("Versuch es noch einmal."), true),
  /** Die erste Zehnerstange je Start zeigt ihre fünf Paare. */
  stange: () => spricht(() => blase.sage("Die Zehnerstange hat fünf Paare.")),
  /** Hilfe 1: die Probe; ein weiterer Tipp (die nächste Hilfestufe, das Wischen) lässt sie wegfallen, wenn sie noch nicht begonnen hat. @param {number} n */
  probe: (n) => sagt(TEXTE?.hilfe1?.[n], { zeigen: true, verwerfbar: true }),
  /** Hilfe 2: die Lösung, die das Kind selbst wischt. @param {number} n */
  loesung: (n) => sagt(TEXTE?.hilfe2?.[n], { zeigen: true, verwerfbar: true }),
  gehtNicht: () => blase.sage("Das Spiel geht gerade nicht."),
};

/**
 * Die Sätze der Einführung (docs/spielbau.md §8, Christian 2026-11-16: in Ruhe, als kleine Geschichte). Jeder steht als
 * feste Zeichenkette in blase.sage (für `npm run audio`); jeder Schritt wartet, bis der Satz zu Ende ist.
 */
const einleitung = {
  post: (/** @type {any} */ o) => spricht(() => blase.sage("Kofi fährt heute die Post aus.", o)),
  links: (/** @type {any} */ o) => spricht(() => blase.sage("Links wohnen die geraden Zahlen.", o)),
  paare: (/** @type {any} */ o) => spricht(() => blase.sage("Da steht alles in Paaren.", o)),
  rechts: (/** @type {any} */ o) => spricht(() => blase.sage("Rechts wohnen die ungeraden Zahlen.", o)),
  alleinEins: (/** @type {any} */ o) => spricht(() => blase.sage("Da bleibt immer eins allein.", o)),
  brief: (/** @type {any} */ o) => spricht(() => blase.sage("Kofi hat einen Brief für Nummer Vier.", o)),
  plaettchen: (/** @type {any} */ o) => spricht(() => blase.sage("Vier Plättchen, zwei Paare.", o)),
  faehrt: (/** @type {any} */ o) => spricht(() => blase.sage("Kofi fährt nach links.", o)),
  dran: (/** @type {any} */ o) => spricht(() => blase.sage("Jetzt bist du dran.", o)),
  drei: (/** @type {any} */ o) => spricht(() => blase.sage("Hier ist Nummer Drei.", o)),
  wisch: (/** @type {any} */ o) => spricht(() => blase.sage("Wisch den Brief zur passenden Seite.", o)),
  tipp: (/** @type {any} */ o) => spricht(() => blase.sage("Oder tipp den Brief an, dann die Seite.", o)),
  andere: (/** @type {any} */ o) => spricht(() => blase.sage("Wischst du zur anderen Seite?", o)),
  haelt: (/** @type {any} */ o) => spricht(() => blase.sage("Dann hält Kofi bei einer anderen Nummer.", o)),
  nochmal: (/** @type {any} */ o) => spricht(() => blase.sage("Probier es dann einfach noch einmal.", o)),
  lernen: (/** @type {any} */ o) => spricht(() => blase.sage("So lernst du gerade und ungerade Zahlen.", o)),
  los: (/** @type {any} */ o) => spricht(() => blase.sage("Jetzt geht es los.", o)),
};

/** Elternansicht (?eltern): beschreibend, von Stärken aus, kein Vergleich (3.3). @param {HTMLElement} feld */
function fuelleEltern(feld) {
  feld.innerHTML = `<p>Ihr Kind sieht einen Brief mit einer Hausnummer und wischt ihn auf die Straßenseite, auf der diese Nummer
    wohnt: links die geraden, rechts die ungeraden. Auf dem Brief liegen die Zehner als ganze goldene Zehnerstangen und die Einer
    als Plättchen, zu Paaren gestellt. Bleibt ein Plättchen allein, ist die Zahl ungerade; die Zehnerstangen gehen immer in
    Paaren auf, also entscheidet nur die letzte Ziffer. Wischt das Kind zur anderen Seite, hält Kofi bei der Nachbarnummer, und
    die Plättchen zeigen, warum.</p>
    <p>Welche Zahlen dran sind und was Ihr Kind schon kann, steht bei den Themen im Elternbereich.</p>`;
}

// --- Klänge (Web Audio, leise; Ton aus gilt) ---------------------------------------------------------
/** @type {AudioContext | null} */
let audio = null;
/** @returns {AudioContext | null} */
function kontext() {
  try {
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
/** Rauschen (Rollen, Klack) mit Filter. @param {number} ms @param {{ frequenz?: number, laut?: number, anschwellen?: number, spaeter?: number }} [o] */
function rauschen(ms, { frequenz = 520, laut = 0.05, anschwellen = 0.35, spaeter = 0 } = {}) {
  if (!leiste.ton) return;
  const a = kontext();
  if (!a) return;
  try {
    const sek = ms / 1000;
    const puffer = a.createBuffer(1, Math.ceil(a.sampleRate * sek), a.sampleRate);
    const daten = puffer.getChannelData(0);
    for (let i = 0; i < daten.length; i++) daten[i] = Math.random() * 2 - 1;
    const quelle = a.createBufferSource();
    quelle.buffer = puffer;
    const filter = a.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = frequenz;
    const g = a.createGain();
    const t = a.currentTime + spaeter;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(laut, t + sek * anschwellen);
    g.gain.exponentialRampToValueAtTime(0.0001, t + sek);
    quelle.connect(filter).connect(g).connect(a.destination);
    quelle.start(t);
  } catch {
    // still
  }
}
const klang = {
  /** Fahrradklingel: zwei helle Töne. */
  klingel: () => {
    ton(1320, { dauer: 0.12, typ: "sine", laut: 0.06 });
    ton(1760, { dauer: 0.2, typ: "sine", laut: 0.06, spaeter: 0.1 });
  },
  rollen: (/** @type {number} */ ms) => rauschen(ms),
  /** Die Klappe schnappt zu. */
  klack: () => {
    rauschen(70, { frequenz: 1800, laut: 0.1, anschwellen: 0.1 });
    ton(210, { dauer: 0.07, typ: "square", laut: 0.025 });
  },
  /** Das Schild leuchtet, das Licht geht an. */
  licht: () => {
    ton(784, { dauer: 0.18, typ: "sine", laut: 0.05 });
    ton(1047, { dauer: 0.3, typ: "sine", laut: 0.05, spaeter: 0.11 });
  },
  tick: () => ton(988, { dauer: 0.05, typ: "sine", laut: 0.04 }),
  /** Kurzes Bellen, freundlich. @param {number} [spaeter] */
  wuff: (spaeter = 0) => ton(420, { dauer: 0.13, typ: "triangle", laut: 0.07, gleiten: 0.6, spaeter }),
  /** Weiches Boing. */
  boing: () => ton(196, { dauer: 0.38, typ: "sine", laut: 0.06, gleiten: 1.5 }),
  fluegel: () => rauschen(260, { frequenz: 900, laut: 0.035, anschwellen: 0.5 }),
};

// =====================================================================================================
// STRASSE
// =====================================================================================================

const wenigBewegung = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Eine Einheit des Spielfelds in px (192 u breit). */
const einheit = () => szene.getBoundingClientRect().width / 192;

/** Laufende Wirkungen und Wartezeiten; Tippen und die nächste Aufgabe springen ans Ende. @type {(() => void)[]} */
let laufend = [];
function ueberspringeAlles() {
  while (laufend.length) {
    const l = laufend;
    laufend = [];
    for (const f of l) f();
  }
  kofi.halt();
}

/** Wartet ms oder bis zum Überspringen. @param {number} ms */
const warte = (ms) => new Promise((ok) => {
  const fertig = () => {
    clearTimeout(uhr);
    ok(undefined);
  };
  const uhr = setTimeout(fertig, ms);
  laufend.push(fertig);
});

/**
 * Eine Web-Animation, die beim Überspringen ans Ende springt (die Endlage bleibt stehen, fill forwards).
 * @param {Element} el @param {Keyframe[]} keyframes @param {KeyframeAnimationOptions} opt
 */
function anim(el, keyframes, opt) {
  if (typeof el.animate !== "function" || wenigBewegung()) {
    // ohne Bewegung: sofort am Ende
    const ende = keyframes[keyframes.length - 1];
    if (ende && el instanceof HTMLElement) for (const [k, v] of Object.entries(ende)) if (k !== "offset" && k !== "easing") /** @type {any} */ (el.style)[k] = v;
    return Promise.resolve();
  }
  const a = el.animate(keyframes, { fill: "forwards", ...opt });
  laufend.push(() => {
    // Eine abgebrochene (cancel) Animation bleibt aus: finish() brächte ihren Endzustand zurück.
    if (a.playState !== "running" && a.playState !== "paused") return;
    try {
      a.finish();
    } catch {
      // schon fertig
    }
  });
  return a.finished.then(() => undefined, () => undefined);
}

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

// --- Häuser ---------------------------------------------------------------------------------------------
/** Linke Kanten der vier Häuser je Seite (u). */
const HAUS_X = { links: [1, 21, 41, 61], rechts: [110, 130, 150, 170] };
const WAENDE = ["#F4E3C8", "#EBD5CF", "#DCE8D4", "#DDE4F0", "#F2E1B9"];
const DAECHER = ["#C97B63", "#8F6FA8", "#5E8FA8", "#B5654F", "#6FA37F"];
const TUEREN = ["#4F8FB3", "#B3315A", "#3DB98F", "#8C6FE0", "#F08A4B"];
const TINTE = "#3B2A6B";

/** Der Hund hinter dem Zaun (SVG) und die Katze auf der Mauer. */
const HUND_SVG = `<svg viewBox="0 0 32 26" aria-hidden="true"><g stroke="${TINTE}" stroke-width="0.9" stroke-linejoin="round" stroke-linecap="round">
  <g class="schwanz" style="transform-origin: 6px 14px"><path d="M7 15 Q1 12 2 6" fill="none" stroke-width="2.6"/></g>
  <ellipse cx="14" cy="18" rx="10" ry="6.4" fill="#D9A76A"/><rect x="8" y="20" width="3.2" height="5" rx="1.2" fill="#D9A76A"/><rect x="17.6" y="20" width="3.2" height="5" rx="1.2" fill="#D9A76A"/>
  <circle cx="23.4" cy="10.6" r="6.6" fill="#D9A76A"/><ellipse cx="29" cy="12.6" rx="3.2" ry="2.4" fill="#EBC795"/><circle cx="31.2" cy="11.8" r="1.1" fill="${TINTE}"/>
  <path d="M18.4 6 Q15.2 8.4 16.6 14 Q20 12.4 20.6 8 Z" fill="#8A5A3B"/><circle cx="24.6" cy="9" r="1" fill="${TINTE}" stroke="none"/></g></svg>`;
const KATZE_SVG = `<svg viewBox="0 0 26 24" aria-hidden="true"><g stroke="${TINTE}" stroke-width="0.9" stroke-linejoin="round" stroke-linecap="round">
  <g class="schwanz" style="transform-origin: 22px 20px"><path d="M21 21 Q27 18 25 11" fill="none" stroke-width="2.4"/></g>
  <path d="M5 22 Q5 12 13 12 Q21 12 21 22 Z" fill="#9AA0B8"/>
  <circle cx="13" cy="10" r="6.2" fill="#9AA0B8"/><path d="M7.6 7 L6.6 0.8 L11.6 4.2 Z M18.4 7 L19.4 0.8 L14.4 4.2 Z" fill="#9AA0B8"/>
  <circle cx="10.6" cy="9.6" r="1.1" fill="${TINTE}" stroke="none"/><circle cx="15.4" cy="9.6" r="1.1" fill="${TINTE}" stroke="none"/><path d="M12 12 L13 12.8 L14 12" fill="none" stroke-width="0.7"/></g></svg>`;

/** @typedef {import("./logik.js").Seite} Seite */
/** @type {Record<Seite, HTMLElement[]>} */
const haeuser = { links: [], rechts: [] };
/** Häuser mit Licht im Fenster, je Seite (Fortschritt der Runde, das Fenster bleibt hell). @type {Record<Seite, Set<number>>} */
const hell = { links: new Set(), rechts: new Set() };
/** Das Haus, vor dem Kofi zuletzt stand, je Seite (null: keins). @type {Record<Seite, number | null>} */
const davor = { links: null, rechts: null };

/** Das Haus i der Seite als Element: SVG, Schild, Briefkasten, Hund und Katze. @param {Seite} seite @param {number} i */
function baueHaus(seite, i) {
  const k = (seite === "links" ? 0 : 2) + i;
  const wand = WAENDE[(k * 2 + 1) % 5];
  const dach = DAECHER[(k * 3) % 5];
  const tuer = TUEREN[(k * 2) % 5];
  const el = document.createElement("div");
  el.className = `haus ${seite}`;
  el.style.left = `calc(${HAUS_X[seite][i]} * var(--u))`;
  el.innerHTML = `<svg viewBox="0 0 21 33" aria-hidden="true"><g stroke="${TINTE}" stroke-width="0.3" stroke-linejoin="round" stroke-linecap="round">
    <rect x="14.2" y="3.2" width="2.4" height="6" fill="#B08A6E"/>
    <rect x="2" y="12" width="17" height="21" fill="${wand}"/>
    <polygon points="0.8,12.4 10.5,3.4 20.2,12.4" fill="${dach}"/>
    <circle class="schein" cx="6.6" cy="17.4" r="5.2" stroke="none"/>
    <rect class="fenster-glas" x="3.8" y="14.6" width="5.6" height="5.6"/><path d="M6.6 14.6 V20.2 M3.8 17.4 H9.4" fill="none"/>
    <path d="M7.6 33 V25.6 Q10.5 22.4 13.4 25.6 V33 Z" fill="${tuer}"/><circle cx="12.2" cy="29.4" r="0.45" fill="#FFFCF7"/>
    <g fill="#FFFCF7"><rect x="0.4" y="29.6" width="1.5" height="3.4"/><rect x="2.6" y="29.6" width="1.5" height="3.4"/><rect x="4.8" y="29.6" width="1.5" height="3.4"/><rect x="14.7" y="29.6" width="1.5" height="3.4"/><rect x="16.9" y="29.6" width="1.5" height="3.4"/><rect x="19.1" y="29.6" width="1.5" height="3.4"/></g>
  </g></svg>
  <div class="schild"><span></span></div>
  <div class="kasten"><div class="pfosten"></div><div class="box"></div><div class="klappe"></div></div>
  <div class="hund">${HUND_SVG}</div><div class="katze">${KATZE_SVG}</div>`;
  return el;
}

/** Hügel und Bäume hinten (flach, Farben aus der Straßenwelt). */
function baueHinten() {
  const baum = (/** @type {number} */ x, /** @type {number} */ h, /** @type {string} */ f) => `<g><rect x="${x - 0.8}" y="${20 - h * 0.45}" width="1.6" height="${h * 0.45}" fill="#8A6A55"/><circle cx="${x}" cy="${20 - h * 0.62}" r="${h * 0.38}" fill="${f}"/></g>`;
  $("huegel").innerHTML = `<svg viewBox="0 0 192 20" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 20 V9 Q22 3 46 9 T96 7 T146 9 T192 6 V20 Z" fill="#DCCFE6"/>
    <path d="M0 20 V14 Q40 9 80 14 T160 13 T192 12 V20 Z" fill="#CFE3C6"/>
    ${baum(88, 12, "#8DBF86")}${baum(96, 15, "#7FB57A")}${baum(105, 11, "#9CC992")}${baum(60, 9, "#8DBF86")}${baum(140, 10, "#8DBF86")}
  </svg>`;
}

baueHinten();
for (const seite of /** @type {Seite[]} */ (["links", "rechts"])) {
  const ziel = $(`haeuser-${seite}`);
  for (let i = 0; i < HAEUSER; i++) {
    const h = baueHaus(seite, i);
    haeuser[seite].push(h);
    ziel.append(h);
  }
}

/** Das Haus an der Straße als Element. @param {Seite} seite @param {number} i */
const hausEl = (seite, i) => haeuser[seite][i];
/** Mitte des Briefkastens in u, bezogen auf das Spielfeld. @param {HTMLElement} haus */
function kastenMitte(haus) {
  const u = einheit();
  const f = szene.getBoundingClientRect();
  const r = /** @type {HTMLElement} */ (haus.querySelector(".kasten .box")).getBoundingClientRect();
  return { x: (r.left + r.width / 2 - f.left) / u, y: (r.top + r.height / 2 - f.top) / u, px: r.left + r.width / 2, py: r.top + r.height / 2 };
}

/** Alle Fenster dunkel, die Klappen offen, die Schilder leer (Beginn der Einführung). */
function dunkleHaeuser() {
  for (const s of /** @type {Seite[]} */ (["links", "rechts"])) {
    hell[s].clear();
    davor[s] = null;
    for (const h of haeuser[s]) {
      h.classList.remove("hell", "zu", "schild-an");
      for (const t of h.querySelectorAll(".hund, .katze")) /** @type {HTMLElement} */ (t).getAnimations().forEach((a) => a.cancel());
    }
  }
}

/** Alle Schilder werden wieder leer (die Nummer steht nur, solange Kofi dort hält). */
function schilderAus() {
  for (const s of /** @type {Seite[]} */ (["links", "rechts"])) for (const h of haeuser[s]) h.classList.remove("schild-an");
}

/** Das Schild eines Hauses leuchtet mit der Nummer (Kofi hält) oder wird wieder leer. @param {HTMLElement} haus @param {number | null} nr */
function schildAn(haus, nr) {
  const s = /** @type {HTMLElement} */ (haus.querySelector(".schild span"));
  if (nr === null) {
    haus.classList.remove("schild-an");
    return;
  }
  s.textContent = String(nr);
  haus.classList.add("schild-an");
}

// --- Kofi ----------------------------------------------------------------------------------------------------
/** Wo Kofis Mitte steht (u); die Straßenmitte ist 96. */
const MITTE = 96;
let kofiX = MITTE;
/** Wie weit neben der Mitte des Hauses Kofi hält (u): auf der Seite zur Straßenmitte, der Briefkasten liegt vor seinem Roller, Schild und Fenster bleiben frei. */
const HALT_ABSTAND = 17;
/** Breite eines Hauses (u). */
const HAUS_BREITE = 21;

kofiKoerper.innerHTML = `<div class="dreh" style="position:absolute;inset:0">${Runde.zeichne("kofi", { haltung: "stehen", ansicht: "profil", blick: "rechts", zubehoer: ["roller"] })}</div>`;
const kofiDreh = /** @type {HTMLElement} */ (kofiKoerper.querySelector(".dreh"));
const kofi = Runde.steuere(/** @type {SVGSVGElement} */ (kofiKoerper.querySelector("svg")), { tempo: 0.7 });
/** Kofis Schatten und Figur an die Stelle x (u), ohne Bewegung. @param {number} x */
function stelleKofi(x) {
  kofiX = x;
  for (const el of [kofiEl, kofiSchatten]) {
    el.getAnimations().forEach((a) => a.cancel());
    el.style.transform = `translate3d(${((x - MITTE) * einheit()).toFixed(1)}px, 0, 0)`;
  }
}
addEventListener("resize", () => stelleKofi(kofiX));

/** Dauer der letzten Fahrt (die Folge wartet entsprechend länger). */
let letzteFahrtMs = 0;
/**
 * Kofi fährt nach x (u), die Räder drehen sich nicht, der Körper rattert leicht. Blickt nach links, wenn er nach links fährt.
 * @param {number} nach @param {number} [ms]
 */
async function fahre(nach, ms = fahrtDauer(Math.abs(nach - kofiX))) {
  const von = kofiX;
  letzteFahrtMs = Math.abs(nach - von) < 0.5 ? 0 : ms;
  if (Math.abs(nach - von) < 0.5) return;
  kofiDreh.style.transform = nach < von ? "scaleX(-1)" : "";
  kofiX = nach;
  kofi.drehen("profil"); // nach einem Sprung oder Staunen fährt er wieder von der Seite gesehen
  if (wenigBewegung()) {
    stelleKofi(nach);
    return;
  }
  const u = einheit();
  const x0 = (von - MITTE) * u;
  const x1 = (nach - MITTE) * u;
  klang.rollen(ms);
  const weg = [{ transform: `translate3d(${x0.toFixed(1)}px, 0, 0)` }, { transform: `translate3d(${x1.toFixed(1)}px, 0, 0)` }];
  const opt = { duration: ms, easing: "cubic-bezier(0.4, 0, 0.3, 1)" };
  anim(kofiSchatten, weg, opt);
  // Rattern: der Körper hüpft leicht auf den Fugen des Gehwegs.
  const ratter = Array.from({ length: Math.max(3, Math.round(ms / 110)) }, (_, i) => ({ transform: `translateY(${i % 2 ? -0.35 * u : 0}px)` }));
  anim(kofiKoerper, ratter, { duration: ms, easing: "linear" });
  await anim(kofiEl, weg, opt);
  stelleKofi(nach);
  kofiKoerper.getAnimations().forEach((a) => a.cancel());
}

/** Kofi bremst und steht still (leichtes Einsinken des Körpers). */
async function bremse() {
  await anim(kofiKoerper, [{ transform: "none" }, { transform: "scale(1.03, 0.95)", offset: 0.45 }, { transform: "none" }], { duration: 260, easing: "ease-out" });
  kofiKoerper.getAnimations().forEach((a) => a.cancel());
}

/** Kofi hüpft mit dem Roller (Freude): der Körper im Bogen mit Landung, dazu die Arme hoch. */
async function huepfeKofi() {
  const u = einheit();
  kofi.bewegung("huepfen");
  const hoch = [
    { transform: "translateY(0) scale(1, 1)", easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
    { transform: `translateY(${(-9 * u).toFixed(1)}px) scale(0.98, 1.04)`, offset: 0.45, easing: "cubic-bezier(0.6, 0, 0.8, 0.3)" },
    { transform: "translateY(0) scale(1.05, 0.93)", offset: 0.8 },
    { transform: "translateY(0) scale(1, 1)" },
  ];
  anim(kofiSchatten, [{ opacity: 1 }, { opacity: 0.45, offset: 0.45 }, { opacity: 1 }], { duration: 640 });
  await anim(kofiEl, [{ ...hoch[0], transform: `translate3d(${((kofiX - MITTE) * u).toFixed(1)}px, 0, 0)` }, { ...hoch[1], transform: `translate3d(${((kofiX - MITTE) * u).toFixed(1)}px, ${(-9 * u).toFixed(1)}px, 0)` }, { ...hoch[2], transform: `translate3d(${((kofiX - MITTE) * u).toFixed(1)}px, 0, 0)` }], { duration: 640 });
  stelleKofi(kofiX);
}

// =====================================================================================================
// BRIEF
// =====================================================================================================

/** Welche Fassung der Brief zeigt (material, vorstellung, kopf; null: noch keine). @type {string | null} */
let bildStufe = null;

/**
 * Baut den Brief der Zahl n in der Fassung `stufe` (material: Plättchen zu Paaren gestellt, vorstellung: Plättchen verstreut,
 * kopf: nur die Zahl). Der Brief liegt noch nicht im Bild.
 * @param {number} n @param {string} stufe
 */
function baueBrief(n, stufe) {
  const m = materialVon(n);
  const z = Math.floor(n / 10);
  const el = document.createElement("div");
  el.className = "brief lernfeld";
  el.id = "brief";
  el.dataset.stufe = stufe;
  el.dataset.n = String(n);
  el.setAttribute("aria-label", `Brief mit der Nummer ${n}`);
  const gestellt = stufe === "material" ? " gestellt" : "";
  el.innerHTML = `<div class="nummer">${z ? `<span class="z">${z}</span>` : ""}<span class="e">${n % 10}</span></div>
    <div class="material">${m.zehner ? `<span class="gold"><ls-goldmaterial zahl="${m.zehner}"></ls-goldmaterial></span>` : ""}${m.einer ? `<ls-plaettchen anzahl="${m.einer}"${gestellt}></ls-plaettchen>` : ""}</div>`;
  return el;
}

/** Die Zahl steht beim Stufe kopf zuerst in der Mitte des Briefs (das Material kommt erst nach dem Wischen). @param {HTMLElement} brief */
function zentriereZahl(brief) {
  const zahl = /** @type {HTMLElement} */ (brief.querySelector(".nummer"));
  const rechne = () => brief.style.setProperty("--mitte", `${((brief.offsetWidth - zahl.offsetWidth) / 2 - zahl.offsetLeft).toFixed(1)}px`);
  rechne();
  document.fonts?.ready.then(rechne);
  if (!zahl.style.transition) zahl.style.transition = "transform 0.45s cubic-bezier(0.3, 1.3, 0.5, 1)";
}
const stileKopf = document.createElement("style");
stileKopf.textContent = `.brief[data-stufe="kopf"]:not(.zeigt) .nummer { transform: translateX(var(--mitte, 0px)); }
  @media (prefers-reduced-motion: reduce) { .brief .nummer { transition: none !important; } }`;
document.head.append(stileKopf);

/** Der Brief liegt im Bild und rutscht von oben herein. @param {HTMLElement} brief */
function legeBrief(brief) {
  vorne.append(brief);
  zentriereZahl(brief);
  const u = einheit();
  return anim(brief, [{ transform: `translateY(${(-34 * u).toFixed(1)}px)`, opacity: 0 }, { transform: `translateY(${(1.6 * u).toFixed(1)}px)`, opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(0.3, 0.9, 0.5, 1)" });
}

const plaettchenVon = (/** @type {HTMLElement} */ brief) => /** @type {any} */ (brief.querySelector("ls-plaettchen"));

/**
 * Das Material des Briefs zeigt sich nach dem Wischen in Paaren (§5, M7): beim Stufe kopf erscheint es, beim Stufe
 * vorstellung rücken die Plättchen zu Paaren. Wartet, bis die Plättchen stehen (oder ein Tipp abkürzt).
 * @param {HTMLElement} brief
 */
async function zeigePaare(brief) {
  brief.classList.add("zeigt");
  const p = plaettchenVon(brief);
  if (!p) return;
  if (!p.hasAttribute("gestellt")) {
    const ordnen = p.ordne(true);
    laufend.push(() => p.ueberspringe());
    await ordnen;
  }
}

/** Die Einerziffer leuchtet (der Brief zeigt, worauf es ankommt). @param {HTMLElement} brief @param {boolean} an */
function leuchteEiner(brief, an) {
  brief.querySelector(".nummer .e")?.classList.toggle("leuchtet", an);
}

/**
 * Die fünf Paare jeder Zehnerstange leuchten auf (die Stange bleibt ganz). Gemalt als Ringe über den Perlen; sie
 * erscheinen nacheinander.
 * @param {HTMLElement} brief
 */
function zeigeStangenPaare(brief) {
  const host = /** @type {HTMLElement | null} */ (brief.querySelector("ls-goldmaterial"));
  const huelle = /** @type {HTMLElement | null} */ (brief.querySelector(".gold"));
  const zahl = host ? Number(host.getAttribute("zahl")) : 0;
  const g = gold(zahl);
  if (!host || !huelle || !g || !g.stangen.length) return;
  loescheStangenPaare(brief);
  const massstab = host.getBoundingClientRect().height / (g.hoehe + 0.2);
  g.stangen.forEach((s, i) => {
    for (let p = 0; p < 5; p++) {
      const a = s.perlen[2 * p];
      const b = s.perlen[2 * p + 1];
      const ring = document.createElement("div");
      ring.className = "paarring";
      ring.style.left = `${((s.x - 0.78) * massstab).toFixed(1)}px`;
      ring.style.top = `${((a - 0.52 + 0.1) * massstab).toFixed(1)}px`;
      ring.style.width = `${(1.56 * massstab).toFixed(1)}px`;
      ring.style.height = `${((b - a + 1.04) * massstab).toFixed(1)}px`;
      huelle.prepend(ring);
      anim(ring, [{ opacity: 0, transform: "scale(0.85)" }, { opacity: 1, transform: "none" }], { duration: 220, delay: (i * 5 + p) * 140, easing: "ease-out", fill: "both" });
    }
  });
}
/** @param {HTMLElement} brief */
function loescheStangenPaare(brief) {
  brief.querySelectorAll(".paarring").forEach((r) => r.remove());
}

/**
 * Der Brief fliegt im Bogen in den Briefkasten (schrumpft, dreht sich leicht); mit `abprallen` prallt er von der Klappe ab und
 * wird eingesteckt. @param {HTMLElement} brief @param {HTMLElement} haus @param {{ hoch?: number, abprallen?: boolean }} [o]
 */
async function wirfBrief(brief, haus, { hoch = 24, abprallen = false } = {}) {
  const u = einheit();
  const k = kastenMitte(haus);
  const b = brief.getBoundingClientRect();
  const dx = k.px - (b.left + b.width / 2);
  const dy = k.py - (b.top + b.height / 2);
  const klein = 0.1;
  const flug = [
    { transform: "none", opacity: 1, easing: "cubic-bezier(0.3, 0.1, 0.6, 0.7)" },
    { transform: `translate(${(dx * 0.5).toFixed(1)}px, ${(dy * 0.5 - hoch * u).toFixed(1)}px) scale(0.4) rotate(-12deg)`, opacity: 1, offset: 0.5, easing: "cubic-bezier(0.4, 0, 0.9, 0.6)" },
    { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${klein}) rotate(4deg)`, opacity: 1 },
  ];
  if (!abprallen) {
    flug[2] = { ...flug[2], opacity: 0, offset: 1 };
    flug.splice(2, 0, { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${klein}) rotate(4deg)`, opacity: 1, offset: 0.92 });
    return anim(brief, flug, { duration: 540 });
  }
  // Abprallen: erst gegen die Klappe, hoch, ein Stück zurück, dann hinein.
  const kf = [
    flug[0],
    { ...flug[1], offset: 0.28 },
    { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${klein}) rotate(4deg)`, opacity: 1, offset: 0.4, easing: "ease-out" },
    { transform: `translate(${(dx - 6 * u).toFixed(1)}px, ${(dy - 9 * u).toFixed(1)}px) scale(0.22) rotate(-160deg)`, opacity: 1, offset: 0.62, easing: "ease-in" },
    { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${klein}) rotate(-340deg)`, opacity: 1, offset: 0.9 },
    { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${klein}) rotate(-340deg)`, opacity: 0, offset: 1 },
  ];
  return anim(brief, kf, { duration: 1100 });
}

/**
 * Kofi hält vor dem Briefkasten von `haus` (Kofi bremst, das Schild leuchtet, die Nummer erscheint).
 * @param {Seite} seite @param {number} i @param {number} nr @param {number} [ms]
 */
async function fahreZuHaus(seite, i, nr, ms) {
  const haus = hausEl(seite, i);
  davor[seite] = i;
  const mitte = HAUS_X[seite][i] + HAUS_BREITE / 2;
  await fahre(mitte + (seite === "links" ? HALT_ABSTAND : -HALT_ABSTAND), ms);
  schildAn(haus, nr);
  klang.licht();
  await bremse();
}

/** Kofi freut sich, nie zweimal gleich: Brief im Bogen (immer), dazu der Hund oder Kofis Sprung. @param {HTMLElement} haus @param {string} art */
function freue(haus, art) {
  if (art === "hund") {
    const hund = /** @type {HTMLElement} */ (haus.querySelector(".hund"));
    const schwanz = hund.querySelector(".schwanz");
    klang.wuff(0.1);
    klang.wuff(0.4);
    anim(hund, [{ opacity: 0, transform: "translateY(3rem)" }, { opacity: 1, transform: "translateY(-0.6rem)", offset: 0.35 }, { opacity: 1, transform: "none", offset: 0.5 }, { opacity: 1, transform: "none", offset: 0.88 }, { opacity: 0, transform: "translateY(3rem)" }], { duration: 1900, easing: "ease-out", fill: "none" });
    schwanz?.animate?.([{ transform: "rotate(-22deg)" }, { transform: "rotate(24deg)" }, { transform: "rotate(-22deg)" }], { duration: 300, iterations: 5 });
  } else if (art === "sprung") {
    huepfeKofi();
  } else {
    kofi.bewegung("nicken");
  }
}

/** Witz: die Katze auf der Mauer schaut dem Brief nach. @param {HTMLElement} haus */
function katzeSchaut(haus) {
  const katze = /** @type {HTMLElement} */ (haus.querySelector(".katze"));
  anim(katze, [{ opacity: 0, transform: "translateY(2rem)" }, { opacity: 1, transform: "none", offset: 0.25 }, { opacity: 1, transform: "none", offset: 0.8 }, { opacity: 0, transform: "translateY(2rem)" }], { duration: 1800, fill: "none" });
  katze.querySelector(".schwanz")?.animate?.([{ transform: "rotate(-14deg)" }, { transform: "rotate(16deg)" }, { transform: "rotate(-14deg)" }], { duration: 620, iterations: 3 });
}

let vorigeFreude = /** @type {string | null} */ (null);
let seitWitz = 0;
/** Die Wirkung der letzten Lösung (die Folge wartet darauf). @type {Promise<any>} */
let wirkungFertig = Promise.resolve();

/**
 * Wirkung einer richtigen Antwort (dauert etwa 2,5 s): Kofi klingelt und saust zu einem Haus der Seite, bremst, das Schild
 * leuchtet, der Brief fliegt im Bogen in den Briefkasten, die Klappe schnappt zu, im Fenster geht das Licht an, dazu Freude.
 * Auf Stufe kopf und vorstellung zeigen sich die Plättchen dabei in Paaren.
 * @param {HTMLElement} brief @param {number} n @param {{ freude?: boolean }} [o]
 */
async function wirkungRichtig(brief, n, { freude = true } = {}) {
  const seite = seiteVon(n);
  const i = waehleHaus(hell[seite], davor[seite]);
  const haus = hausEl(seite, i);
  const art = freude ? naechsteFreude(vorigeFreude) : null;
  if (art) vorigeFreude = art;
  let w = null;
  if (freude) {
    seitWitz++;
    w = witz(seitWitz);
    if (w) seitWitz = 0;
  }
  brief.classList.remove("angehoben", "markiert");
  klang.klingel();
  if (w === "doppelt") setTimeout(klang.klingel, 330);
  const paare = zeigePaare(brief);
  const fahrt = fahreZuHaus(seite, i, n);
  await Promise.all([fahrt, paare]);
  if (w === "katze") katzeSchaut(haus);
  klang.fluegel();
  await wirfBrief(brief, haus, { hoch: art === "bogen" ? 30 : 22, abprallen: w === "abprallen" });
  hell[seite].add(i);
  haus.classList.add("zu", "hell");
  klang.klack();
  klang.licht();
  if (art) freue(haus, art);
  if (w === "abprallen") kofi.bewegung("nicken");
  await warte(420);
}

/**
 * Wirkung einer Seite, die nicht passt: Kofi fährt trotzdem los und hält bei der Nachbarnummer (46 statt 47); das Schild
 * leuchtet, Kofi schaut verdutzt, auf dem Brief leuchtet die Einerziffer, die Plättchen rücken zu Paaren, eins bleibt allein
 * und wackelt (bei gerader Zahl nach rechts stehen alle in Paaren). Der Brief bleibt liegen. Danach die Sätze.
 * @param {HTMLElement} brief @param {number} n @param {Seite} seite @param {{ weg: boolean }} abbruch
 */
async function wirkungDaneben(brief, n, seite, abbruch) {
  const h = haltNummer(n, seite);
  const i = waehleHaus(hell[seite], davor[seite]);
  klang.klingel();
  await fahreZuHaus(seite, i, h);
  if (abbruch.weg) return;
  klang.boing();
  kofi.haltung("staunen", { ms: 200 });
  leuchteEiner(brief, true);
  await zeigePaare(brief);
  if (abbruch.weg) return;
  plaettchenVon(brief)?.wackle();
  await warte(260);
  if (abbruch.weg) return;
  kofi.haltung("nachdenken", { ms: 260 });
  // Hat das Kind schon weitergewischt, fallen die Sätze weg: sie kämen sonst nach der nächsten Aufgabe.
  erzaehler.haelt(h);
  erzaehler.allein(n);
  erzaehler.nochmal();
}

/** Der Stufenwechsel des Briefs sichtbar: Plättchen verstreut Kofi (vorstellung), das Material verschwindet in Kofis Jackentasche (kopf). */
async function wechsleBrief(brief, von, nach) {
  const u = einheit();
  const p = plaettchenVon(brief);
  const material = /** @type {HTMLElement | null} */ (brief.querySelector(".material"));
  if (nach === "kopf") {
    // Das Material wandert in die Tasche: zu Kofi hinauf, kleiner, weg.
    const kofiR = kofiEl.getBoundingClientRect();
    const m = material?.getBoundingClientRect();
    if (material && m) {
      const dx = kofiR.left + kofiR.width * 0.5 - (m.left + m.width / 2);
      const dy = kofiR.top + kofiR.height * 0.55 - (m.top + m.height / 2);
      kofi.bewegung("nicken");
      klang.fluegel();
      await anim(material, [{ transform: "none", opacity: 1 }, { transform: `translate(${(dx * 0.6).toFixed(1)}px, ${(dy * 0.6 - 6 * u).toFixed(1)}px) scale(0.5)`, opacity: 1, offset: 0.55, easing: "ease-in" }, { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(0.1)`, opacity: 0 }], { duration: WECHSEL_MS, easing: "ease-out" });
      material.getAnimations().forEach((a) => a.cancel());
    }
    brief.dataset.stufe = "kopf";
    brief.classList.remove("zeigt");
    zentriereZahl(brief);
    return;
  }
  const kommtAusKopf = von === "kopf";
  brief.dataset.stufe = nach;
  brief.classList.add("zeigt");
  if (nach === "vorstellung") {
    // Kofi pustet über den Brief, die Plättchen kullern auseinander.
    kofi.bewegung("nicken");
    klang.fluegel();
    if (kommtAusKopf) p?.removeAttribute("gestellt");
    if (p) {
      const ordnen = p.ordne(false);
      laufend.push(() => p.ueberspringe());
      await Promise.race([ordnen, warte(WECHSEL_MS)]);
    } else await warte(WECHSEL_MS * 0.5);
  } else {
    if (p) {
      const ordnen = p.ordne(true);
      laufend.push(() => p.ueberspringe());
      await Promise.race([ordnen, warte(WECHSEL_MS)]);
    } else await warte(WECHSEL_MS * 0.5);
  }
}

// =====================================================================================================
// AUFGABE
// =====================================================================================================

/** Der Brief der nächsten Aufgabe, falls ein Stufenwechsel ihn schon gelegt hat. @type {HTMLElement | null} */
let vorbereiteterBrief = null;
/** Der Brief, der gerade im Bild liegt. @type {HTMLElement | null} */
let brief = null;
/** Die erste Zehnerstange je Start zeigt ihre fünf Paare, einmal. */
let stangeGezeigt = false;

/**
 * @param {{ ziel: { key: string, thema?: string }, stufe?: string }} aufgabe
 * @param {{ passtNicht: () => void, geloest: (key: string) => void }} melde
 */
function stelleAufgabe(aufgabe, melde) {
  const ziel = geradeAus(aufgabe.ziel.key);
  if (!ziel) throw new Error(`Paare bilden: unbekannte Aufgabe ${aufgabe.ziel.key}`);
  const { n } = ziel;
  const stufe = aufgabe.stufe ?? "material";
  const richtig = seiteVon(n);
  const m = materialVon(n);

  let fertig = false;
  let loesungGezeigt = false;
  let hilfeGezeigt = false;
  let versuche = 0;
  /** Das Bild eines Fehlversuchs (Schild, leuchtende Einerziffer); die nächste Handlung räumt es weg. @type {(() => void) | null} */
  let fehlerBild = null;
  /** @type {(() => void) | null} */
  let loesen = null;

  const ohneMarkierung = () => {
    brief?.classList.remove("markiert");
    kreiden.links.classList.remove("markiert");
    kreiden.rechts.classList.remove("markiert");
    plaettchenVon(/** @type {HTMLElement} */ (brief))?.removeAttribute("hell");
  };
  const raeumeFehlerBild = () => {
    fehlerBild?.();
    fehlerBild = null;
  };

  /** Brief hinlegen (neu oder aus dem Stufenwechsel) und das Wischen anbinden. @param {boolean} [mitAnimation] */
  const zeige = (mitAnimation = true) => {
    loesen?.();
    brief?.remove();
    const b = vorbereiteterBrief && vorbereiteterBrief.dataset.n === String(n) ? vorbereiteterBrief : null;
    vorbereiteterBrief = null;
    if (b) {
      brief = b;
      zentriereZahl(brief);
    } else {
      brief = baueBrief(n, stufe);
      if (mitAnimation) legeBrief(brief);
      else {
        vorne.append(brief);
        zentriereZahl(brief);
      }
    }
    const diesen = brief;
    // Der Brief ist das Teil, die beiden Straßenseiten sind die Ziele (Wischen oder erst den Brief, dann die Seite antippen).
    loesen = ziehbar(diesen, {
      ziele: () => [zonen.links, zonen.rechts],
      beimAblegen(teil, zielEl) {
        wirf(zielEl === zonen.links ? "links" : "rechts", teil);
      },
    });
  };

  /** @param {Seite} seite @param {HTMLElement} teil */
  const wirf = (seite, teil) => {
    if (fertig || E.laeuft) {
      zurueck(teil);
      return;
    }
    // Die Antwort des Kindes steht fest, dann sieht es die Wirkung (G5).
    raeumeFehlerBild();
    ohneMarkierung();
    ueberspringeAlles();
    if (seite === richtig) {
      fertig = true;
      loesen?.();
      loesen = null;
      loescheStangenPaare(teil);
      // Gemeldet wird sofort (die Zeit der Aufgabe endet mit dem Wischen); die Wirkung läuft in der Zeit der Folge.
      melde.geloest(aufgabe.ziel.key);
      wirkungFertig = wirkungRichtig(teil, n).then(() => {
        if (sagtWohnt({ nr: stand.nr, versuche, hilfe: hilfeGezeigt ? 1 : 0 })) erzaehler.wohnt(n);
      });
      return;
    }
    // Passt nicht: Kofi hält bei der Nachbarnummer, nichts setzt zurück (N7); der Brief bleibt liegen.
    zurueck(teil);
    loescheStangenPaare(teil);
    versuche++;
    melde.passtNicht();
    const abbruch = { weg: false };
    const lauf = wirkungDaneben(teil, n, seite, abbruch);
    const haus = hausEl(seite, davor[seite] ?? 0);
    fehlerBild = () => {
      abbruch.weg = true;
      ueberspringeAlles();
      void lauf;
      schildAn(haus, null);
      leuchteEiner(teil, false);
      kofi.haltung("stehen", { ms: 200 });
    };
    if (loesungGezeigt) lauf.then(() => (fertig ? null : markiereLoesung()));
  };

  const markiereLoesung = () => {
    if (!brief) return;
    ohneMarkierung();
    brief.classList.add("markiert");
    kreiden[richtig].classList.add("markiert");
    zeigeStangenPaareUndMaterial(false);
  };

  /** Hilfe: das Material in Paaren zeigen; mit `nurMaterial` bleiben die Stangenringe weg. @param {boolean} mitStange */
  const zeigeStangenPaareUndMaterial = (mitStange) => {
    if (!brief) return;
    if (mitStange) zeigeStangenPaare(brief);
    const p = plaettchenVon(brief);
    brief.classList.add("zeigt");
    if (p && !p.hasAttribute("gestellt")) p.ordne(true);
    if (p && p.hasAttribute("gestellt") && m.allein) {
      p.setAttribute("hell", "");
      p.wackle();
    }
  };

  zeige();
  // Ein Tipp auf eine Straßenseite ohne angehobenen Brief tut nichts außer Hinweisen: der Brief wackelt und bekommt kurz den Ring (G12).
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let ringUhr;
  const ohneBrief = () => {
    if (fertig || !brief || E.laeuft || brief.classList.contains("angehoben")) return;
    const b = brief;
    b.classList.add("markiert");
    clearTimeout(ringUhr);
    ringUhr = setTimeout(() => { if (!loesungGezeigt) b.classList.remove("markiert"); }, 1100);
    if (!wenigBewegung()) b.animate?.([{ transform: "none" }, { transform: "rotate(-1.6deg)" }, { transform: "rotate(1.6deg)" }, { transform: "rotate(-0.8deg)" }, { transform: "none" }], { duration: 380 });
  };
  for (const zone of Object.values(zonen)) zone.addEventListener("click", ohneBrief, true);
  // Die Stimme sagt das Zahlwort, sobald der Brief da liegt; die erste Zehnerstange je Start zeigt ihre fünf Paare.
  erzaehler.wort(n);
  if (m.zehner > 0 && !stangeGezeigt && !E.laeuft) {
    stangeGezeigt = true;
    setTimeout(() => {
      if (fertig || !brief) return;
      brief.classList.add("zeigt");
      zeigeStangenPaare(brief);
      erzaehler.stange().then(() => setTimeout(() => (brief ? loescheStangenPaare(brief) : null), 700));
    }, 600);
  }
  aufraeumen = () => {
    for (const zone of Object.values(zonen)) zone.removeEventListener("click", ohneBrief, true);
    clearTimeout(ringUhr);
    loesen?.();
    loesen = null;
    fehlerBild = null;
    ohneMarkierung();
    brief?.remove();
    brief = null;
  };

  return {
    // Prüfstand: beide Seiten (ein ratendes Kind probiert beide). Die Reihenfolge ist egal, nur nach Hilfe 2 steht die gezeigte
    // Lösung vorn (der Prüfstand führt dann den ersten Zug mit Sonnenring aus); sonst steht die andere Seite vorn, damit auch
    // die Aufnahme des Fehlversuchs (filmstreifen.mjs wählt mit fester Saat meist den ersten Zug) etwas zu sehen bekommt.
    zuege() {
      if (fertig || !brief) return [];
      const seiten = loesungGezeigt ? seitenZuege(n) : [...seitenZuege(n)].reverse();
      return seiten.map((s) => ({ art: "ziehen", von: selektor(/** @type {HTMLElement} */ (brief)), nach: selektor(zonen[s]) }));
    },
    richtigerZug() {
      if (fertig || !brief) return null;
      return { art: "ziehen", von: selektor(brief), nach: selektor(zonen[richtig]) };
    },
    /** Nach der Einführung über „Anleitung“: der Brief liegt wieder da, die Hilfe steht wieder. */
    async zeigeWieder() {
      raeumeFehlerBild();
      zeige(false);
      if (loesungGezeigt) markiereLoesung();
      else if (hilfeGezeigt && brief) {
        // Hilfe 1 steht wieder da: die Probe (Paare der Zehnerstange, leuchtende Einerziffer), ohne den Satz noch einmal.
        brief.classList.add("zeigt");
        if (m.zehner > 0) zeigeStangenPaare(brief);
        leuchteEiner(brief, true);
      }
    },
    /** @param {1 | 2} hilfeStufe */
    hilfe(hilfeStufe) {
      if (fertig) return;
      raeumeFehlerBild();
      hilfeGezeigt = true;
      if (hilfeStufe === 1) {
        // Probe: bei Zahlen ab 10 gehen die Zehner auf (fünf Paare je Stange), dann leuchtet die Einerziffer; bei kleinen
        // Zahlen die Plättchen. Das Material liegt dabei lose da, wenn es noch nicht zu sehen war; gepaart wird nicht.
        if (brief) {
          brief.classList.add("zeigt");
          if (m.zehner > 0) zeigeStangenPaare(brief);
          leuchteEiner(brief, true);
          const hoert = erzaehler.probe(n);
          return hoert;
        }
        return;
      }
      // Lösung: die Plättchen rücken zu Paaren, das übrige zeigt sich; der Sonnenring liegt auf dem Brief und auf dem Kreidezeichen
      // der Seite; das Kind wischt selbst (L12).
      loesungGezeigt = true;
      if (brief) loescheStangenPaare(brief);
      markiereLoesung();
      return erzaehler.loesung(n);
    },
  };
}

/** Räumt die Bedienung der letzten Aufgabe ab (Kofi und die Straße bleiben stehen, wo sie sind). @type {() => void} */
let aufraeumen = () => {};
function raeumeAuf() {
  ueberspringeAlles();
  schilderAus();
  aufraeumen();
  aufraeumen = () => {};
}

/**
 * Vor einer Aufgabe: Wechselt die Fassung des Briefs (Stufe), geschieht es sichtbar in einer kurzen Szene (Regeln §8): der Brief
 * der kommenden Aufgabe liegt noch in der alten Fassung da, dann verändert er sich vor den Augen des Kindes. Erst danach beginnt
 * die Aufgabe. Ein Tipp irgendwo kürzt ab. Kofi rollt währenddessen in die Straßenmitte zurück.
 * @param {{ ziel: { key: string }, stufe?: string }} aufgabe
 */
async function bereiteBild(aufgabe) {
  const stufe = aufgabe.stufe ?? "material";
  stand.phase = "folge";
  ueberspringeAlles();
  fahre(MITTE, 650);
  const z = geradeAus(aufgabe.ziel.key);
  if (z && bildStufe !== null && bildStufe !== stufe) {
    const abmelden = beimTippen(ueberspringeAlles);
    try {
      const b = baueBrief(z.n, bildStufe);
      brief?.remove();
      vorne.append(b);
      zentriereZahl(b);
      brief = b;
      await legeBriefFertig(b);
      await wechsleBrief(b, bildStufe, stufe);
      b.dataset.stufe = stufe;
      vorbereiteterBrief = b;
      brief = null;
    } finally {
      abmelden();
    }
  }
  bildStufe = stufe;
}
/** Der Brief rutscht herein (für den Stufenwechsel) und liegt dann da. @param {HTMLElement} b */
function legeBriefFertig(b) {
  const u = einheit();
  return anim(b, [{ transform: `translateY(${(-34 * u).toFixed(1)}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "cubic-bezier(0.3, 1.2, 0.5, 1)" });
}

// =====================================================================================================
// EINFÜHRUNG im echten Spielbild (docs/spielbau.md §8, Idee §6)
// =====================================================================================================
// In Ruhe, als kleine Geschichte (Christian, 2026-11-16): Kofi fährt die Post aus; links wohnen die geraden Zahlen, da steht alles
// in Paaren, rechts die ungeraden, da bleibt eins allein. Beispiel Vier: Kofi wischt den Brief selbst nach links. Dann das Kind:
// Nummer Drei, der Sonnenring auf dem Brief und auf der rechten Seite, das Kind wischt selbst. Danach: was bei der anderen Seite
// passiert, was es lernt. Weiter geht es nur mit dem Tipp des Kindes beim Wischen, nie nach einer Zeit. Die Hilfe sagt den
// Schritt noch einmal. Nicht gebucht.

/**
 * Das Kind wischt den Brief zu einer Seite (Sonnenring auf dem Brief und der Seite); die andere Seite tut nichts. Jede Geste
 * ist ein Zug der Einführung (E.kind, für den Prüfstand). @param {HTMLElement} b @param {Seite} seite
 */
function kindWischt(b, seite) {
  /** @type {(() => void) | null} */
  let loesen = null;
  const getan = new Promise((ok) => {
    loesen = ziehbar(b, {
      ziele: () => [zonen.links, zonen.rechts],
      beimAblegen(teil, zielEl) {
        if (zielEl === zonen[seite]) ok(undefined);
        else zurueck(teil);
      },
    });
  });
  b.classList.add("markiert");
  kreiden[seite].classList.add("markiert");
  const zug = { art: "ziehen", von: selektor(b), nach: selektor(zonen[seite]) };
  return E.kind(zug, getan).finally(() => {
    loesen?.();
    b.classList.remove("markiert");
    kreiden[seite].classList.remove("markiert");
  });
}

/**
 * Spielt die Einführung (rahmen/einfuehrung-lauf.js: Sätze, Lesezeit ohne Ton, Hilfe, Prüfstand). Mit `r` gilt sie danach als
 * gesehen, und die Rundenzeit beginnt. Die Atempause zwischen den Sätzen macht die Sprechschlange (SATZ_PAUSE_MS).
 * @param {{ einfuehrungGesehen(): void, beginneZeit(): void }} [r]
 */
function einfuehrung(r) {
  const e = einleitung;
  const satz = E.satz;
  return E.spiele(async () => {
    try {
      ueberspringeAlles();
      // Kofi steht in der Straßenmitte, der Brief ist weg, die Fenster sind dunkel (kein plötzlich anderes Bild).
      brief?.remove();
      brief = null;
      vorbereiteterBrief = null;
      dunkleHaeuser();
      await fahre(MITTE, 700);
      bildStufe = "material";
      // Die Geschichte: links Paare, rechts eins allein.
      await satz(e.post);
      kreiden.links.classList.add("markiert");
      await satz(e.links);
      await satz(e.paare);
      kreiden.links.classList.remove("markiert");
      kreiden.rechts.classList.add("markiert");
      await satz(e.rechts);
      await satz(e.alleinEins);
      kreiden.rechts.classList.remove("markiert");
      // Das Beispiel Vier: Kofi wischt selbst.
      const vier = baueBrief(4, "material");
      brief = vier;
      await legeBrief(vier);
      await satz(e.brief);
      plaettchenVon(vier).setAttribute("hell", "");
      plaettchenVon(vier).classList.add("markiert");
      await satz(e.plaettchen);
      plaettchenVon(vier).classList.remove("markiert");
      plaettchenVon(vier).removeAttribute("hell");
      await Promise.all([wirkungRichtig(vier, 4, { freude: false }), satz(e.faehrt)]);
      // Jetzt das Kind: Nummer Drei nach rechts.
      await satz(e.dran);
      vier.remove();
      const drei = baueBrief(3, "material");
      brief = drei;
      await legeBrief(drei);
      await fahre(MITTE, 600);
      await satz(e.drei);
      await satz(e.wisch);
      const wischt = kindWischt(drei, "rechts");
      // Die Hilfe gilt schon während der Sätze des Schritts, bis das Kind gewischt hat.
      E.hilfe(() => satz(e.wisch).then(() => satz(e.tipp)), { bis: wischt });
      await satz(e.tipp);
      await wischt;
      await wirkungRichtig(drei, 3, { freude: false });
      // Was bei der anderen Seite passiert, was das Kind lernt.
      await satz(e.andere);
      await satz(e.haelt);
      await satz(e.nochmal);
      await satz(e.lernen);
      await satz(e.los);
    } finally {
      ueberspringeAlles();
      kreiden.links.classList.remove("markiert");
      kreiden.rechts.classList.remove("markiert");
      brief?.remove();
      brief = null;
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
/** ?stufenfolge=material,kopf,vorstellung nur im Testbetrieb: die Aufgaben der Runde wechseln reihum durch diese Stufen (Sichtprüfung der Wechselszenen); die Runde ist dann eine Vorschau. */
const PRUEF_FOLGE = testbetrieb() ? (params.get("stufenfolge") ?? "").split(",").filter((x) => ["material", "vorstellung", "kopf"].includes(x)) : [];
let folgeNr = 0;
/** @param {any} a */
const aufStufe = (a) => (a && PRUEF_FOLGE.length ? { ...a, stufe: PRUEF_FOLGE[folgeNr++ % PRUEF_FOLGE.length] } : a && PRUEF_STUFE ? { ...a, stufe: PRUEF_STUFE } : a);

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
// In der Einführung ist der richtige Zug das Wischen im Sonnenring (das Kind wischt selbst), sonst wie in der Vorlage.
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
// Christian, 2026-11-16: Das Kind entscheidet, sonst nichts – nur „Weiter“ und „Alle Spiele“ (kein Mitmach-Satz, kein
// Angebot „Mit echten Dingen“, kein Hinweis auf ein anderes Spiel). Der Satz der Spielzeit bleibt.
/** @param {{ zeit?: { schluss: boolean, satz: string | null } }} [optionen] */
async function zeigePause({ zeit = { schluss: false, satz: null } } = {}) {
  if (zeit.satz && leiste.ton) sage(zeit.satz);
  stand.phase = "pause";
  weiterOrt = ORTE.weiter;
  await pause.zeige({ ...zeit, echteDinge: null }); // „Alle Spiele“ navigiert selbst (speichert vorher), „Weiter“ löst auf
  stand.phase = "laden";
}

/**
 * Ein Thema ist gekonnt (Christian, 2026-11-16): statt der Pause der Bildschirm „Gekonnt“, Kofi feiert mit dem Kind.
 * @param {{ name: string, sprich?: string }} thema
 */
async function zeigeGekonnt(thema) {
  stand.phase = "pause"; // für den Prüfstand wie die Pause: der nächste Zug ist Weiter
  weiterOrt = "#gekonnt >>> ls-knopf.weiter";
  await gekonntEl.zeige({ thema, figur: "kofi" });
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
  const keys = [...VORSCHAU.aufgaben];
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
  const merke = { aufgabe: offeneAufgabe, hell: { links: new Set(hell.links), rechts: new Set(hell.rechts) } };
  await einfuehrung();
  // Zurück an den Ort vor der Einführung: die Fenster leuchten wieder wie vorher, die Aufgabe liegt wieder da.
  for (const s of /** @type {Seite[]} */ (["links", "rechts"])) {
    hell[s] = merke.hell[s];
    haeuser[s].forEach((h, i) => {
      h.classList.remove("hell", "zu", "schild-an");
      if (hell[s].has(i)) h.classList.add("hell", "zu");
    });
  }
  bildStufe = stand.lernstufe ?? "material";
  await fahre(MITTE, 700);
  await merke.aufgabe?.zeigeWieder();
  stand.phase = "aufgabe";
});

/** @param {boolean} vorschau */
async function spieleRunde(vorschau) {
  /** @type {any} */
  let r;
  try {
    r = await starteRunde(vorschau);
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
  const erste = geradeAus(aufgabe?.ziel?.key);

  // Das Spiel beginnt mit der Einführung im echten Spielbild (bei jedem Start; in der Vorschau nur mit ?einfuehrung).
  if (!einfuehrungGespielt && erste && (!vorschau || params.has("einfuehrung"))) {
    einfuehrungGespielt = true;
    await einfuehrung(r);
  } else if (erste) {
    // Später: hat sich das Thema geändert, sagt die Stimme es (ein Satz, Christian 2026-11-16).
    if (r.themaId && letztesThema && r.themaId !== letztesThema && r.sprich) await E.satz((o) => spricht(() => blase.sage(r.sprich, o)));
  }
  if (r.themaId) letztesThema = r.themaId;
  $("anleitung")?.removeAttribute("hidden");

  while (aufgabe) {
    raeumeAuf();
    const z = geradeAus(aufgabe.ziel.key);
    if (z) {
      leiste.setAttribute("thema", themaName(aufgabe.ziel.thema) ?? r.thema);
      await bereiteBild(aufgabe);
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
  const vorschau = ["pause", "hinweis", "eltern", "einfuehrung", "gekonnt"].some((p) => params.has(p)) || PRUEF_STUFE !== null || PRUEF_FOLGE.length > 0 || !c || nichtEingetragen;
  stand.vorschau = vorschau;
  if (!(await starteSpielzeit({ zaehlen: !vorschau }))) return;
  await new Promise((ok) => requestAnimationFrame(() => ok(undefined)));
  stelleKofi(MITTE);
  // ?gekonnt: der Bildschirm „Gekonnt“ mit einem Beispielthema (Vorschau)
  if (params.has("gekonnt")) await zeigeGekonnt({ name: "Gerade und ungerade", sprich: "Gerade und ungerade" });
  if (params.has("pause") || params.has("hinweis")) await zeigePause();
  await spieleRunde(vorschau);
}

start().catch((e) => {
  protokoll(`${SPIEL_ID}: ${/** @type {any} */ (e)?.message ?? e}`);
  stand.phase = "fehler";
  erzaehler.gehtNicht();
});
