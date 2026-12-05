// M08 Stellentafel, „Kofis Eierstand“ (Idee: docs/spiele/mathe/m08-stellentafel.md, 2026-12-05). Im Hofladen bestellt die
// Kundschaft (Bär, Igel, Storch) Eier, etwa 14, oder hat zu viel im Korb (13 − 10). Die Theke ist die Stellentafel: links
// das Regal Zehner mit ganzen Kartons zu zehn Eiern, in der Mitte die Ablage Einer mit genau neun Mulden für lose Eier,
// rechts der Korb. Das Kind zieht Kartons und Eier in den Korb (oder tippt sie an und dann den Korb) und tippt den Knopf mit
// dem Haken. Kofi legt das Tuch über den Korb, die Stellenwertkarten 10 und 4 schieben sich zu 14 zusammen und kleben
// als Etikett am Henkel. Passt es nicht, stehen die Karten des Korbs neben denen des Zettels, und was zu viel ist, wackelt.
//
// Aufbau wie die Spielvorlage (spiele/vorlage/spiel.js, dort die Schritte zum eigenen Spiel):
//   SPIELWELT  Kennung, Aufgabenarten, Sätze des Erzählers, Klänge
//   AUFGABE    Kofi, Kundschaft, Theke; eine Aufgabe darstellen, prüfen (die Karten urteilen), Hilfe-Stufen
//   EINFÜHRUNG im echten Spielbild (docs/spielbau.md §8): eine kleine Geschichte, das Kind packt das Beispiel selbst
//   RAHMEN     aus der Vorlage; die Lernsteuerung bestimmt die Länge der Runde (kein AUFGABEN_JE_RUNDE)
//
// Vorschau-Parameter wie in der Vorlage (?pause, ?hinweis, ?eltern, ?einfuehrung, ?thema=, ?pruefen, ?stufe=).

import "../../rahmen/leiste.js";
import "../../rahmen/blase.js";
import "../../rahmen/hilfe.js";
import "../../rahmen/pause.js";
import "../../rahmen/knopf.js";
import "../../rahmen/stellenwertkarte.js";
import "../../objekte/objekt.js";
import "../../objekte/zehnerkarton.js";
import "../../objekte/ei.js";
import * as Runde from "../../runde/runde.js";
import { ziehbar, setze, zurueck } from "../../rahmen/ziehen.js";
import { meldePruefSchnittstelle, testbetrieb } from "../../rahmen/pruefen.js";
import { einfuehrungsLauf } from "../../rahmen/einfuehrung-lauf.js";
import { sperreTouch, protokoll, esc } from "../../lernspiel.js";
import { sprich } from "../../kern/stimme.js";
import { runde, einmal } from "../../lernsteuerung.js";
import { starteSpielzeit, amRundenende } from "../../rahmen/spielzeit.js";
import { aufgabeAus, anzeige, teile, wert, startKorb, naechsterZug, ratZuege, karten, zuViel, danebenSatz, probeVon, ziffernWort, kundeFuer, kundeName, eiTon, eiHell, naechsteFreude, macke, witz, bildWechsel, KARTONS, MULDEN } from "./logik.js";
import { kundeSvg } from "./kunden.js";
import { henneSvg } from "./hofladen.js";

sperreTouch();

const $ = (/** @type {string} */ id) => /** @type {any} */ (document.getElementById(id));
const leiste = $("leiste");
const blase = $("blase");
const hilfe = $("hilfe");
const pause = $("pause");
const laden = $("laden");
const kofiEl = $("kofi");
const kundeEl = $("kunde");
const henneEl = $("henne-guck");
const regalEl = $("regal");
const ablageEl = $("ablage");
const plaetzeRegal = $("plaetze-regal");
const plaetzeAblage = $("plaetze-ablage");
const korbGruppe = $("korb-gruppe");
const korbEl = $("korb");
const korbKartons = $("korb-kartons");
const korbEier = $("korb-eier");
const tuchEl = $("tuch");
const etikettEl = $("etikett");
const fertigKnopf = $("fertig");

// =====================================================================================================
// SPIELWELT
// =====================================================================================================

/** Kennung des Spiels: steht einmal in der HTML-Datei an <ls-leiste spiel>. */
const SPIEL_ID = leiste.getAttribute("spiel");

/** Aufgabenarten (gilt nur, solange das Spiel nicht in spiele.json steht; dort steht dasselbe). */
const ARTEN = [{ art: "rechnen", max: 20, zehner: true, stufen: ["kopf"] }];

/** Die Folge einer Lösung steht nach der Wirkung noch so lange, dann kommt die nächste Aufgabe (Tippen überspringt). */
const NACH_WIRKUNG_MS = 80;
/** Längstens so lange wartet die Folge auf das Ende der Wirkung (Regeln §1: etwa 2,5 s, höchstens 3 s). */
const FOLGE_MAX_MS = 2000;

/** Nur Vorschau: Aufgaben, falls die Lernsteuerung nichts liefert. */
const VORSCHAU = { thema: "Zehn und noch was", aufgaben: ["plus:4+10", "plus:7+10", "minus:13-10", "minus:16-6"] };

/** Sätze aus Daten (je Kundschaft, Aufgabe und Zahl ausgeschrieben, texte.json). */
const TEXTE = await fetch(new URL("texte.json", import.meta.url)).then((r) => r.json()).catch(() => null);

/** Der zuletzt begonnene Satz nach einer Lösung; vor dem nächsten Satz des Spiels wartet es darauf. @type {Promise<any>} */
let letzterSatz = Promise.resolve();

/** Der Erzähler (docs/stimme.md): beschreibt, was zu sehen ist, nie ein Urteil (grundsaetze.md 3.2). */
const erzaehler = {
  /** Die Bestellung nur zum Noch-mal-hören (wird nicht von selbst gesprochen). @param {any} a @param {string} kunde */
  aufgabe: (a, kunde) => {
    const text = a.op === "plus" ? TEXTE?.bestellung?.[kunde]?.[a.c] : TEXTE?.zuviel?.[kunde]?.[a.weg];
    return text ? blase.sage(text, { sprechen: false }) : Promise.resolve("still");
  },
  /** „Zehn plus vier gleich vierzehn.“ (nach Fehlversuch oder Hilfe). @param {any} a */
  gleichung: (a) => (TEXTE?.gleichung?.[a.key] ? blase.sage(TEXTE.gleichung[a.key]) : Promise.resolve("still")),
  /** Was im Korb ist (Plus) bzw. bleibt (Minus). @param {any} a @param {import("./logik.js").Korb} k */
  daneben: (a, k) => {
    const s = danebenSatz(a, k);
    const text = TEXTE?.daneben?.[s.art]?.[s.n];
    return text ? blase.sage(text) : Promise.resolve("still");
  },
  /** Hilfe 1, die Probe: die Ziffer steht bei ihrem Fach. @param {number} ziffer @param {"z" | "e"} stelle */
  probe: (ziffer, stelle) => {
    const text = stelle === "z" ? TEXTE?.hilfe1?.zehner : TEXTE?.hilfe1?.einer?.[ziffer];
    return text ? blase.sage(text, { zeigen: true }) : Promise.resolve("still");
  },
  /** Hilfe 2, die Lösung (das Kind packt selbst). */
  loesung: () => blase.sage("Tipp, wo es leuchtet.", { zeigen: true }),
  /** Nach einem Fehlversuch ein klarer Auftrag (Christian, 2026-11-16, wie M06). */
  nochmal: () => blase.sage("Versuch es noch einmal."),
  gehtNicht: () => blase.sage("Das Spiel geht gerade nicht."),
};

/** Zählt die Tipps des Kindes: Ein Satz nach einer Wirkung fällt weg, wenn das Kind inzwischen getippt hat. */
let tippZaehler = 0;
document.addEventListener("pointerdown", () => { tippZaehler++; }, true);

/**
 * Die Sätze der Einführung (docs/spielbau.md §8, Idee §6: in Ruhe, als kleine Geschichte; Zehner und Einer werden genannt,
 * nicht abgekürzt). Jeder steht als feste Zeichenkette in blase.sage (für `npm run audio`).
 */
const einleitung = {
  stand: (/** @type {any} */ o) => blase.sage("Kofi hat einen Eierstand.", o),
  hennen: (/** @type {any} */ o) => blase.sage("Die Hennen legen jeden Tag Eier.", o),
  platz: (/** @type {any} */ o) => blase.sage("Hier ist Platz für neun Eier.", o),
  zehntes: (/** @type {any} */ o) => blase.sage("Das zehnte Ei passt nicht mehr.", o),
  karton: (/** @type {any} */ o) => blase.sage("Kofi packt zehn Eier in einen Karton.", o),
  regal: (/** @type {any} */ o) => blase.sage("Die Kartons stehen bei den Zehnern.", o),
  baer: (/** @type {any} */ o) => blase.sage("Der Bär möchte zwölf Eier.", o),
  legtKarton: (/** @type {any} */ o) => blase.sage("Kofi legt einen Karton in den Korb.", o),
  zweiEier: (/** @type {any} */ o) => blase.sage("Und zwei Eier.", o),
  haken: (/** @type {any} */ o) => blase.sage("Dann tippt er den Knopf mit dem Haken.", o),
  igel: (/** @type {any} */ o) => blase.sage("Der Igel möchte fünfzehn Eier.", o),
  packst: (/** @type {any} */ o) => blase.sage("Jetzt packst du.", o),
  zuViel: (/** @type {any} */ o) => blase.sage("Zu viel im Korb? Tipp es an.", o),
  passtNicht: (/** @type {any} */ o) => blase.sage("Passt es nicht, siehst du es am Korb.", o),
  nochmal: (/** @type {any} */ o) => blase.sage("Dann probierst du es einfach noch einmal.", o),
  los: (/** @type {any} */ o) => blase.sage("Jetzt geht es los.", o),
};
/** Mini-Einführung beim ersten Minus der Runde (Idee §6). */
const einleitungMinus = {
  manchmal: (/** @type {any} */ o) => blase.sage("Manchmal ist zu viel im Korb.", o),
  storch: (/** @type {any} */ o) => blase.sage("Der Storch hat zehn Eier zu viel.", o),
  tippKarton: (/** @type {any} */ o) => blase.sage("Tipp den Karton an.", o),
};

