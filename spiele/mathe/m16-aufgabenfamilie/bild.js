// Alles, was gezeichnet wird. Flach, mit dicker Tintenlinie wie die Rahmen-Bausteine. Maße in Bühnenpunkten (1920 × 1080).
import { LERNFARBE } from "../../rahmen/stil.js";

export const TAU = Math.PI * 2;
export const INK = "#3B2A6B";

// Farbe nach Montessori (grundsaetze-bilder.md M3, LERNFARBE.perle): Die Zahl hat ihre Farbe. Rosa trägt die Farbe
// ihrer Länge, jede Zahl im Kreis die Farbe ihrer Zahl (Christian, 2026-12-21).
const hex = (f) => [1, 3, 5].map((i) => parseInt(f.slice(i, i + 2), 16));
const mische = (f, g, t) => {
  const a = hex(f), b = hex(g);
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;
};
/** Farbe der Zahl 1 bis 10; größere Zahlen (später) in Gold wie der Zehner. */
export const zahlFarbe = (n) => LERNFARBE.perle[n] ?? LERNFARBE.perle[10];
/** Schrift auf der Farbe: Tinte auf hellen, Weiß auf dunklen Perlen. */
const schriftAuf = (f) => { const [r, g, b] = hex(f); return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? INK : "#FFFFFF"; };

let stab = 3; // Länge von Rosa in diesem Werk: bestimmt die Farbe aller Perlen
export function setzeStab(n) { stab = n; }
const SCHRIFT = (px) => `800 ${px}px "Avenir Next Rounded", "Arial Rounded MT Bold", ui-rounded, "Trebuchet MS", system-ui, sans-serif`;

export const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
export const klemm = (v, a, b) => Math.max(a, Math.min(b, v));

function kreis(c, x, y, r) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
}

/** Himmel, Wiese, Sonne, Wolken: füllt auch über die Bühne hinaus. */
export function hintergrund(c, t) {
  const g = c.createLinearGradient(0, -200, 0, 820);
  g.addColorStop(0, "#BFE3F6");
  g.addColorStop(1, "#EAF7EC");
  c.fillStyle = g;
  c.fillRect(-2000, -2000, 6000, 2820);
  // Sonne
  c.fillStyle = "#FFE680";
  c.strokeStyle = INK;
  c.lineWidth = 5;
  kreis(c, 1800, 120, 62);
  c.fill();
  c.stroke();
  // Wolken
  for (const [x, y, s, v] of [[330, 130, 1, 6], [1500, 250, 0.8, 4]]) {
    const dx = Math.sin(t * 0.05 + x) * v;
    c.fillStyle = "#FFFFFF";
    c.lineWidth = 5;
    c.beginPath();
    for (const [ax, ay, ar] of [[0, 0, 46], [52, -18, 56], [110, 0, 46], [55, 14, 44]]) {
      c.moveTo(x + dx + (ax + ar) * s, y + ay * s);
      c.arc(x + dx + ax * s, y + ay * s, ar * s, 0, TAU);
    }
    c.fill();
  }
  // Wiese
  const w = c.createLinearGradient(0, 800, 0, 1200);
  w.addColorStop(0, "#9AD36E");
  w.addColorStop(1, "#7DC15A");
  c.fillStyle = w;
  c.fillRect(-2000, 800, 6000, 1500);
  c.strokeStyle = INK;
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-2000, 800);
  c.lineTo(4000, 800);
  c.stroke();
}

/** Stamm und Krone des großen Baums. */
export function baum(c) {
  // Stamm
  c.fillStyle = "#B07B4B";
  c.strokeStyle = INK;
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(840, 805);
  c.quadraticCurveTo(905, 790, 905, 640);
  c.lineTo(1015, 640);
  c.quadraticCurveTo(1015, 790, 1080, 805);
  c.lineTo(1075, 805);
  c.lineTo(850, 805);
  c.closePath();
  c.fill();
  c.stroke();
  const krone = [[380, 440, 250], [680, 330, 290], [990, 270, 310], [1300, 330, 290], [1560, 440, 250], [560, 530, 190], [960, 470, 260], [1370, 530, 190]];
  c.fillStyle = INK;
  for (const [x, y, r] of krone) {
    kreis(c, x, y, r + 6);
    c.fill();
  }
  c.fillStyle = "#62B85F";
  for (const [x, y, r] of krone) {
    kreis(c, x, y, r);
    c.fill();
  }
  // Blattflecken, ruhig
  c.fillStyle = "rgba(255,255,255,0.12)";
  for (const [x, y, r] of [[600, 250, 90], [1250, 210, 110], [1620, 400, 70], [320, 380, 80]]) {
    kreis(c, x, y, r);
    c.fill();
  }
  c.fillStyle = "rgba(30,90,50,0.13)";
  for (const [x, y, r] of [[900, 560, 110], [1400, 560, 100], [520, 520, 90]]) {
    kreis(c, x, y, r);
    c.fill();
  }
}

