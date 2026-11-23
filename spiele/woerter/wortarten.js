// Sätze der Aufgabenart „wortart“ (G01 Dreieck und Kreis): Wörter eines Satzes mit ihrer Wortart und den Daten der Probe –
// reine Daten ohne DOM. Das grammatische Geschlecht und die Beugung stehen hier ausgeschrieben, damit nichts zur Laufzeit
// zusammengesetzt wird (die Sätze der Stimme stehen in spiele/grammatik/g01-…/texte.json, getestet gegen diese Datei).
//
// Wort: { wort, art: "nomen" | "verb" | "adjektiv" | "artikel" | null, ... }
//   nomen     artikel (der/die/das, Nominativ Einzahl), grundform (= wort), bild?
//   verb      grundform, ich, du (die Probe „ich gähne, du gähnst“), bild?; nur Verben ohne Lautwechsel (gleicher Stamm)
//   adjektiv  artikel und nomen des Nomens, zu dem es gehört (die Probe „der große Hund“; Kl. 2, wiewoerter), bild?
//   artikel, null (Funktionswort wie „auf“, „zum“): bleiben unbelegt
// Keine Personen-Nomen (Geschlecht ist willkürlich und kein Thema, grundsaetze §6.1) und keine Sachbehauptungen (G11):
// jeder Satz stimmt in der Welt, die er beschreibt.
// Jedes Nomen, Verb und Adjektiv hat ein Bild (G01, Rückmeldung 2026-11-17: „hat ein Bild“ darf die Wortart nicht verraten).
// schwierigkeit: 0 = kurzer Satz; 1 = längerer Satz;
// 2 = Nomen, die man nicht anfassen kann (Durst, Wind), und längere Sätze.

/**
 * @typedef {{ wort: string, art: "nomen" | "verb" | "adjektiv" | "artikel" | null, artikel?: "der" | "die" | "das",
 *   grundform?: string, ich?: string, du?: string, nomen?: string, bild?: string }} Wort
 * @typedef {{ id: string, schwierigkeit: 0 | 1 | 2, text: string, woerter: Wort[] }} Satz
 */

/** @param {string} wort @returns {Wort} */
const art = (wort) => ({ wort, art: "artikel" });
/** @param {string} wort @returns {Wort} */
const fw = (wort) => ({ wort, art: null });
/** @param {string} wort @param {"der" | "die" | "das"} artikel @param {string} [bild] @returns {Wort} */
const nomen = (wort, artikel, bild) => ({ wort, art: "nomen", artikel, grundform: wort, ...(bild ? { bild } : {}) });
/** @param {string} wort @param {string} grundform @param {string} ich @param {string} du @param {string} [bild] @returns {Wort} */
const verb = (wort, grundform, ich, du, bild) => ({ wort, art: "verb", grundform, ich, du, ...(bild ? { bild } : {}) });
/** @param {string} wort @param {"der" | "die" | "das"} artikel @param {string} n @param {string} [bild] @returns {Wort} */
const adj = (wort, artikel, n, bild) => ({ wort, art: "adjektiv", artikel, nomen: n, ...(bild ? { bild } : {}) });

/**
 * Der Satz als Text: erstes Wort groß (auch ein Verb am Anfang einer Frage), am Ende Punkt oder, bei „frage“, Fragezeichen.
 * @param {string} id @param {0 | 1 | 2} schwierigkeit @param {Wort[]} woerter @param {boolean} [frage] @returns {Satz}
 */
const satz = (id, schwierigkeit, woerter, frage = false) => {
  const roh = woerter.map((w) => w.wort).join(" ");
  return { id, schwierigkeit, text: `${roh[0].toUpperCase()}${roh.slice(1)}${frage ? "?" : "."}`, woerter };
};

// Die Stellung der Wörter wechselt von Satz zu Satz (Rückmeldung 2026-11-17, Schwierigkeit; Runde 3: auch von hinten und am
// Artikel): Nomen und Verb stehen nicht immer an derselben Stelle, damit weder „erstes Wort Nomen, zweites Verb“ noch „das
// letzte Wort“ noch „das Wort vor dem Artikel“ etwas löst. Muster: Nomen vorn und ein Wort danach („Der Hund bellt hier.“, etwa
// ein Drittel), Artikel-Nomen-Verb („Die Katze gähnt.“), Zeitwort vorn („Heute gähnt der Hund.“), Ding vorn („Den Ball holt der
// Hund.“, „Zum Baum rollt der Ball.“), Nomen am Ende („Der Hund hat Durst.“). Kein Satz ist länger als 28 Zeichen (etwa 2 s Aufnahme): Er muss zu Ende sein, bevor die nächste Aufgabe kommt. Die Wörter stehen so, wie sie mitten im Satz stehen; ein Satzanfang schreibt satz() groß.

