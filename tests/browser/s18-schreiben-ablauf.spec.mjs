// Browser-Prüfung zur Rückmeldung von Christian zu S18 (2026-12-06), was man nur im Ablauf sieht:
//   Punkt 1: Zeigen – Nachfahren – Selbst; vor dem ersten Strich des Kindes wurde immer das ganze Zeichen gezeigt.
//   Punkt 3: Eine aufliegende Hand (Touch mit großer Auflagefläche) stört den laufenden Strich nicht.
//   Punkt 4: Kein Abbruch mitten im Schreiben: pointercancel, fremde Kontakte und Teilstriche bewerten nie; bewertet wird erst,
//            wenn das ganze Zeichen geschrieben ist und der Stift 0,8 s oben bleibt.
//
//   NODE_PATH=/private/tmp/claude-501/pw/node_modules node tests/browser/s18-schreiben-ablauf.spec.mjs [--belege <ordner>]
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
const nur = process.argv.includes("--punkt") ? process.argv[process.argv.indexOf("--punkt") + 1] : null;
let fehler = 0;
const pruefe = (name, ok, was = "") => { if (!ok) fehler++; console.log(`${ok ? "ok  " : "FEHL"} ${name}${ok ? "" : ` ${was}`}`); };

const heute = new Date().toLocaleDateString("sv");
const dran = (stufe) => ({ z: "dran", stufe, e: heute, seit: heute, k: "", frei: 0, v: [] });
const gekonnt = { z: "kann-ich", e: heute, k: heute };

const server = await starteServer(WURZEL);
const url = `http://127.0.0.1:${/** @type {any} */ (server.address()).port}/${SPIEL}`;
const browser = await starteStumm(pw.chromium, {});

const zustand = (p) => p.evaluate(() => /** @type {any} */ (window).lsPruefen.zustand());
const bild = async (p, name) => { if (BELEGE) await p.screenshot({ path: resolve(BELEGE, name) }); };
const dicht = (striche) => striche.map((s) => (s.length < 2 ? s : s.flatMap((q, n) => (n === 0 ? [q] : Array.from({ length: 8 }, (_, k) => [s[n - 1][0] + ((q[0] - s[n - 1][0]) * (k + 1)) / 8, s[n - 1][1] + ((q[1] - s[n - 1][1]) * (k + 1)) / 8])))));
const vorlage = (key, stufe) => dicht(vorlageImBlatt(aufgabenVon({ art: "schreiben", zeichen: [key.replace("schreiben:", "")] })[0].daten, stufe));

/** Öffnet das Spiel mit einem Lernstand (Thema auf einer Stufe), spielt die Einführung durch und wartet auf die erste Aufgabe. */
async function oeffne(stufe, thema = "schwung-senkrecht") {
  const k = await browser.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: true });
  await k.addInitScript(([s]) => {
    /** @type {any} */ (window).__LS_PRUEFEN__ = true;
    if (!localStorage.getItem("lernstand-kind-1-lernplan")) localStorage.setItem("lernstand-kind-1-lernplan", JSON.stringify(s));
    // Alle Sätze der Blase mitschreiben (Prüfung: nie „Versuch es noch einmal“ mitten im Schreiben).
    setInterval(() => {
      const b = document.getElementById("blase");
      const t = b && /** @type {any} */ (b).text;
      const w = /** @type {any} */ (window);
      w.__saetze ??= [];
      if (t && w.__saetze[w.__saetze.length - 1] !== t) w.__saetze.push(t);
    }, 30);
  }, [{ version: 1, migriert: 1, verlauf: [], aufgaben: {}, themen: { stifthaltung: gekonnt, [thema]: dran(stufe) } }]);
  const p = await k.newPage();
  await p.goto(url);
  for (let n = 0; n < 400; n++) {
    if ((await zustand(p)).phase === "aufgabe") break;
    await p.evaluate(() => {
      const ps = /** @type {any} */ (window).lsPruefen;
      const w = /** @type {any} */ (window);
      // immer nur ein Zug auf einmal (sonst schreiben mehrere Züge durcheinander)
      if (ps.zustand().phase === "einfuehrung" && !w.__zug) { const z = ps.richtigerZug(); if (z) w.__zug = Promise.resolve(ps.fuehreAus(z)).finally(() => { w.__zug = null; }); }
    });
    await p.waitForTimeout(150);
  }
  return p;
}

