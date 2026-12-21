import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const speicher = new Map();
globalThis.localStorage = {
  getItem: (k) => (speicher.has(k) ? speicher.get(k) : null),
  setItem: (k, v) => speicher.set(k, String(v)),
  removeItem: (k) => speicher.delete(k),
};
globalThis.window = {};
const { K, runde, einmal, ladeLernstand } = await import("../spiele/lernsteuerung.js");
const { sofortSpeichern } = await import("../spiele/lernspiel.js");
const AA = await import("../spiele/aufgabenarten.js");

const lies = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const CTX = { plan: lies("../spiele/lernplan.json"), spiele: lies("./daten/spiele-beispiel.json") };
const lcg = (seed) => { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32; };
let datum;
const uhr = () => ({ heute: datum, jetzt: 1_000_000 });
const start = (spiel, opt = {}) => runde(spiel, { ctx: CTX, uhr, rnd: lcg(7), ...opt });
const stand = () => JSON.parse(speicher.get("lernstand-kind-1-lernplan") ?? "null");

beforeEach(() => { speicher.clear(); datum = "2026-11-13"; });

test("runde: frisch, Perlenbrücke → zerlegen-2, einfuehrungFaellig", async () => {
  const r = await start("perlenbruecke");
  assert.equal(r.thema.id, "zerlegen-2");
  assert.equal(r.thema.neu, true);
  assert.equal(r.modus, "thema");
  assert.equal(r.einfuehrungFaellig, true);
});

test("runde: frisch, Zahlenzauber → Vorgriff rechnen-3 mit Einführung, Thema wird dran", async () => {
  const r = await start("zahlenzauber");
  assert.equal(r.thema.id, "rechnen-3");
  assert.equal(r.modus, "vorgriff");
  assert.equal(r.einfuehrungFaellig, true);
  r.einfuehrungGesehen();
  r.naechste();
  await r.ende();
  assert.equal(stand().themen["rechnen-3"].z, "dran");
  assert.equal(stand().themen["rechnen-3"].e, "2026-11-13");
  const r2 = await start("zahlenzauber");
  assert.equal(r2.thema.id, "rechnen-3");
  assert.equal(r2.modus, "thema");
  assert.equal(r2.einfuehrungFaellig, false);
});

test("runde: abgebrochen vor einfuehrungGesehen → nächster Start wieder Einführung, Thema in Sicht", async () => {
  const r = await start("perlenbruecke");
  await r.ende();
  const s = stand();
  assert.ok(!s?.themen?.["zerlegen-2"]?.z, "Thema nicht gestartet");
  assert.ok(!s?.themen?.["zerlegen-2"]?.e);
  const r2 = await start("perlenbruecke");
  assert.equal(r2.thema.id, "zerlegen-2");
  assert.equal(r2.einfuehrungFaellig, true);
});

test("runde: Einführung gesehen, dann erstes naechste startet das Thema mit der Probe", async () => {
  const r = await start("perlenbruecke");
  r.einfuehrungGesehen();
  assert.equal(r.einfuehrungFaellig, false);
  await sofortSpeichern();
  assert.equal(stand().themen["zerlegen-2"].e, "2026-11-13");
  assert.ok(!stand().themen["zerlegen-2"].z);
  const a = r.naechste();
  assert.equal(a.stufe, "kopf");
  await r.ende();
  assert.equal(stand().themen["zerlegen-2"].z, "dran");
  const r2 = await start("perlenbruecke");
  assert.equal(r2.einfuehrungFaellig, false);
});

test("runde: halbe Probe abgebrochen → nicht gekonnt, nächster Start übt auf material", async () => {
  // zerlegen-2 und -3 gekonnt: zerlegen-4 hat drei Probe-Aufgaben
  speicher.set("lernstand-kind-1-lernplan", JSON.stringify({ version: 1, migriert: 1, verlauf: [], aufgaben: {},
    themen: { "zerlegen-2": { z: "kann-ich", e: "2026-11-01", k: "2026-11-02" }, "zerlegen-3": { z: "kann-ich", e: "2026-11-01", k: "2026-11-02" } } }));
  const r = await start("perlenbruecke");
  assert.equal(r.thema.id, "zerlegen-4");
  r.einfuehrungGesehen();
  const a = r.naechste();
  r.melde(a.ziel.key, { ok: true, hilfe: 0, ms: 1000 });
  await r.ende();
  assert.equal(stand().themen["zerlegen-4"].z, "dran");
  assert.equal(stand().themen["zerlegen-4"].p, undefined);   // ohne Probe-offen-Kennzeichen
  const r2 = await start("perlenbruecke");
  assert.equal(r2.thema.id, "zerlegen-4");
  assert.equal(r2.thema.neu, false);
  assert.equal(r2.thema.stufe, "material");
  assert.equal(r2.einfuehrungFaellig, false);
  assert.equal(r2.naechste().stufe, "material");
});

