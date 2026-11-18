// Vorlesen: die eine Stimme für alle Spiele. Einzige Stelle mit speechSynthesis und Audio.
// Hauptweg sind vorab erzeugte Audiodateien (spiele/audio/index.json, erzeugt mit werkzeuge/audio/).
// Fehlt zu einem Text die Datei, spricht die Systemstimme.
// Die Systemstimme spricht nie Zahlen: Text mit Ziffer bleibt still (sie spräche sie falsch oder verriete
// Lösungen). Ob eine Datei Zahlen enthalten darf, entscheidet das Sammel-Werkzeug, nicht dieses Modul.
// Die feste Wahl der Systemstimme liegt als Geräte-Einstellung "stimme": "" = automatisch (beste Stimme),
// "system" = keine Stimme vorgeben (das System wählt), sonst stimmSchluessel der Stimme.

import { audioSchluessel } from "./audio.js";
import { einstellung, ladeEinstellungen, setzeEinstellung } from "./einstellungen.js";
import { protokoll } from "./protokoll.js";

/** @typedef {{ name: string, voiceURI: string, lang: string }} Stimme */
/** @typedef {"gesprochen" | "still" | "abgebrochen"} SprichErgebnis */

// Eloquence- und Spaßstimmen von Apple (Eddy, Flo, Grandma, Reed, Sandy, Shelley, Zarvox …) klingen nach
// 90er-Synthesizer und fallen raus.
const SCHLECHT =
  /eddy|flo\b|grandma|grandpa|oma|opa|reed|rocko|sandy|shelley|eloquence|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph|novelty/i;

/**
 * Güte einer Stimme: Premium > Erweitert > kompakt; -1 für alte und Spaßstimmen.
 * @param {Stimme} v
 * @returns {number}
 */
export function stimmWert(v) {
  const n = v.name + " " + v.voiceURI;
  if (SCHLECHT.test(n)) return -1;
  let w = 0;
  if (/premium/i.test(n)) w += 40;
  else if (/enhanced|erweitert|verbessert|natural|neural/i.test(n)) w += 25;
  if (/google/i.test(n)) w += 15;
  if (/de[-_]DE/i.test(v.lang)) w += 5;
  if (/anna|helena|petra|marlene|katja|martin|markus|yannick|viktor/i.test(n)) w += 3;
  return w;
}

/**
 * Position + Name + Kennung: Safari meldet z. B. zwei „Anna“ (kompakt und Premium) mit gleicher Kennung.
 * @param {Stimme} v
 * @param {number} i
 * @returns {string}
 */
export function stimmSchluessel(v, i) {
  return i + "|" + v.name + "|" + v.voiceURI;
}

/**
 * @template {Stimme} T
 * @param {T[]} stimmen deutsche Stimmen in der Reihenfolge des Systems
 * @param {string} fest gespeicherte Wahl ("", "system" oder Schlüssel)
 * @returns {T | null} null = keine Stimme vorgeben
 */
export function waehleStimme(stimmen, fest) {
  if (fest === "system") return null;
  const i = stimmen.findIndex((v, k) => stimmSchluessel(v, k) === fest);
  if (i >= 0) return stimmen[i];
  return (
    stimmen
      .filter((v) => stimmWert(v) >= 0)
      .sort((a, b) => stimmWert(b) - stimmWert(a))[0] ?? null
  );
}

// ---------------------------------------------------------------- Web-Sprache

/** @returns {SpeechSynthesis | null} */
function synth() {
  const g = /** @type {any} */ (globalThis);
  return g.speechSynthesis && typeof g.SpeechSynthesisUtterance === "function" ? g.speechSynthesis : null;
}

/** @returns {SpeechSynthesisVoice[]} */
function deutscheStimmen() {
  try {
    return (synth()?.getVoices() ?? []).filter((v) => /^de/i.test(v.lang));
  } catch {
    return [];
  }
}

