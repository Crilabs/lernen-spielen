# Spiel zuerst: Probe-Spiel – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ein noch nicht gebautes Spiel (M16) entsteht auf dem Weg „Spiel zuerst“ – Skizze, Spielzeug, Lernschicht –
und zeigt, ob so Spiele entstehen, die Christians Tochter von sich aus spielt, für unter 12 €.

**Architecture:** Teil A baut das Nötigste an Werkzeug um (Ideen-Maßstab, Rundenende „Werk“ in der Lernsteuerung,
drei neue Aufträge, kleines Heft, Kostenphasen); alte Spiele laufen unverändert. Teil B ist der Lauf selbst, von Hand
gesteuert mit dem Agent-Werkzeug und den Marken des Spielbaus; der Workflow `spiel-bauen.js` bleibt, wie er ist.
Teil C wertet aus. Der dauerhafte Umbau von `docs/spielbau.md` und Workflow ist ein eigener Plan nach bestandener Probe.

**Tech Stack:** Node (ES-Module, `node --test`), Playwright im Prüfstand, Markdown-Aufträge für Agenten.

**Spec:** `docs/superpowers/specs/2026-12-21-spiel-zuerst-design.md` (liegt nur lokal, `docs/superpowers/` ist in
`.gitignore`; wer den Plan ausführt, liest beide).

## Global Constraints

- **Schutzregeln S1–S6** (Spec §5 A) gelten für jede Skizze, jedes Spielzeug und das Spiel: kein Lob oder Tadel,
  keine Belohnungen, keine Strafen, kein Zeitdruck, kein Drängen, Sicherheit.
- **Alte Spiele verhalten sich unverändert.** Alles Neue hängt am Feld `"rundenende": "werk"` in `spiele/spiele.json`.
- `docs/spielbau.md`, `.claude/workflows/spiel-bauen.js`, `idee.md`, `bauen.md`, `pruefen.md` werden in diesem Plan
  **nicht** geändert.
- Jeder Browser ist stumm (`werkzeuge/spielbau/bildschirm.mjs`, `starteStumm`). Nie zwei Läufe zugleich. Push und
  Release nur auf Christians Wort.
- „Fertig“ je Aufgabe: `npm test` grün, Ausgabe gezeigt. Commits auf Deutsch, am Ende
  `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`.
- Kostenziel Probe-Spiel: unter 12 € und unter 2 Stunden Rechenzeit, ohne Teil A.

## Review Focus

1. **Werk-Spiel, nichts mehr anzubieten** (alle Themen gekonnt, keine Wiederholung): `naechste()` liefert `null`, kein
   Fehler, und das Spiel endet hell in der Pause statt zu hängen. → Aufgabe 2, Test 5; Aufgabe 4, `lernschicht.md`.
2. **Altes Spiel ohne `rundenende`:** Rundenzeit und Ende bei „gekonnt“ wie bisher. → Aufgabe 2, Test 1 (Gegenprobe).
3. **Fehlversuch im Werk-Spiel:** Die Aufgabe kommt wieder (Wiedervorlage), nichts wird zurückgesetzt. → Aufgabe 2, Test 3.
4. **Zweiter Start:** Die Einführung kommt nicht noch einmal, auch wenn der Stoff inzwischen gewechselt hat.
   → Aufgabe 2, Test 6.
5. **Spielzeug-Heft ohne Vorgabe:** bricht mit klarer Meldung ab, statt ein Heft ohne Idee zu schreiben. → Aufgabe 3, Test 2.

---

## Teil A: Werkzeug

### Task 1: Ideen-Maßstab neu

**Files:**
- Modify: `docs/spielideen.md`
- Modify: `.claude/skills/spielideen/SKILL.md` (Abschnitt „2. Drei Skizzen“ und das JSON-Feld `text`)
- Test: `tests/skill-spielideen.test.mjs`

**Interfaces:**
- Produces: Überschriften `## Woher der Spaß kommt`, `## Drei Proben`, `## Was nie vorkommt` in `docs/spielideen.md`
  (Aufgabe 3 schneidet das Blatt ganz ins Spielzeug-Heft; Aufgabe 4 verweist auf „Drei Proben“ und „S1–S6“).

- [ ] **Step 1: Tests anpassen (rot)**

In `tests/skill-spielideen.test.mjs`, Test „Blatt: …“: Überschriftenliste ersetzen durch
`["## Was Spaß macht", "## Woher der Spaß kommt", "## Woran man eine langweilige Idee erkennt", "## Drei Proben", "## Was nie vorkommt"]`,
Grenze `<= 75` Zeilen, dazu:

```js
assert.doesNotMatch(t, /genau eine Handlung|unter 10 s|Held aus der Runde/);
for (const s of ["S1", "S2", "S3", "S4", "S5", "S6"]) assert.ok(t.includes(`**${s}**`), s);
```

Im Test „Skill spielideen: Kopf, Lesen, Verbote, Ergebnis“ ergänzen:

```js
for (const x of ["**Das Kind entscheidet:**", "**Das Werk:**", "**Wenn es den Stoff schon kann:**", "Drei Proben", "Was nie vorkommt"]) assert.ok(s.includes(x), x);
assert.doesNotMatch(s, /\*\*Lerngedanke:\*\*/);
```

- [ ] **Step 2:** `node --test tests/skill-spielideen.test.mjs` → FAIL (Überschriften fehlen).

- [ ] **Step 3: `docs/spielideen.md` umschreiben**

Kopf und Abschnitt „Was Spaß macht“ (sechs Prototypen, Absatz „Gemeinsam ist allen“) bleiben wörtlich. Der Abschnitt
„Spielkern in fünf Zeilen“ fällt weg. In „Woran man eine langweilige Idee erkennt“ kommt als erste Zeile dazu:
`- Das Kind entscheidet nichts: eine Aufgabe, eine richtige Antwort, nächste Aufgabe.`
Neu, wörtlich:

```markdown
## Woher der Spaß kommt

- **Selbst entscheiden:** mehrere gute Züge, ein eigener Plan, ein Werk, das bei jedem Kind anders aussieht.
- **Können spüren:** Die Sache zeigt, dass es klappt, und es wird merklich schwerer.
- **Wissen wollen:** Verstecktes, vorhersagen und nachsehen, „Was passiert, wenn?“
- **Eine Geschichte, die am Stoff hängt:** ein Anlass, ein Gegenspieler, ein Ort.
- **Etwas schaffen:** Am Ende der Runde steht ein Werk, das aus den eigenen Zügen entstanden ist.

## Drei Proben

- **Spielzeug-Probe:** Angenommen, das Kind kann den Stoff schon. Gibt es dann noch etwas zu tun, das Spaß macht
  (steuern, entscheiden, bauen, entdecken)? Bleibt nur „antworten“, ist es ein Quiz.
- **Verwachsen-Probe:** Tauscht man den Stoff aus, muss das Spiel zerbrechen. Bleibt es gleich, ist der Stoff aufgesetzt.
- **Aus oder für?** Jede Wirkung folgt *aus* dem Zug des Kindes. Was es *für* eine richtige Antwort gibt, ist eine
  Belohnung und fällt weg.

## Was nie vorkommt

- **S1** Lob, Tadel, Vergleich. Die Sache urteilt, die Stimme beschreibt.
- **S2** Belohnungen: Punkte, Sterne, Münzen, Abzeichen, Streaks, Freischaltungen, Ranglisten.
- **S3** Strafen: Leben, Verlust, Zurücksetzen. Was das Kind gebaut hat, bleibt.
- **S4** Zeitdruck: keine Uhr, nichts geht verloren, weil das Kind langsam ist.
- **S5** Drängen: keine traurige Figur beim Gehen, kein „noch eine Runde“, nichts läuft von selbst weiter.
- **S6** Bedrohung, Gewalt, Schock. Jede Runde endet hell.

Held, Material und Welt sind frei. Kinder der Runde, Montessori-Material und Zauberei nur durch die Kinder sind
Wünsche: Braucht die Idee ein Tier, ein Fantasiewesen oder anderes Material, geht die Idee vor (Christian, 2026-12-21).
```

- [ ] **Step 4: Skill `spielideen` anpassen**

„Lesen“: statt „der Spielkern in fünf Zeilen“ steht „woher der Spaß kommt, die drei Proben, was nie vorkommt“.
Abschnitt „2. Drei Skizzen“, die Liste ersetzen (je Skizze etwa 10 Zeilen):

```markdown
1. **Titel** (kurz, so wie ein Kind das Spiel nennen würde)
2. **Held:** wer oder was (Kind der Runde, Tier, Fantasiewesen), und was er tut
3. **Das Kind entscheidet:** was es selbst wählt oder plant; es gibt mehr als einen guten Zug
4. **Der Zug:** was es tut (tippen, ziehen, legen), und wo darin der Stoff steckt
5. **Dann passiert:** was man sieht und hört
6. **Daneben:** was die Sache zeigt, wenn es nicht passt; nichts geht verloren
7. **Das Werk:** was am Ende der Runde dasteht (3 bis 5 Minuten)
8. **Wenn es den Stoff schon kann:** was dann noch Spaß macht
```

Der Schlusssatz des Abschnitts prüft jede Skizze gegen „Woran man eine langweilige Idee erkennt“, „Drei Proben“ und
„Was nie vorkommt“. Im JSON-Beispiel: `"text": "<die Zeilen 2–8, mit Zeilenumbrüchen>"`.

- [ ] **Step 5:** `node --test tests/skill-spielideen.test.mjs` → PASS. `npm test` → grün.
- [ ] **Step 6: Commit** `docs(ideen): Maßstab „Spiel zuerst“ – eigene Entscheidung, Werk, drei Proben`

