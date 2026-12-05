// M20 Streifenbrett (Idee: docs/spiele/mathe/m20-streifenbrett.md, „Timo versteckt sich“). Am Gartentor steht auf dem Täfelchen eine
// Plus- oder Minusaufgabe bis 20. Timo steckt hinter einem der 20 Büsche der Hecke, und das Kind tippt den Busch, hinter dem er
// steckt: der Ort ist das Ergebnis (das Tor ist die Null). Stimmt der Busch, raschelt er, Timo schießt heraus, und seine Radspur
// rollt auf dem Kiesweg vom Tor bis vor den Busch (a helle, b dunkle Abschnitte; bei Minus c helle vor und b dunkle zurück).
// Sonst schaut ein Tier aus dem Busch, ein Pflock zeigt, welche Zahl dort liegt, und Timo bleibt versteckt. Die Büsche tragen keine
// Zahlen, nur die Laternen nach 5, 10 und 15 (Stufe material mit schwachen Lücken, vorstellung nur Laternen, kopf nur Hecke).
//
// Aufbau wie die Spielvorlage (spiele/vorlage/spiel.js, dort die Schritte zum eigenen Spiel):
//   SPIELWELT  Kennung, Aufgabenarten, Sätze des Erzählers, Klänge
//   GARTEN     Maße, Hecke, Timo, Spur, Wirkungen (richtig, daneben), Stufenwechsel, Rundenende
//   AUFGABE    eine Aufgabe darstellen, prüfen (der Busch urteilt), Hilfe-Stufen
//   EINFÜHRUNG im echten Spielbild (docs/spielbau.md §8): Kofi macht vor, dann tippt das Kind
//   RAHMEN     aus der Vorlage; die Lernsteuerung bestimmt die Länge der Runde
//
// Vorschau-Parameter wie in der Vorlage (?pause, ?hinweis, ?eltern, ?einfuehrung, ?thema=, ?pruefen, ?stufe=).

import "../../rahmen/leiste.js";
import "../../rahmen/blase.js";
import "../../rahmen/hilfe.js";
import "../../rahmen/pause.js";
import "../../rahmen/gekonnt.js";
import "../../rahmen/knopf.js";
import * as Runde from "../../runde/runde.js";
import { paketAus } from "../../aufgabenarten.js";
import { meldePruefSchnittstelle, testbetrieb } from "../../rahmen/pruefen.js";
import { einfuehrungsLauf } from "../../rahmen/einfuehrung-lauf.js";
import { sperreTouch, protokoll, esc } from "../../lernspiel.js";
import { sprich } from "../../kern/stimme.js";
import { runde, einmal } from "../../lernsteuerung.js";
import { starteSpielzeit, amRundenende, sage } from "../../rahmen/spielzeit.js";
import {
  kandidaten, spurVon, abschnittMs, tonHoehe, stufeBild, naechsteFreude, naechstesTier, witz, ortVon,
  aufgabeTeile, gleichungTeile, hierTeile, hilfeTeile, hilfeVon, PLAETZE, LATERNEN,
} from "./logik.js";
import {
  W, X0, HECKE_OBEN, HECKE_UNTEN, WEG_OBEN, WEG_UNTEN, ortX, randX, baueHecke, pfostenSvg, laterneSvg, spurAbschnitt, pflock, baendelSvg, handSvg, tierSvg, blattSvg,
} from "./garten.js";

sperreTouch();

const $ = (/** @type {string} */ id) => /** @type {any} */ (document.getElementById(id));
const leiste = $("leiste");
const blase = $("blase");
const hilfe = $("hilfe");
const pause = $("pause");
const gekonntEl = $("gekonnt");
const hecke = $("hecke");
const tafelEl = $("tafel");
const kofiEl = $("kofi");
const kofiKoerper = $("kofi-koerper");
const rolleEl = $("timo-rolle");
const rolleKoerper = $("timo-rolle-koerper");
const goldEl = $("gold");
const hintenEl = $("hinten");
const tiereEl = $("tiere");
const spurenEl = $("spuren");
const pfloeckeEl = $("pfloecke");
const laternenEl = $("laternen");

// =====================================================================================================
// SPIELWELT
// =====================================================================================================

/** Kennung des Spiels: steht einmal in der HTML-Datei an <ls-leiste spiel>. */
const SPIEL_ID = leiste.getAttribute("spiel");

/** Aufgabenarten (gilt nur, solange das Spiel nicht in spiele.json steht; dort steht dasselbe). */
const ARTEN = [{ art: "paket", max: 20, stufen: ["material", "vorstellung", "kopf"] }];

/** Längstens so lange wartet die Folge auf das Ende der Wirkung (Regeln §1: etwa 2,5 s, höchstens 3 s). */
const FOLGE_MAX_MS = 3000;
const NACH_WIRKUNG_MS = 150;
/** So lange wartet die Pause längstens auf die letzten Sätze (eine Notbremse, falls die Stimme hängt). */
const SATZ_WARTE_MS = 3000;

/** Nur Vorschau: Aufgaben, falls die Lernsteuerung nichts liefert. */
const VORSCHAU = { thema: "Plus und Minus bis 20", aufgaben: ["paket:plus-bis-10-gemischt:6+3", "paket:minus-bis-10-gemischt:9-4", "paket:plus-bis-10-gemischt:5+2", "paket:minus-bis-10-gemischt:8-3"] };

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
/** Ruhe zwischen den Stücken eines Satzes („Sechs“ – „Plus“ – „Drei.“). */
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
/** Die Stücke als Text zum Lesen: nach einem Satzzeichen groß, sonst klein („Sechs plus drei gleich neun.“). @param {string[]} l */
const anzeige = (l) => l.map((t, i) => (i > 0 && !/[.?!]$/.test(l[i - 1]) ? t.charAt(0).toLowerCase() + t.slice(1) : t)).join(" ");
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
  /** Die Aufgabe zum Anhören („Acht plus fünf.“); fällt weg, wenn das Kind vorher tippt. */
  aufgabe: (/** @type {any} */ d) => (TEXTE ? sagtTeile(aufgabeTeile(TEXTE, d), { verwerfbar: true }) : Promise.resolve("still")),
  /** Hilfe 2 oder die Einführung: die Gleichung. */
  gleichung: (/** @type {any} */ d, /** @type {{ zeigen?: boolean }} */ o = {}) => (TEXTE ? sagtTeile(gleichungTeile(TEXTE, d), o) : Promise.resolve("still")),
  /** Daneben: wo die getippte Zahl liegt, dann der klare Auftrag; beides fällt nach einem Tipp weg. */
  daneben: (/** @type {number} */ x) => {
    const hier = TEXTE ? sagtTeile(hierTeile(TEXTE, x), { verwerfbar: true }) : Promise.resolve("still");
    return hier.then(() => spricht(() => { letzteFolge = null; return blase.sage("Versuch es noch einmal."); }, true));
  },
  /** Hilfe 1: die Probe als Satz. */
  probe: (/** @type {any} */ d) => (TEXTE ? sagtTeile(hilfeTeile(TEXTE, d), { zeigen: true }) : Promise.resolve("still")),
  /** Anfang einer Runde nach der Pause. */
  rundenanfang: (/** @type {any} */ o) => spricht(() => blase.sage("Timo versteckt sich.", o)),
  /** Rundenende: Timo fährt alle Spuren ab. */
  rundenende: () => spricht(() => { letzteFolge = null; return blase.sage("Timo fährt alle Spuren ab."); }),
  /** Stufenwechsel (ein Satz, wo die Laternen verschwinden). */
  wechsel: () => (TEXTE ? sagt(TEXTE.wechsel["laternen-ab"]) : Promise.resolve("still")),
  gehtNicht: () => blase.sage("Das Spiel geht gerade nicht."),
};