/** Elternansicht (?eltern): beschreibend, von Stärken aus, kein Vergleich (3.3). @param {HTMLElement} feld */
function fuelleEltern(feld) {
  feld.innerHTML = `<p>Im Hofladen bestellt die Kundschaft Eier, etwa 14. Ihr Kind packt ganze Zehnerkartons und einzelne
    Eier in den Korb: In der Ablage liegen nie mehr als neun lose Eier, 14 Eier kann man also nur als einen Karton und vier
    Eier packen. Danach schieben sich die Stellenwertkarten 10 und 4 zu 14 zusammen. Passt es nicht, stehen die Karten des
    Korbs neben denen der Bestellung, und man sieht, was zu viel ist. Bei Minus bringt die Kundschaft einen vollen Korb mit,
    und Ihr Kind legt zurück, was zu viel ist.</p>
    <p>Welche Aufgaben dran sind und was Ihr Kind schon kann, steht bei den Themen im Elternbereich.</p>`;
}

/**
 * Pause (K1, K8): eine Zahl aus Karton und losen Eiern, dazu das Angebot zum Mitmachen (Idee §6).
 * @param {HTMLElement} feld @param {boolean} ton
 */
function fuelleSachmoment(feld, ton) {
  feld.replaceChildren();
  const eier = document.createElement("div");
  eier.className = "eier";
  const karton = document.createElement("ls-objekt");
  karton.setAttribute("art", "zehnerkarton");
  karton.setAttribute("still", "");
  karton.style.height = "10rem";
  eier.append(karton);
  for (let i = 0; i < 4; i++) {
    const ei = document.createElement("ls-objekt");
    ei.setAttribute("art", "ei");
    ei.setAttribute("still", "");
    eier.append(ei);
  }
  const satz = document.createElement("p");
  satz.textContent = "Leg eine Zahl mit Kartons und einzelnen Eiern.";
  feld.append(eier, satz);
  if (ton) sprich("Leg eine Zahl mit Kartons und einzelnen Eiern.");
}

// --- Klänge (Web Audio, leise; Ton aus gilt) ---------------------------------------------------------
/** @type {AudioContext | null} */
let audio = null;
/** @param {number} hz @param {{ dauer?: number, typ?: OscillatorType, laut?: number, gleiten?: number, spaeter?: number }} [o] */
function ton(hz, { dauer = 0.13, typ = "triangle", laut = 0.07, gleiten = 0, spaeter = 0 } = {}) {
  if (!leiste.ton || lauf?.skip) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
    const t = audio.currentTime + spaeter;
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = typ;
    o.frequency.setValueAtTime(hz, t);
    if (gleiten) o.frequency.exponentialRampToValueAtTime(hz * gleiten, t + dauer);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(laut, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + dauer + 0.03);
  } catch {
    // ohne Web Audio: still
  }
}
const klang = {
  /** Dumpfes Klack des Kartons. */
  klack: () => ton(170, { dauer: 0.16, typ: "sine", laut: 0.14, gleiten: 0.6 }),
  /** Ei i im Korb: eine Stufe höher als das vorige; ab dem fünften klingt ein heller Oberton mit. @param {number} i */
  ei: (i) => {
    ton(eiTon(i));
    if (eiHell(i)) ton(eiTon(i) * 2, { spaeter: 0.02, laut: 0.03, dauer: 0.09 });
  },
  /** Ein Ei geht zurück: ein tieferer, abwärts gleitender Ton. @param {number} i */
  eiWeg: (i) => ton(eiTon(i) * 0.5, { dauer: 0.1, typ: "sine", laut: 0.06, gleiten: 0.8 }),
  /** Karte rastet ein. @param {number} [f] Tonhöhe relativ */
  plopp: (f = 1) => ton(740 * f, { dauer: 0.1, typ: "sine", laut: 0.1, gleiten: 0.55 }),
  /** Das Tuch fällt: ein weiches Rauschen als tiefer Ton. */
  tuch: () => ton(260, { dauer: 0.22, typ: "sine", laut: 0.05, gleiten: 0.5 }),
  /** Ladenglocke. */
  glocke: () => {
    ton(1318.5, { dauer: 0.5, typ: "sine", laut: 0.07 });
    ton(1760, { dauer: 0.45, typ: "sine", laut: 0.04, spaeter: 0.02 });
  },
  /** Der Henkel knarzt leise. */
  knarz: () => ton(120, { dauer: 0.34, typ: "sawtooth", laut: 0.025, gleiten: 1.4 }),
  /** Eine Henne gackert (selten). */
  gackern: () => {
    ton(620, { dauer: 0.08, typ: "square", laut: 0.02, gleiten: 1.3 });
    ton(700, { dauer: 0.08, typ: "square", laut: 0.02, gleiten: 0.8, spaeter: 0.1 });
    ton(640, { dauer: 0.1, typ: "square", laut: 0.02, gleiten: 1.2, spaeter: 0.2 });
  },
};

// =====================================================================================================
// AUFGABE
// =====================================================================================================

const wenigBewegung = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const remPx = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 10;

// --- Läufe: jede Wirkung läuft in einem Lauf; Tippen und die nächste Aufgabe springen ans Ende ---------------
/** @typedef {{ skip: boolean, anims: Set<Animation>, uhren: Set<() => void> }} Lauf */
/** @type {Lauf | null} */
let lauf = null;

/** Beginnt einen neuen Lauf (der alte springt ans Ende). @returns {Lauf} */
function neuerLauf() {
  ueberspringeAlles();
  lauf = { skip: wenigBewegung(), anims: new Set(), uhren: new Set() };
  return lauf;
}
/** Alles, was läuft, ist sofort im Endzustand; was danach kommt, ebenso. */
function ueberspringeAlles() {
  if (!lauf) return;
  lauf.skip = true;
  for (const a of [...lauf.anims]) {
    try { a.finish(); } catch { /* schon fertig */ }
  }
  for (const f of [...lauf.uhren]) f();
}
/** @param {number} ms */
function warte(ms) {
  const l = lauf;
  return new Promise((ok) => {
    if (!l || l.skip) return ok(undefined);
    const fertig = () => { clearTimeout(t); l.uhren.delete(fertig); ok(undefined); };
    const t = setTimeout(fertig, ms);
    l.uhren.add(fertig);
  });
}
/**
 * Spielt eine Animation, setzt danach den Endzustand als Stil und räumt sie ab.
 * @param {HTMLElement} el @param {Keyframe[]} frames @param {number} ms @param {Partial<CSSStyleDeclaration>} [ende] Stil danach
 * @param {{ easing?: string, verzoegerung?: number }} [o]
 */
async function bewege(el, frames, ms, ende = {}, { easing = "ease-in-out", verzoegerung = 0 } = {}) {
  const l = lauf;
  if (!l || l.skip || typeof el.animate !== "function") {
    Object.assign(el.style, ende);
    return;
  }
  const a = el.animate(frames, { duration: ms, easing, delay: verzoegerung, fill: "forwards" });
  l.anims.add(a);
  await a.finished.catch(() => undefined);
  l.anims.delete(a);
  Object.assign(el.style, ende);
  a.cancel();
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

// --- Kofi ---------------------------------------------------------------------------------------------
kofiEl.innerHTML = Runde.zeichne("kofi", { haltung: "stehen", blick: "rechts" });
const kofi = Runde.steuere(kofiEl.querySelector("svg"));
/** Nach einer Bewegung steht Kofi wieder ruhig da. */
const kofiRuhig = () => kofi.haltung("stehen", { ms: 160 });
henneEl.innerHTML = henneSvg();

// --- Die Theke: Stücke, Fächer, Korb ---------------------------------------------------------------------
/** @param {string} tag @param {Record<string, string>} [attr] */
function neu(tag, attr = {}) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) el.setAttribute(k, v);
  return el;
}

/** @typedef {HTMLElement & { heim: HTMLElement, loesen?: (() => void) | null }} Stueck */
/** Alle Stücke: Zehnerkartons im Regal, Eier in der Ablage (jedes liegt in seiner Mulde bzw. auf seinem Brett). */
const stuecke = { /** @type {Stueck[]} */ karton: [], /** @type {Stueck[]} */ ei: [] };

/**
 * Ein Stück: Zehnerkarton oder Ei, mit seinem Platz im Fach. Antippen und Ziehen binden `binde`.
 * @param {"karton" | "ei"} art @param {number} nr @param {HTMLElement} platz
 */