test("runde: melde nach Mitternacht nutzt neues Datum", async () => {
  const r = await start("perlenbruecke");
  r.einfuehrungGesehen();
  const a = r.naechste();
  datum = "2026-11-14";
  r.melde(a.ziel.key, { ok: false, hilfe: 0, ms: 4000 });
  await r.ende();
  assert.equal(stand().aufgaben[a.ziel.key].t, "2026-11-14");
});

test("runde: nurAnsehen speichert nichts", async () => {
  const r = await start("perlenbruecke", { nurAnsehen: true });
  r.einfuehrungGesehen();
  const a = r.naechste();
  r.melde(a.ziel.key, { ok: true, hilfe: 0, ms: 1000 });
  await r.ende();
  assert.equal(speicher.has("lernstand-kind-1-lernplan"), false);
});

test("runde: ende speichert vor dem Auflösen", async () => {
  const r = await start("perlenbruecke");
  r.einfuehrungGesehen();
  const a = r.naechste();
  r.melde(a.ziel.key, { ok: true, hilfe: 0, ms: 1000 });
  await r.ende();
  assert.ok(stand().aufgaben[a.ziel.key]);
  await sofortSpeichern();
});

const mini = (id, voraus, zahl) => ({ id, name: id, sprich: id, strang: "mathe", voraussetzungen: voraus,
  aufgaben: { art: "zerlegung", zahl }, stufen: ["material", "vorstellung", "kopf"], einfuehrung: { vorlage: "x.json" }, tempo: true, eltern: "" });
const MINI = {
  plan: { themen: [mini("t1", [], 5), mini("t2", ["t1"], 6)] },
  spiele: { spiele: [
    { id: "a", arten: [{ art: "zerlegung", zahlen: [5, 5], stufen: ["material", "vorstellung", "kopf"] }] },
    { id: "b", arten: [{ art: "zerlegung", zahlen: [6, 6], stufen: ["material", "vorstellung", "kopf"] }] },
  ] },
};
const setzeStand = (themen) => speicher.set("lernstand-kind-1-lernplan", JSON.stringify({ version: 1, migriert: 1, verlauf: [], aufgaben: {}, themen }));
const gekonnt = { z: "kann-ich", e: "2026-11-01", k: "2026-11-02" };

test("runde: einfuehrungGesehen ohne Thema tut nichts", async () => {
  setzeStand({ t1: gekonnt, t2: gekonnt });
  const r = await runde("a", { ctx: MINI, uhr, rnd: lcg(3) });
  assert.equal(r.thema, null);
  r.einfuehrungGesehen();
  await r.ende();
  assert.deepEqual(Object.keys(stand().themen).sort(), ["t1", "t2"]);
});

test("runde: hinweisSpiel nennt anderes Spiel mit neuem Thema", async () => {
  setzeStand({ t1: gekonnt });
  const r = await runde("a", { ctx: MINI, uhr, rnd: lcg(3) });
  assert.equal(r.modus, "wiederholung");
  assert.deepEqual(await r.ende(), { hinweisSpiel: "b", gekonnt: null });
});

test("runde: hinweisSpiel null ohne neues Thema im anderen Spiel", async () => {
  setzeStand({ t1: gekonnt, t2: gekonnt });
  const r = await runde("a", { ctx: MINI, uhr, rnd: lcg(3) });
  assert.equal(r.modus, "wiederholung");
  assert.deepEqual(await r.ende(), { hinweisSpiel: null, gekonnt: null });
});

test("luecken-Skript: Ausgabe enthält 'ohne Spiel: Zehnerfeld: 5 und noch'", () => {
  const out = execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/luecken.mjs", import.meta.url))], { encoding: "utf8" });
  assert.match(out, /ohne Spiel: Zehnerfeld: 5 und noch/);
});

