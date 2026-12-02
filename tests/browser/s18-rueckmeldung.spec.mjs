// Browser-Prüfung zur Rückmeldung von Christian zu S18 (2026-12-02), nur was man in Bewegung sieht:
//   Punkt 1: Hebt das Kind zu früh ab, fährt Lena nach etwa 1,5 s die fehlenden Striche gepunktet vor (mit festem Satz).
//   Punkt 2: Auf der Stufe vorstellung fährt Lena einmal die ganze Reihe vor, bevor ihre Spur verweht.
//   Punkt 4: Finger schreiben, „Stift aktiv“ schaltet sich beim ersten Stiftsignal ein und per Tippen wieder aus.
//
//   NODE_PATH=/private/tmp/claude-501/pw/node_modules node tests/browser/s18-rueckmeldung.spec.mjs [--belege <ordner>]
// Kein Teil von `npm test` (braucht Playwright); beendet sich mit Code 1, sobald etwas fehlschlägt. Stumm (stumm.mjs).
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { starteServer } from "./server.mjs";
import { starteStumm } from "./stumm.mjs";
import { aufgabenVon } from "../../spiele/aufgabenarten.js";
import { vorlageImBlatt } from "../../spiele/schreiben/s18-selbst-schreiben-strichfolge-sehen-frei-schreiben/logik.js";

const require = createRequire(import.meta.url);
const pw = require("playwright");
const WURZEL = resolve(fileURLToPath(import.meta.url), "../../..");
const SPIEL = "spiele/schreiben/s18-selbst-schreiben-strichfolge-sehen-frei-schreiben/index.html";
const i = process.argv.indexOf("--belege");
const BELEGE = i > 0 ? resolve(process.argv[i + 1]) : null;
if (BELEGE) mkdirSync(BELEGE, { recursive: true });
let fehler = 0;
const pruefe = (name, ok, was = "") => { if (!ok) fehler++; console.log(`${ok ? "ok  " : "FEHL"} ${name}${ok ? "" : ` ${was}`}`); };

const heute = new Date().toLocaleDateString("sv");
const dran = (stufe) => ({ z: "dran", stufe, e: heute, seit: heute, k: "", frei: 0, v: [] });
const gekonnt = { z: "kann-ich", e: heute, k: heute };

const server = await starteServer(WURZEL);
const url = `http://127.0.0.1:${/** @type {any} */ (server.address()).port}/${SPIEL}`;
const browser = await starteStumm(pw.chromium, {});

/** Öffnet das Spiel mit einem Lernstand (Thema schwung-senkrecht auf einer Stufe) und wartet bis zur ersten Aufgabe. */
async function oeffne(stufe, thema = "schwung-senkrecht") {
  const k = await browser.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: true });
  await k.addInitScript(([s]) => {
    /** @type {any} */ (window).__LS_PRUEFEN__ = true;
    if (!localStorage.getItem("lernstand-kind-1-lernplan")) localStorage.setItem("lernstand-kind-1-lernplan", JSON.stringify(s));
  }, [{ version: 1, migriert: 1, verlauf: [], aufgaben: {}, themen: { stifthaltung: gekonnt, [thema]: dran(stufe) } }]);
  const p = await k.newPage();
  await p.goto(url);
  for (let n = 0; n < 400; n++) {
    if (await p.evaluate(() => /** @type {any} */ (window).lsPruefen?.zustand().phase) === "aufgabe") break;
    await p.evaluate(() => {
      const ps = /** @type {any} */ (window).lsPruefen;
      if (ps.zustand().phase === "einfuehrung") { const z = ps.richtigerZug(); if (z) ps.fuehreAus(z); }
    });
    await p.waitForTimeout(150);
  }
  return p;
}

