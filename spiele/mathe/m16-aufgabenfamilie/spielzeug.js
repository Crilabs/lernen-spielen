// M16 Spielzeug „Raupe Rosa“ (Idee docs/spiele/mathe/m16-aufgabenfamilie.md).
// Das Kind zieht Rosas Kopf in einen Apfel und lässt los: draußen sieht man einen Teil der Perlen, den Rest verbirgt der
// Apfel. Es legt so viele Perlen aufs Brett, wie es drinnen vermutet; dann kriecht Rosa weiter, Perle für Perle kommt
// auf der anderen Seite heraus. Der Baum ist fertig, wenn jeder Apfel einen Gang und sein Familiendreieck hat.
import { klangStart, knack, schluck, tock, plop, wackel, dreiklang, wiegenlied, huepf } from "./klang.js";
import * as B from "./bild.js";
import { lade, speichere } from "../../kern/speicher.js";

const { TAU, ease, klemm } = B;
const BREITE = 1920;
const HOEHE = 1080;

// ───────────────────────── Die Naht zur Lernschicht ─────────────────────────

/** Stoff dieses Spielzeugs, vom Kleinen zum Großen (Spielzeug-Heft, Abschnitt „Stoff“). */
const STOFF = [3, 4, 5, 6, 7, 8, 9, 10].map((zahl) => ({ id: `rechnen-${zahl}`, zahl, klasse: 1 }));

/** Der einzige Ort, an dem Stoff entsteht: eine Zahl für ein ganzes Werk (Rosa hat so viele Perlen). */
export function naechsterStoff() {
  return STOFF[Math.floor(Math.random() * STOFF.length)];
}

/** Jeder Zug (ein Versuch, die Perlen im Apfel zu legen) endet hier. Das Spielzeug tut hier nichts. */
export function zugFertig({ stoff, ok }) {
  void stoff;
  void ok;
}

// ───────────────────────── Zustand ─────────────────────────

const leinwand = /** @type {HTMLCanvasElement} */ (document.getElementById("buehne"));
const c = /** @type {CanvasRenderingContext2D} */ (leinwand.getContext("2d"));
const ansicht = { s: 1, ox: 0, oy: 0, dpr: 1 };

const HEIM_X0 = 150;
const HEIM_Y = 965;
const TASCHE = { schale: { x: 1700, y: 965 }, knopf: { x: 1400, y: 955 } };

/** @type {any} */
const S = {
  t: 0,
  phase: "wahl", // wahl | legen | wirkung | ende
  stoff: null,
  N: 0,
  sp: 0,
  r: 0,
  aepfel: [],
  perlen: [], // Rosas Perlen beim Ziehen, Kopf zuerst
  drag: null,
  ziel: null,
  linie: null,
  gelegt: [],
  halt: null,
  brett: null,
  brettT: 0,
  wk: null,
  karteZeigen: null,
  ende: null,
  demo: null, // läuft das Vormachen: { schritt, t, z, hand }
  popT: 1,
  einT: 0,
  knopf: false,
  gebraucht: 0,
};

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp = (a, b, t) => a + (b - a) * t;
const norm = (v) => {
  const l = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / l, y: v.y / l };
};

function heim(i) {
  const k = S.N - 1 - i;
  return { x: HEIM_X0 + k * S.sp, y: HEIM_Y - 16 * Math.sin((k / Math.max(1, S.N - 1)) * Math.PI) };
}

// ───────────────────────── Ein neues Werk ─────────────────────────

function setzeAepfel(N, sp) {
  const anzahl = N <= 3 ? 4 : N === 4 ? 5 : N === 5 ? 6 : N === 6 ? 7 : 8;
  const m = Math.min(N - 1, 5);
  const Rv = (k) => (k * sp) / 2 + 16;
  for (let versuch = 0; versuch < 60; versuch++) {
    const caps = [m, 1];
    while (caps.length < anzahl) caps.push(1 + Math.floor(Math.random() * m));
    const flaeche = () => caps.reduce((s, k) => s + Math.PI * (Rv(k) + 16) ** 2, 0);
    while (flaeche() > 300000) {
      const i = caps.indexOf(Math.max(...caps));
      if (caps[i] <= 1) break;
      caps[i]--;
    }
    caps.sort((a, b) => b - a);
    const aus = [];
    let ok = true;
    for (const cap of caps) {
      const R = Rv(cap);
      let p = null;
      for (let k = 0; k < 500 && !p; k++) {
        const x = lerp(960 - 790 + R, 960 + 790 - R, Math.random());
        const y = lerp(60 + R, 690 - R, Math.random());
        if (((x - 960) / (800 - R * 0.3)) ** 2 + ((y - 380) / 330) ** 2 > 1) continue;
        if (aus.some((o) => Math.hypot(o.x - x, o.y - y) < R + o.R + 36)) continue;
        p = { x, y };
      }
      if (!p) {
        ok = false;
        break;
      }
      const w = Math.random();
      aus.push({ ...p, R, cap, farbe: w < 0.6 ? "rot" : w < 0.8 ? "gelb" : "gruen", benutzt: false, gang: null, tag: null, tagT: 0, wippt: 0 });
    }
    if (ok) return aus;
  }
  return [];
}