/** @type {Promise<void> | null} */
let geladen = null;
let istGeladen = false;
/** In dieser Seite gesetzte Wahl, gilt sofort (auch bevor die Einstellungen geladen sind). */
/** @type {string | null} */
let gesetzt = null;

/** @returns {Promise<void>} */
function bereit() {
  if (!geladen) {
    geladen = ladeEinstellungen()
      .catch((e) => protokoll("Stimme: Einstellungen nicht geladen: " + e))
      .then(() => {
        istGeladen = true;
        if (gesetzt !== null) setzeEinstellung("stimme", gesetzt);
      });
  }
  return geladen;
}

/** @returns {string} */
function wahl() {
  return gesetzt ?? String(einstellung("stimme", "") ?? "");
}

let beobachtet = false;
/** Meldet geänderte Stimmenlisten als Ereignis "stimmen" am window. */
function beobachte() {
  const s = synth();
  if (beobachtet || !s) return;
  beobachtet = true;
  try {
    s.addEventListener?.("voiceschanged", melde);
  } catch {
    // ohne Ereignis bleibt die Liste, wie sie beim ersten Aufruf war
  }
}

function melde() {
  try {
    /** @type {any} */ (globalThis).window?.dispatchEvent(new Event("stimmen"));
  } catch {
    // ohne window kein Ereignis
  }
}

// ---------------------------------------------------------------- Audiodateien

const AUDIO_BASIS = new URL("../audio/", import.meta.url);

/** @type {Promise<Map<string, string>> | null} Schlüssel → URL der Datei */
let audioIndex = null;
/** Texte ohne Datei, schon einmal protokolliert. */
const ohneDatei = new Set();

/** @returns {boolean} */
function kannAudio() {
  const g = /** @type {any} */ (globalThis);
  return typeof g.Audio === "function" && typeof g.fetch === "function";
}

/**
 * Lädt einmal das Verzeichnis der erzeugten Dateien. Fehlt es, bleibt es leer (Systemstimme).
 * @returns {Promise<Map<string, string>>}
 */
function ladeAudioIndex() {
  if (!audioIndex) {
    audioIndex = !kannAudio()
      ? Promise.resolve(new Map())
      : globalThis
          .fetch(new URL("index.json", AUDIO_BASIS))
          .then((r) => (r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status))))
          .then((d) => {
            /** @type {Record<string, { datei: string }>} */
            const texte = d?.texte ?? {};
            return new Map(
              Object.entries(texte).map(([k, v]) => [k, new URL(v.datei, AUDIO_BASIS).href]),
            );
          })
          .catch((e) => {
            // Wird die Seite verlassen (Haus, zurück), bricht der Browser den Abruf ab: kein Fehler des Verzeichnisses.
            if (!verlassen) protokoll("Audio-Verzeichnis nicht geladen: " + e);
            return new Map();
          });
  }
  return audioIndex;
}

/** @type {HTMLAudioElement | null} */
let audioLaeuft = null;

// Wird die Seite verlassen (Haus, „Alle Spiele“), bricht WebKit eine laufende Datei mit NotSupportedError ab. Das
// ist kein Fehler der Datei (der Name darf abgeschnitten werden, rahmen/leiste.js) und kommt nicht ins Protokoll.
// beforeunload, weil WebKit schon davor ablehnt, wo pagehide noch nicht kam; pageshow: zurück aus dem Verlauf.
let verlassen = false;
/** @type {any} */ (globalThis).window?.addEventListener?.("beforeunload", () => { verlassen = true; });
/** @type {any} */ (globalThis).window?.addEventListener?.("pageshow", () => { verlassen = false; });

