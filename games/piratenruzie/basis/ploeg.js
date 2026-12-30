// Teams, spelers, punten en de afspraak waarmee we alle rondes later aan elkaar plakken.
// Bron: de pagina "Piratenruzie basis". Alleen daar aanpassen, daarna naar elke ronde kopiëren.

import './hostvenster.js?v=40';  // de knoppen van de host in een eigen venster, in elke ronde hetzelfde (blijft bovenaan staan)
import './camera.js?v=40';      // de vijf camera's onder in beeld, in elke ronde hetzelfde

export const TEAMS = [
  { naam: 'De Krulsnorren', kort: 'Krulsnorren', kleur: '#e0352b', opKleur: '#ffffff', tag: 'k', spelers: [0, 1] },
  { naam: 'De Borstelsnorren', kort: 'Borstelsnorren', kleur: '#ffc01f', opKleur: '#1d2150', tag: 'b', spelers: [2, 3] },
];
export const RONDES = [
  { nr: 1, naam: 'Telepathie' }, { nr: 2, naam: 'Tong Verloren' }, { nr: 3, naam: 'Ooglapjes' },
  { nr: 4, naam: 'Het verboden woord' }, { nr: 5, naam: 'Aura farm' }, { nr: 6, naam: 'Finale' },
];
/* Speelt deze speler mee op zijn eigen telefoon? Dan komen zijn knoppen daar in beeld (zie RONDE in README.md), anders op dit scherm. */
export const telefoon = i => !!globalThis.PIRATENRUZIE?.telefoon?.[i];
export const PUNTEN = { winnaar: 3, verliezer: 1, gelijk: 2 };

// Wat een ronde nodig heeft om te beginnen. Los getest krijg je deze proefwaarden;
// later geeft het hele spel ze mee via window.PIRATENRUZIE.
const PROEF = { namen: ['Speler 1', 'Speler 2', 'Speler 3', 'Speler 4'], stand: [0, 0] };
export function begin() {
  const g = globalThis.PIRATENRUZIE || {};
  return { namen: PROEF.namen.map((n, i) => String(g.namen?.[i] ?? n).slice(0, 16)), stand: [0, 1].map(i => Number(g.stand?.[i] ?? PROEF.stand[i]) || 0) };
}

// Roep dit precies één keer aan als de ronde klaar is. winnaar: 0, 1 of null bij gelijkspel.
// score: wat elk team haalde in deze ronde (woorden, meters, ...), alleen om te laten zien.
export function einde(nr, winnaar, score = [0, 0]) {
  const punten = winnaar === null ? [PUNTEN.gelijk, PUNTEN.gelijk] : [0, 1].map(i => i === winnaar ? PUNTEN.winnaar : PUNTEN.verliezer);
  const oud = begin().stand, uit = { ronde: nr, winnaar, score, punten, stand: oud.map((s, i) => s + punten[i]) };
  dispatchEvent(new CustomEvent('piratenruzie:einde', { detail: uit }));
  return uit;
}