// ---------- Befunde aus dem Gesamtreview ----------

// spielt eine Runde wie das Spiel: Einführung ansehen, sauber antworten bis Rundenende oder gekonnt
async function spieleRunde(spiel, opt = {}) {
  const r = await start(spiel, opt);
  if (r.einfuehrungFaellig) r.einfuehrungGesehen();
  let ereignis = null;
  for (let a; (a = r.naechste());) { ereignis = r.melde(a.ziel.key, { ok: true, hilfe: 0, ms: 1000 }); if (ereignis?.typ === "gekonnt") break; }
  const ende = await r.ende();
  return { r, ereignis, ende };
}

test("Befund 1: frisch, erst Zahlenzauber, dann Perlenbrücke → nach zerlegen-2 kommt zerlegen-3 (nicht Wiederholung)", async () => {
  const z = await start("zahlenzauber");
  assert.equal(z.modus, "vorgriff");
  z.einfuehrungGesehen(); z.naechste(); await z.ende();
  assert.equal(stand().themen["rechnen-3"].z, "dran");
  const { r, ereignis, ende } = await spieleRunde("perlenbruecke");
  assert.equal(r.thema.id, "zerlegen-2"); assert.equal(r.modus, "thema");
  // ende() meldet das gekonnte Thema für den Bildschirm „Gekonnt“ (Name und Sprechname aus dem Lernplan)
  assert.equal(ende.gekonnt?.id, "zerlegen-2");
  assert.ok(ende.gekonnt.name && ende.gekonnt.sprich);
  assert.deepEqual(ereignis, { typ: "gekonnt", thema: "zerlegen-2" });
  const r2 = await start("perlenbruecke");
  assert.equal(r2.thema.id, "zerlegen-3");
  assert.equal(r2.modus, "thema");
});

test("Befund 2: einmal() liefert den Wunsch nur beim ersten Aufruf", () => {
  const w = einmal("zerlegen-3");
  assert.equal(w(), "zerlegen-3");
  assert.equal(w(), null);
  assert.equal(w(), null);
  assert.equal(einmal(null)(), null);
});

test("Befund 2: ?thema= gilt nur für die erste Runde der Seite", async () => {
  setzeStand({ "zerlegen-2": gekonnt, "zerlegen-3": gekonnt });
  const wunsch = einmal("zerlegen-3"); // so wie das Spiel beim Laden der Seite
  const r1 = await start("perlenbruecke", { wunsch: wunsch() });
  assert.equal(r1.thema.id, "zerlegen-3"); assert.equal(r1.modus, "wiederholung");
  await r1.ende();
  const r2 = await start("perlenbruecke", { wunsch: wunsch() });
  assert.equal(r2.thema.id, "zerlegen-4"); assert.equal(r2.modus, "thema");
});

// zerlegen-2 und -3 gekonnt: zerlegen-4 hat drei Probe-Aufgaben
const vorZerlegen4 = () => setzeStand({ "zerlegen-2": gekonnt, "zerlegen-3": gekonnt });

test("Befund 3: Abbruch in der ersten Probe-Aufgabe (ohne melde) → nächster Start wieder Probe, ohne Einführung", async () => {
  vorZerlegen4();
  const r = await start("perlenbruecke");
  assert.equal(r.thema.id, "zerlegen-4");
  r.einfuehrungGesehen();
  assert.equal(r.naechste().stufe, "kopf");
  await r.ende();
  assert.equal(stand().themen["zerlegen-4"].z, "dran");
  assert.equal(stand().themen["zerlegen-4"].pb, undefined);
  const r2 = await start("perlenbruecke");
  assert.equal(r2.thema.id, "zerlegen-4");
  assert.equal(r2.einfuehrungFaellig, false);
  assert.equal(r2.thema.stufe, "kopf");
  const a = r2.naechste();
  assert.equal(a.stufe, "kopf"); assert.deepEqual(a.auch, []); // Probe: ohne weitere Wahl
});