/**
 * Die Sätze der Einführung (docs/spielbau.md §8): in Ruhe, als kleine Geschichte. Jeder steht als feste Zeichenkette in
 * blase.sage (für `npm run audio`); jeder Schritt wartet, bis der Satz zu Ende ist.
 */
const einleitung = {
  timo: (/** @type {any} */ o) => spricht(() => blase.sage("Timo spielt Verstecken in der Hecke.", o)),
  kofi: (/** @type {any} */ o) => spricht(() => blase.sage("Kofi sucht ihn.", o)),
  tafel: (/** @type {any} */ o) => spricht(() => blase.sage("Am Tor steht die Aufgabe.", o)),
  drei: (/** @type {any} */ o) => spricht(() => blase.sage("Drei plus zwei.", o)),
  laterne: (/** @type {any} */ o) => spricht(() => blase.sage("Nach fünf Büschen steht eine Laterne.", o)),
  tippt: (/** @type {any} */ o) => spricht(() => blase.sage("Kofi tippt auf den Busch an der Laterne.", o)),
  da: (/** @type {any} */ o) => spricht(() => blase.sage("Da ist Timo!", o)),
  spur: (/** @type {any} */ o) => spricht(() => blase.sage("Die Spur zeigt drei und zwei.", o)),
  jetzt: (/** @type {any} */ o) => spricht(() => blase.sage("Jetzt suchst du.", o)),
  vier: (/** @type {any} */ o) => spricht(() => blase.sage("Vier plus zwei.", o)),
  tipp: (/** @type {any} */ o) => spricht(() => blase.sage("Tipp auf den Busch.", o)),
  tiere: (/** @type {any} */ o) => spricht(() => blase.sage("Hinter anderen Büschen wohnen Tiere.", o)),
  nochmal: (/** @type {any} */ o) => spricht(() => blase.sage("Dann probierst du es einfach noch einmal.", o)),
  lernen: (/** @type {any} */ o) => spricht(() => blase.sage("So lernst du rechnen bis zwanzig.", o)),
  los: (/** @type {any} */ o) => spricht(() => blase.sage("Jetzt geht es los.", o)),
};

/** Elternansicht (?eltern): beschreibend, von Stärken aus, kein Vergleich (3.3). @param {HTMLElement} feld */
function fuelleEltern(feld) {
  feld.innerHTML = `<p>Timo versteckt sich in einer langen Gartenhecke aus 20 Büschen. Ihr Kind sieht am Tor eine Plus- oder Minusaufgabe bis 20
    und tippt den Busch, hinter dem Timo steckt: Das Ergebnis ist der Ort. Die Büsche tragen keine Zahlen, nur nach jedem fünften steht eine
    Laterne. Stimmt der Busch, springt Timo heraus, und seine Radspur auf dem Kiesweg zeigt, wie die Aufgabe dorthin führt: helle und
    dunkle Abschnitte bis vor den Busch. Sonst schaut ein Tier aus dem Busch, und ein Pflock zeigt, welche Zahl dort liegt.</p>
    <p>Wer den Ort kennt, findet ihn mit einem Blick (zweite Laterne und noch drei); Busch für Busch zu zählen dauert, Raten weckt nur Tiere.
    Welche Aufgaben dran sind und was Ihr Kind schon kann, steht bei den Themen im Elternbereich.</p>`;
}

/**
 * Sachmoment der Pause (K1, K8, L13): ein Mach-mit-Satz, ruhig, nie Bedingung.
 * @param {HTMLElement} karte @param {boolean} ton
 */
function fuelleSachmoment(karte, ton) {
  karte.replaceChildren();
  const satz = document.createElement("p");
  satz.textContent = "Stellt euch beim Gehen Aufgaben, wie Kofi.";
  karte.append(satz);
  // Derselbe Satz steht als feste Zeichenkette im Aufruf sprich, damit `npm run audio` ihn findet.
  // Nach den Sätzen der Folge, damit keiner abgeschnitten wird.
  if (ton) spricht(() => sprich("Stellt euch beim Gehen Aufgaben, wie Kofi."));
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
  /** Der Busch raschelt: Blätter. */
  rascheln: () => { rauschen(0.2, "bandpass", 2600, 0.05); rauschen(0.14, "highpass", 3200, 0.03, 0.09); },
  /** Timo kichert: drei schnelle Töne nach oben. */
  kichern: () => { for (let k = 0; k < 4; k++) ton(620 + (k % 2) * 160 + k * 30, { dauer: 0.07, typ: "triangle", laut: 0.05, spaeter: k * 0.085 }); },
  /** Ein Abschnitt der Spur, je einer eine Stufe höher; nach dem fünften ein kleiner Klick. @param {number} i @param {boolean} absatz */
  spur: (i, absatz) => {
    ton(tonHoehe(i), { dauer: 0.08, typ: "triangle", laut: 0.05 });
    if (absatz) ton(1500, { dauer: 0.035, typ: "square", laut: 0.025, spaeter: 0.04 });
  },
  /** Das Täfelchen klappt hin: hohles Holz. */
  tock: () => { ton(240, { dauer: 0.09, typ: "sine", laut: 0.11, gleiten: 0.5 }); rauschen(0.04, "bandpass", 900, 0.05); },
  /** Ein Pflock wird gesteckt. */
  pflock: () => { ton(180, { dauer: 0.1, typ: "sine", laut: 0.09, gleiten: 0.6 }); rauschen(0.05, "lowpass", 700, 0.05); },
  /** Ein Bändel wird gebunden. */
  baendel: () => { ton(1040, { dauer: 0.1, typ: "sine", laut: 0.04 }); ton(1560, { dauer: 0.12, typ: "sine", laut: 0.03, spaeter: 0.06 }); },
  quak: () => { ton(150, { dauer: 0.12, typ: "square", laut: 0.04, gleiten: 1.5 }); ton(130, { dauer: 0.14, typ: "square", laut: 0.04, gleiten: 1.4, spaeter: 0.15 }); },
  zwitschern: () => { for (let k = 0; k < 3; k++) ton(1900 + k * 220, { dauer: 0.06, typ: "sine", laut: 0.035, gleiten: 1.25, spaeter: k * 0.08 }); rauschen(0.4, "bandpass", 1800, 0.03, 0.2); },
  gaehnen: () => ton(520, { dauer: 0.5, typ: "sine", laut: 0.04, gleiten: 1.6 }),
  /** Die Hecke wackelt: ein weiches Rauschen. */
  welle: () => rauschen(0.6, "bandpass", 1500, 0.03),
  plopp: () => { ton(300, { dauer: 0.12, typ: "sine", laut: 0.1, gleiten: 0.55 }); rauschen(0.06, "lowpass", 600, 0.05); },
  laterne: () => ton(880, { dauer: 0.1, typ: "sine", laut: 0.04, gleiten: 0.8 }),
};