function neuesWerk() {
  S.stoff = naechsterStoff();
  S.N = S.stoff.zahl;
  B.setzeStab(S.N); // Rosa in der Montessori-Farbe ihrer Länge
  S.sp = klemm(Math.round(440 / S.N), 44, 64);
  S.r = S.sp * 0.46;
  S.aepfel = setzeAepfel(S.N, S.sp);
  S.perlen = Array.from({ length: S.N }, (_, i) => heim(i));
  const slots = S.N - 1;
  const slotW = S.sp + 12;
  const breite = slots * slotW + 80;
  const cx = 900;
  S.brett = {
    cx, breite, slots, slotW, y0: 850, y1: 1050, reihe1: 915, reihe2: 990, r: S.r, versatz: 0,
    slotX: (k) => cx - ((slots - 1) * slotW) / 2 + k * slotW,
  };
  S.phase = "wahl";
  S.drag = S.ziel = S.linie = S.halt = S.wk = S.karteZeigen = S.ende = S.demo = null;
  S.gelegt = [];
  S.brettT = 0;
  S.popT = 0;
  S.einT = 0;
  S.knopf = false;
  S.gebraucht = 0;
}

// ───────────────────────── Ziehen ─────────────────────────

/** Die Kette folgt dem Kopf: jede Perle bleibt höchstens eine Länge hinter der davor. */
function kette(p) {
  const k = [p];
  for (let i = 1; i < S.N; i++) {
    const vor = k[i - 1];
    const cur = S.perlen[i];
    const d = dist(vor, cur) || 1;
    const nd = klemm(d, S.sp * 0.8, S.sp);
    k.push({ x: vor.x + ((cur.x - vor.x) / d) * nd, y: vor.y + ((cur.y - vor.y) / d) * nd });
  }
  return k;
}

function innen(k, a) {
  return k.filter((p) => dist(p, a) < a.R).length;
}

/** Welcher Apfel ist gerade das Ziel, und ist die Stellung erlaubt (nicht mehr drin, als der Apfel schluckt)? */
function pruefe(k) {
  let ap = S.aepfel.find((a) => !a.benutzt && dist(k[0], a) < a.R + S.sp * 0.1) || null;
  if (!ap && S.ziel && k.some((p) => dist(p, S.ziel) < S.ziel.R)) ap = S.ziel;
  if (ap && innen(k, ap) > ap.cap) return null;
  return { ap };
}

function bewege(ziel) {
  const kopf = S.perlen[0];
  const z = { x: klemm(ziel.x, 24, BREITE - 24), y: klemm(ziel.y, 24, HOEHE - 24) };
  for (const f of [1, 0.5, 0.25, 0.12]) {
    const p = { x: lerp(kopf.x, z.x, f), y: lerp(kopf.y, z.y, f) };
    const k = kette(p);
    const ok = pruefe(k);
    if (!ok) continue;
    const vorher = S.ziel ? innen(S.perlen, S.ziel) : 0;
    S.perlen = k;
    S.ziel = ok.ap;
    const jetzt = S.ziel ? innen(k, S.ziel) : 0;
    if (jetzt > vorher) schluck(jetzt);
    return;
  }
}

/** Der Punkt, an dem die Kette die Apfelhaut kreuzt (von draußen nach drinnen), und der Anfang des Gangs. */
function eintritt(k, a) {
  const j = k.findIndex((p) => dist(p, a) >= a.R);
  if (j < 1) return null;
  const p0 = k[j - 1];
  const p1 = k[j];
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const fx = p0.x - a.x;
  const fy = p0.y - a.y;
  const A = dx * dx + dy * dy;
  const Bq = 2 * (fx * dx + fy * dy);
  const C = fx * fx + fy * fy - a.R * a.R;
  const disk = Bq * Bq - 4 * A * C;
  const t = disk >= 0 && A > 0 ? klemm((-Bq + Math.sqrt(disk)) / (2 * A), 0, 1) : 0.5;
  const E = { x: p0.x + dx * t, y: p0.y + dy * t };
  return { j, E, richtung: norm({ x: p0.x - p1.x, y: p0.y - p1.y }) };
}

