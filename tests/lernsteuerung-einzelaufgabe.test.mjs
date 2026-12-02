// Themen mit genau einer darstellbaren Aufgabe (z. B. schwung-senkrecht, druck-klein-o; Rückmeldung Christian zu S18,
// 2026-12-02): Aufstieg schon nach drei richtigen ohne Hilfe hintereinander, und ist das Thema gekonnt, geht die Runde
// mit dem nächsten Thema weiter, statt zu enden. Themen mit mehreren Aufgaben bleiben, wie sie waren.
import { test } from "node:test";
import assert from "node:assert/strict";

const L = await import("../spiele/lernsteuerung.js");
const { neuerStand, neueSitzung, naechstesAngebot, verbucheErgebnis, startThema, AUF_EINZEL } = L;

const HEUTE = "2026-12-02";
const JETZT = 1_000_000;
const lcg = (seed) => { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32; };
const opt = { jetzt: JETZT, heute: HEUTE };
const sauber = { ok: true, hilfe: 0, ms: 1000, heute: HEUTE };

const STUFEN = ["material", "vorstellung", "kopf"];
const thema = (id, voraus, aufgaben) => ({ id, name: id, sprich: id, strang: "schreiben", voraussetzungen: voraus, aufgaben, stufen: STUFEN, eltern: "" });
const spiel = { id: "sw", arten: [{ art: "schreiben", stufen: STUFEN }] };
const ctxVon = (...themen) => ({ plan: { themen }, spiele: { spiele: [spiel] } });
const EINZEL_A = thema("einzel-a", [], { art: "schreiben", zeichen: ["schwung-senkrecht"] });
const EINZEL_B = thema("einzel-b", ["einzel-a"], { art: "schreiben", zeichen: ["schwung-waagerecht"] });
const MEHR_A = thema("mehr-a", [], { art: "schreiben", zeichen: ["schwung-kreis-linksherum", "schwung-girlande", "schwung-arkade"] });
const MEHR_B = thema("mehr-b", ["mehr-a"], { art: "schreiben", zeichen: ["o"] });
const CTX = ctxVon(EINZEL_A, EINZEL_B);
const CTX_MEHR = ctxVon(MEHR_A, MEHR_B);
const CTX_ENDE = ctxVon(EINZEL_A);

/** Sitzung für ein Thema, das schon geübt wird (keine Probe). */
function uebend(ctx, id, stufe) {
  const stand = neuerStand();
  stand.themen[id] = { z: "dran", stufe, e: HEUTE, seit: HEUTE, k: "", frei: 0, v: [] };
  const sitzung = neueSitzung(ctx, stand, "sw", { thema: id, modus: "thema" }, { jetzt: JETZT, rnd: lcg(1) });
  return { stand, sitzung };
}
/** Spielt Antworten (1 = richtig ohne Hilfe, 0 = falsch, "h" = mit Hilfe); liefert die Ereignisse. */
function spiele(ctx, stand, sitzung, folge) {
  return folge.map((x, i) => {
    const a = naechstesAngebot(ctx, stand, sitzung, lcg(i + 3), opt);
    assert.ok(a, `Angebot ${i + 1}`);
    return verbucheErgebnis(ctx, stand, sitzung, a.ziel.key, { ...sauber, ok: x !== 0, hilfe: x === "h" ? 1 : 0, rnd: lcg(i) });
  });
}

test("AUF_EINZEL: drei", () => assert.equal(AUF_EINZEL, 3));

test("Einzelaufgabe: drei richtige ohne Hilfe hintereinander steigen auf (material, vorstellung)", () => {
  const { stand, sitzung } = uebend(CTX, "einzel-a", "material");
  assert.deepEqual(spiele(CTX, stand, sitzung, [1, 1, 1]), [null, null, { typ: "stufe", stufe: "vorstellung" }]);
  assert.deepEqual(spiele(CTX, stand, sitzung, [1, 1, 1]), [null, null, { typ: "stufe", stufe: "kopf" }]);
});