/** Die Fläche, aus der ein Apfel (Mittelpunkt, Radius R) beim Zeichnen ausgespart wird: nur das Äußere bleibt sichtbar. */
export function ausserhalb(c, a, zeichne) {
  c.save();
  c.beginPath();
  c.rect(-500, -500, 2920, 2080);
  c.arc(a.x, a.y, a.R, 0, TAU, true);
  c.clip("evenodd");
  zeichne();
  c.restore();
}

const APFEL = {
  rot: ["#FF7A6E", "#E8454B", "#B72E3F"],
  gelb: ["#FFE07A", "#F2B134", "#CF8A1F"],
  gruen: ["#C6EE8A", "#8DCB4F", "#5E9E34"],
};

export function apfel(c, a, t) {
  const f = APFEL[a.farbe];
  const wipp = a.wippt > 0 ? Math.sin(t * 22) * 0.04 * a.wippt : 0;
  c.save();
  c.translate(a.x, a.y - a.R);
  c.rotate(wipp);
  c.translate(0, a.R);
  const R = a.R;
  // Stiel und Blatt
  c.strokeStyle = INK;
  c.lineCap = "round";
  c.lineWidth = 12;
  c.beginPath();
  c.moveTo(0, -R * 0.85);
  c.quadraticCurveTo(R * 0.04, -R * 1.1, R * 0.16, -R * 1.25);
  c.stroke();
  c.strokeStyle = "#8A5A33";
  c.lineWidth = 5;
  c.stroke();
  c.fillStyle = "#6FCB5C";
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.beginPath();
  c.ellipse(R * 0.38, -R * 1.12, R * 0.26, R * 0.12, -0.45, 0, TAU);
  c.fill();
  c.stroke();
  // Körper
  const g = c.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.1, 0, 0, R * 1.1);
  g.addColorStop(0, f[0]);
  g.addColorStop(0.55, f[1]);
  g.addColorStop(1, f[2]);
  c.fillStyle = g;
  c.lineWidth = 6;
  kreis(c, 0, 0, R);
  c.fill();
  c.stroke();
  // Glanz und Mulde
  c.strokeStyle = "rgba(255,255,255,0.6)";
  c.lineWidth = Math.max(5, R * 0.06);
  c.beginPath();
  c.arc(0, 0, R * 0.74, Math.PI * 1.05, Math.PI * 1.35);
  c.stroke();
  c.fillStyle = "rgba(59,42,107,0.28)";
  c.beginPath();
  c.ellipse(0, -R * 0.86, R * 0.2, R * 0.06, 0, 0, TAU);
  c.fill();
  c.restore();
}

/** Ein Loch in der Apfelhaut bei p; der Apfel liegt bei m. */
export function loch(c, p, m, b) {
  c.save();
  c.translate(p.x, p.y);
  c.rotate(Math.atan2(p.y - m.y, p.x - m.x));
  c.fillStyle = "#4A1F2E";
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.beginPath();
  c.ellipse(0, 0, b * 0.6, b * 1.0, 0, 0, TAU);
  c.fill();
  c.stroke();
  c.restore();
}

/** Der Gang im Apfel: dunkler Strich zwischen den beiden Löchern. */
export function gang(c, a, sp) {
  if (!a.gang) return;
  c.save();
  c.strokeStyle = "rgba(90,30,45,0.3)";
  c.lineWidth = Math.min(sp * 0.8, a.R * 0.55);
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(a.gang.E.x, a.gang.E.y);
  c.lineTo(a.gang.X.x, a.gang.X.y);
  c.stroke();
  c.restore();
  const lb = Math.min(sp * 0.5, a.R * 0.34);
  loch(c, a.gang.E, a, lb);
  loch(c, a.gang.X, a, lb);
}

/**
 * Eine Perle. o: kopf (Gesicht), blick {x,y}, staunen, schlaf, rot (Drehung des Glanzes), scale, schatten.
 */
