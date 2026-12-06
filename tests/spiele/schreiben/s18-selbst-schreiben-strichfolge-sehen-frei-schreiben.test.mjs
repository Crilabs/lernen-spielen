// S18 Selbst schreiben: reine Spiellogik (spiele/schreiben/s18-…/logik.js), Aufgabendaten, Sätze und Lernplan.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ORDNER = "../../../spiele/schreiben/s18-selbst-schreiben-strichfolge-sehen-frei-schreiben";
const L = await import(`${ORDNER}/logik.js`);
const { aufgabenVon, schwierigkeit, darstellbar, ZIEL_MS } = await import("../../../spiele/aufgabenarten.js");
const { ZEICHEN, zeichenMit, strichePunkte } = await import("../../../spiele/woerter/schriftzeichen.js");
const TEXTE = JSON.parse(readFileSync(new URL(`${ORDNER}/texte.json`, import.meta.url), "utf8"));
const PLAN = JSON.parse(readFileSync(new URL("../../../spiele/lernplan.json", import.meta.url), "utf8"));
const SPIELE = JSON.parse(readFileSync(new URL("../../../spiele/spiele.json", import.meta.url), "utf8"));

const daten = (id) => aufgabenVon({ art: "schreiben", zeichen: [id] })[0].daten;

test("Aufgabenart schreiben: Schlüssel, Daten, Schwierigkeit, Ziel, darstellbar", () => {
  const a = aufgabenVon({ art: "schreiben", zeichen: ["l", "i", "gibt-es-nicht"] });
  assert.deepEqual(a.map((x) => x.key), ["schreiben:l", "schreiben:i"]);
  assert.equal(a[1].daten.punkte.length, 1);
  assert.equal(a[1].daten.striche.length, 2);
  assert.equal(ZIEL_MS.schreiben, 8000);
  assert.ok(schwierigkeit(a[1]) > schwierigkeit(a[0]));
  assert.ok(darstellbar(a[0], { art: "schreiben", stufen: ["material"] }));
  assert.ok(!darstellbar(a[0], { art: "schreiben", zeichen: ["o"] }));
  assert.deepEqual(aufgabenVon({ art: "schreiben" }), []);
});

test("die elf zuerst gebauten Themen haben Aufgaben, alle auf allen drei Stufen, und das Spiel stellt sie dar", () => {
  const themen = ["schwung-senkrecht", "schwung-waagerecht", "schwung-kreis-linksherum", "schwung-girlande", "schwung-arkade", "druck-klein-l-i", "druck-klein-t", "druck-klein-c", "druck-klein-o", "druck-klein-a-d", "ziffern-schreiben-gerade"];
  const eintrag = SPIELE.spiele.find((s) => s.id === "kreidebahn");
  assert.equal(eintrag.kategorie, "schreiben");
  assert.deepEqual(eintrag.arten, [{ art: "schreiben", stufen: ["material", "vorstellung", "kopf"] }]);
  for (const id of themen) {
    const t = PLAN.themen.find((x) => x.id === id);
    assert.ok(t, id);
    assert.deepEqual(t.stufen, ["material", "vorstellung", "kopf"], id);
    const a = aufgabenVon(t.aufgaben);
    assert.ok(a.length >= 1, id);
    for (const x of a) assert.ok(eintrag.arten.some((art) => darstellbar(x, art)), x.key);
  }
});

test("jedes Zeichen hat seinen Satz in texte.json (Laut, Ziffer als Zahlwort, Schwung mit Namen)", () => {
  for (const z of ZEICHEN) assert.equal(TEXTE.aufgabe[z.id], z.laut, z.id);
  assert.equal(TEXTE.aufgabe["ziffer-4"], "vier.");
  assert.equal(TEXTE.aufgabe["schwung-senkrecht"], "Regen fällt.");
  assert.equal(Object.keys(TEXTE.aufgabe).length, ZEICHEN.length);
});