### Task 2: Lernsteuerung – Rundenende „Werk“ und erster Start

**Files:**
- Modify: `spiele/lernsteuerung.js` (`runde`, `naechstesAngebot`, `wechsleThema`)
- Modify: `tests/daten/spiele-beispiel.json` (ein Eintrag)
- Test: `tests/lernsteuerung-runde.test.mjs`

**Interfaces:**
- Produces: Feld `"rundenende": "werk"` am Eintrag eines Spiels in `spiele/spiele.json`. `runde(spielId, …)` liefert
  dazu `r.werk: boolean` und `r.ersterStart: boolean`. Bei `werk` gilt für `r.naechste()`: keine Zeitgrenze, kein
  `max`, kein Ende bei „gekonnt“; `null` nur, wenn es gar nichts mehr anzubieten gibt. Das Spiel selbst beendet die
  Runde, wenn das Werk fertig ist (`r.ende()`).

- [ ] **Step 1: Testdaten.** In `tests/daten/spiele-beispiel.json` unter `spiele` anfügen:
  `{"id":"werkspiel","kategorie":"mathe","arten":[{"art":"rechnen","max":100,"gleiche":false,"stufen":["kopf"]}],"rundenende":"werk"}`

- [ ] **Step 2: Tests schreiben (rot)** in `tests/lernsteuerung-runde.test.mjs`. Hilfen: `let jetzt = 1_000_000;` mit
  `const uhrW = () => ({ heute: datum, jetzt });` und
  `const spieleRichtig = (r, n) => { const a = []; for (let i = 0; i < n; i++) { const x = r.naechste(); a.push(x); if (!x) break; r.melde(x.ziel.key, { ok: true, hilfe: 0, ms: 1000 }); } return a; };`

```js
test("werk: nach der Rundenzeit kommt weiter ein Angebot, im alten Spiel nicht", async () => {
  jetzt = 1_000_000;
  const w = await runde("werkspiel", { ctx: CTX, uhr: uhrW, rnd: lcg(7) });
  const a = await runde("zahlenzauber", { ctx: CTX, uhr: uhrW, rnd: lcg(7) });
  assert.equal(w.werk, true); assert.equal(a.werk, false);
  w.beginneZeit(); a.beginneZeit();
  jetzt += K.RUNDE_MS + 1;
  assert.ok(w.naechste()); assert.equal(a.naechste(), null);
});

test("werk: gekonnt beendet die Runde nicht, der Stoff wechselt", async () => {
  const r = await start("werkspiel");
  const erstes = r.thema.id;
  const a = spieleRichtig(r, 12);
  assert.equal(a.filter(Boolean).length, 12);
  assert.ok(Object.values(stand().themen).filter((t) => t.z === "kann-ich").length >= 2);
  assert.notEqual(r.thema.id, erstes);
});

test("werk: ein Fehlversuch kommt wieder und setzt nichts zurück", async () => {
  const r = await start("werkspiel");
  const x = r.naechste();
  r.melde(x.ziel.key, { ok: false, hilfe: 0, ms: 1000 });
  const keys = spieleRichtig(r, K.WIEDER_NACH[1] + 2).map((y) => y.ziel.key);
  assert.ok(keys.includes(x.ziel.key));
});

test("werk: sind alle Themen des Spiels gekonnt, kommt Wiederholung über die alte Grenze hinaus", async () => {
  const { markiereGekonnt, bedient, neuerStand } = await import("../spiele/lernsteuerung.js");
  const s = neuerStand();
  for (const t of CTX.plan.themen) if (bedient(CTX, "werkspiel", t.id)) markiereGekonnt(s, t.id, datum, CTX);
  speicher.set("lernstand-kind-1-lernplan", JSON.stringify(s));
  const r = await start("werkspiel");
  assert.equal(spieleRichtig(r, 12).filter(Boolean).length, 12); // WIEDERHOLUNG_MAX ist 8
});

test("werk: gibt es nichts anzubieten, liefert naechste() null statt eines Fehlers", async () => {
  const leer = { plan: CTX.plan, spiele: { ...CTX.spiele, spiele: [{ id: "leerwerk", kategorie: "mathe", arten: [], rundenende: "werk" }] } };
  const r = await runde("leerwerk", { ctx: leer, uhr, rnd: lcg(7) });
  assert.equal(r.naechste(), null);
});

test("werk: ersterStart nur, bis ein Thema des Spiels die Einführung gesehen hat", async () => {
  const r1 = await start("werkspiel");
  assert.equal(r1.ersterStart, true);
  r1.einfuehrungGesehen();
  spieleRichtig(r1, 12); // Stoff wechselt
  await sofortSpeichern();
  assert.equal((await start("werkspiel")).ersterStart, false);
  assert.equal((await start("zahlenzauber")).ersterStart, false); // altes Spiel: immer false
});
```

- [ ] **Step 3:** `node --test tests/lernsteuerung-runde.test.mjs` → FAIL (`werk` ist `undefined`).

