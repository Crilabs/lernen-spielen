// G01 Dreieck und Kreis: reine Spiellogik (spiele/grammatik/g01-…/logik.js), die Sätze aus Daten und die Bilder.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ORDNER = "../../../spiele/grammatik/g01-dreieck-und-kreis-wortarten-mit-symbolen";
const L = await import(`${ORDNER}/logik.js`);
const { BILD_IDS, hatBild, bildSvg } = await import(`${ORDNER}/bilder.js`);
const { aufgabenVon } = await import("../../../spiele/aufgabenarten.js");
const { SAETZE, saetzeFuer, verbTeile, probeText, danebenText } = await import("../../../spiele/woerter/wortarten.js");
const TEXTE = JSON.parse(readFileSync(new URL(`${ORDNER}/texte.json`, import.meta.url), "utf8"));

const nomen = aufgabenVon({ art: "wortart", ziel: ["nomen"] });
const verb = aufgabenVon({ art: "wortart", ziel: ["verb"], kopf: ["verb", "nomen"] });
const adj = aufgabenVon({ art: "wortart", ziel: ["adjektiv"] });
const von = (liste, satz) => /** @type {any} */ (liste.find((a) => a.daten.satz === satz));

test("Daten: jeder Satz hat Wörter mit Wortart, Nomen mit Artikel, Verben mit gleichem Stamm in ich und du", () => {
  assert.ok(SAETZE.length >= 30);
  assert.equal(new Set(SAETZE.map((s) => s.id)).size, SAETZE.length);
  for (const s of SAETZE) {
    const roh = s.woerter.map((w) => w.wort).join(" ");
    assert.match(s.text, /[.?]$/, s.id);
    assert.equal(s.text.slice(0, -1), `${roh[0].toUpperCase()}${roh.slice(1)}`, s.id);
    for (const w of s.woerter) {
      if (w.art === "nomen") assert.ok(["der", "die", "das"].includes(/** @type {string} */ (w.artikel)) && w.grundform === w.wort, `${s.id} ${w.wort}`);
      if (w.art === "verb") {
        const t = verbTeile(w);
        assert.ok(t.stamm.length >= 1, `${s.id} ${w.wort}`);
        assert.equal(t.stamm + t.t, w.wort);
        assert.equal(t.stamm + t.ich, w.ich);
        assert.equal(t.stamm + t.du, w.du);
        assert.ok(w.wort.length <= 8 && w.grundform);
      }
      if (w.art === "nomen") assert.ok(w.wort.length <= 7, `${w.wort} passt nicht ins Kästchen`);
      if (w.bild) assert.ok(hatBild(w.bild), `Bild ${w.bild}`);
    }
  }
  assert.ok(BILD_IDS.length >= 13);
  assert.match(bildSvg("katze"), /^<svg /);
  assert.throws(() => bildSvg("gibtesnicht"));
});

test("Schwierigkeit 0: Wörter mit Bild; Nomen- und Verbsätze ohne Adjektive, Adjektivsätze für sich", () => {
  for (const s of SAETZE.filter((x) => x.schwierigkeit === 0)) {
    for (const w of s.woerter.filter((x) => x.art === "nomen" || x.art === "verb")) assert.ok(w.bild, `${s.id} ${w.wort}`);
  }
  assert.ok(saetzeFuer("nomen").every((s) => !s.woerter.some((w) => w.art === "adjektiv")));
  assert.equal(saetzeFuer("adjektiv").length, 6);
  assert.deepEqual(saetzeFuer("pronomen"), []);
});

test("Proben als Sprechtext: Nomen das Paar, Verb ich und du, Adjektiv Artikel, Adjektiv, Nomen; falsche Proben als Frage", () => {
  const s = SAETZE.find((x) => x.id === "katze-gaehnt");
  assert.equal(probeText(s.woerter[1]), "Die Katze.");
  assert.equal(probeText(s.woerter[2]), "Ich gähne, du gähnst.");
  assert.equal(probeText(s.woerter[0]), null);
  assert.equal(probeText(SAETZE.find((x) => x.id === "grosser-hund-bellt").woerter.find((w) => w.art === "adjektiv")), "Der große Hund.");
  assert.equal(danebenText("nomen", s.woerter[2]), "Der gähnt?");
  assert.equal(danebenText("verb", s.woerter[1]), "Ich Katze?");
  assert.equal(danebenText("nomen", s.woerter[0]), "Der die?");
});