/** Wartet, bis das Kind schreiben darf (nach Zeigen und Wechseln der Schritte). */
async function warteSchreibbar(p, schritt = null) {
  for (let n = 0; n < 200; n++) {
    const z = await zustand(p);
    if (z.phase === "aufgabe" && z.schritt !== "zeigen" && z.eingabe !== false && (!schritt || z.schritt === schritt)) return z;
    await p.waitForTimeout(60);
  }
  return zustand(p);
}

/** Zeiger auf das Blatt: Striche in Haus-Einheiten (Blatt 640 × 300). Optionen: Art, Zeiger, Fläche, ob der letzte Strich unten bleibt. */
async function schreibe(p, striche, { art = "pen", id = 21, halte = false, pause = 0, flaeche = null, schluss = "up" } = {}) {
  await p.evaluate(async ([striche, art, id, halte, pause, flaeche, schluss]) => {
    const z = document.getElementById("zeile");
    const r = z.getBoundingClientRect();
    const pt = ([x, y]) => ({ clientX: r.left + (x / 640) * r.width, clientY: r.top + (y / 300) * r.height });
    const f = flaeche ? { width: flaeche, height: flaeche } : {};
    const ev = (typ, q) => new PointerEvent(typ, { bubbles: true, cancelable: true, pointerId: id, isPrimary: true, pointerType: art, button: 0, ...f, ...pt(q) });
    const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));
    for (const [n, s] of striche.entries()) {
      z.dispatchEvent(ev("pointerdown", s[0]));
      for (const q of s.slice(1)) { z.dispatchEvent(ev("pointermove", q)); await warte(8); }
      if (halte && n === striche.length - 1) return;
      z.dispatchEvent(ev(n === striche.length - 1 && schluss === "cancel" ? "pointercancel" : "pointerup", s[s.length - 1]));
      await warte(40 + (n < striche.length - 1 ? pause : 0));
    }
  }, [striche, art, id, halte, pause, flaeche, schluss]);
}
/** Ein einzelnes Zeigerereignis. */
const ereignis = (p, typ, punkt, o = {}) => p.evaluate(([typ, punkt, o]) => {
  const z = document.getElementById("zeile");
  const r = z.getBoundingClientRect();
  z.dispatchEvent(new PointerEvent(typ, { bubbles: true, cancelable: true, isPrimary: true, button: 0, pointerType: "pen", pointerId: 21, clientX: r.left + (punkt[0] / 640) * r.width, clientY: r.top + (punkt[1] / 300) * r.height, ...o }));
}, [typ, punkt, o]);
const saetze = (p) => p.evaluate(() => /** @type {any} */ (window).__saetze ?? []);
const nochmal = async (p) => (await saetze(p)).some((t) => /Versuch es noch einmal/.test(t));
const ergebnisse = (p) => p.evaluate(() => /** @type {any} */ (window).__ergebnisse ?? []);

/** Spielt Aufgaben mit dem richtigen Zug, bis die gesuchte dran ist. */
async function zuAufgabe(p, key) {
  for (let n = 0; n < 60; n++) {
    const z = await warteSchreibbar(p);
    if (process.env.S18_DEBUG) console.log(JSON.stringify(z));
    if (z.aufgabe === key && z.phase === "aufgabe") return true;
    await p.evaluate(() => { const ps = /** @type {any} */ (window).lsPruefen; const zug = ps.richtigerZug(); if (zug) return ps.fuehreAus(zug); });
    await p.waitForTimeout(300);
  }
  return false;
}
async function oeffneBei(stufe, thema, key) {
  const p = await oeffne(stufe, thema);
  await p.evaluate(() => { document.addEventListener("ls-ergebnis", (e) => { const w = /** @type {any} */ (window); (w.__ergebnisse ??= []).push(/** @type {any} */ (e).detail); }); });
  const da = await zuAufgabe(p, key);
  return da ? p : null;
}

/** Wartet, bis die Aufgabe (oder, beim Nachfahren, der Schritt) gelungen ist: Phase folge oder Schritt „selbst“. */
async function warteGeloest(p, ms = 6000) {
  const t0 = Date.now();
  const von = (await zustand(p)).schritt;
  while (Date.now() - t0 < ms) {
    const z = await zustand(p);
    if (z.phase !== "aufgabe" || (von === "nachfahren" && z.schritt === "selbst")) return true;
    await p.waitForTimeout(60);
  }
  return false;
}

