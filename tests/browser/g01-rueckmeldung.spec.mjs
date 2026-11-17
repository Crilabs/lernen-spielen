// Browser-Prüfung G01, Rückmeldung Christian 2026-11-17 (Punkte 1 bis 4):
//  1. alle Wörter auf dem Hof in Großbuchstaben (auch die Probe in Kreide),
//  2. in der Stufe material hat jedes Kästchen ein Bild (Nomen, Verb, Adjektiv gleich),
//  3. das erste Dreieck lässt sich auf das zweite Nomen ziehen und rastet ein, danach das zweite auf das erste,
//  4. erst steht die Ergänzung sichtbar da, kurze Pause, dann wird vorgelesen (Zeitstrahl aus Beobachter und Sprechaufrufen).
// Mitten in der Bewegung entstehen Bilder nach BELEGE (Umgebungsvariable, sonst /tmp/g01-belege).
//
//   NODE_PATH=/private/tmp/claude-501/pw/node_modules node tests/browser/g01-rueckmeldung.spec.mjs
// Kein Teil von `npm test` (braucht Playwright); beendet sich mit Code 1, sobald etwas fehlschlägt.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { starteServer } from "./server.mjs";
import { starteStumm } from "./stumm.mjs";

const require = createRequire(import.meta.url);
const pw = require("playwright");
const WURZEL = resolve(fileURLToPath(import.meta.url), "../../..");
const SPIEL = "spiele/grammatik/g01-dreieck-und-kreis-wortarten-mit-symbolen/index.html";
const BELEGE = process.env.BELEGE ?? "/tmp/g01-belege";
mkdirSync(BELEGE, { recursive: true });
let fehler = 0;
const pruefe = (name, ok, was = "") => { if (!ok) fehler++; console.log(`${ok ? "ok  " : "FEHL"} ${name}${ok ? "" : ` ${was}`}`); };
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

const server = await starteServer(WURZEL);
const url = `http://127.0.0.1:${/** @type {any} */ (server.address()).port}/${SPIEL}?stufe=material`;
const browser = await starteStumm(pw.chromium, {});
const k = await browser.newContext({ viewport: { width: 1280, height: 800 } });
await k.addInitScript(() => {
  const w = /** @type {any} */ (window);
  w.__LS_PRUEFEN__ = true;
  w.__sprechen = [];
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...a) { if (this.currentSrc || this.src) w.__sprechen.push(performance.now()); return play.apply(this, a); };
  if (window.speechSynthesis) {
    const speak = window.speechSynthesis.speak.bind(window.speechSynthesis);
    window.speechSynthesis.speak = (u) => { w.__sprechen.push(performance.now()); return speak(u); };
  }
});
const p = await k.newPage();
await p.goto(url);
for (let i = 0; i < 400; i++) {
  if (await p.evaluate(() => /** @type {any} */ (window).lsPruefen?.zustand().phase) === "aufgabe") break;
  await p.evaluate(() => {
    const ps = /** @type {any} */ (window).lsPruefen;
    const e = /** @type {HTMLElement | null} */ (document.querySelector(".einf-weiter.da"));
    if (e) e.click();
    else if (ps.zustand().phase === "einfuehrung") { const z = ps.richtigerZug(); if (z) ps.fuehreAus(z); }
  });
  await warte(150);
}
const ziehe = async (von, nach) => {
  const a = /** @type {any} */ (await (await p.$(von)).boundingBox());
  const b = /** @type {any} */ (await (await p.$(nach)).boundingBox());
  await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await p.mouse.down();
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 10 });
  await p.mouse.up();
};