test("plan: material zeigt nur Inhaltswörter einzeln mit Bild, ein Symbol je Wort der Wortart", () => {
  const p = /** @type {any} */ (L.plan(von(nomen, "katze-gaehnt"), "material"));
  assert.deepEqual(p.karten.map((k) => [k.i, k.wort.wort, k.bild]).sort((a, b) => a[0] - b[0]), [[1, "Katze", "katze"], [2, "gähnt", "gaehnen"]], "dieselben Wörter, nur in gemischter Reihe");
  assert.deepEqual(L.plan(von(nomen, "katze-gaehnt"), "material").karten.map((k) => k.i), p.karten.map((k) => k.i), "dieselbe Aufgabe mischt sich immer gleich");
  const satz = /** @type {any} */ (L.plan({ ...von(nomen, "ball-liegt"), daten: { ...von(nomen, "ball-liegt").daten, reihenfolge: "satz" } }, "material"));
  assert.deepEqual(satz.karten.map((k) => k.wort.wort), ["liegt", "Ball"], "Satzreihenfolge für die Einführung");
  assert.deepEqual(p.symbole, ["nomen"]);
  const zwei = /** @type {any} */ (L.plan(von(nomen, "katze-jagt-ball"), "material"));
  assert.deepEqual(zwei.karten.map((k) => k.wort.wort).sort(), ["Ball", "Katze", "jagt"]);
  assert.deepEqual(zwei.symbole, ["nomen", "nomen"]);
});

test("plan: vorstellung und kopf zeigen den ganzen Satz ohne Bilder; kopf trägt die Wortarten aus kopfZiel", () => {
  const v = /** @type {any} */ (L.plan(von(verb, "katze-jagt-ball"), "vorstellung"));
  assert.equal(v.karten.length, 5);
  assert.ok(v.karten.every((k) => k.bild === null));
  assert.deepEqual(v.symbole, ["verb"]);
  const k = /** @type {any} */ (L.plan(von(verb, "katze-jagt-ball"), "kopf"));
  assert.deepEqual(k.symbole, ["nomen", "nomen", "verb"], "Dreiecke vor dem Kreis in fester Reihe");
  const n = /** @type {any} */ (L.plan(von(nomen, "katze-jagt-ball"), "kopf"));
  assert.deepEqual(n.symbole, ["nomen", "nomen"]);
  const a = /** @type {any} */ (L.plan(von(adj, "grosser-hund-bellt"), "vorstellung"));
  assert.deepEqual(a.symbole, ["adjektiv"]);
  assert.equal(L.plan({ key: "mal:6*7" }), null);
  assert.equal(L.plan({ key: "wortart:nomen:gibtesnicht" }), null);
});

test("passt: nur die Wortart des Wortes; richtigesKaestchen: das erste freie Wort der Art; Gegenprobe an Inhaltswörtern", () => {
  const p = /** @type {any} */ (L.plan(von(nomen, "katze-jagt-ball"), "kopf"));
  const katze = p.karten[1];
  assert.equal(L.passt(katze, "nomen"), true);
  assert.equal(L.passt(katze, "verb"), false);
  assert.equal(L.passt(p.karten[0], "nomen"), false, "der Artikel trägt kein Symbol");
  assert.equal(L.richtigesKaestchen(p.karten, new Set(), "nomen").wort.wort, "Katze");
  assert.equal(L.richtigesKaestchen(p.karten, new Set([1]), "nomen").wort.wort, "Ball");
  assert.equal(L.richtigesKaestchen(p.karten, new Set([1, 4]), "nomen"), null);
  assert.deepEqual(L.probeKaesten(p.karten, new Set([1])).map((k) => k.wort.wort), ["jagt", "Ball"]);
});