function neuesStueck(art, nr, platz) {
  const el = /** @type {Stueck} */ (neu("div", { class: `stueck ${art}`, id: `${art}-${nr}`, "aria-label": art === "karton" ? "Zehnerkarton" : "Ei" }));
  const bild = neu("ls-objekt", { art: art === "karton" ? "zehnerkarton" : "ei", still: "" });
  el.append(bild);
  el.heim = platz;
  el.dataset.ort = "heim";
  platz.append(el);
  el.addEventListener("click", (e) => {
    if (el.dataset.ort !== "korb") return;
    // Ist gerade ein anderes Stück angehoben, gilt der Tipp dem Korb (er nimmt es auf), nicht diesem Stück.
    if (document.querySelector(".stueck.angehoben")) return;
    e.stopPropagation();
    eingabeZielRaus(el);
  });
  el.addEventListener("keydown", (e) => {
    if (el.dataset.ort !== "korb" || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    e.stopPropagation();
    eingabeZielRaus(el);
  });
  binde(el);
  stuecke[art].push(el);
}
/** Wann zuletzt ein Stück im Korb gelandet ist: Ein Tipp in den Korb gleich danach (ein zweites Stück wird noch gezogen) nimmt es nicht wieder heraus. */
let letzteLage = 0;
/** Ein Stück im Korb wird angetippt: es geht zurück. @param {Stueck} el */
const eingabeZielRaus = (el) => { if (Date.now() - letzteLage > 450) eingabeZiel?.raus(el); };
/** Ziehen oder antippen, dann den Korb antippen. @param {Stueck} el */
function binde(el) {
  el.loesen?.();
  el.loesen = ziehbar(el, { ziele: () => [korbEl], beimAblegen: (teil) => (eingabeZiel ? eingabeZiel.lege(/** @type {Stueck} */ (teil)) : zurueck(teil)) });
}

for (let i = 1; i <= KARTONS; i++) {
  const platz = neu("div", { class: "platz" });
  plaetzeRegal.append(platz);
  neuesStueck("karton", i, platz);
}
/** Das Brett des dritten Kartons: erst da, wenn Kofi in der Einführung einen Karton packt (zehn Eier werden ein Karton). */
const drittesBrett = /** @type {HTMLElement} */ (plaetzeRegal.children[KARTONS - 1]);
drittesBrett.hidden = true;
for (let i = 1; i <= MULDEN; i++) {
  const platz = neu("div", { class: "platz" });
  plaetzeAblage.append(platz);
  neuesStueck("ei", i, platz);
}

/** Ist das Stück ein Karton? @param {Element} el */
const istKarton = (el) => el.classList.contains("karton");
/** Was im Korb liegt. @returns {import("./logik.js").Korb} */
const korbStand = () => ({ z: korbKartons.children.length, e: korbEier.children.length });
/** Ein Stück im Fach bzw. im Korb (das erste, bzw. das zuletzt hineingelegte). @param {"karton" | "ei"} art @param {"heim" | "korb"} ort */
const stueckIm = (art, ort) => (ort === "heim" ? stuecke[art].find((s) => s.dataset.ort === "heim") : [...(art === "karton" ? korbKartons : korbEier).children].at(-1)) ?? null;

/**
 * Ein Stück kommt in den Korb (Ziehen, Antippen, Vorführung, Start bei Minus).
 * @param {Stueck} el @param {{ leise?: boolean, sofort?: boolean }} [o]
 */
function nachKorb(el, { leise = false, sofort = false } = {}) {
  letzteLage = Date.now();
  const ziel = istKarton(el) ? korbKartons : korbEier;
  el.loesen?.();
  el.loesen = null;
  delete el.dataset.neu;
  el.style.visibility = "";
  if (sofort) ziel.append(el);
  else setze(el, ziel);
  el.dataset.ort = "korb";
  el.classList.add("imkorb");
  el.setAttribute("role", "button");
  el.setAttribute("tabindex", "0");
  el.removeAttribute("aria-pressed");
  if (!leise) {
    if (istKarton(el)) klang.klack();
    else klang.ei(korbEier.children.length);
  }
}
/** Ein Stück geht zurück in sein Fach. @param {Stueck} el @param {{ leise?: boolean, sofort?: boolean }} [o] */
function nachHause(el, { leise = false, sofort = false } = {}) {
  const warImKorb = el.dataset.ort === "korb";
  if (sofort) el.heim.append(el);
  else setze(el, el.heim);
  el.dataset.ort = "heim";
  el.classList.remove("imkorb");
  el.removeAttribute("tabindex");
  el.removeAttribute("role");
  binde(el);
  if (!leise && warImKorb) {
    if (istKarton(el)) klang.klack();
    else klang.eiWeg(korbEier.children.length + 1);
  }
}

// --- Die Welt der Aufgabe: Kundschaft, Zettel, Etikett, Tuch -------------------------------------------------
/** Was gerade auf der Theke liegt. lage: leer, start (Aufgabe steht), fertig. */
const B = {
  /** @type {any} */ a: null,
  /** @type {string} */ kunde: "baer",
  lage: "leer",
  /** @type {HTMLElement | null} */ zettel: null,
  /** Schilder der Hilfe 1. @type {HTMLElement[]} */ schilder: [],
};

/**
 * Zählt jedes Wegräumen des Bildes (leereLaden, raeumeFehlerBild): Eine Wirkung, die noch läuft, merkt daran, dass ihr
 * Bild inzwischen weg ist, und legt nichts mehr hin (sonst blieben schwebende Karten stehen, Abschlussprüfung).
 */
let bildNr = 0;

/** @param {string} zahl @param {"z" | "e"} stelle */
function neueKarte(zahl, stelle) {
  const el = neu("ls-stellenwertkarte", { zahl, stelle });
  el.classList.add(stelle);
  return el;
}

/**
 * Stellenwertkarten zu einer Zahl, zusammengeschoben (Einerkarte über der Null der Zehnerkarte).
 * @param {HTMLElement} ziel @param {number} w
 */
function legeKarten(ziel, w) {
  const huelle = neu("div", { class: "karten" });
  for (const k of karten(w)) huelle.append(neueKarte(k.zahl, k.stelle));
  ziel.replaceChildren(huelle);
}

/**
 * Eine Zeile Stellenwertkarten in zwei Spalten: Zehner links, Einer rechts; was fehlt, bleibt ein leeres Feld. Zettel und Korb
 * benutzen dieselben Spalten, so stehen Zehner unter Zehner und Einer unter Einer.
 * @param {HTMLElement} ziel @param {number} w @param {string} klasse
 */
function legeSpalten(ziel, w, klasse) {
  const t = teile(w);
  const zeile = neu("div", { class: `spalten ${klasse}` });
  for (const stelle of /** @type {const} */ (["z", "e"])) {
    const feld = neu("div", { class: `feld ${stelle}` });
    const zahl = stelle === "z" ? (t.z ? `${t.z}0` : "") : (t.e ? String(t.e) : "");
    if (zahl) feld.append(neueKarte(zahl, stelle));
    zeile.append(feld);
  }
  ziel.append(zeile);
  return zeile;
}

/** Die Kundschaft sitzt (steht) an der Theke. @param {string} id */
function setzeKunde(id) {
  B.kunde = id;
  kundeEl.replaceChildren();
  kundeEl.insertAdjacentHTML("beforeend", kundeSvg(id));
}

/** Der Zettel zeigt die Bestellung bzw. die Aufgabe. @param {any} a */
function setzeZettel(a) {
  const z = neu("div", { class: `zettel${a.op === "minus" ? " minus" : ""}`, id: "zettel", "aria-label": `Zettel: ${anzeige(a)}` });
  z.textContent = anzeige(a);
  B.zettel = z;
  kundeEl.append(z);
}

/** Alles weg: Stücke zurück in die Fächer, Tuch und Etikett weg, Zettel weg, nichts läuft mehr. */
function leereLaden() {
  bildNr++;
  for (const s of [...stuecke.karton, ...stuecke.ei]) {
    if (s.dataset.ort === "korb") nachHause(s, { leise: true, sofort: true });
    else delete s.dataset.neu;
    s.classList.remove("markiert", "wackelt", "angehoben", "gezogen", "gedrueckt");
    s.style.translate = "";
    s.style.opacity = "";
    s.style.visibility = "";
  }
  for (const s of B.schilder) s.remove();
  B.schilder = [];
  tuchEl.classList.remove("da");
  etikettEl.classList.remove("da");
  etikettEl.replaceChildren();
  korbEl.classList.remove("wackelt", "markiert");
  fertigKnopf.classList.remove("markiert");
  B.zettel?.remove();
  B.zettel = null;
  for (const f of document.querySelectorAll(".flug")) f.remove();
  korbGruppe.style.transform = "";
  kundeEl.style.transform = "";
  kundeEl.style.rotate = "";
  Object.assign(B, { a: null, lage: "leer" });
}

/**
 * Legt die Aufgabe auf die Theke: bei Plus ist der Korb leer, bei Minus bringt die Kundschaft ihn voll mit (ein Karton und
 * die Einer von c, Etikett c).
 * @param {any} a @param {string} kunde
 */
function legeAufgabe(a, kunde) {
  leereLaden();
  B.a = a;
  B.lage = "start";
  setzeKunde(kunde);
  setzeZettel(a);
  if (a.op === "minus") {
    const s = startKorb(a);
    const k = stueckIm("karton", "heim");
    if (k) nachKorb(/** @type {Stueck} */ (k), { leise: true, sofort: true });
    for (let i = 0; i < s.e; i++) {
      const e = stueckIm("ei", "heim");
      if (e) nachKorb(/** @type {Stueck} */ (e), { leise: true, sofort: true });
    }
    legeKarten(etikettEl, a.c);
    etikettEl.classList.add("da");
  }
  korbEl.setAttribute("aria-label", a.op === "minus" ? `Korb mit ${a.c} Eiern` : "Korb, leer");
  erzaehler.aufgabe(a, kunde);
}

// --- Kommen und Gehen der Kundschaft -----------------------------------------------------------------------
/** Die Kundschaft stapft heran und stellt den Korb hin (0,6 s, Tippen überspringt); zugleich füllen sich Regal und Ablage nach. */
async function kundeKommt() {
  kundeEl.classList.remove("draussen");
  const rem = remPx();
  const hupf = (/** @type {number} */ x, /** @type {number} */ y) => ({ transform: `translate(${x * rem}px, ${y * rem}px)` });
  await Promise.all([
    bewege(kundeEl, [hupf(60, 0), hupf(44, -2.2), hupf(32, 0), hupf(18, -2.2), hupf(8, 0), hupf(0, -1.2), hupf(0, 0)], 600, { transform: "" }, { easing: "linear" }),
    bewege(korbGruppe, [hupf(60, 0), hupf(0, -1)].concat([hupf(0, 0)]), 600, { transform: "" }, { easing: "ease-out" }),
    fuelleNach(),
  ]);
}
/** Die Stücke, die mit dem Korb weggegangen sind, fehlen noch im Fach (unsichtbar, bis sie nachkommen). */
function versteckeNeue() {
  for (const s of [...stuecke.karton, ...stuecke.ei]) if (s.dataset.ort === "heim" && s.dataset.neu === "1") s.style.visibility = "hidden";
}
/**
 * Regal und Ablage füllen sich sichtbar nach: die Eier rollen von rechts ein, einer nach dem anderen, ein fehlender Karton wird
 * von oben ins Regal gestellt (höchstens 0,7 s).
 */
async function fuelleNach() {
  const rem = remPx();
  const neue = [...stuecke.karton, ...stuecke.ei].filter((s) => s.dataset.ort === "heim" && s.dataset.neu === "1");
  let nr = 0;
  await Promise.all(neue.map((s) => {
    delete s.dataset.neu;
    s.style.visibility = "";
    if (istKarton(s)) {
      return bewege(s, [{ transform: `translateY(${-9 * rem}px) scale(0.7)`, opacity: 0 }, { transform: "translateY(0) scale(1.06)", opacity: 1, offset: 0.7 }, { transform: "scale(1)", opacity: 1 }], 320, { transform: "", opacity: "" });
    }
    const i = nr++;
    return bewege(s, [{ transform: `translateX(${34 * rem}px) rotate(260deg)`, opacity: 0 }, { transform: "translateX(0) rotate(0deg)", opacity: 1 }], 340, { transform: "", opacity: "" }, { easing: "ease-out", verzoegerung: i * 36 });
  }));
}
/** Die Kundschaft geht mit dem Korb (0,35 s). Was im Korb lag, fehlt danach im Fach und kommt mit der nächsten Kundschaft nach. */
async function kundeGeht() {
  const rem = remPx();
  const weg = (/** @type {number} */ x) => ({ transform: `translate(${x * rem}px, 0px)` });
  await Promise.all([
    bewege(kundeEl, [weg(0), weg(70)], 340, { visibility: "hidden" }, { easing: "ease-in" }),
    bewege(korbGruppe, [weg(0), weg(90)], 340, { visibility: "hidden" }, { easing: "ease-in" }),
  ]);
  kundeEl.style.visibility = "";
  korbGruppe.style.visibility = "";
  for (const s of [...stuecke.karton, ...stuecke.ei]) if (s.dataset.ort === "korb") s.dataset.neu = "1";
}

// --- Karten, Tuch, Etikett -------------------------------------------------------------------------------------
/** @param {Element} el */
const mitte = (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, r };
};