test("vorlageImBlatt: links an den Rand der Vorlage gerückt; Reihe nur für Schwünge auf vorstellung, auf kopf ein einziges Element", () => {
  const o = daten("o");
  const v = L.vorlageImBlatt(o, "material");
  assert.equal(Math.min(...v.flat().map((p) => p[0])), L.LINKS);
  assert.deepEqual(L.vorlageImBlatt(o, "kopf"), v, "Buchstaben sind nie eine Reihe");
  const g = daten("schwung-girlande");
  assert.equal(L.vorlageImBlatt(g, "material").length, 1);
  assert.equal(L.alsReihe(g, "material"), false);
  assert.equal(L.alsReihe(g, "vorstellung"), true);
  assert.equal(L.alsReihe(g, "kopf"), false);
  const reihe = L.vorlageImBlatt(g, "vorstellung");
  assert.equal(reihe.length, 1);
  assert.ok(L.breiteVon(reihe) > 2.5 * L.breiteVon(L.vorlageImBlatt(g, "material")));
  assert.equal(L.vorlageImBlatt(g, "kopf").length, 1);
  assert.equal(L.breiteVon(L.vorlageImBlatt(g, "kopf")), L.breiteVon(L.vorlageImBlatt(g, "material")), "kopf: ein Schwung, ein Element");
  assert.equal(L.vorlageImBlatt(daten("schwung-senkrecht"), "vorstellung").length, 3, "Regen: drei Striche");
  assert.equal(L.vorlageImBlatt(daten("schwung-senkrecht"), "kopf").length, 1, "kopf: ein Strich");
  for (const z of ZEICHEN) for (const st of ["material", "vorstellung", "kopf"]) {
    const x = L.vorlageImBlatt(daten(z.id), st);
    for (const [px, py] of x.flat()) assert.ok(px >= 0 && px <= L.BREITE && py >= 0 && py <= L.HOEHE, `${z.id} ${st} ${px},${py}`);
  }
});

test("Lineatur: Schwünge zuerst frei auf der Fläche, Buchstaben und Ziffern immer im Buchstabenhaus", () => {
  assert.equal(L.mitLineatur(daten("schwung-arkade"), "material"), false);
  assert.equal(L.mitLineatur(daten("schwung-arkade"), "vorstellung"), true);
  assert.equal(L.mitLineatur(daten("o"), "material"), true);
});

test("satzZu: der feste Satz der Idee je nach Befund und Zeichen", () => {
  assert.equal(L.satzZu("start", "l"), "hierFaengt");
  assert.equal(L.satzZu("kurz", "i"), "hierWeiter");
  assert.equal(L.satzZu("richtung", "o"), "andersherum");
  assert.equal(L.satzZu("spiegel", "d"), "andersherum");
  assert.equal(L.satzZu("reihenfolge", "t"), "erstStrich");
  assert.equal(L.satzZu("reihenfolge", "i"), "erstStrich");
  assert.equal(L.satzZu("reihenfolge", "d"), "erstBogen");
  assert.equal(L.satzZu("reihenfolge", "a"), "erstBogen");
  assert.equal(L.satzZu("reihenfolge", "ziffer-4"), "nochmal", "keine Ziffer hat einen Bogen zuerst");
  assert.equal(L.satzZu("form", "o"), "nochmal");
});

test("alle Sätze der Idee stehen wörtlich in spiel.js und halten acht Wörter", () => {
  const code = readFileSync(new URL(`${ORDNER}/spiel.js`, import.meta.url), "utf8");
  for (const satz of ["Hier fängt es an.", "Andersherum.", "Erst der Bogen.", "Erst der lange Strich.", "Hier geht es weiter.", "Versuch es noch einmal.", "So geht es. Jetzt du.",
    "Jetzt ohne graue Spur.", "Jetzt hörst du nur das Wort.", "Probier es mit Stift auf Papier.", "Auf dem Tisch liegt ein Blatt.", "Darauf steht ein graues i.", "Am Punkt Nummer eins fängt es an.",
    "Der Pfeil zeigt, wohin der Strich geht.", "Setz den Stift auf den Punkt.", "Fahr den Strich nach unten nach.", "Jetzt noch der Punkt.", "Wo deine Linie nah ist, ist sie dunkelblau.",
    "Wo sie danebengeht, wird sie gestrichelt.", "Das i trocknet und kommt in dein Heft.", "Fängst du woanders an, kommt keine Tinte.", "Dann probierst du es einfach noch einmal.",
    "Jetzt geht es los."]) {
    assert.ok(code.includes(`"${satz}"`), satz);
    assert.ok(satz.split(/\s+/).length <= 8, satz);
  }
  for (const alt of ["Lena", "Ela", "Roller", "Schulhof", "Kreide"]) assert.ok(!/blase\.sage\("[^"]*(Lena|Ela|Roller|Schulhof|Kreide)/.test(code), `${alt} kommt nicht mehr vor`);
});

