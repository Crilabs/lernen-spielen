// M01 Paare bilden („Zu zweit“): reine Spiellogik (spiele/mathe/m01-paare-bilden/logik.js) und die Sätze aus Daten (texte.json).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const L = await import("../../../spiele/mathe/m01-paare-bilden/logik.js");
const { aufgabenVon, geradeAus } = await import("../../../spiele/aufgabenarten.js");
const TEXTE = JSON.parse(readFileSync(new URL("../../../spiele/mathe/m01-paare-bilden/texte.json", import.meta.url), "utf8"));
const klasse1 = aufgabenVon({ art: "gerade", thema: "gerade-ungerade", von: 1, bis: 20 });

test("zahlwort: dieselben Wörter wie in der Zahlenpost (Einer zuerst, elf, zwölf, zwanzig eigene Wörter), 0 bis 99", () => {
  assert.deepEqual([0, 1, 11, 12, 13, 17, 20, 21, 30, 47, 71, 99].map(L.zahlwort),
    ["null", "eins", "elf", "zwölf", "dreizehn", "siebzehn", "zwanzig", "einundzwanzig", "dreißig", "siebenundvierzig", "einundsiebzig", "neunundneunzig"]);
  assert.equal(L.nomen(47), "Siebenundvierzig");
  assert.equal(L.ziffernwort(7), "Sieben");
  assert.throws(() => L.zahlwort(100));
  assert.throws(() => L.zahlwort(-1));
});

test("seiteVon: links wohnen die geraden, rechts die ungeraden Nummern; seitenwort und andere", () => {
  assert.deepEqual([1, 2, 7, 10, 47, 98].map(L.seiteVon), ["rechts", "links", "rechts", "links", "rechts", "links"]);
  assert.equal(L.andere("links"), "rechts");
  assert.equal(L.andere("rechts"), "links");
  assert.equal(L.seitenwort("links"), "geraden");
  assert.equal(L.seitenwort("rechts"), "ungeraden");
  assert.deepEqual(L.seitenZuege(47), ["rechts", "links"]);
  assert.deepEqual(L.seitenZuege(12), ["links", "rechts"]);
});

test("haltNummer: auf der richtigen Seite die Nummer selbst, sonst die Nachbarnummer – sie wohnt immer auf der gewählten Seite", () => {
  assert.equal(L.haltNummer(47, "rechts"), 47);
  assert.equal(L.haltNummer(47, "links"), 46);
  assert.equal(L.haltNummer(12, "links"), 12);
  assert.equal(L.haltNummer(12, "rechts"), 13);
  assert.equal(L.haltNummer(1, "links"), 2, "bei 1 gibt es keine Null: Nachbar ist 2");
  for (let n = 1; n <= 99; n++) {
    for (const s of ["links", "rechts"]) {
      const h = L.haltNummer(n, s);
      assert.equal(L.seiteVon(h), s, `${n} nach ${s}: Halt ${h} liegt auf der Seite`);
      assert.ok(h >= 1 && h <= 99, `${n} nach ${s}: Halt ${h} im Zahlenraum`);
      if (L.seiteVon(n) !== s) assert.equal(Math.abs(h - n), 1, `${n}: der Nachbar`);
    }
  }
});

test("waehleHaus: ein Haus ohne Licht, nicht das, vor dem Kofi steht; sind alle hell, irgendeins außer dem davor", () => {
  assert.equal(L.HAEUSER, 4);
  assert.equal(L.waehleHaus(new Set([0, 1, 3]), null, () => 0), 2);
  assert.equal(L.waehleHaus(new Set(), 0, () => 0), 1, "nicht das davor");
  assert.equal(L.waehleHaus(new Set([0, 1, 2, 3]), 3, () => 0.99), 2);
  assert.equal(L.waehleHaus(new Set([0, 1, 2]), 3, () => 0), 3, "das einzige dunkle, auch wenn Kofi davor steht (keine Wahl)");
  for (let i = 0; i < 200; i++) {
    const h = L.waehleHaus(new Set([1]), 2);
    assert.ok([0, 3].includes(h), `${h}`);
  }
});

test("materialVon: ganze Zehnerstangen, die Einer als Plättchen in Paaren; bleibt eins allein, ist die Zahl ungerade", () => {
  assert.deepEqual(L.materialVon(47), { zehner: 40, einer: 7, paare: 3, allein: 1 });
  assert.deepEqual(L.materialVon(20), { zehner: 20, einer: 0, paare: 0, allein: 0 });
  assert.deepEqual(L.materialVon(8), { zehner: 0, einer: 8, paare: 4, allein: 0 });
  assert.deepEqual(L.materialVon(1), { zehner: 0, einer: 1, paare: 0, allein: 1 });
  for (let n = 1; n <= 99; n++) assert.equal(L.materialVon(n).allein === 1, L.seiteVon(n) === "rechts", `${n}: allein heißt ungerade, die Zehner gehen immer auf`);
});