/**
 * Eine Kopie einer Stellenwertkarte fliegt im Bogen von `von` (Mitte) nach `ziel` (Mitte); in Fertigkeit „klatscht“ sie auf
 * den Platz. @param {Element} karte @param {{ x: number, y: number }} von @param {{ x: number, y: number }} ziel
 * @param {{ ms?: number, verzoegerung?: number, hoch?: number, behalten?: boolean }} [o] @returns {Promise<HTMLElement>}
 */
async function fliegeKarte(karte, von, ziel, { ms = 400, verzoegerung = 0, hoch = 4, behalten = false } = {}) {
  const k = /** @type {HTMLElement} */ (karte.cloneNode(true));
  k.classList.add("flug");
  k.style.visibility = "";
  k.style.setProperty("--karte-hoehe", `${karte.getBoundingClientRect().height / remPx()}rem`);
  laden.append(k);
  const r = k.getBoundingClientRect();
  const x0 = von.x - r.width / 2;
  const y0 = von.y - r.height / 2;
  const x1 = ziel.x - r.width / 2;
  const y1 = ziel.y - r.height / 2;
  const hoehe = hoch * remPx();
  k.style.transform = `translate(${x0}px, ${y0}px)`;
  const ende = { transform: `translate(${x1}px, ${y1}px)` };
  await bewege(k, [
    { transform: `translate(${x0}px, ${y0}px) scale(0.5)`, opacity: 0 },
    { transform: `translate(${x0 + (x1 - x0) * 0.5}px, ${Math.min(y0, y1) - hoehe}px) scale(1.12) rotate(-4deg)`, offset: 0.5, opacity: 1 },
    { transform: `translate(${x1}px, ${y1}px) scale(1)`, opacity: 1 },
  ], ms, ende, { easing: "cubic-bezier(.45,.05,.35,1)", verzoegerung });
  if (!behalten) k.remove();
  return k;
}

/** Das Tuch fällt über den Korb (0,3 s). */
async function tuchLegen() {
  tuchEl.classList.add("da");
  klang.tuch();
  await bewege(tuchEl, [{ transform: `translateY(${-30 * remPx()}px)`, opacity: 0.4 }, { transform: "translateY(0)", opacity: 1 }], 260, { transform: "" }, { easing: "cubic-bezier(.4,0,.8,1)" });
}
/** Das Tuch wird abgezogen (0,25 s). */
async function tuchWeg() {
  await bewege(tuchEl, [{ transform: "translateY(0)", opacity: 1 }, { transform: `translateY(${-30 * remPx()}px)`, opacity: 0 }], 250, { transform: "" }, { easing: "ease-in" });
  tuchEl.classList.remove("da");
}

/**
 * Die Karten der Zahl w steigen aus dem Korb auf: die Zehnerkarte aus der Karton-Seite, die Einerkarte aus der Eier-Seite.
 * Sie fliegen zu ihrem Platz in `box` (dort liegen sie schon, unsichtbar, bis sie ankommen). Mit `ueberNull` gleitet die
 * Einerkarte von oben auf die Null der Zehnerkarte (das Etikett am Henkel).
 * @param {HTMLElement} box @param {number} nr Bild, für das diese Wirkung gilt @param {boolean} ueberNull
 */
async function steigeKarten(box, nr, ueberNull) {
  const ks = /** @type {HTMLElement[]} */ ([...box.querySelectorAll("ls-stellenwertkarte")]);
  if (!ks.length) return;
  if (ueberNull) box.style.visibility = "hidden";
  else for (const k of ks) k.style.visibility = "hidden";
  const fluege = ks.map((k) => {
    const istE = k.classList.contains("e");
    const quelle = mitte(istE ? korbEier : korbKartons);
    const ziel = mitte(k);
    const fertig = () => { if (nr === bildNr) k.style.visibility = ""; };
    if (istE && ueberNull && ks.length > 1) {
      const darueber = { x: ziel.x, y: ziel.y - 1.1 * ziel.r.height };
      return fliegeKarte(k, quelle, darueber, { ms: 320, verzoegerung: 60, behalten: true }).then(async (kopie) => {
        if (nr !== bildNr) return kopie.remove();
        const r = kopie.getBoundingClientRect();
        const x = darueber.x - r.width / 2;
        const y1 = ziel.y - r.height / 2;
        await bewege(kopie, [{ transform: `translate(${x}px, ${darueber.y - r.height / 2}px)` }, { transform: `translate(${x}px, ${y1}px)` }], 140, { transform: `translate(${x}px, ${y1}px)` }, { easing: "ease-in" });
        kopie.remove();
      });
    }
    return fliegeKarte(k, quelle, ziel, { verzoegerung: istE ? 60 : 0 }).then(fertig);
  });
  await Promise.all(fluege);
  if (nr !== bildNr) return;
  box.style.visibility = "";
  for (const k of ks) k.style.visibility = "";
  klang.plopp(0.9);
}

/**
 * Das Etikett am Henkel zeigt die Karten der Zahl w; sie steigen aus dem Korb auf und schieben sich zusammen.
 * @param {number} w @param {number} nr Bild, für das diese Wirkung gilt
 */