let belegt = false;
for (let runde = 0; runde < 30 && !belegt; runde++) {
  await p.waitForFunction(() => /** @type {any} */ (window).lsPruefen?.zustand().phase === "aufgabe" && /** @type {any} */ (window).lsPruefen.zuege().length > 0, null, { timeout: 15000 });
  await warte(700);
  const zustand = await p.evaluate(() => ({
    namen: [...document.querySelectorAll(".kaestchen")].map((e) => e.querySelector(".wort")?.textContent ?? ""),
    bilder: [...document.querySelectorAll(".kaestchen")].map((e) => !!e.querySelector(".bild svg")),
    symbole: [...document.querySelectorAll(".symbol")].map((e) => e.dataset.art),
    // die Ziele des Symbols: in der Stufe material zeigt der Name (Attribut) die Wortart, Nomen beginnen groß
    ziele: [...document.querySelectorAll(".kaestchen")].filter((e) => /^[A-ZÄÖÜ]/.test(e.getAttribute("name") ?? "")).map((e) => `#${e.id}`),
  }));
  pruefe(`Runde ${runde}: Wörter in Großbuchstaben (${zustand.namen.join(" ")})`, zustand.namen.every((t) => t === t.toUpperCase() && !/[a-zäöü]/.test(t)));
  pruefe(`Runde ${runde}: jedes Kästchen hat ein Bild`, zustand.bilder.every(Boolean), JSON.stringify(zustand.bilder));
  if (zustand.symbole.length >= 2 && zustand.symbole.every((a) => a === "nomen") && zustand.ziele.length >= 2) {
    // Punkt 3: das erste Symbol auf das zweite Ziel
    const ids = zustand.ziele.slice(1);
    await p.screenshot({ path: `${BELEGE}/1-vor-dem-ziehen.png` });
    await p.evaluate(() => { /** @type {any} */ (window).__sprechen.length = 0; });
    const t0 = await p.evaluate(() => performance.now());
    await p.evaluate(() => {
      const probe = [...document.querySelectorAll(".probe")];
      /** @type {any} */ (window).__probeDa = null;
      new MutationObserver(() => {
        if (!(/** @type {any} */ (window).__probeDa) && probe.some((e) => e.classList.contains("da") && e.textContent)) /** @type {any} */ (window).__probeDa = performance.now();
      }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["class"] });
    });
    await ziehe("#s-0", ids[0]);
    await warte(850);
    await p.screenshot({ path: `${BELEGE}/2-mitten-in-der-probe-ergaenzung-sichtbar-noch-nicht-gelesen.png` });
    const mitten = await p.evaluate(() => ({ da: [...document.querySelectorAll(".probe.da")].map((e) => e.textContent), sprechen: /** @type {any} */ (window).__sprechen.length }));
    await warte(1400);
    await p.screenshot({ path: `${BELEGE}/3-nach-dem-lesen.png` });
    const zeit = await p.evaluate(() => ({ da: /** @type {any} */ (window).__probeDa, erstes: /** @type {any} */ (window).__sprechen[0] ?? null }));
    pruefe("Punkt 3: das erste Dreieck auf das zweite Nomen: Probe läuft", mitten.da.length > 0 || zeit.da !== null, JSON.stringify(mitten));
    pruefe("Punkt 4: die Ergänzung steht in Großbuchstaben da, bevor etwas gelesen wird", mitten.da.every((t) => t === t.toUpperCase()) && mitten.sprechen === 0, JSON.stringify(mitten));
    pruefe("Punkt 4: zwischen Sehen und Lesen mindestens 400 ms", zeit.da !== null && zeit.erstes !== null && zeit.erstes - zeit.da >= 400, JSON.stringify({ t0, ...zeit }));
    // Das zweite Symbol auf das erste Nomen
    await p.waitForFunction(() => /** @type {any} */ (window).lsPruefen?.zuege().length > 0 || /** @type {any} */ (window).lsPruefen?.zustand().phase !== "aufgabe", null, { timeout: 8000 });
    await ziehe("#s-1", zustand.ziele[0]);
    await warte(300);
    const belegtN = await p.evaluate(() => document.querySelectorAll(".kaestchen .eingerastet").length);
    pruefe("Punkt 3: danach das zweite Dreieck auf das erste Nomen: beide liegen", belegtN >= 2, String(belegtN));
    belegt = true;
    break;
  }
  const z = await p.evaluate(() => /** @type {any} */ (window).lsPruefen.richtigerZug());
  await p.evaluate((zug) => /** @type {any} */ (window).lsPruefen.fuehreAus(zug), z);
  await p.waitForFunction((nr) => /** @type {any} */ (window).lsPruefen.zustand().nr !== nr || /** @type {any} */ (window).lsPruefen.zustand().phase !== "aufgabe", await p.evaluate(() => /** @type {any} */ (window).lsPruefen.zustand().nr), { timeout: 20000 }).catch(() => undefined);
  await warte(300);
}
pruefe("ein Satz mit zwei gleichen Wörtern kam vor", belegt);
await browser.close();
server.close();
process.exit(fehler ? 1 : 0);
