# Spiel zuerst: wie bessere Spiele entstehen

Stand: 2026-12-21 · Entwurf von Claude, **zur Freigabe** · noch nichts umgesetzt.
Markierung: **(Christian)** entschieden · **(Annahme)** Vorschlag, korrigierbar.

## 1. Absicht

Die Spiele sind zu kompliziert gedacht. Sie wirken wie Lernspiele und nicht wie einfache Spiele, die Spaß machen und
bei denen Kinder nebenbei lernen **(Christian, 2026-12-21)**. Zwei Bedingungen dazu **(Christian, 2026-12-21)**:

- **Die intrinsische Lernmotivation bleibt erhalten.** Nichts im Spiel belohnt oder bestraft.
- **Montessori-Material, die Regeln zu Fantasiewesen und Zauberei und Ähnliches sind Wunsch, keine Pflicht.**
  Braucht eine gute Spielidee etwas anderes, geht die Spielidee vor.

Ziel dieses Entwurfs: ein Weg, auf dem Spiele entstehen, die ein Kind von sich aus spielen will, ohne dass dafür
eine Belohnung nötig ist.

## 2. Befund

Die Ursache liegt im Bauverfahren, nicht in einzelnen Spielen.

1. **Der Lehrplan ist der Ausgangspunkt.** Der Katalog sucht zu jedem der 956 Themen eine Hülle
   (`docs/spielkatalog.md` §1).
2. **Der „Spielkern“ ist als Lernregel definiert** (`docs/spielbau.md` §1): eine Handlung, die die Lernhandlung
   ist, eine Antwort je Aufgabe, nächste Aufgabe nach unter 10 s. Das ergibt eine Aufgabenschleife. Das Kind
   entscheidet nichts Eigenes, und über der einzelnen Aufgabe gibt es kein Ziel.
3. **Die Aufgabenschleife steckt schon in der Skizze.** Der Skill `spielideen` liest zwar keine Grenzen, aber
   `docs/spielideen.md` ganz, und dessen „Spielkern in fünf Zeilen“ verlangt genau eine Handlung, unter 10 s je
   Aufgabe und einen Helden aus der Runde; dazu kommt die Pflichtzeile „Lerngedanke“. Beleg M14: Schon die gewählte
   Skizze hatte einen Fächer aus Perlenstäben und eine geordnete Liste „7 = 3 + 4“ (`docs/spiele/ideen/m14.md`).
4. **Die Idee wird beim Bau weiter abgeschliffen.** Die Idee-Phase liest das ganze Bauheft und darf „frei ändern,
   was gegen §1 oder G1–G14 verstößt“ (`.claude/skills/spiel-entwickeln/idee.md`). Beleg M14
   (`docs/spiele/mathe/m14-zwei-tonnen.md` §11): Die jonglierten Murmeln wurden zum Perlenstab, und die Murmeln, die
   bei einem Fehler über den Tisch springen, fielen weg. Dazu kamen Tuch, drei Stufen und in der Einführung der Satz
   „So lernst du, wie Zahlen sich teilen.“ (dort §6).
5. **Niemand fragt, was verloren ging.** Von den fünf Fragen der Spielprüfung fragen zwei nach Spaß und Schönheit,
   drei nach Klarheit, Lerngedanke und Transfer. Keine vergleicht das fertige Spiel mit der gewählten Skizze.
6. **Der Mensch urteilt erst am Ende**, nach dem ganzen Bau (Probe).
7. **Jeder Start beginnt mit einer erzählten Einführung** (`spielbau.md` §8). Das ist Unterricht vor dem Spiel.

Die Korrektur vom 15.11. hat das Zuviel begrenzt (Textbudget, Streichen). Die Richtung blieb: von der Aufgabe aus.

## 3. Maßstab: Spaß, der die Lernfreude nicht gefährdet

Grundlage sind die eigenen Forschungsnotizen (`docs/research_notes/Grundsätze für Lernspiele/motivation_neugier.md`).
Die Quellen sind dort teils als „nicht geöffnet“ markiert; das gilt hier weiter.

