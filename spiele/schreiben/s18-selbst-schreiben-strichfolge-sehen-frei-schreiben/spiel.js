// S18 Selbst schreiben (Idee: docs/spiele/schreiben/s18-selbst-schreiben-strichfolge-sehen-frei-schreiben.md, Karte „Kreidebahn“, Neubau 2026-12-05).
// Ein ruhiges Schreibpult: Das Kind fährt die graue Ideallinie mit Stift oder Finger nach. Gezählt wird in dieser Reihenfolge:
// Ansatz (am Startpunkt), Richtung, Folge, Nähe zur Ideallinie, Größe. Die Tinte fließt nur, wo richtig angesetzt wird; nach dem
// Zeichen bekommt die eigene Linie Abschnitt für Abschnitt eine Farbe nach ihrem Abstand zur Ideallinie. Gelungenes trocknet und
// wandert als eigene Handschrift in „Mein Heft“. Keine Figur, kein Punktestand: Die Tinte und das Heft zeigen alles.
//
// Aufbau wie die Spielvorlage (spiele/vorlage/spiel.js, dort die Schritte zum eigenen Spiel):
//   SPIELWELT  Kennung, Aufgabenarten, Sätze des Erzählers, Klänge
//   AUFGABE    Blatt, Linie des Kindes, Nähe, Heft, Hilfe-Stufen, Wechsel
//   EINFÜHRUNG im echten Spielbild (docs/spielbau.md §8): ein i nachfahren, die Farbe der Nähe sehen, das i kommt ins Heft
//   RAHMEN     aus der Vorlage; die Lernsteuerung bestimmt die Länge der Runde
//
// Vorschau-Parameter wie in der Vorlage (?pause, ?hinweis, ?eltern, ?einfuehrung, ?thema=, ?pruefen, ?stufe=).

import "../../rahmen/leiste.js";
import "../../rahmen/blase.js";
import "../../rahmen/hilfe.js";
import "../../rahmen/pause.js";
import "../../rahmen/knopf.js";
import "../../rahmen/buchstabenhaus.js";
import "../../objekte/objekt.js";
import { meldePruefSchnittstelle, testbetrieb, fuehreAus as standardZug } from "../../rahmen/pruefen.js";
import { einfuehrungsLauf } from "../../rahmen/einfuehrung-lauf.js";
import { sperreTouch, protokoll, esc, lade, speichere } from "../../lernspiel.js";
import { sprich } from "../../kern/stimme.js";
import { runde, einmal } from "../../lernsteuerung.js";
import { starteSpielzeit, amRundenende, sage } from "../../rahmen/spielzeit.js";
import { aufgabenVon } from "../../aufgabenarten.js";
import { gleichmaessig } from "../../schrift/erkennen.js";
import { stiftFeld, stiftKnopf, zaehltAlsStift, stattDessen, kontaktGroesse } from "../../schrift/stift.js";
import { notiere } from "../../kern/testprotokoll.js";
import {
  BREITE, HOEHE, TIPP, mitLineatur, alsReihe, vorlageImBlatt, startVon, satzZu, punktBei, ansatz, strichUrteil, aufKind, naeheLaeufe,
  leiterStart, sprosse, nachAufgabe, PX_PRO_MM_STANDARD, heftEintrag, heftMit, heftVoll, HEFT_SEITE, pruefZug, pruefZuege, erkenne, ganzGeschrieben, laenge, saeubere, ABSCHLUSS_MS, WEITER_MS, ABRISS_MS, ABRISS_RADIUS, SPRUNG, HAND_KURZ, HAND_WEIT, startRadius, setztWeiter,
} from "./logik.js";

sperreTouch();

const $ = (/** @type {string} */ id) => /** @type {any} */ (document.getElementById(id));
const leiste = $("leiste");
const blase = $("blase");
const hilfe = $("hilfe");
const pause = $("pause");
const blatt = $("blatt");
const feld = $("feld");
const zeile = $("zeile");
const haus = $("haus");
const idealEl = $("ideal");
const duennEl = $("duenn");
const hinweiseEl = $("hinweise");
const spurKind = $("spur-kind");
const vorbildEl = $("vorbild");
const schritteEl = $("schritte");
const heftEl = $("heft");
const heftSeite = $("heft-seite");
const glas = $("glas");
const fluege = $("fluege");
const NS = "http://www.w3.org/2000/svg";

// =====================================================================================================
// SPIELWELT
// =====================================================================================================

/** Kennung des Spiels: steht einmal in der HTML-Datei an <ls-leiste spiel>. */
const SPIEL_ID = leiste.getAttribute("spiel");

/** Aufgabenarten (gilt nur, solange das Spiel nicht in spiele.json steht; dort steht dasselbe). */
const ARTEN = [{ art: "schreiben", stufen: ["material", "vorstellung", "kopf"] }];

/** Nach der Wirkung noch so lange, dann kommt die nächste Aufgabe (Tippen überspringt). */
const NACH_WIRKUNG_MS = 80;
/** Längstens so lange wartet die Folge auf das Ende der Wirkung (Idee §1: etwa 2,5 s, höchstens 3 s; mit Umblättern etwas mehr). */
const FOLGE_MAX_MS = 4200;

/** Nur Vorschau: Aufgaben, falls die Lernsteuerung nichts liefert. */
const VORSCHAU = { thema: "Schwünge und Buchstaben", aufgaben: ["schreiben:o", "schreiben:i", "schreiben:schwung-girlande", "schreiben:d"] };

/** Sätze aus Daten (der Laut oder Name je Zeichen, texte.json). */
const TEXTE = await fetch(new URL("texte.json", import.meta.url)).then((r) => r.json()).catch(() => null);

/** Die Daten einer Aufgabe aus ihrem Schlüssel (Vorschau, Einführung). @param {string} key */
const datenAus = (key) => aufgabenVon({ art: "schreiben", zeichen: [String(key).replace(/^schreiben:/, "")] })[0]?.daten ?? null;

/** @param {string | undefined} text @param {any} [o] */
const sagenText = (text, o) => (text ? blase.sage(text, o) : Promise.resolve("still"));

/** Der Erzähler (docs/stimme.md): beschreibt, was zu sehen ist, nie ein Urteil (grundsaetze.md 3.2). Jeder Satz eine feste Zeichenkette. */
const erzaehler = {
  /** Der Laut oder Name des Zeichens. @param {any} daten @param {boolean} sprechen */
  aufgabe: (daten, sprechen) => sagenText(TEXTE?.aufgabe?.[daten.zeichen], { sprechen }),
  hierFaengt: (/** @type {any} */ o) => blase.sage("Hier fängt es an.", o),
  hierWeiter: (/** @type {any} */ o) => blase.sage("Hier geht es weiter.", o),
  andersherum: (/** @type {any} */ o) => blase.sage("Andersherum.", o),
  erstStrich: (/** @type {any} */ o) => blase.sage("Erst der lange Strich.", o),
  erstBogen: (/** @type {any} */ o) => blase.sage("Erst der Bogen.", o),
  nochmal: (/** @type {any} */ o) => blase.sage("Versuch es noch einmal.", o),
  soGeht: (/** @type {any} */ o) => blase.sage("So geht es. Jetzt du.", o),
  ohneSpur: (/** @type {any} */ o) => blase.sage("Jetzt ohne graue Spur.", o),
  nurWort: (/** @type {any} */ o) => blase.sage("Jetzt hörst du nur das Wort.", o),
  gehtNicht: () => blase.sage("Das Spiel geht gerade nicht."),
};

/** Die Sätze der Einführung (docs/spielbau.md §8): in Ruhe, als kleine Geschichte, am Beispiel i. */
const einleitung = {
  blatt: (/** @type {any} */ o) => blase.sage("Auf dem Tisch liegt ein Blatt.", o),
  grau: (/** @type {any} */ o) => blase.sage("Darauf steht ein graues i.", o),
  punkt: (/** @type {any} */ o) => blase.sage("Am Punkt Nummer eins fängt es an.", o),
  pfeil: (/** @type {any} */ o) => blase.sage("Der Pfeil zeigt, wohin der Strich geht.", o),
  setz: (/** @type {any} */ o) => blase.sage("Setz den Stift auf den Punkt.", o),
  fahr: (/** @type {any} */ o) => blase.sage("Fahr den Strich nach unten nach.", o),
  tupfen: (/** @type {any} */ o) => blase.sage("Jetzt noch der Punkt.", o),
  nah: (/** @type {any} */ o) => blase.sage("Wo deine Linie nah ist, ist sie dunkelblau.", o),
  weit: (/** @type {any} */ o) => blase.sage("Wo sie danebengeht, wird sie gestrichelt.", o),
  heft: (/** @type {any} */ o) => blase.sage("Das i trocknet und kommt in dein Heft.", o),
  woanders: (/** @type {any} */ o) => blase.sage("Fängst du woanders an, kommt keine Tinte.", o),
  nochmal: (/** @type {any} */ o) => blase.sage("Dann probierst du es einfach noch einmal.", o),
  los: (/** @type {any} */ o) => blase.sage("Jetzt geht es los.", o),
};

/** Elternansicht (?eltern): beschreibend, von Stärken aus, kein Vergleich (3.3). @param {HTMLElement} feldEltern */
function fuelleEltern(feldEltern) {
  feldEltern.innerHTML = `<p>Auf einem Schreibpult liegt ein Blatt mit dem Buchstabenhaus: oben das Dach, in der Mitte das Erdgeschoss,
    unten der Keller. Ihr Kind fährt mit Stift oder Finger eine graue Ideallinie nach: einen Schwung, einen Buchstaben oder eine Ziffer.
    Der grüne Startpunkt mit der Nummer und der Pfeil zeigen, wo es anfängt und wohin der Strich geht.</p>
    <p>Geprüft wird in dieser Reihenfolge: Ansatz (am Startpunkt), Strichrichtung, Strichfolge, Nähe zur Ideallinie und Größe. Schönheit,
    Druck und Tempo zählen nicht. Setzt Ihr Kind woanders an, kommt keine Tinte; läuft ein Strich andersherum, bleibt er blass. Nach dem
    Zeichen bekommt die eigene Linie Abschnitt für Abschnitt eine Farbe nach ihrem Abstand zur Ideallinie: dunkelblau nah, hellblau etwas
    daneben, orange und gestrichelt weit daneben. Gelungene Zeichen trocknen und füllen „Mein Heft“.</p>
    <p>Zuerst liegt die ganze Ideallinie da, später nur noch die Startpunkte, zuletzt hört Ihr Kind nur das Zeichen und schreibt frei. Die
    Schrift wird mit dem Können kleiner und genauer. Mit Stift und Papier schreiben bleibt die Einladung zum Mitmachen.</p>
    <p>Welche Zeichen dran sind und was Ihr Kind schon kann, steht bei den Themen im Elternbereich.</p>`;
}

/**
 * Pause (K1, K8): die Einladung zum Mitmachen mit Stift und Papier (Idee §6).
 * @param {HTMLElement} karte @param {boolean} ton
 */
function fuelleSachmoment(karte, ton) {
  karte.replaceChildren();
  const bilder = document.createElement("div");
  bilder.className = "zettel";
  const papier = `<svg viewBox="0 0 120 140"><rect x="10" y="8" width="100" height="124" rx="6" fill="#FFFBF0" stroke="#3B2A6B" stroke-width="5"/><path d="M28 50 L92 50 M28 80 L92 80 M28 110 L70 110" stroke="#C9C2D9" stroke-width="5" stroke-linecap="round"/></svg>`;
  const stift = `<svg viewBox="0 0 60 140"><path d="M30 130 L18 100 L18 14 Q18 8 24 8 L36 8 Q42 8 42 14 L42 100 Z" fill="#F26B5B" stroke="#3B2A6B" stroke-width="5" stroke-linejoin="round"/><path d="M18 100 L42 100" stroke="#3B2A6B" stroke-width="5"/></svg>`;
  bilder.innerHTML = papier + stift;
  const satz = document.createElement("p");
  satz.textContent = "Probier es mit Stift auf Papier.";
  karte.append(bilder, satz);
  if (ton) sprich("Probier es mit Stift auf Papier.");
}

