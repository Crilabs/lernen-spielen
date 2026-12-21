// Klänge aus Web Audio, leise und weich. Nichts davon wird geladen; ohne Ton läuft das Spiel genauso.
let ctx = null;
let master = null;

/** Beim ersten Fingertipp aufrufen (Browser erlauben Ton erst nach einer Geste). */
export function klangStart() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.2;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume();
}

const PENTA = [0, 2, 4, 7, 9];
const hoehe = (i, basis = 330) => basis * 2 ** ((PENTA[i % 5] + 12 * Math.floor(i / 5)) / 12);

function ton(f, verzug, dauer, { typ = "sine", vol = 0.5, bis = f } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + verzug;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = typ;
  o.frequency.setValueAtTime(f, t0);
  if (bis !== f) o.frequency.exponentialRampToValueAtTime(bis, t0 + dauer);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
  o.connect(g).connect(master);
  o.start(t0);
  o.stop(t0 + dauer + 0.05);
}

/** Eine Perle schiebt sich aus dem Apfel: kurzes Knacken, jede einen Ton höher. */
export function knack(i) {
  ton(2400, 0, 0.03, { typ: "square", vol: 0.12, bis: 900 });
  ton(hoehe(i), 0.01, 0.2, { typ: "triangle", vol: 0.5 });
}
/** Eine Perle wird in den Apfel gezogen: weiches Blubbern, tiefer je mehr drin sind. */
export function schluck(n) {
  ton(hoehe(Math.max(0, 4 - n), 200), 0, 0.12, { vol: 0.35, bis: hoehe(Math.max(0, 4 - n), 200) * 0.8 });
}
/** Holziges Tock beim Ablegen einer Perle. */
export function tock() {
  ton(520, 0, 0.09, { typ: "triangle", vol: 0.45, bis: 300 });
}
/** Perle zurück in die Schale. */
export function plop() {
  ton(300, 0, 0.12, { vol: 0.4, bis: 620 });
}
/** Daneben: zwei weiche Töne abwärts, ein kleines Wackeln. */
export function wackel() {
  ton(392, 0, 0.22, { typ: "triangle", vol: 0.4, bis: 370 });
  ton(311, 0.16, 0.3, { typ: "triangle", vol: 0.4, bis: 280 });
}
/** Das Familiendreieck hängt: drei helle Töne, der dritte ist die Summe. */
export function dreiklang() {
  [0, 1, 2].forEach((k) => ton(hoehe(k + 2, 392), k * 0.11, 0.35, { typ: "triangle", vol: 0.4 }));
}
/** Rosa rollt sich ein: ein langsames, leises Wiegenlied. */
export function wiegenlied() {
  [4, 2, 0, 2].forEach((k, j) => ton(hoehe(k, 262), j * 0.42, 0.7, { vol: 0.3 }));
}
/** Neues Werk: ein kleiner Hüpfer. */
export function huepf() {
  ton(440, 0, 0.12, { typ: "triangle", vol: 0.35, bis: 660 });
}