/** Zeiger auf das Blatt: Striche in Haus-Einheiten (Blatt 640 × 300) als pointerdown/move/up. */
async function schreibe(p, striche, { art = "pen", id = 21, halte = false } = {}) {
  await p.evaluate(async ([striche, art, id, halte]) => {
    const z = document.getElementById("zeile");
    const r = z.getBoundingClientRect();
    const pt = ([x, y]) => ({ clientX: r.left + (x / 640) * r.width, clientY: r.top + (y / 300) * r.height });
    const ev = (typ, q) => new PointerEvent(typ, { bubbles: true, cancelable: true, pointerId: id, isPrimary: true, pointerType: art, button: 0, ...pt(q) });
    const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));
    for (const [n, s] of striche.entries()) {
      z.dispatchEvent(ev("pointerdown", s[0]));
      for (const q of s.slice(1)) { z.dispatchEvent(ev("pointermove", q)); await warte(8); }
      if (halte && n === striche.length - 1) return;
      z.dispatchEvent(ev("pointerup", s[s.length - 1]));
      await warte(40);
    }
  }, [striche, art, id, halte]);
}

const lenaSpur = (p) => p.evaluate(() => {
  const k = [...document.querySelectorAll("#spur-lena circle")];
  const xs = k.map((c) => Number(c.getAttribute("cx")));
  return { n: k.length, min: xs.length ? Math.min(...xs) : null, max: xs.length ? Math.max(...xs) : null };
});
const blase = (p) => p.evaluate(() => document.getElementById("blase")?.shadowRoot?.querySelector(".text")?.textContent?.replace(/\s+/g, " ").trim() ?? "");
/** Wartet, bis Lenas Vorführung vorbei und ihre Spur verweht ist. */
async function warteBisSpurWeg(p) {
  for (let n = 0; n < 80; n++) { if ((await lenaSpur(p)).n === 0 && n > 5) return; await p.waitForTimeout(150); }
}
const bild = async (p, name) => { if (BELEGE) await p.screenshot({ path: resolve(BELEGE, name) }); };

// ---------- Punkt 2: die Reihe auf vorstellung ----------
{
  const p = await oeffne("vorstellung");
  const st = await p.evaluate(() => /** @type {any} */ (window).lsPruefen.zustand());
  pruefe("Punkt 2: Aufgabe schwung-senkrecht auf vorstellung", st.aufgabe === "schreiben:schwung-senkrecht" && st.lernstufe === "vorstellung", JSON.stringify(st));
  await p.waitForTimeout(1250);
  await bild(p, "punkt2-reihe-lena-faehrt.png");
  await p.waitForTimeout(550);
  const s = await lenaSpur(p);
  pruefe("Punkt 2: Lena hat die ganze Reihe (drei Striche nebeneinander) vorgefahren", s.n > 0 && s.max - s.min > 100, JSON.stringify(s));
  await p.context().close();
}

// ---------- Punkt 1: nie Stille nach einem zu kurzen Versuch ----------
/** Die Vorlage einer Aufgabe im Blatt, dicht abgetastet (wie ein Stift). */
const vorlage = (zeichen, stufe) => vorlageImBlatt(aufgabenVon({ art: "schreiben", zeichen: [zeichen] })[0].daten, stufe);
const dicht = (striche) => striche.map((s) => (s.length < 2 ? s : s.flatMap((q, n) => (n === 0 ? [q] : Array.from({ length: 8 }, (_, k) => [s[n - 1][0] + ((q[0] - s[n - 1][0]) * (k + 1)) / 8, s[n - 1][1] + ((q[1] - s[n - 1][1]) * (k + 1)) / 8])))));
{
  const p = await oeffne("vorstellung");
  await warteBisSpurWeg(p); // Lenas Vorführung der Reihe ist vorbei, ihre Spur verweht
  const v = vorlage("schwung-senkrecht", "vorstellung");
  await schreibe(p, dicht([v[0]])); // nur ein Strich von dreien
  const t0 = Date.now();
  await p.waitForTimeout(900);
  const vorher = await lenaSpur(p);
  pruefe("Punkt 1: nach 0,9 s ist es noch still (Lena wartet etwa 1,5 s)", vorher.n === 0 && !/Lena malt/.test(await blase(p)), JSON.stringify(vorher));
  await p.waitForTimeout(1500 - (Date.now() - t0) + 1100);
  await bild(p, "punkt1-lena-malt-noch-zwei.png");
  const mitten = await lenaSpur(p);
  pruefe("Punkt 1: Lena fährt die fehlenden Striche gepunktet vor", mitten.n > 0, JSON.stringify(mitten));
  pruefe("Punkt 1: der feste Satz „Lena malt noch zwei.“", /Lena malt noch zwei\./.test(await blase(p)), await blase(p));
  await p.waitForTimeout(2200);
  const spaeter = await lenaSpur(p);
  pruefe("Punkt 1: die Spur der fehlenden Striche reicht über zwei weitere Striche", spaeter.n === 0 || spaeter.min >= 170, JSON.stringify(spaeter));
  await p.context().close();
}
{
  const p = await oeffne("vorstellung");
  await warteBisSpurWeg(p);
  const v = vorlage("schwung-senkrecht", "vorstellung");
  await schreibe(p, dicht([v[0], v[1]]));
  await p.waitForTimeout(2200);
  pruefe("Punkt 1: bei zwei von drei „Lena malt noch einen.“", /Lena malt noch einen\./.test(await blase(p)), await blase(p));
  await p.context().close();
}
{
  const p = await oeffne("material", "druck-klein-o");
  const v = vorlage("o", "material");
  await schreibe(p, dicht([v[0].slice(0, Math.ceil(v[0].length / 2))]));
  await p.waitForTimeout(2300);
  pruefe("Punkt 1: auch auf material, ein zu kurzer Strich – „Lena malt noch einen.“", /Lena malt noch einen\./.test(await blase(p)), await blase(p));
  await p.context().close();
}