async function klebeEtikett(w, nr) {
  legeKarten(etikettEl, w);
  etikettEl.classList.remove("da");
  etikettEl.style.visibility = "hidden";
  await steigeKarten(etikettEl, nr, true);
  if (nr !== bildNr) return;
  etikettEl.classList.add("da");
  await bewege(etikettEl, [{ scale: "1" }, { scale: "1.1", offset: 0.4 }, { scale: "1" }], 180);
}

/**
 * Daneben bei Plus: Die Zahl des Zettels löst sich in ihre Karten, und darunter steigen die Karten des Korbs auf, Zehner unter
 * Zehner, Einer unter Einer.
 * @param {number} soll Zahl des Zettels @param {number} ist Zahl im Korb @param {number} nr Bild, für das diese Wirkung gilt
 */
async function zettelGetrennt(soll, ist, nr) {
  const z = B.zettel;
  if (!z) return;
  z.classList.add("getrennt");
  z.replaceChildren();
  legeSpalten(z, soll, "soll");
  const unten = legeSpalten(z, ist, "ist");
  bewege(z, [{ scale: "1" }, { scale: "1.05", offset: 0.5 }, { scale: "1" }], 220);
  await steigeKarten(unten, nr, false);
}

/** Das Etikett und der Zettel zeigen wieder, was sie zeigten (nach einem Fehlversuch räumt der nächste Tipp auf). */
function raeumeDanebenBild() {
  etikettEl.classList.remove("da");
  etikettEl.replaceChildren();
  tuchEl.classList.remove("da");
  korbEl.classList.remove("wackelt");
  for (const s of [...stuecke.karton, ...stuecke.ei]) s.classList.remove("wackelt");
  kundeEl.style.rotate = "";
  if (B.zettel && B.a) {
    B.zettel.classList.remove("getrennt");
    B.zettel.replaceChildren(anzeige(B.a));
  }
}

// --- Wirkungen -----------------------------------------------------------------------------------------
/** Die Wirkung der letzten Lösung (die Folge wartet darauf). @type {Promise<any>} */
let wirkungFertig = Promise.resolve();
let vorigeFreude = /** @type {string | null} */ (null);
let seitWitz = 0;

/** Kofi freut sich (nicken oder hüpfen) – er hüpft auf der Stelle, die Theke verdeckt seine Füße. @param {string} was */
async function kofiFreut(was) {
  kofiEl.dataset.freude = was;
  await kofi.bewegung(was === "huepfen" ? "huepfen" : "nicken");
  kofiRuhig();
}

/** Der Witz des Spiels, selten (Idee §7): Kofi fängt das zehnte Ei im Flug, oder eine Henne guckt über die Theke. @param {"fangen" | "henne"} art */
async function witzSpielen(art) {
  const rem = remPx();
  if (art === "henne") {
    klang.gackern();
    await bewege(henneEl, [{ transform: `translateY(${18 * rem}px)` }, { transform: `translateY(${4 * rem}px)`, offset: 0.35 }, { transform: `translateY(${4 * rem}px)`, offset: 0.75 }, { transform: `translateY(${18 * rem}px)` }], 1400, { transform: "" });
    return;
  }
  // Das zehnte Ei fliegt aus der Ablage hoch, Kofi fängt es.
  const ei = neu("ls-objekt", { art: "ei", still: "" });
  ei.classList.add("flug");
  ei.style.height = "8rem";
  laden.append(ei);
  const von = mitte(ablageEl);
  const zu = mitte(kofiEl);
  const x0 = von.x - 4 * rem;
  const y0 = von.y;
  const x1 = zu.x;
  const y1 = zu.y - 6 * rem;
  await Promise.all([
    bewege(ei, [{ transform: `translate(${x0}px, ${y0}px) rotate(0deg)` }, { transform: `translate(${(x0 + x1) / 2}px, ${Math.min(y0, y1) - 16 * rem}px) rotate(200deg)`, offset: 0.5 }, { transform: `translate(${x1}px, ${y1}px) rotate(360deg)` }], 900, {}, { easing: "ease-in-out" }),
    warte(500).then(() => kofi.haltung("freuen-klein", { ms: 200 })),
  ]);
  ei.remove();
  kofiRuhig();
}

/** Die Macke der Kundschaft beim Abgang (selten): der Bär wirft einen Pfannkuchen hoch, der Igel trägt den Korb auf den Stacheln, der Storch hängt ihn an den Schnabel. */
async function mackeSpielen() {
  const rem = remPx();
  if (B.kunde === "baer") {
    const p = neu("div", { class: "pfannkuchen" });
    p.style.right = "16rem";
    p.style.top = "18rem";
    laden.append(p);
    p.style.visibility = "visible";
    await bewege(p, [{ transform: "translateY(0) rotate(0deg)" }, { transform: `translateY(${-13 * rem}px) rotate(360deg)`, offset: 0.5 }, { transform: "translateY(0) rotate(720deg)" }], 800, {}, { easing: "ease-in-out" });
    p.remove();
    return;
  }
  const hoch = B.kunde === "igel" ? -8 : -20;
  const dx = B.kunde === "igel" ? 12 : 4;
  await bewege(korbGruppe, [{ transform: "translate(0, 0) rotate(0deg)" }, { transform: `translate(${dx * rem}px, ${hoch * rem}px) rotate(${B.kunde === "igel" ? 4 : -8}deg)`, offset: 0.5 }, { transform: "translate(0, 0) rotate(0deg)" }], 800, { transform: "" }, { easing: "ease-in-out" });
}

/**
 * Richtig: Kofi legt das Tuch über den Korb, die Karten steigen aus dem Korb auf und schieben sich zusammen, das
 * Etikett klebt am Henkel, die Ladenglocke klingelt, die Kundschaft hebt den Korb. Bei Minus zieht die Karte des Weggelegten
 * unter der anderen heraus und fährt ins Fach zurück. Bleibendes Bild: der Korb mit dem Etikett (Idee §1, etwa 2,5 s).
 * @param {any} a @param {{ satz?: boolean, freude?: boolean }} [o]
 */
async function wirkungRichtig(a, { satz = false, freude = true } = {}) {
  const nr = bildNr;
  B.lage = "fertig";
  ohneMarkierung();
  await tuchLegen();
  if (nr !== bildNr) return;
  /** @type {Promise<any>} */
  let gefreut = Promise.resolve();
  const w = witz(seitWitz + 1);
  const m = !w && macke(seitWitz + 1);
  if (w || m) seitWitz = 0;
  else seitWitz++;
  if (freude && !w) gefreut = kofiFreut(naechsteFreudeMerken());
  if (a.op === "plus") {
    await klebeEtikett(a.antwort, nr);
  } else {
    // Die Karte des Weggelegten zieht unter der anderen heraus und fährt zurück ins Fach.
    const wegZ = a.weg === 10;
    const karte = /** @type {HTMLElement | null} */ (etikettEl.querySelector(wegZ ? "ls-stellenwertkarte.z" : "ls-stellenwertkarte.e"));
    const bleibt = /** @type {HTMLElement | null} */ (etikettEl.querySelector(wegZ ? "ls-stellenwertkarte.e" : "ls-stellenwertkarte.z"));
    if (karte && bleibt) {
      const von = mitte(karte);
      const ziel = mitte(wegZ ? regalEl : ablageEl);
      const vorher = bleibt.getBoundingClientRect();
      const flug = fliegeKarte(karte, von, ziel, { ms: 420, hoch: 5 });
      karte.style.visibility = "hidden";
      await warte(100);
      karte.remove();
      const nachher = bleibt.getBoundingClientRect();
      bewege(bleibt, [{ transform: `translate(${vorher.left - nachher.left}px, ${vorher.top - nachher.top}px)` }, { transform: "translate(0, 0)" }], 220, { transform: "" }, { easing: "ease-out" });
      await flug;
      if (nr !== bildNr) return;
      klang.plopp(0.9);
    }
  }
  if (nr !== bildNr) return;
  klang.glocke();
  if (w) witzSpielen(w);
  const hebt = bewege(korbGruppe, [{ transform: "translateY(0)" }, { transform: `translateY(${-2.4 * remPx()}px)`, offset: 0.4 }, { transform: "translateY(0)" }], 400, { transform: "" });
  const macht = m ? mackeSpielen() : Promise.resolve();
  if (a.op === "plus") letzterSatz = (satz ? erzaehler.gleichung(a) : Promise.resolve("still")).catch(() => undefined);
  else if (satz) letzterSatz = erzaehler.gleichung(a).catch(() => undefined);
  await Promise.all([hebt, gefreut, macht]);
}
/** Nächste Freude Kofis, nie zweimal dieselbe hintereinander. */
function naechsteFreudeMerken() {
  vorigeFreude = naechsteFreude(vorigeFreude);
  return vorigeFreude;
}

/**
 * Daneben: Kofi legt das Tuch über den Korb, die Karten des Korbs steigen auf. Bei Plus stehen sie unter den Karten des
 * Zettels (Zehner unter Zehner, Einer unter Einer), bei Minus kleben sie als Etikett am Henkel. Was zu viel ist, wackelt, der Henkel
 * knarzt leise, die Kundschaft schaut in den Korb. Danach der Satz und der Auftrag. Nichts setzt zurück (N7); der nächste
 * Tipp räumt das Bild ab.
 * @param {any} a @param {import("./logik.js").Korb} k
 */