export function perle(c, x, y, r, idx, o = {}) {
  c.save();
  c.translate(x, y);
  if (o.kopf) r *= 1.1;
  if (o.scale != null) c.scale(o.scale, o.scale);
  if (o.schatten) {
    c.fillStyle = "rgba(59,42,107,0.18)";
    c.beginPath();
    c.ellipse(0, r * 1.0, r * 0.85, r * 0.26, 0, 0, TAU);
    c.fill();
  }
  // jede zweite Perle eine Spur dunkler: dieselbe Farbe, aber die einzelnen Perlen bleiben zu sehen
  const grund = zahlFarbe(stab);
  const farbe = idx % 2 ? mische(grund, INK, 0.1) : grund;
  const rot = o.rot || 0;
  const g = c.createRadialGradient(Math.cos(rot - 2.4) * r * 0.45, Math.sin(rot - 2.4) * r * 0.45, r * 0.08, 0, 0, r * 1.05);
  g.addColorStop(0, mische(grund, "#FFFFFF", 0.75));
  g.addColorStop(0.3, farbe);
  g.addColorStop(1, mische(grund, INK, idx % 2 ? 0.3 : 0.22));
  c.fillStyle = g;
  c.strokeStyle = INK;
  c.lineWidth = 4.5;
  kreis(c, 0, 0, r);
  c.fill();
  c.stroke();
  if (o.kopf) {
    // Fühler
    c.lineWidth = 4;
    c.lineCap = "round";
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(s * r * 0.35, -r * 0.88);
      c.quadraticCurveTo(s * r * 0.55, -r * 1.3, s * r * 0.85, -r * 1.35);
      c.stroke();
      c.fillStyle = INK;
      kreis(c, s * r * 0.88, -r * 1.36, r * 0.1);
      c.fill();
    }
    const er = o.staunen ? r * 0.36 : r * 0.28;
    const b = o.blick || { x: 0, y: 0.3 };
    for (const s of [-1, 1]) {
      const ex = s * r * 0.4;
      const ey = -r * 0.12;
      if (o.schlaf) {
        c.strokeStyle = INK;
        c.lineWidth = 3.5;
        c.beginPath();
        c.arc(ex, ey, er * 0.7, 0.15 * Math.PI, 0.85 * Math.PI);
        c.stroke();
      } else {
        c.fillStyle = "#FFFFFF";
        c.lineWidth = 3;
        kreis(c, ex, ey, er);
        c.fill();
        c.stroke();
        c.fillStyle = INK;
        kreis(c, ex + b.x * er * 0.4, ey + b.y * er * 0.4, er * (o.staunen ? 0.4 : 0.5));
        c.fill();
      }
    }
    c.strokeStyle = INK;
    c.lineWidth = 3.5;
    c.beginPath();
    if (o.staunen) c.ellipse(0, r * 0.5, r * 0.12, r * 0.16, 0, 0, TAU);
    else c.arc(0, r * 0.24, r * 0.3, 0.2 * Math.PI, 0.8 * Math.PI);
    c.stroke();
  }
  c.restore();
}

/** Ein Blatt als Bett, auf dem Rosa zu Hause liegt. */
export function blatt(c, x, y, breite) {
  c.save();
  c.translate(x, y);
  c.fillStyle = "#7CCB5E";
  c.strokeStyle = INK;
  c.lineWidth = 5;
  c.beginPath();
  c.ellipse(0, 0, breite / 2, 48, -0.02, 0, TAU);
  c.fill();
  c.stroke();
  c.strokeStyle = "rgba(255,255,255,0.45)";
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-breite / 2 + 24, 2);
  c.lineTo(breite / 2 - 24, 0);
  c.stroke();
  c.restore();
}

/** Holzbrett mit zwei Reihen Mulden: oben legt das Kind, unten kommt Rosa heraus. */
export function brett(c, b) {
  const x0 = b.cx - b.breite / 2;
  c.save();
  c.translate(0, b.versatz);
  c.fillStyle = "#E3BC82";
  c.strokeStyle = INK;
  c.lineWidth = 6;
  c.beginPath();
  c.roundRect(x0, b.y0, b.breite, b.y1 - b.y0, 30);
  c.fill();
  c.stroke();
  c.strokeStyle = "rgba(138,95,51,0.35)";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(x0 + 24, (b.y0 + b.y1) / 2 - 2);
  c.lineTo(x0 + b.breite - 24, (b.y0 + b.y1) / 2 - 2);
  c.stroke();
  for (const y of [b.reihe1, b.reihe2]) {
    for (let k = 0; k < b.slots; k++) {
      const x = b.slotX(k);
      c.fillStyle = "#C99A5B";
      c.strokeStyle = "rgba(138,95,51,0.9)";
      c.lineWidth = 3;
      kreis(c, x, y + 2, b.r + 5);
      c.fill();
      c.stroke();
    }
  }
  c.restore();
}