test("jede Aufgabe der Themen ist darstellbar, hat ihre Sätze in texte.json und stimmt mit den Proben überein", () => {
  for (const x of [...nomen, ...verb, ...adj]) {
    const p = /** @type {any} */ (L.plan(x, "kopf"));
    assert.ok(p, x.key);
    assert.equal(TEXTE.satz[x.daten.satz], p.text, `Satz ${x.key}`);
    const adjSatz = x.daten.woerter.some((w) => w.art === "adjektiv");
    for (const w of x.daten.woerter) {
      assert.equal(TEXTE.wort[w.wort], `${w.wort}.`, `Wort ${w.wort}`);
      if (w.art === "nomen" || w.art === "verb" || w.art === "adjektiv") assert.equal(TEXTE.richtig[w.wort], L.richtigText(w), `Probe ${w.wort}`);
      if (!adjSatz) {
        if (w.art !== "nomen") assert.equal(TEXTE.dreieck[w.wort], L.falschText("nomen", w), `Dreieck ${w.wort}`);
        if (w.art !== "verb") assert.equal(TEXTE.kreis[w.wort], L.falschText("verb", w), `Kreis ${w.wort}`);
      } else if (w.art !== "adjektiv") assert.equal(TEXTE.adjektiv[w.wort], L.falschText("adjektiv", w), `Adjektiv ${w.wort}`);
    }
  }
});

test("Kreide der Probe: Artikelwort, ich, du, Artikel und Adjektiv", () => {
  const n = SAETZE.find((x) => x.id === "katze-gaehnt");
  assert.equal(L.probeKreide(n.woerter[1]), "die");
  assert.equal(L.probeKreide(n.woerter[2], "ich"), "ich");
  assert.equal(L.probeKreide(n.woerter[2], "du"), "du");
  assert.equal(L.probeKreide(SAETZE.find((x) => x.id === "roter-ball-rollt").woerter.find((w) => w.art === "adjektiv")), "der rote");
  assert.equal(L.probeKreide(n.woerter[0]), "");
});

test("bildWechsel: nur bei einer anderen Stufe, nie bei der ersten Aufgabe", () => {
  assert.equal(L.bildWechsel(null, "material", ["nomen"], ["nomen"]), null);
  assert.equal(L.bildWechsel("material", "material", ["nomen"], ["nomen"]), null);
  assert.equal(L.bildWechsel("material", "vorstellung", ["nomen"], ["nomen"]), "ohneBilder");
  assert.equal(L.bildWechsel("vorstellung", "material", ["nomen"], ["nomen"]), "mitBildern");
  assert.equal(L.bildWechsel("vorstellung", "kopf", ["verb"], ["verb", "nomen"]), "zweitesSymbol");
  assert.equal(L.bildWechsel("vorstellung", "kopf", ["nomen"], ["nomen"]), null);
  assert.equal(L.bildWechsel("kopf", "vorstellung", ["verb"], ["verb", "nomen"]), null);
});

test("Hüpftöne steigen; Freude: nie zweimal dieselbe, Sprung frühestens nach drei Aufgaben; Witz selten und nie nach Fehler", () => {
  const t = [0, 1, 2, 3, 4, 5].map(L.huepfTon);
  assert.deepEqual([...t].sort((a, b) => a - b), t);
  for (const vorige of [null, "nicken", "klopfen", "huepfen"]) {
    for (let seit = 0; seit < 8; seit++) {
      for (const r of [0, 0.3, 0.7, 0.99]) {
        const f = L.naechsteFreude(vorige, seit, () => r);
        assert.notEqual(f, vorige, `${vorige} ${seit} ${r}`);
        if (seit < 3) assert.notEqual(f, "huepfen");
      }
    }
  }
  assert.equal(L.naechsteFreude("nicken", 4, () => 0.5), "huepfen");
  const gaehnt = SAETZE.find((x) => x.id === "katze-gaehnt").woerter;
  const lang = SAETZE.find((x) => x.id === "katze-springt-baum").woerter;
  assert.equal(L.witz(5, true, gaehnt, () => 0), null);
  assert.equal(L.witz(2, false, gaehnt, () => 0), null);
  assert.equal(L.witz(5, false, gaehnt, () => 0), "gaehnen");
  assert.equal(L.witz(5, false, lang, () => 0), "fast-umfallen");
  assert.equal(L.witz(5, false, SAETZE.find((x) => x.id === "hund-bellt").woerter, () => 0), null);
});

// --- Rückmeldung Christian 2026-11-17 (Punkte 1-4) ---------------------------------------------------------------