async function wirkungDaneben(a, k) {
  const nr = bildNr;
  const w = wert(k);
  kofi.haltung("staunen", { ms: 200 });
  await tuchLegen();
  if (nr !== bildNr) return;
  if (a.op === "plus") {
    etikettEl.replaceChildren();
    etikettEl.classList.remove("da");
    await zettelGetrennt(a.antwort, w, nr);
  } else {
    await klebeEtikett(w, nr);
  }
  if (nr !== bildNr) return;
  await tuchWeg();
  if (nr !== bildNr) return;
  // Was zu viel ist, wackelt; der Henkel knarzt; die Kundschaft schaut in den Korb.
  const viel = zuViel(k, a.antwort);
  const zuViele = [
    ...[...korbKartons.children].slice(korbKartons.children.length - viel.z),
    ...[...korbEier.children].slice(korbEier.children.length - viel.e),
  ];
  klang.knarz();
  for (const s of zuViele) s.classList.add("wackelt");
  if (!zuViele.length) korbEl.classList.add("wackelt");
  bewege(kundeEl, [{ rotate: "0deg" }, { rotate: "-4deg" }, { rotate: "0deg" }], 700, { rotate: "" });
  const tipps = tippZaehler;
  const gesagt = await erzaehler.daneben(a, k);
  // Der Auftrag folgt nur, wenn der Satz zu Ende gesprochen ist und das Kind nicht schon wieder tippt.
  if (nr === bildNr && gesagt === "gesprochen" && tipps === tippZaehler) await erzaehler.nochmal();
  kofiRuhig();
}

/** Die Wirkung eines leeren Korbs: nichts im Korb, der Korb wackelt und bekommt den Ring (G12). */
function wackeltKorb() {
  korbEl.classList.remove("wackelt");
  void korbEl.offsetWidth;
  korbEl.classList.add("wackelt");
  korbEl.classList.add("markiert");
  setTimeout(() => korbEl.classList.remove("markiert", "wackelt"), 1100);
}

// --- Eingabe -------------------------------------------------------------------------------------------
/**
 * Wohin die Eingaben gerade gehen (Aufgabe oder Einführung); null = nirgends.
 * @type {{ lege: (s: Stueck) => void, raus: (s: Stueck) => void, haken: () => void } | null}
 */
let eingabeZiel = null;
fertigKnopf.addEventListener("click", () => eingabeZiel?.haken());

/** Der Sonnenring auf einem Zug (Hilfe 2, Einführung): das Stück, das als Nächstes dran ist, bzw. der Haken. @param {import("./logik.js").ZugArt | null} art */
function zeigeZug(art) {
  for (const s of [...stuecke.karton, ...stuecke.ei]) s.classList.remove("markiert");
  fertigKnopf.classList.toggle("markiert", art === "haken");
  if (!art || art === "haken") return;
  const el = stueckFuer(art);
  el?.classList.add("markiert");
}
const ohneMarkierung = () => zeigeZug(null);

/** Das Stück, das ein Zug bewegt. @param {Exclude<import("./logik.js").ZugArt, "haken">} art */
function stueckFuer(art) {
  const [was, ort] = art === "karton-rein" ? ["karton", "heim"] : art === "karton-raus" ? ["karton", "korb"] : art === "ei-rein" ? ["ei", "heim"] : ["ei", "korb"];
  return /** @type {Stueck | null} */ (stueckIm(/** @type {"karton" | "ei"} */ (was), /** @type {"heim" | "korb"} */ (ort)));
}
/** Ein Zug der Logik als Zug des Prüfstands (Teil auf den Korb ziehen, Teil im Korb antippen, Haken tippen). @param {import("./logik.js").ZugArt} art */
function zugVon(art) {
  if (art === "haken") return { art: "tippen", von: "#fertig" };
  const el = stueckFuer(art);
  if (!el) return null;
  return art.endsWith("rein") ? { art: "ziehen", von: `#${el.id}`, nach: "#korb" } : { art: "tippen", von: `#${el.id}` };
}

/**
 * @param {{ ziel: { key: string, thema?: string }, stufe?: string }} aufgabe
 * @param {{ passtNicht: () => void, geloest: (key: string) => void }} melde
 */
function stelleAufgabe(aufgabe, melde) {
  const a = aufgabeAus(aufgabe.ziel.key);
  if (!a) throw new Error(`Stellentafel: unbekannte Aufgabe ${aufgabe.ziel.key}`);
  // Die Aufgabe liegt schon da (bereiteBild); sonst (Prüfstand, Vorschau) legt sie sich selbst hin.
  if (B.a?.key !== a.key) legeAufgabe(a, kundeFuer(stand.nr));
  neuerLauf();

  let fertig = false;
  let loesungGezeigt = false;
  let hilfeGezeigt = false;
  let versuche = 0;
  /** Das Bild eines Fehlversuchs steht; das nächste Tippen räumt es ab. */
  let fehlerBild = false;

  const markiere = () => zeigeZug(naechsterZug(korbStand(), a.antwort));
  const raeumeFehlerBild = () => {
    if (!fehlerBild) return;
    fehlerBild = false;
    bildNr++;
    ueberspringeAlles();
    raeumeDanebenBild();
  };
  const nachEingabe = () => {
    if (loesungGezeigt) markiere();
  };

  const ziel = {
    /** @param {Stueck} teil */
    lege(teil) {
      if (fertig || teil.dataset.ort === "korb") return zurueck(teil);
      raeumeFehlerBild();
      nachKorb(teil);
      nachEingabe();
    },
    /** @param {Stueck} teil */
    raus(teil) {
      if (fertig) return;
      raeumeFehlerBild();
      nachHause(teil);
      nachEingabe();
    },
    haken() {
      if (fertig) return;
      const k = korbStand();
      raeumeFehlerBild();
      // Der Haken bleibt nie ohne Reaktion: ein leerer Korb wackelt und bekommt den Ring.
      if (wert(k) === 0) return wackeltKorb();
      if (wert(k) === a.antwort) {
        fertig = true;
        eingabeZiel = null;
        ohneMarkierung();
        // Gemeldet wird sofort (die Zeit der Aufgabe endet mit dem Haken); die Wirkung läuft in der Zeit der Folge.
        melde.geloest(aufgabe.ziel.key);
        neuerLauf();
        wirkungFertig = wirkungRichtig(a, { satz: versuche > 0 || hilfeGezeigt });
        return;
      }
      // Passt nicht: die Karten zeigen, was im Korb ist (N7, nichts setzt zurück).
      versuche++;
      melde.passtNicht();
      fehlerBild = true;
      neuerLauf();
      wirkungDaneben(a, k);
      if (loesungGezeigt) markiere();
    },
  };
  eingabeZiel = ziel;
  aufraeumen = () => {
    if (eingabeZiel === ziel) eingabeZiel = null;
    fehlerBild = false;
    ohneMarkierung();
  };

  return {
    // Prüfstand: die Züge, die ein Kind jetzt machen kann (ein Stück in den Korb, eines zurück, der Haken).
    zuege() {
      if (fertig) return [];
      return ratZuege(korbStand(), a.antwort).map(zugVon).filter(Boolean);
    },
    richtigerZug() {
      return fertig ? null : zugVon(naechsterZug(korbStand(), a.antwort));
    },
    /** Nach der Einführung über „Anleitung“: die Aufgabe steht wieder da. */
    zeigeWieder() {
      neuerLauf();
      legeAufgabe(a, B.kunde);
      for (const s of [...stuecke.karton, ...stuecke.ei]) delete s.dataset.neu;
      eingabeZiel = ziel;
      if (hilfeGezeigt || loesungGezeigt) this.hilfe(loesungGezeigt ? 2 : 1);
    },
    /** @param {1 | 2} hilfeStufe */
    hilfe(hilfeStufe) {
      if (fertig) return;
      raeumeFehlerBild();
      hilfeGezeigt = true;
      ueberspringeAlles();
      if (hilfeStufe === 1) return zeigeProbe(a);
      // Lösung: der nächste Zug im Sonnenring; das Kind packt selbst (L12).
      loesungGezeigt = true;
      markiere();
      return erzaehler.loesung();
    },
  };
}

/**
 * Hilfe 1, die Probe (nie die Lösung): die Ziffern des Zettels schweben über ihre Fächer und bleiben dort.
 * @param {any} a
 */
async function zeigeProbe(a) {
  for (const s of B.schilder) s.remove();
  B.schilder = [];
  const ziele = probeVon(a);
  const von = B.zettel ? mitte(B.zettel) : { x: 0, y: 0 };
  let sprechen = Promise.resolve();
  for (const p of ziele) {
    const fach = p.stelle === "z" ? regalEl : ablageEl;
    const s = neu("div", { class: "schild", "data-stelle": p.stelle });
    s.textContent = String(p.ziffer);
    fach.append(s);
    B.schilder.push(s);
    const nach = mitte(s);
    bewege(s, [{ transform: `translate(${von.x - nach.x}px, ${von.y - nach.y}px) scale(0.8)` }, { transform: "translate(0, 0) scale(1)" }], 520, { transform: "" }, { easing: "ease-out" });
    sprechen = sprechen.then(() => erzaehler.probe(p.ziffer, p.stelle)).then(() => undefined);
  }
  return sprechen;
}

