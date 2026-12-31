/* ===================== TRUTH OR BLUF: DE SPELREGELS =====================
   Alles wat er in het spel gebeurt staat hier, zonder beeld of geluid. De stream, het hostvenster en de telefoons lezen allemaal beeld().
   Een afvaltoernooi met 2, 4, 8 of 16 spelers. Elk duel is 1 tegen 1 en duurt 1 potje: twee koffers, in één zit het geld.
   Eén van de twee kijkt stiekem in zijn eigen koffer en bluft. De ander kiest: houden of ruilen. Wie daarna het geld heeft, gaat door.
   Waar het geld zit staat alleen in S.geld. Dat gaat nooit mee in beeld() voordat de koffers open zijn. Alleen geheim(i) vertelt het, aan de speler die mag kijken. */

export const MATEN = [2, 4, 8, 16];
export const RONDENAAM = { 16: 'Achtste finale', 8: 'Kwartfinale', 4: 'Halve finale', 2: 'Finale' };   // zoveel spelers zijn er dan nog
// Tijden in seconden. vroeg = zo lang moet de kiezer minstens luisteren. haast = de laatste tellen om te kiezen, daarna houdt hij zijn eigen koffer.
export const TIJD = { intro: 9.5, spelers: 6.5, schema: 4, schemaNieuw: 6.8, duel: 5.4, kijk: 10, praat: 45, vroeg: 10, haast: 12, gekozen: 3.6, open: 6, uit: 3.4, finale: 9.8, winnaar: null };
export const PRAAT = [30, 45, 60, 90];
// Elke ronde een andere plek. De finale is altijd in de kluis. Zoveel rondes heeft het toernooi:
export const WERELDEN = { 1: ['kluis'], 2: ['west', 'kluis'], 3: ['west', 'maffia', 'kluis'], 4: ['west', 'show', 'maffia', 'kluis'] };