// =====================================================================================================
// GARTEN
// =====================================================================================================

const wenigBewegung = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const remPx = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 10;
/** translate3d in rem. @param {number} x @param {number} [y] @param {string} [extra] */
const T = (x, y = 0, extra = "") => `translate3d(${(x * remPx()).toFixed(1)}px, ${(y * remPx()).toFixed(1)}px, 0)${extra ? ` ${extra}` : ""}`;

/** Laufende Wirkungen und Wartezeiten; Tippen und die nächste Aufgabe springen ans Ende. @type {(() => void)[]} */
let laufend = [];
function ueberspringeAlles() {
  while (laufend.length) {
    const l = laufend;
    laufend = [];
    for (const f of l) f();
  }
  kofi.halt();
  rolle.halt();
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

/** Ruft fn nach ms auf, außer beim Überspringen (dann ist das Ende ohnehin gesetzt). @param {() => void} fn @param {number} ms */
function spaeter(fn, ms) {
  const uhr = setTimeout(fn, ms);
  laufend.push(() => clearTimeout(uhr));
}

/**
 * Eine Web-Animation, die beim Überspringen ans Ende springt (die Endlage bleibt stehen, fill forwards).
 * @param {Element} el @param {Keyframe[]} keyframes @param {KeyframeAnimationOptions} opt
 */
function anim(el, keyframes, opt) {
  if (typeof el.animate !== "function" || wenigBewegung()) return Promise.resolve();
  const a = el.animate(keyframes, { fill: "forwards", ...opt });
  laufend.push(() => {
    try {
      a.finish();
    } catch {
      // schon fertig
    }
  });
  return a.finished.then(() => undefined, () => undefined);
}

/**
 * Bewegt ein Element mit transform und lässt es am Ende dort stehen (ohne eine haltende Animation: die Endlage wird ins Style
 * geschrieben). Ohne Animation (wenig Bewegung) springt es sofort.
 * @param {HTMLElement} el @param {Keyframe[]} keyframes @param {number} ms @param {string} [easing]
 */
async function gleite(el, keyframes, ms, easing = "ease-in-out") {
  const letzte = keyframes[keyframes.length - 1];
  const ende = String(letzte.transform ?? "none");
  if (typeof el.animate !== "function" || wenigBewegung() || ms <= 0) {
    el.style.transform = ende;
    return;
  }
  const a = el.animate(keyframes, { duration: ms, easing, fill: "forwards" });
  laufend.push(() => {
    try {
      a.finish();
    } catch {
      // schon fertig
    }
  });
  await a.finished.then(() => undefined, () => undefined);
  el.style.transform = ende;
  a.cancel();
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
    if (e.type === "pointerdown") sperreBis = performance.now() + 350;
    fn();
  };
  document.addEventListener("pointerdown", hoer, true);
  document.addEventListener("keydown", hoer, true);
  return () => {
    document.removeEventListener("pointerdown", hoer, true);
    document.removeEventListener("keydown", hoer, true);
  };
}

/** Wie sich Timo zuletzt gefreut hat, welches Tier zuletzt kam, wie viele Lösungen seit dem letzten Witz. */
let letzteFreude = /** @type {string | null} */ (null);
let letztesTier = /** @type {string | null} */ (null);
let seitWitz = 0;

// --- Figuren: Kofi (nur Einführung) und Timo auf dem Weg (Stufenwechsel, Rundenende) -----------------------------
/**
 * Eine Figur im Profil auf dem Weg: wird hingestellt, läuft von x nach x (rem) und setzt dabei Schritte.
 * @param {HTMLElement} el @param {HTMLElement} koerper @param {string} kind @param {number} fussY wo die Füße stehen (rem) @param {number} hoehe Feldhöhe (rem)
 */
function wegFigur(el, koerper, kind, fussY, hoehe) {
  koerper.innerHTML = Runde.zeichne(kind, { haltung: "stehen", ansicht: "profil", blick: "rechts" });
  const st = Runde.steuere(/** @type {any} */ (koerper.querySelector("svg")), { tempo: 0.28 });
  const oben = fussY - 0.907 * hoehe;
  let x = 0;
  let nr = 0;
  return {
    st,
    get x() { return x; },
    /** @param {boolean} v */
    zeige(v) { el.style.visibility = v ? "visible" : "hidden"; },
    /** Stellt die Figur ohne Bewegung hin. @param {number} nx @param {boolean} [links] */
    stelle(nx, links = false) {
      el.getAnimations().forEach((a) => a.cancel());
      el.style.transform = T(nx, oben);
      koerper.style.transform = links ? "scaleX(-1)" : "";
      x = nx;
    },
    halt() {
      nr++;
      st.halt();
    },
    /** Läuft von der Stelle nach nx in ms, mit schnellen Schritten. @param {number} nx @param {number} ms */
    async lauf(nx, ms) {
      const von = x;
      if (Math.abs(nx - von) < 0.05) return;
      const n = ++nr;
      koerper.style.transform = nx < von ? "scaleX(-1)" : "";
      x = nx;
      if (wenigBewegung() || ms <= 0) {
        el.style.transform = T(nx, oben);
        return;
      }
      const bis = performance.now() + ms - 100;
      (async () => { while (n === nr && performance.now() < bis) await st.bewegung("gehen"); })();
      await gleite(el, [{ transform: T(von, oben) }, { transform: T(nx, oben) }], ms, "cubic-bezier(0.35, 0, 0.7, 1)");
      nr++;
    },
  };
}
const kofi = wegFigur(kofiEl, kofiKoerper, "kofi", 105, 30);
const rolle = wegFigur(rolleEl, rolleKoerper, "timo", 91.5, 27);
addEventListener("resize", () => { kofi.stelle(kofi.x); rolle.stelle(rolle.x); });

