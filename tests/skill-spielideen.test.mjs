// Spielideen vor dem Bau (docs/superpowers/specs/2026-11-17-spielideen-design.md): Blatt „Was Spaß macht“,
// Skill „spielideen“ und die Kostenphase.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CLAUDE_PHASEN } from "../werkzeuge/kosten/kosten.mjs";

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), "..");
const lies = (p) => readFileSync(join(WURZEL, p), "utf8");

// Maßstab „Spiel zuerst“ (Christian, 2026-12-21): eigene Entscheidung, Werk, drei Proben, Schutzregeln S1–S6; die
// Aufgabenschleife (genau eine Handlung, unter 10 s, Held aus der Runde) steht nicht mehr im Blatt.
test("Blatt: fünf Teile, höchstens 75 Zeilen, alle sechs Prototypen, Schutzregeln, keine Aufgabenschleife", () => {
  const t = lies("docs/spielideen.md");
  for (const h of ["## Was Spaß macht", "## Woher der Spaß kommt", "## Woran man eine langweilige Idee erkennt", "## Drei Proben", "## Was nie vorkommt"]) assert.ok(t.includes(h), h);
  assert.ok(t.trimEnd().split("\n").length <= 75, "höchstens 75 Zeilen");
  assert.doesNotMatch(t, /genau eine Handlung|unter 10 s|Held aus der Runde/);
  for (const s of ["S1", "S2", "S3", "S4", "S5", "S6"]) assert.ok(t.includes(`**${s}**`), s);
  for (const p of ["Kettenhüpfer", "Perlenbrücke", "Zahlenzauber", "Einhorn-Steine", "Großbuchstaben", "Wimmelbild"]) assert.ok(t.includes(p), p);
});

test("Kosten: Phase ideen", () => {
  assert.ok(CLAUDE_PHASEN.includes("ideen"));
});

test("Skill spielideen: Kopf, Lesen, Verbote, Ergebnis", () => {
  const s = lies(".claude/skills/spielideen/SKILL.md");
  assert.match(s, /^---\nname: spielideen\ndescription: .+\n---/);
  for (const x of ["docs/spielideen.md", "docs/spiele/ideen/", "ideen-", "--ff-only", "--phase ideen", '"ideen"', "Lauf aus der Verwaltung"]) assert.ok(s.includes(x), x);
  assert.doesNotMatch(s, /[Ll]ies.*(Bauheft|G1–G14)/);
  for (const x of ["**Das Kind entscheidet:**", "**Das Werk:**", "**Wenn es den Stoff schon kann:**", "Drei Proben", "Was nie vorkommt"]) assert.ok(s.includes(x), x);
  assert.doesNotMatch(s, /\*\*Lerngedanke:\*\*/);
});

test("Skill spielideen: jeder genannte Pfad im Repo existiert", () => {
  const fehlt = [];
  for (const [, roh] of lies(".claude/skills/spielideen/SKILL.md").matchAll(/`([^`\s]+)`/g)) {
    if (!/^(docs|spiele|tests|werkzeuge|\.claude)\//.test(roh) || /[<{…*]/.test(roh)) continue;
    const pfad = roh.replace(/[?#].*$/, "").replace(/[:,.)]+$/, "");
    if (!existsSync(join(WURZEL, pfad))) fehlt.push(pfad);
  }
  assert.deepEqual(fehlt, []);
});

// Eigene Ansicht „Ideen“ zwischen Aufträgen und Proben (Christian, 2026-11-17): Lernthema oben, drei Karten und die
// eigene Idee als gleichwertige vierte Spalte zum Eintippen, Kreis mit der Zahl offener Ideen.
test("Seite: Ansicht Ideen mit Lernthema, vier Spalten und Zähler", () => {
  const app = lies("werkzeuge/verwaltung/seite/app.js");
  const html = lies("werkzeuge/verwaltung/seite/index.html");
  for (const x of ['data-auftrag="ideen"', "/wahl", "ideen-karten", 'ideen: "Ideen"', "data-wahl-karte", "data-eigene-bauen", "function zeigeIdeen", "zahl-ideen", ".ziel"]) assert.ok(app.includes(x), x);
  assert.ok(html.indexOf('data-reiter="auftraege"') < html.indexOf('data-reiter="ideen"') && html.indexOf('data-reiter="ideen"') < html.indexOf('data-reiter="proben"'), "Reiter zwischen Aufträge und Proben");
  assert.match(html, /<span id="zahl-ideen" class="zahl"><\/span>/);
  assert.match(html, /<section id="ideen" class="ansicht" hidden>/);
  assert.ok(!html.includes('id="eigene-idee"'), "kein Dialog mehr – die eigene Idee ist die vierte Spalte");
  assert.match(lies("werkzeuge/verwaltung/seite/stil.css"), /\.ideen-karten[^{]*\{[^}]*repeat\(4/);
});

// Review 2026-11-17: Kosten im Hauptrepo machten main schmutzig, danach mergte der Abschluss kein Spiel mehr.
test("Skill spielideen: Kosten im Worktree vor dem Commit, nie im Hauptrepo", () => {
  const s = lies(".claude/skills/spielideen/SKILL.md");
  const buchen = s.indexOf("werkzeuge/kosten/transkript.mjs");
  assert.ok(buchen > 0 && buchen < s.indexOf("`docs(ideen): Spielideen"), "Buchung vor dem Commit");
  assert.ok(buchen < s.indexOf("git merge --ff-only"), "Buchung vor dem Merge");
});

test("Seite: „+“ bei geplanten Spielen startet Ideen, Warteschlange zählt Ideen nicht", () => {
  const app = lies("werkzeuge/verwaltung/seite/app.js");
  assert.match(app, /s\.status === "geplant"[\s\S]{0,200}data-auftrag="ideen"[^>]*>\+</);
  assert.ok(!app.includes("💡"));
  assert.match(app, /const wartend = l\.filter\(\(a\) => a\.status === "wartet" && a\.art !== "ideen"\)/);
});
