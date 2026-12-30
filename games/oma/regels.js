/* ===================== OMA'S KOFFER: DE SPELREGELS =====================
   Alles wat er in het spel gebeurt staat hier, zonder beeld of geluid. De stream, de regie en de telefoon van de speler lezen allemaal beeld().
   Wat er in de koffers zit, staat alleen in S.inhoud en gaat nooit mee in beeld(): ook de host weet het niet. */

// De 26 bedragen van de Nederlandse versie, zoals die nu gespeeld wordt.
export const BEDRAGEN = [0.01, 0.2, 0.5, 1, 5, 10, 20, 50, 100, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 200000, 300000, 400000, 500000, 750000, 1000000, 2000000, 2500000, 5000000];
export const RONDES = [6, 5, 4, 3, 2, 1, 1, 1, 1];           // zoveel koffers gaan er per ronde open. Daarna zijn er nog twee over.
export const RIJEN = [6, 7, 7, 6];                           // zo staan de koffers op het podium en op de telefoon
// Hoeveel procent van het gemiddelde oma biedt. (In de code heet oma nog 'bank'.) In het begin weinig, later steeds eerlijker.
export const BOD = [.10, .19, .31, .42, .52, .64, .76, .88, .97];
// Tijden in seconden
export const TIJD = { intro: 5.2, eigen: 1.5, dicht: 2.4, na: 2.3, naGroot: 3.2, bank: 6, nee: 2.1, deal: 3.2, slot: 3.4, kijk: 5.6, steel: 2.8, race: 1.5 };   // race = zo lang wachten de ja-knoppen bij 2 spelers, tot het bod er staat

export const euro = b => '€\u00a0' + (b < 1 || b % 1 ? b.toFixed(2).replace('.', ',') : String(Math.round(b)).replace(/\B(?=(\d{3})+$)/g, '.'));
export const gem = l => l.reduce((a, b) => a + b, 0) / l.length;
/* een bod is altijd een mooi rond getal */
export function rond(x) {
  if (x < 1) return Math.max(.01, Math.round(x * 100) / 100); if (x < 10) return Math.round(x * 2) / 2;
  const p = 10 ** (Math.floor(Math.log10(x)) - 1), s = x >= 1e6 ? p / 10 : x >= 1e4 ? p / 2 : p; return Math.round(x / s) * s;
}

const TEKST = {
  eerste: ['Een kleinigheidje. Koop er wat lekkers van.', 'Ik ken je net, lieverd. Dit is voor het begin.', 'Dit komt uit mijn oude sok.'],
  op: ['Vooruit dan. Maar niks tegen opa zeggen.', 'Je bent net zo koppig als je opa.', 'Toe maar. Je kijkt zo lief.', 'Dit was eigenlijk voor de busreis naar Valkenburg.'],
  neer: ['Ach lieverd toch. Neem een koekje.', 'Had nou maar naar oma geluisterd.', 'Vroeger waren we met minder blij.', 'Tja. Oma kan ook niet toveren.'],
  arm: ['Voor een ijsje. Met slagroom, hoor.', 'Stop maar gauw in je zak.', 'Niet alles in één keer opmaken, hè?'],
  rijk: ['Ik moet er even bij gaan zitten.', 'Dit is de erfenis, hoor.', 'Mijn bril beslaat ervan.']
};

/* Eén speler of twee. S.sp zijn de spelers, S.beurt wie er aan de beurt is; S.naam en S.eigen horen altijd bij wie er aan de beurt is.
   Met z'n tweeën: om de beurt een koffer. Wie het eerst ja zegt krijgt het bod en stopt. De ander kiest dan tussen zijn eigen koffer en die van de vertrekker
   (wsoort 'weg'), de andere gaat open, en hij speelt alleen verder. Zegt niemand ja, dan wijst oma één speler aan die in de koffers mag kijken (kijk, geheim),
   en moet de ander kiezen: houden of stelen (praat, steel). */