test("Befund 3: nach einer Probe-Antwort abgebrochen → pb gesetzt, nächster Start auf der untersten Stufe; Probe-Ende löscht pb", async () => {
  vorZerlegen4();
  const r = await start("perlenbruecke");
  r.einfuehrungGesehen();
  const a = r.naechste();
  r.melde(a.ziel.key, { ok: true, hilfe: 0, ms: 1000 });
  await r.ende();
  assert.equal(stand().themen["zerlegen-4"].pb, 1);
  const r2 = await start("perlenbruecke");
  assert.equal(r2.thema.stufe, "material");
  const b = r2.naechste();
  assert.equal(b.stufe, "material");
  r2.melde(b.ziel.key, { ok: true, hilfe: 0, ms: 1000 }); await r2.ende();
  assert.equal(stand().themen["zerlegen-4"].stufe, "material");
  assert.equal(stand().themen["zerlegen-4"].pb, undefined, "mit gespeicherter Stufe ist pb erledigt");
  // Probe bis zum Ende: pb weg
  speicher.clear(); vorZerlegen4();
  const { ereignis } = await spieleRunde("perlenbruecke");
  assert.deepEqual(ereignis, { typ: "gekonnt", thema: "zerlegen-4" });
  assert.equal(stand().themen["zerlegen-4"].pb, undefined);
  // Probe mit Fehler: pb weg
  speicher.clear(); vorZerlegen4();
  const r3 = await start("perlenbruecke");
  r3.einfuehrungGesehen();
  r3.melde(r3.naechste().ziel.key, { ok: false, hilfe: 0, ms: 1000 });
  await r3.ende();
  assert.equal(stand().themen["zerlegen-4"].pb, undefined);
  assert.equal(stand().themen["zerlegen-4"].stufe, "material");
});

