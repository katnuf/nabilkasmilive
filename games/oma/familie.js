// ZONDER HOST: met de familie op één telefoon. Geen account, geen camera, geen verbinding. Alles draait op dit toestel.
import { maakDeal } from './regels.js?v=45';
import { maakTelefoon } from './telefoon.js?v=45';
import { maakMomenten } from './momenten.js?v=45';
import { maakRang } from './ranglijst.js?v=45';
import * as KLANK from './klank.js?v=45';
import { kast, kans, wakker } from './gedeeld.js?v=45';
export default function () {
  const el = id => document.getElementById(id), ss = kast('sessionStorage'), SK = 'oma.familie', oud = ss.get(SK), bezig = () => !['lobby', 'einde'].includes(spel.S.fase); let vuil = true;
  const spel = maakDeal({ kans, wijzig: () => { vuil = true; }, S: oud?.S || null }), momenten = maakMomenten(); if (oud && bezig() && !spel.S.pauze) spel.S.pauze = oud.t;      // ververst? Dan staat het potje op pauze
  el('open').hidden = true; el('speel').hidden = false; wakker();
  const tel = maakTelefoon(el('speel'), { doe: a => { KLANK.wek(); spel.doe(a); }, familie: { begin: namen => { KLANK.wek(); spel.host({ t: 'nieuw', namen, solo: true }); } }, klank: KLANK });
  // de ranglijst van de familie staat alleen op dit toestel
  const ls = kast('localStorage'), rang = maakRang({ lijst: ls.get('oma.rang.familie') || [], schrijf: l => ls.set('oma.rang.familie', l) });
  setInterval(() => { spel.tik(); if (spel.S.fase === 'einde' && !spel.S.rang) spel.host({ t: 'rang', rang: rang.voeg(spel.S.sp.map(p => ({ id: p.naam.toLowerCase(), n: p.naam, w: p.win }))) }); if (!vuil) return; vuil = false; const v = spel.beeld(); tel.toon({ ...v, geheim: spel.geheim(v.kijker) }); momenten(v); KLANK.muziek(v.pauze ? null : spel.muziek()); ss.set(SK, { S: spel.S, t: Date.now() }); }, 50);
  document.addEventListener('visibilitychange', () => { if (document.hidden && !spel.S.pauze && bezig()) spel.host({ t: 'pauze', aan: true }); }); addEventListener('pointerdown', () => KLANK.wek()); KLANK.laad();
  tel.laad().catch(e => { console.error(e); tel.e.classList.add('zonder3d'); }); window.oma = { spel, tel };
}