/** @type {Satz[]} */
export const SAETZE = [
  // 0: kurz, mit Bild
  satz("katze-gaehnt", 0, [art("Die"), nomen("Katze", "die", "katze"), verb("gähnt", "gähnen", "gähne", "gähnst", "gaehnen")]),
  satz("hund-bellt", 0, [art("Der"), nomen("Hund", "der", "hund"), verb("bellt", "bellen", "belle", "bellst", "bellen"), fw("hier")]),
  satz("ball-rollt", 0, [fw("dann"), verb("rollt", "rollen", "rolle", "rollst", "rollen"), art("der"), nomen("Ball", "der", "ball")]),
  satz("hund-gaehnt", 0, [fw("heute"), verb("gähnt", "gähnen", "gähne", "gähnst", "gaehnen"), art("der"), nomen("Hund", "der", "hund")]),
  satz("katze-miaut", 0, [art("Die"), nomen("Katze", "die", "katze"), verb("miaut", "miauen", "miaue", "miaust", "miauen"), fw("jetzt")]),
  satz("ball-huepft", 0, [art("Der"), nomen("Ball", "der", "ball"), verb("hüpft", "hüpfen", "hüpfe", "hüpfst", "huepfen")]),
  satz("apfel-rollt", 0, [fw("jetzt"), verb("rollt", "rollen", "rolle", "rollst", "rollen"), art("der"), nomen("Apfel", "der", "apfel")]),
  // 1: länger oder ohne Bild
  satz("baum-rauscht", 1, [art("Der"), nomen("Baum", "der", "baum"), verb("rauscht", "rauschen", "rausche", "rauschst", "rauschen"), fw("jetzt")]),
  satz("haus-steht", 1, [art("Das"), nomen("Haus", "das", "haus"), verb("steht", "stehen", "stehe", "stehst", "stehen"), fw("dort")]),
  satz("tasse-steht", 1, [art("Die"), nomen("Tasse", "die", "tasse"), verb("steht", "stehen", "stehe", "stehst", "stehen"), fw("hier")]),
  satz("schuh-liegt", 1, [art("Der"), nomen("Schuh", "der", "schuh"), verb("liegt", "liegen", "liege", "liegst", "liegen"), fw("hier")]),
  satz("ball-liegt", 1, [fw("heute"), verb("liegt", "liegen", "liege", "liegst", "liegen"), art("der"), nomen("Ball", "der", "ball"), fw("dort")]),
  satz("katze-jagt-ball", 1, [art("Die"), nomen("Katze", "die", "katze"), verb("jagt", "jagen", "jage", "jagst", "jagen"), art("den"), nomen("Ball", "der", "ball")]),
  satz("hund-holt-ball", 1, [fw("dann"), verb("holt", "holen", "hole", "holst", "holen"), art("der"), nomen("Hund", "der", "hund"), art("den"), nomen("Ball", "der", "ball")]),
  satz("hund-trinkt-wasser", 1, [fw("dann"), verb("trinkt", "trinken", "trinke", "trinkst", "trinken"), art("der"), nomen("Hund", "der", "hund"), nomen("Wasser", "das", "wasser")]),
  satz("katze-trinkt-milch", 1, [verb("trinkt", "trinken", "trinke", "trinkst", "trinken"), art("die"), nomen("Katze", "die", "katze"), nomen("Milch", "die", "milch")], true),
  satz("hund-rennt-haus", 1, [fw("zum"), nomen("Haus", "das", "haus"), verb("rennt", "rennen", "renne", "rennst", "rennen"), art("der"), nomen("Hund", "der", "hund")]),
  satz("ball-rollt-baum", 1, [fw("zum"), nomen("Baum", "der", "baum"), verb("rollt", "rollen", "rolle", "rollst", "rollen"), art("der"), nomen("Ball", "der", "ball")]),
  satz("katze-springt-baum", 1, [art("Die"), nomen("Katze", "die", "katze"), verb("springt", "springen", "springe", "springst", "springen"), fw("zum"), nomen("Baum", "der", "baum")]),
  satz("hund-liegt-baum", 1, [art("Der"), nomen("Hund", "der", "hund"), verb("liegt", "liegen", "liege", "liegst", "liegen"), fw("unterm"), nomen("Baum", "der", "baum")]),
  satz("teller-steht", 1, [fw("hier"), verb("steht", "stehen", "stehe", "stehst", "stehen"), art("der"), nomen("Teller", "der", "teller")]),
  satz("hund-springt", 1, [art("Der"), nomen("Hund", "der", "hund"), verb("springt", "springen", "springe", "springst", "springen"), fw("hoch")]),
  // 2: Nomen, die man nicht anfassen kann
  satz("hund-hat-durst", 2, [verb("hat", "haben", "habe", "hast", "haben"), art("der"), nomen("Hund", "der", "hund"), nomen("Durst", "der", "durst")], true),
  satz("katze-hat-hunger", 2, [fw("heute"), verb("hat", "haben", "habe", "hast", "haben"), art("die"), nomen("Katze", "die", "katze"), nomen("Hunger", "der", "hunger")]),
  satz("wind-weht", 2, [art("Der"), nomen("Wind", "der", "wind"), verb("weht", "wehen", "wehe", "wehst", "wehen"), fw("draußen")]),
  satz("sonne-scheint", 2, [art("Die"), nomen("Sonne", "die", "sonne"), verb("scheint", "scheinen", "scheine", "scheinst", "scheinen"), fw("heute")]),
  satz("regen-tropft", 2, [fw("heute"), verb("tropft", "tropfen", "tropfe", "tropfst", "tropfen"), art("der"), nomen("Regen", "der", "regen")]),
  // Adjektive (Kl. 2, wiewoerter; das Thema hat noch keine Aufgaben, die Daten tragen es)
  satz("grosser-hund-bellt", 1, [fw("dort"), verb("bellt", "bellen", "belle", "bellst", "bellen"), art("der"), adj("große", "der", "Hund", "gross"), nomen("Hund", "der", "hund")]),
  satz("kleine-katze-gaehnt", 1, [art("Die"), adj("kleine", "die", "Katze", "klein"), nomen("Katze", "die", "katze"), verb("gähnt", "gähnen", "gähne", "gähnst", "gaehnen")]),
  satz("roter-ball-rollt", 1, [fw("jetzt"), verb("rollt", "rollen", "rolle", "rollst", "rollen"), art("der"), adj("rote", "der", "Ball", "rot"), nomen("Ball", "der", "ball")]),
  satz("altes-haus-steht", 1, [fw("hier"), verb("steht", "stehen", "stehe", "stehst", "stehen"), art("das"), adj("alte", "das", "Haus", "alt"), nomen("Haus", "das", "haus")]),
  satz("heisse-tasse-steht", 1, [art("Die"), adj("heiße", "die", "Tasse", "heiss"), nomen("Tasse", "die", "tasse"), verb("steht", "stehen", "stehe", "stehst", "stehen")]),
  satz("runder-apfel-rollt", 1, [fw("dann"), verb("rollt", "rollen", "rolle", "rollst", "rollen"), art("der"), adj("runde", "der", "Apfel", "rund"), nomen("Apfel", "der", "apfel")]),
];