// =========================================== Punkt 4 und 3 ===========================================
if (!nur || nur === "4") {
  // (a) pointercancel mitten im Strich: kein Urteil, der Strich bleibt stehen, setzt der Stift wieder an, geht er weiter.
  {
    const p = await oeffneBei("material", "schwung-senkrecht", "schreiben:schwung-senkrecht");
    pruefe("(a) Aufgabe schwung-senkrecht bereit", !!p);
    if (p) {
      await warteSchreibbar(p, "nachfahren").catch(() => null);
      const v = vorlage("schreiben:schwung-senkrecht", "material");
      const halb = [v[0].slice(0, Math.floor(v[0].length * 0.55))];
      await schreibe(p, halb, { schluss: "cancel" });
      await p.waitForTimeout(450);
      const z1 = await zustand(p);
      const spuren = await p.evaluate(() => document.querySelectorAll("#spur-kind path").length);
      pruefe("(a) nach pointercancel: kein Fehlversuch, kein „Versuch es noch einmal“", z1.versuche === 0 && !(await nochmal(p)), JSON.stringify(z1));
      pruefe("(a) der abgebrochene Strich bleibt stehen", spuren > 0, `Pfade: ${spuren}`);
      // der Stift setzt nahe am Ende wieder auf: derselbe Strich geht weiter
      const rest = [v[0].slice(Math.floor(v[0].length * 0.55) - 1)];
      await schreibe(p, rest, { id: 22 });
      const fertig = await warteGeloest(p, 5000);
      const ze = await zustand(p);
      pruefe("(a) der weitergeführte Strich wird als ein Strich gewertet: gelöst ohne Fehlversuch", fertig && ze.versuche === 0 && !(await nochmal(p)), JSON.stringify(ze));
      await p.context().close();
    }
  }

  // (a) auch bei einem Bogen (o): pointercancel bei 40 % bewertet nie
  {
    const p = await oeffneBei("material", "druck-klein-o", "schreiben:o");
    if (p) {
      await warteSchreibbar(p, "nachfahren").catch(() => null);
      const v = vorlage("schreiben:o", "material");
      await schreibe(p, [v[0].slice(0, Math.floor(v[0].length * 0.4))], { schluss: "cancel" });
      // länger als WEITER_MS: auch wenn der Stift nicht weiterschreibt, wird der halbe Strich nie bewertet (Christian 2026-12-06)
      await p.waitForTimeout(3800);
      const z1 = await zustand(p);
      pruefe("(a) o: nach pointercancel bei 40 % auch nach 3,8 s kein Fehlversuch, kein „Versuch es noch einmal“", z1.versuche === 0 && !(await nochmal(p)), JSON.stringify(z1));
      await p.context().close();
    }
  }

  // (b) / Punkt 3: eine aufliegende Hand (großer Touch) und ein fremder Kontakt stören den laufenden Strich nicht.
  {
    const p = await oeffneBei("material", "schwung-senkrecht", "schreiben:schwung-senkrecht");
    if (p) {
      await warteSchreibbar(p, "nachfahren").catch(() => null);
      const v = vorlage("schreiben:schwung-senkrecht", "material");
      const s = v[0];
      const mitte = Math.floor(s.length / 2);
      await schreibe(p, [s.slice(0, mitte)], { halte: true });
      // Hand: großer Touch, anderer Zeiger, drückt, bewegt sich, wird gehoben und abgebrochen
      await ereignis(p, "pointerdown", [400, 150], { pointerType: "touch", pointerId: 90, width: 90, height: 80 });
      await ereignis(p, "pointermove", [420, 170], { pointerType: "touch", pointerId: 90, width: 90, height: 80 });
      await ereignis(p, "pointerup", [420, 170], { pointerType: "touch", pointerId: 90, width: 90, height: 80 });
      await ereignis(p, "pointerdown", [500, 100], { pointerType: "touch", pointerId: 91, width: 85, height: 85 });
      await ereignis(p, "pointercancel", [500, 100], { pointerType: "touch", pointerId: 91, width: 85, height: 85 });
      // ein zweiter kleiner Kontakt während des Strichs (anderer Zeiger) ändert ebenfalls nichts
      await ereignis(p, "pointerdown", [300, 120], { pointerType: "touch", pointerId: 92, width: 10, height: 10 });
      await ereignis(p, "pointerup", [300, 120], { pointerType: "touch", pointerId: 92, width: 10, height: 10 });
      await p.waitForTimeout(250);
      const z1 = await zustand(p);
      pruefe("(b)/3 fremde Kontakte (Hand, zweiter Zeiger) beenden und bewerten den Strich nicht", z1.phase === "aufgabe" && z1.versuche === 0 && !(await nochmal(p)), JSON.stringify(z1));
      // der Strich läuft weiter und endet mit seinem eigenen pointerup
      for (const q of s.slice(mitte)) { await ereignis(p, "pointermove", q, { pointerId: 21 }); }
      await ereignis(p, "pointerup", s[s.length - 1], { pointerId: 21 });
      const fertig = await warteGeloest(p, 5000);
      const ze = await zustand(p);
      pruefe("(b)/3 danach gelöst ohne Fehlversuch (die Hand hat nicht mitgeschrieben)", fertig && ze.versuche === 0, JSON.stringify(ze));
      await p.context().close();
    }
  }

  // (c) Bewertet wird erst beim ganzen Zeichen: ziffer-7 auf kopf: der erste Strich ist schon über 80 % der Länge.
  for (const stufe of ["kopf", "material"]) {
    const p = await oeffneBei(stufe, "ziffern-schreiben-gerade", "schreiben:ziffer-7");
    pruefe(`(c) ziffer-7 auf ${stufe} bereit`, !!p);
    if (!p) continue;
    await warteSchreibbar(p, stufe === "kopf" ? "selbst" : "nachfahren").catch(() => null);
    const v = vorlage("schreiben:ziffer-7", stufe === "kopf" ? "kopf" : "material");
    // nur der erste Strich, dann Pause 1,6 s: nie „Versuch es noch einmal“, kein Fehlversuch
    await schreibe(p, [v[0]]);
    await p.waitForTimeout(1600);
    const z1 = await zustand(p);
    pruefe(`(c) ziffer-7 auf ${stufe}: nach dem ersten von zwei Strichen kein Urteil`, z1.phase === "aufgabe" && z1.versuche === 0 && !(await nochmal(p)), JSON.stringify(z1));
    // der zweite Strich folgt: erst 0,8 s nach dem Abheben kommt das Urteil
    await schreibe(p, [v[1]]);
    await p.waitForTimeout(450);
    const z2 = await zustand(p);
    pruefe(`(c) ziffer-7 auf ${stufe}: 0,45 s nach dem letzten Strich ist noch nichts bewertet`, z2.phase === "aufgabe", JSON.stringify(z2));
    const fertig = await warteGeloest(p, 4000);
    const z3 = await zustand(p);
    pruefe(`(c) ziffer-7 auf ${stufe}: nach 0,8 s bewertet, gelöst`, fertig && z3.versuche === 0, JSON.stringify(z3));
    await p.context().close();
  }

  // (c) Setzt der Stift innerhalb der 0,8 s wieder auf, geht es weiter (kein Urteil dazwischen).
  {
    const p = await oeffneBei("material", "druck-klein-t", "schreiben:t");
    if (p) {
      await warteSchreibbar(p, "nachfahren").catch(() => null);
      const v = vorlage("schreiben:t", "material");
      await schreibe(p, [v[0]]);
      await p.waitForTimeout(500);
      const z1 = await zustand(p);
      pruefe("(c) zwischen zwei Strichen (0,5 s) kein Urteil", z1.phase === "aufgabe" && z1.versuche === 0 && !(await nochmal(p)), JSON.stringify(z1));
      await schreibe(p, v.slice(1), { id: 23 });
      const fertig = await warteGeloest(p, 4000);
      pruefe("(c) t mit Pause zwischen den Strichen: gelöst ohne Fehlversuch", fertig && (await zustand(p)).versuche === 0);
      await p.context().close();
    }
  }
}