// ---------- Ansatz, Richtung, Folge: je Strich ----------

const strich = (id, n = 0) => L.vorlageImBlatt(daten(id), "material")[n];
const ver = (id) => L.vorlageImBlatt(daten(id), "material");
const dicht = (s) => { const aus = [s[0]]; for (let i = 1; i < s.length; i++) for (let j = 1; j <= 6; j++) aus.push([s[i - 1][0] + ((s[i][0] - s[i - 1][0]) * j) / 6, s[i - 1][1] + ((s[i][1] - s[i - 1][1]) * j) / 6]); return aus; };

test("ansatz: am Startpunkt richtig, am Start eines späteren Strichs Reihenfolge, sonst daneben (keine Tinte)", () => {
  const t = ver("t");
  assert.equal(L.ansatz(t[0][0], t, 0, 1), "richtig");
  assert.equal(L.ansatz([t[0][0][0] + 20, t[0][0][1] + 20], t, 0, 1), "richtig", "im Radius");
  assert.equal(L.ansatz(t[1][0], t, 0, 1), "reihenfolge");
  assert.equal(L.ansatz([t[0][0][0] + 200, t[0][0][1] + 80], t, 0, 1), "daneben");
  assert.equal(L.ansatz(t[1][0], t, 1, 1), "richtig");
  assert.equal(L.ansatz(t[0][0], t, 1, 1), "daneben", "ein früherer Strich ist keine Reihenfolge-Verwechslung");
  // höhere Genauigkeit verengt den Radius, aber nie unter 0,7 der halben Bandhöhe
  assert.equal(L.startRadius(1), 50);
  assert.equal(L.startRadius(0.4), 35);
  assert.equal(L.ansatz([t[0][0][0] + 45, t[0][0][1]], t, 0, 0.4), "daneben");
});

test("strichUrteil: richtig, andersherum, zu kurz, falsche Form", () => {
  const o = strich("o");
  assert.equal(L.strichUrteil(dicht(o), o), "ok");
  const umgekehrt = [o[0], ...[...o.slice(1)].reverse()];
  assert.equal(L.strichUrteil(dicht(umgekehrt), o), "richtung", "o rechtsherum");
  const l = strich("l");
  assert.equal(L.strichUrteil(dicht(l), l), "ok");
  assert.equal(L.strichUrteil(dicht([l[0], [l[0][0], l[0][1] + 60]]), l), "kurz", "nach einem Drittel abgesetzt");
  assert.equal(L.strichUrteil(dicht([l[0], [l[0][0] + 150, l[0][1] + 100]]), l), "form");
  assert.equal(L.strichUrteil([[10, 10]], [[10, 10]]), "ok", "ein Punkt wird angenommen");
});

test("naeheKlasse und naeheLaeufe: nah, etwas daneben, weit; genauer heißt enger", () => {
  assert.equal(L.naeheKlasse(10, 1), "nah");
  assert.equal(L.naeheKlasse(50, 1), "mittel");
  assert.equal(L.naeheKlasse(90, 1), "weit");
  assert.equal(L.naeheKlasse(20, 0.4), "mittel", "bei 0,4 ist 20 schon etwas daneben");
  const l = strich("l");
  const kind = dicht([[l[0][0], l[0][1]], [l[0][0] + 90, l[0][1] + 100], [l[0][0], l[0][1] + 200]]);
  const laeufe = L.naeheLaeufe([kind], [l], 1)[0];
  const klassen = new Set(laeufe.map((x) => x.klasse));
  assert.ok(klassen.has("nah") && klassen.has("weit"), [...klassen].join());
  assert.ok(laeufe.every((x) => x.punkte.length >= 2));
  assert.equal(L.naeheLaeufe([[[5, 5]]], [l], 1)[0].length, 1, "ein Punkt ein Lauf");
});