test("Punkt 1: alle Wörter in Großbuchstaben, die Schreibung verrät die Wortart nicht", () => {
  assert.equal(L.anzeige("Katze"), "KATZE");
  assert.equal(L.anzeige("gähnt"), "GÄHNT");
  assert.equal(L.anzeige("große"), "GROßE");
  assert.equal(L.anzeige("der große"), "DER GROßE");
  for (const s of SAETZE) {
    const gesehen = s.woerter.map((w) => L.anzeige(w.wort));
    for (const g of gesehen) assert.equal(g, L.versalien(g.toLowerCase()), `${s.id} ${g}`);
    // Nomen und Verb sind in der Anzeige nicht mehr an der Schreibung zu unterscheiden
    for (const w of s.woerter) assert.ok(!/[a-zäöü]/.test(L.anzeige(w.wort)), `${s.id} ${w.wort}`);
  }
});

test("Punkt 2: jedes Wort, das ein Symbol tragen kann, hat ein Bild; „hat ein Bild“ verrät die Wortart nicht", () => {
  for (const s of SAETZE) {
    for (const w of s.woerter.filter((x) => x.art === "nomen" || x.art === "verb" || x.art === "adjektiv")) {
      assert.ok(w.bild, `${s.id} ${w.art} ${w.wort} ohne Bild`);
      assert.ok(hatBild(/** @type {string} */ (w.bild)), `${s.id} ${w.wort}: Bild ${w.bild} fehlt`);
    }
  }
  for (const x of [...nomen, ...verb, ...adj]) {
    const p = /** @type {any} */ (L.plan(x, "material"));
    assert.ok(p.karten.length >= 2, x.key);
    assert.ok(p.karten.every((k) => k.bild && hatBild(k.bild)), `${x.key}: nicht jede Karte hat ein Bild`);
    assert.deepEqual(p.karten.map((k) => k.wort.art).filter((a) => a === "nomen" || a === "verb").length > 0, true);
  }
  // jedes Bild hat einen eigenen Namen und wird nicht von zwei Wortarten geteilt
  const nachBild = new Map();
  for (const s of SAETZE) for (const w of s.woerter) if (w.bild) nachBild.set(w.bild, new Set([...(nachBild.get(w.bild) ?? []), w.art]));
  for (const [id, arten] of nachBild) assert.equal(arten.size, 1, `Bild ${id} dient mehreren Wortarten`);
  for (const id of BILD_IDS) assert.match(bildSvg(id), /<svg [\s\S]*<\/svg>$/);
});

test("Punkt 3: jedes Symbol der Wortart passt auf jedes Wort dieser Wortart, in jeder Reihenfolge", () => {
  for (const x of [...nomen, ...verb]) {
    const p = /** @type {any} */ (L.plan(x, "kopf"));
    for (const art of new Set(p.symbole)) {
      const ziele = p.karten.filter((k) => k.wort.art === art);
      // jede Reihenfolge, in der die Symbole auf die Wörter gelegt werden
      const perm = (/** @type {number[]} */ r) => (r.length < 2 ? [r] : r.flatMap((v, i) => perm([...r.slice(0, i), ...r.slice(i + 1)]).map((q) => [v, ...q])));
      for (const reihe of perm(ziele.map((_, n) => n))) {
        const belegt = new Set();
        reihe.forEach((n) => {
          const k = ziele[n];
          assert.equal(L.passt(k, art), true, `${x.key}: ${art} auf ${k.wort.wort}`);
          assert.equal(L.richtigesKaestchen(p.karten, belegt, art, k.i)?.i, k.i, `${x.key}: ${art} soll auf ${k.wort.wort} passen, auch wenn es nicht das erste freie ist`);
          belegt.add(k.i);
        });
      }
    }
  }
  const zwei = /** @type {any} */ (L.plan(von(nomen, "katze-jagt-ball"), "kopf"));
  assert.equal(L.richtigesKaestchen(zwei.karten, new Set(), "nomen", 4)?.wort.wort, "Ball", "das erste Dreieck darf auf das zweite Nomen");
  assert.equal(L.richtigesKaestchen(zwei.karten, new Set(), "nomen", 3), null, "ein Wort anderer Art nimmt es nicht");
  assert.equal(L.richtigesKaestchen(zwei.karten, new Set([4]), "nomen", 4), null, "ein belegtes Wort nimmt keins mehr");
});