// --- Klänge (Web Audio, leise; Ton aus gilt) ---------------------------------------------------------
/** @type {AudioContext | null} */
let audio = null;
const kontext = () => {
  audio ??= new AudioContext();
  if (audio.state === "suspended") audio.resume().catch(() => {});
  return audio;
};
/** @param {number} hz @param {{ dauer?: number, typ?: OscillatorType, laut?: number, gleiten?: number, spaeter?: number }} [o] */
function ton(hz, { dauer = 0.13, typ = "triangle", laut = 0.07, gleiten = 0, spaeter = 0 } = {}) {
  if (!leiste.ton) return;
  try {
    const a = kontext();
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
/** Gefiltertes Rauschen: Papier. @param {number} dauer s @param {number} hz Mitte des Filters @param {number} laut @param {number} [spaeter] */
function rauschen(dauer, hz, laut, spaeter = 0) {
  if (!leiste.ton) return;
  try {
    const a = kontext();
    const n = Math.max(1, Math.floor(a.sampleRate * dauer));
    const puffer = a.createBuffer(1, n, a.sampleRate);
    const d = puffer.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (0.55 + 0.45 * Math.sin(i / 90));
    const quelle = a.createBufferSource();
    quelle.buffer = puffer;
    const filter = a.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = hz;
    filter.Q.value = 0.9;
    const g = a.createGain();
    const t = a.currentTime + spaeter;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(laut, t + Math.min(0.05, dauer / 3));
    g.gain.setValueAtTime(laut, t + Math.max(0.05, dauer - 0.08));
    g.gain.linearRampToValueAtTime(0.0001, t + dauer);
    quelle.connect(filter).connect(g).connect(a.destination);
    quelle.start(t);
  } catch {
    // ohne Web Audio: still
  }
}
/** Das Kratzen der Feder: ein Rauschen, dessen Lautstärke und Höhe dem Tempo des Stifts folgen. @returns {{ tempo: (v: number) => void, ende: () => void } | null} */
function kratzen() {
  if (!leiste.ton) return null;
  try {
    const a = kontext();
    const n = a.sampleRate;
    const puffer = a.createBuffer(1, n, a.sampleRate);
    const d = puffer.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.sin(i / 70));
    const quelle = a.createBufferSource();
    quelle.buffer = puffer;
    quelle.loop = true;
    const filter = a.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 2400;
    filter.Q.value = 0.8;
    const g = a.createGain();
    g.gain.value = 0.0001;
    quelle.connect(filter).connect(g).connect(a.destination);
    quelle.start();
    return {
      /** @param {number} v Einheiten je Sekunde */
      tempo(v) {
        const t = a.currentTime;
        g.gain.setTargetAtTime(Math.min(0.05, 0.004 + v * 0.00012), t, 0.03);
        filter.frequency.setTargetAtTime(1900 + Math.min(2200, v * 6), t, 0.05);
      },
      ende() {
        g.gain.setTargetAtTime(0.0001, a.currentTime, 0.03);
        setTimeout(() => { try { quelle.stop(); } catch { /* schon gestoppt */ } }, 200);
      },
    };
  } catch {
    return null;
  }
}
const klang = {
  /** Ein Punkt: weiches Tupfen. */
  tupf: () => ton(310, { dauer: 0.09, typ: "sine", laut: 0.08, gleiten: 0.7 }),
  /** Der Startpunkt pulsiert: ein leiser Ton. */
  puls: () => ton(660, { dauer: 0.12, typ: "sine", laut: 0.04 }),
  /** Die nasse Tinte glänzt: ein heller Glanzton. */
  glanz: () => { ton(1568, { dauer: 0.22, typ: "sine", laut: 0.04 }); ton(2093, { dauer: 0.26, typ: "sine", laut: 0.03, spaeter: 0.07 }); },
  /** Das Zeichen landet im Heft. */
  landen: () => ton(220, { dauer: 0.1, typ: "sine", laut: 0.07, gleiten: 0.6 }),
  /** Papierrascheln beim Umblättern. */
  raschel: () => { rauschen(0.32, 3400, 0.04); rauschen(0.2, 2400, 0.03, 0.18); },
  /** Ein Bläschen macht Plopp. */
  plopp: () => { ton(740, { dauer: 0.1, typ: "sine", laut: 0.08, gleiten: 0.55 }); ton(1100, { dauer: 0.06, typ: "sine", laut: 0.03, spaeter: 0.04 }); },
  /** Jeder Tipp bekommt eine Antwort. */
  wackeln: () => rauschen(0.12, 1500, 0.035),
};

// =====================================================================================================
// AUFGABE
// =====================================================================================================

const wenigBewegung = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// --- Läufe: jede Wirkung läuft in einem Lauf; Tippen und die nächste Aufgabe springen ans Ende ---------------
/** @typedef {{ skip: boolean, anims: Set<Animation>, uhren: Set<() => void> }} Lauf */
/** @type {Lauf} */
let lauf = { skip: false, anims: new Set(), uhren: new Set() };

/** Beginnt einen neuen Lauf (der alte springt ans Ende). @returns {Lauf} */
function neuerLauf() {
  ueberspringeAlles();
  lauf = { skip: wenigBewegung(), anims: new Set(), uhren: new Set() };
  return lauf;
}
/** Alles, was läuft, ist sofort im Endzustand; was danach kommt, ebenso. */
function ueberspringeAlles() {
  lauf.skip = true;
  for (const a of [...lauf.anims]) {
    try { a.finish(); } catch { /* schon fertig */ }
  }
  for (const f of [...lauf.uhren]) f();
}
/** Warten und Bewegen an einen bestimmten Lauf gebunden. @param {Lauf} L */
function mit(L) {
  /** @param {number} ms */
  const warte = (ms) => new Promise((ok) => {
    if (L.skip) return ok(undefined);
    const fertig = () => { clearTimeout(t); L.uhren.delete(fertig); ok(undefined); };
    const t = setTimeout(fertig, ms);
    L.uhren.add(fertig);
  });
  /**
   * Spielt eine Animation, setzt danach den Endzustand als Stil und räumt sie ab.
   * @param {HTMLElement | SVGElement} el @param {Keyframe[]} frames @param {number} ms @param {Record<string, string>} [ende]
   * @param {{ easing?: string, verzoegerung?: number }} [o]
   */
  const bewege = async (el, frames, ms, ende = {}, { easing = "ease-in-out", verzoegerung = 0 } = {}) => {
    if (L.skip || typeof el.animate !== "function") {
      Object.assign(el.style, ende);
      return;
    }
    const a = el.animate(frames, { duration: ms, easing, delay: verzoegerung, fill: "forwards" });
    L.anims.add(a);
    await a.finished.catch(() => undefined);
    L.anims.delete(a);
    Object.assign(el.style, ende);
    a.cancel();
  };
  return { warte, bewege };
}

/** Tasten, die eine Folge oder Szene abkürzen (wie ein Tipp). */
const KUERZT = new Set(["Enter", " ", "Escape"]);
/**
 * Ruft fn beim nächsten Tipp irgendwo auf der Seite oder bei Enter, Leertaste, Escape (Regeln §1).
 * @param {() => void} fn @returns {() => void} abmelden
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

/** @typedef {[number, number]} Punkt */

// --- Das Blatt: Maße, Umrechnung zwischen Haus-Einheiten und Bildschirm ---------------------------------------
/** Pixel je Haus-Einheit und Lage des Feldes. */
function mass() {
  const r = feld.getBoundingClientRect();
  return { r, k: r.width / BREITE };
}
/** @param {Punkt} p Haus-Einheiten → Bildschirm */
function nachClient(p) {
  const { r, k } = mass();
  return { x: r.left + p[0] * k, y: r.top + p[1] * k };
}
/** @param {number} cx @param {number} cy @returns {Punkt} */
function vonClient(cx, cy) {
  const { r, k } = mass();
  return [(cx - r.left) / k, (cy - r.top) / k];
}

/** @param {string} tag @param {Record<string, string | number>} attr */
function svgEl(tag, attr) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attr)) el.setAttribute(k, String(v));
  return el;
}
/** Der Pfad eines Strichs; ein Punkt (Tupfer) wird ein kurzer Strich, damit die runde Kappe ihn zeigt. @param {Punkt[]} p */
const pfadD = (p) => (p.length === 1 ? `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)} l0.01 0` : `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L")}`);

const TINTE = "#24399A";
const TINTE_HELL = "#7C9CE8";
const TINTE_WEIT = "#E8892B";
const BLASS = "#B9B3C9";
const KONTUR = "#3B2A6B";
const START = "#2E8F5B";
const SPUR_BREIT = "#D8D3E2";
const SPUR_MITTE = "#9C93B5";
const SPUR_DUENN = "#6B5C96";