Erwartete Belohnungen untergraben die Lust an einer Sache, bei Kindern stärker als bei Erwachsenen (Deci, Koestner &
Ryan 1999). Spaß an Spielen kommt aus erlebter **Selbstbestimmung** und erlebtem **Können**, nicht aus
Belohnungsmechaniken (Ryan, Rigby & Przybylski 2006). Steckt der Stoff in der Spielmechanik selbst, lernen Kinder
mehr und spielen freiwillig viel länger (Habgood & Ainsworth 2011, kleine Stichprobe).

| Quelle von Spaß | So kommt sie ins Spiel | Heute |
|---|---|---|
| **Selbst entscheiden** | mehrere gute Züge, ein eigener Plan, ein Werk, das bei jedem Kind anders aussieht, schwerer wählen dürfen | fehlt fast ganz: eine Aufgabe, eine richtige Antwort |
| **Können spüren** | die Sache zeigt, dass es klappt; es wird merklich schwerer | vorhanden |
| **Wissen wollen** | Verstecktes, vorhersagen und nachsehen, „Was passiert, wenn?“ | selten |
| **Eine Geschichte, die am Stoff hängt** | ein Anlass, ein Gegenspieler, ein Ort | durch „keine Sachwelt“ und „nur Kinder der Runde“ eng |
| **Etwas schaffen** | am Ende steht ein Werk, das aus den eigenen Zügen entstanden ist | nur als Liste oder Zeile |
| **Mit jemandem** | das Werk zeigen, zu zweit spielen | einzelne Probe-Spiele |

### Die drei Proben

Jede Idee und jedes fertige Spiel muss alle drei bestehen:

- **Spielzeug-Probe:** Angenommen, das Kind kann den Stoff schon. Gibt es dann noch etwas zu tun, das Spaß macht
  (steuern, entscheiden, bauen, entdecken)? Wenn nur „antworten“ übrig bleibt, ist es ein Quiz.
- **Verwachsen-Probe:** Tauscht man den Stoff aus, muss das Spiel zerbrechen. Bleibt es gleich, ist der Stoff
  aufgesetzt (Prüffrage aus `grundsaetze.md` §0, bleibt).
- **Aus oder für?** Jede Wirkung folgt *aus* dem Zug des Kindes (die Brücke besteht aus den gelegten Teilen). Wird
  etwas *für* eine richtige Antwort gegeben (ein Stein, ein Tier, ein Stück Turm), ist es eine Belohnung und fällt weg.

## 4. Die Ideen vom ersten Durchgang, geprüft

| Idee | Urteil | Fassung jetzt |
|---|---|---|
| Spielziel über die ganze Runde | bleibt, aber enger | Ein **Werk**, das aus den Zügen entsteht. Kein Zähler und nichts, das man für richtige Antworten bekommt. |
| Sanfte Spannung durch Tempo (Käfer fliegen davon) | **verworfen** | Ein weglaufendes Ziel ist eine Uhr. Zeitdruck erzeugt eher Angst als Flow. Spannung kommt aus dem offenen Ausgang: Trägt die Brücke? Was steckt in der Faust? |
| Sammeln | **verworfen** als eigene Mechanik | Gesammelt wird nur, was selbst das Werk ist. Sammeln als Lohn ist dasselbe wie Sterne. |
| Zufall | **verworfen** als Reiz | Abwechslung in der Welt gibt es schon (`spielbau.md` §4). Zufällige Belohnungen bleiben verboten (N4). |
| Lustige Fehler | bleibt, als Klarstellung | Daneben darf lebendig sein (kullern, kippen, platschen), wenn es zeigt, was die Antwort wirklich ist, nichts verloren geht und richtig mehr hergibt. G4 bleibt. |
| Kein Ende bei „gekonnt“ | bleibt | Die Runde endet, wenn das Werk fertig ist **(Christian)**. Der Stoff wechselt im Hintergrund. |
| Montessori nur, wo es trägt | bleibt **(Christian)** | Wunsch statt Pflicht, ebenso Held und Zauberei. |
| Prüffrage „ohne Lernstoff ein Spiel?“ | **korrigiert** | So gestellt, lädt sie zu aufgesetztem Stoff ein. Ersetzt durch Spielzeug-Probe und Verwachsen-Probe zusammen. |

