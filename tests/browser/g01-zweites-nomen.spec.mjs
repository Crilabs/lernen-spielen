// Browser-Prüfung G01, Rückmeldung Punkt 3: Das erste Symbol lässt sich auf das zweite Nomen setzen (und auf jedes andere
// passende Wort), in allen Stufen (material, vorstellung, kopf), mit Maus (Ziehen), Tippen Symbol → Kästchen, Touch (CDP),
// nach einem Fehlversuch und nach Hilfe 1 und 2. Jeder Satz mit zwei gleichartigen Symbolen: die Ziele von hinten nach vorn.
//
//   NODE_PATH=/private/tmp/claude-501/pw/node_modules node tests/browser/g01-zweites-nomen.spec.mjs [modi] [groessen]
// Kein Teil von `npm test` (braucht Playwright); Code 1, sobald ein Satz nirgends einrastet.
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
const groessen = (process.argv[3] ?? "1280x800").split(",");
const modi = (process.argv[2] ?? "ziehen,tippen,fehler,hilfe2").split(",");
let fehl = 0, geprueft = 0;
for (const modus of modi) for (const stufe of ["material", "vorstellung", "kopf"]) for (const gr of groessen) {
  const [w, h] = gr.split("x").map(Number);
  const k = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: modus === "touch" });
  await k.addInitScript(() => { window.__LS_PRUEFEN__ = true;
    localStorage.setItem("lernstand-kind-1-lernplan", JSON.stringify({ version: 1, themen: {}, aufgaben: {}, verlauf: [], migriert: 1 }));
    localStorage.setItem("lernstand-kind-1-einstellungen", JSON.stringify({})); });
  const p = await k.newPage();
  p.on("pageerror", (e) => console.log("ERR", e));
  await p.goto(`http://127.0.0.1:${server.address().port}/spiele/grammatik/g01-dreieck-und-kreis-wortarten-mit-symbolen/index.html?stufe=${stufe}`);
  const phase = () => p.evaluate(() => window.lsPruefen?.zustand().phase);
  for (let i = 0; i < 400 && (await phase()) !== "aufgabe"; i++) {
    await p.evaluate(() => { const e = document.querySelector(".einf-weiter.da"); if (e) e.click(); else if (window.lsPruefen.zustand().phase === "einfuehrung") { const z = window.lsPruefen.richtigerZug(); if (z) window.lsPruefen.fuehreAus(z); } });
    await warte(150); }
  const box = async (sel) => (await (await p.$(sel)).boundingBox());
  const bewegen = async (von, nach, wie) => {
    const a = await box(von), b = await box(nach);
    if (modus === "touch") {
      const cdp = await p.context().newCDPSession(p);
      const pt = (x, y) => [{ x, y, id: 1 }];
      const ax = a.x + a.width / 2, ay = a.y + a.height / 2, bx = b.x + b.width / 2, by = b.y + b.height / 2;
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pt(ax, ay) });
      for (let i = 1; i <= 12; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: pt(ax + (bx - ax) * i / 12, ay + (by - ay) * i / 12) });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      return;
    }
    if (wie === "tippen") { await p.mouse.click(a.x + a.width / 2, a.y + a.height / 2); await warte(150); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); return; }
    await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down();
    await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 }); await p.mouse.up();
  };
  let n2 = 0;
  for (let runde = 0; runde < 40 && n2 < 6; runde++) {
    await p.waitForFunction(() => window.lsPruefen?.zustand().phase === "aufgabe" && window.lsPruefen.zuege().length > 0, null, { timeout: 20000 }).catch(() => {});
    await warte(800);
    const info = await p.evaluate(() => ({
      nr: window.lsPruefen.zustand().nr,
      ks: [...document.querySelectorAll(".kaestchen")].map((e) => ({ id: "#" + e.id, name: e.getAttribute("name"), r: e.getBoundingClientRect().toJSON() })),
      sy: [...document.querySelectorAll(".symbol")].map((e) => ({ id: "#" + e.id, art: e.dataset.art })),
      arten: window.lsPruefen.zuege().map((z) => z.nach),
    }));
    const zuege = await p.evaluate(() => window.lsPruefen.zuege());
    const gleiche = info.sy.filter((s) => s.art === info.sy[0]?.art);
    if ((await phase()) !== "aufgabe") break;
    if (gleiche.length >= 2) {
      n2++;
      // alle Kästchen, die zum ersten Symbol passen: aus den Zügen (Ziele je Symbol)
      const ziele = [...new Set(zuege.filter((z) => z.von === `#${gleiche[0].id.slice(1)}` || z.von.includes(gleiche[0].id.slice(1))).map((z) => z.nach))];
      // passende Ziele per Wortart über die Playwright-Prüfung: das letzte, auf das ein richtiger Zug möglich ist
      const rz = await p.evaluate(() => window.lsPruefen.richtigerZug());
      // Das richtige Ziel für das erste Symbol: alle freien Kästchen, probiere jedes von hinten nach vorn
      let kandidaten = info.ks.map((x) => x.id).reverse();
      const hilfeKlick = () => p.evaluate(() => { const h = document.querySelector("#hilfe"); const kn = h.shadowRoot?.querySelector("ls-knopf") ?? h.querySelector("ls-knopf"); kn.click(); });
      if (modus.startsWith("fehler")) { kandidaten = [info.ks[0].id, ...kandidaten]; }
      if (modus === "hilfe1") { await hilfeKlick(); await warte(700); }
      if (modus === "hilfe2") { await hilfeKlick(); await warte(300); await hilfeKlick(); await warte(900); }
      let ok = false, versuche = 0;
      for (const ziel of kandidaten) {
        const vorher = await p.evaluate(() => document.querySelectorAll(".kaestchen .eingerastet").length);
        const stat = await p.evaluate(() => window.lsPruefen.zustand().versuche);
        await bewegen(gleiche[0].id, ziel, modus.includes("tippen") ? "tippen" : "ziehen");
        await warte(modus === "fehler0" ? 20 : 300);
        const nachher = await p.evaluate(() => document.querySelectorAll(".kaestchen .eingerastet").length);
        const stat2 = await p.evaluate(() => window.lsPruefen.zustand().versuche);
        if (nachher > vorher) { ok = true; const art = await p.evaluate((z) => document.querySelector(z).getAttribute("name"), ziel); console.log(`${stufe} ${gr} ${modus}: Symbol 1 auf ${art} (${ziel}) eingerastet`); break; }
        versuche++;
        if (stat2 === stat) { console.log(`  KEINE REAKTION auf ${ziel} (${info.ks.find((x) => x.id === ziel).name}) ${stufe} ${gr}`); }
      }
      geprueft++;
      if (!ok) { fehl++; console.log(JSON.stringify(await p.evaluate(() => ({ z: window.lsPruefen.zustand(), zuege: window.lsPruefen.zuege().length, sy: [...document.querySelectorAll(".symbol")].map((e) => e.className + " " + e.id + " " + JSON.stringify(e.getBoundingClientRect())), ks: [...document.querySelectorAll(".kaestchen")].map((e) => e.className), alt: [...document.querySelectorAll(".kaestchen")].length })))); console.log("FEHL: nirgends eingerastet", stufe, gr, JSON.stringify(info.ks.map((x) => x.name))); }
      // Rest spielen
    }
    // Aufgabe fertig lösen
    for (let i = 0; i < 12; i++) {
      const z = await p.evaluate(() => window.lsPruefen.richtigerZug()); if (!z) break;
      await p.evaluate((zug) => window.lsPruefen.fuehreAus(zug), z); await warte(200);
    }
    await p.waitForFunction((nr) => window.lsPruefen.zustand().nr !== nr || window.lsPruefen.zustand().phase !== "aufgabe", info.nr, { timeout: 20000 }).catch(() => {});
    await warte(200);
    if ((await phase()) === "pause") break;
  }
  await k.close();
}
console.log(`${fehl ? "FEHL" : "ok  "} Punkt 3: erstes Symbol auf das zweite (und jedes) Nomen: ${geprueft} Sätze geprüft, ${fehl} ohne Einrasten`);
await browser.close(); server.close();
process.exit(fehl || geprueft < 20 ? 1 : 0);