// --- Die Hecke ----------------------------------------------------------------------------------------------------
/** Die Büsche als Knöpfe: Ort 0 ist das Tor, 1 bis 20 die Büsche. */
const buschEl = baueHecke(hecke);
$("pfosten").append(pfostenSvg());
/** Die drei Laternen nach 5, 10 und 15. @type {HTMLElement[]} */
const laternen = LATERNEN.map((n) => {
  const l = document.createElement("div");
  l.className = "laterne";
  l.style.left = `${randX(n) - 4}rem`;
  l.append(laterneSvg());
  laternenEl.append(l);
  return l;
});

/** Zeigt die Hecke so, wie die Lernstufe es sagt (ohne Übergang; den Wechsel zeigt `wechsleStufe`). @param {string} stufe */
function zeigeStufeBild(stufe) {
  const b = stufeBild(stufe);
  hecke.classList.toggle("luecken", b.luecken);
  laternen.forEach((l) => l.classList.toggle("weg-damit", !b.laternen));
}

/** Ein Busch raschelt (Tipp). @param {HTMLElement} busch @param {number} [stark] */
function rascheln(busch, stark = 1) {
  klang.rascheln();
  const laub = busch.querySelector(".laub");
  if (!laub || wenigBewegung()) return Promise.resolve();
  return anim(laub, [
    { rotate: "0deg", translate: "0 0" },
    { rotate: `${-2.6 * stark}deg`, translate: `0 ${-0.5 * stark}rem` },
    { rotate: `${2.2 * stark}deg`, translate: "0 0" },
    { rotate: `${-1.2 * stark}deg` },
    { rotate: "0deg", translate: "0 0" },
  ], { duration: 380, fill: "none", easing: "ease-in-out" });
}
/** Eine Welle läuft die ganze Hecke entlang, vom Tor bis zum Ende (verrät kein Versteck). */
function wackle() {
  if (wenigBewegung()) return Promise.resolve();
  klang.welle();
  const laeufe = buschEl.map((b, i) => anim(/** @type {Element} */ (b.querySelector(".laub")), [
    { rotate: "0deg", translate: "0 0" }, { rotate: "-1.4deg", translate: "0 -0.4rem" }, { rotate: "1.1deg", translate: "0 0" }, { rotate: "0deg" },
  ], { duration: 420, delay: i * 22, fill: "none", easing: "ease-in-out" }));
  return Promise.all(laeufe);
}

// --- Das Täfelchen ----------------------------------------------------------------------------------------------
/** Das Täfelchen am Tor zeigt die Aufgabe. @param {any} d */
function zeigeTafel(d) {
  $("op-a").textContent = String(d.op === "plus" ? d.a : d.c);
  $("op-zeichen").textContent = d.op === "plus" ? "+" : "−";
  $("op-b").textContent = String(d.b);
  tafelEl.hidden = false;
  klang.tock();
  void anim(tafelEl, [{ transform: "scale(0.86)", opacity: 0.4 }, { transform: "scale(1.04)", opacity: 1 }, { transform: "scale(1)", opacity: 1 }], { duration: 260, easing: "ease-out" });
}

// --- Timo hinter der Hecke ------------------------------------------------------------------------------------
const timoHEl = document.createElement("div");
timoHEl.className = "timo-hinten";
const timoHKoerper = document.createElement("div");
timoHKoerper.className = "koerper";
timoHEl.append(timoHKoerper);
hintenEl.append(timoHEl);
timoHKoerper.innerHTML = Runde.zeichne("timo", { haltung: "stehen", ansicht: "dreiviertel", blick: "rechts" });
const timoH = Runde.steuere(/** @type {any} */ (timoHKoerper.querySelector("svg")), { tempo: 0.7 });
/** Timos Feldhöhe (rem, wie in index.html), die Füße stehen an der Hecke unten; dy: höher (negativ) oder tiefer hinter der Hecke. */
const HT = 40;
const timoTop = (/** @type {number} */ dy) => HECKE_UNTEN + dy - 0.907 * HT;
const HOCH_DY = -15;
const VERSTECKT_DY = 15;
/** Wo Timo gerade hinter der Hecke steht (Mitte, rem) und wie hoch. */
let timoHX = ortX(1);
let timoHDy = VERSTECKT_DY;

/** Timo schießt aus dem Busch: er fährt hoch, die Freude hat drei Varianten. @param {number} ort @param {string} art */
async function timoHerauf(ort, art) {
  timoHX = ortX(ort);
  timoHDy = HOCH_DY;
  timoH.haltung("stehen", { ms: 1 }).catch(() => undefined);
  timoHEl.style.transform = T(timoHX, timoTop(VERSTECKT_DY));
  timoHEl.style.visibility = "visible";
  klang.kichern();
  if (art === "augen") timoH.bewegung("kuckuck").catch(() => undefined);
  else if (art === "blaetter") {
    timoH.bewegung("kichern").catch(() => undefined);
    void blaetterFallen(timoHX);
  } else timoH.bewegung("welle").catch(() => undefined);
  await gleite(timoHEl, [
    { transform: T(timoHX, timoTop(VERSTECKT_DY)) },
    { transform: T(timoHX, timoTop(HOCH_DY - 3.5)), offset: 0.62 },
    { transform: T(timoHX, timoTop(HOCH_DY)) },
  ], 520, "cubic-bezier(0.2, 0.8, 0.3, 1)");
}

/** Timo saust zurück hinter die Hecke (im Witz etwas zu schwungvoll). @param {boolean} [schwungvoll] */
async function timoWeg(schwungvoll = false) {
  if (timoHEl.style.visibility !== "visible") return;
  const von = timoHDy;
  timoHDy = VERSTECKT_DY;
  await gleite(timoHEl, [
    { transform: T(timoHX, timoTop(von)) },
    ...(schwungvoll ? [{ transform: T(timoHX, timoTop(von - 2)), offset: 0.2 }] : []),
    { transform: T(timoHX, timoTop(VERSTECKT_DY)) },
  ], schwungvoll ? 200 : 260, "ease-in");
  timoHEl.style.visibility = "hidden";
}