- [ ] **Step 4: Implementieren in `spiele/lernsteuerung.js`**

- `runde()`: `const werk = spieleVon(ctx).find((s) => s.id === spielId)?.rundenende === "werk";` nach `neueSitzung`
  `sitzung.werk = werk;`. Im Objekt `r`: `werk`, und
  `ersterStart: werk && !themenVon(ctx).some((t) => bedient(ctx, spielId, t.id) && stand.themen[t.id]?.e)`.
- `naechstesAngebot()`: Bei `sitzung.werk` entfallen die Prüfung `sitzung.gezeigt >= max` und die Zeitgrenze; `anteil`
  ist dann 0 (Wiederholung kommt nicht als Block nach Zeit).
- Ereignis „gekonnt“ bei `sitzung.werk`: `wechsleThema` ohne die Bedingung „genau eine darstellbare Aufgabe“. Gibt es
  kein neues Thema, wird die Sitzung zur Wiederholung (`sitzung.modus = "wiederholung"`, `ereignis = null`, ohne
  Obergrenze `WIEDERHOLUNG_MAX`) statt `return null`.
- Ohne `sitzung.werk` bleibt jede Zeile, wie sie ist.

- [ ] **Step 5:** `node --test tests/lernsteuerung-runde.test.mjs tests/lernsteuerung.test.mjs` → PASS. `npm test` → grün.
- [ ] **Step 6: Commit** `feat(lernsteuerung): Rundenende „Werk“ – Stoff wechselt im Hintergrund, erster Start je Spiel`

### Task 3: Heft, Kostenphasen, Urteil und G14 für Werk-Spiele

**Files:**
- Modify: `werkzeuge/spielbau/bauheft.mjs` (neue Funktion, Schalter `--spielzeug`)
- Modify: `werkzeuge/spielbau/vorbereiten.mjs` (schreibt `spielzeugheft.md`, Feld `spielzeugheft` in `lauf.json`)
- Modify: `werkzeuge/spielbau/abschliessen.mjs:52` (Marken), `werkzeuge/kosten/kosten.mjs:14` (`CLAUDE_PHASEN`)
- Create: `werkzeuge/spielbau/urteil-werk.mjs`
- Create: `tests/browser/g14.mjs`; Modify: `tests/browser/durchspielen.mjs:453-464`
- Test: `tests/skill-spiel-entwickeln.test.mjs`, neu `tests/spiel-zuerst.test.mjs`

**Interfaces:**
- Produces:
  - `spielzeugHeft(id: string, wurzel?: string, opt: { vorgabe: string }): Promise<string>` in `bauheft.mjs`. Inhalt in
    dieser Reihenfolge: `## Vorgabe von Christian`, `docs/spielideen.md` ganz, `## Stoff` (je Thema der Einstiegsklasse
    mit Aufgabenart: Id, Name, Ziel, Beispiele), `## Was es schon gibt` (Runde, gemeinsame Objekte, `spiele/rahmen/stil.js`).
    Kein Regelblock aus `docs/spielbau.md`. Ohne `vorgabe`: `throw new Error("Spielzeug-Heft braucht eine Vorgabe (--vorgabe)")`.
  - `lauf.spielzeugheft: string | null` (Pfad) in `lauf.json`, nur mit Vorgabe.
  - Marken `[spielbau:spielzeug <Id> <Branch>]` und `[spielbau:lernschicht <Id> <Branch>]`; Phasen `spielzeug`,
    `lernschicht` in `CLAUDE_PHASEN`.
  - `urteilWerk(p): { gruen: boolean, nein: string[], schutz: object[], abgeschliffen: object[], verdeckt: object[] }`
    für einen Bericht `p` mit den Feldern aus `pruefen-werk.md` (Aufgabe 4): sechs Ja/Nein-Fragen `spielzeug`,
    `verwachsen`, `ausOderFuer`, `zeigen`, `keinRaten`, `schoen` (je `{ ja, beleg }`), `schutz: [{ nr, ok, beleg }]`,
    `abgeschliffen: [{ was, grund, schutzregel: string | null }]`, `streichen: [{ was, warum, verdecktKern }]`,
    `befunde: string[]`. Grün genau dann, wenn alle sechs Fragen ja sind, jede Schutzregel ok ist, kein Eintrag in
    `abgeschliffen` `schutzregel === null` hat und kein Streichpunkt `verdecktKern` hat.
  - `g14({ werk, neuGekonnt, aufgaben, phase }): { ok: boolean, name: string }` und `WERK_MAX = 40` in
    `tests/browser/g14.mjs`; `istWerkSpiel(seite: string, wurzel?: string): boolean` (liest `spiele/spiele.json`,
    Eintrag mit passender `datei`).

- [ ] **Step 1: Tests schreiben (rot)** in `tests/spiel-zuerst.test.mjs` (Kopf wie `tests/skill-spielideen.test.mjs`:
  `WURZEL`, `lies`; Importe `spielzeugHeft`, `phaseAusTranskript`, `CLAUDE_PHASEN`, `urteilWerk`, `g14`, `WERK_MAX`):