test("Punkt 4 und §1: erst sichtbar ergänzen, kurze Pause, dann vorlesen; beim letzten Symbol nur der Satz, alles in 3 s", () => {
  const z = L.ZEIT;
  assert.ok(z.kreideMs >= 300, "die Ergänzung steht sichtbar, bevor gesprochen wird");
  assert.ok(z.vorLesenMs >= 200 && z.vorLesenMs <= 900, "kurze Pause zwischen Sehen und Hören");
  assert.ok(z.vorLesenKurzMs <= z.vorLesenMs);
  assert.ok(z.satzHuepfMs >= 150, "Kofi hüpft die Wörter im Sprechtempo ab");
  const n = L.probeAblauf("nomen", false);
  assert.deepEqual(n.map((s) => s.schritt), ["zeigen", "pause", "lesen"]);
  assert.deepEqual(L.probeAblauf("verb", false).map((s) => s.schritt), ["zeigen", "zeigen", "pause", "lesen"]);
  assert.ok(L.probeAblauf("nomen", true)[1].ms < L.probeAblauf("nomen", false)[1].ms, "bei der zweiten Probe derselben Art etwas kürzer");
  assert.deepEqual(L.probeAblauf("nomen", false, true).map((s) => s.schritt), ["zeigen", "pause"], "letztes Symbol: Ergänzung sehen, dann gleich der ganze Satz, keine Probe vorher");
  // Ohne Sprechzeit (Ergänzung bis zum Lesebeginn) bleibt für zwei Sätze Sprechen genug Luft unter 3 s.
  const bisLesen = z.kofiMs + 160 + z.kreideMs + z.vorLesenMs + 250;
  assert.ok(bisLesen <= 1300, `bis zum Lesen höchstens 1,3 s (${bisLesen})`);
});

// --- Runde 2: Schwierigkeit (Stellung), Bilder, Hüpfer ---------------------------------------------------------------

test("Schwierigkeit: die Stellung verrät die Wortart nicht – keine feste Stelle löst die Aufgaben (Dreieck aufs erste, Kreis aufs zweite Wort)", () => {
  for (const ziel of ["nomen", "verb"]) {
    const liste = aufgabenVon({ art: "wortart", ziel: [ziel] });
    for (const stufe of ["material", "vorstellung", "kopf"]) {
      const treffer = [0, 0, 0, 0, 0, 0];
      const stellen = new Set();
      for (const x of liste) {
        const p = /** @type {any} */ (L.plan(x, stufe));
        p.karten.forEach((/** @type {any} */ k, /** @type {number} */ q) => {
          if (k.wort.art === ziel) { treffer[q]++; stellen.add(q); }
        });
      }
      const anteil = treffer.map((t) => t / liste.length);
      assert.ok(Math.max(...anteil) <= 0.7, `${ziel} ${stufe}: eine feste Stelle löst ${Math.round(Math.max(...anteil) * 100)} % der Aufgaben (${anteil.map((a) => a.toFixed(2))})`);
      assert.ok(stellen.size >= 3, `${ziel} ${stufe}: nur ${stellen.size} verschiedene Stellen`);
    }
  }
  // die zwei Strategien aus der Prüfung: „Dreieck aufs erste Wort, Kreis aufs zweite“ (nomen vorn) und umgekehrt
  const vorn = aufgabenVon({ art: "wortart", ziel: ["nomen"] }).filter((x) => /** @type {any} */ (L.plan(x, "material")).karten[0].wort.art === "nomen").length;
  const zweitesVerb = aufgabenVon({ art: "wortart", ziel: ["verb"] }).filter((x) => /** @type {any} */ (L.plan(x, "material")).karten[1].wort.art === "verb").length;
  assert.ok(vorn < nomen.length * 0.7 && zweitesVerb < verb.length * 0.7, `material: erstes Wort Nomen ${vorn}/${nomen.length}, zweites Wort Verb ${zweitesVerb}/${verb.length}`);
  // Sätze: nicht alle in der Reihe Artikel, Nomen, Verb
  const muster = new Set(SAETZE.map((s) => s.woerter.map((w) => (w.art ?? "f")[0]).join("")));
  assert.ok(muster.size >= 8, `nur ${muster.size} verschiedene Satzmuster`);
  assert.ok(SAETZE.filter((s) => s.woerter[0].art === "artikel").length <= SAETZE.length * 0.5, "höchstens die Hälfte beginnt mit dem Artikel");
  assert.ok(SAETZE.some((s) => s.woerter[0].art === null && s.woerter[1].art === "verb"), "auch das Verb an zweiter Stelle");
});