export function maakSpel({ kans = Math.random, nu = () => Date.now(), wijzig = () => { }, herstel = null } = {}) {
  const S = herstel || { fase: 'lobby', seq: 0, van: 0, tot: null, pauze: 0, spelers: [], rondes: [], r: 0, d: 0, inst: { praat: 45, zelf: false, intro: true } };
  const sec = s => s * 1000, ga = (fase, meer = {}) => { Object.assign(S, meer, { fase, van: nu(), tot: null, seq: S.seq + 1, stap: (S.stap || 0) + 1 }); const t = fase === 'praat' ? S.inst.praat : fase === 'schema' && !S.d ? TIJD.schemaNieuw : TIJD[fase]; if (t && !(S.inst.zelf && ['schema', 'duel'].includes(fase))) S.tot = nu() + sec(t); wijzig(); };
  const tikje = () => { S.seq++; wijzig(); }, schud = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(kans() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const duel = () => S.rondes[S.r]?.[S.d] || null, over = () => S.rondes[S.r].length * 2, isFinale = () => S.rondes[S.r]?.length === 1, anders = i => { const d = duel(); return d.a === i ? d.b : d.a; };

  /* ---------- het toernooi ---------- */
  function begin(spelers, eerst = null) {                      // spelers: [{ id, naam }], precies 2, 4, 8 of 16. eerst = wie er in het eerste duel zit (alleen voor de proefversie)
    if (!MATEN.includes(spelers.length)) return false;
    S.spelers = spelers.map((p, i) => ({ id: p.id ?? i, naam: String(p.naam || 'Speler').slice(0, 16), uit: null })); const v = schud(S.spelers.map((p, i) => i)); if (eerst !== null) { const k = v.indexOf(eerst); [v[k], v[0]] = [v[0], v[k]]; }
    S.rondes = [paren(v)]; S.r = S.d = 0; S.pauze = 0; S.winnaar = null; wis(); ga(S.inst.intro ? 'intro' : 'spelers'); return true;
  }
  const paren = l => Array.from({ length: l.length / 2 }, (_, i) => ({ a: l[i * 2], b: l[i * 2 + 1], win: null }));
  function wis() { S.kijker = null; S.geld = null; S.keuze = null; S.zegt = null; S.zin = null; }
  function naarDuel() { wis(); const d = duel(); S.kijker = kans() < .5 ? d.a : d.b; S.geld = kans() < .5 ? d.a : d.b; ga(isFinale() ? 'finale' : 'duel'); }
  function klaar() {                                           // de koffers zijn open: wie heeft het geld?
    const d = duel(), v = anders(d.win); S.spelers[v].uit = S.r; ga('uit');
  }
  function volgende() {
    if (isFinale()) { const d = duel(); S.winnaar = d.win; S.spelers[anders(d.win)].uit = S.r; return ga('winnaar'); }
    if (S.d + 1 < S.rondes[S.r].length) { S.d++; wis(); return ga('schema'); }
    S.rondes.push(paren(S.rondes[S.r].map(d => d.win))); S.r++; S.d = 0; wis(); ga('schema');
  }
  /* ---------- kiezen ---------- */
  function kies(ruil) { if (!['praat', 'haast'].includes(S.fase)) return; const d = duel(), k = anders(S.kijker), bezit = ruil ? anders(S.geld) : S.geld; S.keuze = ruil ? 'ruil' : 'houd'; d.win = bezit; d.ruil = ruil; ga('gekozen', { kiezer: k }); }

  /* ---------- wat een speler mag doen (i = plek in S.spelers) ---------- */
  function doe(i, a) {
    if (S.pauze || !a) return; const d = duel(); if (!d || (i !== d.a && i !== d.b)) return;
    if (a.t === 'gezien' && S.fase === 'kijk' && i === S.kijker && nu() - S.van > 1500) return ga('praat');
    if (!['praat', 'haast'].includes(S.fase)) return;
    if (a.t === 'zeg' && i === S.kijker && ['geld', 'leeg'].includes(a.w) && S.zegt !== a.w) { S.zegt = a.w; return tikje(); }   // wat hij officieel beweert: bij het openen zie je of het de waarheid was of bluf
    if (i !== anders(S.kijker)) return;
    if (a.t === 'kies' && (S.fase === 'haast' || nu() - S.van >= sec(TIJD.vroeg))) kies(!!a.ruil);
  }
  /* ---------- wat de host mag doen, of zonder host: wie de kamer opende ---------- */
  function host(a) {
    const f = S.fase;
    if (a.t === 'inst') { Object.assign(S.inst, a.w); return tikje(); }
    if (a.t === 'pauze') { if (a.aan && !S.pauze) S.pauze = nu(); else if (!a.aan && S.pauze) { const d = nu() - S.pauze; S.van += d; if (S.tot) S.tot += d; S.pauze = 0; } return tikje(); }
    if (a.t === 'lobby') { S.pauze = 0; S.spelers = []; S.rondes = []; S.r = S.d = 0; S.winnaar = null; wis(); return ga('lobby'); }
    if (S.pauze) return;
    if (a.t === 'tijd' && f === 'praat') { S.tot += sec(a.s || 15); return tikje(); }
    if (a.t === 'kies') return kies(!!a.ruil);
    if (a.t === 'over' && !['lobby', 'winnaar'].includes(f) && duel() && duel().win === null) return naarDuel();   // potje opnieuw, bijvoorbeeld als iemand wegviel
    if (a.t === 'wint' && duel() && [duel().a, duel().b].includes(a.i) && !['uit', 'winnaar', 'lobby', 'intro', 'spelers'].includes(f)) { duel().win = a.i; return isFinale() ? volgende() : klaar(); }   // de ander is er niet meer
    if (a.t === 'verder') stap();
  }
  function stap() {
    const f = S.fase;
    if (f === 'intro') ga('spelers'); else if (f === 'spelers') ga('schema'); else if (f === 'schema') naarDuel(); else if (f === 'duel' || f === 'finale') ga('kijk'); else if (f === 'kijk') ga('praat');
    else if (f === 'praat') ga('haast'); else if (f === 'haast') kies(false); else if (f === 'gekozen') ga('open'); else if (f === 'open') isFinale() ? volgende() : klaar(); else if (f === 'uit') volgende();
  }
  function tik() { if (!S.pauze && S.tot && nu() >= S.tot) { S.tot = null; stap(); } }

  /* ---------- wat iedereen mag zien ---------- */
  function beeld() {
    const d = duel(), v = { fase: S.fase, seq: S.seq, stap: S.stap, van: S.van, tot: S.tot, nu: nu(), pauze: !!S.pauze, inst: { ...S.inst }, spelers: S.spelers.map(({ naam, uit }) => ({ naam, uit })), rondes: S.rondes.map(r => r.map(({ a, b, win }) => ({ a, b, win }))), r: S.r, d: S.d };
    if (!d || S.fase === 'lobby') return v;
    v.wereld = WERELDEN[Math.log2(S.spelers.length)][S.r]; v.n = S.spelers.length;
    // de winnaar van dit duel staat al vast zodra er gekozen is, maar dat zie je pas als de koffers open zijn
    if (['praat', 'haast', 'gekozen'].includes(S.fase)) v.rondes[S.r][S.d].win = null;
    v.ronde = RONDENAAM[over()]; v.finale = isFinale(); v.a = d.a; v.b = d.b; v.kijker = S.kijker; v.kiezer = S.kijker === null ? null : anders(S.kijker); v.keuze = S.keuze; v.zegt = S.zegt; v.zin = S.zin;
    if (['open', 'uit', 'winnaar'].includes(S.fase)) { v.geld = S.geld; v.win = d.win; v.waar = S.zegt ? (S.zegt === 'geld') === (S.geld === S.kijker) : null; } if (S.fase === 'winnaar') v.winnaar = S.winnaar;
    return v;
  }
  /* Alleen voor speler i, op zijn eigen telefoon: true = het geld zit in jouw koffer. Voor alle anderen null. */
  const geheim = i => i === S.kijker && ['kijk', 'praat', 'haast', 'gekozen'].includes(S.fase) ? S.geld === i : null;
  /* Alleen voor het losse venster van de host, en alleen als hij het zelf wil zien. */
  const spiek = () => ['kijk', 'praat', 'haast', 'gekozen'].includes(S.fase) ? S.geld : null;
  /* alleen voor de computer (bots.js): een zinnetje in een tekstballon */
  const zin = (i, t) => { S.zin = { i, t }; tikje(); };
  return { S, zin, begin, doe, host, tik, beeld, geheim, spiek, stand: () => JSON.parse(JSON.stringify(S)) };
}
