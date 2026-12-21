# Auftrag: Lernschicht

Aus dem Spielzeug **{{ID}} „{{NAME}}“** wird das Spiel: Die Lernsteuerung liefert den Stoff, dazu kommen Hilfe,
Einführung und Stimme. Arbeitsordner: `{{WORKTREE}}` (Branch `{{BRANCH}}`), nur dort arbeiten. Niemanden fragen, keine
Unteragenten, nicht pushen, nicht mergen, `spiele/mit-echten-dingen/` nicht anfassen.

**Das Spielzeug bleibt, wie es ist.** Christians Tochter hat es so gespielt. Aussehen, Zug, Wirkung, Klänge, Werk und
Witz ändern sich nicht. Verlangt eine Regel etwas, das nur mit einer Änderung am Spielzeug ginge, dann bleibt das
Spielzeug, und der Widerspruch steht in deiner Antwort unter `offen` als Frage an Christian.

**Lies:** die Idee `{{IDEE}}`, `{{SPIELORDNER}}/spielzeug.js`, den Kopf von `spiele/vorlage/spiel.js` (Schritte 1–7,
RAHMEN, SPIELWELT). Aus dem Bauheft `{{BAUHEFT}}` nur die Abschnitte „Themen“ und „Was es schon gibt“ und aus seinen
Regeln G5, G6, G7, G12, G13 und §3 Textbudget. **Alles andere im Regelblock gilt hier nicht:** §1 (eine Handlung, Takt
unter 10 s), §8 Einführung bei jedem Start, G14 Ende bei „gekonnt“, die Wünsche zu Held, Material und Sachwelt.

**Schutzregeln S1–S6** (`docs/spielideen.md`, Abschnitt „Was nie vorkommt“; lies ihn) gelten für alles, was du
hinzufügst, auch für Stimme, Hilfe und Pause: kein Lob und kein Tadel, keine Belohnung für eine richtige Antwort, kein
Verlust, kein Zeitdruck, kein Drängen zum Weiterspielen, jede Runde endet hell.

## Bauen

- `spiel.js` und `index.html` aus `spiele/vorlage/`, das Spielzeug als Spielwelt (`spielzeug.js` bleibt die Welt und
  darf dafür Funktionen exportieren).
- **Die Naht:** `naechsterStoff()` wird `r.naechste()`, `zugFertig` wird `r.melde(key, { ok, hilfe, ms })`. Jede
  Aufgabe wird gemeldet; `ok` nur ohne Fehlversuch. **Ein Angebot, eine Meldung:** Nach jedem `r.naechste()` kommt
  genau ein `r.melde(…)`, bevor das nächste Angebot geholt wird.
- Keine Stufen-Ansichten: Das Spiel zeigt den Stoff auf der Stufe des Angebots im Bild des Spielzeugs, ohne eigenes
  Bild je Stufe.
- Eintrag in `spiele/spiele.json` mit `"rundenende": "werk"`; `beschreibung` in zwei, drei Sätzen, wie das Spiel
  aussieht und was passiert.
- **Rundenende:** Das Spiel beendet die Runde, wenn das Werk fertig ist (`r.ende()`, dann die Pause). Keine eigene
  Zeitrechnung, keine Zahl der Aufgaben als Grenze. Liefert `r.naechste()` vorher `null`, endet die Runde ebenso hell
  mit dem Werk, wie es dasteht. Nie ein Zustand ohne Zug.
- **Themenwechsel** (`angebot.neuesThema`): keine Szene, kein Satz, keine Anzeige. Der Stoff wechselt unbemerkt.
- **Einführung nur bei `r.ersterStart`:** Eine Figur macht einen Zug vor, ohne einen Satz, der erklärt. Dann leuchtet
  der Sonnenring, und das Kind zieht selbst (`spiele/rahmen/einfuehrung-lauf.js`, danach `r.einfuehrungGesehen()`).
  Kein Satz darüber, was man lernt. Der Knopf „Anleitung“ zeigt sie wieder.
- **Erst festlegen, dann sehen** (G5) und die **Hilfe-Leiter** (G6) im Bild des Spielzeugs: Probe und Lösung zeigen
  sich an den Dingen, die schon da sind, nicht in einer neuen Anzeige.
- **Stimme:** Der Erzähler beschreibt, was ist. Je Zug höchstens ein Satz, meist keiner (§3). Feste Sätze in
  `texte.json`.
- **Test-Schnittstelle** (`spiele/rahmen/pruefen.js`): `zuege()`, `richtigerZug()`, `zustand()` mit den Phasen laden,
  einfuehrung, aufgabe, folge, pause, fehler. Tests für eigene Logik in `tests/spiele/`.

Ergänze `{{IDEE}}` um „Alle Sätze wörtlich“ und „Daten“ (Eintrag in `spiele/spiele.json`, Aufgabenart).

## Selbst laufen lassen (du urteilst nicht, du reparierst)

```bash
npm test
NODE_PATH=/private/tmp/claude-501/pw/node_modules node tests/browser/durchspielen.mjs {{SEITE}} --kinder sicher,ratend,knoepfe,wegtippen --browser chromium --groessen 1280x800
NODE_PATH=/private/tmp/claude-501/pw/node_modules node werkzeuge/spielbau/filmstreifen.mjs {{SEITE}} --aus {{ABLAGE}}/bau-film
node werkzeuge/spielbau/texte.mjs {{SPIELORDNER}} --klasse {{KLASSE}}
```

Screenshots nur stumm mit `werkzeuge/spielbau/bildschirm.mjs`; kein eigener Browserstart. Sieh dir
`{{ABLAGE}}/bau-film/richtig.png` und `daneben.png` an (Read-Werkzeug): Sieht es noch aus wie das Spielzeug?

{{BEFUNDE}}

Committen (Deutsch): `feat({{ORDNER}}): Lernschicht` bzw. `fix({{ORDNER}}): …`, Leerzeile, dann die Co-Authored-By-Zeile
deines Modells. Am Ende ist alles committet.

Antwort: `commit`, `zusammenfassung`, `offen` (Liste; leer, wenn nichts offen ist).