let nummer = 0;
/** @type {((e: SprichErgebnis | "fehler") => void) | null} */
let laufend = null;
/** Text, der gerade gesprochen wird (für die Meldung „Satz abgeschnitten“). */
let laufenderText = "";
/** Zeitpunkt der letzten Eingabe des Kindes (Tippen, Taste). */
let letzteEingabe = 0;
/** So lange nach einer Eingabe darf ein neuer Satz den laufenden abbrechen: das Kind hat ihn weggetippt. */
const EINGABE_FENSTER_MS = 800;
/** Merkt eine Eingabe des Kindes (die Seite meldet Tippen und Tasten selbst; für Tests exportiert). */
export function merkeEingabe() {
  letzteEingabe = Date.now();
}
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("pointerdown", merkeEingabe, true);
  document.addEventListener("keydown", merkeEingabe, true);
}

/** Ruhe nach einem Satz, bevor der nächste wartende beginnt (Christian, 2026-11-16: sonst wirkt es gehetzt). */
export const SATZ_LUECKE_MS = 500;
/** Längstens so lange wartet ein Satz auf den vorigen (Notbremse; jede Datei endet spätestens nach Dauer + 2 s). */
const WARTE_MAX_MS = 20000;
/** Die Sätze nacheinander: jeder neue wartet auf das Ende des vorigen und die Lücke. */
let kette = Promise.resolve();
/** Steigt bei jedem Abbruch durch das Kind oder Stille; wartende Sätze einer älteren Runde fallen weg. */
let welle = 0;
/** @param {number} ms */
const schlafe = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** Bricht laufende Sprache ab. */
function brichAb() {
  nummer += 1;
  // Erst anhalten, dann melden: fertig() vergisst die laufende Datei.
  try {
    audioLaeuft?.pause();
  } catch {
    // nichts zu stoppen
  }
  audioLaeuft = null;
  const l = laufend;
  laufend = null;
  l?.("abgebrochen");
  try {
    synth()?.cancel();
  } catch {
    // nichts zu stoppen
  }
}

/**
 * Spielt eine Audiodatei ab. "fehler": nicht abspielbar, dann darf die Systemstimme einspringen.
 * @param {string} url
 * @returns {Promise<SprichErgebnis | "fehler">}
 */
function spieleDatei(url) {
  return new Promise((resolve) => {
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    let notbremse;
    /** @type {HTMLAudioElement | null} */
    let a = null;
    /** @param {SprichErgebnis | "fehler"} e */
    const fertig = (e) => {
      if (laufend !== fertig && e !== "abgebrochen") return;
      if (laufend === fertig) laufend = null;
      if (audioLaeuft === a) audioLaeuft = null;
      clearTimeout(notbremse);
      resolve(e);
    };
    /** @param {unknown} grund */
    const kaputt = (grund) => {
      if (laufend !== fertig) return;
      if (!verlassen) protokoll("Audiodatei nicht abspielbar (" + grund + "): " + url);
      fertig("fehler");
    };
    laufend = fertig;
    try {
      a = new Audio(url);
      audioLaeuft = a;
      a.onended = () => fertig("gesprochen");
      a.onerror = () => kaputt(a?.error?.code ?? "Fehler");
      // Notbremse, falls das Ende nie gemeldet wird: Dauer der Datei plus Luft, vorher 30 s.
      notbremse = setTimeout(() => fertig("gesprochen"), 30000);
      a.onloadedmetadata = () => {
        const d = a?.duration;
        if (laufend !== fertig || !Number.isFinite(d)) return;
        clearTimeout(notbremse);
        notbremse = setTimeout(() => fertig("gesprochen"), /** @type {number} */ (d) * 1000 + 2000);
      };
      Promise.resolve(a.play()).catch(kaputt);
    } catch (e) {
      kaputt(e);
    }
  });
}

