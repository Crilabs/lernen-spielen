# S18 Selbst schreiben – Spielidee „Schreibpult“ (2026-12-05, Neubau)

Katalog S18 · Schreiben · `spiele/schreiben/s18-selbst-schreiben-strichfolge-sehen-frei-schreiben/` · Vorgabe: „S18 neu – Schreiben üben, das selbst Spaß macht“ (Christian, 2026-12-05) · Kl. 1, Stufen material, vorstellung, kopf. Ersetzt „Kreidebahn“ (2026-11-18). **(Annahme)** = korrigierbar.
## 1. Spielkern
- **Held:** die eigene Tinte des Kindes – keine Figur (Vorgabe Nr. 1, 8). Sie fließt nur, wo richtig angesetzt wird, und das gelungene Zeichen wandert als Handschrift des Kindes in „Mein Heft“.
- **Handlung:** mit Stift oder Finger die Ideallinie nachfahren (material, vorstellung) bzw. frei schreiben (kopf). Nur diese eine; Stift-Schaltfläche aus `spiele/schrift/stift.js` unverändert.
- **Wirkung (startet sofort unter dem Stift, Abschluss ≈ 2,5 s):** Beim Ziehen satte Tinte mit leichtem Auslaufen und ein Kratzen, dessen Tempo dem Stift folgt. Nach dem letzten Strich (0–1 s) färbt sich die eigene Linie Abschnitt für Abschnitt nach der Nähe zur Ideallinie, die dünn darunter liegt; (1–2,5 s) das gelungene Zeichen glänzt kurz, wird matt und gleitet in die nächste Lücke der Heftzeile. Bleibendes Bild: das Zeichen in der Handschrift des Kindes im Heft. Der nächste Tipp überspringt.
- **Takt** (sicheres Kind, Einzelzeichen): Wort gesprochen 0,5 s + Schreiben 2–3 s + Wirkung 2,5 s → ≈ 6 s. Wörter: je Zeichen ≈ 3 s, Vergleich einmal am Ende (Stoff mit mehr Schritten, §2).
- Ein Kind sieht die breite graue Spur mit dem Startpunkt „1“ und dem Pfeil und weiß sofort, dass es sie nachfahren soll.
- **Lernweg:** Der Umweg ist Ausmalen ohne Bewegungsplan – irgendwo ansetzen, hin und her schrubben, bis die graue Spur bedeckt ist. Hier ist er länger: Ohne Ansatz am Startpunkt fließt keine Tinte, ein Strich gegen den Pfeil bleibt blass, und die Farbe der Nähe zeigt jedes Ausfransen. Der kürzeste Weg ist der Bewegungsplan selbst: Start, Richtung, Folge, eine glatte Linie.
## 2. Woher die Schwierigkeit kommt
- Aus dem Stoff (Strichzahl, Drehwechsel, Bänder, Wörter statt Zeichen, Schreibschrift in einem Zug) und aus der Hand: kleinere Lineatur und engere Toleranz wachsen automatisch mit dem Können, die Vorlage nimmt über die Stufen ab.
## 3. Bühne
- Ein ruhiges Schreibpult: Holztisch in warmem Licht von links, darauf ein großes cremeweißes Blatt mit feiner Faser (das Hellste, füllt die Mitte), oben rechts ein Stifteglas (`<ls-objekt art="stiftebecher">`), daneben ein Tintenfass. Keine weiteren Dinge.
- **Lernfeld als Matte:** auf dem Blatt die Lineatur (`<ls-buchstabenhaus>`, D10; Schreibschrift Lineatur 2), Schwünge auf material frei auf der Fläche. Größe in Millimetern nach der Größenleiter (Nr. 4 der Vorgabe).
- **„Mein Heft“:** ein schmales, aufgeschlagenes Heft am linken Rand, schräg, Zeilen mit den gelungenen Zeichen; es verdeckt nie die Lineatur. Leiste, Blase (`ohne-text`), Hilfe, Pause, Stift-Schaltfläche an festen Plätzen.
## 4. Eine Aufgabe, Sekunde für Sekunde (druck-klein-a-d, Zeichen d, material)
- **0 s:** Erzähler „d.“ Auf dem Blatt die breite hellgraue Ideallinie, Startpunkt „1“ (grün, mit Ring) oben rechts am Bogen, Pfeil linksherum; Startpunkt „2“ oben am Stab mit Pfeil nach unten.
- **Richtig** (gelungen = Ansatz, Richtung, Folge stimmen, Nähe in der Toleranz der aktuellen Genauigkeit): Das Kind setzt an „1“ an, zieht den Bogen, dann den Stab von oben. Tinte fließt, Kratzen; Nähe-Farben, Trocknen, ab ins Heft (§1). Kein Satz.
- **Ansatz daneben** (Stift setzt außerhalb des Startradius auf): Es kommt keine Tinte, der Startpunkt pulsiert einmal. „Hier fängt es an.“ (nur beim ersten Mal je Aufgabe). Kein Fehlversuch.
- **Richtung oder Folge daneben** (Bogen rechtsherum, Stab zuerst): Der Strich bleibt grau-blass, der richtige Pfeil läuft einmal an der Linie entlang (0,8 s). „Andersherum.“ bzw. „Erst der Bogen.“ Dann „Versuch es noch einmal.“ Der blasse Strich verblasst ganz; die gelungenen Striche bleiben. Zählt als Fehlversuch.
- **Nähe daneben** (Start, Richtung, Folge stimmen, Linie zu weit weg): Die Nähe-Farben zeigen es – weit daneben orange und gestrichelt; das Zeichen trocknet nicht, es verblasst nach 1,5 s. „Versuch es noch einmal.“ Zählt als Fehlversuch.
- **Zu kurz** (Christian, 2026-12-02: nie Stille): Fehlt ein Strich oder ist einer zu kurz, pulsiert nach 1 s der Startpunkt des fehlenden Strichs, sein Pfeil läuft. „Hier geht es weiter.“
- **Hilfe Stufe 1** (nach dem 2. Fehlversuch, Probe): der Startpunkt leuchtet im Sonnenring, der Pfeil des ersten Strichs läuft. „Hier fängt es an.“
- **Hilfe Stufe 2** (Lösung, Kind führt aus): Die Ideallinie wird langsam mit Tinte vorgeschrieben (unsichtbare Hand, ≈ 2,5 s), dann fährt das Kind nach. „So geht es. Jetzt du.“ Zählt nicht als gekonnt.
## 5. Stufen
- **material:** volle Ideallinie, Startpunkte, Nummern, Pfeile. **vorstellung:** nur Startpunkte und Pfeile; die Ideallinie erscheint erst nach dem Schreiben zum Vergleich. **kopf:** nur das gesprochene Zeichen bzw. Wort (Schreibschrift: zusätzlich klein in Druckschrift oben am Blatt), frei schreiben, danach Vergleich.
- **Wechsel als Bild (§8):** Stufe: die graue Spur zieht sich in die Startpunkte zurück (0,6 s) bzw. die Punkte verblassen. Thema: das Blatt wird zur Seite geschoben, ein neues gleitet herein. Größe: die Lineatur wächst oder schrumpft in 0,6 s. Beim ersten Mal auf einer neuen Stufe schreibt das Kind ein Zeichen ohne Fehlversuch-Zählung (Mini-Einführung).
- **Größenleiter** läuft quer zu den Stufen und wird je Kind gespeichert; sie bremst nie das „gekonnt“ der Lernsteuerung (G14).
## 6. Alle Sätze wörtlich (Erzähler, ≤ 8 Wörter)
- Aufgabe: „{laut}“ (z. B. „d.“, „vier.“, „Regen fällt.“, Wort: „{wort}.“). Richtig: kein Satz.
- Feste Sätze: „Hier fängt es an.“ · „Andersherum.“ · „Erst der Bogen.“ · „Erst der lange Strich.“ · „Hier geht es weiter.“ · „Versuch es noch einmal.“ · „So geht es. Jetzt du.“
- Wechsel: „Jetzt ohne graue Spur.“ · „Jetzt hörst du nur das Wort.“ · Größe: kein Satz. Rundenanfang: kein Satz. Pause (Mach mit): „Probier es mit Stift auf Papier.“
- **Einführung** (echtes Bild, Beispiel i): „Auf dem Tisch liegt ein Blatt.“ · „Darauf steht ein graues i.“ · „Am Punkt Nummer eins fängt es an.“ (Ring) · „Der Pfeil zeigt, wohin der Strich geht.“ (Ring) · „Setz den Stift auf den Punkt.“ (Kind) · „Fahr den Strich nach unten nach.“ (Kind) · „Jetzt noch der Punkt.“ (Kind) · „Wo deine Linie nah ist, ist sie dunkelblau.“ · „Wo sie danebengeht, wird sie gestrichelt.“ · „Das i trocknet und kommt in dein Heft.“ (Ring aufs Heft) · „Fängst du woanders an, kommt keine Tinte.“ · „Dann probierst du es einfach noch einmal.“ · „Jetzt geht es los.“ Weiter nur nach dem Zug des Kindes (`einfuehrung-lauf.js`). Feste Texte zusammen ≈ 800 Zeichen.
## 7. Freude
- Wirkung, abwechselnd und verschieden groß: das Zeichen gleitet ruhig ins Heft · es hüpft einmal klein in seine Lücke · selten (jede vierte bis fünfte) glitzert die nasse Tinte über das ganze Zeichen, bevor es matt wird. Ist eine Heftseite voll, blättert sie mit Rascheln um.
- Ein gelungenes Wort mit Objektbild (`spiele/objekte/`, z. B. „Dose“, „Buch“ später mit Großbuchstaben) lässt sein Bild neben der Heftzeile ≈ 1,5 s lebendig werden (Deckel hüpft, Buch klappt auf).
- Klänge (Web Audio, leise): Kratzen (gefiltertes Rauschen, Tempo nach Stiftgeschwindigkeit), weiches Tupf für Punkte, heller Glanzton beim Trocknen, Papierrascheln.
- Witz ab und zu (höchstens jede sechste, nie nach Fehlversuch): aus dem Tintenfass steigt ein kleines Bläschen und macht Plopp · ein Stift im Glas kippt leise gegen den Rand.
## 8. Daten
- `spiele/spiele.json`, Eintrag `kreidebahn` (Id bleibt): titel „Selbst schreiben“, thema „Schwünge, Buchstaben, Ziffern, Wörter“, kategorie „schreiben“, symbol bleibt, datei bleibt, text „Mit Stift oder Finger nachfahren, die Tinte zeigt, wie nah.“, beschreibung „Das Kind fährt Schwünge, Ziffern, Buchstaben und Wörter auf einem Blatt nach und schreibt sie später frei. Tinte fließt nur am richtigen Startpunkt; danach färbt sich die eigene Linie nach ihrer Nähe zur Vorlage. Gelungenes trocknet und füllt das eigene Heft.“, arten `[{ art: "schreiben", stufen: [material, vorstellung, kopf] }, { art: "schreibschrift", stufen: [material, vorstellung, kopf] }]`, regal `null`.
- Aufgabenart `schreiben` bleibt; erweitert um Wörter **(Annahme)**: Spezifikation `{ art: "schreiben", zeichen: ["a","d"], woerter: ["da"] }`, Schlüssel `schreiben:wort:da`, daten `{ wort, zeichen: [...] }`; Wörter nur aus schon geübten Zeichen. `schreibschrift` (S20) wird mitgenutzt, Vorlage aus `wort()`. `ZIEL_MS.schreiben` bleibt 8000.
- Zuerst gebaut: die elf Themen aus dem Bauheft auf allen Stufen; neue Druck-Kleinbuchstaben werden als Vorlagen angelegt, ihre Themen bekommen `{art:"schreiben"}` erst, wenn ihr Test grün ist.
## 9. Bausteine
- vorhanden: `spiele/rahmen/` (leiste, blase `ohne-text`, hilfe, pause, knopf, `einfuehrung-lauf.js`, `pruefen.js`, `<ls-gekonnt>`, `<ls-buchstabenhaus>`), `spiele/lernsteuerung.js`, `spiele/schrift/stift.js`, `spiele/schrift/erkennen.js`, `spiele/kern/vorlagen.js` (`wort()`), `spiele/woerter/schriftzeichen.js`, `spiele/kern/speicher.js`, `spiele/objekte/` (stiftebecher, dose, buch), `logik.js` und Test-Schnittstelle des alten Spiels.
- neu: `raum.js` Schreibpult (Tisch, Blatt, Tintenfass) statt Schulhof; Tintenstrich mit Auslaufen und Kratzen; Nähe-Färbung je Abschnitt; Heft mit Speicherung und Umblättern; Größenleiter (je Kind, `speicher.js`); `erkennen.js` um Toleranzfaktor und Abstand je Abschnitt erweitert (Node-Test); Eichung „Bildschirm messen“ in `spiele/eltern.html` (gerätebezogen, ohne Eichung 96 dpi); fehlende Druck-Kleinbuchstaben (e f g h j k m n p r s u v w x y z ä ö ü ß) als Vorlagen nach den bayerischen Richtformen (QUELLEN.md) mit Unit-Test je Zeichen; Zusatz in `docs/grundsaetze-bilder.md` D7 (Vorgabe Nr. 2).
- Kein neues Lernzeichen: Nähe-Farben und Heft sind spieleigen (Farbe nie allein, gestrichelt dazu).
- **Freigabe nötig:** S18 hat keinen Helden aus der Runde und keine Figur (Vorgabe 2026-12-05 Nr. 1, 8), §1 verlangt „immer ein Kind der Runde“ (Christian, 2026-11-15). Gilt für S18 die Ausnahme „die eigene Tinte ist der Held“?
## 10. Gestrichen
- Schulhof, Ela auf dem Roller, Lenas Kreidespur, Hof-Schild, Lena-Fahrten, Roller-Zubehör: Vorgabe Nr. 1; die Tinte zeigt alles selbst.
- Vorzeigen durch Kinder der Runde (Katalog): die Ideallinie und Hilfe 2 („unsichtbare Hand“) zeigen die Bewegung.
- Schild am Kaufladen, Laden öffnet (Katalog-Wirkung): Sachwelt; das Heft ist das bleibende Bild.
- Punkte, Sterne, Zähler, Seitenzahl im Heft: G2; das volle Heft zeigt den Fortschritt.
- Druck-Großbuchstaben: Quellenlage erst prüfen (Vorgabe Nr. 6), nicht raten.
- stifthaltung: ohne Kamera nicht prüfbar; nur Mach mit.
- Schönheit, Druck, Tempo als Kriterium: Vorgabe Nr. 3.
## 11. Abweichungen von der Vorgabe
- Nähe daneben zählt als Fehlversuch (die Vorgabe nennt nur Richtung/Folge): sonst wäre „gelungen“ ohne Folgen, und die Hilfe-Leiter (G6) bekäme kein Signal.
- „Erst der Bogen.“ zusätzlich zu „Erst der lange Strich.“: beim d und a kommt der Bogen zuerst; ein Satz für jede Strichfolge-Art, beide ≤ 8 Wörter.
- Hilfe 2 mit Satz „So geht es. Jetzt du.“: die Vorgabe nennt keinen; G6 und §3 erlauben einen kurzen Satz.
- Einführungssatz „Am Punkt Nummer eins fängt es an.“ statt „Am Punkt mit der Eins …“: die Textprüfung (`werkzeuge/spielbau/texte.mjs`) lehnt eine Zahl nach „der“ ab (die Stimme läse sie als Ordnungszahl).
- Gebaut ohne Wörter, Sätze, Großbuchstaben und die neuen Druck-Kleinbuchstaben: nur die elf Themen aus dem Bauheft (Idee §8, „Zuerst gebaut“). Beim ersten Mal auf einer neuen Lernstufe zählt das Zeichen nicht für die Größenleiter, aber ein Fehlversuch wird wie sonst gezählt (der Prüfstand verlangt die Hilfe nach dem zweiten).

## Freigabe (2026-12-05, Claude im Auftrag von Christian: „bitte entscheide selbst“)
- Frage des Laufs: §1 verlangt ein Kind der Runde als Held, die Vorgabe streicht jede Figur. Entscheidung: **Ausnahme
  für S18**, der Held ist die eigene Tinte des Kindes; keine Figur. Grund: Christians Vorgabe („kein Spiel, das Schreiben
  selbst soll Spaß machen“).
- Befund 1 der Spielprüfung r2 umgesetzt: Die Tinte endet am Blattrand (`overflow: clip` am Blatt).
- Befund 2 (Blatt bei „Regen fällt“ auf material wirkt leer) bleibt für die nächste Runde.