```js
test("Spielzeug-Heft: Vorgabe, Maßstab und Stoff, keine Regeln aus spielbau.md, unter 6 000 Token", async () => {
  const h = await spielzeugHeft("M16", WURZEL, { vorgabe: "# Vorgabe von Christian\n\nHund hüpft" });
  for (const x of ["## Vorgabe von Christian", "Hund hüpft", "## Drei Proben", "## Was nie vorkommt", "## Stoff", "rechnen-3"]) assert.ok(h.includes(x), x);
  for (const x of ["§5 Grenzen", "G14", "§1 Der Spielkern"]) assert.ok(!h.includes(x), x);
  assert.ok(h.length / 3.6 < 6000);
});
test("Spielzeug-Heft: ohne Vorgabe ein klarer Fehler", async () => {
  await assert.rejects(spielzeugHeft("M16", WURZEL, { vorgabe: null }), /braucht eine Vorgabe/);
});
test("Kosten: Marken und Phasen spielzeug und lernschicht", () => {
  for (const ph of ["spielzeug", "lernschicht"]) {
    assert.ok(CLAUDE_PHASEN.includes(ph));
    const kopf = JSON.stringify({ type: "user", message: { content: `[spielbau:${ph} M16 spiel-m16]\n\nAuftrag` } });
    assert.equal(phaseAusTranskript(kopf, "M16", "spiel-m16"), ph);
    assert.equal(phaseAusTranskript(kopf, "M15", "spiel-m16"), null);
  }
});
test("urteilWerk: grün nur ohne Nein, ohne verletzte Schutzregel, ohne grundlos Abgeschliffenes", () => {
  const ja = { ja: true, beleg: "b" };
  const gut = { spielzeug: ja, verwachsen: ja, ausOderFuer: ja, zeigen: ja, keinRaten: ja, schoen: ja, schutz: [{ nr: "S4", ok: true, beleg: "b" }], abgeschliffen: [{ was: "Uhr", grund: "Zeitdruck", schutzregel: "S4" }], streichen: [], befunde: [] };
  assert.equal(urteilWerk(gut).gruen, true);
  assert.equal(urteilWerk({ ...gut, spielzeug: { ja: false, beleg: "nur antworten" } }).gruen, false);
  assert.equal(urteilWerk({ ...gut, schutz: [{ nr: "S2", ok: false, beleg: "Sterne" }] }).gruen, false);
  assert.equal(urteilWerk({ ...gut, abgeschliffen: [{ was: "Murmeln springen", grund: "G4", schutzregel: null }] }).gruen, false);
  assert.equal(urteilWerk({ ...gut, streichen: [{ was: "Liste", warum: "x", verdecktKern: true }] }).gruen, false);
});
test("G14: altes Spiel wie bisher, Werk-Spiel endet mit dem Werk", () => {
  assert.equal(g14({ werk: false, neuGekonnt: 1, aufgaben: 5, phase: "pause" }).ok, true);
  assert.equal(g14({ werk: false, neuGekonnt: 1, aufgaben: 6, phase: "pause" }).ok, false);
  assert.equal(g14({ werk: true, neuGekonnt: 2, aufgaben: 14, phase: "pause" }).ok, true);
  assert.equal(g14({ werk: true, neuGekonnt: 0, aufgaben: 14, phase: "pause" }).ok, false);
  assert.equal(g14({ werk: true, neuGekonnt: 2, aufgaben: WERK_MAX + 1, phase: "pause" }).ok, false);
  assert.equal(g14({ werk: true, neuGekonnt: 2, aufgaben: 14, phase: "aufgabe" }).ok, false);
});
```

- [ ] **Step 2:** `node --test tests/spiel-zuerst.test.mjs` → FAIL (Importe fehlen).
- [ ] **Step 3: Implementieren.** `spielzeugHeft` nutzt `katalogEintrag`, `hauptthemen`, `objekte` aus derselben Datei.
  `vorbereiten.mjs` schreibt das Heft nur, wenn `vorgabe` gesetzt ist. In `abschliessen.mjs:52` die Gruppe auf
  `(idee|bau|pruefstand|pruefung|spielzeug|lernschicht)` erweitern. In `durchspielen.mjs` ersetzt `g14(...)` die
  Bedingung in Zeile 463; der Name der Prüfung kommt aus `g14(...).name` (alt: der bisherige Text; Werk:
  `"G14 (Werk): der Stoff sitzt und wechselt, die Runde endet mit dem Werk in der Pause"`).
- [ ] **Step 4:** `node --test tests/spiel-zuerst.test.mjs tests/skill-spiel-entwickeln.test.mjs tests/kosten.test.mjs` → PASS. `npm test` → grün.
- [ ] **Step 5: Commit** `feat(spielbau): Spielzeug-Heft, Phasen spielzeug und lernschicht, Urteil und G14 für Werk-Spiele`