test("Befund 7: themen.html zeigt bei Ladefehler einen kurzen Text und protokolliert", () => {
  const html = readFileSync(new URL("../spiele/themen.html", import.meta.url), "utf8");
  assert.match(html, /catch \(e\) \{ protokoll\("themen: " \+ e\); zeigeFehler\(\); return; \}/);
  assert.match(html, /function zeigeFehler\(\)/);
  assert.doesNotMatch(html, /\balert\(|\bconfirm\(/);
});

test("runde: beginneZeit setzt den Rundenbeginn neu", async () => {
  let jetzt = 1_000_000;
  const r = await runde("perlenbruecke", { ctx: CTX, uhr: () => ({ heute: datum, jetzt }), rnd: lcg(7) });
  jetzt = 1_000_000 + K.RUNDE_MS - 10_000; // Einführung hat lange gedauert
  assert.equal(r.naechste(), null, "ohne beginneZeit zählt die Einführung zur Runde");
  r.beginneZeit();
  assert.ok(r.naechste(), "ab beginneZeit läuft die volle Runde");
});

// ---------- Themen mit einer einzigen Aufgabe: die Runde geht nach „gekonnt“ weiter (Christian, 2026-12-02) ----------

const schreibThema = (id, voraus, zeichen) => ({ id, name: `Name ${id}`, sprich: `Sprich ${id}`, strang: "schreiben", voraussetzungen: voraus,
  aufgaben: { art: "schreiben", zeichen: [zeichen] }, stufen: ["material", "vorstellung", "kopf"], eltern: "" });
const EINZEL = {
  plan: { themen: [schreibThema("e1", [], "schwung-senkrecht"), schreibThema("e2", ["e1"], "schwung-waagerecht")] },
  spiele: { spiele: [{ id: "sw", arten: [{ art: "schreiben", stufen: ["material", "vorstellung", "kopf"] }] }] },
};

test("runde: Thema mit einer Aufgabe gekonnt → nächstes Thema in derselben Runde, r.thema folgt, Gekonnt zeigt das zuletzt gekonnte", async () => {
  setzeStand({ e1: { z: "dran", stufe: "kopf", e: "2026-11-01", seit: "2026-11-01", k: "", frei: 0, v: [] } });
  const r = await runde("sw", { ctx: EINZEL, uhr, rnd: lcg(3) });
  assert.equal(r.thema.id, "e1");
  const a = r.naechste();
  assert.equal(a.neuesThema, undefined);
  assert.deepEqual(r.melde(a.ziel.key, { ok: true, hilfe: 0, ms: 1000 }), { typ: "gekonnt", thema: "e1" });
  const b = r.naechste();
  assert.ok(b, "die Runde geht weiter");
  assert.deepEqual(b.neuesThema, { id: "e2", name: "Name e2" });
  assert.equal(b.ziel.thema, "e2");
  assert.equal(r.thema.id, "e2");
  await sofortSpeichern();
  assert.equal(stand().themen.e2.z, "dran");
  assert.deepEqual(r.melde(b.ziel.key, { ok: true, hilfe: 0, ms: 1000 }), { typ: "gekonnt", thema: "e2" });
  assert.equal(r.naechste(), null);
  const ende = await r.ende();
  assert.equal(ende.gekonnt?.id, "e2");
});

// --- Rundenende „Werk“ (Spiel zuerst, Christian 2026-12-21): Ein Spiel mit "rundenende": "werk" in spiele.json
// beendet die Runde selbst, wenn sein Werk fertig ist. Die Lernsteuerung liefert bis dahin Stoff: keine Rundenzeit,
// kein Ende bei „gekonnt“ (der Stoff wechselt im Hintergrund), und die Einführung ist nur beim ersten Start fällig.
const { bedient } = await import("../spiele/lernsteuerung.js");
const WERKSPIEL = { id: "werkspiel", kategorie: "mathe", arten: [{ art: "rechnen", max: 100, gleiche: false, stufen: ["kopf"] }], rundenende: "werk" };
const CTXW = { plan: CTX.plan, spiele: { ...CTX.spiele, spiele: [...CTX.spiele.spiele, WERKSPIEL] } };
let jetztW = 1_000_000;
const uhrW = () => ({ heute: datum, jetzt: jetztW });
const startW = (spiel, opt = {}) => runde(spiel, { ctx: CTXW, uhr: uhrW, rnd: lcg(7), ...opt });
const spieleRichtig = (r, n) => {
  const a = [];
  for (let i = 0; i < n; i++) { const x = r.naechste(); a.push(x); if (!x) break; r.melde(x.ziel.key, { ok: true, hilfe: 0, ms: 1000 }); }
  return a;
};
const alleGekonnt = () => setzeStand(Object.fromEntries(CTXW.plan.themen.filter((t) => bedient(CTXW, "werkspiel", t.id)).map((t) => [t.id, { z: "kann-ich", k: "2026-11-01", stufe: "kopf" }])));

test("werk: nach der Rundenzeit kommt weiter ein Angebot, im alten Spiel nicht", async () => {
  jetztW = 1_000_000;
  const w = await startW("werkspiel");
  const a = await startW("zahlenzauber");
  assert.equal(w.werk, true);
  assert.equal(a.werk, false);
  w.beginneZeit();
  a.beginneZeit();
  jetztW += K.RUNDE_MS + 1;
  assert.ok(w.naechste());
  assert.equal(a.naechste(), null);
});

test("werk: gekonnt beendet die Runde nicht, der Stoff wechselt", async () => {
  const r = await startW("werkspiel");
  const erstes = r.thema.id;
  const a = spieleRichtig(r, 12);
  assert.equal(a.filter(Boolean).length, 12);
  await sofortSpeichern();
  assert.ok(Object.values(stand().themen).filter((t) => t.z === "kann-ich").length >= 2);
  assert.notEqual(r.thema.id, erstes);
});

test("werk: altes Spiel endet bei gekonnt wie bisher (Gegenprobe)", async () => {
  const r = await startW("zahlenzauber");
  assert.ok(spieleRichtig(r, 12).includes(null));
});

test("werk: ein Fehlversuch kommt wieder und setzt nichts zurück", async () => {
  alleGekonnt(); // Wiederholung: keine Probe, die den Fehlversuch anders behandelt
  setzeStand({ ...stand().themen, "rechnen-10": { z: "dran", stufe: "kopf", seit: "2026-11-01" } });
  const r = await startW("werkspiel");
  const x = r.naechste();
  r.melde(x.ziel.key, { ok: false, hilfe: 0, ms: 1000 });
  const keys = spieleRichtig(r, K.WIEDER_NACH[1] + 2).map((y) => y?.ziel.key);
  assert.ok(keys.includes(x.ziel.key), `${x.ziel.key} kam nicht wieder: ${keys}`);
});

test("werk: sind alle Themen des Spiels gekonnt, kommt Wiederholung über die alte Grenze hinaus", async () => {
  alleGekonnt();
  const r = await startW("werkspiel");
  assert.equal(r.modus, "wiederholung");
  assert.equal(spieleRichtig(r, 12).filter(Boolean).length, 12); // WIEDERHOLUNG_MAX ist 8
});

test("werk: gibt es nichts anzubieten, liefert naechste() null statt eines Fehlers", async () => {
  const leer = { plan: CTX.plan, spiele: { ...CTX.spiele, spiele: [{ id: "leerwerk", kategorie: "mathe", arten: [], rundenende: "werk" }] } };
  const r = await runde("leerwerk", { ctx: leer, uhr, rnd: lcg(7) });
  assert.equal(r.werk, true);
  assert.equal(r.naechste(), null);
});

test("werk: ersterStart nur, bis ein Thema des Spiels die Einführung gesehen hat", async () => {
  const r1 = await startW("werkspiel");
  assert.equal(r1.ersterStart, true);
  r1.einfuehrungGesehen();
  spieleRichtig(r1, 12); // der Stoff wechselt
  await sofortSpeichern();
  assert.equal((await startW("werkspiel")).ersterStart, false);
  assert.equal((await startW("zahlenzauber")).ersterStart, false); // altes Spiel: immer false
});

test("werk: ersterStart endet auch, wenn die Runde als Wiederholung beginnt", async () => {
  alleGekonnt();
  const r1 = await startW("werkspiel");
  assert.equal(r1.ersterStart, true);
  r1.einfuehrungGesehen();
  await sofortSpeichern();
  assert.equal((await startW("werkspiel")).ersterStart, false);
});

// Schlussprüfung 2026-12-21: Vorgriff vor Wiederholung auch beim Start, „gekonnt“ am Stand statt am flüchtigen
// Ereignis, und fällige Wiederholungen bleiben im Werk erhalten (verteilt über Tage, L3).
const { markiereGekonnt, neuerStand } = await import("../spiele/lernsteuerung.js");
const kannIch = (ids) => Object.fromEntries(ids.map((id) => [id, { z: "kann-ich", k: "2026-11-01", stufe: "kopf" }]));

test("werk: der Start wählt das nächste offene Thema vor der Wiederholung, das alte Spiel nicht", async () => {
  setzeStand(kannIch(["rechnen-3", "rechnen-4", "rechnen-5"]));
  const w = await startW("werkspiel");
  assert.equal(w.thema?.id, "rechnen-6");
  assert.equal(w.modus, "vorgriff");
  setzeStand(kannIch(["rechnen-3", "rechnen-4", "rechnen-5"]));
  assert.equal((await startW("zahlenzauber")).modus, "wiederholung");
});

test("werk: gekonnt wird am Stand erkannt, auch wenn danach noch eine Meldung kommt", async () => {
  const r = await startW("werkspiel");
  let erste = null, ereignis = null;
  for (let i = 0; i < 6 && !ereignis; i++) {
    const x = r.naechste();
    erste ??= x;
    ereignis = r.melde(x.ziel.key, { ok: true, hilfe: 0, ms: 1000 });
  }
  assert.deepEqual(ereignis, { typ: "gekonnt", thema: "rechnen-3" });
  r.melde(erste.ziel.key, { ok: true, hilfe: 0, ms: 1000 }); // eine zweite Meldung vor dem nächsten Angebot
  assert.equal(r.naechste().ziel.thema, "rechnen-4");
});

test("werk: fällige Wiederholungen kommen nach den ersten Zügen dazu", async () => {
  const s = neuerStand();
  markiereGekonnt(s, "rechnen-3", "2026-11-01", CTXW); // Aufgaben in Fach 1, seit zwölf Tagen fällig
  s.themen["rechnen-4"] = { z: "dran", stufe: "kopf", seit: "2026-11-12" };
  speicher.set("lernstand-kind-1-lernplan", JSON.stringify(s));
  const r = await startW("werkspiel");
  assert.equal(r.thema.id, "rechnen-4");
  const themen = spieleRichtig(r, 2 * K.WERK_ZUEGE).map((x) => x?.ziel.thema);
  assert.ok(!themen.includes(undefined), `Runde endete: ${themen}`);
  assert.ok(themen.slice(0, 6).every((t) => t !== "rechnen-3"), `zu früh: ${themen}`);
  assert.ok(themen.includes("rechnen-3"), `keine Wiederholung: ${themen}`);
});