test("Einzelaufgabe: ein Fehler oder eine Hilfe unterbricht die Folge", () => {
  const { stand, sitzung } = uebend(CTX, "einzel-a", "material");
  assert.deepEqual(spiele(CTX, stand, sitzung, [1, 1, "h", 1, 1]), [null, null, null, null, null]);
  assert.deepEqual(spiele(CTX, stand, sitzung, [1]), [{ typ: "stufe", stufe: "vorstellung" }]);
  const { stand: s2, sitzung: z2 } = uebend(CTX, "einzel-a", "material");
  assert.deepEqual(spiele(CTX, s2, z2, [1, 1, 0, 1, 1]), [null, null, null, null, null]);
});

test("Thema mit mehreren Aufgaben: drei richtige reichen nicht, es bleibt bei 4 von 5", () => {
  const { stand, sitzung } = uebend(CTX_MEHR, "mehr-a", "material");
  assert.deepEqual(spiele(CTX_MEHR, stand, sitzung, [1, 1, 1, 1]), [null, null, null, null]);
  assert.deepEqual(spiele(CTX_MEHR, stand, sitzung, [1]), [{ typ: "stufe", stufe: "vorstellung" }]);
});

test("Einzelaufgabe gekonnt: die Runde geht mit dem nächsten Thema weiter", () => {
  const { stand, sitzung } = uebend(CTX, "einzel-a", "kopf");
  const [ereignis] = spiele(CTX, stand, sitzung, [1]);
  assert.deepEqual(ereignis, { typ: "gekonnt", thema: "einzel-a" });
  assert.equal(stand.themen["einzel-a"].z, "kann-ich");
  const a = naechstesAngebot(CTX, stand, sitzung, lcg(9), opt);
  assert.ok(a, "kein Rundenende");
  assert.equal(a.ziel.thema, "einzel-b");
  assert.deepEqual(a.neuesThema, { id: "einzel-b", name: "einzel-b" });
  assert.equal(sitzung.thema, "einzel-b");
  assert.equal(stand.themen["einzel-b"].z, "dran");
  assert.deepEqual(sitzung.gekonnt, ["einzel-a"]);
  // das neue Thema beginnt wie ein neues: Probe (kopf)
  assert.equal(a.stufe, "kopf");
  assert.equal(sitzung.probe?.length, 1);
});

test("Einzelaufgabe gekonnt: nach der Probe im neuen Thema wird auch das gekonnt, die Runde geht weiter", () => {
  const { stand, sitzung } = uebend(CTX, "einzel-a", "kopf");
  spiele(CTX, stand, sitzung, [1]);
  const a = naechstesAngebot(CTX, stand, sitzung, lcg(9), opt);
  const e = verbucheErgebnis(CTX, stand, sitzung, a.ziel.key, sauber);
  assert.deepEqual(e, { typ: "gekonnt", thema: "einzel-b" });
  assert.deepEqual(sitzung.gekonnt, ["einzel-a", "einzel-b"]);
  assert.equal(naechstesAngebot(CTX, stand, sitzung, lcg(5), opt), null, "kein weiteres Thema: Rundenende");
});

test("Einzelaufgabe gekonnt, aber kein weiteres Thema: die Runde endet wie bisher", () => {
  const { stand, sitzung } = uebend(CTX_ENDE, "einzel-a", "kopf");
  spiele(CTX_ENDE, stand, sitzung, [1]);
  assert.equal(naechstesAngebot(CTX_ENDE, stand, sitzung, lcg(9), opt), null);
});

test("Thema mit mehreren Aufgaben gekonnt: die Runde endet wie bisher", () => {
  const { stand, sitzung } = uebend(CTX_MEHR, "mehr-a", "kopf");
  let e = null;
  for (let i = 0; i < 6 && e?.typ !== "gekonnt"; i++) e = spiele(CTX_MEHR, stand, sitzung, [1])[0];
  assert.equal(e?.typ, "gekonnt");
  assert.equal(naechstesAngebot(CTX_MEHR, stand, sitzung, lcg(9), opt), null);
});

test("Einzelaufgabe gekonnt, aber die Rundenzeit ist um: Rundenende", () => {
  const { stand, sitzung } = uebend(CTX, "einzel-a", "kopf");
  spiele(CTX, stand, sitzung, [1]);
  assert.equal(naechstesAngebot(CTX, stand, sitzung, lcg(9), { ...opt, jetzt: JETZT + L.K.RUNDE_MS }), null);
});