/** Schale mit Perlen. Aus ihr zieht das Kind. */
export function schale(c, x, y, versatz, puls, t) {
  c.save();
  c.translate(x, y + versatz);
  c.fillStyle = "#C99A5B";
  c.strokeStyle = INK;
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(-170, -20);
  c.quadraticCurveTo(-150, 90, 0, 92);
  c.quadraticCurveTo(150, 90, 170, -20);
  c.closePath();
  c.fill();
  c.stroke();
  // Öffnung, Perlen im Haufen, vordere Lippe
  c.fillStyle = "#8A5F33";
  c.beginPath();
  c.ellipse(0, -20, 178, 30, 0, 0, TAU);
  c.fill();
  c.stroke();
  const haufen = [[-110, -34, 0], [-62, -52, 1], [-12, -58, 0], [40, -54, 1], [92, -40, 0], [-86, -14, 1], [-30, -30, 0], [24, -26, 1], [74, -18, 0]];
  for (const [px, py, i] of haufen) perle(c, px, py - 8, 26, i);
  c.lineCap = "round";
  c.strokeStyle = INK;
  c.lineWidth = 20;
  c.beginPath();
  c.ellipse(0, -20, 178, 30, 0, 0, Math.PI);
  c.stroke();
  c.strokeStyle = "#B98A4E";
  c.lineWidth = 9;
  c.stroke();
  if (puls) {
    c.strokeStyle = `rgba(255,255,255,${0.5 + 0.4 * Math.sin(t * 4)})`;
    c.lineWidth = 8;
    c.beginPath();
    c.ellipse(0, -44, 196 + 6 * Math.sin(t * 4), 74, 0, 0, TAU);
    c.stroke();
  }
  c.restore();
}

/** Runder Knopf: Rosa kriecht weiter. Ein Zeichen, kein Wort. */
export function weiter(c, x, y, versatz, an, gedrueckt, t) {
  c.save();
  c.translate(x, y + versatz + (gedrueckt ? 5 : 0));
  c.globalAlpha = an ? 1 : 0.5;
  const puls = an && !gedrueckt ? 1 + 0.04 * Math.sin(t * 4) : 1;
  c.scale(puls, puls);
  c.fillStyle = "#5BAA4A";
  kreis(c, 0, gedrueckt ? 4 : 9, 66);
  c.fill();
  c.fillStyle = "#86D26B";
  c.strokeStyle = INK;
  c.lineWidth = 6;
  kreis(c, 0, 0, 66);
  c.fill();
  c.stroke();
  // drei weiße Perlen und ein Pfeil: Rosa kriecht
  c.fillStyle = "#FFFFFF";
  for (const px of [-36, -16, 4]) {
    c.lineWidth = 3.5;
    kreis(c, px, 0, 9);
    c.fill();
    c.stroke();
  }
  c.beginPath();
  c.moveTo(20, -20);
  c.lineTo(46, 0);
  c.lineTo(20, 20);
  c.closePath();
  c.fill();
  c.lineWidth = 4;
  c.lineJoin = "round";
  c.stroke();
  c.restore();
}

/** Das Familiendreieck: oben die ganze Zahl, unten die beiden Teile. */
/** Eine Zahl im Kreis, in der Farbe der Zahl. Für Rosas Länge, die Perlen draußen, die gelegten und das Dreieck. */
export function zahlKreis(c, x, y, r, n, alpha = 1) {
  if (alpha <= 0) return;
  const f = zahlFarbe(n);
  c.save();
  c.globalAlpha = alpha;
  c.fillStyle = f;
  c.strokeStyle = INK;
  c.lineWidth = Math.max(3, r * 0.14);
  kreis(c, x, y, r);
  c.fill();
  c.stroke();
  c.fillStyle = schriftAuf(f);
  c.font = SCHRIFT(r * (n >= 10 ? 1.08 : 1.3));
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(String(n), x, y + r * 0.08);
  c.restore();
}

/** Schild am Blatt: so lang ist Rosa. */
export function schild(c, x, y, n) {
  c.save();
  c.strokeStyle = INK;
  c.lineWidth = 7;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x, y + 30);
  c.lineTo(x, y + 96);
  c.stroke();
  c.restore();
  zahlKreis(c, x, y, 38, n);
}

export function dreieck(c, cx, cy, s, a, b, n) {
  c.save();
  c.translate(cx, cy);
  c.fillStyle = "#FFE9A8";
  c.strokeStyle = INK;
  c.lineWidth = Math.max(3, s * 0.05);
  c.lineJoin = "round";
  c.beginPath();
  c.moveTo(0, -s * 0.6);
  c.lineTo(-s * 0.68, s * 0.46);
  c.lineTo(s * 0.68, s * 0.46);
  c.closePath();
  c.fill();
  c.stroke();
  zahlKreis(c, 0, -s * 0.2, s * 0.18, n);
  zahlKreis(c, -s * 0.38, s * 0.27, s * 0.18, a);
  zahlKreis(c, s * 0.38, s * 0.27, s * 0.18, b);
  c.restore();
}

