// G14 im Durchspielen (durchspielen.mjs, Kind „sicher“), als reine Funktion, damit sie ohne Browser prüfbar ist.
// Altes Spiel: Wer es kann, ist nach der Probe fertig (höchstens 5 Aufgaben je gekonntem Thema, dann Pause).
// Werk-Spiel ("rundenende": "werk" in spiele/spiele.json, Christian 2026-12-21): Die Runde endet, wenn das Werk
// fertig ist; der Stoff wechselt im Hintergrund, sobald er sitzt. Geprüft wird, dass mindestens ein Thema gekonnt
// wurde und die Runde in höchstens WERK_MAX Zügen in der Pause endet (ein Werk dauert 3 bis 5 Minuten).
import { existsSync, readFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const WURZEL = resolve(fileURLToPath(import.meta.url), "../../..");
export const WERK_MAX = 40;

/** So lange darf das Durchspielen einer Runde dauern: ein Werk endet nicht nach der Rundenzeit, sondern wenn es fertig ist. */
export const rundenFristMs = (werk) => (werk ? 600000 : 240000);

/** @param {{ werk: boolean, neuGekonnt: number, aufgaben: number, phase: string }} lauf @returns {{ ok: boolean, name: string }} */
export function g14({ werk, neuGekonnt, aufgaben, phase }) {
  if (werk) return {
    ok: neuGekonnt > 0 && aufgaben <= WERK_MAX && phase === "pause",
    name: `G14 (Werk): der Stoff sitzt und wechselt, die Runde endet mit dem Werk in der Pause (höchstens ${WERK_MAX} Züge)`,
  };
  return {
    ok: neuGekonnt > 0 && aufgaben <= 5 * neuGekonnt && phase === "pause",
    name: "G14: wer es kann, ist schnell fertig (Probe: höchstens 5 Aufgaben je gekonntem Thema, Thema gekonnt, Pause)",
  };
}

/** Hat das Spiel zu dieser Seite (Pfad im Repo oder absolut) in spiele/spiele.json das Rundenende „werk“? */
export function istWerkSpiel(seite, wurzel = WURZEL) {
  const datei = join(wurzel, "spiele/spiele.json");
  if (!existsSync(datei)) return false;
  const pfad = (isAbsolute(seite) ? relative(wurzel, seite) : seite).split("\\").join("/").replace(/[?#].*$/, "");
  const roh = JSON.parse(readFileSync(datei, "utf8"));
  const liste = Array.isArray(roh) ? roh : roh.spiele ?? [];
  return liste.find((s) => `spiele/${s.datei}` === pfad)?.rundenende === "werk";
}
