// Elternbereich: PIN-Prüfung und Update-Suche (ohne DOM, testbar in Node).

import { updateSuche } from "./kern/geraet.js";

export async function pinHash(pin) {
  const bytes = new TextEncoder().encode("lernen-spielen:" + pin);
  const hash = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function pinPruefen(pin, gespeichert) {
  if (typeof gespeichert !== "string" || !gespeichert) return false;
  return (await pinHash(pin)) === gespeichert;
}

// Liefert immer ein Ergebnis, auch bei Netzfehler oder Hänger (Zeitlimit).
export async function pruefeUpdate(
  check = updateSuche(),
  zeitlimitMs = 15000,
) {
  if (typeof check !== "function") return { status: "kein-app" };
  let timer;
  try {
    const zeit = new Promise((_, nein) => {
      timer = setTimeout(() => nein(new Error("Zeitlimit")), zeitlimitMs);
    });
    const update = await Promise.race([check(), zeit]);
    if (!update) return { status: "aktuell" };
    return { status: "neu", version: update.version, notiz: update.body ?? "", update };
  } catch {
    return { status: "offline" };
  } finally {
    clearTimeout(timer);
  }
}

// „Zum Ausprobieren“ (Elternbereich, Ansicht Updates): Spielzeuge aus spiele.json, Abschnitt `spielzeug`. Ein
// Spielzeug ist der Kern eines Spiels ohne Lernsteuerung (Weg „Spiel zuerst“); es gehört zu keinem Thema und steht
// deshalb nicht auf der Startseite. Nur vollständige Einträge, deren Seite im eigenen Spielordner liegt.
const SPIELZEUG_SEITE = /^[a-z]+\/[a-z0-9-]+\/index\.html$/;
/** @param {any} spiele Inhalt von spiele.json @returns {{ id: string, titel: string, datei: string }[]} */
export function spielzeugListe(spiele) {
  const roh = Array.isArray(spiele?.spielzeug) ? spiele.spielzeug : [];
  return roh.filter((s) => s && typeof s.id === "string" && s.id && typeof s.titel === "string" && s.titel
    && typeof s.datei === "string" && SPIELZEUG_SEITE.test(s.datei));
}