Neu dazu, weil es die größte Lücke ist: **Das Kind entscheidet im Spiel etwas Eigenes.**

## 5. Regeln in drei Klassen

Heute stehen Schutz, Didaktik und Geschmack gleichrangig in einer Liste (G1–G14 und §1–§8). Jede davon darf eine
Idee ändern. Künftig:

**A. Schutz der Lernfreude: hart, klein, nie verhandelbar**

- S1 Kein Lob, kein Tadel, kein Vergleich. Die Sache urteilt, die Stimme beschreibt (G1).
- S2 Keine Belohnungen: Punkte, Sterne, Münzen, Abzeichen, Streaks, Freischaltungen, Ranglisten (G2), und nichts,
  das die Probe „Aus oder für?“ nicht besteht.
- S3 Keine Strafen: keine Leben, kein Verlust, nichts wird zurückgesetzt, nichts geht kaputt, was das Kind gebaut hat (G4).
- S4 Kein Zeitdruck: keine Uhr, nichts geht verloren, weil das Kind langsam ist. Das Tempo bestimmt das Kind.
- S5 Kein Drängen: keine traurige Figur beim Gehen, kein „noch eine Runde“, nichts läuft von selbst weiter (G3).
  Aufhören ist immer gleichwertig.
- S6 Sicherheit: keine Bedrohung, keine Gewalt, jede Runde endet hell (G9).

**B. Lernhandwerk: gilt, arbeitet aber im Hintergrund**

Erst festlegen, dann sehen (G5), Hilfe-Leiter (G6), Fachbegriffe (G7), wer es kann, bleibt nicht hängen (G14),
Lernsteuerung, Bedienung (G12), Technik (G13), dazu „Zeigen statt erklären“ (`spielbau.md` §8 ohne die Einführung)
und „kein Durchkommen mit Raten oder Abzählen“. Diese Regeln formen, *wie* das Spiel den Stoff anbietet. Sie dürfen
Held, Handlung, Wirkung und Witz der Idee nicht ändern. Geht beides nicht zusammen, bleibt die Idee, und der
Widerspruch geht als Frage an Christian.

**C. Wünsche: Voreinstellung, die eine gute Idee überstimmt**

Montessori-Material und -Farben, Kinder der Runde als Held, keine Fantasiewesen, Zauberei nur durch die Kinder, keine
Sachwelt, Bühne im Stil der Runde. Weicht eine Idee ab, steht dort eine Zeile „weicht ab, weil …“. Eine Freigabe
braucht das nicht **(Christian)**. Dazu gehören auch G11 (Mengen als neutrales Material) und G8 als Voreinstellung.

*(Annahme)* **Was rot macht:** eine verletzte Schutzregel A, eine nicht bestandene der drei Proben, ein Punkt der
Abschleif-Liste ohne Schutzregel als Grund, „Zeigen statt erklären“ und „kein Durchkommen mit Raten“. Der Takt
„unter 10 s je Aufgabe“ entfällt als Regel; es bleibt, dass die Wirkung sofort beginnt.

*(Annahme)* Unverändert bleibt, dass Figuren nicht sprechen (G10): Die App hat eine Erzählstimme.

## 6. Ablauf neu

```
Ideen        (wie heute)  → drei Skizzen nach dem Maßstab aus §3, Christian wählt oder schreibt selbst
Spielzeug    (1 Agent)    → nur der Kern: Zug, Wirkung, Werk, Klänge. Ohne Lernsteuerung, Hilfe, Einführung, Stimme, Stufen
  └ nur beim Probe-Spiel: Christians Tochter spielt 2 Minuten (Christian)
Lernschicht  (1 Agent)    → Lernsteuerung, Hilfe, Einführung, Stimme. Das Spielzeug bleibt, wie es ist
Prüfstand    (Skript)     → wie heute, mit dem neuen Rundenende
Spielprüfung (1 Agent)    → drei Proben, Abschleif-Liste, Schutzregeln S1–S6
Probe        (Mensch)     → wie heute
```

