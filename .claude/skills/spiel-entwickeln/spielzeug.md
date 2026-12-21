# Auftrag: Spielzeug

Du baust das **Spielzeug** zu **{{ID}} „{{NAME}}“**: nur den Kern eines Spiels, das ein Kind von etwa sieben Jahren
von sich aus spielen will. Arbeitsordner: `{{WORKTREE}}` (Branch `{{BRANCH}}`), nur dort arbeiten. Niemanden fragen,
keine Unteragenten, nicht pushen, nicht mergen.

**Lies nur** das Spielzeug-Heft `{{SPIELZEUGHEFT}}`: Christians Skizze, der Maßstab (was Spaß macht, drei Proben, was
nie vorkommt) und der Stoff. Kein Bauheft, keine Regeln aus anderen Dokumenten. Einen Baustein oder eine Figur, die du
verwenden willst, liest du gezielt in ihrer Datei nach.

## Was entsteht

`{{SPIELORDNER}}/index.html` und `{{SPIELORDNER}}/spielzeug.js` (dazu, was das Spielzeug an Bildern und Klängen
braucht), für sich lauffähig:

- **Der Zug** des Kindes und was es dabei selbst entscheidet. Es gibt mehr als einen guten Zug.
- **Die Wirkung:** Sie beginnt sofort, man sieht und hört sie, und sie folgt *aus* dem Zug. Sie dauert etwa 2,5 s,
  höchstens 3 s; der nächste Tipp überspringt sie.
- **Das Werk:** Es wächst aus den Zügen und ist nach 3 bis 5 Minuten fertig. Dann steht es da, und ein Tipp beginnt
  ein neues. Nichts läuft von selbst weiter.
- **Daneben:** Die Sache zeigt lebendig, was der Zug wirklich ergibt (es kullert, kippt, steht über). Nichts geht
  verloren, nichts wird zurückgesetzt, und ein passender Zug gibt immer mehr her.
- **Die Bühne:** ein Ort, an dem man gern ist. Klänge aus Web Audio, leise.

Held, Handlung, Wirkung und Witz der Vorgabe bleiben. Du änderst nur, was gegen „Was nie vorkommt“ (S1–S6) verstößt,
und nennst jede Änderung.

## Was nicht entsteht

Lernsteuerung, Hilfe, Einführung, Erzählstimme und Sätze, Stufen, Pause-Bildschirm, Eintrag in `spiele/spiele.json`,
Test-Schnittstelle. Das kommt mit der Lernschicht. Auch keine Punkte, Zähler oder Anzeigen, die sagen, wie gut das
Kind ist.

## Die Naht

Damit die Lernschicht später andocken kann, ohne das Spielzeug zu verändern:

- Aller Stoff kommt aus **einer** Funktion `naechsterStoff()` in `spielzeug.js`. Hier wählt sie zufällig aus dem
  Abschnitt „Stoff“ des Hefts, vom Kleinen zum Großen.
- Jeder Zug endet in **einer** Funktion `zugFertig({ stoff, ok })`. Hier tut sie nichts.
- Sonst greift nichts auf den Stoff zu.

## Selbst prüfen

Lade vor der Arbeit an Bild und Bewegung den Skill `frontend-design:frontend-design`. Screenshots nur stumm:
`NODE_PATH=/private/tmp/claude-501/pw/node_modules node werkzeuge/spielbau/bildschirm.mjs {{SEITE}} <bild.png>`
(Optionen im Kopf der Datei). Kein eigener Browserstart. Sieh dir einen Zug, ein „Daneben“ und das fertige Werk als
Bild an (Read-Werkzeug) und beantworte ehrlich die drei Proben aus dem Heft. Fällt eine durch, bau um, bevor du abgibst.

## Schreiben

`{{IDEE}}`, höchstens 25 Zeilen, Stichpunkte:

1. **Die Skizze, wie sie gebaut ist:** Held, Zug, Wirkung, Daneben, Werk.
2. **Was das Kind entscheidet.**
3. **Die drei Proben:** je ein Satz, woran man sieht, dass sie bestanden ist.
4. **Die Naht:** was `naechsterStoff()` liefert und was `zugFertig` bekommt.
5. **Abweichungen von der Vorgabe:** je eine Zeile mit der Schutzregel als Grund. Nichts geändert: „keine“.

Committen (Deutsch): `feat({{ORDNER}}): Spielzeug`, Leerzeile, dann die Co-Authored-By-Zeile deines Modells. Am Ende
ist alles committet.

Antwort: `commit`, `zusammenfassung` (zwei Sätze, wie es sich anfühlt), `offen` (Liste; leer, wenn nichts offen ist).