### Task 4: Die drei Aufträge

**Files:**
- Create: `.claude/skills/spiel-entwickeln/spielzeug.md`, `lernschicht.md`, `pruefen-werk.md` (eigene Datei statt
  eines Zusatzes in `pruefen.md`, wie die Spec §9 es nennt: so bleibt die Prüfung der alten Spiele unberührt)
- Modify: `tests/skill-spiel-entwickeln.test.mjs:183` (Dateiliste)
- Test: `tests/spiel-zuerst.test.mjs`

**Interfaces:**
- Consumes: `lauf.spielzeugheft`, `urteilWerk`-Felder (Aufgabe 3); `r.werk`, `r.ersterStart` (Aufgabe 2).
- Produces: Platzhalter wie in den alten Aufträgen (`{{ID}}`, `{{NAME}}`, `{{WORKTREE}}`, `{{BRANCH}}`, `{{BAUHEFT}}`,
  `{{IDEE}}`, `{{SPIELORDNER}}`, `{{SEITE}}`, `{{ORDNER}}`, `{{KLASSE}}`, `{{ABLAGE}}`, `{{BEFUNDE}}`, `{{RUNDE}}`,
  `{{PRUEFSTAND}}`, `{{FILM}}`, `{{BERICHT}}`), neu `{{SPIELZEUGHEFT}}`. Die Naht im Spielzeug: `naechsterStoff()`
  und `zugFertig({ stoff, ok })` in `spielzeug.js`.

- [ ] **Step 1: Tests (rot).** Dateiliste in Zeile 183 auf
  `["SKILL.md", "bauen.md", "idee.md", "lernschicht.md", "pruefen-werk.md", "pruefen.md", "spielzeug.md"]`; der
  Testname bleibt. In `tests/spiel-zuerst.test.mjs`:

```js
test("Aufträge: Spielzeug ohne Lernteile, Lernschicht ändert das Spielzeug nicht, Prüfung nennt Proben und S1–S6", () => {
  const sz = lies(".claude/skills/spiel-entwickeln/spielzeug.md");
  for (const x of ["{{SPIELZEUGHEFT}}", "naechsterStoff()", "zugFertig(", "spielzeug.js"]) assert.ok(sz.includes(x), x);
  assert.doesNotMatch(sz, /\{\{BAUHEFT\}\}/);
  const ls = lies(".claude/skills/spiel-entwickeln/lernschicht.md");
  for (const x of ['"rundenende": "werk"', "r.ersterStart", "Das Spielzeug bleibt", "G5", "G6", "G12", "G13"]) assert.ok(ls.includes(x), x);
  const pw = lies(".claude/skills/spiel-entwickeln/pruefen-werk.md");
  for (const x of ["Spielzeug-Probe", "Verwachsen-Probe", "Aus oder für", "Abschleif-Liste", "S1–S6", "schutzregel"]) assert.ok(pw.includes(x), x);
});
```

- [ ] **Step 2:** `node --test tests/spiel-zuerst.test.mjs` → FAIL.

- [ ] **Step 3: `spielzeug.md` schreiben.** Inhalt, in dieser Reihenfolge:
  - Auftrag: das Spielzeug zu **{{ID}} „{{NAME}}“**; nur der Kern. Arbeitsordner, niemanden fragen, nicht pushen.
  - **Lies nur** `{{SPIELZEUGHEFT}}`. Kein Bauheft, kein `docs/spielbau.md`.
  - Was entsteht: `{{SPIELORDNER}}/index.html` und `spielzeug.js`, für sich lauffähig. Der Zug, die Wirkung, das Werk,
    Klänge aus Web Audio, die Bühne. Held, Handlung, Wirkung und Witz der Vorgabe bleiben; geändert wird nur, was gegen
    S1–S6 verstößt, je mit einer Zeile.
  - Was **nicht** entsteht: Lernsteuerung, Hilfe, Einführung, Erzählstimme, Stufen, Pause-Bildschirm, Eintrag in
    `spiele.json`, Test-Schnittstelle.
  - Die Naht: Aller Stoff kommt aus `naechsterStoff()` (hier zufällig aus dem Abschnitt „Stoff“ des Hefts), jeder Zug
    endet in `zugFertig({ stoff, ok })`. Sonst greift nichts auf den Stoff zu.
  - Ein Werk dauert 3 bis 5 Minuten; danach steht es da, und ein Tipp beginnt ein neues.
  - Selbst prüfen: die drei Proben aus dem Heft, je ein Satz; Screenshots stumm mit `werkzeuge/spielbau/bildschirm.mjs`
    (Aufruf wie in `bauen.md`), vorher Skill `frontend-design:frontend-design` laden.
  - Schreiben: `{{IDEE}}`, höchstens 25 Zeilen: die Skizze, wie sie gebaut ist; was das Kind entscheidet; das Werk; die
    Naht; „Abweichungen von der Vorgabe“ (nur mit Schutzregel als Grund).
  - Commit `feat({{ORDNER}}): Spielzeug`; Antwort: `commit`, `zusammenfassung` (zwei Sätze, wie es sich anfühlt), `offen`.

