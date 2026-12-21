# M16 Aufgabenfamilie – Spielzeug „Raupe Rosa“

Katalog M16 · Mathe · Kl. 1 · `spiele/mathe/m16-aufgabenfamilie/` · Skizze 1 aus `docs/spiele/ideen/m16.md`. Nur der Kern; Lernschicht folgt.
## 1. Die Skizze, wie sie gebaut ist
- **Held:** Rosa, eine Raupe aus so vielen Perlen wie die Zahl des Werks (3 bis 10), lebt auf einem Blatt unter einem großen Apfelbaum.
- **Zug:** Das Kind zieht Rosas Kopf in einen Apfel (die Kette folgt dem Finger) und lässt los. Draußen sieht man einen Teil, der Rest steckt im Apfel. Es legt aus der Schale so viele Perlen aufs Brett, wie es drinnen vermutet, und tippt auf den runden Knopf mit den drei Perlen und dem Pfeil.
- **Wirkung (≈ 2,2 s):** Rosa kriecht weiter; Perle für Perle kommt am anderen Loch heraus (Knack, jede einen Ton höher), hüpft unter die gelegten Perlen, die draußen rutschen in den Apfel. Am Apfel wächst ein Anhänger mit den zwei Teilen (draußen, drinnen); die Karte mit Familiendreieck und vier Aufgaben ist gestrichen (Christian, 2026-12-21: eine Sekunde lang alle Möglichkeiten zu zeigen, bringt nichts). Ein Tipp überspringt.
- **Daneben:** Es kommen b Perlen heraus, das Brett zeigt den Unterschied: die überzählige gelegte Perle kullert, Rosa schaut verwundert; fehlt eine, steht Rosas überzählige Perle über. Dann kriecht Rosa zurück, Gang und gelegte Perlen bleiben, das Kind legt um.
- **Werk:** 4 bis 8 Äpfel (je nach Zahl), jeder bekommt Gang und Anhänger. Ist der letzte durchbohrt, rollt Rosa sich im größten Apfel ein und schläft. Dann steht alles still; ein Tipp beginnt einen neuen Baum.
## 2. Was das Kind entscheidet
- Welchen Apfel (kleine schlucken wenige Perlen, große mehr), wie tief Rosa hineinkriecht, wie viele Perlen es legt, in welcher Reihenfolge der Baum entsteht. Jede Teilung ist ein guter Zug.
## 3. Die drei Proben
- **Spielzeug:** Wer die Teilungen kann, plant den Baum und sucht für jeden Apfel einen neuen Gang; es gibt immer noch etwas zu entscheiden.
- **Verwachsen:** Ohne Zahl der Perlen gäbe es keine Rosa, keinen Gang, keinen Anhänger; mit 3 statt 7 Perlen sind andere Äpfel und Teilungen möglich.
- **Aus oder für:** Knack, Gang und Anhänger folgen aus der gewählten Teilung; es gibt keinen Stern, keinen Zähler, kein Lob.
## 4. Die Naht
- `naechsterStoff()` (einmal je Werk) liefert `{ id: "rechnen-7", zahl: 7, klasse: 1 }` zufällig aus rechnen-3 bis rechnen-10.
- `zugFertig({ stoff, ok })` bekommt den Stoff und `ok = (gelegt === drinnen)` nach jedem Versuch; im Spielzeug tut sie nichts.
## 5. Abweichungen von der Vorgabe
- Lenas Zusatzaufgabe fehlt (laut Vorgabe gestrichen). Sonst keine.
- Hinweisringe um Rosas Kopf und die Schale pulsieren, bis der erste Zug gemacht ist; sie drängen nicht (nichts läuft von selbst).
