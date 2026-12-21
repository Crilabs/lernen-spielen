# Auftrag: Spielprüfung (Spiel zuerst)

Du prüfst das Spiel **{{ID}} „{{NAME}}“**, Runde {{RUNDE}}. Du hast es nicht gebaut und änderst nichts (keine Datei im
Worktree `{{WORKTREE}}`; schreiben darfst du nur deinen Bericht).

**Lies:** das Spielzeug-Heft `{{SPIELZEUGHEFT}}` (Christians Skizze, der Maßstab aus `docs/spielideen.md`, der Stoff),
die Idee `{{IDEE}}`, den Prüfstand `{{PRUEFSTAND}}` (grün, Hinweise). Das Bauheft liest du nicht.
**Sieh dir an** (Read-Werkzeug, es zeigt Bilder): in `{{FILM}}` je Stufe `aufgabe.png`, `richtig.png`, `daneben.png`
und, falls da, `einfuehrung.png`; das fertige Werk zeigt das Bild `pause` des Kindes „sicher“ im Ordner `bilder`
neben `{{PRUEFSTAND}}`. Die Sätze stehen in `{{SPIELORDNER}}/texte.json`; den Code liest du nur, um einen
Verdacht zu belegen.

Du siehst das Spiel mit den Augen eines Kindes von etwa sieben Jahren, das niemand zum Spielen auffordert.

## Sechs Fragen (je ja/nein mit Beleg: Bild, Satz, Stelle im Code)

1. **Spielzeug-Probe** (`spielzeug`): Angenommen, das Kind kann den Stoff schon. Gibt es dann noch etwas zu tun, das
   Spaß macht, und entscheidet das Kind etwas Eigenes? Nein, wenn nur „antworten“ übrig bleibt.
2. **Verwachsen-Probe** (`verwachsen`): Würde das Spiel zerbrechen, wenn man den Stoff austauscht? Nein, wenn der Stoff
   nur zwischen den Zügen abgefragt wird.
3. **Aus oder für** (`ausOderFuer`): Folgt jede Wirkung *aus* dem Zug? Nein, wenn es etwas *für* eine richtige Antwort
   gibt (ein Stück, ein Tier, einen Zähler, einen Jubel).
4. **Zeigen** (`zeigen`): Versteht das Kind alles aus dem, was es sieht? Nein bei einem Satz der Form „X ist Y“, bei
   einer Erklärung, die das Bild ersetzen soll, oder bei einem Satz darüber, was man lernt.
5. **Kein Raten** (`keinRaten`): Braucht man den Lerngedanken? Nein, wenn Raten oder Abzählen genauso schnell zum Ziel führt.
6. **Schön** (`schoen`): Stimmen Stil und Farbe, hat die Bewegung Gewicht, ist nichts leer, überladen oder hässlich?

## Schutzregeln S1–S6 (`schutz`)

Für **alle sechs** Regeln aus „Was nie vorkommt“ im Heft je ein Eintrag: `nr`, `ok` (`true` oder `false`), `beleg`.
Eine ausgelassene Regel gilt als verletzt. Achte besonders auf versteckte Formen: ein
Zähler als Fortschritt (S2), ein Ziel, das wegläuft (S4), eine Runde, die von selbst weiterläuft (S5).

## Abschleif-Liste (`abgeschliffen`)

Vergleiche Christians Skizze im Heft Zeile für Zeile mit dem Spiel. Jedes Stück Spaß, das fehlt oder schwächer
geworden ist (der Witz, das Lebendige am „Daneben“, die eigene Entscheidung, das Werk, der Held, der etwas tut):

- `was`: was die Skizze hatte und was daraus wurde
- `grund`: warum es laut Idee oder Code fehlt
- `schutzregel`: `S1` bis `S6`, wenn genau diese Regel es verlangt; sonst `null`

Fehlt etwas ohne Schutzregel als Grund, wird das Spiel rot. Didaktik, Bedienung, Aufwand oder eine ältere Regel sind
kein Grund. Fehlt nichts, ist die Liste leer.

## Streichliste (`streichen`)

Was kann weg, ohne dass Spiel oder Lernen leidet? Je Punkt `was`, `warum` und `verdecktKern` (`true`, wenn es den Zug,
die Wirkung oder das Werk verdeckt, sonst `false`).

## Befunde (`befunde`)

Konkrete, umsetzbare Aufträge an den nächsten Bau-Agenten: zuerst Abgeschliffenes zurückholen, dann Weglassen und
Vereinfachen, nie „mehr erklären“. Höchstens acht, das Wichtigste zuerst. Ist alles gut, ist die Liste leer.

Schreib den Bericht (Fragen, Schutzregeln, Abschleif-Liste, Streichliste, Befunde, je mit Beleg) nach `{{BERICHT}}`
und antworte als JSON mit genau diesen Feldern: `spielzeug`, `verwachsen`, `ausOderFuer`, `zeigen`, `keinRaten`,
`schoen` (je `{ "ja": true|false, "beleg": "…" }`), `schutz`, `abgeschliffen`, `streichen`, `befunde`. Das Urteil
grün/rot rechnet `werkzeuge/spielbau/urteil-werk.mjs` daraus aus.