- [ ] **Step 4: `lernschicht.md` schreiben.** Inhalt:
  - Auftrag: aus dem Spielzeug wird das Spiel. **Das Spielzeug bleibt, wie es ist:** Aussehen, Zug, Wirkung, Klänge,
    Werk und Witz ändern sich nicht. Geht eine Regel nicht ohne Änderung am Spielzeug, bleibt das Spielzeug, und der
    Widerspruch steht unter `offen` als Frage an Christian.
  - **Lies:** `{{IDEE}}`, `{{SPIELORDNER}}/spielzeug.js`, den Kopf von `spiele/vorlage/spiel.js`, aus `{{BAUHEFT}}` nur
    die Abschnitte „Themen“ und „Was es schon gibt“ sowie aus den Regeln G5, G6, G7, G12, G13 und §3 Textbudget. Alles
    andere im Regelblock gilt hier nicht (§1 Takt, §8 Einführung bei jedem Start, G14 Ende bei „gekonnt“, Wünsche zu
    Held und Material).
  - Bauen: `spiel.js` aus der Vorlage, das Spielzeug als Spielwelt. `naechsterStoff()` wird `r.naechste()`,
    `zugFertig` wird `r.melde(key, { ok, hilfe, ms })`. Eintrag in `spiele/spiele.json` mit `"rundenende": "werk"`.
  - Rundenende: Das Spiel ruft `r.ende()`, wenn das Werk fertig ist, dann die Pause. Liefert `r.naechste()` vorher
    `null`, endet die Runde ebenso hell mit dem Werk, wie es dasteht; kein Hänger.
  - Themenwechsel (`angebot.neuesThema`): keine Szene, kein Satz. Der Stoff wechselt unbemerkt.
  - Einführung: nur bei `r.ersterStart`. Eine Figur macht einen Zug vor, ohne Satz der erklärt, dann der Sonnenring
    und das Kind zieht selbst (`spiele/rahmen/einfuehrung-lauf.js`, danach `r.einfuehrungGesehen()`). Kein Satz darüber,
    was man lernt. Der Knopf „Anleitung“ zeigt sie wieder.
  - Hilfe-Leiter (G6) und „erst festlegen, dann sehen“ (G5) im Bild des Spielzeugs, nicht als neue Anzeige.
  - Test-Schnittstelle, Tests, Selbstlauf und Commit wie in `bauen.md` (dieselben vier Befehle). `{{BEFUNDE}}` am Ende.
  - Antwort: `commit`, `zusammenfassung`, `offen`.

- [ ] **Step 5: `pruefen-werk.md` schreiben.** Inhalt:
  - Auftrag und Lesen wie `pruefen.md` (Bilder aus `{{FILM}}`, `{{PRUEFSTAND}}`, `texte.json`), dazu die Vorgabe aus
    `{{SPIELZEUGHEFT}}` und `docs/spielideen.md`. Das Bauheft liest der Prüfer nicht.
  - Sechs Fragen, je ja/nein mit Beleg: **Spielzeug-Probe**, **Verwachsen-Probe**, **Aus oder für** (jede Wirkung),
    **Zeigen** (alles ist zu sehen, kein Satz der Form „X ist Y“), **Kein Raten** (mit Raten oder Abzählen kommt man
    nicht genauso schnell durch), **Schön**.
  - **Schutzregeln S1–S6:** je ok/nicht ok mit Beleg.
  - **Abschleif-Liste:** Vergleich der gewählten Skizze mit dem Spiel. Jedes Stück Spaß, das fehlt oder schwächer ist:
    `was`, `grund`, `schutzregel` (S1–S6 oder `null`, wenn keine Schutzregel es verlangt).
  - **Streichliste** und **Befunde** wie in `pruefen.md` (höchstens acht, bevorzugt Weglassen).
  - Bericht nach `{{BERICHT}}`; Antwort: die Felder für `urteilWerk` (Aufgabe 3).

- [ ] **Step 6:** `node --test tests/spiel-zuerst.test.mjs tests/skill-spiel-entwickeln.test.mjs` → PASS (auch
  „jeder genannte Pfad im Repo existiert“). `npm test` → grün.
- [ ] **Step 7: Commit** `feat(spielbau): Aufträge Spielzeug, Lernschicht und Prüfung für das Probe-Spiel`

### Task 5: Nach `main`

- [ ] **Step 1:** `npm test` ganz, Ausgabe zeigen.
- [ ] **Step 2:** Christian fragen, ob Teil A als PR nach `main` soll (`gh pr create --base main`). Ohne `main` findet
  der Skill `spielideen` den neuen Maßstab nicht (er arbeitet von `main` aus). Nicht selbst mergen oder pushen.