Was sich je Schritt ändert:

- **Ideen** (`docs/spielideen.md`, Skill `spielideen`): Der „Spielkern in fünf Zeilen“ wird neu geschrieben, nicht
  ergänzt. Es fallen „genau eine Handlung“, „unter 10 s“ und „Held aus der Runde“. Jede Skizze nennt stattdessen,
  *was das Kind selbst entscheidet*, *was am Ende als Werk dasteht* und *was es zu tun gäbe, wenn es den Stoff schon
  kann*. Held und Material sind frei.
- **Zwei Schichten statt einer Idee-Phase mit allen Regeln.** Das Spielzeug entsteht mit einem kleinen Heft: Vorgabe,
  Maßstab §3, Schutzregeln A, Stoff. Die Lernschicht bekommt danach das Lernhandwerk B und den Auftrag, das Spielzeug
  nicht zu verändern. Damit kann die Didaktik die Idee nicht mehr abschleifen, bevor es sie gibt.
- **Abschleif-Liste in der Spielprüfung:** Der Prüfer vergleicht die gewählte Skizze mit dem fertigen Spiel und nennt
  jedes Stück Spaß, das fehlt. Ein fehlendes Stück ohne Schutzregel als Grund macht das Spiel rot. Die Streichliste
  („was ist zu viel?“) bleibt.
- **Spielbeginn** **(Christian)**: Beim ersten Mal macht eine Figur einen Zug ohne Erklärung vor, dann spielt das
  Kind. Danach startet das Spiel direkt. Der Knopf „Anleitung“ bleibt. Kein Satz darüber, was man lernt.
- **Rundenende** **(Christian)**: Die Runde endet, wenn das Werk fertig ist. Die Lernsteuerung wählt im Hintergrund,
  welcher Stoff im nächsten Zug steckt, und wechselt ihn, sobald er sitzt. Danach wählt das Kind gleichwertig: weiter
  oder aufhören. *(Annahme)* Ein Werk ist so groß, dass es in 3 bis 5 Minuten fertig wird. Die feste Rundenlänge von
  240 s (`spiele/lernsteuerung.js`, `RUNDE_MS`) und das Ende bei „gekonnt“ gelten für solche Spiele nicht; sitzt
  aller Stoff vor dem Ende des Werks, kommt Wiederholung.
- **Spaß-Probe vor dem Bau** **(Christian)**: nur beim Probe-Spiel. Danach urteilt wie heute Christian über die
  Skizze und ein Mensch in der Probe am Ende. Die zwei Schichten bleiben trotzdem.

## 7. Wege dorthin

1. **Regeln umschreiben und weiterbauen.** Billig. So lief es am 15.11., und das Ergebnis blieb ein Lernspiel. Ob es
   diesmal wirkt, zeigt sich erst nach mehreren Spielen.
2. **Erst ein Probe-Spiel, dann die Regeln** *(gewählt)*. Ein Spiel entsteht auf dem neuen Weg, so weit wie möglich
   mit den vorhandenen Werkzeugen. Erst wenn Christians Tochter es lieber spielt als die jetzigen, werden
   `spielbau.md`, die Aufträge und der Prüfstand dauerhaft umgestellt.
3. **Alte Prototypen zurückholen.** Schnell, löst aber nicht, wie neue Spiele entstehen.

Gewählt ist Weg 2, weil die Regeln schon einmal auf Verdacht umgeschrieben wurden.

## 8. Probe-Spiel

Ein noch nicht gebautes Spiel **(Christian)**. *(Annahme)* **M16 „Aufgabenfamilie“** (Plus und Minus bis 10, Kl. 1):
Acht Themen haben schon die Aufgabenart `rechnen`, und zum selben Stoff gab es am 13.11. den Zahlenzauber, der Spaß
gemacht hat. Andere Kandidaten mit Aufgabenart: M21, M24, G14. M15 „Mach voll“ bräuchte für Ergänzen bis 10 erst
eine neue Aufgabenart.