// --- Runde 3: auch von hinten und am Artikel (Rückmeldung 2026-11-23, Punkt 5) ---------------------------------------------

/** Anteil der Aufgaben, die eine Faustregel löst: eine feste Stelle von vorn oder von hinten, das Wort vor dem Artikel (oder vor dem letzten Nomen). */
function faustregeln(ziel, stufe) {
  const liste = aufgabenVon({ art: "wortart", ziel: [ziel], ...(ziel === "verb" ? { kopf: ["verb", "nomen"] } : {}) });
  /** @type {Record<string, number>} */
  const z = {};
  const zaehle = (/** @type {string} */ name, /** @type {boolean} */ ok) => { z[name] = (z[name] ?? 0) + (ok ? 1 : 0); };
  for (const x of liste) {
    const c = /** @type {any} */ (L.plan(x, stufe)).karten.map((/** @type {any} */ k) => k.wort.art);
    const n = c.length;
    const T = c.map((/** @type {string} */ a, /** @type {number} */ i) => (a === ziel ? i : -1)).filter((/** @type {number} */ i) => i >= 0);
    for (let q = 0; q < 6; q++) { zaehle(`von vorn ${q}`, T.includes(q)); zaehle(`von hinten ${q}`, T.includes(n - 1 - q)); }
    const erster = c.indexOf("artikel"), letzter = c.lastIndexOf("artikel"), nomen = c.lastIndexOf("nomen");
    zaehle("vor dem ersten Artikel", erster > 0 && T.includes(erster - 1));
    zaehle("vor dem letzten Artikel", letzter > 0 && T.includes(letzter - 1));
    zaehle("vor dem Artikel, sonst vor dem letzten Nomen", T.includes(letzter > 0 ? letzter - 1 : nomen - 1));
  }
  return Object.fromEntries(Object.entries(z).map(([k, v]) => [k, v / liste.length]));
}

test("Schwierigkeit (Runde 3): keine Faustregel von vorn, von hinten oder am Artikel löst mehr als 70 % der Aufgaben", () => {
  for (const ziel of ["nomen", "verb"]) {
    for (const stufe of ["vorstellung", "kopf"]) {
      const f = faustregeln(ziel, stufe);
      for (const [name, anteil] of Object.entries(f)) assert.ok(anteil <= 0.7, `${ziel} ${stufe}: „${name}“ löst ${Math.round(anteil * 100)} % der Aufgaben`);
    }
  }
});

test("Sätze (Runde 3): das Nomen steht bei etwa einem Drittel vorn mit einem Wort danach, keiner ist länger als 28 Zeichen", () => {
  const eins = SAETZE.filter((s) => !s.woerter.some((w) => w.art === "adjektiv"));
  const vornMitRest = eins.filter((s) => s.woerter[0].art === "artikel" && s.woerter[1].art === "nomen" && s.woerter.length === 4 && s.woerter[2].art === "verb" && s.woerter[3].art === null);
  assert.ok(vornMitRest.length >= eins.length * 0.3 && vornMitRest.length <= eins.length * 0.45, `${vornMitRest.length} von ${eins.length}`);
  for (const id of ["hund-bellt", "sonne-scheint"]) assert.ok(vornMitRest.some((s) => s.id === id), id);
  for (const s of SAETZE) assert.ok(s.text.length <= 28, `${s.id}: ${s.text}`);
  // die schiefen Sätze aus der Nachprüfung sind weg
  for (const t of ["Am Tisch steht die Tasse.", "Am Zaun springt der Hund.", "Tropft der Regen?"]) assert.ok(!SAETZE.some((s) => s.text === t), t);
});

test("Einführung: Kofi und das Kind legen aufs zweite Wort, nicht aufs erste", () => {
  for (const [art, vor, du] of [["nomen", "ball-liegt", "hund-gaehnt"], ["verb", "katze-gaehnt", "ball-huepft"]]) {
    for (const id of [vor, du]) {
      const x = /** @type {any} */ ({ key: `wortart:${art}:${id}`, daten: { ziel: [art], kopfZiel: [art], reihenfolge: "satz" } });
      const p = /** @type {any} */ (L.plan(x, "material"));
      assert.equal(p.karten.findIndex((/** @type {any} */ k) => k.wort.art === art), 1, `${art} ${id}`);
    }
  }
});