test("aufKind: auf kopf links an die Linie des Kindes, sonst bleibt die Ideallinie, wo sie ist", () => {
  const d = ver("d");
  const kind = d.map((s) => s.map(([x, y]) => [x + 200, y]));
  assert.equal(Math.round(L.aufKind(d, kind, false, true).flat()[0][0]), Math.round(kind.flat()[0][0]));
  assert.equal(L.aufKind(d, kind, false, false), d);
});

test("punktBei: Anfang, Mitte, Ende und Richtung der Pfeile", () => {
  const l = [[0, 0], [0, 100]];
  assert.deepEqual([L.punktBei(l, 0).y, L.punktBei(l, 0.5).y, L.punktBei(l, 1).y], [0, 50, 100]);
  assert.equal(L.punktBei(l, 0.5).winkel, 90);
  assert.equal(L.punktBei([[3, 4]], 0.5).x, 3);
});

// ---------- Größenleiter ----------

test("Größenleiter: sieben Sprossen, Millimeter und Genauigkeit wie im Bauheft", () => {
  assert.deepEqual(L.DRUCK_MM, [30, 20, 12, 8, 5]);
  assert.deepEqual(L.GENAU, [1, 0.67, 0.4]);
  const l0 = L.leiterStart();
  assert.deepEqual(L.sprosse(l0), { mm: 30, faktor: 1 });
  assert.deepEqual(L.sprosse({ stufe: 2, ergebnisse: [] }), { mm: 20, faktor: 0.67 });
  assert.deepEqual(L.sprosse({ stufe: 6, ergebnisse: [] }), { mm: 5, faktor: 0.4 });
  assert.equal(L.LEITER.length, 7);
});

test("nachAufgabe: Aufstieg bei 8 von den letzten 10 ohne Hilfe, Rückfall bei 3 Fehlversuchen, Schonung zählt nicht", () => {
  let l = L.leiterStart();
  for (let i = 0; i < 7; i++) {
    const r = L.nachAufgabe(l, { hilfe: 0, fehlversuche: 0 });
    assert.equal(r.wechsel, 0, `nach ${i + 1}`);
    l = r.leiter;
  }
  const auf = L.nachAufgabe(l, { hilfe: 0, fehlversuche: 0 });
  assert.equal(auf.wechsel, 1);
  assert.equal(auf.leiter.stufe, 1);
  assert.deepEqual(auf.leiter.ergebnisse, [], "auf der neuen Sprosse zählt neu");
  // mit Hilfe zählt nicht
  let m = L.leiterStart();
  for (let i = 0; i < 10; i++) m = L.nachAufgabe(m, { hilfe: 1, fehlversuche: 0 }).leiter;
  assert.equal(m.stufe, 0);
  // 8 von 10: zwei mit Hilfe dazwischen sind erlaubt
  let n = L.leiterStart();
  let wechsel = 0;
  for (const h of [0, 1, 0, 0, 1, 0, 0, 0, 0, 0]) { const r = L.nachAufgabe(n, { hilfe: h, fehlversuche: 0 }); n = r.leiter; wechsel += r.wechsel; }
  assert.equal(wechsel, 1);
  // Rückfall
  const zurueck = L.nachAufgabe({ stufe: 3, ergebnisse: [true] }, { hilfe: 0, fehlversuche: 3 });
  assert.equal(zurueck.wechsel, -1);
  assert.equal(zurueck.leiter.stufe, 2);
  assert.equal(L.nachAufgabe(L.leiterStart(), { hilfe: 0, fehlversuche: 5 }).leiter.stufe, 0, "unter der untersten Sprosse geht es nicht");
  // Schonung: die erste Aufgabe nach einem Wechsel der Lernstufe zählt nicht
  assert.equal(L.nachAufgabe({ stufe: 3, ergebnisse: [] }, { hilfe: 0, fehlversuche: 4, schonung: true }).wechsel, 0);
  // oben endet es
  let oben = { stufe: 6, ergebnisse: [] };
  for (let i = 0; i < 12; i++) oben = L.nachAufgabe(oben, { hilfe: 0, fehlversuche: 0 }).leiter;
  assert.equal(oben.stufe, 6);
});

