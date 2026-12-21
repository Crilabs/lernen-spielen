// Urteil der Spielprüfung auf dem Weg „Spiel zuerst“ (Auftrag .claude/skills/spiel-entwickeln/pruefen-werk.md), fest
// ausgerechnet aus dem Bericht des Prüfers. Grün ist ein Spiel nur, wenn alle sechs Fragen ja sind, keine Schutzregel
// S1–S6 verletzt oder ausgelassen ist, kein Stück Spaß der gewählten Skizze ohne Schutzregel als Grund fehlt (Abschleif-Liste) und
// kein Streichpunkt den Kern verdeckt.

export const FRAGEN_WERK = ["spielzeug", "verwachsen", "ausOderFuer", "zeigen", "keinRaten", "schoen"];
export const SCHUTZREGELN = ["S1", "S2", "S3", "S4", "S5", "S6"];

/**
 * @param {Record<string, any>} p Bericht mit den Feldern aus pruefen-werk.md
 * @returns {{ gruen: boolean, nein: string[], schutz: any[], abgeschliffen: any[], verdeckt: any[] }}
 *   nein: Fragen mit Nein · schutz: verletzte Schutzregeln · abgeschliffen: fehlende Stücke ohne Schutzregel als Grund
 */
export function urteilWerk(p) {
  const nein = FRAGEN_WERK.filter((k) => p[k]?.ja !== true);
  // Jede der sechs Schutzregeln muss im Bericht stehen und ausdrücklich ok sein; eine ausgelassene gilt als verletzt.
  const schutz = SCHUTZREGELN.map((nr) => (p.schutz ?? []).find((s) => s.nr === nr) ?? { nr, ok: false, beleg: "fehlt im Bericht" }).filter((s) => s.ok !== true);
  const abgeschliffen = (p.abgeschliffen ?? []).filter((a) => !SCHUTZREGELN.includes(a.schutzregel));
  const verdeckt = (p.streichen ?? []).filter((s) => s.verdecktKern !== false); // unklarer Wert: gilt als verdeckt
  return { gruen: !nein.length && !schutz.length && !abgeschliffen.length && !verdeckt.length, nein, schutz, abgeschliffen, verdeckt };
}