// =========================================== Punkt 1 ===========================================
if (!nur || nur === "1") {
  for (const stufe of ["material", "vorstellung", "kopf"]) {
    const p = await oeffne(stufe, "druck-klein-t");
    const schritte = new Set();
    const ersteZeichen = await p.evaluate(() => /** @type {any} */ (window).lsPruefen.zustand());
    pruefe(`1 ${stufe}: Aufgabe da`, ersteZeichen.phase === "aufgabe", JSON.stringify(ersteZeichen));
    // Zeigen: mitten in der Bewegung ein Bild
    let z = await zustand(p);
    pruefe(`1 ${stufe}: die Aufgabe beginnt mit dem Schritt „zeigen“`, z.schritt === "zeigen", JSON.stringify(z));
    schritte.add(z.schritt);
    await p.waitForTimeout(900);
    await bild(p, `punkt1-${stufe}-1-zeigen.png`);
    // während des Zeigens schreibt das Kind nicht: ein Strich bleibt ohne Tinte
    const vor = (await zustand(p)).aufgabe;
    const v = vorlage(vor, stufe);
    await schreibe(p, [v[0].slice(0, 6)]);
    const tinteWaehrendZeigen = await p.evaluate(() => document.querySelectorAll("#spur-kind path[data-kind]").length);
    pruefe(`1 ${stufe}: während des Zeigens schreibt das Kind nicht`, tinteWaehrendZeigen === 0, `Kindpfade: ${tinteWaehrendZeigen}`);
    // die Schritte durchlaufen; jeweils ein Bild
    for (let n = 0; n < 120; n++) {
      z = await zustand(p);
      schritte.add(z.schritt);
      if (z.schritt !== "zeigen") break;
      await p.waitForTimeout(80);
    }
    const erwartet = stufe === "material" ? "nachfahren" : "selbst";
    pruefe(`1 ${stufe}: nach dem Zeigen folgt „${erwartet}“`, z.schritt === erwartet, JSON.stringify(z));
    z = await warteSchreibbar(p, erwartet);
    await p.waitForTimeout(250);
    await bild(p, `punkt1-${stufe}-2-${erwartet}.png`);
    const kopfVerdeckt = await p.evaluate(() => { const g = document.getElementById("vorbild"); return g ? getComputedStyle(g).opacity : null; });
    if (stufe === "kopf") pruefe("1 kopf: das Vorbild ist beim Schreiben verdeckt", kopfVerdeckt === "0", String(kopfVerdeckt));
    else if (stufe === "vorstellung") pruefe("1 vorstellung: das Vorbild bleibt sichtbar", kopfVerdeckt === "1", String(kopfVerdeckt));
    // nachfahren (material), dann selbst
    for (let runde = 0; runde < 3; runde++) {
      z = await zustand(p);
      schritte.add(z.schritt);
      if (z.schritt === "nachfahren") {
        const gv = vorlage(z.aufgabe, "material");
        await schreibe(p, gv, { id: 30 + runde });
        z = await warteSchreibbar(p, "selbst");
        schritte.add(z.schritt);
        await p.waitForTimeout(250);
        pruefe("1 material: nach dem Nachfahren folgt „selbst“ (leere Zeile, Vorbild klein)", z.schritt === "selbst" && (await p.evaluate(() => getComputedStyle(document.getElementById("vorbild")).opacity)) === "1", JSON.stringify(z));
        await bild(p, "punkt1-material-3-selbst.png");
        continue;
      }
      if (z.schritt === "selbst") {
        const gv = vorlage(z.aufgabe, stufe === "kopf" ? "kopf" : stufe);
        await schreibe(p, gv, { id: 40 + runde });
        if (stufe === "kopf") {
          await p.waitForTimeout(1600); // 0,2 s Abriss-Fenster, 0,8 s oben, dann aufdecken
          await bild(p, "punkt1-kopf-3-aufgedeckt.png");
          const auf = await p.evaluate(() => { const g = document.getElementById("vorbild"); return g ? getComputedStyle(g).opacity : null; });
          pruefe("1 kopf: nach dem Schreiben wird das Vorbild aufgedeckt", Number(auf) > 0.98, String(auf));
        }
        break;
      }
    }
    const erwartetSchritte = stufe === "material" ? ["zeigen", "nachfahren", "selbst"] : ["zeigen", "selbst"];
    pruefe(`1 ${stufe}: Schritte ${erwartetSchritte.join(" – ")}`, erwartetSchritte.every((s) => schritte.has(s)), [...schritte].join(","));
    // Der Schritt-Anzeiger
    const anz = await p.evaluate(() => { const a = document.getElementById("schritte"); return a ? [...a.children].map((c) => c.getAttribute("data-schritt") + ":" + c.getAttribute("aria-current")) : null; });
    pruefe(`1 ${stufe}: Schritt-Anzeiger mit drei Symbolen`, !!anz && anz.length === 3, JSON.stringify(anz));
    await p.context().close();
  }

  // Über ein paar Aufgaben aller Stufen: vor dem ersten Strich des Kindes wurde immer das ganze Zeichen gezeigt.
  for (const stufe of ["material", "vorstellung", "kopf"]) {
    const p = await oeffne(stufe, "druck-klein-l-i");
    let angenommen = 0;
    for (let n = 0; n < 6; n++) {
      await warteSchreibbar(p);
      await p.evaluate(() => { const ps = /** @type {any} */ (window).lsPruefen; const zug = ps.richtigerZug(); if (zug) return ps.fuehreAus(zug); });
      for (let m = 0; m < 80; m++) { const z = await zustand(p); if (z.phase !== "aufgabe" || z.schritt === "selbst") break; await p.waitForTimeout(60); }
      angenommen++;
      await p.waitForTimeout(300);
    }
    const z = await zustand(p);
    pruefe(`1 ${stufe}: ohne Zeigen hat nie ein Strich begonnen (Zähler ${z.ohneZeigen}, Aufgaben ${z.nr})`, z.ohneZeigen === 0 && z.striche > 0, JSON.stringify(z));
    pruefe(`1 ${stufe}: jedes Mal wurden alle Striche der Vorlage gezeigt`, z.zeigenVollstaendig === true, JSON.stringify(z));
    void angenommen;
    await p.context().close();
  }
}

