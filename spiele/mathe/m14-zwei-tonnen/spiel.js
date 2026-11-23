// M14 Zauberhände (Idee: docs/spiele/mathe/m14-zwei-tonnen.md). Lena übt einen Zaubertrick: Sie wirft den Perlenstab n hoch, er
// teilt sich in der Luft, sie fängt die zwei Teile. Den einen Teil legt sie offen unter den ganzen Stab, der andere steckt in
// ihrer Faust (die Faust ist Lenas eigene Hand, am ausgestreckten Arm). Das Kind tippt in der Perlentreppe (Stäbe 1 bis 9) den Stab, der in der Faust steckt (Stufe kopf: die Ziffer).
// Der getippte Stab fliegt in Lenas Faust; Lena öffnet die Hand, und genau dieser Stab gleitet aus ihr neben den offenen Teil und
// rastet ein. Passt er, wirft Lena beide Teile hoch, und sie landen als Zeile „7 = 3 + 4“ in der geordneten Liste. Passt er nicht,
// steht er über oder lässt eine Lücke und geht zurück in ihre Faust.
//
// Aufbau wie die Spielvorlage (spiele/vorlage/spiel.js, dort die Schritte zum eigenen Spiel):
//   SPIELWELT  Kennung, Aufgabenarten, Sätze des Erzählers, Klänge
//   BÜHNE      Zimmer, Lena, Stab, Treppe, Faust, Liste, Wurf und Wirkungen
//   AUFGABE    eine Aufgabe darstellen, prüfen (die Treppe urteilt), Hilfe-Stufen
//   EINFÜHRUNG im echten Spielbild (docs/spielbau.md §8): Lena macht es vor, das Kind tippt den Stab 4
//   RAHMEN     aus der Vorlage; die Lernsteuerung bestimmt die Länge der Runde
//
// Vorschau-Parameter wie in der Vorlage (?pause, ?hinweis, ?eltern, ?einfuehrung, ?gekonnt, ?thema=, ?pruefen, ?stufe=).

import "../../rahmen/leiste.js";
import "../../rahmen/blase.js";
import "../../rahmen/hilfe.js";
import "../../rahmen/pause.js";
import "../../rahmen/gekonnt.js";
import "../../rahmen/knopf.js";
import "../../rahmen/tastatur.js";
import "../../rahmen/perlenstab.js";
import * as Runde from "../../runde/runde.js";
import "./runde.js";
import { meldePruefSchnittstelle, selektor, testbetrieb } from "../../rahmen/pruefen.js";
import { einfuehrungsLauf } from "../../rahmen/einfuehrung-lauf.js";
import { laenge } from "../../rahmen/perlen-geometrie.js";
import { sperreTouch, protokoll, esc } from "../../lernspiel.js";
import { runde, einmal } from "../../lernsteuerung.js";
import { starteSpielzeit, amRundenende, sage } from "../../rahmen/spielzeit.js";
import { zimmerSvg } from "./zimmer.js";
import { zerlegungAus, zeilen, fuge, laengeNebeneinander, wirkung, listeVoll, TREPPE } from "./logik.js";

sperreTouch();

const $ = (/** @type {string} */ id) => /** @type {any} */ (document.getElementById(id));
const leiste = $("leiste");
const blase = $("blase");
const hilfe = $("hilfe");
const pause = $("pause");
const gekonntEl = $("gekonnt");
const welt = $("welt");
const matteEl = $("matte");
const zeile1El = $("zeile1");
const zeile2El = $("zeile2");
const faustEl = $("faust");
const treppeEl = $("treppe");
const eingabeEl = $("eingabe");
const schild = $("schild");
const tastatur = $("tastatur");
const listeEl = $("liste");
const figurenEl = $("figuren");
const lenaEl = $("lena");
const lenaKoerper = $("lena-koerper");

// =====================================================================================================
// SPIELWELT
// =====================================================================================================

/** Kennung des Spiels: steht einmal in der HTML-Datei an <ls-leiste spiel>. */
const SPIEL_ID = leiste.getAttribute("spiel");

/** Aufgabenarten (gilt nur, solange das Spiel nicht in spiele.json steht; dort steht dasselbe). */
const ARTEN = [{ art: "zerlegung", zahlen: [2, 10], stufen: ["material", "vorstellung", "kopf"] }];

/** Längstens so lange wartet die Folge auf das Ende der Wirkung (Regeln §1: etwa 2,5 s, höchstens 3 s). */
const FOLGE_MAX_MS = 2600;
const NACH_WIRKUNG_MS = 150;
/** So kurz nach dem Bild einer Aufgabe zählt ein Tipp noch nicht als Antwort (ein Nachzügler des vorigen Tipps). */
const NACH_BILD_MS = 250;
/** Der Wechsel (Tuch über den Stab, Tastatur statt Treppe) dauert so lange; ein Tipp kürzt ab. */
const WECHSEL_MS = 1000;
/** So lange wartet die Pause längstens auf die letzten Sätze. */
const SATZ_WARTE_MS = 9000;
/** So viele Aufgaben bis zum nächsten Witz (etwa jede fünfte, nie bei daneben). */
const WITZ_ALLE = 5;

/** Nur Vorschau: Aufgaben, falls die Lernsteuerung nichts liefert. */
const VORSCHAU = { thema: "Zahlen zerlegen", aufgaben: ["zerl:7:3+4", "zerl:7:5+2", "zerl:7:1+6", "zerl:7:2+5"] };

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
let satzEnde = -Infinity;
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
const sagt = (text, { zeigen = false, verwerfbar = false } = {}) => (text ? spricht(() => blase.sage(text, { zeigen }), verwerfbar) : Promise.resolve("still"));

/** Der Erzähler (docs/stimme.md): beschreibt, was zu sehen ist, nie ein Urteil (grundsaetze.md 3.2). Aufgabe, Rundenanfang, Richtig: kein Satz. */
const erzaehler = {
  /** Nach Fehlversuch oder Hilfe, wenn es passt: „7 = 3 + 4“. @param {number} n @param {number} a */
  richtig: (n, a) => sagt(TEXTE?.richtig?.[`${n}:${a}`], { verwerfbar: true }),
  /** Nach einem Fehlversuch ein klarer Auftrag (Christian, 2026-11-16); fällt nach einem Tipp weg. */
  nochmal: () => spricht(() => blase.sage("Versuch es noch einmal."), true),
  /** Hilfe 1 auf vorstellung und kopf: Lena hebt das Tuch, die Perlen und die Lücke liegen frei. */
  probe: () => spricht(() => blase.sage("Lena hebt das Tuch.", { zeigen: true })),
  /** Hilfe 1 auf material: die freien Perlen des ganzen Stabs glühen. */
  probeFrei: () => spricht(() => blase.sage("Diese Perlen sind noch frei.", { zeigen: true })),
  /** Hilfe 2: der Stab im Sonnenring; das Kind tippt selbst. */
  loesung: () => spricht(() => blase.sage("Dieser Stab füllt die Lücke.", { zeigen: true })),
  gehtNicht: () => blase.sage("Das Spiel geht gerade nicht."),
};

/**
 * Die Sätze der Einführung (docs/spielbau.md §8, Christian 2026-11-16: in Ruhe, als kleine Geschichte). Jeder steht als feste
 * Zeichenkette in blase.sage (für `npm run audio`); jeder Schritt wartet, bis der Satz zu Ende ist.
 */
const einleitung = {
  zaubertrick: (/** @type {any} */ o) => spricht(() => blase.sage("Lena übt einen Zaubertrick.", o)),
  wirft: (/** @type {any} */ o) => spricht(() => blase.sage("Sie wirft den Fünferstab hoch.", o)),
  teilt: (/** @type {any} */ o) => spricht(() => blase.sage("In der Luft teilt er sich.", o)),
  faengt: (/** @type {any} */ o) => spricht(() => blase.sage("Lena fängt beide Teile.", o)),
  steckt: (/** @type {any} */ o) => spricht(() => blase.sage("Was steckt in Lenas Faust?", o)),
  lenaTippt: (/** @type {any} */ o) => spricht(() => blase.sage("Lena tippt auf diesen Stab.", o)),
  passt: (/** @type {any} */ o) => spricht(() => blase.sage("Er passt genau in die Lücke.", o)),
  gleich: (/** @type {any} */ o) => spricht(() => blase.sage("Fünf gleich zwei plus drei.", o)),
  zeile: (/** @type {any} */ o) => spricht(() => blase.sage("Die Zeile kommt in die Liste.", o)),
  jetztDu: (/** @type {any} */ o) => spricht(() => blase.sage("Jetzt du. Tippe auf diesen Stab.", o)),
  siehst: (/** @type {any} */ o) => spricht(() => blase.sage("Passt er nicht, siehst du es gleich.", o)),
  nochmal: (/** @type {any} */ o) => spricht(() => blase.sage("Dann probierst du es einfach noch einmal.", o)),
  lernen: (/** @type {any} */ o) => spricht(() => blase.sage("So lernst du, wie Zahlen sich teilen.", o)),
  los: (/** @type {any} */ o) => spricht(() => blase.sage("Jetzt geht es los.", o)),
  // Wechsel zur Tastatur (Stufe kopf), beim ersten Mal je Start: nur das Neue, mit einem Beispiel zum Mittippen.
  regal: (/** @type {any} */ o) => spricht(() => blase.sage("Lena schiebt die Treppe ins Regal.", o)),
  tippstZahl: (/** @type {any} */ o) => spricht(() => blase.sage("Jetzt tippst du die Zahl.", o)),
  tippeVier: (/** @type {any} */ o) => spricht(() => blase.sage("Tippe die Vier.", o)),
};