export function maakDeal({ kans = Math.random, wijzig = () => { }, nu = () => Date.now(), S: oud = null } = {}) {
  let S = oud && (oud.sp || oud.fase === 'lobby') ? oud : { fase: 'lobby', seq: 0, inst: { zelf: false, autobank: true, intro: true, gul: 0 } };
  const kies = a => a[Math.floor(kans() * a.length)], zelf = () => S.inst.zelf && !S.solo, sec = s => s * 1000;
  const ga = (fase, meer = {}) => { Object.assign(S, meer, { fase, van: nu(), tot: null, seq: S.seq + 1 }); wijzig(); };
  const tot = s => { S.tot = s === null ? null : nu() + sec(s); }, tikje = () => { S.seq++; wijzig(); };
  const dicht = () => S.inhoud.map((b, i) => i + 1).filter(k => !S.open.includes(k)), over = () => dicht().map(k => S.inhoud[k - 1]), vanWie = k => S.sp.some(p => p.eigen === k);
  const kast = () => dicht().filter(k => !vanWie(k)), vrij = k => Number.isInteger(k) && k >= 1 && k <= 26 && !vanWie(k) && !S.open.includes(k);
  const actief = () => S.sp.map((p, i) => i).filter(i => !S.sp[i].weg), aan = i => { S.beurt = i; S.naam = S.sp[i].naam; S.eigen = S.sp[i].eigen; };
  const schud = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(kans() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- oma rekent en belt ---------- */
  function rekenBod() {
    const l = over(), g = gem(l), r = S.ronde, basis = g * BOD[r] * (1 + S.inst.gul / 100) * (.94 + kans() * .12);
    const bod = Math.min(rond(basis), Math.max(...l)), vorig = S.boden.at(-1)?.bedrag;
    const soort = bod >= 250000 ? 'rijk' : bod < 100 ? 'arm' : vorig === undefined ? 'eerste' : bod >= vorig ? 'op' : 'neer';
    return { bedrag: Math.max(bod, .01), advies: Math.max(bod, .01), tekst: kies(TEKST[soort].filter(t => t !== S.bod?.tekst)), ronde: r };
  }
  const naarBank = () => { ga('bank', { bod: rekenBod(), hand: null, wijst: null, nee: S.sp.map(() => false) }); if (S.inst.autobank || S.solo) tot(TIJD.bank); };
  const bel = () => ga('bel');
  const neem = () => ga('bod');
  function jaOma(i) { const p = S.sp[i]; S.boden.push({ ronde: S.ronde, bedrag: S.bod.bedrag, ja: true }); p.win = S.bod.bedrag; p.deal = true; aan(i); ga('deal', { win: p.win, deal: true }); tot(TIJD.deal); S.vast = false; }
  function neeOma() { S.boden.push({ ronde: S.ronde, bedrag: S.bod.bedrag, ja: false }); ga('nee'); tot(TIJD.nee); }
  function naDeal() {                                         // speelt er nog iemand? Die mag kiezen tussen twee koffers
    const weg = S.beurt, rest = actief().filter(i => i !== weg); if (!rest.length) return naarSlot();
    S.sp[weg].weg = true; aan(rest[0]); ga('wissel', { ander: S.sp[weg].eigen, wsoort: 'weg', vertrok: weg, deal: false, win: null, bod: null });
  }
  /* ---------- koffers ---------- */
  function volgende() {                                       // na een koffer of na "sorry, oma"
    if (S.fase === 'nee' || S.hand?.weg) return naBod(); if (S.nog === 0) return naarBank(); if (actief().length === 2) aan(1 - S.beurt); ga('spel', { hand: null });
  }
  function naBod() {
    const twee = actief().length === 2, c = kast().length, leeg = { bod: null, hand: null };
    if (twee && !c) { S.kijker = Math.floor(kans() * 2); aan(1 - S.kijker); ga('kijk', leeg); return tot(TIJD.kijk); }
    if (!twee && !c) { Object.assign(S, leeg); return naarSlot(); } if (!twee && c === 1) return ga('wissel', { ...leeg, ander: kast()[0], wsoort: 'laatste' });
    if (twee) aan(1 - S.beurt); ga('spel', { ...leeg, ronde: S.ronde + 1, nog: Math.min(RONDES[S.ronde + 1], twee ? c : c - 1) });
  }
  function pak(k) { if (S.fase !== 'spel' || !vrij(k)) return false; ga('hand', { hand: { k, open: false }, wijst: null }); if (!zelf()) tot(TIJD.dicht); return true; }
  function openHand() {
    if (S.fase !== 'hand' || S.hand.open) return; const k = S.hand.k, b = S.inhoud[k - 1], l = over(), top = [...l].sort((a, z) => z - a);
    S.open.push(k); if (!S.hand.weg) S.nog--; const groot = top.indexOf(b) < 3 || (l.length < 9 && b === top.at(-1)) || !!S.hand.weg;
    // goed = een bedrag dat je niet mist: uit de onderste helft, of heel klein vergeleken met wat er nog in zit
    const g = gem(l), goed = b < g && (b < g / 10 || b <= top[Math.floor(top.length / 2)]); S.hand = { ...S.hand, open: true, bedrag: b, goed, groot }; S.van = nu(); S.seq++; tot(groot ? TIJD.naGroot : TIJD.na); wijzig();
  }
  function wissel(ja) {
    if (S.fase !== 'wissel') return; const p = S.sp[S.beurt], mijn = p.eigen, ander = S.ander; if (S.wsoort === 'weg') S.sp[S.vertrok].eigen = null; if (ja) { S.gewisseld = mijn; p.eigen = ander; } aan(S.beurt);
    if (S.wsoort === 'weg') { ga('hand', { hand: { k: ja ? mijn : ander, open: false, weg: true } }); if (!zelf()) tot(TIJD.dicht); } else naarSlot();
  }
  function steel(ja) { if (S.fase !== 'praat') return; const d = 1 - S.kijker, a = S.sp[d], b = S.sp[S.kijker]; if (ja) [a.eigen, b.eigen] = [b.eigen, a.eigen]; aan(d); ga('steel', { gestolen: ja }); tot(TIJD.steel); }
  function naarSlot() { ga('slot', { hand: null }); if (!zelf() || !S.deal) tot(TIJD.slot); }
  function einde() { const p = S.sp[S.beurt], b = S.inhoud[p.eigen - 1]; if (!p.deal) p.win = b; if (S.kijker !== null) { const q = S.sp[S.kijker]; q.win = S.inhoud[q.eigen - 1]; } ga('einde', { win: p.win, inEigen: b, deal: p.deal }); }

  /* ---------- wat een speler mag doen. i = welke speler (zijn eigen telefoon), of niets: dan drukt de host of spelen ze samen op één telefoon ---------- */
  function doe(a, i = null) {
    if (!a) return; const k = +a.k, mag = x => i === null || i === x, f = S.fase;
    // zonder host doet de telefoon ook wat de host anders doet: pauze, stoppen en verder gaan
    if (S.solo && (a.t === 'pauze' || a.t === 'lobby')) return host(a);
    if (S.pauze || f === 'lobby') return; if (S.solo && a.t === 'verder' && ['intro', 'gekozen', 'hand', 'nee', 'deal', 'slot', 'kijk'].includes(f)) return host({ t: 'verder' });
    const wie = i ?? (S.sp[a.wie] ? a.wie : S.beurt), samen = actief().length === 2;
    if (a.t === 'wijs' && mag(S.beurt) && ['eigen', 'spel'].includes(f) && (k === 0 || vrij(k)) && S.wijst !== k) { S.wijst = k || null; tikje(); }
    if (a.t === 'pak' && mag(S.beurt)) { if (f === 'eigen' && vrij(k)) { S.sp[S.beurt].eigen = k; ga('gekozen', { eigen: k, wijst: null }); tot(TIJD.eigen); } else pak(k); }
    if (a.t === 'neem' && f === 'bel' && !S.sp[wie].weg) neem();
    if (f === 'bod' && !S.sp[wie].weg) {
      if (a.t === 'deal' && !(samen && nu() - S.van < sec(TIJD.race))) jaOma(wie);
      else if (a.t === 'geen') { if (samen && (i !== null || S.sp[a.wie])) { if (S.nee[wie]) return; S.nee[wie] = true; if (!S.nee.every(Boolean)) return tikje(); } neeOma(); }
    }
    if (a.t === 'wissel' && mag(S.beurt)) wissel(!!a.ja);
    if (a.t === 'gezien' && f === 'geheim' && mag(S.kijker)) ga('praat');
    if (a.t === 'steel' && mag(1 - S.kijker)) steel(!!a.ja);
  }
  /* ---------- wat de host mag doen ---------- */
  function host(a) {
    const f = S.fase;
    if (a.t === 'inst') { Object.assign(S.inst, a.inst); if (f === 'bank') tot(S.inst.autobank || S.solo ? TIJD.bank : null); if (f === 'hand' && !S.hand.open) tot(zelf() ? null : TIJD.dicht); return tikje(); }
    if (a.t === 'pauze') { if (a.aan && !S.pauze) S.pauze = nu(); else if (!a.aan && S.pauze) { const d = nu() - S.pauze; S.van += d; if (S.tot) S.tot += d; S.pauze = 0; } return tikje(); }
    if (a.t === 'lobby') return ga('lobby', { pauze: 0, rang: null });
    if (a.t === 'rang') { S.rang = a.rang; return tikje(); }   // de ranglijst, komt van ranglijst.js
    if (S.pauze) return;
    if (a.t === 'nieuw') {                                    // namen: één of twee spelers
      const namen = (a.namen || [a.naam]).slice(0, 2).map(n => String(n || 'Speler').slice(0, 20));
      Object.assign(S, { sp: namen.map(naam => ({ naam, eigen: null, win: null, deal: false, weg: false })), inhoud: schud(BEDRAGEN), open: [], ronde: 0, nog: RONDES[0], hand: null, wijst: null, bod: null, boden: [], nee: [], win: null, inEigen: null, deal: false, gewisseld: null, ander: null, wsoort: null, vertrok: null, kijker: null, gestolen: null, rang: null, pauze: 0, solo: !!a.solo }); aan(0);
      if (S.inst.intro) { ga('intro'); tot(TIJD.intro); } else ga('eigen'); return;
    }
    if (a.t === 'bod' && f === 'bank') { const b = +a.bedrag; if (b > 0) S.bod.bedrag = Math.min(5e6, Math.round(b * 100) / 100); if (S.tot) tot(null); return tikje(); }
    if (a.t === 'tekst' && (f === 'bank' || f === 'bel')) { S.bod.tekst = String(a.tekst).slice(0, 90); if (S.tot) tot(null); return tikje(); }
    if (a.t === 'terug' && f === 'hand' && !S.hand.open && !S.hand.weg) return ga('spel', { hand: null });
    if (a.t === 'verder') {
      if (f === 'intro') ga('eigen'); else if (f === 'gekozen') { const i = S.sp.findIndex(p => !p.eigen); aan(Math.max(0, i)); ga(i < 0 ? 'spel' : 'eigen'); } else if (f === 'hand') S.hand.open ? volgende() : openHand(); else if (f === 'bank') bel(); else if (f === 'bel') neem();
      else if (f === 'nee') volgende(); else if (f === 'deal') naDeal(); else if (f === 'slot') einde(); else if (f === 'kijk') ga('geheim'); else if (f === 'geheim') ga('praat'); else if (f === 'steel') naarSlot();
    }
  }
  function tik() {
    if (S.pauze || !S.tot || nu() < S.tot) return; S.tot = null; const f = S.fase;
    if (f === 'deal') { S.vast = true; return tikje(); }     // blijft staan tot de host verder gaat
    host({ t: 'verder' });
  }
  /* ---------- wat iedereen mag zien ---------- */
  function beeld(regie = false) {
    const { fase, seq, van, tot, pauze, naam, eigen, ronde, nog, hand, wijst, win, deal, gewisseld, inEigen } = S;
    const v = { fase, seq, van, tot, pauze: !!pauze, nu: nu(), naam, solo: !!S.solo, eigen, ronde, nog, hand, wijst, win, deal, gewisseld, rang: S.rang || null };
    if (regie) v.inst = { ...S.inst }; if (fase === 'lobby') return v;
    v.sp = S.sp.map(p => ({ ...p })); v.twee = S.sp.length === 2; v.samen = actief().length === 2; v.beurt = S.beurt; v.nee = [...S.nee]; v.kijker = S.kijker; v.gestolen = S.gestolen;
    v.open = [...S.open]; v.weg = S.open.map(k => S.inhoud[k - 1]); v.rest = over().sort((a, b) => a - b); v.boden = [...S.boden];
    if (fase === 'wissel') { v.ander = S.ander; v.wsoort = S.wsoort; v.vertrok = S.vertrok; }
    if (fase === 'einde') { v.inEigen = inEigen; v.inhoud = [...S.inhoud]; }
    if (['bod', 'nee', 'deal', 'slot', 'einde'].includes(fase) && S.bod) v.bod = { bedrag: S.bod.bedrag, tekst: S.bod.tekst, ronde: S.bod.ronde };
    if (regie) { if (S.bod) v.voorstel = { ...S.bod }; v.gem = v.rest.length ? gem(v.rest) : 0; }
    return v;
  }
  /* wat er in de laatste twee koffers zit: alleen voor de speler die van oma mag kijken. Stuur dit nooit naar iemand anders. */
  const geheim = i => S.kijker !== null && S.kijker === i && ['geheim', 'praat'].includes(S.fase) ? { mijn: S.inhoud[S.sp[i].eigen - 1], zijn: S.inhoud[S.sp[1 - i].eigen - 1] } : null;
  /* welke muziek past er nu */
  const muziek = () => { const f = S.fase; return f === 'lobby' ? 'wacht' : f === 'intro' || f === 'deal' || f === 'slot' || f === 'steel' ? null : ['bank', 'bel', 'bod', 'kijk'].includes(f) ? 'bank' : f === 'einde' ? 'einde' : f === 'wissel' || f === 'geheim' || f === 'praat' || S.ronde >= 5 ? 'spanning' : 'spel'; };
  return { get S() { return S; }, doe, host, tik, beeld, muziek, geheim };
}

/* Testspeler: speelt zelf als er niemand op de telefoon zit */
export function maakBot(spel, { kans = Math.random, nu = () => Date.now() } = {}) {
  let seq = -1, op = 0, wijs = null;
  return () => {
    const S = spel.S; if (S.pauze) return; if (S.fase + S.ronde + S.open?.length !== seq) { seq = S.fase + S.ronde + S.open?.length; op = nu() + 1500 + kans() * 1800; wijs = null; }
    const kan = () => { const l = []; for (let k = 1; k <= 26; k++) if (!S.sp.some(p => p.eigen === k) && !S.open.includes(k)) l.push(k); return l; };
    if (S.fase === 'eigen' || S.fase === 'spel') { if (!wijs && nu() > op - 900) { const l = kan(); wijs = l[Math.floor(kans() * l.length)]; spel.doe({ t: 'wijs', k: wijs }); } if (wijs && nu() > op) spel.doe({ t: 'pak', k: wijs }); }
    if (S.fase === 'bel' && nu() > op + 1200) spel.doe({ t: 'neem' });
    if (S.fase === 'bod' && nu() > op + 4000) { const v = spel.beeld(), g = gem(v.rest); const l = S.sp.map((p, i) => i).filter(i => !S.sp[i].weg), wie = l[Math.floor(kans() * l.length)]; spel.doe(S.bod.bedrag > g * (.72 + kans() * .35) ? { t: 'deal', wie } : { t: 'geen' }); }
    if (S.fase === 'wissel' && nu() > op + 1500) spel.doe({ t: 'wissel', ja: kans() < .5 });
    if (S.fase === 'geheim' && nu() > op + 3000) spel.doe({ t: 'gezien' }); if (S.fase === 'praat' && nu() > op + 5000) spel.doe({ t: 'steel', ja: kans() < .5 });
  };
}
