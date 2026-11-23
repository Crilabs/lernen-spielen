// Paare bilden („Zu zweit“) – reine Spiellogik ohne DOM (in Node testbar: tests/spiele/mathe/m01-paare-bilden.test.mjs).
// Idee: docs/spiele/mathe/m01-paare-bilden.md. Eine Aufgabe (Art `gerade`, daten { n, thema }) ist ein Brief mit einer
// Hausnummer; das Kind wischt ihn nach links (gerade) oder rechts (ungerade), Kofi bringt ihn zu einem Haus dieser Seite.

// --- Zahlwörter (für die Sätze in texte.json) ----------------------------------------------------------------------

const EINER = ["null", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf",
  "dreizehn", "vierzehn", "fünfzehn", "sechzehn", "siebzehn", "achtzehn", "neunzehn"];
const ZEHNER = ["", "", "zwanzig", "dreißig", "vierzig", "fünfzig", "sechzig", "siebzig", "achtzig", "neunzig"];
/** @param {string} s */
const gross = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Das Zahlwort einer Zahl von 0 bis 99, klein geschrieben („siebenundvierzig“). @param {number} n */
export function zahlwort(n) {
  if (!Number.isInteger(n) || n < 0 || n > 99) throw new RangeError(`zahlwort: ${n}`);
  if (n < 20) return EINER[n];
  const e = n % 10;
  return e === 0 ? ZEHNER[n / 10] : `${e === 1 ? "ein" : EINER[e]}und${ZEHNER[Math.floor(n / 10)]}`;
}
/** Die Zahl als Nomen: „Siebenundvierzig“. @param {number} n */
export const nomen = (n) => gross(zahlwort(n));
/** Die Ziffer 0 bis 9 als Nomen: „Null“, „Sieben“. @param {number} d */
export const ziffernwort = (d) => gross(EINER[d]);

// --- Seiten und Hausnummern ----------------------------------------------------------------------------------------

/** Die Straße: links wohnen die geraden, rechts die ungeraden Nummern. @typedef {"links" | "rechts"} Seite */
/** Zahl der Häuser je Straßenseite. */
export const HAEUSER = 4;
/** @param {number} n @returns {Seite} */
export const seiteVon = (n) => (n % 2 === 0 ? "links" : "rechts");
/** @param {Seite} s @returns {Seite} */
export const andere = (s) => (s === "links" ? "rechts" : "links");
/** Die Bezeichnung der Seite als Adjektiv („geraden“, „ungeraden“) für Sätze. @param {Seite} s */
export const seitenwort = (s) => (s === "links" ? "geraden" : "ungeraden");

/**
 * Die Nummer, bei der Kofi hält, wenn der Brief der Zahl n zur Seite `seite` geschickt wird: auf der richtigen Seite
 * die Nummer selbst, sonst die Nachbarnummer – die liegt immer auf der gewählten Seite (n − 1, bei 1 aber n + 1).
 * Gerade nach rechts: n + 1 (alle Plättchen stehen in Paaren, keins allein); ungerade nach links: n − 1.
 * @param {number} n @param {Seite} seite
 */
export function haltNummer(n, seite) {
  if (seite === seiteVon(n)) return n;
  return n % 2 === 1 ? (n > 1 ? n - 1 : n + 1) : n + 1;
}

/**
 * Welches Haus der Seite (0 bis HAEUSER − 1) Kofi anfährt: ein Haus ohne Licht, wenn eins da ist, und nicht das, vor dem
 * Kofi schon steht (außer es gibt keine Wahl). Mit `zufall` (0 bis 1) testbar.
 * @param {Set<number>} hell Häuser dieser Seite mit Licht @param {number | null} davor Haus, vor dem Kofi steht
 * @param {() => number} [zufall]
 */
export function waehleHaus(hell, davor, zufall = Math.random) {
  const alle = Array.from({ length: HAEUSER }, (_, i) => i);
  const dunkel = alle.filter((i) => !hell.has(i));
  const wahl = (dunkel.length ? dunkel : alle);
  const ohneDavor = wahl.filter((i) => i !== davor);
  const liste = ohneDavor.length ? ohneDavor : wahl;
  return liste[Math.min(liste.length - 1, Math.floor(zufall() * liste.length))];
}

// --- Material der Zahl ---------------------------------------------------------------------------------------------

/**
 * Das Material auf dem Brief: ganze goldene Zehnerstangen (`zehner` als Zahl 10, 20 …) und die Einer als Plättchen in Paaren;
 * `allein` ist 1, wenn ein Plättchen ohne Partner bleibt. Ganzzahlen von 1 bis 99.
 * @param {number} n
 * @returns {{ zehner: number, einer: number, paare: number, allein: 0 | 1 }}
 */
export function materialVon(n) {
  const einer = n % 10;
  return { zehner: n - einer, einer, paare: Math.floor(einer / 2), allein: /** @type {0 | 1} */ (einer % 2) };
}

