// Weg „Spiel zuerst“ (Probe-Spiel, Christian 2026-12-21): erst ein Spielzeug nach einem kleinen Heft, dann die
// Lernschicht, dann eine Prüfung mit drei Proben, Schutzregeln S1–S6 und Abschleif-Liste. Hier: Heft, Kostenphasen,
// Urteil, G14 für Spiele mit Rundenende „Werk“ und die drei Aufträge.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spielzeugHeft } from "../werkzeuge/spielbau/bauheft.mjs";
import { phaseAusTranskript } from "../werkzeuge/spielbau/abschliessen.mjs";
import { urteilWerk } from "../werkzeuge/spielbau/urteil-werk.mjs";
import { CLAUDE_PHASEN } from "../werkzeuge/kosten/kosten.mjs";
import { g14, istWerkSpiel, rundenFristMs, WERK_MAX } from "./browser/g14.mjs";

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), "..");
const lies = (p) => readFileSync(join(WURZEL, p), "utf8");
const AUFTRAG = (n) => lies(`.claude/skills/spiel-entwickeln/${n}`);

test("Spielzeug-Heft: Vorgabe, Maßstab und Stoff, keine Regeln aus spielbau.md, unter 6 000 Token", async () => {
  const h = await spielzeugHeft("M16", WURZEL, { vorgabe: "# Vorgabe von Christian\n\nHund hüpft" });
  for (const x of ["## Vorgabe von Christian", "Hund hüpft", "## Drei Proben", "## Was nie vorkommt", "## Stoff", "rechnen-3"]) assert.ok(h.includes(x), x);
  for (const x of ["§5 Grenzen", "G14", "§1 Der Spielkern"]) assert.ok(!h.includes(x), x);
  assert.ok(h.indexOf("## Vorgabe von Christian") < h.indexOf("## Drei Proben") && h.indexOf("## Drei Proben") < h.indexOf("## Stoff"));
  assert.ok(h.length / 3.6 < 6000, `${Math.round(h.length / 3.6)} Token`);
});

test("Spielzeug-Heft: ohne Vorgabe ein klarer Fehler", async () => {
  await assert.rejects(spielzeugHeft("M16", WURZEL, { vorgabe: null }), /braucht eine Vorgabe/);
  await assert.rejects(spielzeugHeft("M16", WURZEL, { vorgabe: "  " }), /braucht eine Vorgabe/);
  await assert.rejects(spielzeugHeft("X99", WURZEL, { vorgabe: "Hund hüpft" }), /X99 nicht gefunden/);
});

test("Kosten: Marken und Phasen spielzeug und lernschicht", () => {
  for (const ph of ["spielzeug", "lernschicht"]) {
    assert.ok(CLAUDE_PHASEN.includes(ph), ph);
    const kopf = JSON.stringify({ type: "user", message: { content: `[spielbau:${ph} M16 spiel-m16]\n\nAuftrag` } });
    assert.equal(phaseAusTranskript(kopf, "M16", "spiel-m16"), ph);
    assert.equal(phaseAusTranskript(kopf, "M15", "spiel-m16"), null);
  }
});

const ALLE_SCHUTZ = ["S1", "S2", "S3", "S4", "S5", "S6"].map((nr) => ({ nr, ok: true, beleg: "b" }));

// Schlussprüfung 2026-12-21: Ein Bericht, der Schutzregeln auslässt oder „ja“ statt true schreibt, darf nicht grün werden.
test("urteilWerk: fehlende Schutzregeln und unklare Werte machen rot", () => {
  const ja = { ja: true, beleg: "b" };
  const gut = { spielzeug: ja, verwachsen: ja, ausOderFuer: ja, zeigen: ja, keinRaten: ja, schoen: ja, schutz: ALLE_SCHUTZ, abgeschliffen: [], streichen: [], befunde: [] };
  assert.equal(urteilWerk(gut).gruen, true);
  const ohne = urteilWerk({ ...gut, schutz: [] });
  assert.equal(ohne.gruen, false);
  assert.deepEqual(ohne.schutz.map((x) => x.nr), ["S1", "S2", "S3", "S4", "S5", "S6"]);
  assert.deepEqual(urteilWerk({ ...gut, schutz: ALLE_SCHUTZ.slice(0, 3) }).schutz.map((x) => x.nr), ["S4", "S5", "S6"]);
  assert.equal(urteilWerk({ ...gut, streichen: [{ was: "Liste", warum: "x", verdecktKern: "ja" }] }).gruen, false);
  assert.equal(urteilWerk({ ...gut, schutz: ALLE_SCHUTZ.map((x) => ({ ...x, ok: "ja" })) }).gruen, false);
});