// ---------- Punkt 3: ein Thema mit einer Aufgabe ist gekonnt, die Runde geht mit dem nächsten Thema weiter ----------
{
  const p = await oeffne("kopf");
  const v = vorlage("schwung-senkrecht", "kopf");
  await schreibe(p, dicht(v)); // ein Strich auf kopf ist richtig → gekonnt (eine Aufgabe, kk)
  let st;
  for (let n = 0; n < 60; n++) {
    st = await p.evaluate(() => /** @type {any} */ (window).lsPruefen.zustand());
    if (st.aufgabe && st.aufgabe !== "schreiben:schwung-senkrecht" && st.phase === "aufgabe") break;
    await p.waitForTimeout(150);
    if (n === 8) await bild(p, "punkt3-themenwechsel-szene.png");
  }
  const thema = await p.evaluate(() => document.getElementById("leiste")?.getAttribute("thema"));
  pruefe("Punkt 3: nach gekonnt kommt in derselben Runde ein anderes Thema", st.phase === "aufgabe" && st.aufgabe !== "schreiben:schwung-senkrecht", JSON.stringify(st));
  pruefe("Punkt 3: die Themenzeile zeigt das neue Thema", thema && thema !== "Regen fällt", String(thema));
  await bild(p, "punkt3-neues-thema.png");
  await p.context().close();
}

// ---------- Grenze G6: Lenas Vorfahrt auf kopf ist Hilfe, zählt nicht als gekonnt ----------
{
  const p = await oeffne("kopf");
  const v = vorlage("schwung-senkrecht", "kopf");
  await schreibe(p, dicht([v[0]])); // nur ein Strich von dreien
  await p.waitForTimeout(1500 + 1800);
  pruefe("G6: auf kopf malt Lena die fehlenden Striche", /Lena malt noch/.test(await blase(p)), await blase(p));
  const hilfeStufe = await p.evaluate(() => /** @type {any} */ (window).lsPruefen.zustand().hilfeStufe);
  pruefe("G6: nach Lenas Vorfahrt gilt die Aufgabe als mit Hilfe (hilfeStufe > 0)", hilfeStufe > 0, String(hilfeStufe));
  await schreibe(p, dicht(v)); // das Kind zieht sie nach
  for (let n = 0; n < 40; n++) { // bis die Aufgabe gemeldet ist (die Runde geht weiter)
    if ((await p.evaluate(() => /** @type {any} */ (window).lsPruefen.zustand())).aufgabe !== "schreiben:schwung-senkrecht") break;
    await p.waitForTimeout(150);
  }
  const ls = await p.evaluate(() => JSON.parse(localStorage.getItem("lernstand-kind-1-lernplan") ?? "{}"));
  const t = ls.themen?.["schwung-senkrecht"];
  pruefe("G6: das Thema ist danach nicht „kann ich“", t?.z !== "kann-ich", JSON.stringify(t));
  pruefe("G6: kein richtiger Versuch ohne Hilfe im Lernstand", !(t?.v ?? []).includes(1), JSON.stringify(t));
  await p.context().close();
}