/** Die Wortarten, die ein Symbol tragen (D1; der Artikel hat seine Handlung in G09). */
export const ZIEL_ARTEN = Object.freeze(["nomen", "verb", "adjektiv"]);

/** Satz zu einer Kennung (katze-gaehnt) oder null. @param {string} id */
export const satzMit = (id) => SAETZE.find((s) => s.id === id) ?? null;

/**
 * Die Sätze, in denen das Symbol der Wortart etwas zu tun hat: Adjektiv nur in Adjektiv-Sätzen; Nomen und Verb nur in
 * Sätzen ohne Adjektiv (ihre Proben gehören zu den Themen der Klasse 1).
 * @param {string} ziel
 */
export function saetzeFuer(ziel) {
  if (!ZIEL_ARTEN.includes(ziel)) return [];
  return SAETZE.filter((s) => {
    const mitAdjektiv = s.woerter.some((w) => w.art === "adjektiv");
    return s.woerter.some((w) => w.art === ziel) && (ziel === "adjektiv" ? mitAdjektiv : !mitAdjektiv);
  });
}

/** Trennt ein Verbwort in Stamm und Endung (gähn|t); die Formen ich und du teilen den Stamm. @param {Wort} w */
export function verbTeile(w) {
  const formen = [w.wort, w.ich ?? "", w.du ?? ""];
  let n = 0;
  while (formen.every((f) => f[n] && f[n] === formen[0][n])) n++;
  return { stamm: w.wort.slice(0, n), t: w.wort.slice(n), ich: (w.ich ?? "").slice(n), du: (w.du ?? "").slice(n) };
}

/**
 * Die Probe einer Wortart an einem Wort, als Sprechtext: Nomen „Die Katze.“, Verb „Ich gähne, du gähnst.“, Adjektiv
 * „Der große Hund.“; sonst null.
 * @param {Wort} w
 */
export function probeText(w) {
  const gross = (/** @type {string} */ s) => `${s[0].toUpperCase()}${s.slice(1)}`;
  if (w.art === "nomen") return `${gross(w.artikel ?? "")} ${w.grundform}.`;
  if (w.art === "verb") return `Ich ${w.ich}, du ${w.du}.`;
  if (w.art === "adjektiv") return `${gross(w.artikel ?? "")} ${w.wort} ${w.nomen}.`;
  return null;
}

/**
 * Was die Probe sagt, wenn das Symbol auf einem Wort liegt, zu dem es nicht passt (die Frage ohne Antwort): Dreieck
 * „Der gähnt?“, Kreis „Ich Katze?“, Adjektiv-Dreieck „Das gähnt Haus?“.
 * @param {"nomen" | "verb" | "adjektiv"} symbol @param {Wort} w
 */
export function danebenText(symbol, w) {
  const klein = w.art === "nomen" ? w.wort : w.wort.toLowerCase();
  if (symbol === "nomen") return `Der ${klein}?`;
  if (symbol === "verb") return `Ich ${klein}?`;
  return `Das ${klein} Haus?`;
}