/** @param {SVGElement} p @param {Record<string, string | number>} extra */
const stil = (p, extra) => { for (const [k, v] of Object.entries(extra)) p.setAttribute(k, String(v)); return p; };
const LINIE = { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" };

// --- Größenleiter und Eichung ---------------------------------------------------------------------------------
/** Pixel je Millimeter (Eichung im Elternbereich; ohne Eichung 96 dpi). */
let pxProMm = PX_PRO_MM_STANDARD;
/** @type {import("./logik.js").Leiter} */
let leiter = leiterStart();
/** @type {{ eintraege: any[], seiten: number }} */
let heft = { eintraege: [], seiten: 0 };

/** Setzt die Bandhöhe nach der Leiter; ein Wechsel ist sichtbar: die Lineatur wächst oder schrumpft in 0,6 s. @param {boolean} animiere */
function wendeGroesse(animiere) {
  const { mm, faktor } = sprosse(leiter);
  B.faktor = faktor;
  const vorher = feld.getBoundingClientRect().width;
  document.documentElement.style.setProperty("--mm-band", `${mm * pxProMm}px`);
  const nachher = feld.getBoundingClientRect().width;
  if (animiere && vorher > 0 && Math.abs(nachher - vorher) > 2 && !wenigBewegung() && typeof blatt.animate === "function") {
    blatt.animate([{ transform: `translateX(-50%) scale(${vorher / nachher})` }, { transform: "translateX(-50%) scale(1)" }], { duration: 600, easing: "ease-in-out" });
  }
}

// --- Zustand der Aufgabe ----------------------------------------------------------------------------------------
const B = {
  nr: 0,
  lage: /** @type {"leer" | "start" | "fertig"} */ ("leer"),
  stufe: "material",
  /** Der Schritt der Aufgabe (Rückmeldung 2026-12-06): zeigen (die Hand schreibt das ganze Zeichen vor), nachfahren, selbst. */
  schritt: /** @type {"zeigen" | "nachfahren" | "selbst"} */ ("nachfahren"),
  /** Wie viele Striche der Vorlage die Hand schon ganz gezeigt hat. */
  gezeigteStriche: 0,
  /** Darf das Kind schreiben? (Nicht beim Zeigen und nicht beim Wechsel der Schritte.) */
  eingabe: true,
  /** Zeit, die nicht dem Kind gehört (Zeigen, Wechsel): zählt nicht für sein Tempo. */
  fremdMs: 0,
  /** Ein Strich, den das System abgebrochen hat (pointercancel): bleibt stehen und kann weitergehen. @type {null | NonNullable<typeof B.offen> & { abgebrochen?: number, uhr?: number, abriss?: boolean }} */ halb: null,
  /** @type {any} */ daten: null,
  /** @type {Punkt[][]} */ vor: [],
  frei: false,
  ausrichten: false,
  faktor: 1,
  /** Angenommene Striche des Kindes (Haus-Einheiten). @type {Punkt[][]} */ striche: [],
  /** Der Strich, der gerade läuft. @type {null | { abrisse?: number, spruenge?: number, punkte: Punkt[], zeiger: number, typ: string, groesse: number, klasse: "richtig" | "reihenfolge" | "daneben" | "frei" | "ignoriert", index: number, g: SVGElement | null, pfad: SVGElement | null, rand: SVGElement | null, kratz: ReturnType<typeof kratzen>, t: number }} */ offen: null,
  ignoriereBis: 0,
  /** Nach einem Fehlversuch gehören Striche, die gleich folgen (ein Zug mit mehreren Strichen), zu demselben Versuch. */
  nachFehlBis: 0,
  /** Kontakte, die warten, ob der laufende die ruhende Hand ist. @type {Map<number, { punkte: Punkt[], typ: string, groesse: number }>} */ wartend: new Map(),
  letzterEnde: 0,
  imDaneben: false,
  fehltUhr: 0,
  /** @type {null | { pruefe: () => void, tastatur: () => void, verwerfe: (o: any) => void }} */ hand: null,
  /** @type {string | null} */ letzteStufe: null,
  schonung: false,
  ansatzFehl: 0,
  ansatzGesagt: false,
  hilfe1: false,
  hilfe2: false,
  /** Hilfe, die beim Zeigen getippt wurde (0, 1, 2). */ hilfeVorgemerkt: 0,
  /** Liegt ein Strich in falscher Reihenfolge im Blatt? */ ausOrdnung: false,
  nachFehler: false,
  freude: 0,
  /** Die Wirkung einer Aufgabe: ein Zähler, damit eine abgebrochene nichts mehr hinlegt. */
  wirk: 0,
  /** @type {Element[]} */ ringAuf: [],
  /** Einführung: hält die Wirkung nach dem Färben an, bis die Sätze dazu gesagt sind. @type {Promise<unknown>} */ demoHalt: Promise.resolve(),
  demoFrei: () => {},
};
let wirkungFertig = /** @type {Promise<unknown>} */ (Promise.resolve());

/** Das Buchstabenhaus (Lernzeichen <ls-buchstabenhaus>, D10); Schwünge zuerst frei auf heller Fläche. @param {boolean} lineatur */
function zeichneHaus(lineatur) {
  haus.toggleAttribute("frei", !lineatur);
}

// --- Ideallinie, Startpunkte, Pfeile -------------------------------------------------------------------------------
/** Die graue, breite Spur (hell) mit einer feinen gestrichelten Mitte; ein Punkt wird ein grauer Tupfer. @param {Punkt[][]} vor */
function legeIdeal(vor) {
  idealEl.replaceChildren();
  vor.forEach((s, i) => {
    const g = svgEl("g", { "data-i": i });
    if (s.length === 1) g.append(svgEl("circle", { cx: s[0][0], cy: s[0][1], r: 10, fill: SPUR_BREIT }));
    else {
      g.append(stil(svgEl("path", { d: pfadD(s) }), { ...LINIE, stroke: SPUR_BREIT, "stroke-width": 20 }));
      g.append(stil(svgEl("path", { d: pfadD(s) }), { ...LINIE, stroke: SPUR_MITTE, "stroke-width": 1.8, "stroke-dasharray": "3 7" }));
    }
    idealEl.append(g);
  });
}

/** Grüner Startpunkt mit Nummer und Pfeil je Strich; der Sonnenring liegt dahinter. @param {Punkt[][]} vor */
function legeHinweise(vor) {
  hinweiseEl.replaceChildren();
  vor.forEach((s, i) => {
    const g = svgEl("g", { "data-i": i });
    if (s.length > 1) {
      const m = punktBei(s, 0.34);
      const pfeil = svgEl("path", { d: "M-9 -8 L11 0 L-9 8 Z", fill: KONTUR, stroke: "#FFFBF0", "stroke-width": 2, "stroke-linejoin": "round", "data-pfeil": i });
      pfeil.setAttribute("transform", `translate(${m.x.toFixed(1)} ${m.y.toFixed(1)}) rotate(${m.winkel.toFixed(1)})`);
      g.append(pfeil);
    }
    const [x, y] = s[0];
    const punkt = svgEl("g", { "data-start": i });
    punkt.append(svgEl("circle", { cx: x, cy: y, r: 22, fill: "none", stroke: "#F2C14E", "stroke-width": 6, opacity: 0, "data-sonne": i }));
    punkt.append(svgEl("circle", { cx: x, cy: y, r: 13, fill: START, stroke: "#FFFBF0", "stroke-width": 3 }));
    const zahl = svgEl("text", { x, y: y + 6, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: "#FFFFFF", "font-family": "Andika, Inter, sans-serif" });
    zahl.textContent = String(i + 1);
    punkt.append(zahl);
    g.append(punkt);
    hinweiseEl.append(g);
  });
}

/** Schreibt das Kind jetzt frei (ohne graue Spur und ohne Startpunkte, nur die Hilfe zeigt sie)? vorstellung zeigt im Schritt „selbst“ die Startpunkte. */
const freiSchritt = () => B.schritt === "selbst" && B.stufe !== "vorstellung";

/** Sichtbarkeit je Schritt: zeigen die graue Spur (auf kopf nichts), nachfahren Spur und Startpunkte, selbst nichts (vorstellung: Startpunkte; Hilfe zeigt es). */
function sicht() {
  if (B.schritt === "zeigen") return { ideal: B.stufe === "kopf" ? 0 : 1, hinweise: 0 };
  if (B.schritt === "selbst") return { ideal: B.hilfe2 ? 1 : 0, hinweise: !freiSchritt() || B.hilfe1 || B.hilfe2 ? 1 : 0 };
  return { ideal: 1, hinweise: 1 };
}
function wendeSicht() {
  const s = sicht();
  idealEl.style.opacity = String(s.ideal);
  hinweiseEl.style.opacity = String(s.hinweise);
  duennEl.replaceChildren();
}

/** Beim freien Schreiben zeigt die Hilfe nur den Startpunkt des nächsten Strichs. @param {number} n */
function zeigeNurHinweis(n) {
  for (const g of hinweiseEl.children) /** @type {SVGElement} */ (g).style.opacity = !B.hilfe2 && freiSchritt() && Number(g.getAttribute("data-i")) !== n ? "0" : "1";
}
function alleHinweise() {
  for (const g of hinweiseEl.children) /** @type {SVGElement} */ (g).style.opacity = "1";
}

/** Der Startpunkt von Strich n pulsiert (zweimal), ein leiser Ton. @param {Lauf} L @param {number} n */
async function pulsiere(L, n) {
  const g = hinweiseEl.querySelector(`[data-start="${n}"]`);
  if (!g) return;
  const el = /** @type {SVGElement} */ (g);
  el.style.transformBox = "fill-box";
  el.style.transformOrigin = "50% 50%";
  klang.puls();
  const { bewege } = mit(L);
  await bewege(el, [{ transform: "scale(1)" }, { transform: "scale(1.7)" }, { transform: "scale(1)" }, { transform: "scale(1.5)" }, { transform: "scale(1)" }], 900, { transform: "" });
}

/** Der Pfeil von Strich n läuft einmal an der Linie entlang (0,8 s). @param {Lauf} L @param {number} n @param {number} [ms] */
async function laufePfeil(L, n, ms = 800) {
  const s = B.vor[n];
  if (!s || s.length < 2) return;
  const lauf2 = svgEl("path", { d: "M-10 -9 L12 0 L-10 9 Z", fill: START, stroke: "#FFFBF0", "stroke-width": 2, "stroke-linejoin": "round" });
  lauf2.style.transformOrigin = "0 0";
  hinweiseEl.append(lauf2);
  const p0 = punktBei(s, 0);
  lauf2.setAttribute("transform", `translate(${p0.x} ${p0.y}) rotate(${p0.winkel})`);
  const frames = Array.from({ length: 21 }, (_, i) => {
    const p = punktBei(s, i / 20);
    return { transform: `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${p.winkel.toFixed(1)}deg)`, offset: i / 20 };
  });
  const { bewege } = mit(L);
  await bewege(lauf2, frames, ms, {}, { easing: "linear" });
  lauf2.remove();
}

// --- Jeder Tipp bekommt eine sichtbare Antwort -----------------------------------------------------------------------
/** Die Stelle wackelt. @param {HTMLElement} el */
function antwortWackel(el) {
  el.classList.remove("wackelt");
  void el.offsetWidth;
  el.classList.add("wackelt");
  klang.wackeln();
  setTimeout(() => el.classList.remove("wackelt"), 450);
}
/** Ein kleiner Ring an der berührten Stelle (ein Tipp, der kein Strich ist). @param {Punkt} p */
function tippRing(p) {
  const ring = svgEl("circle", { cx: p[0], cy: p[1], r: 6, fill: "none", stroke: TINTE, "stroke-width": 3, opacity: 0.8 });
  spurKind.append(ring);
  const fertig = () => ring.remove();
  if (typeof ring.animate === "function" && !wenigBewegung()) ring.animate([{ r: 6, opacity: 0.8 }, { r: 22, opacity: 0 }], { duration: 420, easing: "ease-out" }).finished.then(fertig, fertig);
  else setTimeout(fertig, 300);
}

// --- Die Linie des Kindes: Tinte --------------------------------------------------------------------------------------
/** Eine neue Tintenlinie (der Rand läuft leicht aus). @param {boolean} blass @returns {{ g: SVGElement, pfad: SVGElement, rand: SVGElement }} */
function neueTinte(blass) {
  const g = svgEl("g", {});
  const rand = stil(svgEl("path", { d: "" }), { ...LINIE, stroke: TINTE, "stroke-width": 15, opacity: blass ? 0 : 0.18 });
  const pfad = stil(svgEl("path", { d: "" }), { ...LINIE, stroke: blass ? BLASS : TINTE, "stroke-width": 9, "data-kind": 1 });
  g.append(rand, pfad);
  spurKind.append(g);
  return { g, pfad, rand };
}
/** @param {{ pfad: SVGElement | null, rand: SVGElement | null }} t @param {Punkt[]} punkte */
function setzePfad(t, punkte) {
  const d = pfadD(punkte);
  t.pfad?.setAttribute("d", d);
  t.rand?.setAttribute("d", d);
}

function raeumeKind() {
  clearTimeout(B.halb?.uhr);
  B.halb = null;
  spurKind.replaceChildren();
  duennEl.replaceChildren();
  B.striche = [];
  B.offen = null;
}

/** Ein Strich, der nicht zählt, verblasst und verschwindet (≈ 1,2 s). @param {Lauf} L @param {SVGElement | null} g */
async function verblasse(L, g) {
  if (!g) return;
  const { bewege } = mit(L);
  await bewege(g, [{ opacity: 1 }, { opacity: 0 }], 1100, { opacity: "0" }, { easing: "ease-in" });
  g.remove();
}

/**
 * Nähe: die eigene Linie Abschnitt für Abschnitt gefärbt, die Ideallinie dünn darunter (Idee §3). Mit `blass` (Richtung, Folge) bleibt die
 * Linie grau-blass, ohne Nähe-Farben: das Urteil ist dort nicht „zu weit weg“.
 * @param {Punkt[][]} striche @param {Punkt[][]} ideal @param {boolean} [blass] @returns {SVGElement}
 */
function faerbeSpur(striche, ideal, blass = false) {
  spurKind.replaceChildren();
  duennEl.replaceChildren();
  for (const s of ideal) {
    if (s.length === 1) duennEl.append(svgEl("circle", { cx: s[0][0], cy: s[0][1], r: 3, fill: SPUR_DUENN }));
    else duennEl.append(stil(svgEl("path", { d: pfadD(s) }), { ...LINIE, stroke: SPUR_DUENN, "stroke-width": 2.4 }));
  }
  const gruppe = svgEl("g", {});
  if (blass) {
    for (const k of striche) {
      if (k.length === 1) gruppe.append(svgEl("circle", { cx: k[0][0], cy: k[0][1], r: 4.5, fill: BLASS }));
      else gruppe.append(stil(svgEl("path", { d: pfadD(k) }), { ...LINIE, stroke: BLASS, "stroke-width": 9 }));
    }
    spurKind.append(gruppe);
    return gruppe;
  }
  const farbe = { nah: TINTE, mittel: TINTE_HELL, weit: TINTE_WEIT };
  for (const laeufe of naeheLaeufe(striche, ideal, B.faktor)) {
    for (const l of laeufe) {
      if (l.klasse !== "weit") gruppe.append(stil(svgEl("path", { d: pfadD(l.punkte) }), { ...LINIE, stroke: farbe[l.klasse], "stroke-width": 15, opacity: 0.18 }));
    }
    for (const l of laeufe) {
      const p = stil(svgEl("path", { d: pfadD(l.punkte) }), { ...LINIE, stroke: farbe[l.klasse], "stroke-width": 9 });
      // Farbe nie allein (C1): weit daneben ist zusätzlich gestrichelt
      if (l.klasse === "weit") { p.setAttribute("stroke-dasharray", "11 9"); p.setAttribute("stroke-linecap", "butt"); }
      gruppe.append(p);
    }
  }
  spurKind.append(gruppe);
  return gruppe;
}

// --- Mein Heft: die gelungenen Zeichen in der Handschrift des Kindes ----------------------------------------------
/** Ein Heft-Eintrag als kleines SVG; alle Zeichen im selben Maßstab (Grundlinie 200). @param {{ id: string, striche: Punkt[][] }} e */
function heftZeichen(e) {
  const breite = Math.max(40, ...e.striche.flat().map((p) => p[0])) + 12;
  const svg = svgEl("svg", { viewBox: `-6 -6 ${breite} 222`, preserveAspectRatio: "xMidYMax meet", "aria-hidden": "true" });
  const g = svgEl("g", {});
  for (const s of e.striche) g.append(svgEl("path", { d: pfadD(/** @type {Punkt[]} */ (s)) }));
  svg.append(g);
  return svg;
}
/** Das Heft aus dem Zustand zeichnen: 24 Zellen, die ersten mit den Zeichen. */
function zeichneHeft() {
  heftSeite.replaceChildren();
  for (let i = 0; i < HEFT_SEITE; i++) {
    const z = document.createElement("div");
    z.className = "zelle";
    if (heft.eintraege[i]) z.append(heftZeichen(heft.eintraege[i]));
    heftSeite.append(z);
  }
}

/** Die Seite ist voll: sie blättert mit Rascheln um. @param {Lauf} L */
async function blaettern(L) {
  const { bewege, warte } = mit(L);
  klang.raschel();
  await bewege(heftSeite, [{ transform: "none", opacity: 1 }, { transform: "translateX(-9rem) rotate(-5deg)", opacity: 0 }], 420, { opacity: "0" }, { easing: "ease-in" });
  heft = { eintraege: [], seiten: heft.seiten + 1 };
  zeichneHeft();
  await bewege(heftSeite, [{ transform: "translateX(5rem)", opacity: 0 }, { transform: "none", opacity: 1 }], 320, { opacity: "1" }, { easing: "ease-out" });
  await warte(40);
}

/**
 * Das gelungene Zeichen wandert in die nächste Lücke der Heftzeile (Idee §7, drei Varianten): gleiten, hüpfen, selten glitzern.
 * @param {Lauf} L @param {SVGElement} gruppe @param {Punkt[][]} striche @param {number} nr @param {boolean} demo
 */
async function insHeft(L, gruppe, striche, nr, demo) {
  const { bewege, warte } = mit(L);
  const alle = striche.flat();
  const maxY = Math.max(...alle.map((p) => p[1]));
  // freie Schwünge: die Grundlinie ist ihre Unterkante
  const verschoben = B.frei ? striche.map((s) => s.map(([x, y]) => /** @type {Punkt} */ ([x, y + 200 - maxY]))) : striche;
  const eintrag = heftEintrag(B.daten.zeichen, verschoben);
  if (heftVoll(heft)) await blaettern(L);
  if (nr !== B.nr) return;
  const index = heft.eintraege.length;
  const zelle = /** @type {HTMLElement} */ (heftSeite.children[index]);
  const bild = heftZeichen(eintrag);
  bild.style.opacity = "0";
  zelle.append(bild);
  const ziel = /** @type {SVGGraphicsElement} */ (bild.querySelector("g")).getBoundingClientRect();
  const quelle = gruppe.getBoundingClientRect();
  const k = mass().k;
  const s = Math.min(quelle.width > 3 ? ziel.width / quelle.width : Infinity, quelle.height > 3 ? ziel.height / quelle.height : Infinity);
  const sk = Number.isFinite(s) ? s : 0.25;
  const dx = (ziel.left + ziel.width / 2 - (quelle.left + quelle.width / 2)) / k;
  const dy = (ziel.top + ziel.height / 2 - (quelle.top + quelle.height / 2)) / k;
  gruppe.style.transformBox = "fill-box";
  gruppe.style.transformOrigin = "50% 50%";
  const variante = demo ? 0 : B.freude % 5 === 4 ? 2 : B.freude % 2;
  B.freude++;
  if (variante === 2) {
    // Glitzern: ein heller Streifen läuft über das ganze Zeichen, bevor es wandert
    const glitzer = svgEl("g", {});
    for (const s2 of striche) glitzer.append(stil(svgEl("path", { d: pfadD(s2), pathLength: 1 }), { ...LINIE, stroke: "#FFFFFF", "stroke-width": 5, opacity: 0.9, "stroke-dasharray": "0.16 1.2" }));
    gruppe.append(glitzer);
    klang.glanz();
    await Promise.all([...glitzer.children].map((p) => bewege(/** @type {SVGElement} */ (p), [{ strokeDashoffset: "0.16" }, { strokeDashoffset: "-1.1" }], 300, {}, { easing: "ease-in-out" })));
    await warte(20);
    glitzer.remove();
  }
  const weg = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${sk.toFixed(3)})`;
  const frames = variante === 1
    ? [{ transform: "translate(0px, 0px) scale(1)", offset: 0 }, { transform: `translate(${(dx * 0.7).toFixed(2)}px, ${(dy * 0.7 - 24).toFixed(2)}px) scale(${(1 + (sk - 1) * 0.7).toFixed(3)})`, offset: 0.7 },
      { transform: `translate(${dx.toFixed(2)}px, ${(dy - 12).toFixed(2)}px) scale(${(sk * 1.12).toFixed(3)})`, offset: 0.86 }, { transform: weg, offset: 1 }]
    : [{ transform: "translate(0px, 0px) scale(1)" }, { transform: weg }];
  await bewege(gruppe, frames, variante === 1 ? 560 : 480, { transform: weg }, { easing: variante === 1 ? "ease-in" : "cubic-bezier(.5,0,.3,1)" });
  if (nr !== B.nr) { gruppe.remove(); bild.remove(); return; }
  gruppe.remove();
  bild.style.opacity = "1";
  klang.landen();
  if (typeof bild.animate === "function" && !L.skip) void bild.animate([{ transform: "scale(1.18)" }, { transform: "scale(1)" }], { duration: 180, easing: "ease-out" });
  heft = heftMit({ eintraege: heft.eintraege.slice(0, index), seiten: heft.seiten }, eintrag);
  if (!demo && !stand.vorschau) speichere("schreiben-heft", heft);
}

/** Der Witz, höchstens jede sechste Wirkung und nie nach einem Fehlversuch: ein Bläschen aus dem Tintenfass macht Plopp, oder ein Stift im Glas kippt. @param {Lauf} L */
async function witz(L) {
  const { bewege, warte } = mit(L);
  if (B.freude % 12 === 5) {
    if (typeof glas.animate === "function" && !L.skip) {
      klang.wackeln();
      await bewege(glas, [{ transform: "rotate(0deg)" }, { transform: "rotate(5deg)" }, { transform: "rotate(-2deg)" }, { transform: "rotate(0deg)" }], 700, {}, { easing: "ease-in-out" });
    }
    return;
  }
  const welt = $("welt").firstElementChild;
  if (!welt) return;
  const r = welt.getBoundingClientRect();
  const s = Math.max(r.width / 2600, r.height / 1080);
  const x = r.left + (r.width - 2600 * s) / 2 + 2030 * s;
  const y = r.top + (r.height - 1080 * s) / 2 + 770 * s;
  const fl = fluege.getBoundingClientRect();
  const b = document.createElement("div");
  b.className = "blaeschen";
  b.style.left = `${x - fl.left - 20}px`;
  b.style.top = `${y - fl.top}px`;
  fluege.append(b);
  await bewege(b, [{ transform: "translateY(0) scale(0.4)", opacity: 0.9 }, { transform: "translateY(-6rem) scale(1)", opacity: 0.9 }, { transform: "translateY(-8rem) scale(1.5)", opacity: 0 }], 900, {}, { easing: "ease-out" });
  klang.plopp();
  b.remove();
  await warte(0);
}

/**
 * Wirkung einer gelungenen Aufgabe (Idee §1, ≈ 2,5 s): sofort färbt sich die eigene Linie nach der Nähe, die Ideallinie liegt dünn darunter;
 * das Zeichen glänzt kurz und wird matt; dann gleitet es in die nächste Lücke von „Mein Heft“.
 * @param {Lauf} L @param {Punkt[][]} striche @param {number} nr @param {{ demo?: boolean, nachFaerbung?: () => Promise<unknown> }} [o]
 */
async function wirkungRichtig(L, striche, nr, { demo = false, nachFaerbung } = {}) {
  const { bewege, warte } = mit(L);
  const ideal = aufKind(B.vor, striche, B.frei, B.ausrichten);
  const gruppe = faerbeSpur(striche, ideal);
  idealEl.style.opacity = "0";
  hinweiseEl.style.opacity = "0";
  if (nachFaerbung) await nachFaerbung();
  await warte(demo ? 200 : 250);
  if (nr !== B.nr) return;
  // trocknen: die nasse Tinte glänzt kurz, dann wird sie matt
  const glanz = svgEl("g", {});
  for (const s of striche) glanz.append(stil(svgEl("path", { d: pfadD(s) }), { ...LINIE, stroke: "#FFFFFF", "stroke-width": 4, opacity: 0 }));
  gruppe.append(glanz);
  klang.glanz();
  await Promise.all([...glanz.children].map((p) => bewege(/** @type {SVGElement} */ (p), [{ opacity: 0 }, { opacity: 0.85 }, { opacity: 0 }], 330, {}, { easing: "ease-in-out" })));
  glanz.remove();
  gruppe.style.opacity = "0.9";
  duennEl.replaceChildren();
  // Der Witz läuft neben dem Wandern ins Heft her und hält die Folge nicht auf (§1: Wirkung kurz).
  if (!demo && !B.nachFehler && (B.freude + 1) % 6 === 0) void witz(L); // insHeft zählt B.freude gleich hoch
  await insHeft(L, gruppe, striche, nr, demo);
}

/** Ein Strich, der gleich geschrieben wird: die Tinte „von unsichtbarer Hand“ (Hilfe 2, Tastatur). @param {Lauf} L @param {Punkt[][]} striche @param {number} gesamtMs */
async function schreibeVor(L, striche, gesamtMs, beiStrich = () => {}) {
  const { bewege } = mit(L);
  const lang = Math.max(1, striche.reduce((t, s) => t + laenge(s), 0));
  for (const s of striche) {
    if (s.length === 1) {
      const punkt = stil(svgEl("path", { d: pfadD(s) }), { ...LINIE, stroke: TINTE, "stroke-width": 9, opacity: 0.7 });
      spurKind.append(punkt);
      klang.tupf();
      await mit(L).warte(120);
      beiStrich();
      continue;
    }
    const p = stil(svgEl("path", { d: pfadD(s), pathLength: 1 }), { ...LINIE, stroke: TINTE, "stroke-width": 9, opacity: 0.7, "stroke-dasharray": 1, "stroke-dashoffset": 1 });
    spurKind.append(p);
    await bewege(p, [{ strokeDashoffset: "1" }, { strokeDashoffset: "0" }], (gesamtMs * laenge(s)) / lang, { strokeDashoffset: "0" }, { easing: "ease-in-out" });
    beiStrich();
  }
}

function beendeWirkung() {
  B.wirk++;
  B.imDaneben = false;
  ueberspringeAlles();
  raeumeKind();
  wendeSicht();
  if (B.hilfe1 && freiSchritt()) zeigeNurHinweis(0);
}

/** Das Vorbild klein am linken Rand der Zeile (Schritt „selbst“): nahe am Blattrand, damit das Kind rechts daneben frei schreibt. @param {Punkt[][]} vor */
function legeVorbild(vor) {
  vorbildEl.replaceChildren();
  vorbildEl.removeAttribute("transform");
  if (!vor.length) return;
  const alle = vor.flat();
  const [minX, maxX] = [Math.min(...alle.map((p) => p[0])), Math.max(...alle.map((p) => p[0]))];
  const [minY, maxY] = [Math.min(...alle.map((p) => p[1])), Math.max(...alle.map((p) => p[1]))];
  const k = Math.min(0.42, 88 / Math.max(maxX - minX, 1), 120 / Math.max(maxY - minY, 1));
  vorbildEl.setAttribute("transform", `translate(${(10 - minX * k).toFixed(2)} ${(150 - ((minY + maxY) / 2) * k).toFixed(2)}) scale(${k.toFixed(3)})`);
  for (const s of vor) {
    if (s.length === 1) vorbildEl.append(svgEl("circle", { cx: s[0][0], cy: s[0][1], r: 9 / k * 0.5, fill: SPUR_MITTE }));
    else vorbildEl.append(stil(svgEl("path", { d: pfadD(s) }), { ...LINIE, stroke: SPUR_MITTE, "stroke-width": 8 / k }));
  }
}
/** Das Vorbild sichtbar oder verdeckt (kopf: erst nach dem Schreiben aufdecken). @param {boolean} an @param {Lauf} [L] */
async function zeigeVorbild(an, L) {
  if (L && typeof vorbildEl.animate === "function" && !L.skip) await mit(L).bewege(vorbildEl, [{ opacity: an ? 0 : 1 }, { opacity: an ? 1 : 0 }], 300, { opacity: an ? "1" : "0" });
  else vorbildEl.style.opacity = an ? "1" : "0";
}

/** Setzt den Schritt: Zustand, Seite (für die Prüfung) und Anzeiger oben am Blatt. @param {"zeigen" | "nachfahren" | "selbst"} schritt */
function setzeSchritt(schritt) {
  B.schritt = schritt;
  stand.schritt = schritt;
  document.body.dataset.schritt = schritt;
  const aus = B.stufe === "material" ? [] : ["nachfahren"];
  for (const el of schritteEl.children) {
    const id = /** @type {HTMLElement} */ (el).dataset.schritt;
    if (id === schritt) el.setAttribute("aria-current", "step"); else el.removeAttribute("aria-current");
    el.toggleAttribute("data-aus", aus.includes(String(id)));
  }
}
/** Das Kind darf schreiben (oder nicht): beim Zeigen und beim Wechsel der Schritte nicht. @param {boolean} offen */
function setzeEingabe(offen) {
  B.eingabe = offen;
  stand.eingabe = offen;
  zeile.classList.toggle("sperre", !offen);
}

// --- Die Aufgabe ---------------------------------------------------------------------------------------------------
/**
 * Legt die Aufgabe auf das Blatt und gibt die Handgriffe zurück.
 * @param {any} aufgabe
 * @param {{ passtNicht: () => void, geloest: (key: string) => void, hilfeAuf?: (stufe: number) => void, leuchte?: () => void }} melde
 * @param {{ demo?: boolean }} [opt] demo: Einführung (kein Satz)
 */
function stelleAufgabe(aufgabe, melde, { demo = false } = {}) {
  const key = aufgabe?.ziel?.key;
  const daten = aufgabe?.ziel?.daten ?? datenAus(key);
  if (!daten) throw new Error(`S18: unbekannte Aufgabe ${key}`);
  const stufe = aufgabe.stufe ?? "material";
  B.nr++;
  B.wartend.clear();
  const nr = B.nr;
  const L0 = neuerLauf();
  clearTimeout(B.fehltUhr);
  B.daten = daten;
  B.stufe = stufe;
  B.frei = daten.art === "schwung";
  B.vor = vorlageImBlatt(daten, stufe);
  // Zeigen – Nachfahren – Selbst (Rückmeldung 2026-12-06): jede Aufgabe beginnt damit, dass die Hand das ganze Zeichen zeigt. Die
  // Einführung und „Anleitung“ (demo) zeigen es selbst und fahren gleich los.
  B.fremdMs = 0;
  B.gezeigteStriche = demo ? B.vor.length : 0;
  B.ausrichten = demo ? stufe === "kopf" : false;
  B.hilfe1 = false;
  B.hilfe2 = false;
  B.hilfeVorgemerkt = 0;
  feld.classList.remove("markiert");
  B.ansatzFehl = 0;
  B.ansatzGesagt = false;
  B.imDaneben = false;
  document.body.dataset.stufe = stufe;
  B.stufe = stufe;
  setzeSchritt(demo ? (stufe === "kopf" ? "selbst" : "nachfahren") : "zeigen");
  wendeGroesse(true);
  raeumeKind();
  zeichneHaus(mitLineatur(daten, stufe));
  legeIdeal(B.vor);
  legeHinweise(B.vor);
  legeVorbild(B.vor);
  vorbildEl.style.opacity = demo && stufe !== "kopf" && B.schritt === "selbst" ? "1" : "0";
  wendeSicht();
  fluege.replaceChildren();
  B.lage = "start";
  setzeEingabe(demo);
  const miss = () => nr === B.nr;
  void L0;

  /** Schritt 1, ZEIGEN: die unsichtbare Hand schreibt das ganze Zeichen langsam in Strichfolge, der Laut oder das Wort wird gesprochen. */
  async function zeigen() {
    const L = neuerLauf();
    const t0 = performance.now();
    void erzaehler.aufgabe(daten, true);
    const ms = Math.min(3200, 1400 + 450 * B.vor.length);
    await schreibeVor(L, B.vor, ms, () => { B.gezeigteStriche++; });
    await mit(L).warte(500);
    if (!miss()) return;
    B.gezeigteStriche = B.vor.length; // auch wenn ein Tipp die Animation übersprungen hat: sie steht im Endzustand da
    spurKind.replaceChildren();
    B.fremdMs += performance.now() - t0;
    if (stufe === "material") return beginneNachfahren(L);
    return beginneSelbst(L);
  }

  /** Schritt 2, NACHFAHREN (material): das Kind fährt die graue Spur nach (Startpunkte, Nummern, Pfeile), das gezeigte Zeichen bleibt sichtbar. @param {Lauf} L */
  async function beginneNachfahren(L) {
    setzeSchritt("nachfahren");
    B.ausrichten = false;
    wendeSicht();
    await mit(L).bewege(hinweiseEl, [{ opacity: 0 }, { opacity: 1 }], 250, { opacity: "1" });
    if (!miss()) return;
    setzeEingabe(true);
    holeHilfeNach();
  }

  /** Schritt 3, SELBST: das Kind schreibt frei in die leere Zeile; das Vorbild steht klein links am Rand (auf kopf verdeckt, bis es fertig ist). @param {Lauf} L */
  async function beginneSelbst(L) {
    setzeSchritt("selbst");
    B.ausrichten = true;
    B.striche = [];
    B.offen = null;
    wendeSicht();
    if (stufe !== "kopf") await zeigeVorbild(true, L);
    if (!miss()) return;
    setzeEingabe(true);
    holeHilfeNach();
  }

  /** Das Zeichen ist nachgefahren: die Linie färbt sich kurz nach der Nähe, verblasst, dann wartet die leere Zeile. @param {Punkt[][]} k */
  async function nachfahrenGelungen(k) {
    clearTimeout(B.fehltUhr);
    setzeEingabe(false);
    const L = neuerLauf();
    const t0 = performance.now();
    const wirk = ++B.wirk;
    const gelebt = () => miss() && wirk === B.wirk;
    const gruppe = faerbeSpur(k, aufKind(B.vor, k, B.frei, false));
    idealEl.style.opacity = "0";
    hinweiseEl.style.opacity = "0";
    klang.glanz();
    await mit(L).warte(650);
    if (!gelebt()) return;
    await mit(L).bewege(gruppe, [{ opacity: 1 }, { opacity: 0 }], 350, { opacity: "0" });
    if (!gelebt()) return;
    raeumeKind();
    B.fremdMs += performance.now() - t0;
    await beginneSelbst(L);
  }
  /** Eine Hilfe, die beim Zeigen getippt wurde, gilt jetzt, wo das Kind schreiben darf. */
  function holeHilfeNach() {
    const v = B.hilfeVorgemerkt;
    B.hilfeVorgemerkt = 0;
    if (v) hilfeStufe(/** @type {1 | 2} */ (v));
  }
  if (!demo) void zeigen();

  /** Die Sätze nacheinander (kein Satz wird abgeschnitten), ohne zu warten. @param {...("hierFaengt" | "hierWeiter" | "andersherum" | "erstStrich" | "erstBogen" | "nochmal")} keys */
  const sagen = (...keys) => {
    if (demo) return;
    void (async () => { for (const k of keys) { if (!miss()) return; await erzaehler[k]({}); } })();
  };

  /** Alle Striche liegen: das ganze Zeichen prüfen (Nähe, Größe). */
  function abschluss() {
    const k = saeubere(B.striche, B.vor.filter((s) => s.length === 1).length).striche;
    const u = erkenne(B.striche, B.vor, { frei: B.frei, faktor: B.faktor, ausrichten: B.ausrichten });
    if (u.ok) return B.schritt === "nachfahren" && !demo ? nachfahrenGelungen(k) : richtig(k);
    if (u.grund === "spiegel" || u.grund === "richtung") return fehlschlag(u.grund, k, { ganz: true });
    if (u.grund === "reihenfolge") return fehlschlag("reihenfolge", k, { ganz: true });
    return fehlschlag("form", k, { ganz: true });
  }

  /** Alle Striche liegen: bewertet wird erst, wenn der Stift 0,8 s oben bleibt; setzt er vorher wieder auf (strichBeginnt), geht es weiter. @param {() => void} bewerte */
  function planeAbschluss(bewerte) {
    clearTimeout(B.fehltUhr);
    B.fehltUhr = window.setTimeout(() => {
      if (B.lage !== "start" || !miss() || B.offen || B.halb || B.imDaneben) return;
      bewerte();
    }, ABSCHLUSS_MS);
  }

  /**
   * Ein Strich ist da (nachfahren): Ansatz falsch heißt keine Tinte; ein Tipp ist ein Tupfer oder ein Ring; ein zu kurzer Strich wird
   * nur sanft angezeigt. Ein Fehlversuch kommt NIE mitten im Zeichen (Rückmeldung 2026-12-06): Richtung, Folge und Form wertet erst
   * das ganze Zeichen, 0,8 s nachdem der Stift nach dem letzten Strich oben bleibt.
   */
  function strichFertig() {
    const o = B.offen;
    if (!o) return;
    const n = B.striche.length;
    const soll = B.vor[n];
    const l = laenge(o.punkte);
    if (!soll || o.klasse === "ignoriert") {
      // Ein Tipp oder Strich nach dem letzten Strich (oder gleich nach einem Fehlversuch) darf das Urteil nicht verschlucken:
      // das Warten von 0,8 s beginnt dann von vorn (sonst bliebe das Zeichen unbewertet liegen).
      if (!soll) o.g?.remove();
      if (B.striche.length >= B.vor.length) planeAbschluss(abschluss);
      return;
    }
    if (o.klasse === "daneben" && l < HAND_KURZ && Math.hypot(o.punkte[0][0] - soll[0][0], o.punkte[0][1] - soll[0][1]) > HAND_WEIT) { o.g?.remove(); return; }
    if (o.klasse === "daneben" && l >= TIPP) return ansatzDaneben(n);
    if (l < TIPP) {
      // ein Tipp: nur ein Tupfer, wenn die Vorlage jetzt einen Punkt verlangt
      if ((o.klasse === "richtig" && soll.length === 1) || (o.klasse === "reihenfolge" && B.vor[o.index]?.length === 1)) return nimmAn([o.punkte[0]], o, n);
      o.g?.remove();
      return tippRing(o.punkte[0]);
    }
    if (o.klasse === "reihenfolge") return nimmAn(o.punkte, o, n);
    if (soll.length === 1) return nimmAn([o.punkte[0]], o, n);
    if (strichUrteil(o.punkte, soll) === "kurz") return strichKurz(o, n);
    nimmAn(o.punkte, o, n);
  }

  /** @param {Punkt[]} punkte @param {NonNullable<typeof B.offen>} o @param {number} n */
  function nimmAn(punkte, o, n) {
    if (punkte.length === 1) {
      setzePfad(o, punkte);
      klang.tupf();
    }
    B.striche.push(punkte);
    if (o.klasse === "reihenfolge") B.ausOrdnung = true;
    void n;
    if (B.striche.length >= B.vor.length) return planeAbschluss(abschluss);
    planeFehlt();
  }

  /** Richtiger Weg, aber zu früh abgesetzt (kein Fehlversuch): der Strich verblasst, der Startpunkt pulsiert. @param {NonNullable<typeof B.offen>} o @param {number} n */
  function strichKurz(o, n) {
    const L = neuerLauf();
    void verblasse(L, o.g);
    void pulsiere(L, n);
    void laufePfeil(L, n);
    sagen("hierWeiter");
  }

  /** Ansatz falsch: keine Tinte, der Startpunkt pulsiert (kein Fehlversuch); nach zwei Mal leuchtet die Hilfe. @param {number} n */
  function ansatzDaneben(n) {
    B.ansatzFehl++;
    B.nachFehlBis = performance.now() + 350;
    const L = neuerLauf();
    void pulsiere(L, n);
    if (!B.ansatzGesagt) { B.ansatzGesagt = true; sagen("hierFaengt"); }
    if (B.ansatzFehl === 2) melde.leuchte?.();
  }

  /** Nie Stille nach einem zu kurzen Versuch: ruht das Kind nach dem Abheben etwa 1,2 s, zeigt der Startpunkt des fehlenden Strichs, wo es weitergeht. */
  function planeFehlt() {
    clearTimeout(B.fehltUhr);
    B.fehltUhr = window.setTimeout(zeigeWeiter, 1200);
  }
  function zeigeWeiter() {
    if (B.lage !== "start" || !miss() || B.offen || B.imDaneben) return;
    const n = B.striche.length;
    if (!n || n >= B.vor.length) return;
    // Auf kopf ist Vorzeigen sonst nur Hilfe: es zählt wie Hilfe Stufe 1 (nie gekonnt ohne Hilfe).
    // Auf kopf nur Vorzeigen, keine Hilfe: sie zählt erst, wenn das Kind sie antippt oder nach dem 2. Fehlversuch (G6).
    if (freiSchritt()) { zeigeNurHinweis(n); hinweiseEl.style.opacity = "1"; }
    const L = neuerLauf();
    void pulsiere(L, n);
    void laufePfeil(L, n);
    sagen("hierWeiter");
  }

  /**
   * Das Kind schreibt frei (Schritt „selbst“): jeder Strich zählt. Bewertet wird erst, wenn alle Striche der Vorlage da sind
   * (ganzGeschrieben) und der Stift 0,8 s oben bleibt; der erste Strich einer 7 ist schon über 80 % der Länge und reicht nicht.
   */
  function kopfFertig() {
    const o = B.offen;
    if (!o) return;
    if (o.klasse === "ignoriert") { if (ganzGeschrieben(B.striche, B.vor)) planeAbschluss(bewerteFrei); return; }
    const punkte = B.vor.filter((s) => s.length === 1).length;
    const l = laenge(o.punkte);
    if (l < TIPP) {
      o.g?.remove();
      if (ganzGeschrieben(B.striche, B.vor)) { tippRing(o.punkte[0]); return planeAbschluss(bewerteFrei); }
      if (punkte > 0 && B.striche.length > 0) { B.striche.push([o.punkte[0]]); const t = neueTinte(false); setzePfad(t, [o.punkte[0]]); klang.tupf(); } else { tippRing(o.punkte[0]); return; }
    } else B.striche.push(o.punkte);
    if (ganzGeschrieben(B.striche, B.vor)) return planeAbschluss(bewerteFrei);
    planeFehltKopf();
  }
  /** Das ganze frei geschriebene Zeichen: Urteil. */
  function bewerteFrei() {
    const punkte = B.vor.filter((s) => s.length === 1).length;
    const u = erkenne(B.striche, B.vor, { frei: B.frei, faktor: B.faktor, ausrichten: true });
    const k = saeubere(B.striche, punkte).striche;
    if (u.ok) return richtig(k);
    // hat das Kind neu angesetzt, zählt der letzte Anlauf, wenn er stimmt
    const letzte = B.striche.slice(-B.vor.length);
    if (B.striche.length > B.vor.length && erkenne(letzte, B.vor, { frei: B.frei, faktor: B.faktor, ausrichten: true }).ok) return richtig(saeubere(letzte, punkte).striche);
    return fehlschlag(u.grund === "spiegel" || u.grund === "richtung" ? u.grund : u.grund === "reihenfolge" ? "reihenfolge" : "form", k, { ganz: true });
  }
  /** selbst: ruht das Kind, zeigt der Startpunkt des fehlenden Strichs, wo es weitergeht (zählt nicht als Hilfe). */
  function planeFehltKopf() {
    clearTimeout(B.fehltUhr);
    B.fehltUhr = window.setTimeout(() => {
      if (B.lage !== "start" || !miss() || B.offen || B.imDaneben) return;
      const n = Math.min(B.striche.length, B.vor.length - 1);
      zeigeNurHinweis(n);
      hinweiseEl.style.opacity = "1";
      const L = neuerLauf();
      void pulsiere(L, n);
      void laufePfeil(L, n);
      sagen("hierWeiter");
    }, 1500);
  }

  /** @param {Punkt[][]} striche */
  function richtig(striche) {
    B.lage = "fertig";
    clearTimeout(B.fehltUhr);
    zeile.classList.add("sperre");
    const L = neuerLauf();
    const mine = B.nr;
    B.wirk++;
    if (stufe === "kopf") void zeigeVorbild(true, L); // aufdecken und vergleichen
    wirkungFertig = wirkungRichtig(L, striche, mine, { demo, nachFaerbung: demo ? () => B.demoHalt : undefined });
    B.nachFehler = false;
    melde.geloest(key);
  }

  /**
   * Fehlversuch: Richtung oder Folge falsch (der Strich bleibt blass, der richtige Pfeil läuft, die angenommenen Striche bleiben) oder die
   * Nähe zu weit weg (die ganze Linie zeigt es in Farbe und verblasst).
   * @param {"richtung" | "spiegel" | "reihenfolge" | "form"} grund @param {Punkt[][]} kind
   * @param {{ ganz?: boolean, strich?: NonNullable<typeof B.offen>, n?: number }} o
   */
  function fehlschlag(grund, kind, { ganz = false, strich, n = 0 } = {}) {
    B.nachFehler = true;
    B.nachFehlBis = performance.now() + 350;
    melde.passtNicht();
    const L = neuerLauf();
    const mine = B.nr;
    const wirk = ++B.wirk;
    const gelebt = () => mine === B.nr && wirk === B.wirk;
    const satz = satzZu(grund, daten.zeichen);
    if (ganz) {
      // die ganze Linie in Farbe (Nähe), die Ideallinie dünn darunter; sie trocknet nicht, sie verblasst nach 1,5 s
      const ideal = aufKind(B.vor, kind, B.frei, B.ausrichten);
      // Richtung oder Folge falsch: keine Nähe-Farben; die Linie ist blass, der richtige Pfeil läuft einmal an der Ideallinie entlang
      const nurForm = grund === "form";
      if (stufe === "kopf") void zeigeVorbild(true, L); // aufdecken und vergleichen
      const gruppe = faerbeSpur(kind, ideal, !nurForm);
      idealEl.style.opacity = "0";
      hinweiseEl.style.opacity = nurForm ? "0" : "1";
      B.striche = [];
      B.imDaneben = true;
      if (!nurForm) B.vor.forEach((_, i) => void laufePfeil(L, i));
      sagen(...(satz === "nochmal" ? /** @type {const} */ (["nochmal"]) : /** @type {const} */ ([satz, "nochmal"])));
      void (async () => {
        await mit(L).warte(1500);
        if (!gelebt()) return;
        await verblasse(L, gruppe);
        if (!gelebt()) return;
        B.imDaneben = false;
        duennEl.replaceChildren();
        wendeSicht();
        if (B.hilfe1 && freiSchritt()) zeigeNurHinweis(0);
        if (stufe === "kopf") void zeigeVorbild(false); // wieder verdeckt: das Kind schreibt noch einmal aus dem Kopf
      })();
      return;
    }
    // ein einzelner Strich: er bleibt grau-blass, der richtige Pfeil läuft einmal an der Linie entlang
    if (strich?.pfad) { strich.pfad.setAttribute("stroke", BLASS); strich.rand?.setAttribute("opacity", "0"); }
    void verblasse(L, strich?.g ?? null);
    void laufePfeil(L, n);
    sagen(...(satz === "nochmal" ? /** @type {const} */ (["nochmal"]) : /** @type {const} */ ([satz, "nochmal"])));
  }

  /** Enter oder Leertaste auf dem Blatt (Tastatur): die Ideallinie schreibt sich selbst, das Kind fährt nicht; zählt nie als gekonnt. */
  function tastatur() {
    if (B.lage !== "start" || !miss() || !B.eingabe) return;
    melde.hilfeAuf?.(2);
    B.hilfe2 = true;
    B.lage = "fertig";
    zeile.classList.add("sperre");
    clearTimeout(B.fehltUhr);
    raeumeKind();
    wendeSicht();
    const L = neuerLauf();
    const mine = B.nr;
    const striche = B.vor.map((s) => s.map((p) => /** @type {Punkt} */ ([...p])));
    wirkungFertig = (async () => {
      await schreibeVor(L, striche, 1600);
      if (mine !== B.nr) return;
      await wirkungRichtig(L, striche, mine, { demo });
    })();
    melde.geloest(key);
  }

  /** Hilfe Stufe 1 oder 2. Beim Zeigen (Kind darf noch nicht schreiben) wird sie vorgemerkt und zu Beginn des Schreibens nachgeholt; der Sonnenring (.markiert) liegt gleich da. @param {1 | 2} s */
  function hilfeStufe(s) {
      if (B.lage === "fertig" || !miss()) return;
      if (!B.eingabe) {
        B.hilfeVorgemerkt = Math.max(B.hilfeVorgemerkt ?? 0, s);
        if (s === 2) feld.classList.add("markiert");
        return;
      }
      const L = neuerLauf();
      B.imDaneben = false;
      const n = Math.min(B.striche.length, B.vor.length - 1);
      if (s === 1) {
        // Probe: der Startpunkt des nächsten Strichs leuchtet im Sonnenring, der Pfeil läuft (nicht die Lösung)
        B.hilfe1 = true;
        wendeSicht();
        zeigeNurHinweis(n);
        hinweiseEl.style.opacity = "1";
        hinweiseEl.querySelector(`[data-sonne="${n}"]`)?.setAttribute("opacity", "1");
        sagen("hierFaengt");
        void pulsiere(L, n);
        void laufePfeil(L, n);
        return;
      }
      // Lösung: die Ideallinie schreibt sich langsam vor (Tinte von unsichtbarer Hand), das Kind fährt nach
      B.hilfe1 = true;
      B.hilfe2 = true;
      feld.classList.add("markiert"); // der Sonnenring: hier schreibt das Kind nach
      raeumeKind();
      wendeSicht();
      alleHinweise();
      hinweiseEl.querySelector(`[data-sonne="0"]`)?.setAttribute("opacity", "1");
      void (async () => {
        await erzaehler.soGeht({ zeigen: true });
        if (!miss()) return;
        await schreibeVor(L, B.vor, 2500);
        if (!miss()) return;
        spurKind.replaceChildren();
      })();
    }

  /** Das Zeichen, das alle Prüfzüge ausführt (Testbetrieb). */
  const zuege = () => (B.lage === "fertig" ? [] : pruefZuege(B.vor).map((wie) => ({ art: "schreiben", von: "#feld", wie })));
  // Der richtige Zug steht bereit, sobald das Kind schreiben darf: beim Zeigen und Wechseln der Schritte gibt es noch keinen (die Zeit
  // dort gehört zur Anzeige der Aufgabe, nicht zum Zug des Kindes).
  const richtigerZug = () => {
    if (B.lage === "fertig") return null;
    const zug = { art: "schreiben", von: "#feld", wie: "richtig" };
    if (B.eingabe) return zug;
    return (async () => { for (let n = 0; n < 600 && !B.eingabe && miss() && B.lage !== "fertig"; n++) await warteMs(50); return zug; })();
  };

  // verwerfe: ein vom System abgebrochener Strich, der nicht weiterging, zählt nie als Versuch (Christian 2026-12-06):
  // er verblasst, der Startpunkt zeigt, wo es weitergeht.
  B.hand = { pruefe: () => (B.schritt === "selbst" ? kopfFertig() : strichFertig()), tastatur,
    verwerfe: (/** @type {NonNullable<typeof B.offen>} */ o) => strichKurz(o, B.striche.length) };
  void planeFehlt;
  return {
    zuege,
    richtigerZug,
    /** @param {1 | 2} s */
    hilfe: hilfeStufe,
    abbau() {
      clearTimeout(B.fehltUhr);
      B.nr++;
      B.lage = "leer";
      B.hand = null;
      B.offen = null;
      clearTimeout(B.halb?.uhr);
      B.halb = null;
    },
  };
}

// --- Die Linie des Kindes: der Stift auf dem Blatt (spiele/schrift/stift.js) ----------------------------------------
// Standard schreibt auch der Finger; mit „Stift aktiv“ (Schaltfläche, schaltet sich beim ersten Stiftsignal ein) zählen
// nur Stift und Maus, eine aufliegende Hand nicht (spiele/schrift/stift.js). Während ein Strich läuft, zählt nur sein Zeiger.
/** @param {PointerEvent} e */
function strichBeginnt(e) {
  // Hand und anderes, was nicht der Stift ist, schreibt nie und stört keinen Strich (stift.js: Auflagefläche).
  if (!zaehltAlsStift(e) || e.button > 0) return;
  if (B.offen) {
    // Lag zuerst die Hand auf und kommt jetzt die (deutlich kleinere) Stiftspitze dazu, war der laufende „Strich“ die Hand:
    // er verschwindet ohne Urteil, der neue Kontakt schreibt (Christian 2026-12-10).
    if (stattDessen(e, B.offen)) {
      verwirfHand(e);
    } else {
      // Manche Geräte melden Hand, Finger und Stift gleich groß (Christians Gerät: immer 50 × 50, Druck 0,5; Protokoll
      // 2026-12-13). Dann entscheidet die Bewegung: Ruht der laufende Kontakt noch, wartet der neue; bewegt sich der neue
      // zuerst um RUHT_WEG, war der laufende die Hand (strichLaeuft).
      if (laenge(B.offen.punkte) < RUHT_WEG) {
        B.wartend.set(e.pointerId, { punkte: [vonClient(e.clientX, e.clientY)], typ: e.pointerType, groesse: kontaktGroesse(e) });
        try { zeile.setPointerCapture(e.pointerId); } catch { /* synthetisch */ }
      }
      return;
    }
  }
  if (B.halb) {
    // Ein vom System abgebrochener Strich (pointercancel) geht weiter, wenn der Stift nahe am Ende innerhalb von 3 s wieder aufsetzt.
    const h = B.halb;
    const p = vonClient(e.clientX, e.clientY);
    if (setztWeiter(h.punkte[h.punkte.length - 1], p, performance.now() - (h.abgebrochen ?? 0), h.abriss ? ABRISS_MS : WEITER_MS, h.abriss ? ABRISS_RADIUS : undefined)) {
      clearTimeout(h.uhr);
      clearTimeout(B.fehltUhr);
      B.halb = null;
      if (h.abriss) h.abrisse = (h.abrisse ?? 0) + 1;
      h.abriss = false;
      h.zeiger = e.pointerId;
      h.kratz = kratzen();
      h.t = performance.now();
      B.offen = h;
      try { zeile.setPointerCapture(e.pointerId); } catch { /* der Prüfstand sendet Ereignisse ohne echten Zeiger */ }
      return;
    }
    beendeHalb();
  }
  // Tippt das Kind eine Folge weg, schreibt dieser Tipp nicht mit. Beim Zeigen und beim Wechsel der Schritte schreibt das Kind nicht.
  if (B.lage !== "start" || performance.now() < B.ignoriereBis || !B.eingabe) return;
  if (B.imDaneben) beendeWirkung();
  else if (lauf.anims.size) ueberspringeAlles();
  // Wer nach einer langen Pause wiederkommt, fängt frisch an: die angefangene Linie verschwindet.
  if (B.striche.length && performance.now() - B.letzterEnde > 12000) raeumeKind();
  clearTimeout(B.fehltUhr);
  stand.striche++;
  stand.zeigenVollstaendig = stand.zeigenVollstaendig !== false && B.gezeigteStriche >= B.vor.length;
  if (B.gezeigteStriche < B.vor.length) stand.ohneZeigen++;
  const p = /** @type {any} */ (e).haus ?? vonClient(e.clientX, e.clientY);
  const n = B.striche.length;
  const frei = B.schritt === "selbst";
  if (!n) B.ausOrdnung = false;
  let klasse = frei ? "frei" : ansatz(p, B.vor, n, B.faktor);
  // Lag schon ein Strich in falscher Reihenfolge (etwa der Punkt des i zuerst), fängt das Kind mit dem Strich an, der noch fehlt:
  // der Strich zählt als Reihenfolge-Fehler (das ganze Zeichen wird nach 0,8 s bewertet und beginnt von vorn), statt für immer „daneben“ zu sein.
  if (klasse === "daneben" && B.ausOrdnung && n < B.vor.length) {
    const r = startRadius(B.faktor);
    if (B.vor.slice(0, n).some((s) => Math.hypot(p[0] - s[0][0], p[1] - s[0][1]) <= r )) klasse = "reihenfolge";
  }
  const o = /** @type {NonNullable<typeof B.offen>} */ ({ punkte: [p], zeiger: e.pointerId, typ: e.pointerType, groesse: kontaktGroesse(e), klasse, index: n, g: null, pfad: null, rand: null, kratz: null, t: performance.now() });
  if (klasse !== "daneben" && klasse !== "ignoriert") {
    // Ansatz stimmt (oder frei): die Tinte fließt; ein Strich zur falschen Zeit bleibt blass
    const t = neueTinte(klasse === "reihenfolge");
    Object.assign(o, t);
    setzePfad(o, [p]);
    o.kratz = kratzen();
    if (klasse === "reihenfolge") for (let i = n + 1; i < B.vor.length; i++) if (Math.hypot(p[0] - B.vor[i][0][0], p[1] - B.vor[i][0][1]) <= 50) { o.index = i; break; }
  }
  B.offen = o;
  try { zeile.setPointerCapture(e.pointerId); } catch { /* der Prüfstand sendet Ereignisse ohne echten Zeiger */ }
}
/** So weit (Haus-Einheiten, ein Band = 100) muss sich ein Kontakt bewegen, damit er schreibt und nicht ruhende Hand ist. */
const RUHT_WEG = 20;
/** Der laufende Kontakt war die Hand: er verschwindet ohne Urteil. @param {PointerEvent} e der Kontakt, der jetzt schreibt */
function verwirfHand(e) {
  const hand = B.offen;
  if (!hand) return;
  hand.kratz?.ende();
  hand.g?.remove();
  try { zeile.releasePointerCapture(hand.zeiger); } catch { /* schon frei */ }
  B.offen = null;
  B.wartend.delete(e.pointerId);
  notiere("schreib-hand", { groesse: hand.groesse, neu: kontaktGroesse(e), typ: e.pointerType, weg: Math.round(laenge(hand.punkte)) });
}
/** @param {PointerEvent} e */
function strichLaeuft(e) {
  const o = B.offen;
  if (o && e.pointerId !== o.zeiger) {
    // Ein wartender Kontakt bewegt sich, der laufende ruht: der laufende war die Hand, der wartende schreibt ab seinem Anfang.
    const w = B.wartend.get(e.pointerId);
    if (!w) return;
    w.punkte.push(vonClient(e.clientX, e.clientY));
    if (laenge(o.punkte) >= RUHT_WEG) { B.wartend.delete(e.pointerId); return; }
    if (laenge(w.punkte) < RUHT_WEG) return;
    verwirfHand(e);
    const start = w.punkte[0];
    strichBeginnt(/** @type {PointerEvent} */ (/** @type {unknown} */ ({ pointerId: e.pointerId, pointerType: e.pointerType, width: e.width, height: e.height, button: 0, haus: start })));
    const neu = B.offen;
    if (neu && neu.zeiger === e.pointerId) {
      for (const q of w.punkte.slice(1)) neu.punkte.push(q);
      if (neu.pfad) setzePfad(neu, neu.punkte);
    }
    return;
  }
  if (!o || e.pointerId !== o.zeiger) return;
  const p = vonClient(e.clientX, e.clientY);
  const l = o.punkte[o.punkte.length - 1];
  const d = Math.hypot(p[0] - l[0], p[1] - l[1]);
  if (d < 1.2) return;
  if (d > SPRUNG) { o.spruenge = (o.spruenge ?? 0) + 1; return; } // Sprung der Position, kein Schreiben
  const jetzt = performance.now();
  o.kratz?.tempo((d / Math.max(8, jetzt - o.t)) * 1000);
  o.t = jetzt;
  o.punkte.push(p);
  if (o.pfad) setzePfad(o, o.punkte);
}
/** Ein Strich endet nur mit dem pointerup seines eigenen Zeigers. @param {PointerEvent} e */
function strichEndet(e) {
  B.wartend.delete(e.pointerId);
  const o = B.offen;
  if (!o || e.pointerId !== o.zeiger) return;
  strichLaeuft(e);
  // Erst nach ABRISS_MS bewerten: setzt der Stift so schnell nahe am Ende wieder auf, war es nur ein Abriss (strichBeginnt).
  try { zeile.releasePointerCapture(o.zeiger); } catch { /* schon frei */ }
  B.offen = null;
  B.letzterEnde = performance.now();
  const h = /** @type {NonNullable<typeof B.halb>} */ (o);
  h.abgebrochen = performance.now();
  h.abriss = true;
  h.abrisse = (h.abrisse ?? 0);
  h.uhr = window.setTimeout(beendeHalb, ABRISS_MS);
  B.halb = h;
}
/** Protokoll eines fertigen Strichs (docs/testprotokoll.md, schreib-strich). @param {NonNullable<typeof B.offen>} o */
function protokolliereStrich(o) {
  notiere("schreib-strich", { aufgabe: B.daten?.zeichen ?? null, schritt: B.schritt, klasse: o.klasse, punkte: o.punkte.length, laenge: Math.round(laenge(o.punkte)), typ: o.typ, groesse: o.groesse,
    start: o.punkte[0].map(Math.round), abstand: B.vor[o.index] ? Math.round(Math.hypot(o.punkte[0][0] - B.vor[o.index][0][0], o.punkte[0][1] - B.vor[o.index][0][1])) : null, radius: Math.round(startRadius(B.faktor)),
    abrisse: o.abrisse ?? 0, spruenge: o.spruenge ?? 0 });
}
/** Der Strich ist zu Ende: Tupfer aufräumen, dem Prüfer geben, freigeben. @param {NonNullable<typeof B.offen>} o */
function schliesseStrich(o) {
  o.kratz?.ende();
  B.letzterEnde = performance.now();
  if (o.punkte.length === 1 || laenge(o.punkte) < TIPP) o.pfad && setzePfad(o, [o.punkte[0]]);
  // nichts angenommen: B.offen wird vom Prüfer gelesen und danach freigegeben
  B.offen = o;
  B.hand?.pruefe();
  B.offen = null;
}
/**
 * pointercancel (das System bricht den Kontakt ab, etwa wenn die Hand aufliegt): kein Urteil. Der Strich bleibt stehen; setzt der Stift
 * nahe am Ende innerhalb von 3 s wieder auf, geht derselbe Strich weiter, sonst wird er verworfen (verblasst, nie bewertet).
 * @param {PointerEvent} e
 */
function strichAbbruch(e) {
  B.wartend.delete(e.pointerId);
  const o = B.offen;
  if (!o || e.pointerId !== o.zeiger) return;
  o.kratz?.ende();
  o.kratz = null;
  B.letzterEnde = performance.now();
  B.offen = null;
  const h = /** @type {NonNullable<typeof B.halb>} */ (o);
  h.abgebrochen = performance.now();
  h.uhr = window.setTimeout(beendeHalb, WEITER_MS);
  B.halb = h;
}
/** Der abgebrochene Strich geht nicht weiter: er wird verworfen, nie bewertet (kein Fehlversuch, kein „Versuch es noch einmal“). */
function beendeHalb() {
  const h = B.halb;
  if (!h) return;
  clearTimeout(h.uhr);
  B.halb = null;
  h.kratz?.ende();
  protokolliereStrich(h);
  if (h.abriss) { h.abriss = false; schliesseStrich(h); return; }
  B.hand?.verwerfe(h);
}
stiftFeld(zeile);
const stiftPlatz = stiftKnopf();
zeile.addEventListener("pointerdown", strichBeginnt);
zeile.addEventListener("pointermove", strichLaeuft);
zeile.addEventListener("pointerup", strichEndet);
zeile.addEventListener("pointercancel", strichAbbruch);
zeile.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    B.hand?.tastatur();
  }
});

// --- Prüfstand: Striche wie ein Stift ziehen -------------------------------------------------------------------------
const warteMs = (/** @type {number} */ ms) => new Promise((ok) => setTimeout(ok, ms));

/** Sendet Striche (Haus-Einheiten) als Zeigerereignisse auf das Blatt, wie ein Stift. @param {Punkt[][]} striche */
async function schreibeStriche(striche) {
  const o = { bubbles: true, composed: true, cancelable: true, pointerId: 7, isPrimary: true, pointerType: "pen", button: 0 };
  for (const s of striche) {
    const pts = s.length === 1 ? [s[0], [s[0][0] + 0.2, s[0][1]]] : s;
    const c0 = nachClient(/** @type {Punkt} */ (pts[0]));
    zeile.dispatchEvent(new PointerEvent("pointerdown", { ...o, buttons: 1, clientX: c0.x, clientY: c0.y }));
    for (let i = 1; i < pts.length; i++) {
      const c = nachClient(/** @type {Punkt} */ (pts[i]));
      zeile.dispatchEvent(new PointerEvent("pointermove", { ...o, buttons: 1, clientX: c.x, clientY: c.y }));
      if (i % 12 === 0) await warteMs(4);
    }
    const c1 = nachClient(/** @type {Punkt} */ (pts[pts.length - 1]));
    zeile.dispatchEvent(new PointerEvent("pointerup", { ...o, clientX: c1.x, clientY: c1.y }));
    // wie ein Kind: zwischen zwei Strichen länger als ABRISS_MS oben, und der Zug ist erst fertig, wenn der letzte Strich bewertet ist
    await warteMs(ABRISS_MS + 60);
  }
}

/** Dichter abtasten, damit die Linie glatt ankommt. @param {Punkt[][]} striche @returns {Punkt[][]} */
function dichter(striche) {
  return striche.map((s) => {
    if (s.length < 2) return s;
    /** @type {Punkt[]} */
    const aus = [s[0]];
    for (let i = 1; i < s.length; i++) {
      const n = Math.max(1, Math.ceil(Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]) / 6));
      for (let j = 1; j <= n; j++) aus.push([s[i - 1][0] + ((s[i][0] - s[i - 1][0]) * j) / n, s[i - 1][1] + ((s[i][1] - s[i - 1][1]) * j) / n]);
    }
    return aus;
  });
}

// =====================================================================================================
// EINFÜHRUNG im echten Spielbild (docs/spielbau.md §8, Idee §6)
// =====================================================================================================
// Eine kleine Geschichte am Beispiel i: Das Kind sieht das graue i, den Punkt mit der Eins und den Pfeil, fährt nach, sieht die Farbe
// der Nähe, und das i kommt in sein Heft. Nicht gebucht, das Heft bleibt, wie es war.

/** Die Einführung: Sätze, Hilfe und Zug für den Prüfstand (rahmen/einfuehrung-lauf.js). */
const stand = {
  phase: "laden", aufgabe: /** @type {string | null} */ (null), nr: 0, versuche: 0, hilfeStufe: 0, vorschau: true, lernstufe: /** @type {string | null} */ (null),
  /** zeigen | nachfahren | selbst (Rückmeldung 2026-12-06). */ schritt: "nachfahren",
  /** Darf das Kind gerade schreiben? */ eingabe: true,
  /** Wie viele Striche das Kind begonnen hat, und wie oft davor noch nicht das ganze Zeichen gezeigt war (muss 0 bleiben). */ striche: 0, ohneZeigen: 0,
  /** Wurde vor jedem Strich des Kindes immer das ganze Zeichen gezeigt? */ zeigenVollstaendig: /** @type {boolean | undefined} */ (undefined),
};
const E = einfuehrungsLauf({ ton: () => leiste.ton, text: () => blase.text, stand });
// Ohne Ton kürzt nur ein Tipp des Kindes die Lesezeit ab, nie die Einstellung (spielbau.md §8). Hilfe, Pause und Leiste nicht.
E.verbindeTippen(document, { ausser: [hilfe, pause, leiste, stiftPlatz] });

/** Sonnenring auf Dingen der Einführung (Blatt, Spur, Heft). @param {(Element | null | undefined)[]} els */
function ring(els) {
  for (const el of B.ringAuf) { if (el instanceof SVGElement) /** @type {SVGElement} */ (el).style.filter = ""; el.classList.remove("ring-sonne"); el.removeAttribute("data-ring"); }
  B.ringAuf = /** @type {Element[]} */ (els.filter(Boolean));
  for (const el of B.ringAuf) {
    if (el instanceof SVGElement) { /** @type {SVGElement} */ (el).style.filter = "drop-shadow(0 0 6px #F2C14E) drop-shadow(0 0 3px #F2C14E)"; el.setAttribute("data-ring", "1"); } else el.classList.add("ring-sonne");
  }
}
function ringWeg() {
  for (const el of B.ringAuf) { if (el instanceof SVGElement) /** @type {SVGElement} */ (el).style.filter = ""; el.classList.remove("ring-sonne"); }
  B.ringAuf = [];
}

/** Die Einführung im echten Spielbild. Mit `r` gilt sie danach als gesehen, und die Rundenzeit beginnt. @param {{ einfuehrungGesehen(): void, beginneZeit(): void }} [r] */
function einfuehrung(r) {
  const e = einleitung;
  const satz = E.satz;
  const aufgabe = { ziel: { key: "schreiben:i", daten: datenAus("schreiben:i") }, stufe: "material" };
  /** @type {ReturnType<typeof stelleAufgabe> | null} */
  let demo = null;
  const gemerkt = { eintraege: [...heft.eintraege], seiten: heft.seiten };
  return E.spiele(async () => {
    try {
      neuerLauf();
      B.letzteStufe = null;
      /** @type {() => void} */
      let getan = () => {};
      let ersterStrich = () => {};
      const geschrieben = new Promise((ok) => { getan = () => ok(undefined); });
      const erster = new Promise((ok) => { ersterStrich = () => ok(undefined); });
      // Das Blatt, die graue Spur, der Punkt mit der Eins, der Pfeil.
      B.demoHalt = new Promise((ok) => { B.demoFrei = () => ok(undefined); });
      const meldeDemo = { passtNicht() {}, geloest: () => getan() };
      const du = stelleAufgabe(aufgabe, meldeDemo, { demo: true });
      demo = du;
      ring([blatt]);
      await satz(e.blatt);
      ring([idealEl]);
      await satz(e.grau);
      ring([hinweiseEl.querySelector('[data-start="0"]')]);
      await satz(e.punkt);
      ring([hinweiseEl.querySelector("[data-pfeil]")]);
      await satz(e.pfeil);
      ringWeg();
      // Jetzt du: Stift auf den Punkt, den Strich nachfahren, dann der Punkt.
      ring([hinweiseEl.querySelector('[data-start="0"]')]);
      const zug = { art: "schreiben", von: "#feld", wie: "richtig" };
      const beobachter = new MutationObserver(() => { if (spurKind.children.length) ersterStrich(); });
      beobachter.observe(spurKind, { childList: true });
      E.hilfe(() => satz(e.setz).then(() => satz(e.fahr)), { bis: geschrieben });
      const kind = E.kind(zug, geschrieben);
      await satz(e.setz);
      await satz(e.fahr);
      await Promise.race([erster.then(() => satz(e.tupfen)), geschrieben]);
      await kind;
      beobachter.disconnect();
      ringWeg();
      // Die Farbe der Nähe: nach dem Strich wird die eigene Linie gefärbt; zuerst steht sie, dann trocknet das i und wandert ins Heft.
      await wirkungFertigDemo(aufgabe, satz, e);
      await satz(e.woanders);
      await satz(e.nochmal);
      await satz(e.los);
    } finally {
      ueberspringeAlles();
      ringWeg();
      demo?.abbau();
      raeumeKind();
      idealEl.replaceChildren();
      hinweiseEl.replaceChildren();
      B.lage = "leer";
      B.letzteStufe = null;
      heft = gemerkt;
      zeichneHeft();
    }
  }, r);
}

/** Nach dem i des Kindes: die Wirkung läuft schon (Färben, Glanz); die Sätze zur Farbe und zum Heft. @param {any} aufgabe @param {(sag: any) => Promise<unknown>} satz @param {typeof einleitung} e */
async function wirkungFertigDemo(aufgabe, satz, e) {
  void aufgabe;
  // Zuerst die Färbung zeigen: das Zeichen steht ein, zwei Sätze lang da (Ring auf der Linie), dann trocknet es.
  const gruppe = spurKind.lastElementChild;
  ring([gruppe]);
  await satz(e.nah);
  // Ein Beispiel für „daneben“: ein kurzes orange-gestricheltes Stück daneben.
  const beispiel = stil(svgEl("path", { d: "M150 125 L150 190" }), { ...LINIE, stroke: TINTE_WEIT, "stroke-width": 9, "stroke-dasharray": "11 9", "stroke-linecap": "butt" });
  spurKind.append(beispiel);
  ring([beispiel]);
  await satz(e.weit);
  beispiel.remove();
  ringWeg();
  B.demoFrei();
  ring([heftEl]);
  await satz(e.heft);
  ringWeg();
  await wirkungFertig.catch(() => undefined);
}

// =====================================================================================================
// RAHMEN (aus der Vorlage)
// =====================================================================================================

const params = new URLSearchParams(location.search);
const wunsch = einmal(params.get("thema")); // ?thema= gilt nur für die erste Runde der Seite
// ?stufe=<id> nur im Testbetrieb: jede Aufgabe auf dieser Lernstufe; die Runde ist dann eine Vorschau (schreibt nicht).
const PRUEF_STUFE = testbetrieb() ? params.get("stufe") || null : null;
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
/** @type {{ zuege: () => any[], richtigerZug: () => any, hilfe: (s: 1 | 2) => void, neuStellen?: () => void } | null} */
let offeneAufgabe = null;
const ORTE = { hilfe: "#hilfe >>> ls-knopf", haus: "#leiste >>> a.haus", weiter: "#pause >>> ls-knopf.weiter" };
const WEITER = { art: "tippen", von: ORTE.weiter };
const einfuehrungsZug = () => E.zug;
meldePruefSchnittstelle({
  zustand: () => ({ ...stand }),
  zuege: () => (stand.phase === "aufgabe" ? offeneAufgabe?.zuege() ?? [] : stand.phase === "pause" ? [WEITER] : stand.phase === "einfuehrung" ? [einfuehrungsZug()].filter(Boolean) : []),
  richtigerZug: () => (stand.phase === "aufgabe" ? offeneAufgabe?.richtigerZug() ?? null : stand.phase === "pause" ? WEITER : stand.phase === "einfuehrung" ? einfuehrungsZug() : null),
  orte: ORTE,
  /** Die eigene Art „schreiben“: Striche wie ein Stift ziehen (richtig, gegenlauf, reihenfolge); sonst wie die Vorgabe. @param {any} zug */
  async fuehreAus(zug) {
    if (zug.art !== "schreiben") return standardZug(zug);
    // Das Kind schreibt erst, wenn das ganze Zeichen gezeigt ist und der Schritt offen ist (nicht beim Zeigen und Wechseln).
    for (let n = 0; n < 400 && !B.eingabe; n++) await warteMs(50);
    await schreibeStriche(dichter(pruefZug(B.vor, zug.wie ?? "richtig")));
    // Das Urteil kommt erst 0,8 s nach dem letzten Strich; der Zug ist erst danach zu Ende (sonst schriebe der Prüfstand dazwischen).
    await warteMs(ABSCHLUSS_MS + 150);
  },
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
    const melde = {
      passtNicht() {
        versuche++;
        stand.versuche = versuche;
        if (versuche === 2 && stufe === 0) hilfe.leuchte();
      },
      /** Die Hilfe leuchtet (Ansatz zweimal daneben). */
      leuchte() { if (stufe === 0) hilfe.leuchte(); },
      /** Vorzeigen oder die Tastatur: zählt wie Hilfe, nie gekonnt ohne Hilfe. @param {number} s */
      hilfeAuf(s) {
        stufe = Math.max(stufe, s);
        stand.hilfeStufe = stufe;
      },
      /** @param {string} key */
      geloest(key) {
        hilfeTippen = null;
        offeneAufgabe = null;
        stand.phase = "folge";
        fertig({ key, versuche, hilfe: stufe, ms: Math.max(0, Date.now() - start - Math.round(B.fremdMs)) }); // Zeigen und Wechsel gehören nicht zum Tempo des Kindes
      },
    };
    /** @type {ReturnType<typeof stelleAufgabe>} */
    let a;
    try {
      a = stelleAufgabe(aufgabe, melde);
    } catch (e) {
      hilfeTippen = null;
      fehler(e);
      return;
    }
    offeneAufgabe = { zuege: () => a.zuege(), richtigerZug: () => a.richtigerZug(), hilfe: (s) => a.hilfe(s),
      // Nach der Einführung („Anleitung“): dieselbe Aufgabe noch einmal hinlegen; der Stand der Hilfe bleibt.
      neuStellen: () => {
        a.abbau();
        a = stelleAufgabe(aufgabe, melde); // wieder Zeigen – Nachfahren – Selbst, nicht als Vorführung
      } };
    hilfeTippen = () => {
      stufe = Math.min(2, stufe + 1);
      stand.hilfeStufe = stufe;
      a.hilfe(/** @type {1 | 2} */ (stufe));
    };
  });
}

// --- Wechsel der Stufe oder des Themas: eine kurze Szene (Regeln §8: kein Wechsel ohne Bild) -------------------------
/**
 * Vor jeder Aufgabe: wechselt die Stufe, zieht sich die graue Spur in die Startpunkte zurück (≤ 0,6 s) bzw. verblassen die Punkte, und der
 * Erzähler sagt den Wechsel; die erste Aufgabe danach schreibt das Kind ohne Zählung für die Größenleiter (Mini-Einführung).
 * Kommt mitten in der Runde ein neues Thema (die Lernsteuerung bietet `neuesThema` an), gleitet das Blatt zur Seite und ein neues herein.
 * @param {{ stufe?: string, neuesThema?: { id: string, name: string }, ziel?: any }} aufgabe
 */
async function bereiteAufgabe(aufgabe) {
  const stufe = aufgabe.stufe ?? "material";
  const vorher = B.letzteStufe;
  B.letzteStufe = stufe;
  B.schonung = false;
  const neuesThema = aufgabe.neuesThema ?? null;
  if (!neuesThema && (!vorher || vorher === stufe)) return;
  stand.phase = "folge";
  const L = neuerLauf();
  const { bewege, warte } = mit(L);
  /** @type {() => void} */
  let getippt = () => {};
  const tipp = new Promise((ok) => { getippt = () => ok(undefined); });
  const abmelden = beimTippen(() => {
    ueberspringeAlles();
    getippt();
  });
  try {
    if (neuesThema) {
      // Das Blatt gleitet zur Seite, ein neues herein.
      await bewege(blatt, [{ transform: "translateX(-50%)" }, { transform: "translateX(-190%)" }], 280, { transform: "translateX(190%)" }, { easing: "ease-in" });
      raeumeKind();
      idealEl.replaceChildren();
      hinweiseEl.replaceChildren();
      leiste.setAttribute("thema", neuesThema.name);
      await bewege(blatt, [{ transform: "translateX(190%)" }, { transform: "translateX(-50%)" }], 280, { transform: "translateX(-50%)" }, { easing: "ease-out" });
      blatt.style.transform = "";
      B.schonung = true;
    } else if (vorher) {
      // Die Hilfe der alten Stufe liegt noch da und zieht sich zurück (oder kommt wieder).
      const daten = aufgabe.ziel?.daten;
      B.schonung = true;
      if (daten) {
        const neu = vorlageImBlatt(daten, stufe);
        zeichneHaus(mitLineatur(daten, stufe));
        legeIdeal(neu);
        legeHinweise(neu);
        const alt = { ideal: vorher === "material" ? 1 : 0, hinweise: vorher !== "kopf" ? 1 : 0 };
        const neuSicht = { ideal: stufe === "material" ? 1 : 0, hinweise: stufe !== "kopf" ? 1 : 0 };
        idealEl.style.opacity = String(alt.ideal);
        hinweiseEl.style.opacity = String(alt.hinweise);
        await warte(300);
        await Promise.all([
          bewege(idealEl, [{ opacity: alt.ideal }, { opacity: neuSicht.ideal }], 600, { opacity: String(neuSicht.ideal) }),
          bewege(hinweiseEl, [{ opacity: alt.hinweise }, { opacity: neuSicht.hinweise }], 600, { opacity: String(neuSicht.hinweise) }),
        ]);
      }
      const sag = stufe === "vorstellung" ? erzaehler.ohneSpur : stufe === "kopf" ? erzaehler.nurWort : null;
      if (sag) await Promise.race([sag({ zeigen: true }).catch(() => undefined), tipp, new Promise((ok) => setTimeout(ok, 4000))]); // nie länger als 4 s in der Folge hängen
    }
  } finally {
    abmelden();
  }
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
      B.ignoriereBis = performance.now() + 250;
      ueberspringeAlles();
      fertig();
    });
    wirkungFertig.catch(() => undefined).then(() => new Promise((w) => setTimeout(w, NACH_WIRKUNG_MS))).then(fertig);
  });
}

// --- Pause am Rundenende (bedienung.md 7.1) --------------------------------------------------------
/** @param {{ hinweis?: string | null, zeit?: { schluss: boolean, satz: string | null }, echteDinge?: { thema?: string, fach?: string, titel?: string, text?: string } | null }} [optionen] */
async function zeigePause({ hinweis = null, zeit = { schluss: false, satz: null }, echteDinge = null } = {}) {
  const karte = $("sachmoment");
  fuelleSachmoment(karte, leiste.ton && !zeit.satz);
  if (zeit.satz && leiste.ton) sage(zeit.satz);
  const spiel = hinweis ? (ctx?.spiele?.spiele ?? []).find((/** @type {any} */ s) => s.id === hinweis) : null;
  if (spiel) {
    const a = document.createElement("a");
    a.className = "hinweis";
    a.href = spiel.datei;
    a.tabIndex = 0; // WebKit (Safari, macOS-Vorgabe) erreicht Links mit Tab nur mit tabindex
    a.innerHTML = `<img src="${esc(new URL(spiel.symbol, new URL("../../", import.meta.url)).href)}" alt=""><span>${esc(spiel.titel)}</span>`;
    karte.append(a);
  }
  stand.phase = "pause";
  await pause.zeige({ ...zeit, echteDinge }); // „Alle Spiele“ navigiert selbst (speichert vorher), „Weiter“ löst auf
  stand.phase = "laden";
}

// --- Elternansicht (?eltern): beschreibend, kein Vergleich; dazu „Bildschirm messen“ ---------------------------------
async function elternansicht() {
  const e = document.createElement("section");
  e.className = "eltern auswahl";
  const eintrag = (await ladeCtx().catch(() => null))?.spiele.spiele.find((/** @type {any} */ s) => s.id === SPIEL_ID);
  const beschreibung = typeof eintrag?.beschreibung === "string" ? eintrag.beschreibung.trim() : "";
  const kartePx = Math.round(85.6 * pxProMm);
  e.innerHTML = `<h1>${esc(leiste.getAttribute("titel"))}</h1>${beschreibung ? `<p class="beschreibung">${esc(beschreibung)}</p>` : ""}<div class="eigenes"></div>
    <div class="eichung"><h2>Bildschirm messen</h2>
      <p>Damit die Schrift so groß ist, wie sie auf Papier wäre: Eine Bankkarte (85,6 mm breit) flach an den Bildschirm legen und das Feld mit dem Regler genauso breit machen.</p>
      <div class="karte" id="eich-karte" style="width:${kartePx}px"></div>
      <input type="range" id="eich-regler" min="150" max="800" value="${kartePx}" aria-label="Breite der Bankkarte">
      <p><button type="button" id="eich-ok">Speichern</button> <span id="eich-ergebnis"></span></p></div>
    <p><a href="../../eltern.html">Themen im Elternbereich</a> · <a href="${esc(location.pathname.split("/").pop())}">Zum Spiel</a></p>`;
  fuelleEltern(/** @type {HTMLElement} */ (e.querySelector(".eigenes")));
  document.body.append(e);
  const regler = /** @type {HTMLInputElement} */ (e.querySelector("#eich-regler"));
  const karte = /** @type {HTMLElement} */ (e.querySelector("#eich-karte"));
  regler.addEventListener("input", () => { karte.style.width = `${regler.value}px`; });
  e.querySelector("#eich-ok")?.addEventListener("click", () => {
    pxProMm = Number(regler.value) / 85.6;
    speichere("schreiben-eichung", { pxProMm });
    const ergebnis = e.querySelector("#eich-ergebnis");
    if (ergebnis) ergebnis.textContent = "Gespeichert.";
  });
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
    echteDinge: { titel: VORSCHAU.thema },
    einfuehrungGesehen() {},
    beginneZeit() {},
    naechste() {
      const key = keys.shift();
      const daten = key ? datenAus(key) : null;
      const n = VORSCHAU.aufgaben.length - keys.length;
      return key && daten ? { ziel: { key, daten }, auch: [], stufe: n <= 2 ? "material" : n === 3 ? "vorstellung" : "kopf" } : null;
    },
    melde() { return null; },
    async ende() { return { hinweisSpiel: null }; },
  };
}

/** Die Einführung lief schon (sie kommt bei jedem Start einmal, danach über „Anleitung“). */
let einfuehrungGespielt = false;

// „Anleitung“: die Einführung im Spielbild jederzeit wieder (während einer Aufgabe); danach steht die Aufgabe wieder da.
$("anleitung")?.addEventListener("click", async () => {
  if (stand.phase !== "aufgabe" || E.laeuft) return;
  const merke = offeneAufgabe;
  await einfuehrung();
  merke?.neuStellen?.();
  stand.phase = "aufgabe";
});

/** Die Größenleiter nach einer Aufgabe: Aufstieg bei 8 von 10 ohne Hilfe, Rückfall bei 3 Fehlversuchen; je Kind gespeichert. @param {{ hilfe: number, versuche: number }} e */
function leiterWeiter(e) {
  const { leiter: neu } = nachAufgabe(leiter, { hilfe: e.hilfe, fehlversuche: e.versuche, schonung: B.schonung });
  leiter = neu;
  if (!stand.vorschau) speichere("schreiben-leiter", leiter);
}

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

  const naechste = () => aufStufe(r.naechste());
  let aufgabe = naechste();
  if (!aufgabe && vorschau) {
    r = vorschauRunde();
    aufgabe = naechste();
  }
  leiste.setAttribute("thema", r.thema);

  // Das Spiel beginnt mit der Einführung im echten Spielbild (bei jedem Start; in der Vorschau nur mit ?einfuehrung).
  // Die Rundenzeit beginnt danach (E.spiele ruft r.beginneZeit(), G14).
  if (!einfuehrungGespielt && aufgabe && (!vorschau || params.has("einfuehrung"))) {
    einfuehrungGespielt = true;
    await einfuehrung(r);
  }
  $("anleitung")?.removeAttribute("hidden");

  while (aufgabe) {
    await bereiteAufgabe(aufgabe);
    const e = await spieleAufgabe(aufgabe);
    const ergebnis = { key: e.key, ok: e.versuche === 0, hilfe: e.hilfe, ms: e.ms };
    r.melde(e.key, ergebnis);
    leiterWeiter({ hilfe: e.hilfe, versuche: e.versuche });
    document.dispatchEvent(new CustomEvent("ls-ergebnis", { detail: ergebnis })); // für die Browser-Prüfung
    await warteFolge();
    aufgabe = naechste();
  }

  const { hinweisSpiel } = await r.ende();
  await wirkungFertig.catch(() => undefined);
  await new Promise((ok) => setTimeout(ok, 450)); // ein Tipp, der die Folge übersprungen hat, trifft nicht gleich die Pause
  await zeigePause({ hinweis: hinweisSpiel, zeit: vorschau ? undefined : await amRundenende(), echteDinge: r.echteDinge });
  B.lage = "leer";
  B.letzteStufe = null;
  raeumeKind();
  return spieleRunde(vorschau);
}

// --- Start ---------------------------------------------------------------------------------------
async function start() {
  await leiste.bereit(); // Ton-Einstellung geladen
  const [eichung, gespeicherteLeiter, gespeichertesHeft] = await Promise.all([
    lade("schreiben-eichung", { pxProMm: 0 }).catch(() => ({ pxProMm: 0 })),
    lade("schreiben-leiter", leiterStart()).catch(() => leiterStart()),
    lade("schreiben-heft", { eintraege: [], seiten: 0 }).catch(() => ({ eintraege: [], seiten: 0 })),
  ]);
  if (eichung.pxProMm > 1) pxProMm = eichung.pxProMm;
  leiter = { stufe: Number(gespeicherteLeiter.stufe) || 0, ergebnisse: Array.isArray(gespeicherteLeiter.ergebnisse) ? gespeicherteLeiter.ergebnisse : [] };
  heft = { eintraege: Array.isArray(gespeichertesHeft.eintraege) ? gespeichertesHeft.eintraege.slice(0, HEFT_SEITE) : [], seiten: Number(gespeichertesHeft.seiten) || 0 };
  if (params.has("eltern")) return elternansicht();
  zeichneHaus(true);
  zeichneHeft();
  wendeGroesse(false);
  const c = await ladeCtx().catch(() => null);
  const nichtEingetragen = c !== null && !eingetragen(c);
  if (nichtEingetragen) protokoll(`${SPIEL_ID}: nicht in spiele.json – Vorschau, schreibt nicht`);
  const vorschau = ["pause", "hinweis", "eltern", "einfuehrung"].some((p) => params.has(p)) || PRUEF_STUFE !== null || !c || nichtEingetragen;
  stand.vorschau = vorschau;
  if (!(await starteSpielzeit({ zaehlen: !vorschau }))) return;
  if (params.has("pause") || params.has("hinweis")) {
    const andere = (ctx?.spiele?.spiele ?? []).find((/** @type {any} */ s) => s.id !== SPIEL_ID)?.id ?? null;
    await zeigePause({ hinweis: params.has("hinweis") ? params.get("hinweis") || andere : null, echteDinge: { titel: VORSCHAU.thema } });
  }
  await spieleRunde(vorschau);
}

start().catch((e) => {
  protokoll(`${SPIEL_ID}: ${/** @type {any} */ (e)?.message ?? e}`);
  stand.phase = "fehler";
  erzaehler.gehtNicht();
});