// Reparatur nach Prüfstand: Ein zusätzlicher Tipp (oder Strich) nach dem letzten Strich, bevor die 0,8 s um sind, darf die Bewertung
// nicht verschlucken (das wilde Kind hing sonst in der Einführung, weil nie bewertet wurde).
if (!nur || nur === "5") {
  for (const [stufe, thema, key] of [["material", "schwung-senkrecht", "schreiben:schwung-senkrecht"], ["kopf", "schwung-senkrecht", "schreiben:schwung-senkrecht"]]) {
    const p = await oeffneBei(stufe, thema, key);
    pruefe(`5 ${stufe}: Aufgabe bereit`, !!p);
    if (!p) continue;
    await warteSchreibbar(p, stufe === "material" ? "nachfahren" : "selbst");
    const v = vorlage(key, stufe);
    const nr = (await zustand(p)).nr;
    await schreibe(p, v);
    await p.waitForTimeout(300);
    await schreibe(p, [[[300, 150], [301, 150]]], { id: 31 }); // ein Tipp mitten im Blatt, vor Ablauf der 0,8 s
    let weiter = false;
    for (let n = 0; n < 60 && !weiter; n++) { const z = await zustand(p); weiter = z.nr !== nr || z.phase !== "aufgabe" || z.schritt === "selbst" && stufe === "material"; await p.waitForTimeout(100); }
    pruefe(`5 ${stufe}: nach einem Tipp zwischen letztem Strich und Urteil wird trotzdem bewertet`, weiter, JSON.stringify(await zustand(p)));
    await p.context().close();
  }
}