/**
 * Liest einen Text vor: aus der erzeugten Datei, sonst mit der Systemstimme.
 * Löst auf, wenn die Stimme fertig ist, spätestens nach der Notbremse.
 * @param {string} text
 * @param {{ tempo?: number, hoehe?: number, variante?: string, datei?: boolean, beginn?: () => void }} [optionen]
 *   tempo und hoehe gelten nur für die Systemstimme; variante (z. B. "diktat") wählt eine eigene Datei;
 *   datei: false nimmt immer die Systemstimme (Probe im Elternbereich);
 *   beginn: wird gerufen, wenn der Satz an der Reihe ist (nach Warten und Lücke), nie für einen abgebrochenen.
 * @returns {Promise<SprichErgebnis>}
 */
export function sprich(text, optionen = {}) {
  // docs/spielbau.md §8: Ein Satz wird nie vom Spiel abgeschnitten, nur ein Tipp des Kindes darf ihn abbrechen
  // (Christian, 2026-11-16: hier durchgesetzt, für alle Spiele). Kommt der Satz kurz nach einer Eingabe (oder ist er
  // leer = Stille), bricht er ab, was läuft und was wartet. Sonst wartet er, bis der vorige zu Ende ist, dazu eine Lücke.
  const sofort = !text || verlassen || Date.now() - letzteEingabe <= EINGABE_FENSTER_MS;
  /** @type {Promise<SprichErgebnis>} */
  let p;
  if (sofort) {
    welle += 1;
    p = sprichJetzt(text, optionen);
  } else {
    const meine = welle;
    p = Promise.race([kette, schlafe(WARTE_MAX_MS)]).then(() => (meine !== welle ? "abgebrochen" : sprichJetzt(text, optionen)));
  }
  kette = p.then((e) => (e === "gesprochen" ? schlafe(SATZ_LUECKE_MS) : undefined), () => undefined);
  return p;
}

/**
 * Spricht sofort (bricht ab, was gerade läuft).
 * @param {string} text
 * @param {{ tempo?: number, hoehe?: number, variante?: string, datei?: boolean, beginn?: () => void }} [optionen]
 * @returns {Promise<SprichErgebnis>}
 */
async function sprichJetzt(text, { tempo = 0.85, hoehe = 1, variante = "", datei: mitDatei = true, beginn } = {}) {
  // Der Prüfstand sieht diese Zeile im Protokoll und meldet sie rot.
  if (laufend && laufenderText && !verlassen && text !== laufenderText && Date.now() - letzteEingabe > EINGABE_FENSTER_MS)
    protokoll(`Satz abgeschnitten: „${laufenderText}“ durch „${text}“`);
  brichAb();   // auch ein stiller Aufruf beendet, was gerade gesprochen wird
  laufenderText = text || "";
  if (!text) return "still";
  try {
    beginn?.();
  } catch (e) {
    protokoll("beginn fehlgeschlagen: " + e);
  }
  const meine = nummer;
  const index = mitDatei ? await ladeAudioIndex() : new Map();
  if (meine !== nummer) return "abgebrochen";
  const schluessel = audioSchluessel(text, variante);
  const datei = index.get(schluessel);
  if (datei) {
    const e = await spieleDatei(datei);
    if (e !== "fehler") return e;
    if (meine !== nummer) return "abgebrochen";
  } else if (index.size && !ohneDatei.has(schluessel)) {
    ohneDatei.add(schluessel);
    protokoll("Keine Audiodatei: " + schluessel);
  }
  return sprichSystem(text, tempo, hoehe, meine);
}

/**
 * Systemstimme (Web-Sprache), Rückfall ohne Audiodatei.
 * @param {string} text
 * @param {number} tempo
 * @param {number} hoehe
 * @param {number} meine Nummer des Aufrufs; ist sie veraltet, wurde abgebrochen
 * @returns {Promise<SprichErgebnis>}
 */