/** Räumt die Bedienung der letzten Aufgabe ab (das Bild bleibt stehen, bis die nächste Aufgabe es holt). @type {() => void} */
let aufraeumen = () => {};
function raeumeAuf() {
  ueberspringeAlles();
  aufraeumen();
  aufraeumen = () => {};
}

/** Rechenart der Aufgabe, die zuletzt auf der Theke stand (null vor der ersten). @type {"plus" | "minus" | null} */
let letzteArt = null;
/** Das erste Minus der Seite hat seine Mini-Einführung schon gehabt. */
let minusGezeigt = false;

/**
 * Vor einer Aufgabe: Die Kundschaft der letzten Aufgabe geht mit dem Korb, die neue kommt und stellt ihren Korb hin (bei Minus
 * voll). Beim ersten Minus der Seite erklärt eine Mini-Einführung, was „zu viel im Korb“ heißt. Ein Tipp kürzt ab. Erst danach
 * beginnt die Aufgabe (die Zeit läuft erst dann).
 * @param {any} a Aufgabe, die kommt
 */
async function bereiteBild(a) {
  stand.phase = "folge";
  neuerLauf();
  const wechsel = bildWechsel(letzteArt, a.op);
  const abmelden = beimTippen(() => ueberspringeAlles());
  try {
    if (a.op === "minus" && !minusGezeigt) {
      minusGezeigt = true;
      if (B.lage !== "leer") await kundeGeht();
      leereLaden();
      await miniEinfuehrungMinus();
      neuerLauf();
    }
    const kunde = kundeFuer(stand.nr + 1);
    const hatte = B.lage !== "leer";
    if (hatte) await kundeGeht();
    // Wechselt die Rechenart, legt die Kundschaft sichtbar einen vollen bzw. leeren Korb hin (Regeln §8, kein Wechsel ohne Bild).
    void wechsel;
    kundeEl.classList.add("draussen");
    legeAufgabe(a, kunde);
    versteckeNeue();
    await kundeKommt();
  } finally {
    abmelden();
  }
  letzteArt = a.op;
}

// =====================================================================================================
// EINFÜHRUNG im echten Spielbild (docs/spielbau.md §8, Idee §6)
// =====================================================================================================
// Eine kleine Geschichte: der Stand, die Hennen, neun Mulden, der Karton, das Regal; Kofi packt 12 vor; dann packt das Kind
// 15 selbst, Stück für Stück im Sonnenring. Nicht gebucht.

/** Sonnenring auf Dingen der Einführung (Fach, Korb, Zettel). @type {Element[]} */
let ringAuf = [];
/** @param {(Element | null)[]} els */
function ring(els) {
  for (const el of ringAuf) el.classList.remove("markiert");
  ringAuf = /** @type {Element[]} */ (els.filter(Boolean));
  for (const el of ringAuf) el.classList.add("markiert");
}

/**
 * Wartet, bis das Kind den Zug `art` macht; andere Züge tun nichts (das Stück gleitet zurück).
 * @param {import("./logik.js").ZugArt} art
 */
function einTipp(art) {
  return new Promise((ok) => {
    const nimmt = (/** @type {import("./logik.js").ZugArt} */ x, /** @type {() => void} */ tu) => {
      if (x !== art) return false;
      tu();
      eingabeZiel = null;
      ok(undefined);
      return true;
    };
    eingabeZiel = {
      lege(s) {
        const x = istKarton(s) ? "karton-rein" : "ei-rein";
        if (s.dataset.ort === "korb" || !nimmt(x, () => nachKorb(s))) zurueck(s);
      },
      raus(s) {
        nimmt(istKarton(s) ? "karton-raus" : "ei-raus", () => nachHause(s));
      },
      haken() {
        nimmt("haken", () => {});
      },
    };
  });
}

/**
 * Das Kind packt Zug für Zug im Sonnenring (Karton, Eier, Haken); andere Züge tun nichts. Jeder Zug ist ein Zug der
 * Einführung (E.kind, für den Prüfstand). Ohne `bisHaken` endet es, sobald nur noch der Haken fehlt.
 * @param {number} antwort @param {boolean} bisHaken
 */
async function kindPackt(antwort, bisHaken) {
  try {
    for (;;) {
      const art = naechsterZug(korbStand(), antwort);
      if (art === "haken" && !bisHaken) return;
      zeigeZug(art);
      await E.kind(zugVon(art), einTipp(art));
      if (art === "haken") return;
    }
  } finally {
    eingabeZiel = null;
    ohneMarkierung();
  }
}

/** Kofi packt vor: ein Stück gleitet in den Korb. @param {"karton" | "ei"} art */
async function kofiLegt(art) {
  const el = /** @type {Stueck | null} */ (stueckIm(art, "heim"));
  if (!el) return;
  kofi.haltung("zeigen", { ms: 160 });
  nachKorb(el);
  await warte(520);
  kofiRuhig();
}

/**
 * Das zehnte Ei rollt heran, und Kofi klappt die neun Eier der Ablage mit dem zehnten in einen Karton und stellt ihn ins Regal
 * (das Regal hat danach einen Karton mehr, die Ablage ist leer und füllt sich später nach, `fuelleNach`).
 */
async function kofiPacktZehn() {
  const nr = bildNr;
  const rem = remPx();
  // Das zehnte Ei rollt von rechts heran und bleibt über der Ablage liegen.
  const ei = neu("ls-objekt", { art: "ei", still: "" });
  ei.classList.add("flug");
  ei.style.height = "11rem";
  laden.append(ei);
  const a = mitte(ablageEl);
  const ex = a.r.right - 8 * rem;
  const ey = a.r.top - 2 * rem;
  await bewege(ei, [{ transform: `translate(${ex + 40 * rem}px, ${ey - 6 * rem}px) rotate(0deg)` }, { transform: `translate(${ex}px, ${ey}px) rotate(-300deg)` }], 700, { transform: `translate(${ex}px, ${ey}px) rotate(-300deg)` }, { easing: "ease-out" });
  if (nr !== bildNr) return ei.remove();
  // Kofi packt: das dritte Brett im Regal ist da, die Eier wandern hinein, der Karton klappt zu.
  kofi.haltung("zeigen", { ms: 160 });
  drittesBrett.hidden = false;
  const karton = stuecke.karton[KARTONS - 1];
  karton.style.visibility = "hidden";
  const ziel = mitte(karton);
  const eier = stuecke.ei.filter((s) => s.dataset.ort === "heim");
  const hin = (/** @type {HTMLElement} */ el, /** @type {number} */ von) => {
    const m = mitte(el);
    return bewege(el, [{ transform: "translate(0, 0) scale(1)", opacity: 1 }, { transform: `translate(${ziel.x - m.x}px, ${ziel.y - m.y}px) scale(0.35)`, opacity: 0.2 }], 380, { transform: "", opacity: "", visibility: "hidden" }, { easing: "ease-in", verzoegerung: von });
  };
  const em = mitte(ei);
  const eiWeg = bewege(ei, [{ transform: `translate(${ex}px, ${ey}px) rotate(-300deg) scale(1)`, opacity: 1 }, { transform: `translate(${ex + ziel.x - em.x}px, ${ey + ziel.y - em.y}px) rotate(-300deg) scale(0.35)`, opacity: 0.2 }], 380, {}, { easing: "ease-in" });
  await Promise.all([...eier.map((s, i) => { s.dataset.neu = "1"; return hin(s, i * 30); }), eiWeg]);
  ei.remove();
  if (nr !== bildNr) return;
  karton.style.visibility = "";
  klang.klack();
  await bewege(karton, [{ transform: "scale(0.4)" }, { transform: "scale(1.1)", offset: 0.65 }, { transform: "scale(1)" }], 300, { transform: "" });
  kofiRuhig();
}

/**
 * Die Einführung im echten Spielbild (docs/spielbau.md §8): eine kleine Geschichte. Der Sonnenring zeigt die Ablage
 * (Einer) und das Regal (Zehner). Kofi packt 12 für den Bären vor (ein Karton, zwei Eier, der Haken); die 15 für den Igel
 * packt das Kind selbst, Stück für Stück im Sonnenring. Danach: was zu viel ist, was bei einer anderen Zahl passiert, wie man
 * korrigiert, was man lernt, und der Übergang zur ersten Aufgabe. Weiter geht es nur mit dem Tipp des Kindes. Die Hilfe sagt
 * den Schritt noch einmal (rahmen/einfuehrung-lauf.js). Mit `r` gilt sie danach als gesehen, und die Rundenzeit beginnt.
 * Nicht gebucht.
 * @param {{ einfuehrungGesehen(): void, beginneZeit(): void }} [r]
 */