test("Bilder: Menschen sind Kinder der Runde (kein Strichmännchen), jedes Bild ein eigener Name", () => {
  for (const id of ["stehen", "liegen", "rennen", "springen", "haben"]) {
    assert.ok(hatBild(id), id);
    const svg = bildSvg(id);
    assert.match(svg, /data-kind="(ela|lena)"/, `${id}: ein Kind der Runde`);
    assert.match(svg, /data-gelenk="kopf"/, id);
  }
  for (const id of ["wasser", "durst", "rund", "alt"]) assert.ok(hatBild(id) && !/data-kind/.test(bildSvg(id)), id);
  assert.notEqual(bildSvg("wasser"), bildSvg("durst"));
  assert.equal(new Set(BILD_IDS).size, BILD_IDS.length);
});

test("Kofis Hüpfer richten sich nach der Länge der Aufnahme: nicht schneller als die Stimme, Summe = Dauer, Sprung höchstens 420 ms", () => {
  for (const [woerter, dauer] of [[["Zum", "Baum", "springt", "die", "Katze"], 2000], [["Bellt", "der", "Hund"], 1200], [["Hund", "bellt"], 1500], [["Ball"], 900]]) {
    const plan = L.huepfPlan(woerter, dauer);
    assert.equal(plan.length, woerter.length);
    const summe = plan.reduce((a, b) => a + b.hopp + b.halt, 0);
    assert.ok(Math.abs(summe - dauer) < 1, `Summe ${summe} statt ${dauer}`);
    for (const x of plan) assert.ok(x.hopp <= 420 + 1e-9 && x.hopp > 0 && x.halt >= 0);
  }
  assert.deepEqual(L.huepfPlan([], 1000), []);
});

test("Letztes Symbol: der Satz beginnt früh genug, damit er (höchstens 28 Zeichen, etwa 2 s) vor der nächsten Aufgabe zu Ende ist", () => {
  for (const s of SAETZE) assert.ok(s.text.length <= 28, `${s.id}: ${s.text.length} Zeichen`);
  const z = L.ZEIT;
  const ablauf = L.probeAblauf("nomen", false, true);
  assert.deepEqual(ablauf.map((s) => s.schritt), ["zeigen", "pause"]);
  const beginn = z.kofiMs + ablauf[0].ms + ablauf[1].ms;
  assert.ok(beginn <= 500, `Satz beginnt nach ${beginn} ms`);
  assert.ok(280 + beginn + 2000 + 200 <= 3000, "Zug (Ziehen etwa 280 ms), Beginn, Aufnahme und Übergang bleiben unter 3 s");
  assert.ok(z.kreideMs >= 300 && beginn >= 400, "die Ergänzung steht schon seit dem Zug und ist vor dem Sprechen zu sehen");
});

test("Versalien: G01 zeigt jedes Wort in Großbuchstaben, ß bleibt ß, Umlaute bleiben, die Wortdaten bleiben unverändert", () => {
  assert.equal(L.versalien("Die Katze schläft"), "DIE KATZE SCHLÄFT");
  assert.equal(L.versalien("der große"), "DER GROßE");
  assert.equal(L.versalien("heiße"), "HEIßE");
  assert.equal(L.versalien("über"), "ÜBER");
  const alle = SAETZE.flatMap((s) => s.woerter.map((w) => w.wort));
  assert.ok(alle.some((w) => w.includes("ß")), "die Daten enthalten ein Wort mit ß");
  for (const w of alle) {
    const v = L.versalien(w);
    assert.ok(!/\p{Ll}/u.test(v.replaceAll("ß", "")), `${w} → ${v}`);
    assert.equal(v.includes("ß"), w.includes("ß"), w);
    assert.equal(v.length, w.length, w);
  }
  assert.ok(SAETZE.some((s) => s.woerter.some((w) => /^\p{Lu}/u.test(w.wort) && w.art !== "nomen") || s.woerter.some((w) => /^\p{Ll}/u.test(w.wort))), "Daten unverändert gemischt");
});