// Der Punkt des i zuerst getippt: der Strich dazu darf nicht für immer „daneben“ sein; das Zeichen wird nach 0,8 s bewertet (Reihenfolge).
if (!nur || nur === "5") {
  const p = await oeffneBei("material", "druck-klein-l-i", "schreiben:i");
  pruefe("5 i: Aufgabe bereit", !!p);
  if (p) {
    await warteSchreibbar(p, "nachfahren");
    const v = vorlage("schreiben:i", "material");
    const punkt = v.find((s) => s.length === 1) ?? v[1];
    const strich = v.find((s) => s.length > 1);
    await schreibe(p, [[punkt[0], punkt[0]]], { id: 41 });
    await p.waitForTimeout(200);
    await schreibe(p, [strich], { id: 42 });
    let bewertet = false;
    for (let n = 0; n < 50 && !bewertet; n++) { const z = await zustand(p); bewertet = z.versuche >= 1 || z.phase !== "aufgabe"; await p.waitForTimeout(100); }
    pruefe("5 i: erst der Punkt, dann der Strich: das Zeichen wird bewertet statt für immer daneben zu bleiben", bewertet, JSON.stringify(await zustand(p)));
    await p.context().close();
  }
}

// Hilfe, die schon beim Zeigen getippt wird, gilt später: nach Stufe 2 trägt das Blatt den Sonnenring (.markiert).
if (!nur || nur === "6") {
  for (const stufe of ["material", "kopf"]) {
    const p = await oeffne(stufe, "schwung-senkrecht");
    for (let n = 0; n < 100 && (await zustand(p)).schritt !== "zeigen"; n++) await p.waitForTimeout(40);
    const beimZeigen = (await zustand(p)).schritt === "zeigen";
    await p.evaluate(() => document.getElementById("hilfe").dispatchEvent(new CustomEvent("hilfe")));
    await p.waitForTimeout(300);
    await p.evaluate(() => document.getElementById("hilfe").dispatchEvent(new CustomEvent("hilfe")));
    await p.waitForTimeout(200);
    const markiert = await p.evaluate(() => !!document.querySelector("#feld.markiert"));
    pruefe(`6 ${stufe}: Hilfe Stufe 2 beim Zeigen getippt, Sonnenring liegt am Blatt (beim Zeigen: ${beimZeigen})`, beimZeigen && markiert);
    const z = await warteSchreibbar(p);
    await p.waitForTimeout(300);
    pruefe(`6 ${stufe}: der Sonnenring bleibt, wenn das Kind schreiben darf`, z.eingabe !== false && await p.evaluate(() => !!document.querySelector("#feld.markiert")));
    await p.context().close();
  }
}

