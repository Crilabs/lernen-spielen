// Erweiterung der Runde für M14 Zauberhände: Lena hält die Faust selbst am ausgestreckten Arm (die Faust ist ihre Hand, es gibt
// keine dritte). Gemeldet wie in docs/figuren.md vorgesehen; die Prüfung von spiele/runde/bestand.js gilt auch hier.
//   halten        der Arm ausgestreckt, die Hand eine Faust (Aufgabe, Warten, Hilfe)
//   halten-offen  derselbe Arm, die Hand offen (der Stab kommt aus ihr oder geht in sie)
//   halten-fragen offene Hand, der Kopf geneigt (ein Stab passt nicht)
//   halten-staunen offene Hand, Staunen (der Stab passt)
//   wurf-hoch     beide Arme hoch (der Wurf)
// Bewegungen „werfen“ und „fangen“: kurz in die Knie, die Arme hoch, ein Federn, zurück in „halten“.
// Zubehör „hand-marke“: unsichtbar an der vorderen Hand; das Spiel liest daraus, wo die Hand im Bild liegt.
import { meldeHaltung, meldeBewegung, meldeZubehoer } from "../../runde/runde.js";

const ARM = { "arm-vorn-oben": -86, "arm-vorn-unten": -6, "arm-hinten-oben": 6 };

meldeHaltung({ id: "halten", ansicht: "dreiviertel", wort: "hält die Faust vor sich", winkel: { ...ARM, kopf: 3 }, haende: { vorn: "faust" } });
meldeHaltung({ id: "halten-offen", ansicht: "dreiviertel", wort: "hält die offene Hand vor sich", winkel: { ...ARM, kopf: 3 }, haende: { vorn: "offen" } });
meldeHaltung({ id: "halten-fragen", ansicht: "dreiviertel", wort: "schaut auf ihre offene Hand", gesicht: "neugierig", winkel: { ...ARM, kopf: 9 }, haende: { vorn: "offen" } });
meldeHaltung({ id: "halten-staunen", ansicht: "dreiviertel", wort: "staunt über ihre offene Hand", gesicht: "staunen", winkel: { ...ARM, kopf: -4 }, haende: { vorn: "offen" } });
meldeHaltung({
  id: "wurf-hoch", ansicht: "dreiviertel", wort: "wirft", gesicht: "freuen-klein",
  winkel: { "arm-vorn-oben": -140, "arm-vorn-unten": -12, "arm-hinten-oben": 136, "arm-hinten-unten": 14, kopf: -4 },
  haende: { vorn: "offen" },
});

meldeBewegung({
  id: "werfen", ansicht: "dreiviertel", ende: "halten",
  schritte: [
    { ms: 130, haltung: "wurf-hoch", versatz: [0, 6] },
    { ms: 210, versatz: [0, -26], kurve: "weich" },
    { ms: 200, versatz: [0, 0], kurve: "federn" },
    { ms: 260, haltung: "halten", kurve: "weich" },
  ],
});

// Bewegung „fangen“: beim Fangen federt sie kurz in den Knien, die Hand bleibt vorn.
meldeBewegung({
  id: "fangen", ansicht: "dreiviertel", ende: "halten",
  schritte: [
    { ms: 110, haltung: "halten", versatz: [0, 7] },
    { ms: 200, versatz: [0, 0], kurve: "federn" },
  ],
});

const MARKE = '<circle r="2" fill="none" stroke="none" data-marke="hand"/>';
meldeZubehoer({ id: "hand-marke", wort: "Markierung an der Hand", teile: [{ platz: "hand-vorn", ebene: "vorne", svg: { dreiviertel: MARKE, profil: MARKE } }] });