Ablauf: drei Skizzen nach dem neuen Maßstab → Christian wählt → Spielzeug → Tochter spielt 2 Minuten → Lernschicht
→ Prüfung → Probe.

**Erfolg heißt:** Sie spielt das Spielzeug von sich aus weiter und wählt das fertige Spiel später wieder, ohne dass
jemand es vorschlägt. Kein Erfolg: Sie hört nach der ersten Runde auf oder fragt, was sie tun soll.

**Schneller und günstiger (Christian, 2026-12-21: „im Idealfall“).** Heute kostet ein Spiel im Mittel rund 20 €
(12 Spiele, Median 21,70 €; Ziel war 5–10 €). Der Bau macht davon 60 bis 70 % aus, die Idee-Phase etwa 1 €. Teuer
sind vor allem Neubauten nach der Probe (M37 172 €, S18 60 €, G01 49 €). *(Annahme)* Ziel für das Probe-Spiel:
**unter 12 €** und unter 2 Stunden Rechenzeit, ohne den einmaligen Umbau der Werkzeuge. Hebel: kein Idee-Agent, ein
kleines Heft für das Spielzeug, keine Stufen-Ansichten, eine Einführung aus einem Zug, und ein Nein des Kindes kostet
ein Spielzeug statt eines ganzen Spiels. Gemessen wird je Phase (`spielzeug`, `lernschicht`, `pruefung`).

*(Annahme)* Fällt das Spielzeug durch, entsteht eines aus einer anderen der drei Skizzen. Fällt auch das durch, endet
die Probe, und der Befund geht mit beiden Spielzeugen an Christian. Kein Nachbessern in Schleifen.

## 9. Was sich im Repo ändert

**Für das Probe-Spiel** (klein, rückholbar): `docs/spielideen.md` und Skill `spielideen` (Maßstab §3), zwei neue
Aufträge `spielzeug.md` und `lernschicht.md` neben `idee.md`, ein kleines Heft für das Spielzeug aus
`werkzeuge/spielbau/bauheft.mjs`, die drei Proben und die Abschleif-Liste in `pruefen.md`, ein Schalter je Spiel für
das Rundenende „Werk“ in Lernsteuerung und Durchspiel-Prüfung (`tests/browser/durchspielen.mjs`, G14), die feste
Dateiliste in `tests/skill-spiel-entwickeln.test.mjs`. Alte Spiele laufen unverändert.

**Nach bestandener Probe** (dauerhaft): Regelblock in `docs/spielbau.md` in die Klassen A, B, C umbauen; §1 Spielkern
neu fassen; §8 Einführung kürzen; G14 auf das neue Rundenende als Regel; `einfuehrung-lauf.js` nur beim ersten
Start; Workflow `spiel-bauen.js` mit den zwei Schichten; Hinweise in `grundsaetze.md`, `grundsaetze-bilder.md` (F1)
und `figuren.md`, dass Held, Material und Zauberei Wünsche sind; `tests/skill-spiel-entwickeln.test.mjs`.

## 10. Nicht-Ziele und Anti-Ziele

- **Nicht:** bestehende Spiele umbauen, den Katalog neu schneiden, die Lernsteuerung neu schreiben.
- **Auf keinen Fall:** Spaß über Punkte, Sammelziele, Zeitdruck oder Figuren, die drängen. Ein Spiel, das so
  „funktioniert“, ist gescheitert.
- **Auf keinen Fall:** Stoff, der nur zwischen Spielabschnitten abgefragt wird.

## 11. Dem Bau überlassen

Wie ein Zug mit mehreren richtigen Möglichkeiten an die Lernsteuerung gemeldet wird; wo das Spielzeug-Heft seine
Grenze hat; wie der erste Start je Kind gespeichert wird; wie die Abschleif-Liste ins Urteil grün/rot eingeht.