async function sprichSystem(text, tempo, hoehe, meine) {
  const s = synth();
  if (!s) return "still";
  if (/\d/.test(text)) {
    protokoll("Zahl nicht gesprochen: " + text);
    return "still";
  }
  beobachte();
  await bereit();
  if (meine !== nummer) return "abgebrochen";

  return new Promise((resolve) => {
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    let notbremse;
    /** @param {SprichErgebnis | "fehler"} e */
    const fertig = (e) => {
      if (laufend !== fertig && e !== "abgebrochen") return;
      if (laufend === fertig) laufend = null;
      clearTimeout(notbremse);
      resolve(e === "fehler" ? "still" : e);
    };
    laufend = fertig;
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "de-DE";
      u.rate = tempo;
      u.pitch = hoehe;
      const v = waehleStimme(deutscheStimmen(), wahl());
      if (v) u.voice = v;
      u.onend = () => fertig("gesprochen");
      u.onerror = (ev) => {
        if (ev?.error === "interrupted" || ev?.error === "canceled") return fertig("abgebrochen");
        protokoll("Vorlesen fehlgeschlagen: " + (ev?.error ?? ev));
        fertig("still");
      };
      // Notbremse, falls die Stimme nie „fertig“ meldet
      notbremse = setTimeout(() => fertig("gesprochen"), 8000 + 150 * text.length);
      s.speak(u);
    } catch (e) {
      protokoll("Vorlesen fehlgeschlagen: " + e);
      fertig("still");
    }
  });
}

/** @type {Map<string, Promise<number | null>>} Schlüssel → Dauer der Aufnahme in ms (oder null) */
const dauern = new Map();

/**
 * Wie lange die erzeugte Aufnahme eines Textes dauert (ms), damit ein Spiel Bewegung an die Stimme koppeln kann; null ohne
 * Aufnahme (Systemstimme) oder wenn sie sich nicht laden lässt. Lädt nur die Metadaten und merkt sich das Ergebnis (ein
 * Aufruf beim Stellen der Aufgabe wärmt zugleich den Abruf der Datei vor).
 * @param {string} text @param {string} [variante]
 * @returns {Promise<number | null>}
 */
export function dauerMs(text, variante = "") {
  const schluessel = audioSchluessel(text, variante);
  let p = dauern.get(schluessel);
  if (!p) {
    p = ladeAudioIndex().then((index) => {
      const url = index.get(schluessel);
      if (!url || !kannAudio()) return null;
      return new Promise((ok) => {
        try {
          const a = new Audio();
          const t = setTimeout(() => ok(null), 4000);
          a.preload = "auto";
          a.onloadedmetadata = () => {
            clearTimeout(t);
            ok(Number.isFinite(a.duration) ? Math.round(a.duration * 1000) : null);
          };
          a.onerror = () => {
            clearTimeout(t);
            ok(null);
          };
          a.src = url;
          a.load?.();
        } catch {
          ok(null);
        }
      });
    });
    dauern.set(schluessel, p);
  }
  return p;
}

/** Bricht laufende Sprache ab; ein wartendes sprich löst mit "abgebrochen" auf. */
export function stille() {
  welle += 1;
  brichAb();
}

/**
 * Deutsche Stimmen ohne alte und Spaßstimmen, mit der gerade gewählten markiert.
 * Bei "system" ist keine gewählt.
 * @returns {{ schluessel: string, name: string, gewaehlt: boolean }[]}
 */
export function stimmen() {
  beobachte();
  if (!istGeladen) bereit().then(melde);
  const alle = deutscheStimmen();
  const aktiv = waehleStimme(alle, wahl());
  return alle
    .map((v, i) => ({ v, schluessel: stimmSchluessel(v, i) }))
    .filter(({ v }) => stimmWert(v) >= 0)
    .map(({ v, schluessel }) => ({ schluessel, name: v.name, gewaehlt: v === aktiv }));
}

/**
 * Speichert die Wahl am Gerät: Schlüssel aus stimmen(), "system" oder "" (automatisch).
 * @param {string} schluessel
 * @returns {void}
 */
export function setzeStimme(schluessel) {
  gesetzt = schluessel;
  if (istGeladen) setzeEinstellung("stimme", schluessel);
  else bereit();
  melde();
}