/** Blätter fallen aus Timos Haar (selten). @param {number} x */
async function blaetterFallen(x) {
  if (wenigBewegung()) return;
  const feld = $("figuren");
  for (let k = 0; k < 6; k++) {
    const b = document.createElement("div");
    b.className = "tropfen-blatt";
    b.append(blattSvg());
    b.style.transform = T(x + (k - 2.5) * 2.2, 22);
    feld.append(b);
    const lauf = b.animate([
      { transform: T(x + (k - 2.5) * 2.2, 22, "rotate(0deg)"), opacity: 0 },
      { opacity: 1, offset: 0.15 },
      { transform: T(x + (k - 2.5) * 3.4 + (k % 2 ? 2 : -2), 40, `rotate(${k % 2 ? 200 : -200}deg)`), opacity: 0 },
    ], { duration: 1100 + k * 90, delay: k * 60, easing: "ease-in", fill: "forwards" });
    lauf.finished.then(() => b.remove(), () => b.remove());
  }
}

// --- Die Hand (Hilfe 2) und die Tiere (daneben) ---------------------------------------------------------------
/** Eine Hand winkt über dem Busch. @param {number} ort */
function zeigeHand(ort) {
  hintenEl.querySelectorAll(".hand").forEach((h) => h.remove());
  const h = document.createElement("div");
  h.className = "hand";
  h.append(handSvg());
  h.style.left = `${ortX(ort)}rem`;
  h.style.top = `${HECKE_OBEN - 11}rem`;
  hintenEl.append(h);
}

/**
 * Ein Tier schaut aus dem Busch: Frosch (quakt), Amsel (fliegt schimpfend auf), Katze (gähnt). Kurz und leise (0,8 s).
 * @param {number} ort @param {string} art @param {{ weg: boolean }} abbruch
 */
async function zeigeTier(ort, art, abbruch) {
  const t = document.createElement("div");
  t.className = "tier";
  t.dataset.art = art;
  t.append(tierSvg(art));
  t.style.left = `${ortX(ort)}rem`;
  t.style.top = `${HECKE_OBEN - 7}rem`;
  t.style.transform = T(0, 12);
  tiereEl.append(t);
  t.style.visibility = "visible";
  if (abbruch.weg) return;
  if (art === "frosch") klang.quak();
  else if (art === "amsel") klang.zwitschern();
  else klang.gaehnen();
  await gleite(t, [{ transform: T(0, 12) }, { transform: T(0, -1.2), offset: 0.7 }, { transform: T(0, 0) }], 260, "cubic-bezier(0.2, 0.8, 0.3, 1)");
  if (abbruch.weg) return;
  if (art === "frosch") void anim(/** @type {Element} */ (t.querySelector(".kehle")), [{ transform: "scale(1)" }, { transform: "scale(1.5, 1.7)" }, { transform: "scale(1)" }], { duration: 260, fill: "none" });
  await warte(art === "katze" ? 380 : 260);
  if (abbruch.weg) return;
  if (art === "amsel") {
    await gleite(t, [{ transform: T(0, 0) }, { transform: T(7, -16, "rotate(-22deg)") }], 380, "ease-in");
  } else {
    await gleite(t, [{ transform: T(0, 0) }, { transform: T(0, 12) }], 220, "ease-in");
  }
  t.remove();
}

// --- Die Radspur -----------------------------------------------------------------------------------------------
/** Die Abschnitte der Spur, die schon liegen (Index wie in spurVon). @type {HTMLElement[]} */
let spurEl = [];

/**
 * Legt die ersten n Abschnitte der Spur (die schon liegenden bleiben), je einen mit steigendem Ton; nach jedem fünften ein
 * Absatz. Gibt zurück, wenn der letzte liegt.
 * @param {{ op: string, a: number, b: number, c: number }} d @param {number} n @param {number} [ms] Dauer je Abschnitt
 */
function legeSpur(d, n, ms) {
  const l = spurVon(d).slice(0, n);
  const neu = l.map((s, i) => ({ s, i })).filter(({ i }) => !spurEl[i]);
  const dauer = ms ?? abschnittMs(neu.length);
  /** @type {Promise<any>[]} */
  const laeufe = [];
  neu.forEach(({ s, i }, k) => {
    const e = spurAbschnitt(s.busch, s.art, s.bahn);
    e.style.transformOrigin = s.bahn ? "100% 50%" : "0 50%";
    spurenEl.append(e);
    spurEl[i] = e;
    spaeter(() => klang.spur(k + 1, s.bahn === 0 && s.busch % 5 === 0), k * dauer);
    laeufe.push(anim(e, [{ transform: "scaleX(0)", opacity: 0.4 }, { transform: "scaleX(1)", opacity: 1 }], { duration: Math.max(60, dauer * 1.5), delay: k * dauer, fill: "both", easing: "ease-out" }));
  });
  return Promise.all(laeufe);
}

// --- Bändel -----------------------------------------------------------------------------------------------------
/** Die Bändel an den gefundenen Büschen (Ort → Element); bleiben bis zum Rundenende. @type {Map<number, HTMLElement>} */
const baender = new Map();
/** Ein Bändel am gefundenen Busch. @param {number} ort */
function setzeBaendel(ort) {
  let p = baender.get(ort);
  if (!p) {
    p = document.createElement("div");
    p.className = "baendel-platz";
    p.append(baendelSvg(baender.size));
    buschEl[ort].append(p);
    baender.set(ort, p);
  }
  klang.baendel();
  return anim(p, [{ transform: "scale(0) rotate(-40deg)" }, { transform: "scale(1.3) rotate(8deg)", offset: 0.6 }, { transform: "scale(1) rotate(0deg)" }], { duration: 300, easing: "ease-out" });
}
function leereBaender() {
  for (const p of baender.values()) p.remove();
  baender.clear();
}
/** Ein Bändel flattert (Rundenende). @param {HTMLElement} p */
function flattern(p) {
  if (wenigBewegung()) return;
  p.animate([{ rotate: "0deg" }, { rotate: "16deg" }, { rotate: "-14deg" }, { rotate: "10deg" }, { rotate: "-6deg" }, { rotate: "0deg" }], { duration: 800, easing: "ease-in-out" });
}

// --- Aufräumen zwischen den Aufgaben --------------------------------------------------------------------------
/** Spur, Pflock, Tiere, Hand und Timo weg; die Büsche sind wieder gewöhnliche Büsche. */
function raeumeSzene() {
  spurenEl.replaceChildren();
  spurEl = [];
  pfloeckeEl.replaceChildren();
  tiereEl.replaceChildren();
  hintenEl.querySelectorAll(".hand").forEach((h) => h.remove());
  timoHEl.style.visibility = "hidden";
  timoHDy = VERSTECKT_DY;
  buschEl.forEach((b) => b.classList.remove("markiert"));
  laternen.forEach((l) => l.classList.remove("glimmt", "markiert-laterne"));
  document.querySelectorAll(".tropfen-blatt").forEach((b) => b.remove());
}