function loslassen() {
  const k = S.perlen;
  const a = S.ziel;
  S.drag = null;
  if (a && dist(k[0], a) < a.R) {
    const e = eintritt(k, a);
    if (e && e.j <= a.cap && S.N - e.j >= 1) {
      const zumMittelpunkt = norm({ x: a.x - e.E.x, y: a.y - e.E.y });
      let d = norm({ x: e.richtung.x + zumMittelpunkt.x, y: e.richtung.y + zumMittelpunkt.y });
      let fd = (e.E.x - a.x) * d.x + (e.E.y - a.y) * d.y;
      if (fd >= 0) {
        d = zumMittelpunkt;
        fd = (e.E.x - a.x) * d.x + (e.E.y - a.y) * d.y;
      }
      const X = { x: e.E.x - d.x * 2 * fd, y: e.E.y - d.y * 2 * fd };
      S.linie = { ap: a, E: e.E, d, X, b: e.j, start: k.map((p) => ({ ...p })), snapT: 0, slide: 0 };
      S.phase = "legen";
      return;
    }
  }
  S.ziel = null; // sie kriecht still nach Hause; verloren geht nichts
}

// ───────────────────────── Vormachen ─────────────────────────
// Beim ersten Start macht eine Hand einen Zug vor, ohne Wort: Rosa in den Apfel, Perlen aufs Brett, Knopf. Danach
// spielt das Kind. Der Knopf „Anleitung“ (index.html) zeigt es wieder. Ein Tipp des Kindes bricht ab – dann ist es
// selbst dran (Christian, 2026-12-21). Der vorgemachte Zug gehört zum Werk, wird aber nicht als Zug gemeldet.

const PARAMS = new URLSearchParams(location.search);
// Gemerkt wird es über den Speicher der Plattform (spiele/kern/speicher.js), je Profil.
const VORGEMACHT = "spielzeug-raupe-rosa";
const merkeVorgemacht = () => speichere(VORGEMACHT, { vorgemacht: true });