function einfuehrung(r) {
  const e = einleitung;
  const satz = E.satz;
  return E.spiele(async () => {
    try {
      neuerLauf();
      drittesBrett.hidden = true;
      const baer = /** @type {any} */ (aufgabeAus("plus:2+10"));
      legeAufgabe(baer, "baer");
      kundeEl.classList.add("draussen");
      await satz(e.stand);
      henneEl.dataset.da = "1";
      witzSpielen("henne");
      await satz(e.hennen);
      ring([ablageEl]);
      await satz(e.platz);
      ring([]);
      const packt = kofiPacktZehn();
      await satz(e.zehntes);
      await packt;
      await satz(e.karton);
      const nach = fuelleNach();
      ring([regalEl]);
      await satz(e.regal);
      await nach;
      ring([]);
      // Der Bär kommt mit dem Zettel 12; Kofi packt vor.
      await kundeKommt();
      await satz(e.baer);
      const k = kofiLegt("karton");
      await satz(e.legtKarton);
      await k;
      const e1 = kofiLegt("ei");
      await satz(e.zweiEier);
      await e1;
      await kofiLegt("ei");
      ring([fertigKnopf]);
      await satz(e.haken);
      ring([]);
      neuerLauf();
      await wirkungRichtig(baer, { freude: false });
      // Jetzt der Igel mit der 15: das Kind packt selbst.
      await kundeGeht();
      const igel = /** @type {any} */ (aufgabeAus("plus:5+10"));
      kundeEl.classList.add("draussen");
      legeAufgabe(igel, "igel");
      await kundeKommt();
      await satz(e.igel);
      const packen = kindPackt(igel.antwort, true);
      await satz(e.packst);
      await packen;
      neuerLauf();
      await wirkungRichtig(igel, { freude: false });
      await letzterSatz;
      // Was bei zu viel im Korb passiert, wie man korrigiert, was man lernt.
      ring([korbEl]);
      await satz(e.zuViel);
      ring([]);
      await satz(e.passtNicht);
      await satz(e.nochmal);
      // Übergang zur ersten Aufgabe: Der Igel geht mit dem Korb.
      const geht = kundeGeht();
      await satz(e.los);
      await geht;
    } finally {
      ueberspringeAlles();
      eingabeZiel = null;
      ring([]);
      ohneMarkierung();
      kundeEl.classList.remove("draussen");
      henneEl.style.transform = "";
    }
  }, r);
}

/**
 * Mini-Einführung beim ersten Minus der Seite (Idee §6): Der Storch bringt einen vollen Korb mit (13), „zu viel im Korb“; das
 * Kind tippt den Karton an, er geht zurück ins Regal, dann der Haken. Nicht gebucht.
 */
function miniEinfuehrungMinus() {
  const e = einleitungMinus;
  const satz = E.satz;
  return E.spiele(async () => {
    try {
      const m = /** @type {any} */ (aufgabeAus("minus:13-10"));
      kundeEl.classList.add("draussen");
      legeAufgabe(m, "storch");
      await kundeKommt();
      await satz(e.manchmal);
      await satz(e.storch);
      const tippt = kindPackt(m.antwort, true);
      await satz(e.tippKarton);
      await tippt;
      neuerLauf();
      await wirkungRichtig(m, { freude: false });
      await letzterSatz;
      await kundeGeht();
    } finally {
      ueberspringeAlles();
      eingabeZiel = null;
      ring([]);
      ohneMarkierung();
      kundeEl.classList.remove("draussen");
    }
  });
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
// In der Einführung ist der richtige Zug das Stück im Sonnenring (das Kind packt selbst), sonst wie in der Vorlage.
const stand = { phase: "laden", aufgabe: /** @type {string | null} */ (null), nr: 0, versuche: 0, hilfeStufe: 0, vorschau: true, lernstufe: /** @type {string | null} */ (null) };
/** @type {{ zuege: () => any[], richtigerZug: () => any, zeigeWieder: () => void } | null} */
let offeneAufgabe = null;
const ORTE = { hilfe: "#hilfe >>> ls-knopf", haus: "#leiste >>> a.haus", weiter: "#pause >>> ls-knopf.weiter" };
const WEITER = { art: "tippen", von: ORTE.weiter };
/** Die Einführung: Sätze, Hilfe und Zug für den Prüfstand (rahmen/einfuehrung-lauf.js). */
const E = einfuehrungsLauf({ ton: () => leiste.ton, text: () => blase.text, stand });
// Ohne Ton kürzt nur ein Tipp des Kindes die Lesezeit ab, nie die Einstellung (spielbau.md §8). Hilfe, Pause und
// Leiste nicht – die Hilfe sagt den Schritt noch einmal.
E.verbindeTippen(document, { ausser: [hilfe, pause, leiste] });
const einfuehrungsZug = () => E.zug;
meldePruefSchnittstelle({
  zustand: () => ({ ...stand }),
  zuege: () => (stand.phase === "aufgabe" ? offeneAufgabe?.zuege() ?? [] : stand.phase === "pause" ? [WEITER] : stand.phase === "einfuehrung" ? [einfuehrungsZug()].filter(Boolean) : []),
  richtigerZug: () => (stand.phase === "aufgabe" ? offeneAufgabe?.richtigerZug() ?? null : stand.phase === "pause" ? WEITER : stand.phase === "einfuehrung" ? einfuehrungsZug() : null),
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
/** @param {{ hinweis?: string | null, zeit?: { schluss: boolean, satz: string | null }, echteDinge?: { thema?: string, fach?: string, titel?: string, text?: string } | null }} [optionen] */
async function zeigePause({ hinweis = null, zeit = { schluss: false, satz: null }, echteDinge = null } = {}) {
  const feld = $("sachmoment");
  fuelleSachmoment(feld, leiste.ton && !zeit.satz);
  if (zeit.satz && leiste.ton) sprich(zeit.satz);
  const spiel = hinweis ? (ctx?.spiele?.spiele ?? []).find((/** @type {any} */ s) => s.id === hinweis) : null;
  if (spiel) {
    const a = document.createElement("a");
    a.className = "hinweis";
    a.href = spiel.datei;
    a.tabIndex = 0; // WebKit (Safari, macOS-Vorgabe) erreicht Links mit Tab nur mit tabindex
    a.innerHTML = `<img src="${esc(new URL(spiel.symbol, new URL("../../", import.meta.url)).href)}" alt=""><span>${esc(spiel.titel)}</span>`;
    feld.append(a);
  }
  stand.phase = "pause";
  await pause.zeige({ ...zeit, echteDinge }); // „Alle Spiele“ navigiert selbst (speichert vorher), „Weiter“ löst auf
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
      return key ? { ziel: { key }, auch: [], stufe: "kopf" } : null;
    },
    melde() { return null; },
    async ende() { return { hinweisSpiel: null }; },
  };
}

/** Name eines Themas des Lernplans (für die Leiste, wenn eine Aufgabe eines anderen Themas kommt). @param {string | undefined} id */
const themaName = (id) => (id ? ctx?.plan?.themen?.find((/** @type {any} */ t) => t.id === id)?.name ?? null : null);

/** Die Einführung lief schon (sie kommt bei jedem Start einmal, danach über „Anleitung“). */
let einfuehrungGespielt = false;

// „Anleitung“: die Einführung im Spielbild jederzeit wieder (während einer Aufgabe); danach steht die Aufgabe wieder da.
$("anleitung")?.addEventListener("click", async () => {
  if (stand.phase !== "aufgabe" || E.laeuft || !B.a) return;
  const merke = offeneAufgabe;
  await einfuehrung();
  merke?.zeigeWieder();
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

  // Das Spiel beginnt mit der Einführung im echten Spielbild (bei jedem Start; in der Vorschau nur mit ?einfuehrung).
  const erste = aufgabeAus(aufgabe?.ziel?.key);
  if (!einfuehrungGespielt && erste && (!vorschau || params.has("einfuehrung"))) {
    einfuehrungGespielt = true;
    await einfuehrung(r);
    letzteArt = null;
    leereLaden();
    minusGezeigt = false;
  }
  $("anleitung")?.removeAttribute("hidden");

  while (aufgabe) {
    raeumeAuf();
    const a = aufgabeAus(aufgabe.ziel.key);
    if (a) {
      // Die Leiste nennt das Thema der Aufgabe (zehn-plus oder minus-zehner).
      leiste.setAttribute("thema", themaName(aufgabe.ziel.thema) ?? r.thema);
      await bereiteBild(a);
    }
    const e = await spieleAufgabe(aufgabe);
    const ergebnis = { key: e.key, ok: e.versuche === 0, hilfe: e.hilfe, ms: e.ms };
    r.melde(e.key, ergebnis);
    document.dispatchEvent(new CustomEvent("ls-ergebnis", { detail: ergebnis })); // für die Browser-Prüfung
    await warteFolge();
    aufgabe = naechste();
  }

  raeumeAuf();
  await letzterSatz;
  const { hinweisSpiel } = await r.ende();
  await zeigePause({ hinweis: hinweisSpiel, zeit: vorschau ? undefined : await amRundenende(), echteDinge: r.echteDinge });
  letzteArt = null;
  leereLaden();
  return spieleRunde(vorschau);
}

// --- Start ---------------------------------------------------------------------------------------
async function start() {
  await leiste.bereit(); // Ton-Einstellung geladen
  if (params.has("eltern")) return elternansicht();
  const c = await ladeCtx().catch(() => null);
  const nichtEingetragen = c !== null && !eingetragen(c);
  if (nichtEingetragen) protokoll(`${SPIEL_ID}: nicht in spiele.json – Vorschau, schreibt nicht`);
  const vorschau = ["pause", "hinweis", "eltern", "einfuehrung"].some((p) => params.has(p)) || PRUEF_STUFE !== null || !c || nichtEingetragen;
  stand.vorschau = vorschau;
  if (!(await starteSpielzeit({ zaehlen: !vorschau }))) return;
  await new Promise((ok) => requestAnimationFrame(() => ok(undefined)));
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