test("texte.json: stimmt mit dem Erzeuger überein, Sätze zu jeder Zahl, Satzlänge, Wortliste und Stimme", () => {
  const e = L.texteErzeugen();
  for (const k of Object.keys(e)) assert.deepEqual(TEXTE[k], e[k], k);
  for (const k of ["wort", "wohnt", "allein", "hilfe1", "hilfe2"]) assert.equal(Object.keys(TEXTE[k]).length, 20, k);
  // „hält“ für jede Nummer, bei der Kofi halten kann (n oder n ± 1): 1 bis 21
  assert.deepEqual(Object.keys(TEXTE.haelt).map(Number).sort((a, b) => a - b), Array.from({ length: 21 }, (_, i) => i + 1));
  assert.equal(Object.keys(L.texteErzeugen(99).wort).length, 99);
  assert.equal(TEXTE.wort[17], "Siebzehn.");
  assert.equal(TEXTE.wohnt[7], "Nummer Sieben wohnt auf der ungeraden Seite.");
  assert.equal(TEXTE.wohnt[12], "Nummer Zwölf wohnt auf der geraden Seite.");
  assert.equal(TEXTE.haelt[2], "Kofi hält bei Nummer Zwei.");
  assert.equal(TEXTE.allein[7], "Bei Sieben bleibt eins allein.");
  assert.equal(TEXTE.allein[12], "Bei Zwölf bleibt keins allein.");
  assert.equal(TEXTE.hilfe1[17], "Die Zehner gehen auf. Schau auf die Sieben.");
  assert.equal(TEXTE.hilfe1[20], "Die Zehner gehen auf. Schau auf die Null.");
  assert.equal(TEXTE.hilfe1[6], "Schau auf die sechs Plättchen.");
  assert.equal(TEXTE.hilfe1[1], "Schau auf das Plättchen.");
  assert.equal(TEXTE.hilfe2[7], "Eins bleibt übrig.");
  assert.equal(TEXTE.hilfe2[8], "Alle sind zu zweit.");
  const verboten = /(^|[^\p{L}])(super|toll|prima|falsch|leider|fehler|schade|gut)(?=$|[^\p{L}])/iu;
  for (const gruppe of ["wort", "wohnt", "haelt", "allein", "hilfe1", "hilfe2"]) {
    for (const [n, satz] of Object.entries(TEXTE[gruppe])) {
      assert.doesNotMatch(satz, verboten, `${gruppe} ${n}`);
      assert.ok(satz.split(/\s+/).length <= 8, `${gruppe} ${n}: höchstens 8 Wörter`);
      // Die Stimme macht aus „der/dem/zur/zum + Zahlwort“ eine Ordnungszahl (stimme.md): hier nie ein Zahlwort nach dem Artikel
      assert.doesNotMatch(satz, /\b(der|dem|zur|zum) (Null|Eins|Zwei|Drei|Vier|Fünf|Sechs|Sieben|Acht|Neun|Zehn)/, satz);
    }
  }
});

test("freude: nie dieselbe zweimal hintereinander, der Sprung kommt seltener als die anderen", () => {
  let vorige = null;
  const z = { bogen: 0, hund: 0, sprung: 0 };
  for (let i = 0; i < 3000; i++) {
    const f = L.naechsteFreude(vorige);
    assert.notEqual(f, vorige);
    assert.ok(L.FREUDEN.includes(f));
    z[f]++;
    vorige = f;
  }
  assert.ok(z.sprung < z.bogen && z.sprung < z.hund && z.sprung > 400, JSON.stringify(z));
});

test("witz: frühestens nach vier Aufgaben ohne Witz, dann nicht immer; nur bekannte Witze", () => {
  for (let seit = 0; seit < 4; seit++) assert.equal(L.witz(seit, () => 0), null, `seit ${seit}`);
  assert.ok(L.WITZE.includes(L.witz(4, () => 0)));
  assert.equal(L.witz(9, () => 0.99), null);
  const alle = new Set();
  let wert = 0;
  for (let i = 0; i < 100; i++) alle.add(L.witz(5, () => (wert = (wert + 0.173) % 0.5)));
  assert.ok([...alle].every((w) => w === null || L.WITZE.includes(w)));
});

test("sagtWohnt: nach Fehlversuch oder Hilfe und etwa jede dritte Aufgabe", () => {
  assert.equal(L.sagtWohnt({ nr: 1, versuche: 0, hilfe: 0 }), false);
  assert.equal(L.sagtWohnt({ nr: 1, versuche: 1, hilfe: 0 }), true);
  assert.equal(L.sagtWohnt({ nr: 2, versuche: 0, hilfe: 1 }), true);
  assert.equal(L.sagtWohnt({ nr: 3, versuche: 0, hilfe: 0 }), true);
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].filter((nr) => L.sagtWohnt({ nr, versuche: 0, hilfe: 0 })), [3, 6]);
});

test("fahrtDauer: etwas länger bei weiter Strecke, aber immer unter 1,4 s (die Wirkung dauert etwa 2,5 s)", () => {
  assert.ok(L.fahrtDauer(10) < L.fahrtDauer(60));
  for (const m of [0, 10, 60, 100, 500]) assert.ok(L.fahrtDauer(m) >= 650 && L.fahrtDauer(m) <= 1300, `${m}`);
});

test("Aufgaben der Klasse 1: 1 bis 20, auf jede Zahl gehört genau ein Thema; Schlüssel lesbar", () => {
  assert.equal(klasse1.length, 20);
  for (const a of klasse1) {
    assert.deepEqual(geradeAus(a.key), { thema: "gerade-ungerade", n: a.daten.n });
    assert.ok(TEXTE.wort[a.daten.n], `Zahlwort zu ${a.key}`);
    assert.ok(TEXTE.wohnt[a.daten.n]);
    for (const s of ["links", "rechts"]) assert.ok(TEXTE.haelt[L.haltNummer(a.daten.n, s)], `Halt zu ${a.key} nach ${s}`);
  }
});