// --- Wirkungen --------------------------------------------------------------------------------------------------
/** Die Wirkung der letzten Lösung; die Folge wartet auf sie. @type {Promise<any>} */
let wirkungFertig = Promise.resolve();

/**
 * Richtig: der Busch raschelt (sofort), Timo schießt heraus und freut sich, die Radspur rollt vom Tor bis vor den Busch, ein
 * Bändel bleibt, Timo saust hinter die Hecke, und die Welle läuft durch die ganze Hecke (etwa 2,6 s).
 * @param {{ op: string, a: number, b: number, c: number }} d @param {{ freude?: boolean, witzArt?: string | null }} [o]
 */
async function wirkungRichtig(d, { freude = true, witzArt = null } = {}) {
  const ort = ortVon(d);
  const art = freude ? naechsteFreude(letzteFreude) : "hoch";
  if (freude) letzteFreude = art;
  void rascheln(buschEl[ort], 1.4);
  const heraus = timoHerauf(ort, art);
  await warte(220);
  await Promise.all([heraus, legeSpur(d, Infinity)]);
  void setzeBaendel(ort);
  const welle = wackle();
  await timoWeg(witzArt === "parkt");
  await welle;
  if (witzArt === "parkt") await rascheln(buschEl[Math.min(ort + 1, PLAETZE)], 1.8);
}

/**
 * Daneben: der Busch raschelt, ein Tier schaut heraus, ein Pflock zeigt, welche Zahl dort liegt. Timo bleibt versteckt.
 * @param {number} x @param {{ weg: boolean }} abbruch
 */