export function aufgaben(a, b, n) {
  return [...new Set([`${a} + ${b} = ${n}`, `${b} + ${a} = ${n}`, `${n} − ${a} = ${b}`, `${n} − ${b} = ${a}`])];
}

/** Die große Karte mit Dreieck und den vier Aufgaben. t: 0..1 Größe (Aufpoppen). */
export function karte(c, x, y, t, a, b, n) {
  if (t <= 0) return;
  const tx = aufgaben(a, b, n);
  c.save();
  c.translate(x, y);
  c.scale(t, t);
  c.fillStyle = "rgba(59,42,107,0.18)";
  c.beginPath();
  c.roundRect(-366, -146, 740, 308, 40);
  c.fill();
  c.fillStyle = "#FFFCF7";
  c.strokeStyle = INK;
  c.lineWidth = 7;
  c.beginPath();
  c.roundRect(-370, -160, 740, 308, 40);
  c.fill();
  c.stroke();
  dreieck(c, -215, -8, 200, a, b, n);
  c.fillStyle = INK;
  c.font = SCHRIFT(50);
  c.textAlign = "left";
  c.textBaseline = "middle";
  const h = 62;
  tx.forEach((s, i) => c.fillText(s, -48, -6 - ((tx.length - 1) * h) / 2 + i * h));
  c.restore();
}

/** Kleiner Anhänger am Apfel. */
export function anhaenger(c, a, t) {
  if (!a.tag || t <= 0) return;
  const px = a.x + a.R * 0.5;
  const py = a.y + a.R * 0.866;
  const cy = py + 54;
  c.save();
  c.translate(px, py);
  c.scale(t, t);
  c.translate(-px, -py);
  c.strokeStyle = INK;
  c.lineWidth = 3.5;
  c.beginPath();
  c.moveTo(px, py);
  c.lineTo(px, cy - 50);
  c.stroke();
  c.fillStyle = "#FFFCF7";
  c.lineWidth = 5;
  c.beginPath();
  c.roundRect(px - 56, cy - 50, 112, 104, 16);
  c.fill();
  c.stroke();
  dreieck(c, px, cy + 2, 74, a.tag.a, a.tag.b, a.tag.n);
  c.restore();
}

/** Das gemütliche Fenster im größten Apfel, in dem Rosa schläft. */
export function schlafFenster(c, x, y, r) {
  c.fillStyle = "#FFF1C7";
  c.strokeStyle = INK;
  c.lineWidth = 5;
  kreis(c, x, y, r);
  c.fill();
  c.stroke();
}

export function zeichenZ(c, x, y, s, alpha) {
  c.save();
  c.globalAlpha = alpha;
  c.fillStyle = "#FFFFFF";
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.font = SCHRIFT(s);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.strokeText("z", x, y);
  c.fillText("z", x, y);
  c.restore();
}

/** Die Hand, die einen Zug vormacht. (x, y) ist die Fingerspitze; gedrückt ist sie etwas kleiner, mit einem Ring. */
const HAND = typeof Image === "undefined" ? null : Object.assign(new Image(), { src: new URL("../../symbole/hand.svg", import.meta.url).href });
export function hand(c, x, y, druck, alpha) {
  if (alpha <= 0 || !HAND || !HAND.complete || !HAND.naturalWidth) return;
  const s = druck ? 150 : 170;
  c.save();
  c.globalAlpha = alpha;
  if (druck) {
    c.strokeStyle = "rgba(255,255,255,0.9)";
    c.lineWidth = 7;
    kreis(c, x, y, 34);
    c.stroke();
  }
  c.drawImage(HAND, x - 0.49 * s, y - 0.11 * s, s, s);
  c.restore();
}

/** Hinweisring um einen Punkt: „hier ziehen“. */
export function ring(c, x, y, r, t) {
  c.save();
  c.strokeStyle = `rgba(255,255,255,${0.55 + 0.35 * Math.sin(t * 4)})`;
  c.lineWidth = 8;
  kreis(c, x, y, r + 5 * Math.sin(t * 4));
  c.stroke();
  c.strokeStyle = "rgba(59,42,107,0.35)";
  c.lineWidth = 3;
  kreis(c, x, y, r + 9 + 5 * Math.sin(t * 4));
  c.stroke();
  c.restore();
}