test("bandPixel: Millimeter mal Pixel je Millimeter, nie größer als der Platz; ohne Eichung 96 dpi", () => {
  assert.ok(Math.abs(L.PX_PRO_MM_STANDARD - 3.7795) < 0.001);
  assert.equal(Math.round(L.bandPixel(30, L.PX_PRO_MM_STANDARD, 500)), 113);
  assert.equal(L.bandPixel(30, 4, 100), 100);
});

// ---------- Heft ----------

test("heftEintrag: klein gespeichert, ab der linken Kante, Tupfer bleibt ein Punkt", () => {
  const i = ver("i");
  const e = L.heftEintrag("i", i.map((s) => s.map(([x, y]) => [x + 300, y])));
  assert.equal(e.id, "i");
  assert.equal(Math.min(...e.striche.flat().map((p) => p[0])), 0);
  assert.equal(e.striche[1].length, 1);
  assert.ok(e.striche[0].length <= 40);
  assert.ok(JSON.stringify(e).length < 700, "klein genug für den Speicher");
});

test("Heft: 24 Zeichen je Seite, dann blättert es um (die Seite beginnt neu, die Zahl der Seiten wächst still)", () => {
  assert.equal(L.HEFT_SEITE, 24);
  let h = { eintraege: [], seiten: 0 };
  for (let n = 0; n < 24; n++) { assert.equal(L.heftVoll(h), false); h = L.heftMit(h, { id: String(n), striche: [] }); }
  assert.equal(h.eintraege.length, 24);
  assert.equal(L.heftVoll(h), true);
  h = L.heftMit(h, { id: "neu", striche: [] });
  assert.deepEqual(h.eintraege.map((x) => x.id), ["neu"]);
  assert.equal(h.seiten, 1);
});

// ---------- Prüfstand ----------

test("Prüfzüge: richtig, gegenlauf (Ansatz stimmt, jeder Strich ist umgekehrt), bei mehreren Strichen auch die umgekehrte Reihenfolge", () => {
  assert.deepEqual(L.pruefZuege(ver("o")), ["richtig", "gegenlauf"]);
  assert.deepEqual(L.pruefZuege(ver("t")), ["richtig", "gegenlauf", "reihenfolge"]);
  const t = ver("t");
  assert.deepEqual(L.pruefZug(t, "richtig"), t);
  assert.deepEqual(L.pruefZug(t, "gegenlauf")[0][0], t[0][0], "der Anfang liegt am Startpunkt");
  const kr = ver("o");
  const rueck = L.pruefZug(kr, "gegenlauf")[0];
  assert.deepEqual(rueck[0], kr[0][0], "jeder Strich beginnt an seinem Startpunkt");
  assert.deepEqual(rueck[1], kr[0].at(-2).map((v, i) => v - kr[0].at(-1)[i] + kr[0][0][i]), "und läuft in umgekehrter Richtung");
  assert.deepEqual(L.pruefZug(t, "reihenfolge")[0], t[1]);
});