// ---------- Punkt 4: Finger schreiben, Stift aktiv schaltet sich ein und per Tippen aus ----------
{
  const p = await oeffne("material");
  await warteBisSpurWeg(p);
  const knopf = () => p.evaluate(() => document.getElementById("stift-knopf")?.getAttribute("aria-pressed"));
  // Die Einführung des Prüfstands schreibt mit einem synthetischen Stift: dort hat sich „Stift aktiv“ schon eingeschaltet.
  await p.evaluate(() => document.getElementById("stift-knopf")?.click());
  pruefe("Punkt 4: Tippen schaltet Stift aktiv aus", (await knopf()) === "false", String(await knopf()));
  const v = vorlage("schwung-senkrecht", "material");
  await schreibe(p, dicht(v), { art: "touch", id: 31 });
  await p.waitForTimeout(150);
  const strich = await p.evaluate(() => document.querySelectorAll("#spur-kind path").length);
  pruefe("Punkt 4: mit ausgeschaltetem Stift schreibt der Finger", strich > 0 || (await p.evaluate(() => /** @type {any} */ (window).lsPruefen.zustand().phase)) !== "aufgabe", `Striche: ${strich}`);
  await p.context().close();
}
{
  // Während ein Strich läuft, zählt nur der Zeiger, der ihn begonnen hat: eine zweite Berührung (Hand) verwackelt ihn nicht.
  const p = await oeffne("kopf");
  await p.evaluate(() => document.getElementById("stift-knopf")?.click()); // aus: Finger schreibt
  const v = vorlage("schwung-senkrecht", "kopf");
  await schreibe(p, [[v[0][0], [v[0][0][0], v[0][0][1] + 40]]], { art: "touch", id: 41, halte: true }); // Strich läuft, Finger bleibt unten
  await p.evaluate(() => {
    const z = document.getElementById("zeile");
    for (const [typ, x, y] of [["pointerdown", 600, 420], ["pointermove", 640, 440], ["pointerup", 640, 440]]) z.dispatchEvent(new PointerEvent(typ, { bubbles: true, cancelable: true, pointerId: 42, isPrimary: false, pointerType: "touch", clientX: x, clientY: y }));
  });
  const pfade = await p.evaluate(() => [...document.querySelectorAll("#spur-kind path")].map((e) => e.getAttribute("d")));
  pruefe("Punkt 4: eine zweite Berührung während des Strichs ändert ihn nicht und legt keinen zweiten an", pfade.length === 1 && !/6[0-9][0-9]/.test(pfade[0]), JSON.stringify(pfade));
  await p.context().close();
}
{
  const p = await oeffne("material");
  await warteBisSpurWeg(p);
  await p.evaluate(() => document.getElementById("stift-knopf")?.click()); // aus
  await p.evaluate(() => document.getElementById("zeile")?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 5, pointerType: "pen", isPrimary: true, clientX: 700, clientY: 400 })));
  await p.evaluate(() => document.getElementById("zeile")?.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 5, pointerType: "pen", isPrimary: true, clientX: 700, clientY: 400 })));
  pruefe("Punkt 4: das erste Stiftsignal schaltet Stift aktiv von selbst ein", (await p.evaluate(() => document.getElementById("stift-knopf")?.getAttribute("aria-pressed"))) === "true");
  await p.waitForTimeout(2300); // der Hinweis kommt nur, wenn der Stift nicht eben noch da war (aufliegende Hand)
  await p.evaluate(() => document.getElementById("zeile")?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerId: 6, pointerType: "touch", isPrimary: true, clientX: 700, clientY: 450 })));
  await p.waitForTimeout(300);
  pruefe("Punkt 4: bei Stift aktiv schreibt der Finger nicht, ein kleiner Stift erscheint", (await p.evaluate(() => document.querySelectorAll("#spur-kind path").length)) === 0 && (await p.evaluate(() => document.querySelectorAll(".stift-hinweis").length)) === 1);
  await bild(p, "punkt4-stift-aktiv-finger-hinweis.png");
  await p.context().close();
}

await browser.close();
server.close();
if (fehler) { console.log(`${fehler} Fehler`); process.exit(1); }
console.log("alles ok");