// =========================================== Punkt 7: nach „Anleitung“ wieder Zeigen – Nachfahren – Selbst ===========================================
if (!nur || nur === "7") {
  const p = await oeffneBei("material", "schwung-senkrecht", "schreiben:schwung-senkrecht");
  if (p) {
    await warteSchreibbar(p, "nachfahren").catch(() => null);
    await p.evaluate(() => document.getElementById("anleitung")?.click());
    let z = null;
    const schritte = [];
    for (let i = 0; i < 600; i++) {
      z = await zustand(p);
      if (z.phase === "einfuehrung") {
        const weiter = await p.evaluate(() => { const k = document.querySelector(".einf-weiter.da"); if (k) k.click(); return !!k; });
        if (!weiter) { const zug = await p.evaluate(() => window.lsPruefen.richtigerZug()); if (zug) await p.evaluate((x) => window.lsPruefen.fuehreAus(x), zug); }
      } else if (z.phase === "aufgabe" && i > 5) {
        if (!schritte.includes(z.schritt)) schritte.push(z.schritt);
        if (z.schritt === "nachfahren" && schritte.length) break;
      }
      await p.waitForTimeout(100);
    }
    pruefe("7 nach „Anleitung“ beginnt die Aufgabe wieder mit Zeigen", schritte[0] === "zeigen", JSON.stringify(schritte));
    await p.context().close();
  }
}

// =========================================== Punkt 8: Gerät meldet große Flächen (Christian 2026-12-10) ===========================================
if (!nur || nur === "8") {
  // (i) ein Finger mit 45 px gemeldeter Fläche schreibt
  {
    const p = await oeffneBei("material", "schwung-senkrecht", "schreiben:schwung-senkrecht");
    if (p) {
      await warteSchreibbar(p, "nachfahren").catch(() => null);
      await schreibe(p, vorlage("schreiben:schwung-senkrecht", "material"), { art: "touch", flaeche: 45, id: 31 });
      const fertig = await warteGeloest(p, 5000);
      const z = await zustand(p);
      pruefe("8 Finger mit 45 px Fläche schreibt und löst die Aufgabe", fertig && z.versuche === 0, JSON.stringify(z));
      await p.context().close();
    }
  }
  // (ii) die Hand liegt zuerst auf (80 px), dann schreibt die Stiftspitze (meldet sich als touch, 20 px)
  {
    const p = await oeffneBei("material", "schwung-senkrecht", "schreiben:schwung-senkrecht");
    if (p) {
      await warteSchreibbar(p, "nachfahren").catch(() => null);
      await ereignis(p, "pointerdown", [520, 260], { pointerType: "touch", pointerId: 40, width: 80, height: 80 });
      await ereignis(p, "pointermove", [522, 262], { pointerType: "touch", pointerId: 40, width: 80, height: 80 });
      await schreibe(p, vorlage("schreiben:schwung-senkrecht", "material"), { art: "touch", flaeche: 20, id: 41 });
      await ereignis(p, "pointerup", [522, 262], { pointerType: "touch", pointerId: 40, width: 80, height: 80 });
      const fertig = await warteGeloest(p, 5000);
      const z = await zustand(p);
      pruefe("8 Hand liegt zuerst auf, die Stiftspitze schreibt trotzdem, ohne Fehlversuch", fertig && z.versuche === 0 && !(await nochmal(p)), JSON.stringify(z));
      await p.context().close();
    }
  }
}