async function wirkungDaneben(x, abbruch) {
  const art = naechstesTier(letztesTier);
  letztesTier = art;
  void rascheln(buschEl[x], 1);
  const p = pflock(x);
  pfloeckeEl.append(p);
  klang.pflock();
  void anim(p, [{ transform: "translateY(-5rem) scale(0.7)", opacity: 0 }, { transform: "translateY(0.6rem) scale(1.04)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], { duration: 240, easing: "ease-out" });
  await zeigeTier(x, art, abbruch);
}

// --- Stufenwechsel und Rundenende -----------------------------------------------------------------------------
/** Die Fassung des Spielbilds, die zuletzt gezeigt wurde (material, vorstellung, kopf; null: noch keine). @type {string | null} */
let bildStufe = null;

/**
 * Timo rollt den Weg entlang und nimmt die Laternen ab (oder stellt sie wieder auf); die Hecke wächst in die Lücken (oder
 * lässt sie wieder). Kein Wechsel ohne Bild (Regeln §8).
 * @param {string} von @param {string} nach
 */
async function wechsleStufe(von, nach) {
  const a = stufeBild(von);
  const b = stufeBild(nach);
  if (a.laternen === b.laternen && a.luecken === b.luecken) return;
  tafelEl.hidden = true;
  const satz = a.laternen && !b.laternen ? erzaehler.wechsel() : Promise.resolve();
  hecke.classList.toggle("luecken", b.luecken);
  const ms = 2400;
  rolle.stelle(-12);
  rolle.zeige(true);
  const lauf = rolle.lauf(204, ms);
  laternen.forEach((l, k) => {
    if (a.laternen === b.laternen) return;
    const t = wenigBewegung() ? 0 : ((randX(LATERNEN[k]) + 12) / 216) * ms;
    spaeter(() => { l.classList.toggle("weg-damit", !b.laternen); klang.laterne(); }, t);
  });
  await lauf;
  zeigeStufeBild(nach);
  rolle.zeige(false);
  await satz;
}

/** Rundenende: Timo rollt die ganze Hecke entlang über alle Bändel, die flattern; das Licht wird golden (etwa 3 s). */
async function rundenende() {
  stand.phase = "folge";
  ueberspringeAlles();
  tafelEl.hidden = true;
  raeumeSzene();
  const satz = erzaehler.rundenende();
  const abmelden = beimTippen(ueberspringeAlles);
  const ms = 3000;
  try {
    rolle.stelle(-12);
    rolle.zeige(true);
    const gold = anim(goldEl, [{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: "ease-in-out" });
    for (const [ort, p] of baender) spaeter(() => flattern(p), wenigBewegung() ? 0 : ((ortX(ort) + 12) / 216) * ms);
    await rolle.lauf(204, ms);
    await gold;
    if (wenigBewegung()) goldEl.style.opacity = "1";
  } finally {
    abmelden();
    rolle.zeige(false);
  }
  // Den Satz wartet nicht die Folge ab: Stauen sich Sätze (Hilfe), bliebe sie lange ohne Zug stehen; die Pause wartet danach
  // ohnehin auf die Schlange (SATZ_WARTE_MS).
  void satz;
}

/** Eine neue Runde beginnt: die Bändel und das goldene Licht sind weg. */
function neueRunde() {
  leereBaender();
  goldEl.getAnimations().forEach((x) => x.cancel());
  goldEl.style.opacity = "0";
}

// =====================================================================================================
// AUFGABE
// =====================================================================================================

/** Selektor des Busches (Ort 0 ist das Tor) für den Prüfstand. @param {number} o */
const buschSel = (o) => `#hecke .busch[data-ort="${o}"]`;
const zug = (/** @type {number} */ o) => ({ art: "tippen", von: buschSel(o) });

/** Wer gerade einen Tipp auf einen Busch entgegennimmt (die Aufgabe oder die Einführung). @type {((ort: number) => void) | null} */
let tippHandler = null;
/** Bis dahin zählt ein Klick nicht: es ist derselbe Tipp, der gerade eine Folge übersprungen hat. */
let sperreBis = 0;
hecke.addEventListener("click", (/** @type {Event} */ ev) => {
  const b = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (ev.target).closest?.(".busch") ?? null);
  if (!b) return;
  if (performance.now() < sperreBis) return;
  const o = Number(b.dataset.ort);
  // Jeder Tipp bekommt eine sichtbare Antwort: der Busch raschelt immer.
  if (!tippHandler) {
    void rascheln(b, 0.8);
    return;
  }
  tippHandler(o);
});

/** Hilfe 1 (Probe): die Laternen glimmen, die helle Spur rollt bis zum bekannten Busch und hält. @param {any} d */
async function zeigeProbe(d) {
  const h = hilfeVon(d);
  laternen.forEach((l) => { if (!l.classList.contains("weg-damit")) l.classList.add("glimmt"); });
  klang.laterne();
  if (h.bis > 0) {
    await legeSpur(d, h.bis, 90);
    spurEl[h.bis - 1]?.classList.add("markiert");
  }
}

/** Hilfe 2 (Lösung): die dunklen Abschnitte folgen bis vor den Busch, dort winkt eine Hand; das Kind tippt ihn. @param {any} d @param {number} ort */
async function zeigeLoesung(d, ort) {
  spurEl.forEach((e) => e.classList.remove("markiert"));
  laternen.forEach((l) => l.classList.remove("glimmt"));
  buschEl[ort].classList.add("markiert");
  zeigeHand(ort);
  await legeSpur(d, Infinity, 70);
}

/**
 * @param {{ ziel: { key: string, thema?: string }, stufe?: string }} aufgabe
 * @param {{ passtNicht: () => void, geloest: (key: string) => void }} melde
 */
function stelleAufgabe(aufgabe, melde) {
  const ziel = paketAus(aufgabe.ziel.key);
  if (!ziel) throw new Error(`Streifenbrett: unbekannte Aufgabe ${aufgabe.ziel.key}`);
  ueberspringeAlles();
  const d = { ...ziel };
  const ort = ortVon(d);

  let fertig = false;
  let loesungGezeigt = false;
  let hilfeGezeigt = false;
  /** Orte, die bei dieser Aufgabe schon getippt wurden und nicht passten (nur für die Züge des Prüfstands). */
  const versucht = new Set();
  /** Das Bild eines Fehlversuchs (Tier, Pflock); der nächste Tipp räumt es weg. @type {(() => void) | null} */
  let fehlerBild = null;

  raeumeSzene();
  zeigeTafel(d);
  void wackle();
  void erzaehler.aufgabe(d);

  const raeumeFehlerBild = () => {
    const f = fehlerBild;
    fehlerBild = null;
    f?.();
  };
  /** Die Probe der Hilfe 1 (Spur, Laternen) wegräumen; die Lösung der Hilfe 2 bleibt. */
  const raeumeProbe = () => {
    if (loesungGezeigt) return;
    spurenEl.replaceChildren();
    spurEl = [];
    laternen.forEach((l) => l.classList.remove("glimmt"));
  };

  /** @param {number} o */
  const waehle = (o) => {
    if (fertig || E.laeuft) return;
    raeumeFehlerBild();
    raeumeProbe();
    if (o === ort) {
      fertig = true;
      tippHandler = null;
      buschEl.forEach((b) => b.classList.remove("markiert"));
      hintenEl.querySelectorAll(".hand").forEach((h) => h.remove());
      // Gemeldet wird sofort (die Zeit der Aufgabe endet mit dem Tipp); die Wirkung läuft in der Zeit der Folge.
      melde.geloest(aufgabe.ziel.key);
      seitWitz++;
      const w = witz(seitWitz);
      if (w) seitWitz = 0;
      wirkungFertig = wirkungRichtig(d, { witzArt: w });
      return;
    }
    // Passt nicht: Tier und Pflock zeigen, wo die getippte Zahl liegt (N7, nichts setzt zurück).
    melde.passtNicht();
    versucht.add(o);
    const abbruch = { weg: false };
    const lauf = wirkungDaneben(o, abbruch);
    void erzaehler.daneben(o);
    fehlerBild = () => {
      abbruch.weg = true;
      ueberspringeAlles();
      pfloeckeEl.replaceChildren();
      tiereEl.replaceChildren();
    };
    if (loesungGezeigt) void lauf.then(() => buschEl[ort].classList.add("markiert"));
  };
  tippHandler = waehle;
  aufraeumen = () => {
    tippHandler = null;
    fehlerBild = null;
    buschEl.forEach((b) => b.classList.remove("markiert"));
  };

  return {
    // Prüfstand: Tippen auf die Büsche, die ein ratendes Kind hier am ehesten wählt (Ergebnis, Nachbarn, Rechenzeichen verwechselt);
    // ein Busch, der eben als „passt nicht“ gezeigt wurde, wird nicht noch einmal getippt.
    zuege() {
      if (fertig) return [];
      return kandidaten(d).filter((x) => !versucht.has(x)).map(zug);
    },
    richtigerZug() {
      return fertig ? null : zug(ort);
    },
    /** Nach der Einführung über „Anleitung“: die Aufgabe liegt wieder da, die Hilfe steht wieder. */
    async zeigeWieder() {
      if (!fertig) tippHandler = waehle; // die Einführung hat den Tipp-Empfänger abgegeben
      raeumeSzene();
      zeigeTafel(d);
      void wackle();
      if (loesungGezeigt) zeigeLoesung(d, ort);
      else if (hilfeGezeigt) zeigeProbe(d);
    },
    /** @param {1 | 2} hilfeStufe */
    hilfe(hilfeStufe) {
      if (fertig) return;
      raeumeFehlerBild();
      hilfeGezeigt = true;
      if (hilfeStufe === 1) {
        void zeigeProbe(d);
        return erzaehler.probe(d);
      }
      loesungGezeigt = true;
      void zeigeLoesung(d, ort);
      return erzaehler.gleichung(d, { zeigen: true });
    },
  };
}

/** Räumt die Bedienung der letzten Aufgabe ab (Hecke und Spur bleiben stehen, wie sie sind). @type {() => void} */
let aufraeumen = () => {};
function raeumeAuf() {
  ueberspringeAlles();
  aufraeumen();
  aufraeumen = () => {};
}

/**
 * Vor einer Aufgabe: die Spur der letzten verschwindet; wechselt die Fassung (Stufe), geschieht es sichtbar in einer kurzen Szene
 * (Regeln §8), erst danach erscheint die Aufgabe. Ein Tipp irgendwo kürzt ab.
 * @param {string} stufe
 */
async function bereiteBild(stufe) {
  stand.phase = "folge";
  ueberspringeAlles();
  const abmelden = beimTippen(ueberspringeAlles);
  try {
    if (spurEl.length) await anim(spurenEl, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "none" });
    raeumeSzene();
    if (bildStufe === null) zeigeStufeBild(stufe);
    else if (bildStufe !== stufe) await wechsleStufe(bildStufe, stufe);
  } finally {
    abmelden();
  }
  bildStufe = stufe;
}

// =====================================================================================================
// EINFÜHRUNG im echten Spielbild (docs/spielbau.md §8, Idee §6)
// =====================================================================================================
// In Ruhe, als kleine Geschichte: Timo spielt Verstecken, Kofi sucht ihn. Kofi macht vor (3 + 2: er tippt den Busch an der
// ersten Laterne, Timo springt heraus, die Spur zeigt drei und zwei), dann sucht das Kind selbst (4 + 2). Danach: die Tiere, was bei
// einer anderen Zahl passiert, was man lernt. Immer im Aussehen der Stufe material (die Laternen sind Teil der Geschichte);
// weiter geht es bei den Büschen nur mit dem Tipp des Kindes, nie nach einer Zeit. Die Hilfe sagt den Schritt noch einmal.
// Nicht gebucht.

/** Das Kind tippt den Busch `ort` (im Sonnenring); jeder andere raschelt nur. Der Tipp ist ein Zug der Einführung. @param {number} ort */
function kindTippt(ort) {
  buschEl[ort].classList.add("markiert");
  const getippt = new Promise((ok) => {
    tippHandler = (o) => {
      if (o === ort) ok(undefined);
      else void rascheln(buschEl[o], 0.8);
    };
  });
  return E.kind(zug(ort), getippt).finally(() => {
    tippHandler = null;
    buschEl[ort].classList.remove("markiert");
  });
}

/** Die Aufgabe als Daten für die Einführung. @param {number} a @param {number} b */
const plusDaten = (a, b) => ({ op: "plus", a, b, c: a + b });
/** Hier steht Kofi, wenn die Einführung beginnt (unten auf dem Rasen, rechts vom Täfelchen), rem. */
const KOFI_START = 70;

/**
 * Spielt die Einführung (rahmen/einfuehrung-lauf.js: Sätze, Lesezeit ohne Ton, Hilfe, Prüfstand). Mit `r` gilt sie danach
 * als gesehen, und die Rundenzeit beginnt.
 * @param {{ einfuehrungGesehen(): void, beginneZeit(): void }} [r]
 */
function einfuehrung(r) {
  const e = einleitung;
  const satz = E.satz;
  return E.spiele(async () => {
    try {
      ueberspringeAlles();
      raeumeSzene();
      leereBaender();
      tippHandler = null;
      zeigeStufeBild("material");
      bildStufe = "material";
      kofi.stelle(KOFI_START);
      kofi.zeige(true);
      await satz(e.timo);
      await satz(e.kofi);
      // Am Tor steht die Aufgabe.
      const drei = plusDaten(3, 2);
      zeigeTafel(drei);
      void wackle();
      tafelEl.classList.add("markiert");
      await satz(e.tafel);
      await satz(e.drei);
      tafelEl.classList.remove("markiert");
      // Nach fünf Büschen steht eine Laterne.
      laternen[0].classList.add("markiert-laterne");
      await satz(e.laterne);
      laternen[0].classList.remove("markiert-laterne");
      // Kofi geht zum Busch an der Laterne und tippt ihn: Timo springt heraus, die Spur zeigt drei und zwei.
      const hin = kofi.lauf(ortX(5), 1100);
      await satz(e.tippt);
      await hin;
      await kofi.st.haltung("zeigen", { ms: 220 }).catch(() => undefined);
      buschEl[5].classList.add("markiert");
      await warte(350);
      buschEl[5].classList.remove("markiert");
      const fund = wirkungRichtig(drei, { freude: false });
      await satz(e.da);
      await satz(e.spur);
      await fund;
      await kofi.st.haltung("stehen", { ms: 160 }).catch(() => undefined);
      await kofi.lauf(210, 1100);
      kofi.zeige(false);
      // Jetzt das Kind: vier plus zwei.
      raeumeSzene();
      const vier = plusDaten(4, 2);
      zeigeTafel(vier);
      void wackle();
      await satz(e.jetzt);
      await satz(e.vier);
      const tipp = kindTippt(6);
      // Die Hilfe gilt schon während der Sätze des Schritts, bis das Kind getippt hat.
      E.hilfe(() => satz(e.tipp), { bis: tipp });
      await satz(e.tipp);
      await tipp;
      await wirkungRichtig(vier, { freude: false });
      // Hinter anderen Büschen wohnen Tiere; dann probiert man es noch einmal.
      raeumeSzene();
      const tier = wirkungDaneben(9, { weg: false });
      await satz(e.tiere);
      await tier;
      raeumeSzene();
      await satz(e.nochmal);
      await satz(e.lernen);
      // Übergang zur ersten Aufgabe.
      await satz(e.los);
    } finally {
      ueberspringeAlles();
      tippHandler = null;
      raeumeSzene();
      leereBaender();
      kofi.zeige(false);
      tafelEl.classList.remove("markiert");
      tafelEl.hidden = true;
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
 * Ein Thema ist gekonnt: statt der Pause der Bildschirm „Gekonnt“, Kofi feiert mit dem Kind.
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
  const merke = { aufgabe: offeneAufgabe, stufe: stand.lernstufe ?? bildStufe ?? "material" };
  await einfuehrung();
  // Die Einführung spielt im Aussehen von material; danach zeigt eine kurze Szene den Weg zurück zur Stufe der Aufgabe.
  await bereiteBild(merke.stufe);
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
  neueRunde();
  let gespielt = false;
  leiste.setAttribute("thema", r.thema);

  // Das Spiel beginnt mit der Einführung im echten Spielbild (bei jedem Start; in der Vorschau nur mit ?einfuehrung).
  if (!einfuehrungGespielt && aufgabe && (!vorschau || params.has("einfuehrung"))) {
    einfuehrungGespielt = true;
    await einfuehrung(r);
  } else if (aufgabe) {
    // Später: hat sich das Thema geändert, sagt die Stimme es (ein Satz).
    if (r.themaId && letztesThema && r.themaId !== letztesThema && r.sprich) await E.satz((o) => spricht(() => blase.sage(r.sprich, o)));
    else if (einfuehrungGespielt) await E.satz(erzaehler.rundenanfang);
  }
  if (r.themaId) letztesThema = r.themaId;
  $("anleitung")?.removeAttribute("hidden");

  while (aufgabe) {
    raeumeAuf();
    if (paketAus(aufgabe.ziel.key)) {
      leiste.setAttribute("thema", themaName(aufgabe.ziel.thema) ?? r.thema);
      await bereiteBild(aufgabe.stufe ?? "material");
    }
    const e = await spieleAufgabe(aufgabe);
    gespielt = true;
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
  if (gespielt) await rundenende();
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
  zeigeStufeBild("material");
  // ?gekonnt: der Bildschirm „Gekonnt“ mit einem Beispielthema (Vorschau)
  if (params.has("gekonnt")) await zeigeGekonnt({ name: "Plus und Minus bis 10", sprich: "Plus gemischt" });
  if (params.has("pause") || params.has("hinweis")) await zeigePause();
  await spieleRunde(vorschau);
}

start().catch((e) => {
  protokoll(`${SPIEL_ID}: ${/** @type {any} */ (e)?.message ?? e}`);
  stand.phase = "fehler";
  erzaehler.gehtNicht();
});