/** Abstand des Punkts p von der Strecke a–b. */
function abstand(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = klemm(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
}

/** Ein freier Apfel, zu dem Rosa vom Blatt aus geradeaus kommt; am liebsten so, dass zwei Perlen hineinpassen. */
function demoZiel() {
  const kopf = heim(0);
  const kand = S.aepfel.filter((a) => !a.benutzt).map((a) => {
    const b = Math.min(2, a.cap);
    const u = norm({ x: kopf.x - a.x, y: kopf.y - a.y });
    const dh = a.R - (b - 0.5) * S.sp;
    const T = { x: a.x + u.x * dh, y: a.y + u.y * dh };
    const frei = S.aepfel.every((o) => o === a || abstand(o, kopf, T) > o.R + S.r + 8);
    return { a, b, T, frei };
  });
  return kand.find((k) => k.frei && k.b === 2) || kand.find((k) => k.frei) || kand[0] || null;
}

function starteDemo() {
  if (S.demo || S.phase === "wirkung" || S.phase === "ende") return false;
  // ein angefangener Zug geht zurück: Rosa liegt wieder auf dem Blatt, verloren ist nichts
  if (S.linie && !S.linie.ap.benutzt) S.linie.ap.gang = null;
  S.drag = S.ziel = S.linie = S.halt = S.karteZeigen = null;
  S.gelegt = [];
  S.knopf = false;
  S.phase = "wahl";
  S.perlen = Array.from({ length: S.N }, (_, i) => heim(i));
  const z = demoZiel();
  if (!z) return false;
  const kopf = heim(0);
  S.demo = { schritt: "warten", t: 0, z, von: null, kopf: null, hand: { x: kopf.x + 230, y: kopf.y - 250, druck: false, alpha: 0 } };
  return true;
}

function brichDemoAb() {
  if (!S.demo) return;
  S.demo = null;
  S.halt = null;
  S.knopf = false;
  if (S.drag) S.drag = S.ziel = null; // Rosa kriecht nach Hause
  merkeVorgemacht();
}

function demoSchritt(dt) {
  const D = S.demo;
  if (!D) return;
  D.t += dt;
  const H = D.hand;
  const weiter = (schritt) => { D.schritt = schritt; D.t = 0; D.von = { x: H.x, y: H.y }; };
  const nach = (ziel, dauer) => {
    const f = ease(D.t / dauer);
    H.x = lerp(D.von.x, ziel.x, f);
    H.y = lerp(D.von.y, ziel.y, f);
    return D.t >= dauer;
  };
  if (D.schritt === "warten") {
    if (S.einT > 1.7 && S.popT >= 1.6) weiter("hin"); // Äpfel und Rosa sind da
  } else if (D.schritt === "hin") {
    H.alpha = Math.min(1, D.t / 0.3);
    if (nach(S.perlen[0], 0.9)) {
      H.druck = true;
      S.drag = { dx: 0, dy: 0 };
      D.kopf = { ...S.perlen[0] };
      weiter("ziehen");
    }
  } else if (D.schritt === "ziehen") {
    const f = ease(D.t / 2.2);
    bewege({ x: lerp(D.kopf.x, D.z.T.x, f), y: lerp(D.kopf.y, D.z.T.y, f) });
    H.x = S.perlen[0].x;
    H.y = S.perlen[0].y;
    if (D.t >= 2.5) {
      H.druck = false;
      loslassen();
      if (S.phase !== "legen") { S.demo = null; return; } // kam nicht an: kein Vormachen, das Kind probiert selbst
      weiter("zurSchale");
    }
  } else if (D.schritt === "zurSchale") {
    if (nach({ x: TASCHE.schale.x, y: TASCHE.schale.y - 30 }, 0.7) && S.brettT > 0.9) {
      H.druck = true;
      S.halt = { x: H.x, y: H.y, von: false, sx: H.x, sy: H.y, moved: true };
      tock();
      weiter("legen");
    }
  } else if (D.schritt === "legen") {
    const da = nach({ x: S.brett.slotX(S.gelegt.length), y: S.brett.reihe1 }, 0.65);
    S.halt.x = H.x;
    S.halt.y = H.y;
    if (da) {
      S.halt = null;
      H.druck = false;
      S.gelegt.push({ x: H.x, y: H.y, rot: 0 });
      tock();
      weiter(S.gelegt.length < S.linie.b ? "zurSchale" : "zumKnopf");
    }
  } else if (D.schritt === "zumKnopf") {
    if (nach(TASCHE.knopf, 0.8)) {
      H.druck = true;
      S.knopf = true;
      weiter("druecken");
    }
  } else if (D.schritt === "druecken") {
    if (D.t >= 0.3) {
      S.knopf = false;
      H.druck = false;
      startKriechen();
      S.wk.demo = true;
      weiter("weg");
    }
  } else if (D.schritt === "weg") {
    H.alpha = Math.max(0, 1 - D.t / 0.4);
    if (D.t >= 0.4) {
      S.demo = null;
      merkeVorgemacht();
    }
  }
}

// ───────────────────────── Legen ─────────────────────────

function brettHit(p) {
  const b = S.brett;
  return p.y > b.y0 - 20 && p.y < b.y1 + 10 && Math.abs(p.x - b.cx) < b.breite / 2 + 20;
}

function legeNeu(p) {
  S.gelegt.push({ x: p.x, y: p.y, rot: 0 });
}

function startKriechen() {
  const L = S.linie;
  const b = L.b;
  const g = S.gelegt.length;
  const qMax = b + 0.9;
  const step = Math.min(0.26, 1.5 / qMax);
  const tCrawl = qMax * step;
  const ok = g === b;
  L.ap.gang = { E: L.E, X: L.X };
  S.wk = {
    t: 0, b, g, ok, step, qMax, tCrawl, q: 0,
    halt: 1.0, zurueck: 0.6,
    gesamt: ok ? Math.max(2.2, tCrawl + 0.8) : tCrawl + 1.0 + 0.6,
    ton: new Set(), karteTon: false, wackelTon: false,
  };
  S.phase = "wirkung";
}

function kriechenFertig(ok) {
  const wk = S.wk;
  if (!wk) return;
  S.wk = null;
  if (!wk.demo) zugFertig({ stoff: S.stoff, ok }); // der vorgemachte Zug ist keiner des Kindes
  const L = S.linie;
  if (ok) {
    L.ap.benutzt = true;
    L.ap.tag = { a: S.N - L.b, b: L.b, n: S.N };
    L.ap.tagT = 1;
    S.gelegt = [];
    S.linie = null;
    S.ziel = null;
    S.gebraucht++;
    S.perlen = Array.from({ length: S.N }, (_, i) => heim(i));
    S.popT = 0;
    S.phase = "wahl";
    if (S.aepfel.every((a) => a.benutzt)) werkEnde();
  } else {
    L.slide = 0;
    S.phase = "legen";
  }
}

// ───────────────────────── Das Werk ist fertig ─────────────────────────

function werkEnde() {
  const ap = S.aepfel.reduce((m, a) => (a.R > m.R ? a : m));
  const ziel = [];
  let theta = 0;
  const rho0 = S.sp * 0.55;
  const k = (S.sp * 0.95) / TAU;
  for (let i = 0; i < S.N; i++) {
    const rho = rho0 + k * theta;
    ziel.push({ x: ap.x + rho * Math.cos(theta), y: ap.y + 6 + rho * Math.sin(theta) });
    theta += (S.sp * 0.95) / rho;
  }
  const rMax = Math.max(...ziel.map((p) => dist(p, { x: ap.x, y: ap.y + 6 })));
  S.ende = { t: -0.9, dauer: 1.6 + S.N * 0.1 + 0.6, ap, ziel, von: Array.from({ length: S.N }, (_, i) => heim(i)), fenster: Math.min(ap.R * 0.86, rMax + S.sp * 0.9), tonda: false };
  S.phase = "ende";
}

// ───────────────────────── Eingabe ─────────────────────────

function aufBuehne(e) {
  const r = leinwand.getBoundingClientRect();
  return { x: (e.clientX - r.left - ansicht.ox) / ansicht.s, y: (e.clientY - r.top - ansicht.oy) / ansicht.s };
}

leinwand.addEventListener("pointerdown", (e) => {
  klangStart();
  leinwand.setPointerCapture(e.pointerId);
  const p = aufBuehne(e);
  brichDemoAb(); // das Kind übernimmt
  if (S.karteZeigen) {
    S.karteZeigen = null;
    return;
  }
  if (S.phase === "ende") {
    if (S.ende.t < S.ende.dauer) S.ende.t = S.ende.dauer;
    else {
      neuesWerk();
      huepf();
    }
    return;
  }
  if (S.phase === "wirkung") {
    S.wk.t = S.wk.gesamt;
    return;
  }
  if (S.phase === "wahl") {
    if (dist(p, S.perlen[0]) < 100) {
      const kopf = S.perlen[0];
      S.drag = { dx: kopf.x - p.x, dy: kopf.y - p.y };
      return;
    }
    const a = S.aepfel.find((o) => o.benutzt && dist(p, o) < o.R + 30);
    if (a) S.karteZeigen = a;
    return;
  }
  if (S.phase === "legen" && S.brettT > 0.9) {
    if (dist(p, TASCHE.knopf) < 85) {
      S.knopf = true;
      return;
    }
    const i = S.gelegt.findIndex((l) => dist(p, l) < S.r + 16);
    if (i >= 0) {
      S.gelegt.splice(i, 1);
      S.halt = { x: p.x, y: p.y, von: true, sx: p.x, sy: p.y, moved: false };
      return;
    }
    if (Math.abs(p.x - TASCHE.schale.x) < 190 && Math.abs(p.y - TASCHE.schale.y) < 120) {
      S.halt = { x: p.x, y: p.y, von: false, sx: p.x, sy: p.y, moved: false };
      tock();
    }
  }
});

leinwand.addEventListener("pointermove", (e) => {
  const p = aufBuehne(e);
  if (S.demo) return; // die Hand zieht gerade vor
  if (S.drag) bewege({ x: p.x + S.drag.dx, y: p.y + S.drag.dy });
  if (S.halt) {
    S.halt.x = p.x;
    S.halt.y = p.y;
    if (dist(p, { x: S.halt.sx, y: S.halt.sy }) > 14) S.halt.moved = true;
  }
});

function ende(e) {
  if (S.demo) return;
  const p = aufBuehne(e);
  if (S.drag) loslassen();
  if (S.halt) {
    const h = S.halt;
    S.halt = null;
    const aufBrett = brettHit(h);
    if (h.von && !h.moved) plop();
    else if (aufBrett && S.gelegt.length < S.brett.slots) {
      const idx = klemm(Math.round((h.x - S.brett.slotX(0)) / S.brett.slotW), 0, S.gelegt.length);
      S.gelegt.splice(idx, 0, { x: h.x, y: h.y, rot: 0 });
      tock();
    } else plop();
  }
  if (S.knopf) {
    S.knopf = false;
    if (dist(p, TASCHE.knopf) < 95 && S.gelegt.length >= 1 && S.phase === "legen") startKriechen();
  }
}
leinwand.addEventListener("pointerup", ende);
leinwand.addEventListener("pointercancel", ende);

// ───────────────────────── Fortschreiben ─────────────────────────

function fortschreiben(dt) {
  S.t += dt;
  demoSchritt(dt);
  S.einT = Math.min(3, S.einT + dt);
  S.popT = Math.min(1.6, S.popT + dt * 2.2);
  const lerpe = 1 - Math.exp(-10 * dt);
  // Rosa kriecht nach Hause, wenn niemand sie hält
  if (S.phase === "wahl" && !S.drag) {
    S.perlen.forEach((p, i) => {
      const h = heim(i);
      p.x += (h.x - p.x) * lerpe;
      p.y += (h.y - p.y) * lerpe;
    });
    if (S.ziel && !S.perlen.some((p) => dist(p, S.ziel) < S.ziel.R)) S.ziel = null;
  }
  // Brett fährt ein und aus
  const brettZiel = S.phase === "legen" || S.phase === "wirkung" ? 1 : 0;
  S.brettT = klemm(S.brettT + (brettZiel ? dt : -dt) * 3, 0, 1);
  S.brett.versatz = (1 - ease(S.brettT)) * 320;
  // gelegte Perlen rutschen in ihre Mulde
  const wL = 1 - Math.exp(-16 * dt);
  S.gelegt.forEach((l, k) => {
    l.x += (S.brett.slotX(k) - l.x) * wL;
    l.y += (S.brett.reihe1 - l.y) * wL;
  });
  if (S.linie && S.linie.snapT < 1) S.linie.snapT = Math.min(1, S.linie.snapT + dt / 0.35);
  if (S.phase === "wirkung") wirkung(dt);
  if (S.phase === "ende") {
    S.ende.t += dt;
    if (S.ende.t > 1.4 + S.N * 0.1 && !S.ende.tonda) {
      S.ende.tonda = true;
      wiegenlied();
    }
  }
}

function wirkung(dt) {
  const wk = S.wk;
  wk.t += dt;
  const t = wk.t;
  if (t <= wk.tCrawl) wk.q = t / wk.step;
  else if (wk.ok || t < wk.tCrawl + wk.halt) wk.q = wk.qMax;
  else wk.q = Math.max(0, wk.qMax * (1 - (t - wk.tCrawl - wk.halt) / wk.zurueck));
  S.linie.slide = Math.min(wk.q, wk.b) * S.sp;
  for (let k = 0; k < wk.b; k++) {
    if (wk.q >= k + 0.3 && t <= wk.tCrawl + 0.05 && !wk.ton.has(k)) {
      wk.ton.add(k);
      knack(k);
    }
  }
  if (wk.ok && !wk.karteTon && t > wk.tCrawl - 0.3) {
    wk.karteTon = true;
    dreiklang();
  }
  if (!wk.ok && !wk.wackelTon && t > wk.tCrawl) {
    wk.wackelTon = true;
    wackel();
  }
  if (t >= wk.gesamt) kriechenFertig(wk.ok);
}

// ───────────────────────── Zeichnen ─────────────────────────

function zeichneRosaKette() {
  const n = S.N;
  const ap = S.ziel;
  const alle = () => {
    for (let i = n - 1; i >= 0; i--) {
      const p = S.perlen[i];
      const pop = S.popT < 1.6 ? ease(S.popT * 1.5 - (n - 1 - i) * 0.12) : 1;
      if (pop <= 0) continue;
      const wiegen = S.phase === "wahl" && !S.drag && S.popT >= 1 ? Math.sin(S.t * 2.4 + i * 0.7) * 2.5 : 0;
      B.perle(c, p.x, p.y + wiegen, S.r, i, { kopf: i === 0, scale: pop, blick: { x: 0.3, y: -0.5 }, schatten: !S.drag });
    }
  };
  if (ap) {
    const e = eintritt(S.perlen, ap);
    if (e) B.loch(c, e.E, ap, Math.min(S.sp * 0.5, ap.R * 0.34));
    B.ausserhalb(c, ap, alle);
  } else alle();
  if (S.phase === "wahl" && !S.drag && S.gebraucht === 0 && S.popT >= 1 && !S.ziel) B.ring(c, S.perlen[0].x, S.perlen[0].y, S.r * 1.6, S.t);
}

/** Wie viele Perlen schauen aus dem Apfel? Die Zahl steht hinter Rosas letzter Perle – beim Ziehen und beim Legen. */
function zeichneDraussen() {
  let n = 0;
  let p = null;
  let alpha = 1;
  const ab = S.r + 46;
  if (S.phase === "legen" && S.linie) {
    const L = S.linie;
    n = S.N - L.b;
    const dd = (n - 0.5) * S.sp + ab;
    p = { x: L.E.x - L.d.x * dd, y: klemm(L.E.y - L.d.y * dd, 50, 800) };
    alpha = ease(L.snapT);
  } else if (S.drag && S.ziel) {
    const drin = innen(S.perlen, S.ziel);
    if (drin < 1) return;
    n = S.N - drin;
    const ende = S.perlen[S.N - 1];
    const d = norm({ x: ende.x - S.perlen[S.N - 2].x, y: ende.y - S.perlen[S.N - 2].y });
    p = { x: ende.x + d.x * ab, y: klemm(ende.y + d.y * ab, 50, HOEHE - 50) };
  }
  if (!p || n < 1) return;
  B.zahlKreis(c, klemm(p.x, 50, BREITE - 50), p.y, 38, n, alpha);
}

/** Neben dem Brett: wie viele Perlen liegen oben (gelegt), wie viele sind unten aus dem Apfel gekommen. */
function zeichneBrettZahlen() {
  const b = S.brett;
  const x = b.cx + b.breite / 2 + 50;
  if (S.gelegt.length) B.zahlKreis(c, x, b.reihe1, 34, S.gelegt.length);
  const wk = S.wk;
  if (!wk) return;
  let da = 0;
  for (let k = 0; k < wk.b; k++) if (wk.q >= k + 1.9) da++; // gelandet, wie in zeichneHeraus
  if (da) B.zahlKreis(c, x, b.reihe2, 34, da);
}

function zeichneLinie() {
  const L = S.linie;
  const ap = L.ap;
  const b = L.b;
  const sp = S.sp;
  B.loch(c, L.E, ap, Math.min(sp * 0.5, ap.R * 0.34));
  B.ausserhalb(c, ap, () => {
    for (let j = S.N - 1; j >= b; j--) {
      const dd = (j - b + 0.5) * sp - L.slide;
      if (dd < -S.r * 1.2) continue;
      const soll = { x: L.E.x - L.d.x * dd, y: L.E.y - L.d.y * dd };
      const st = L.start[j];
      const f = ease(L.snapT);
      B.perle(c, lerp(st.x, soll.x, f), lerp(st.y, soll.y, f), S.r, j, { schatten: false });
    }
  });
}

/** Perlen, die auf der anderen Seite herauskommen und sich unter die gelegten Perlen legen. */
function zeichneHeraus() {
  const L = S.linie;
  const wk = S.wk;
  if (!wk || !L) return;
  const tm = wk.t - wk.tCrawl;
  for (let k = wk.b - 1; k >= 0; k--) {
    const h = klemm((wk.q - k - 0.3) / 1.6, 0, 1);
    if (h <= 0) continue;
    const zx = S.brett.slotX(k);
    const zy = S.brett.reihe2;
    const f = ease(h);
    let x = lerp(L.X.x, zx, f);
    let y = lerp(L.X.y, zy, f) - 110 * Math.sin(Math.PI * h) * (1 - h * 0.3);
    let rot = h * 5;
    const gelandet = h >= 1;
    if (!wk.ok && tm > 0 && gelandet && k >= wk.g) {
      // steht über: hüpft auf der Stelle
      y -= 16 * Math.abs(Math.sin(tm * 7)) * Math.max(0, 1 - tm / 1.1);
    }
    B.perle(c, x, y, S.r, k, { kopf: k === 0, rot, scale: lerp(0.8, 1, f), schatten: gelandet, staunen: !wk.ok && tm > 0, blick: { x: 0, y: -1 } });
  }
}

function zeichneGelegte() {
  const wk = S.wk;
  const tm = wk ? wk.t - wk.tCrawl : -1;
  S.gelegt.forEach((l, k) => {
    let x = l.x;
    let rot = 0;
    if (wk && !wk.ok && tm > 0 && k >= wk.b) {
      // übrig: kullert hin und her
      const f = Math.max(0, 1 - tm / 1.2);
      x += 26 * Math.sin(tm * 8) * f;
      rot = 26 * Math.sin(tm * 8) * f / S.r;
    }
    B.perle(c, x, l.y, S.r, k, { schatten: true, rot });
  });
}

function zeichneKarten() {
  const wk = S.wk;
  const L = S.linie;
  if (wk && wk.ok && L) {
    const b = L.b;
    const a = S.N - b;
    const pop = ease((wk.t - (wk.tCrawl - 0.3)) / 0.3);
    const schr = ease((wk.t - (wk.gesamt - 0.45)) / 0.45);
    if (schr > 0) L.ap.tagT = schr;
    L.ap.tag = { a, b, n: S.N };
    const ziel = { x: L.ap.x + L.ap.R * 0.5, y: L.ap.y + L.ap.R * 0.866 + 54 };
    const s = lerp(pop, 0.14, schr);
    if (schr < 1) B.karte(c, lerp(960, ziel.x, schr), lerp(430, ziel.y, schr), s, a, b, S.N);
  }
  if (S.karteZeigen) {
    const t = S.karteZeigen.tag;
    B.karte(c, 960, 430, 1, t.a, t.b, t.n);
  }
}

function zeichne() {
  const w = leinwand.clientWidth;
  const h = leinwand.clientHeight;
  const s = Math.min(w / BREITE, h / HOEHE);
  ansicht.s = s;
  ansicht.ox = (w - BREITE * s) / 2;
  ansicht.oy = (h - HOEHE * s) / 2;
  c.setTransform(ansicht.dpr * s, 0, 0, ansicht.dpr * s, ansicht.dpr * ansicht.ox, ansicht.dpr * ansicht.oy);
  B.hintergrund(c, S.t);
  B.baum(c);
  const n = S.N;
  B.blatt(c, HEIM_X0 + ((n - 1) * S.sp) / 2, HEIM_Y + 28, (n - 1) * S.sp + S.sp * 2.4 + 30);
  B.schild(c, HEIM_X0 - S.r - 44, HEIM_Y - 74, n); // so lang ist Rosa
  S.aepfel.forEach((a, i) => {
    const ein = ease(S.einT * 2 - i * 0.14);
    if (ein <= 0) return;
    c.save();
    c.translate(a.x, a.y);
    c.scale(ein, ein);
    c.translate(-a.x, -a.y);
    B.apfel(c, a, S.t);
    B.gang(c, a, S.sp);
    B.anhaenger(c, a, a.tagT);
    c.restore();
  });
  // Rosa
  if (S.phase === "wahl" || S.drag) zeichneRosaKette();
  else if (S.phase === "ende") zeichneEnde();
  else if (S.linie) zeichneLinie();
  // Brett
  if (S.brettT > 0) {
    const b = S.brett;
    B.brett(c, b);
    B.schale(c, TASCHE.schale.x, TASCHE.schale.y, b.versatz, S.phase === "legen" && S.gelegt.length === 0 && !S.halt, S.t);
    B.weiter(c, TASCHE.knopf.x, TASCHE.knopf.y, b.versatz, S.gelegt.length >= 1 && S.phase === "legen", S.knopf, S.t);
    c.save();
    c.translate(0, b.versatz);
    zeichneGelegte();
    zeichneBrettZahlen();
    c.restore();
  }
  if (S.halt) B.perle(c, S.halt.x, S.halt.y - 8, S.r, S.gelegt.length, { scale: 1.12, schatten: false });
  zeichneHeraus();
  zeichneDraussen();
  zeichneKarten();
  if (S.demo) B.hand(c, S.demo.hand.x, S.demo.hand.y, S.demo.hand.druck, S.demo.hand.alpha);
}

function zeichneEnde() {
  const E = S.ende;
  const ap = E.ap;
  const f = ease(E.t / 0.5);
  if (f > 0) B.schlafFenster(c, ap.x, ap.y + 6, E.fenster * f);
  for (let i = S.N - 1; i >= 0; i--) {
    const u = klemm((E.t - i * 0.1) / 1.4, 0, 1);
    const v = E.von[i];
    const z = E.ziel[i];
    const f2 = ease(u);
    const x = lerp(v.x, z.x, f2);
    const y = lerp(v.y, z.y, f2) - 90 * Math.sin(Math.PI * u);
    const schlaeft = E.t > 1.4 + S.N * 0.1;
    B.perle(c, x, y, S.r, i, { kopf: i === 0, schlaf: schlaeft && i === 0, schatten: false });
  }
  if (E.t > 1.4 + S.N * 0.1) {
    const t = E.t - (1.4 + S.N * 0.1);
    for (let k = 0; k < 3; k++) {
      const ph = (t * 0.35 + k / 3) % 1;
      B.zeichenZ(c, ap.x - 20 - ph * 70 - k * 10, ap.y - E.fenster - 10 - ph * 80, 34 + k * 8, Math.sin(ph * Math.PI));
    }
  }
}

// ───────────────────────── Start ─────────────────────────

function passeAn() {
  ansicht.dpr = Math.min(2, window.devicePixelRatio || 1);
  leinwand.width = Math.round(leinwand.clientWidth * ansicht.dpr);
  leinwand.height = Math.round(leinwand.clientHeight * ansicht.dpr);
}
window.addEventListener("resize", passeAn);
// Nur mit ?pruefen: der Zustand für einen stummen Prüflauf (kein Teil des Spiels)
if (PARAMS.has("pruefen")) /** @type {any} */ (globalThis).__S = S;
passeAn();
neuesWerk();
// Vormachen: beim ersten Start von selbst (nicht im Prüflauf), mit ?anleitung immer, sonst über den Knopf
const frisch = () => S.phase === "wahl" && !S.drag && S.gebraucht === 0; // das Kind hat noch nicht angefangen
if (PARAMS.has("anleitung")) starteDemo();
else if (!PARAMS.has("pruefen")) {
  lade(VORGEMACHT, { vorgemacht: false })
    .then((d) => { if (!d.vorgemacht && frisch()) starteDemo(); })
    .catch(() => { if (frisch()) starteDemo(); }); // nicht lesbar: lieber einmal zu oft vormachen
}
document.getElementById("anleitung")?.addEventListener("click", () => {
  klangStart();
  starteDemo();
});

let letzte = performance.now();
function lauf(jetzt) {
  const dt = Math.min(0.05, (jetzt - letzte) / 1000);
  letzte = jetzt;
  fortschreiben(dt);
  zeichne();
  requestAnimationFrame(lauf);
}
requestAnimationFrame(lauf);