// =========================================== Punkt 9: Hand und Stift gleich groß (Christians Gerät, Protokoll 2026-12-13) ===========================================
if (!nur || nur === "9") {
  const G = { pointerType: "touch", width: 50, height: 50, pressure: 0.5 };
  // (i) die Hand liegt zuerst auf und ruht, dann schreibt der Stift (beide 50 × 50)
  {
    const p = await oeffneBei("material", "schwung-senkrecht", "schreiben:schwung-senkrecht");
    if (p) {
      await warteSchreibbar(p, "nachfahren").catch(() => null);
      await ereignis(p, "pointerdown", [560, 270], { ...G, pointerId: 50 });
      await ereignis(p, "pointermove", [562, 271], { ...G, pointerId: 50 });
      await schreibe(p, vorlage("schreiben:schwung-senkrecht", "material"), { art: "touch", flaeche: 50, id: 51 });
      await ereignis(p, "pointerup", [562, 271], { ...G, pointerId: 50 });
      const fertig = await warteGeloest(p, 5000);
      const z = await zustand(p);
      pruefe("9 Hand ruht zuerst (50 px), der Stift (50 px) schreibt trotzdem, ohne Fehlversuch", fertig && z.versuche === 0 && !(await nochmal(p)), JSON.stringify(z));
      await p.context().close();
    }
  }
  // (ii) ein kurzer Tupfer der Hand neben dem Startpunkt, gleich danach der echte Strich: er zählt
  {
    const p = await oeffneBei("material", "schwung-senkrecht", "schreiben:schwung-senkrecht");
    if (p) {
      await warteSchreibbar(p, "nachfahren").catch(() => null);
      await ereignis(p, "pointerdown", [500, 250], { ...G, pointerId: 60 });
      await ereignis(p, "pointermove", [501, 250], { ...G, pointerId: 60 });
      await ereignis(p, "pointerup", [501, 250], { ...G, pointerId: 60 });
      await schreibe(p, vorlage("schreiben:schwung-senkrecht", "material"), { art: "touch", flaeche: 50, id: 61 });
      const fertig = await warteGeloest(p, 5000);
      const z = await zustand(p);
      pruefe("9 Tupfer der Hand daneben verschluckt den echten Strich danach nicht", fertig && z.versuche === 0, JSON.stringify(z));
      await p.context().close();
    }
  }
}

// =========================================== Punkt 10: Stift reißt ab und springt (Protokoll 2026-12-13, Brücke) ===========================================
if (!nur || nur === "10") {
  const G = { pointerType: "touch", width: 50, height: 50, pressure: 0.5 };
  // (i) der Strich reißt alle paar Punkte kurz ab (pointerup, 80 ms Pause, pointerdown am selben Ort)
  {
    const p = await oeffneBei("material", "schwung-senkrecht", "schreiben:schwung-senkrecht");
    if (p) {
      await warteSchreibbar(p, "nachfahren").catch(() => null);
      const s = vorlage("schreiben:schwung-senkrecht", "material")[0];
      const stueck = Math.max(2, Math.floor(s.length / 5));
      for (let i = 0, id = 70; i < s.length - 1; i += stueck, id++) {
        const teil = s.slice(i, Math.min(s.length, i + stueck + 1));
        await ereignis(p, "pointerdown", teil[0], { ...G, pointerId: id });
        for (const q of teil.slice(1)) await ereignis(p, "pointermove", q, { ...G, pointerId: id });
        await ereignis(p, "pointerup", teil[teil.length - 1], { ...G, pointerId: id });
        await p.waitForTimeout(80);
      }
      const fertig = await warteGeloest(p, 5000);
      const z = await zustand(p);
      pruefe("10 ein Strich mit fünf kurzen Abrissen zählt als ein Strich und löst die Aufgabe", fertig && z.versuche === 0 && !(await nochmal(p)), JSON.stringify(z));
      await p.context().close();
    }
  }
  // (ii) die Position springt zwischendurch zur Hand und zurück (dieselbe Kennung)
  {
    const p = await oeffneBei("material", "schwung-senkrecht", "schreiben:schwung-senkrecht");
    if (p) {
      await warteSchreibbar(p, "nachfahren").catch(() => null);
      const s = vorlage("schreiben:schwung-senkrecht", "material")[0];
      await ereignis(p, "pointerdown", s[0], { ...G, pointerId: 80 });
      for (const [i, q] of s.slice(1).entries()) {
        await ereignis(p, "pointermove", q, { ...G, pointerId: 80 });
        if (i % 3 === 1) await ereignis(p, "pointermove", [590, 280], { ...G, pointerId: 80 });
      }
      await ereignis(p, "pointerup", s[s.length - 1], { ...G, pointerId: 80 });
      const fertig = await warteGeloest(p, 5000);
      const z = await zustand(p);
      pruefe("10 Sprünge der Position zur Hand werden verworfen, der Strich löst die Aufgabe", fertig && z.versuche === 0, JSON.stringify(z));
      await p.context().close();
    }
  }
}

await browser.close();
server.close();
console.log(fehler ? `\n${fehler} Prüfung(en) fehlgeschlagen` : "\nalles ok");
process.exit(fehler ? 1 : 0);
