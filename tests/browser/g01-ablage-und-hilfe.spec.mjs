// Browser-Prüfung G01, Runde 2: Die Ablagefläche reicht großzügig unter das Wort (ein Dreieck, das knapp unter dem Wort
// losgelassen wird, rastet ein), und Hilfe 2 zeigt alle passenden Wörter (nicht nur das erste).
//
//   NODE_PATH=/private/tmp/claude-501/pw/node_modules node tests/browser/g01-ablage-und-hilfe.spec.mjs
// Kein Teil von `npm test` (braucht Playwright); Code 1 bei einem Fehler.
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { starteServer } from "./server.mjs";
import { starteStumm } from "./stumm.mjs";
const require = createRequire(import.meta.url);
const W = resolve(fileURLToPath(import.meta.url), "../../..");
const { chromium } = require("playwright");
const server = await starteServer(W);
const browser = await starteStumm(chromium, {});
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
let fehl = 0;
const pruef = (ok, text) => { console.log(`${ok ? "ok  " : "FEHL"} ${text}`); if (!ok) fehl++; };

for (const stufe of ["material", "vorstellung", "kopf"]) {
  const k = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await k.addInitScript(() => { window.__LS_PRUEFEN__ = true;
    localStorage.setItem("lernstand-kind-1-lernplan", JSON.stringify({ version: 1, themen: {}, aufgaben: {}, verlauf: [], migriert: 1 }));
    localStorage.setItem("lernstand-kind-1-einstellungen", JSON.stringify({})); });
  const p = await k.newPage();
  p.on("pageerror", (e) => { console.log("ERR", e); fehl++; });
  await p.goto(`http://127.0.0.1:${server.address().port}/spiele/grammatik/g01-dreieck-und-kreis-wortarten-mit-symbolen/index.html?stufe=${stufe}`);
  const phase = () => p.evaluate(() => window.lsPruefen?.zustand().phase);
  for (let i = 0; i < 400 && (await phase()) !== "aufgabe"; i++) {
    await p.evaluate(() => { const e = document.querySelector(".einf-weiter.da"); if (e) e.click(); else if (window.lsPruefen.zustand().phase === "einfuehrung") { const z = window.lsPruefen.richtigerZug(); if (z) window.lsPruefen.fuehreAus(z); } });
    await warte(150);
  }
  const hilfeKlick = () => p.evaluate(() => { const h = document.querySelector("#hilfe"); (h.shadowRoot?.querySelector("ls-knopf") ?? h.querySelector("ls-knopf")).click(); });
  let abgelegt = 0, hilfeGeprueft = 0;
  for (let runde = 0; runde < 30 && (abgelegt < 3 || hilfeGeprueft < 1); runde++) {
    await p.waitForFunction(() => window.lsPruefen?.zustand().phase === "aufgabe" && window.lsPruefen.zuege().length > 0, null, { timeout: 20000 }).catch(() => {});
    await warte(900);
    if ((await phase()) !== "aufgabe") break;
    const info = await p.evaluate(() => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      return {
        rem,
        ks: [...document.querySelectorAll(".kaestchen")].map((e) => ({ id: "#" + e.id, wort: e.querySelector(".wort").getBoundingClientRect().toJSON(), r: e.getBoundingClientRect().toJSON() })),
        symbole: [...document.querySelectorAll(".symbol")].map((e) => ({ id: "#" + e.id, art: e.dataset.art, r: e.getBoundingClientRect().toJSON() })),
        nomen: window.lsPruefen.zuege().length,
      };
    });
    // 1. Ablagefläche: mindestens 4,5 rem unter dem Wort
    const luft = Math.min(...info.ks.map((x) => (x.r.bottom - x.wort.bottom) / info.rem));
    if (runde === 0) pruef(luft >= 4.5, `${stufe}: die Ablagefläche reicht ${luft.toFixed(1)} rem unter das Wort (mindestens 4,5)`);
    // 2. Hilfe 2 in einer Aufgabe mit zwei gleichartigen Symbolen (zwei Nomen): alle passenden Wörter bekommen den Ring
    const gleich = info.symbole.some((x) => info.symbole.filter((y) => y.art === x.art).length >= 2);
    if (gleich && hilfeGeprueft < 1) {
      await hilfeKlick(); await warte(300); await hilfeKlick(); await warte(900);
      const ringe = await p.evaluate(() => document.querySelectorAll(".kaestchen.markiert").length);
      pruef(ringe >= 2, `${stufe}: Hilfe 2 zeigt ${ringe} passende Wörter, nicht nur das erste`);
      hilfeGeprueft++;
    }
    // Das erste Symbol knapp unter ein passendes Wort legen (3 rem unter der Wortunterkante, in der Kästchenmitte)
    const richtig = await p.evaluate(() => window.lsPruefen.richtigerZug());
    const ziel = info.ks.find((x) => x.id === richtig.nach);
    const sym = info.symbole.find((x) => x.id === richtig.von);
    const vorher = await p.evaluate(() => document.querySelectorAll(".kaestchen .eingerastet").length);
    await p.mouse.move(sym.r.x + sym.r.width / 2, sym.r.y + sym.r.height / 2);
    await p.mouse.down();
    await p.mouse.move(ziel.r.x + ziel.r.width / 2, ziel.wort.bottom + 3 * info.rem, { steps: 12 });
    await p.mouse.up();
    await warte(400);
    const nachher = await p.evaluate(() => document.querySelectorAll(".kaestchen .eingerastet").length);
    const fertig = (await phase()) !== "aufgabe";
    pruef(nachher > vorher || fertig, `${stufe}: Symbol 3 rem unter dem Wort losgelassen rastet ein (${richtig.nach})`);
    abgelegt++;
    for (let i = 0; i < 12; i++) {
      const z = await p.evaluate(() => window.lsPruefen.richtigerZug()); if (!z) break;
      await p.evaluate((zug) => window.lsPruefen.fuehreAus(zug), z); await warte(200);
    }
    await p.waitForFunction((nr) => window.lsPruefen.zustand().nr !== nr || window.lsPruefen.zustand().phase !== "aufgabe", (await p.evaluate(() => window.lsPruefen.zustand().nr)) - 0, { timeout: 20000 }).catch(() => {});
    await warte(300);
    if ((await phase()) === "pause") break;
  }
  pruef(hilfeGeprueft >= 1, `${stufe}: Hilfe 2 an einer Aufgabe mit mehreren passenden Wörtern geprüft`);
  await k.close();
}
await browser.close(); server.close();
process.exit(fehl ? 1 : 0);