test("jeder falsche Prüfzug zählt wirklich als Fehlversuch (Ansatz stimmt, Strich oder Ganzes ist falsch), der richtige gelingt", () => {
  const ids = ZEICHEN.map((z) => z.id);
  for (const id of ids) for (const stufe of ["material", "vorstellung", "kopf"]) {
    const d = daten(id);
    const v = L.vorlageImBlatt(d, stufe);
    const frei = d.art === "schwung";
    for (const faktor of [1, 0.4]) {
      const ausrichten = stufe === "kopf";
      for (const wie of L.pruefZuege(v)) {
        const kind = L.pruefZug(v, wie).map(dicht);
        let urteil;
        if (ausrichten) urteil = L.erkenne(kind, v, { frei, faktor, ausrichten }).ok ? "ok" : "fehl";
        else {
          // je Strich in der Reihenfolge des Kindes, wie das Spiel es tut
          let fehl = false;
          for (let n = 0; n < kind.length && !fehl; n++) {
            const a = L.ansatz(kind[n][0], v, n, faktor);
            if (a !== "richtig") { fehl = a === "reihenfolge"; if (a === "daneben") fehl = null; break; }
            if (L.strichUrteil(kind[n], v[n]) !== "ok") fehl = true;
          }
          urteil = fehl === true ? "fehl" : fehl === null ? "ansatz" : L.erkenne(kind, v, { frei, faktor, ausrichten }).ok ? "ok" : "fehl";
          if (fehl === true) urteil = "fehl";
        }
        if (wie === "richtig") assert.equal(urteil, "ok", `${id} ${stufe} ${faktor}`);
        else assert.equal(urteil, "fehl", `${id} ${stufe} ${faktor} ${wie}: ${urteil}`);
      }
    }
  }
});

test("alle Vorlagen liegen im Blatt (auf allen drei Stufen)", () => {
  for (const z of ZEICHEN) for (const st of ["material", "vorstellung", "kopf"]) {
    for (const [px, py] of L.vorlageImBlatt(daten(z.id), st).flat()) assert.ok(px >= 0 && px <= L.BREITE && py >= 0 && py <= L.HOEHE, `${z.id} ${st}`);
  }
});

// Rückmeldung 2026-12-06, Punkt 4: bewertet wird erst, wenn das ganze Zeichen geschrieben ist.
test("ganzGeschrieben: kein Zeichen ist nach einem Teil der Striche fertig, auch nicht die 7 (erster Strich über 80 % der Länge)", () => {
  for (const z of ZEICHEN) for (const st of ["material", "kopf"]) {
    const v = L.vorlageImBlatt(daten(z.id), st);
    for (let k = 1; k < v.length; k++) assert.equal(L.ganzGeschrieben(v.slice(0, k), v), false, `${z.id} ${st}: ${k} von ${v.length} Strichen`);
    assert.equal(L.ganzGeschrieben(v, v), true, `${z.id} ${st}: alle Striche`);
  }
  // der Fall, der sich bestätigt hat: bereit() allein sagt bei der 7 nach dem ersten Strich schon ja
  const v7 = L.vorlageImBlatt(daten("ziffer-7"), "kopf");
  assert.equal(L.bereit(v7.slice(0, 1), v7), true);
  assert.equal(L.ganzGeschrieben(v7.slice(0, 1), v7), false);
});

test("ganzGeschrieben: wer viel zu viel schreibt, ist auch fertig (sonst bliebe es ohne Antwort)", () => {
  const v = L.vorlageImBlatt(daten("ziffer-7"), "kopf");
  const wirr = [[[100, 100], [500, 100], [100, 200], [500, 200], [100, 100], [500, 250]]];
  assert.equal(L.ganzGeschrieben(wirr, v), true);
});

test("setztWeiter: ein abgebrochener Strich geht weiter, wenn der Stift innerhalb von 1 s nahe am Ende aufsetzt", () => {
  assert.equal(L.ABSCHLUSS_MS, 800);
  assert.equal(L.WEITER_MS, 1000);
  assert.equal(L.setztWeiter([200, 150], [210, 160], 400), true);
  assert.equal(L.setztWeiter([200, 150], [200, 150 + L.WEITER_RADIUS], 1000), true, "an der Grenze");
  assert.equal(L.setztWeiter([200, 150], [210, 160], 1001), false, "zu spät");
  assert.equal(L.setztWeiter([200, 150], [300, 150], 300), false, "zu weit weg");
});