test("Durchspielen: ein Werk darf länger dauern als eine alte Runde", () => {
  assert.equal(rundenFristMs(false), 240000);
  assert.equal(rundenFristMs(true), 600000);
});

test("Aufträge: Lernschicht kennt die Schutzregeln, Spielzeug die Dauer der Wirkung, Prüfung klare Werte", () => {
  const ls = AUFTRAG("lernschicht.md");
  for (const x of ["S1–S6", "Was nie vorkommt", "docs/spielideen.md", "Ein Angebot, eine Meldung", "Stufen-Ansichten"]) assert.ok(ls.includes(x), x);
  assert.match(AUFTRAG("spielzeug.md"), /höchstens 3 s/);
  const pw = AUFTRAG("pruefen-werk.md");
  assert.match(pw, /`ok` \(`true` oder `false`\)/);
  assert.match(pw, /`verdecktKern` \(`true`/);
  assert.match(pw, /alle sechs/);
  assert.match(pw, /werk\.png|fertige Werk/);
});

test("urteilWerk: grün nur ohne Nein, ohne verletzte Schutzregel, ohne grundlos Abgeschliffenes", () => {
  const ja = { ja: true, beleg: "b" };
  const gut = {
    spielzeug: ja, verwachsen: ja, ausOderFuer: ja, zeigen: ja, keinRaten: ja, schoen: ja,
    schutz: ALLE_SCHUTZ, abgeschliffen: [{ was: "Uhr", grund: "Zeitdruck", schutzregel: "S4" }], streichen: [], befunde: [],
  };
  assert.equal(urteilWerk(gut).gruen, true);
  const nein = urteilWerk({ ...gut, spielzeug: { ja: false, beleg: "nur antworten" } });
  assert.equal(nein.gruen, false);
  assert.deepEqual(nein.nein, ["spielzeug"]);
  assert.equal(urteilWerk({ ...gut, schutz: ALLE_SCHUTZ.map((x) => (x.nr === "S2" ? { nr: "S2", ok: false, beleg: "Sterne" } : x)) }).gruen, false);
  const ab = urteilWerk({ ...gut, abgeschliffen: [...gut.abgeschliffen, { was: "Murmeln springen", grund: "G4", schutzregel: null }] });
  assert.equal(ab.gruen, false);
  assert.deepEqual(ab.abgeschliffen.map((a) => a.was), ["Murmeln springen"]);
  assert.equal(urteilWerk({ ...gut, streichen: [{ was: "Liste", warum: "x", verdecktKern: true }] }).gruen, false);
  assert.equal(urteilWerk({ ...gut, streichen: [{ was: "Schleife", warum: "x", verdecktKern: false }] }).gruen, true);
});

test("urteilWerk: eine erfundene Schutzregel zählt nicht als Grund", () => {
  const ja = { ja: true, beleg: "b" };
  const p = { spielzeug: ja, verwachsen: ja, ausOderFuer: ja, zeigen: ja, keinRaten: ja, schoen: ja, schutz: ALLE_SCHUTZ, abgeschliffen: [{ was: "Witz", grund: "G4", schutzregel: "G4" }], streichen: [], befunde: [] };
  assert.equal(urteilWerk(p).gruen, false);
});

test("G14: altes Spiel wie bisher, Werk-Spiel endet mit dem Werk", () => {
  assert.equal(g14({ werk: false, neuGekonnt: 1, aufgaben: 5, phase: "pause" }).ok, true);
  assert.equal(g14({ werk: false, neuGekonnt: 1, aufgaben: 6, phase: "pause" }).ok, false);
  assert.match(g14({ werk: false, neuGekonnt: 1, aufgaben: 5, phase: "pause" }).name, /^G14: wer es kann, ist schnell fertig/);
  assert.equal(g14({ werk: true, neuGekonnt: 2, aufgaben: 14, phase: "pause" }).ok, true);
  assert.equal(g14({ werk: true, neuGekonnt: 0, aufgaben: 14, phase: "pause" }).ok, false);
  assert.equal(g14({ werk: true, neuGekonnt: 2, aufgaben: WERK_MAX + 1, phase: "pause" }).ok, false);
  assert.equal(g14({ werk: true, neuGekonnt: 2, aufgaben: 14, phase: "aufgabe" }).ok, false);
  assert.match(g14({ werk: true, neuGekonnt: 2, aufgaben: 14, phase: "pause" }).name, /^G14 \(Werk\)/);
});

test("G14: istWerkSpiel liest das Feld rundenende aus spiele.json, kein Spiel im Bestand hat es", () => {
  const spiele = JSON.parse(lies("spiele/spiele.json")).spiele;
  for (const s of spiele) assert.equal(istWerkSpiel(`spiele/${s.datei}`, WURZEL), false, s.id);
  assert.equal(istWerkSpiel("spiele/gibt/es/nicht.html", WURZEL), false);
  assert.equal(istWerkSpiel(join(WURZEL, "spiele", spiele[0].datei), WURZEL), false); // absoluter Pfad
});

// --- Die drei Aufträge ------------------------------------------------------------------------------------------

test("Aufträge: Spielzeug ohne Lernteile, Lernschicht ändert das Spielzeug nicht, Prüfung nennt Proben und S1–S6", () => {
  const sz = AUFTRAG("spielzeug.md");
  for (const x of ["{{SPIELZEUGHEFT}}", "naechsterStoff()", "zugFertig(", "spielzeug.js"]) assert.ok(sz.includes(x), x);
  assert.doesNotMatch(sz, /\{\{BAUHEFT\}\}/);
  const ls = AUFTRAG("lernschicht.md");
  for (const x of ['"rundenende": "werk"', "r.ersterStart", "Das Spielzeug bleibt", "G5", "G6", "G12", "G13"]) assert.ok(ls.includes(x), x);
  const pw = AUFTRAG("pruefen-werk.md");
  for (const x of ["Spielzeug-Probe", "Verwachsen-Probe", "Aus oder für", "Abschleif-Liste", "S1–S6", "schutzregel"]) assert.ok(pw.includes(x), x);
});

test("Aufträge: die Prüfung verlangt genau die Felder, die urteilWerk rechnet", async () => {
  const { FRAGEN_WERK } = await import("../werkzeuge/spielbau/urteil-werk.mjs");
  const pw = AUFTRAG("pruefen-werk.md");
  for (const f of [...FRAGEN_WERK, "schutz", "abgeschliffen", "streichen", "befunde", "verdecktKern"]) assert.ok(pw.includes(`\`${f}\``), f);
});

test("Aufträge: nur bekannte Platzhalter, und keiner drängt oder belohnt", () => {
  const bekannt = new Set(["ID", "NAME", "WORKTREE", "BRANCH", "BAUHEFT", "IDEE", "SPIELORDNER", "SEITE", "ORDNER", "KLASSE", "ABLAGE", "BEFUNDE", "RUNDE", "PRUEFSTAND", "FILM", "BERICHT", "SPIELZEUGHEFT"]);
  for (const n of ["spielzeug.md", "lernschicht.md", "pruefen-werk.md"])
    for (const [, p] of AUFTRAG(n).matchAll(/\{\{([A-Z_]+)\}\}/g)) assert.ok(bekannt.has(p), `${n}: {{${p}}}`);
  // die Lernschicht darf weder die alte Einführung bei jedem Start noch das Ende bei „gekonnt“ zurückbringen
  const ls = AUFTRAG("lernschicht.md");
  assert.match(ls, /gilt hier nicht/);
  assert.match(ls, /null/);
});