/** Elternansicht (?eltern): beschreibend, von Stärken aus, kein Vergleich (3.3). @param {HTMLElement} feld */
function fuelleEltern(feld) {
  feld.innerHTML = `<p>Lena wirft einen Perlenstab hoch, er teilt sich, und sie fängt die zwei Teile. Ein Teil liegt offen unter dem
    ganzen Stab, der andere steckt in ihrer Faust. Ihr Kind tippt in der Perlentreppe den Stab, der in der Faust steckt. Passt er, steht
    die Zerlegung als Zeile in der geordneten Liste; passt er nicht, steht er über oder lässt eine Lücke. Wer die Partnerzahl kennt,
    tippt sofort; wer nur rät, sieht es am Stab. Später liegt ein Tuch über dem ganzen Stab, zuletzt tippt es die Ziffer.</p>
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
const klang = {
  /** Wurf: ein kurzes, aufsteigendes „Wusch“. */
  wusch: () => ton(260, { dauer: 0.34, typ: "sine", laut: 0.05, gleiten: 2.6 }),
  /** Der Stab teilt sich. */
  teilt: () => ton(880, { dauer: 0.08, typ: "sine", laut: 0.05, gleiten: 0.7 }),
  /** Der Teil rastet ein. */
  klick: () => ton(1040, { dauer: 0.045, typ: "sine", laut: 0.05 }),
  /** Fangen: Klimperton, die Tonhöhe folgt der Zahl. @param {number} n */
  klimper: (n) => {
    const f = 523 * 2 ** (n / 12);
    ton(f, { dauer: 0.22, typ: "sine", laut: 0.06 });
    ton(f * 1.5, { dauer: 0.26, typ: "sine", laut: 0.04, spaeter: 0.07 });
  },
  /** Die Zeile kommt in die Liste. */
  plopp: () => ton(620, { dauer: 0.1, typ: "sine", laut: 0.09, gleiten: 0.55 }),
  /** Daneben: weiches Boing. */
  boing: () => ton(196, { dauer: 0.38, typ: "sine", laut: 0.06, gleiten: 1.5 }),
};

// =====================================================================================================
// BÜHNE
// =====================================================================================================

const wenigBewegung = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const remPx = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 10;
/** @param {number} a @param {number} b */
const zufall = (a, b) => a + Math.random() * (b - a);

/** Laufende Wirkungen und Wartezeiten; Tippen und die nächste Aufgabe springen ans Ende. @type {(() => void)[]} */
let laufend = [];
function ueberspringeAlles() {
  while (laufend.length) {
    const l = laufend;
    laufend = [];
    for (const f of l) f();
  }
  lena.halt();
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

// --- Zimmer und Lena ---------------------------------------------------------------------------------
welt.insertAdjacentHTML("afterbegin", zimmerSvg());
lenaKoerper.innerHTML = Runde.zeichne("lena", { haltung: "stehen", blick: "rechts" });
const lena = Runde.steuere(lenaKoerper.querySelector("svg"), { tempo: 0.85 });
// Lena hält die Faust selbst am ausgestreckten Arm; eine Markierung an ihrer Hand sagt dem Spiel, wo die Hand im Bild liegt.
lena.zubehoer.an("hand-marke");
lena.haltung("halten", { ms: 0 });
/** Lenas Hand im Fenster (Mitte); fehlt die Markierung, steht sie rechts vor Lena. */
function handMitte() {
  const m = lenaKoerper.querySelector("[data-marke]");
  const r = (m ?? lenaEl).getBoundingClientRect();
  return m ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: r.right, y: r.top + r.height * 0.6 };
}
/** Der Ring (Sonnenring, Ziel der Flüge) bleibt an Lenas Hand, auch wenn sie sich bewegt. */
const faustVorn = faustEl.parentElement;
(function folgeHand() {
  const h = handMitte();
  const o = faustVorn?.getBoundingClientRect();
  if (o) faustEl.style.transform = `translate(${h.x - o.left}px, ${h.y - o.top}px)`;
  requestAnimationFrame(folgeHand);
})();
/** Die Hand ist eine Faust (Standard) oder offen; „stil“ wählt die Miene dazu. @param {"halten" | "halten-offen" | "halten-fragen" | "halten-staunen"} [id] @param {number} [ms] */
const haltung = (id = "halten", ms = 200) => {
  faustEl.dataset.zustand = id === "halten" ? "zu" : "offen";
  return lena.haltung(id, { ms });
};

// --- Treppe, Szene, Liste -------------------------------------------------------------------------------

/** Bedienung der Treppe: ein Tipp auf einen Stab legt fest. Setzt die Aufgabe (oder die Einführung). @type {((k: number) => void) | null} */
let beiStab = null;
/** Die Treppe 1 bis 9 steht immer da (geordnet, verrät nichts). @type {HTMLButtonElement[]} */
const treppe = Array.from({ length: TREPPE }, (_, i) => {
  const k = i + 1;
  const b = document.createElement("button");
  b.type = "button";
  b.id = `stab-${k}`;
  b.tabIndex = 0; // WebKit (Safari, macOS-Vorgabe) erreicht Knöpfe nur mit tabindex
  b.setAttribute("aria-label", `Perlenstab ${k}`);
  b.innerHTML = `<ls-perlenstab wert="${k}" ausrichtung="senkrecht"></ls-perlenstab>`;
  b.addEventListener("click", () => beiStab?.(k));
  treppeEl.append(b);
  return b;
});

/**
 * Die Szene der aktuellen Aufgabe: n = a + b, a liegt offen, b steckt in der Faust.
 * @type {{ nr: number, n: number, a: number, b: number, stufe: string, wurfFertig: boolean, wurfKlon: HTMLElement | null, teile: HTMLElement[], teilPos: { x: number, y: number }[] }}
 */
const szene = { nr: 0, n: 0, a: 0, b: 0, stufe: "material", wurfFertig: true, wurfKlon: null, teile: [], teilPos: [] };
/** Nummer der Wirkung; wer nach einem await eine andere Nummer sieht, legt nichts mehr hin. */
let wirkungNr = 0;

const ganzEl = () => /** @type {HTMLElement | null} */ (zeile1El.querySelector("ls-perlenstab"));
const teilEl = () => /** @type {HTMLElement | null} */ (zeile2El.querySelector("ls-perlenstab"));
const lueckeEl = () => /** @type {HTMLElement} */ (zeile2El.querySelector(".luecke"));
const kanteEl = () => /** @type {HTMLElement} */ (zeile2El.querySelector(".kante"));

/** Die Zeilen der Liste, die stehen (links a); sie gehören zur Zahl listeN. */
const gefunden = new Set();
let listeN = 0;

/**
 * Baut die Liste für n: n − 1 blasse Zeilen, geordnet von 1 + (n − 1) bis (n − 1) + 1, jede mit den zwei Teilstäben und der
 * Gleichung (erst sichtbar, wenn sie gefunden ist). Eine andere Zahl wischt die Liste leer.
 * @param {number} n
 */
function baueListe(n) {
  if (listeN === n) return;
  const wischen = listeN !== 0;
  listeN = n;
  gefunden.clear();
  listeEl.replaceChildren(...zeilen(n).map((a) => {
    const z = document.createElement("div");
    z.className = "zl";
    z.dataset.a = String(a);
    z.setAttribute("role", "listitem");
    z.setAttribute("aria-hidden", "true");
    z.innerHTML = `<span class="gl">${n} = ${a} + ${n - a}</span><span class="sp"><ls-perlenstab wert="${a}"></ls-perlenstab><ls-perlenstab wert="${n - a}"></ls-perlenstab></span>`;
    return z;
  }));
  if (wischen) anim(listeEl, [{ opacity: 0, transform: "translateY(1.6rem)" }, { opacity: 1, transform: "none" }], { duration: 450, easing: "ease-out", fill: "none" });
}
/** Neue Runde: die Liste ist leer. */
function leereListe() {
  listeN = 0;
  gefunden.clear();
  listeEl.replaceChildren();
}
/** @param {number} a */
const zeileVon = (a) => /** @type {HTMLElement | null} */ (listeEl.querySelector(`.zl[data-a="${a}"]`));
/** Die Zeile steht in der Liste. @param {number} a */
function zeigeZeile(a) {
  const z = zeileVon(a);
  if (!z) return;
  z.classList.add("voll");
  z.removeAttribute("aria-hidden");
  gefunden.add(a);
}

// --- Maße und Flugteile --------------------------------------------------------------------------------
/** @param {number} rem */
const px = (rem) => rem * remPx();
/** Mitte und Maße eines Elements im Fenster. @param {Element} el */
function mitteVon(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, links: r.left, rechts: r.right, oben: r.top };
}
/** Dicke des ganzen Stabs in Pixeln und der Perlendurchmesser d dort. */
const stabPx = () => ganzEl()?.getBoundingClientRect().height || px(7);
const dPx = () => stabPx() / 1.4;
/** Mitte der Faust (dort steckt der Teil b und kommen die Würfe her). */
const faustMitte = () => handMitte();
/** Die Perlen des ganzen Stabs: linker Rand und Länge im Fenster (das Tuch beginnt an derselben Stelle wie die erste Perle). */
function perlenLage() {
  const g = /** @type {HTMLElement} */ (ganzEl());
  const r = g.getBoundingClientRect();
  const d = dPx();
  const feld = g.hasAttribute("verdeckt") ? 0 : 1.75 * d;
  return { links: r.left + feld, laenge: laenge(szene.n) * d, y: r.top + r.height / 2 };
}

/**
 * Ein fliegender Stab im Figuren-Layer (waagrecht, Dicke = die des ganzen Stabs, oder `hoehe`).
 * @param {number} wert @param {{ verdeckt?: boolean, hoehe?: number }} [o]
 */
function flugStab(wert, { verdeckt = false, hoehe } = {}) {
  const el = document.createElement("div");
  el.className = "flug";
  const s = document.createElement("ls-perlenstab");
  s.setAttribute("wert", String(wert));
  if (verdeckt) {
    s.setAttribute("verdeckt", "");
    s.setAttribute("ohne-marke", "");
  }
  const h = hoehe ?? stabPx();
  s.style.height = `${h}px`;
  el.append(s);
  figurenEl.append(el);
  const r = s.getBoundingClientRect();
  el.style.width = `${r.width}px`;
  el.style.height = `${h}px`;
  el.style.transform = "translate(-200vw, 0)";
  return el;
}
/** Eine leuchtende Kugel (der versteckte Teil in der Luft, wenn man ihn nicht sehen soll). */
function flugKugel() {
  const el = document.createElement("div");
  el.className = "flug kugel";
  figurenEl.append(el);
  el.style.width = "5rem";
  el.style.height = "5rem";
  el.style.transform = "translate(-200vw, 0)";
  return el;
}
/** Transform für ein Flugteil mit der Mitte p. @param {HTMLElement} el @param {{ x: number, y: number }} p @param {number} [rot] @param {number} [s] */
const lage = (el, p, rot = 0, s = 1) => `translate(${p.x - el.offsetWidth / 2}px, ${p.y - el.offsetHeight / 2}px) rotate(${rot}deg) scale(${s})`;

/**
 * Ein Flug im Bogen von `von` nach `nach` (Mitten im Fenster).
 * @param {HTMLElement} el @param {{ x: number, y: number }} von @param {{ x: number, y: number }} nach
 * @param {{ ms?: number, hoch?: number, s0?: number, s1?: number, r0?: number, r1?: number, verzoeger?: number, easing?: string, opacity1?: number }} [o]
 */
function bogen(el, von, nach, { ms = 500, hoch = px(8), s0 = 1, s1 = 1, r0 = 0, r1 = 0, verzoeger = 0, easing = "ease-in-out", opacity1 = 1 } = {}) {
  el.style.transform = lage(el, von, r0, s0);
  const mitte = { x: (von.x + nach.x) / 2, y: Math.min(von.y, nach.y) - hoch };
  return anim(el, [
    { transform: lage(el, von, r0, s0), opacity: 1 },
    { transform: lage(el, mitte, (r0 + r1) / 2, (s0 + s1) / 2), opacity: 1, offset: 0.5 },
    { transform: lage(el, nach, r1, s1), opacity: opacity1 },
  ], { duration: ms, delay: verzoeger, easing, fill: "both" });
}

// --- Szene aufbauen -------------------------------------------------------------------------------------

/** Räumt alle fliegenden Teile weg. */
function raeumeFluege() {
  figurenEl.replaceChildren();
  szene.wurfKlon = null;
  szene.teile = [];
}

/**
 * Baut Stab, Teil, Lücke und Liste für n = a + b. Mit `wurf` sind ganzer Stab, Teil und Lücke noch nicht da (Lena wirft
 * gleich); ohne stehen sie sofort.
 * @param {number} n @param {number} a @param {number} b @param {string} stufe @param {boolean} [wurf]
 */
function baueSzene(n, a, b, stufe, wurf = true) {
  szene.nr++;
  wirkungNr++;
  ueberspringeAlles();
  raeumeFluege();
  Object.assign(szene, { n, a, b, stufe, wurfFertig: !wurf });
  const verdeckt = stufe !== "material";
  matteEl.dataset.stufe = stufe === "kopf" ? "kopf" : "material";
  zeile1El.innerHTML = `<ls-perlenstab wert="${n}" ziffer${verdeckt ? " verdeckt ohne-marke" : ""}${wurf ? ' class="unsichtbar"' : ""}></ls-perlenstab>`;
  zeile2El.innerHTML = `<ls-perlenstab wert="${a}"${wurf ? ' class="unsichtbar"' : ""}></ls-perlenstab><span class="luecke" hidden></span><span class="kante" hidden></span>`;
  const l = lueckeEl();
  l.style.setProperty("--lb", String(laenge(b)));
  l.style.setProperty("--fuge", String(fuge(a, b)));
  l.hidden = verdeckt || wurf;
  baueListe(n);
  for (const t of treppe) t.classList.remove("weg", "markiert");
  faustEl.classList.remove("markiert");
  haltung("halten", 200);
  setzeSchild("");
  tastatur.markiere(null);
}

/** Der Endzustand des Wurfs: ganzer Stab, Teil und Lücke stehen da, die Faust ist zu, alle Flugteile sind weg. */
function zeigeEndzustand() {
  szene.wurfFertig = true;
  raeumeFluege();
  ganzEl()?.classList.remove("unsichtbar");
  teilEl()?.classList.remove("unsichtbar");
  const l = zeile2El.querySelector(".luecke");
  if (l) /** @type {HTMLElement} */ (l).hidden = szene.stufe !== "material";
}
/** Beendet einen laufenden Wurf sofort (ein Tipp, die Hilfe): alles steht, nichts läuft mehr nach. */
function beendeWurf() {
  if (szene.wurfFertig) return;
  szene.wurfFertig = true;
  ueberspringeAlles();
  zeigeEndzustand();
}

/** @param {string} text */
function setzeSchild(text) {
  schild.textContent = text;
  if (text) {
    schild.classList.remove("sinkt");
    void schild.offsetWidth;
    schild.classList.add("sinkt");
  }
}

// --- Der Wurf: Lena wirft den Stab hoch, er teilt sich, sie fängt die Teile (etwa 1,3 s) -------------------------
const wurfOk = (/** @type {number} */ nr) => nr === szene.nr && !szene.wurfFertig;
/** Der Stab ist in der Luft kleiner (er steigt weit hoch und bleibt in der freien Wand über Lenas Kopf). */
const SK = 0.55;
/**
 * Der höchste Punkt: in der leeren Wand über Lenas Kopf, unter der Kopfleiste, rechts vom Regal (das Regal reicht bis 34 rem).
 * Die Mitte liegt über Lena, bei langen Stäben so weit rechts, dass sie nicht auf dem Regal liegen.
 */
const apexPunkt = () => {
  const r = lenaEl.getBoundingClientRect();
  const halb = (laenge(szene.n) * dPx() * SK) / 2;
  return { x: Math.max(r.left + r.width * 0.5, px(34.5) + halb), y: px(21.5) };
};

/** Stufe 1: der Stab fliegt aus Lenas Hand hoch. @param {number} nr */
async function wurfHoch(nr) {
  if (!wurfOk(nr)) return;
  const klon = flugStab(szene.n, { verdeckt: szene.stufe !== "material" });
  szene.wurfKlon = klon;
  klang.wusch();
  const hand = faustMitte();
  lena.bewegung("werfen");
  await bogen(klon, hand, apexPunkt(), { ms: 520, hoch: px(3), s0: 0.3, s1: SK, r0: -50, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" });
}

/** Stufe 2: in der Luft teilt er sich in a und b (b als Stab, auf vorstellung und kopf als Kugel: nichts zu zählen). @param {number} nr */
async function wurfTeilen(nr) {
  if (!wurfOk(nr)) return;
  const { n, a, b } = szene;
  const d = dPx();
  const apex = apexPunkt();
  const links = apex.x - (laenge(n) * d * SK) / 2;
  szene.wurfKlon?.remove();
  szene.wurfKlon = null;
  const A = flugStab(a);
  const B = szene.stufe === "material" ? flugStab(b) : flugKugel();
  const ax = links + (laenge(a) * d * SK) / 2;
  const bx = links + (laenge(a) + fuge(a, b) + laenge(b) / 2) * d * SK;
  szene.teile = [A, B];
  const rand = px(1.0);
  szene.teilPos = [{ x: ax - rand, y: apex.y - px(1) }, { x: bx + rand, y: apex.y - px(1) }];
  klang.teilt();
  await Promise.all([
    anim(A, [{ transform: lage(A, { x: ax, y: apex.y }, 0, SK) }, { transform: lage(A, { x: ax - rand, y: apex.y - px(1) }, -4, SK) }], { duration: 220, easing: "ease-out", fill: "both" }),
    anim(B, [{ transform: lage(B, { x: bx, y: apex.y }, 0, SK) }, { transform: lage(B, { x: bx + rand, y: apex.y - px(1) }, 4, SK) }], { duration: 220, easing: "ease-out", fill: "both" }),
  ]);
}

/** Stufe 3: Lena fängt: a legt sie offen unter den ganzen Stab, b verschwindet in der Faust (sie ist zu). @param {number} nr */
async function wurfFangen(nr) {
  if (!wurfOk(nr)) return;
  const [A, B] = szene.teile;
  if (!A || !B) return;
  const ganz = ganzEl();
  ganz?.classList.remove("unsichtbar");
  if (ganz) anim(ganz, [{ opacity: 0, transform: "scale(0.94)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "ease-out", fill: "none" });
  const ziel = mitteVon(/** @type {HTMLElement} */ (teilEl()));
  const faust = faustMitte();
  const [vonA, vonB] = szene.teilPos;
  const pa = bogen(A, vonA, { x: ziel.x, y: ziel.y }, { ms: 560, hoch: px(3), s0: SK, r0: -4, easing: "cubic-bezier(0.3, 0.8, 0.4, 1)" });
  const pb = bogen(B, vonB, faust, { r0: 4, ms: 560, hoch: px(5), s0: SK, s1: 0.3, r1: -50, easing: "cubic-bezier(0.3, 0.8, 0.4, 1)" });
  await Promise.all([pa, pb]);
  if (!wurfOk(nr)) return;
  klang.klick();
  klang.klimper(szene.n);
  zeigeEndzustand();
  lena.bewegung("fangen");
}

/** Der ganze Wurf: hoch, teilen, fangen. @param {number} nr */
async function wurf(nr) {
  await wurfHoch(nr);
  await wurfTeilen(nr);
  await wurfFangen(nr);
}

// --- Wirkungen --------------------------------------------------------------------------------------------

/** Die Wirkung der letzten Lösung (die Folge wartet darauf). @type {Promise<any>} */
let wirkungFertig = Promise.resolve();

/** Beginnt eine neue Wirkung: die alte endet sofort. */
function neueWirkung() {
  wirkungNr++;
  ueberspringeAlles();
  return wirkungNr;
}

/**
 * Woher kommt der getippte Stab t? Aus der Treppe (senkrecht, kleiner) oder, auf der Stufe kopf, aus Lenas Faust.
 * @param {number} t @param {boolean} kopf
 */
function quelle(t, kopf) {
  if (kopf) return { p: faustMitte(), rot: -50, s: 0.45 };
  const b = treppe[t - 1];
  const r = mitteVon(b.querySelector("ls-perlenstab") ?? b);
  return { p: { x: r.x, y: r.y }, rot: 90, s: Math.max(0.3, (r.w || px(4.6)) / stabPx()) };
}

/**
 * Ein Flug über mehrere Stationen (Mitte im Fenster); `at` ist der Zeitanteil der Station (erste 0, letzte 1).
 * @param {HTMLElement} el @param {{ p: { x: number, y: number }, rot?: number, s?: number, at: number, opacity?: number, easing?: string }[]} st @param {number} ms
 */
function flug(el, st, ms) {
  el.style.transform = lage(el, st[0].p, st[0].rot ?? 0, st[0].s ?? 1);
  return anim(el, st.map((x) => ({ transform: lage(el, x.p, x.rot ?? 0, x.s ?? 1), opacity: x.opacity ?? 1, offset: x.at, easing: x.easing ?? "ease-in-out" })), { duration: ms, fill: "both" });
}
/** Die Größe, in der ein Stab in Lenas Hand steckt. */
const IN_HAND = 0.3;

/**
 * Der getippte Stab t und Lenas Faust sind ein Ding (§8): er fliegt aus der Treppe in Lenas Faust (auf der Stufe kopf kommt er
 * schon aus ihr), die Hand geht auf, und genau dieser Stab gleitet aus ihr neben den Teil a und rastet ein (kurzes Überschwingen).
 * @param {number} t @param {boolean} kopf
 * @returns {{ klon: HTMLElement, ziel: { x: number, y: number }, fertig: Promise<any> }}
 */
function legeStab(t, kopf) {
  const { a } = szene;
  const nr = wirkungNr;
  const teil = mitteVon(/** @type {HTMLElement} */ (teilEl()));
  const d = dPx();
  const klon = flugStab(t);
  const links = teil.rechts + fuge(a, t) * d;
  const ziel = { x: links + (laenge(t) * d) / 2, y: teil.y };
  const q = quelle(t, kopf);
  const hand = faustMitte();
  if (!kopf) treppe[t - 1].classList.add("weg");
  klang.klick();
  const raus = { p: ziel, at: 1, easing: "cubic-bezier(0.3, 1.35, 0.5, 1)" };
  const handAuf = () => { if (nr === wirkungNr) haltung("halten-offen", 140); };
  let fertig;
  if (kopf) {
    handAuf();
    fertig = flug(klon, [{ p: hand, s: IN_HAND, rot: -50, at: 0 }, { ...raus, rot: 0 }], 340);
  } else {
    const MS = 540;
    const AN = 0.42;
    warte(MS * AN).then(handAuf);
    fertig = flug(klon, [{ p: q.p, s: q.s, rot: q.rot, at: 0, easing: "ease-in" }, { p: hand, s: IN_HAND, rot: -50, at: AN, easing: "ease-out" }, { ...raus, rot: 0 }], MS);
  }
  return { klon, ziel, fertig };
}

let vorigeFreude = "";
let seitWitz = 0;
/** Wie freut sich Lena diesmal? Nie zweimal dieselbe Art hintereinander; „dreh“ ist selten. @param {string} vorige */
function naechsteFreude(vorige) {
  const lose = ["ruhig", "ruhig", "kreuz", "kreuz", "dreh"].filter((x) => x !== vorige);
  return lose[Math.floor(Math.random() * lose.length)];
}

/**
 * Wirkung einer richtigen Antwort (etwa 2,5 s): der Stab rastet ein, Lena öffnet die Faust (leer, Glitzer), wirft beide Teile
 * hoch, und sie landen als Zeile in der Liste.
 * @param {number} n @param {number} a @param {number} b
 * @param {{ satz?: boolean, freude?: boolean, kopf?: boolean }} [o]
 */
async function wirkungRichtig(n, a, b, opt = {}) {
  try {
    await wirkungRichtigAblauf(n, a, b, opt);
  } finally {
    // Auch eine abgebrochene Wirkung (ein Tipp, die nächste Aufgabe) lässt die Zeile in der Liste zurück.
    if (listeN === n) zeigeZeile(a);
  }
}

/** @param {number} n @param {number} a @param {number} b @param {{ satz?: boolean, freude?: boolean, kopf?: boolean }} o */
async function wirkungRichtigAblauf(n, a, b, { satz = false, freude = true, kopf = false } = {}) {
  const nr = neueWirkung();
  const art = freude ? naechsteFreude(vorigeFreude) : "ruhig";
  if (freude) vorigeFreude = art;
  let witz = false;
  if (freude && !satz) {
    seitWitz++;
    if (seitWitz >= WITZ_ALLE) {
      witz = true;
      seitWitz = 0;
    }
  }
  const { klon: kb, fertig } = legeStab(b, kopf);
  await fertig;
  if (nr !== wirkungNr) return;
  const teil = mitteVon(/** @type {HTMLElement} */ (teilEl()));
  const bm = mitteVon(kb);
  // Der Stab ist aus Lenas Hand gekommen und eingerastet: sie staunt, dann fliegen beide Teile.
  haltung("halten-staunen", 160);
  if (satz) erzaehler.richtig(n, a);
  await warte(160);
  if (nr !== wirkungNr) return;
  // Beide Teile als zwei Flugteile hoch und in ihre Zeile. Die Teile unter dem Stab bleiben stehen.
  const zeileEl = zeileVon(a);
  const stabA = zeileEl?.querySelectorAll("ls-perlenstab")[0];
  const stabB = zeileEl?.querySelectorAll("ls-perlenstab")[1];
  const mini = stabA ? mitteVon(stabA).h : px(3.2);
  const faktor = mini / stabPx();
  const fa = flugStab(a);
  const fb = flugStab(b);
  const za = stabA ? mitteVon(stabA) : teil;
  const zb = stabB ? mitteVon(stabB) : bm;
  const ta = { x: za.x, y: za.y };
  const tb = { x: zb.x, y: zb.y };
  const apexY = px(24);
  klang.wusch();
  if (art === "dreh") lena.bewegung("huepfen");
  else lena.haltung("freuen-klein", { ms: 220 });
  const fluege = [
    bogen(fa, { x: teil.x, y: teil.y }, ta, { ms: 820, hoch: Math.max(px(3), Math.min(teil.y, ta.y) - apexY), s1: faktor, r0: 0, r1: art === "dreh" ? 360 : art === "kreuz" ? -20 : 0, easing: "cubic-bezier(0.3, 0.5, 0.4, 1)" }),
    bogen(fb, { x: bm.x, y: bm.y }, tb, { ms: 820, hoch: Math.max(px(3), Math.min(bm.y, tb.y) - apexY) + (art === "kreuz" ? px(4) : 0), s1: faktor, r0: 0, r1: art === "dreh" ? -360 : art === "kreuz" ? 20 : 0, verzoeger: 40, easing: "cubic-bezier(0.3, 0.5, 0.4, 1)" }),
  ];
  kb.remove();
  if (witz) witzKopf(nr).catch(() => undefined);
  await Promise.all(fluege);
  fa.remove();
  fb.remove();
  if (nr !== wirkungNr) return;
  const schonDa = !!zeileEl?.classList.contains("voll");
  zeigeZeile(a);
  klang.plopp();
  klang.klimper(n);
  if (schonDa) zeileEl?.classList.add("leuchtet");
  else zeileEl && anim(zeileEl, [{ transform: "scale(0.94)" }, { transform: "scale(1.04)" }, { transform: "none" }], { duration: 300, easing: "ease-out", fill: "none" });
  if (art === "dreh") await klimpernAlleZeilen(nr);
  if (nr !== wirkungNr) return;
  await warte(100);
}

/** Der Witz (etwa jede fünfte Aufgabe): ein Teilstab landet auf Lenas Kopf und balanciert. @param {number} nr */
async function witzKopf(nr) {
  const r = lenaEl.getBoundingClientRect();
  const kopf = { x: r.left + r.width * 0.5, y: r.top + r.height * 0.1 };
  const klon = flugStab(Math.min(3, szene.a));
  const von = { x: kopf.x + px(10), y: kopf.y - px(14) };
  await bogen(klon, von, kopf, { ms: 260, hoch: px(3), s0: 0.5, s1: 0.5, easing: "ease-in" });
  if (nr !== wirkungNr) return klon.remove();
  await anim(klon, [{ transform: lage(klon, kopf, 0, 0.5) }, { transform: lage(klon, kopf, 8, 0.5) }, { transform: lage(klon, kopf, -8, 0.5) }, { transform: lage(klon, kopf, 4, 0.5) }, { transform: lage(klon, kopf, 0, 0.5) }], { duration: 560, easing: "ease-in-out", fill: "both" });
  klon.remove();
}

/** Alle Zeilen der Liste klimpern einmal (Freude „dreh“). @param {number} nr */
async function klimpernAlleZeilen(nr) {
  const zl = [...listeEl.querySelectorAll(".zl.voll")];
  zl.forEach((z, i) => anim(z, [{ transform: "none" }, { transform: "translateY(-0.8rem)" }, { transform: "none" }], { duration: 260, delay: i * 40, easing: "ease-out", fill: "none" }));
  klang.klimper(listeN + 2);
  await warte(260 + zl.length * 40);
  if (nr !== wirkungNr) return;
}

/**
 * Wirkung eines Stabs, der nicht passt: er gleitet neben den Teil und steht über das Ende des ganzen Stabs hinaus (die
 * überstehenden Perlen wackeln, weiches Boing) oder lässt eine Lücke (blass gestrichelt). Lena schaut in ihre Faust. Dann
 * gleitet er zurück; die Faust bleibt zu, nichts wird zurückgesetzt, die Aufgabe bleibt.
 * @param {number} t @param {{ weg: boolean }} abbruch @param {{ stumm?: boolean, kopf?: boolean }} [o]
 */
async function wirkungDaneben(t, abbruch, { stumm = false, kopf = false } = {}) {
  const nr = neueWirkung();
  const { n, a } = szene;
  const w = wirkung(n, a, t);
  const gueltig = () => nr === wirkungNr && !abbruch.weg;
  const d = dPx();
  const { klon, ziel, fertig } = legeStab(t, kopf);
  const l = lueckeEl();
  const luckeVorher = !l.hidden;
  await fertig;
  if (!gueltig()) return;
  haltung("halten-fragen", 220);
  klang.boing();
  const spiel = mitteVon(zeile2El);
  if (w.art === "ueber") {
    // Die Kante des ganzen Stabs; was darüber hinausragt, wackelt.
    const p = perlenLage();
    const kante = kanteEl();
    kante.style.left = `${p.links + p.laenge - spiel.links + 0 * d}px`;
    kante.hidden = false;
    anim(klon, [{ transform: lage(klon, ziel) }, { transform: lage(klon, { x: ziel.x, y: ziel.y - px(1.1) }, 0, 1.04) }, { transform: lage(klon, { x: ziel.x, y: ziel.y + px(0.5) }, 0, 0.98) }, { transform: lage(klon, ziel) }], { duration: 650, easing: "ease-in-out", fill: "both" });
  } else {
    // Zu kurz: der Rest ist eine Lücke mit blassem, gestricheltem Rand.
    l.style.setProperty("--fuge", String(fuge(a, t) + laenge(t)));
    l.style.setProperty("--lb", String(laenge(n) - laengeNebeneinander(a, t)));
    l.hidden = false;
    anim(l, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: "none" });
  }
  // Nach einem Fehlversuch reicht der Auftrag; den Rest zeigt der Überstand bzw. die Lücke.
  if (!stumm) erzaehler.nochmal();
  await warte(1500);
  if (!gueltig()) return;
  // Zurück: der Stab geht wieder in Lenas Faust (und von dort in die Treppe), die Hand schließt sich.
  const q = quelle(t, kopf);
  const hand = faustMitte();
  if (kopf) {
    haltung("halten", 200);
    await flug(klon, [{ p: ziel, at: 0, easing: "ease-in" }, { p: hand, s: IN_HAND, rot: -50, at: 1, opacity: 0 }], 360);
  } else {
    warte(190).then(() => { if (gueltig()) haltung("halten", 200); });
    await flug(klon, [{ p: ziel, at: 0, easing: "ease-in" }, { p: hand, s: IN_HAND, rot: -50, at: 0.45, easing: "ease-out" }, { p: q.p, s: q.s, rot: q.rot, at: 1, opacity: 0 }], 420);
  }
  klon.remove();
  kanteEl().hidden = true;
  if (!gueltig()) return;
  const lk = lueckeEl();
  lk.style.setProperty("--fuge", String(fuge(a, szene.b)));
  lk.style.setProperty("--lb", String(laenge(szene.b)));
  lk.hidden = !luckeVorher;
  treppe[t - 1].classList.remove("weg");
  haltung("halten", 200);
}

// =====================================================================================================
// AUFGABE
// =====================================================================================================

/** Selektor einer Taste der Tastatur (Stufe kopf). @param {string} t */
const tastenZug = (t) => {
  const knopf = [...(tastatur.shadowRoot?.querySelectorAll("button[data-z]") ?? [])].find((k) => /** @type {HTMLElement} */ (k).dataset.z === t);
  return knopf ? { art: "tippen", von: selektor(knopf) } : null;
};
/** Selektor eines Stabs der Treppe. @param {number} k */
const stabZug = (k) => ({ art: "tippen", von: selektor(treppe[k - 1]) });

/**
 * @param {{ ziel: { key: string, thema?: string }, stufe?: string }} aufgabe
 * @param {{ passtNicht: () => void, geloest: (key: string) => void }} melde
 */
function stelleAufgabe(aufgabe, melde) {
  const ziel = zerlegungAus(aufgabe.ziel.key);
  if (!ziel) throw new Error(`Zauberhände: unbekannte Aufgabe ${aufgabe.ziel.key}`);
  const { n, a, b } = ziel;
  const stufe = aufgabe.stufe ?? "material";
  const kopf = stufe === "kopf";
  baueSzene(n, a, b, stufe);
  const nr = szene.nr;
  wurf(nr).catch(() => undefined);

  const aufgabeBeginn = performance.now();
  let fertig = false;
  let loesungGezeigt = false;
  let hilfeGezeigt = false;
  let versuche = 0;
  /** Stäbe oder Zahlen, die bei dieser Aufgabe schon getippt wurden und nicht passten (nur für die Züge des Prüfstands). */
  const versucht = new Set();
  /** Das Bild eines Fehlversuchs; das nächste Tippen räumt es weg. @type {(() => void) | null} */
  let fehlerBild = null;

  const markiereLoesung = () => {
    if (kopf) tastatur.markiere(String(b));
    else treppe[b - 1].classList.add("markiert");
  };
  const ohneMarkierung = () => {
    for (const t of treppe) t.classList.remove("markiert");
    tastatur.markiere(null);
  };
  const raeumeFehlerBild = () => {
    fehlerBild?.();
    fehlerBild = null;
  };

  /** Die Antwort steht fest (G5: erst festlegen, dann sehen). @param {number} t */
  const legeFest = (t) => {
    // Ein Tipp, der schon vor dem Bild der Aufgabe begann (etwa der Tipp, der „Jetzt geht es los“ abkürzt), beantwortet sie nicht.
    if (fertig || E.laeuft || performance.now() - aufgabeBeginn < NACH_BILD_MS) return;
    raeumeFehlerBild();
    beendeWurf();
    if (t === b) {
      fertig = true;
      abmelden();
      ohneMarkierung();
      // Gemeldet wird sofort (die Zeit der Aufgabe endet mit dem Tipp); die Wirkung läuft in der Zeit der Folge.
      melde.geloest(aufgabe.ziel.key);
      if (listeN === n) gefunden.add(a); // die Zeile gilt als gefunden, auch wenn ein Tipp die Wirkung abkürzt
      wirkungFertig = wirkungRichtig(n, a, b, { satz: versuche > 0 || hilfeGezeigt, kopf });
      return;
    }
    versuche++;
    melde.passtNicht();
    versucht.add(t);
    ohneMarkierung();
    const abbruch = { weg: false };
    const lauf = wirkungDaneben(t, abbruch, { kopf });
    fehlerBild = () => {
      abbruch.weg = true;
      wirkungNr++;
      ueberspringeAlles();
      raeumeFluege();
      kanteEl().hidden = true;
      const lk = lueckeEl();
      lk.style.setProperty("--fuge", String(fuge(a, b)));
      lk.style.setProperty("--lb", String(laenge(b)));
      lk.hidden = !(stufe === "material" || hilfeGezeigt);
      for (const s of treppe) s.classList.remove("weg");
      haltung("halten", 200);
    };
    // Die Faust bleibt zu, nichts wird zurückgesetzt; hat das Kind die Lösung gesehen, steht der Ring wieder da.
    if (loesungGezeigt) lauf.then(() => markiereLoesung());
  };

  /** Bedienung der Treppe und der Tastatur; nach der Anleitung (Einführung mitten in der Aufgabe) bindet sie sich neu. */
  const bindeBedienung = () => {
    beiStab = kopf ? null : (k) => legeFest(k);
  };
  bindeBedienung();
  const tasteEreignis = (/** @type {any} */ e) => {
    if (!kopf || fertig || E.laeuft) return;
    const z = String(e.detail.zeichen);
    if (!/^[1-9]$/.test(z)) return;
    setzeSchild(z);
    legeFest(Number(z));
  };
  tastatur.addEventListener("taste", tasteEreignis);
  const abmelden = () => {
    tastatur.removeEventListener("taste", tasteEreignis);
    beiStab = null;
  };
  aufraeumen = () => {
    abmelden();
    fehlerBild = null;
    ohneMarkierung();
  };

  return {
    // Prüfstand: jeder Stab der Treppe (jede Taste), den das Kind noch nicht vergeblich versucht hat; richtig ist b.
    zuege() {
      if (fertig) return [];
      const ks = Array.from({ length: TREPPE }, (_, i) => i + 1).filter((k) => !versucht.has(k));
      return (kopf ? ks.map((k) => tastenZug(String(k))) : ks.map(stabZug)).filter(Boolean);
    },
    richtigerZug() {
      if (fertig) return null;
      return kopf ? tastenZug(String(b)) : stabZug(b);
    },
    /** Nach der Einführung über „Anleitung“: die Aufgabe steht wieder da, die Hilfe steht wieder. */
    async zeigeWieder() {
      baueSzene(n, a, b, stufe, false);
      if (!fertig) bindeBedienung();
      if (hilfeGezeigt || loesungGezeigt) this.hilfe(loesungGezeigt ? 2 : 1);
    },
    /** @param {1 | 2} hilfeStufe */
    hilfe(hilfeStufe) {
      if (fertig) return;
      raeumeFehlerBild();
      beendeWurf();
      hilfeGezeigt = true;
      if (hilfeStufe === 1) {
        // Probe: auf material glühen die freien Perlen des ganzen Stabs, sonst hebt Lena das Tuch (Perlen und Lücke liegen frei).
        if (stufe === "material") {
          gluehenFreiePerlen(a);
          return erzaehler.probeFrei();
        }
        luefteTuch(a, b);
        return erzaehler.probe();
      }
      // Lösung: der Stab (die Taste) im Sonnenring; das Kind tippt selbst (L12).
      loesungGezeigt = true;
      markiereLoesung();
      return erzaehler.loesung();
    },
  };
}

/** Die Perlen des ganzen Stabs hinter dem offenen Teil glühen kurz (Hilfe 1 auf material). @param {number} a */
function gluehenFreiePerlen(a) {
  const perlen = [...(ganzEl()?.shadowRoot?.querySelectorAll("circle.perle") ?? [])];
  perlen.slice(a).forEach((c, i) => {
    const e = /** @type {SVGElement} */ (c);
    e.style.transformBox = "fill-box";
    e.style.transformOrigin = "center";
    anim(e, [{ transform: "scale(1)" }, { transform: "scale(1.35)" }, { transform: "scale(1)" }], { duration: 650, delay: i * 90, iterations: 2, easing: "ease-in-out", fill: "none" });
  });
  klang.klimper(szene.n);
}

/** Lena hebt das Tuch: die Perlen des ganzen Stabs liegen frei, die Lücke zeigt ihre Länge (Hilfe 1 auf vorstellung und kopf). @param {number} a @param {number} b */
function luefteTuch(a, b) {
  const g = ganzEl();
  if (g?.hasAttribute("verdeckt")) {
    g.removeAttribute("verdeckt");
    anim(g, [{ transform: "translateY(-1.4rem)", opacity: 0.4 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "ease-out", fill: "none" });
  }
  const l = lueckeEl();
  l.style.setProperty("--fuge", String(fuge(a, b)));
  l.style.setProperty("--lb", String(laenge(b)));
  l.hidden = false;
  anim(l, [{ opacity: 0 }, { opacity: 1 }], { duration: 380, fill: "none" });
  haltung("halten", 200);
}

/** Räumt die Bedienung der letzten Aufgabe ab (Zimmer und Liste bleiben). @type {() => void} */
let aufraeumen = () => {};
function raeumeAuf() {
  ueberspringeAlles();
  aufraeumen();
  aufraeumen = () => {};
}

// =====================================================================================================
// STUFENWECHSEL (Regeln §8: kein Wechsel ohne Bild)
// =====================================================================================================

/** Die Stufe, die auf dem Bildschirm steht (null vor der ersten Aufgabe). @type {string | null} */
let bildStufe = null;
/** Die Mini-Einführung der Tastatur lief schon (je Start einmal). */
let tastaturErklaert = false;

/** Lena breitet das Tuch über den ganzen Stab oder nimmt es weg (etwa 1 s). @param {boolean} an */
async function wechsleTuch(an) {
  const g = ganzEl();
  if (!g) return;
  const r = g.getBoundingClientRect();
  const feld = g.hasAttribute("verdeckt") ? 0 : 1.75 * dPx();
  const decke = document.createElement("div");
  decke.className = "flug";
  decke.style.cssText = `width:${laenge(szene.n) * dPx()}px;height:${r.height}px;box-sizing:border-box;border:0.3rem solid var(--ls-tinte);border-radius:${r.height / 2}px;background:var(--ls-nebel);`;
  figurenEl.append(decke);
  const p = { x: r.left + feld + (laenge(szene.n) * dPx()) / 2, y: r.top + r.height / 2 };
  if (an) {
    await anim(decke, [{ transform: lage(decke, { x: p.x, y: p.y - px(7) }, 0, 1), opacity: 0 }, { transform: lage(decke, p, 0, 1), opacity: 1 }], { duration: 500, easing: "cubic-bezier(0.3, 1.2, 0.5, 1)", fill: "both" });
    g.setAttribute("ohne-marke", "");
    g.setAttribute("verdeckt", "");
  } else {
    g.removeAttribute("verdeckt");
    await anim(decke, [{ transform: lage(decke, p, 0, 1), opacity: 1 }, { transform: lage(decke, { x: p.x, y: p.y - px(7) }, 0, 1), opacity: 0 }], { duration: 500, easing: "ease-in", fill: "both" });
  }
  decke.remove();
  lueckeEl().hidden = an;
  await warte(WECHSEL_MS - 520);
}

/** Zeigt oder versteckt die Tastatur sichtbar: sie klappt auf (die Treppe geht ins Regal), oder die Treppe kommt zurück. @param {boolean} zuKopf */
async function wechsleAnsicht(zuKopf) {
  if (zuKopf) {
    await anim(treppeEl, [{ transform: "none", opacity: 1 }, { transform: "translateY(4rem)", opacity: 0 }], { duration: 260, easing: "ease-in", fill: "none" });
    matteEl.dataset.stufe = "kopf";
    await anim(eingabeEl, [{ transform: "scale(0.2)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(0.3, 1.4, 0.5, 1)", fill: "none" });
  } else {
    await anim(eingabeEl, [{ transform: "none", opacity: 1 }, { transform: "scale(0.2)", opacity: 0 }], { duration: 320, easing: "ease-in", fill: "none" });
    matteEl.dataset.stufe = "material";
    await anim(treppeEl, [{ transform: "translateY(4rem)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 300, easing: "ease-out", fill: "none" });
  }
  await warte(200);
}

/**
 * Vor einer Aufgabe: Wechselt die Stufe, geschieht es sichtbar in einer kurzen Szene (Tuch über dem Stab, Tastatur statt
 * Treppe); zu kopf beim ersten Mal je Start mit einer Mini-Einführung zum Mitmachen. Ein Tipp irgendwo kürzt ab.
 * @param {string} stufe @param {{ beginneZeit(): void } | null} [r]
 */
async function bereiteBild(stufe, r = null) {
  stand.phase = "folge";
  ueberspringeAlles();
  const kopfNeu = stufe === "kopf";
  const tuchNeu = stufe !== "material";
  if (bildStufe !== null) {
    const kopfJetzt = bildStufe === "kopf";
    const tuchJetzt = bildStufe !== "material";
    const abmelden = beimTippen(ueberspringeAlles);
    try {
      if (tuchJetzt !== tuchNeu) await wechsleTuch(tuchNeu);
      if (kopfJetzt !== kopfNeu) await wechsleAnsicht(kopfNeu);
    } finally {
      abmelden();
    }
    if (kopfNeu && !kopfJetzt && !tastaturErklaert) {
      tastaturErklaert = true;
      await miniEinfuehrungTastatur();
      r?.beginneZeit();
    }
  } else {
    matteEl.dataset.stufe = kopfNeu ? "kopf" : "material";
    if (kopfNeu) tastaturErklaert = true;
  }
  bildStufe = stufe;
}

/**
 * Kommt eine andere Zahl und die Liste der alten ist voll, wirft Lena alle Teilstäbe in einem großen Bogen; sie landen wieder
 * in ihren Zeilen (Idee §7). Auch am Rundenende. Ein Tipp kürzt ab.
 */
async function listeVollWurf() {
  const staebe = [...listeEl.querySelectorAll(".zl.voll ls-perlenstab")];
  if (!staebe.length) return;
  const abmelden = beimTippen(ueberspringeAlles);
  try {
    ueberspringeAlles();
    raeumeFluege();
    lena.bewegung("huepfen");
    klang.wusch();
    const flug = staebe.map((s, i) => {
      const m = mitteVon(s);
      const klon = flugStab(Number(s.getAttribute("wert")), { hoehe: m.h });
      /** @type {HTMLElement} */ (s).style.visibility = "hidden";
      return bogen(klon, { x: m.x, y: m.y }, { x: m.x, y: m.y }, { ms: 700, hoch: px(24), r1: i % 2 ? 360 : -360, verzoeger: i * 25, easing: "ease-in-out" }).then(() => {
        klon.remove();
        /** @type {HTMLElement} */ (s).style.visibility = "";
      });
    });
    klang.klimper(listeN);
    await Promise.all([...flug, warte(780 + staebe.length * 25)]);
  } finally {
    abmelden();
    for (const s of staebe) /** @type {HTMLElement} */ (s).style.visibility = "";
    raeumeFluege();
  }
}

// =====================================================================================================
// EINFÜHRUNG im echten Spielbild (docs/spielbau.md §8, Idee §6)
// =====================================================================================================
// In Ruhe, als kleine Geschichte (Christian, 2026-11-16): Lena übt einen Zaubertrick, wirft den Fünferstab hoch, er teilt sich,
// sie fängt beide Teile und macht eine Hand auf (der 2er im Sonnenring); was steckt in der anderen (die Faust im Ring)? Lena tippt
// auf den 3er (im Ring), er passt genau, die Zeile kommt in die Liste. Dann das Kind: ein neuer Wurf, der Stab 4 liegt im
// Sonnenring, das Kind tippt selbst. Danach: was bei einem anderen Stab passiert, wie man es noch einmal versucht, was man lernt.
// Weiter geht es bei den Tipps nur mit dem Tipp des Kindes. Die Hilfe sagt den Schritt noch einmal. Nicht gebucht.

/** Wartet, bis das Kind den Stab k antippt (andere Stäbe wackeln nur). @param {number} k */
function kindTipptStab(k) {
  return new Promise((ok) => {
    beiStab = (gewaehlt) => {
      if (gewaehlt !== k) {
        treppe[gewaehlt - 1]?.animate?.([{ transform: "translateX(0)" }, { transform: "translateX(-0.8rem)" }, { transform: "translateX(0.8rem)" }, { transform: "translateX(0)" }], { duration: 300 });
        return;
      }
      beiStab = null;
      ok(undefined);
    };
  });
}

/** Wartet, bis das Kind die Taste t antippt. @param {string} t */
function kindTipptTaste(t) {
  return new Promise((ok) => {
    const getippt = (/** @type {any} */ e) => {
      if (e.detail.zeichen !== t) return;
      tastatur.removeEventListener("taste", getippt);
      ok(undefined);
    };
    tastatur.addEventListener("taste", getippt);
  });
}

/**
 * Hängt den Sonnenring an Elemente für die Dauer eines Satzes.
 * @param {Element | null | undefined} el @param {() => Promise<any>} sag
 */
async function mitRing(el, sag) {
  el?.classList.add("markiert");
  try {
    await sag();
  } finally {
    el?.classList.remove("markiert");
  }
}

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
      bildStufe = "material";
      setzeSchild("");
      await wechsleZuMaterial();
      // Der Vorführwurf: 5 = 2 + 3, Satz für Satz.
      baueSzene(5, 2, 3, "material");
      let nr = szene.nr;
      await satz(e.zaubertrick);
      const w1 = wurfHoch(nr);
      await satz(e.wirft);
      await w1;
      const w2 = wurfTeilen(nr);
      await satz(e.teilt);
      await w2;
      const w3 = wurfFangen(nr);
      await satz(e.faengt);
      await w3;
      await mitRing(faustEl, () => satz(e.steckt));
      await mitRing(treppe[2], () => satz(e.lenaTippt));
      const wirk = wirkungRichtig(5, 2, 3, { freude: false });
      await satz(e.passt);
      await satz(e.gleich);
      await mitRing(zeileVon(2), () => satz(e.zeile));
      await wirk;
      // Jetzt das Kind: ein neuer Wurf, 5 = 1 + 4, der Stab 4 liegt im Sonnenring.
      baueSzene(5, 1, 4, "material");
      nr = szene.nr;
      await wurf(nr);
      treppe[3].classList.add("markiert");
      const tipp = kindTipptStab(4);
      const getippt = E.kind(stabZug(4), tipp);
      E.hilfe(() => satz(e.jetztDu), { bis: tipp });
      await satz(e.jetztDu);
      await getippt;
      treppe[3].classList.remove("markiert");
      await wirkungRichtig(5, 1, 4, { freude: false });
      // Was bei einem anderen Stab passiert: Lena legt den 4er neben den 3er, er steht über.
      baueSzene(5, 3, 2, "material");
      nr = szene.nr;
      await wurf(nr);
      const zeigeDaneben = wirkungDaneben(4, { weg: false }, { stumm: true });
      await satz(e.siehst);
      await zeigeDaneben;
      await satz(e.nochmal);
      await satz(e.lernen);
      // Übergang zur ersten Aufgabe (Christian, 2026-11-16).
      await satz(e.los);
    } finally {
      ueberspringeAlles();
      beiStab = null;
      for (const t of treppe) t.classList.remove("markiert");
      faustEl.classList.remove("markiert");
      listeEl.querySelectorAll(".markiert").forEach((z) => z.classList.remove("markiert"));
      teilEl()?.classList.remove("markiert");
    }
  }, r);
}

/** Die Einführung beginnt auf der Stufe material: Treppe sichtbar, kein Tuch (ohne Wechselbild, die Szene wird gleich gebaut). */
async function wechsleZuMaterial() {
  matteEl.dataset.stufe = "material";
}

/** Mini-Einführung der Tastatur (Stufe kopf), beim ersten Mal je Start: Lena schiebt die Treppe weg, das Kind tippt die Vier. */
function miniEinfuehrungTastatur() {
  const e = einleitung;
  const satz = E.satz;
  return E.spiele(async () => {
    try {
      ueberspringeAlles();
      baueSzene(7, 3, 4, "kopf");
      const nr = szene.nr;
      await satz(e.regal);
      await satz(e.tippstZahl);
      await wurf(nr);
      tastatur.markiere("4");
      const tipp = kindTipptTaste("4");
      const getippt = E.kind(tastenZug("4"), tipp);
      E.hilfe(() => satz(e.tippeVier), { bis: tipp });
      await satz(e.tippeVier);
      await getippt;
      tastatur.markiere(null);
      setzeSchild("4");
      await wirkungRichtig(7, 3, 4, { freude: false, kopf: true });
      setzeSchild("");
      await satz(e.los);
    } finally {
      ueberspringeAlles();
      tastatur.markiere(null);
    }
  });
}


/**
 * Kommt eine andere Zahl und die Liste der alten ist voll, wirft Lena alle Teilstäbe in einem großen Bogen (Idee §7).
 * @param {number} n die Zahl der nächsten Aufgabe
 */
async function vorNeuerZahl(n) {
  if (listeN !== 0 && n !== listeN && listeVoll(listeN, gefunden)) await listeVollWurf();
}

/** Rundenende (Idee §7): Lena winkt und wirft alle Teilstäbe der Liste in einem großen Bogen, sie landen wieder in ihren Zeilen. */
async function rundenEnde() {
  ueberspringeAlles();
  lena.bewegung("winken");
  await listeVollWurf();
}
// =====================================================================================================
// RAHMEN (aus der Vorlage)
// =====================================================================================================

const params = new URLSearchParams(location.search);
const wunsch = einmal(params.get("thema")); // ?thema= gilt nur für die erste Runde der Seite
// ?stufe=<id> nur im Testbetrieb: jede Aufgabe auf dieser Lernstufe; die Runde ist dann eine Vorschau (schreibt nicht).
const PRUEF_STUFE = testbetrieb() ? params.get("stufe") || null : null;
/** ?n=<zahl> nur im Testbetrieb: die Runde zerlegt nur diese Zahl, jede Zerlegung zweimal, ohne Lernsteuerung (Vorschau, schreibt nicht). */
const PRUEF_N = testbetrieb() && params.has("n") && zerlegungAus(`zerl:${params.get("n")}:1+${Number(params.get("n")) - 1}`) ? Number(params.get("n")) : null;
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
// In der Einführung ist der richtige Zug die Perle (die Taste) im Sonnenring (das Kind tippt selbst), sonst wie in der Vorlage.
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
// Christian, 2026-11-16: Das Kind entscheidet, sonst nichts – nur „Weiter“ und „Alle Spiele“. Der Satz der Spielzeit bleibt.
/** @param {{ zeit?: { schluss: boolean, satz: string | null } }} [optionen] */
async function zeigePause({ zeit = { schluss: false, satz: null } } = {}) {
  if (zeit.satz && leiste.ton) sage(zeit.satz);
  stand.phase = "pause";
  weiterOrt = ORTE.weiter;
  await pause.zeige({ ...zeit, echteDinge: null }); // „Alle Spiele“ navigiert selbst (speichert vorher), „Weiter“ löst auf
  stand.phase = "laden";
}

/**
 * Ein Thema ist gekonnt (Christian, 2026-11-16): statt der Pause der Bildschirm „Gekonnt“, Lena feiert mit dem Kind.
 * @param {{ name: string, sprich?: string }} thema
 */
async function zeigeGekonnt(thema) {
  stand.phase = "pause"; // für den Prüfstand wie die Pause: der nächste Zug ist Weiter
  weiterOrt = "#gekonnt >>> ls-knopf.weiter";
  await gekonntEl.zeige({ thema, figur: "lena" });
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
  const keys = PRUEF_N ? [...zeilen(PRUEF_N), ...zeilen(PRUEF_N)].map((a) => `zerl:${PRUEF_N}:${a}+${PRUEF_N - a}`) : [...VORSCHAU.aufgaben];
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
let letztesThema = /** @type {string | null} */ (null);

// „Anleitung“: die Einführung im Spielbild jederzeit wieder (während einer Aufgabe); danach steht die Aufgabe wieder da.
$("anleitung")?.addEventListener("click", async () => {
  if (stand.phase !== "aufgabe" || E.laeuft) return;
  const merke = { aufgabe: offeneAufgabe, stufe: bildStufe ?? "material", liste: { n: listeN, g: [...gefunden] } };
  await einfuehrung();
  leereListe();
  bildStufe = merke.stufe;
  matteEl.dataset.stufe = merke.stufe === "kopf" ? "kopf" : "material";
  await merke.aufgabe?.zeigeWieder();
  // Die Zeilen, die schon in der Liste standen, stehen wieder da.
  if (merke.liste.n === listeN) for (const a of merke.liste.g) zeigeZeile(a);
  stand.phase = "aufgabe";
});

/** @param {boolean} vorschau */
async function spieleRunde(vorschau) {
  /** @type {any} */
  let r;
  try {
    r = PRUEF_N ? vorschauRunde() : await starteRunde(vorschau);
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
  leereListe();

  // Das Spiel beginnt mit der Einführung im echten Spielbild (bei jedem Start; in der Vorschau nur mit ?einfuehrung).
  if (!einfuehrungGespielt && zerlegungAus(aufgabe?.ziel?.key) && (!vorschau || params.has("einfuehrung"))) {
    einfuehrungGespielt = true;
    await einfuehrung(r);
    leereListe();
  } else if (zerlegungAus(aufgabe?.ziel?.key)) {
    // Später: hat sich das Thema geändert, sagt die Stimme es (ein Satz, Christian 2026-11-16).
    if (r.themaId && letztesThema && r.themaId !== letztesThema && r.sprich) await E.satz((o) => spricht(() => blase.sage(r.sprich, o)));
  }
  if (r.themaId) letztesThema = r.themaId;
  $("anleitung")?.removeAttribute("hidden");

  while (aufgabe) {
    raeumeAuf();
    if (zerlegungAus(aufgabe.ziel.key)) {
      leiste.setAttribute("thema", themaName(aufgabe.ziel.thema) ?? r.thema);
      await bereiteBild(aufgabe.stufe ?? "material", r);
      await vorNeuerZahl(zerlegungAus(aufgabe.ziel.key)?.n ?? 0);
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
  await rundenEnde().catch(() => undefined);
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
  const vorschau = ["pause", "hinweis", "eltern", "einfuehrung", "gekonnt"].some((p) => params.has(p)) || PRUEF_STUFE !== null || PRUEF_N !== null || !c || nichtEingetragen;
  stand.vorschau = vorschau;
  if (!(await starteSpielzeit({ zaehlen: !vorschau }))) return;
  await new Promise((ok) => requestAnimationFrame(() => ok(undefined)));
  baueSzene(5, 2, 3, "material", false);
  // ?gekonnt: der Bildschirm „Gekonnt“ mit einem Beispielthema (Vorschau)
  if (params.has("gekonnt")) await zeigeGekonnt({ name: "Die 7 zerlegen", sprich: "Die Sieben zerlegen" });
  if (params.has("pause") || params.has("hinweis")) await zeigePause();
  await spieleRunde(vorschau);
}

start().catch((e) => {
  protokoll(`${SPIEL_ID}: ${/** @type {any} */ (e)?.message ?? e}`);
  stand.phase = "fehler";
  erzaehler.gehtNicht();
});