---

## Teil B: Der Lauf (nach dem Merge von Teil A, im Hauptrepo)

Gesteuert von Hand. Jeder Agent ist frisch, trägt als erste Zeile seine Marke und bekommt nur den Auftrag
„Lies `<Worktree>/.claude/skills/spiel-entwickeln/<vorlage>` und führe ihn aus“ mit den Platzhaltern aus `lauf.json`
(wie `auftrag()` in `.claude/workflows/spiel-bauen.js`). Modelle: Spielzeug und Lernschicht `sonnet`, Prüfung `opus`.

### Task 6: Skizzen

- [ ] Skill `spielideen` mit `M16`. Ergebnis: `docs/spiele/ideen/m16.md` mit drei Skizzen.
- [ ] **Halt:** Christian wählt eine Skizze oder schreibt seine eigene. Die Wahl als Datei
  `werkzeuge/verwaltung/vorgaben/m16-spiel-zuerst.md` (Überschrift `# Vorgabe von Christian`).

### Task 7: Spielzeug

- [ ] `node werkzeuge/spielbau/vorbereiten.mjs M16 --vorgabe werkzeuge/verwaltung/vorgaben/m16-spiel-zuerst.md`
  → `lauf.json` mit `spielzeugheft`.
- [ ] Agent mit Marke `[spielbau:spielzeug M16 spiel-m16]`, Auftrag `spielzeug.md`.
- [ ] Aufs Gerät (Christian, 2026-12-21: „via Deploy und Update auf dem Rechner“): Das Spielzeug kommt als Probe
  nach `main` und mit einem Release auf den Rechner der Tochter.
  - Eintrag in `spiele/spiele.json` mit `"probe": true` (ohne `arten`; prüfen, dass Startseite und Lernsteuerung ein
    Spiel ohne Aufgabenarten zeigen und nicht daran scheitern – sonst erst das mit einem roten Test belegen und beheben).
  - `npm test` grün, zwei Screenshots (Zug, Werk) nach `.context/`, dann Merge nach `main` nur als Fast-Forward.
  - **Halt:** Christian stößt Release und Update an (`release.sh`); der Build dauert etwa 18 Minuten.
- [ ] **Halt:** Christians Tochter spielt 2 Minuten. Christian meldet: spielt sie von sich aus weiter (ja/nein), was
  hat sie gesagt oder getan.
- [ ] Bei Nein: ein zweites Spielzeug aus einer anderen der drei Skizzen (neuer Zweig `spiel-m16-b`). Bei zweimal
  Nein: Lauf beenden, weiter mit Aufgabe 10.

### Task 8: Lernschicht, Prüfstand, Prüfung (höchstens zwei Runden)

- [ ] Agent mit Marke `[spielbau:lernschicht M16 spiel-m16]`, Auftrag `lernschicht.md`.
- [ ] Prüfstand wie im Workflow (`pruefstand.mjs --lauf … --runde 1 --start`, dann `--abwarten 540`). Rot: einmal ein
  neuer Lernschicht-Agent mit den roten Zeilen als `{{BEFUNDE}}`.
- [ ] Agent mit Marke `[spielbau:pruefung M16 spiel-m16]`, Auftrag `pruefen-werk.md`. Urteil mit
  `urteilWerk` aus `werkzeuge/spielbau/urteil-werk.mjs`.
- [ ] Rot: Runde 2 mit den Befunden. Nach zwei Runden rot: parken (`abschliessen.mjs … --spielbild --parken "<Grund>"`).

### Task 9: Abschluss als Probe

- [ ] `node werkzeuge/spielbau/abschliessen.mjs --lauf <ablage>/lauf.json --transkripte … --steuerung … --audio --spielbild --merge`
  (Aufruf wie in `.claude/skills/spiel-entwickeln/SKILL.md` §3). Spielbild ansehen, bevor es bleibt.
- [ ] **Halt:** Christian oder Noelia spielt die Probe. Ein Release ist Christians Entscheidung.

---

## Teil C: Auswertung

### Task 10: Befund und Entscheidung

- [ ] Kosten je Phase aus `<spielordner>/kosten.json` mit `summiere()` (`werkzeuge/spielbau/summe.mjs`), Rechenzeit aus
  `lauf.json` (`start`) bis zum Abschluss, ohne Wartezeiten an den Halten.
- [ ] Bericht an Christian, eine halbe Seite: Was hat die Tochter getan (Spielzeug, Probe)? Kosten und Zeit gegen das
  Ziel (unter 12 €, unter 2 Stunden) und gegen den Median von 21,70 €. Was hat die Abschleif-Liste gefunden? Was hat
  die Lernschicht am Spielzeug doch geändert?
- [ ] **Halt:** Christian entscheidet: dauerhaft umstellen (eigener Plan nach Spec §9, zweiter Absatz), noch ein
  Probe-Spiel, oder zurück.