// --- Sätze aus Daten -----------------------------------------------------------------------------------------------

/**
 * Die Sätze je Zahl, wie sie in texte.json stehen (das Zahlwort der Aufgabe, der Satz nach Fehlversuch, Halt, Hilfe).
 * Zahlwort, „wohnt“ und Hilfe gibt es für die Zahlen von 1 bis `bis` (Vorgabe 20: die Themen der Klasse 1; für Zahlen bis
 * 99 mit `bis` 99 neu erzeugen); „hält“ für jede Nummer, bei der Kofi halten kann (n oder n ± 1). Das Zahlwort ist dasselbe
 * wie in der Zahlenpost (M06), damit die Aufnahmen gelten.
 * @param {number} [bis]
 */
export function texteErzeugen(bis = 20) {
  /** @type {Record<string, Record<string, string>>} */
  const t = { wort: {}, wohnt: {}, haelt: {}, allein: {}, hilfe1: {}, hilfe2: {} };
  for (let n = 1; n <= bis; n++) {
    t.wort[n] = `${nomen(n)}.`;
    t.wohnt[n] = `Nummer ${nomen(n)} wohnt auf der ${seitenwort(seiteVon(n))} Seite.`;
    t.allein[n] = `Bei ${nomen(n)} bleibt ${n % 2 ? "eins" : "keins"} allein.`;
    for (const seite of /** @type {Seite[]} */ (["links", "rechts"])) {
      const h = haltNummer(n, seite);
      t.haelt[h] = `Kofi hält bei Nummer ${nomen(h)}.`;
    }
    t.hilfe1[n] = n >= 10 ? `Die Zehner gehen auf. Schau auf die ${ziffernwort(n % 10)}.` : n === 1 ? "Schau auf das Plättchen." : `Schau auf die ${zahlwort(n)} Plättchen.`;
    t.hilfe2[n] = n % 2 ? "Eins bleibt übrig." : "Alle sind zu zweit.";
  }
  return t;
}

// --- Freude und Witz -----------------------------------------------------------------------------------------------

/** Die Freude einer richtigen Antwort: der Brief im Bogen (immer), dazu manchmal der Hund hinter dem Zaun oder Kofis Sprung. */
export const FREUDEN = ["bogen", "hund", "sprung"];
/** Gewicht der Freuden: der Sprung kommt selten (etwa jede vierte). */
const FREUDE_GEWICHT = { bogen: 0.37, hund: 0.36, sprung: 0.27 };
/**
 * Die nächste Freude, zufällig, verschieden groß und nie dieselbe wie die vorige.
 * @param {string | null} vorige @param {() => number} [zufall]
 */
export function naechsteFreude(vorige, zufall = Math.random) {
  const frei = FREUDEN.filter((f) => f !== vorige);
  const summe = frei.reduce((s, f) => s + FREUDE_GEWICHT[/** @type {"bogen"} */ (f)], 0);
  let z = zufall() * summe;
  for (const f of frei) {
    z -= FREUDE_GEWICHT[/** @type {"bogen"} */ (f)];
    if (z < 0) return f;
  }
  return frei[frei.length - 1];
}

/** Die kleinen Witze (höchstens jede fünfte Aufgabe, nie bei daneben). */
export const WITZE = ["abprallen", "katze", "doppelt"];
/**
 * Kommt ein Witz? Frühestens nach vier Aufgaben ohne Witz, dann mit Wahrscheinlichkeit 0,5; Null, wenn keiner dran ist.
 * @param {number} seit Aufgaben seit dem letzten Witz @param {() => number} [zufall]
 * @returns {string | null}
 */
export function witz(seit, zufall = Math.random) {
  if (seit < 4 || zufall() >= 0.5) return null;
  return WITZE[Math.min(WITZE.length - 1, Math.floor(zufall() * WITZE.length))];
}

/**
 * Sagt der Erzähler nach dem Wischen „Nummer … wohnt auf der … Seite“? Nach einem Fehlversuch oder einer Hilfe und etwa jede
 * dritte Aufgabe (Idee §6).
 * @param {{ nr: number, versuche: number, hilfe: number }} a
 */
export const sagtWohnt = ({ nr, versuche, hilfe }) => versuche > 0 || hilfe > 0 || nr % 3 === 0;

/**
 * Die Dauer, in der Kofi von einem Haus zum anderen fährt: gleich schnell, nur etwas länger bei weiter Strecke (ms).
 * @param {number} meter Strecke in Einheiten der Straße
 */
export const fahrtDauer = (meter) => Math.round(650 + Math.min(meter, 160) * 4);

/** Prüfstand: die beiden Seiten, richtig zuerst. @param {number} n @returns {Seite[]} */
export const seitenZuege = (n) => [seiteVon(n), andere(seiteVon(n))];
