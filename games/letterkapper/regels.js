// DE REGELS van De Letterkapper, zonder beeld. Alles wat je wilt kunnen veranderen staat hier bovenaan.
import { DOEL, bestaat } from './woorden.js?v=42';
export const PUNT = 100;                                                          // elk goed woord
/* wat er in de 30 laatjes zit: een getal is bonuspunten, een woord is iets bijzonders (zie VONDST) */
const keer = (n, x) => Array(n).fill(x);
export const LADEN = [...keer(6, 50), ...keer(6, 100), ...keer(4, 200), ...keer(3, 300), 'goud', 'goud', 'tondeuze', 'tondeuze', 'tondeuze', 'dief', 'dief', 'schuim', 'schuim', 'sleutel', 'wissel'];
export const GOUD = 500, STRAF = 100, BUIT = 100, SLEUTEL = 2;                    // gouden snor, tondeuze, wat de dief pakt, extra laatjes van de sleutel
export const VONDST = {
  goud: { naam: 'Gouden snor', kort: '+500', uit: () => `${GOUD} punten!` }, tondeuze: { naam: 'De tondeuze', kort: '−100', uit: () => `${STRAF} punten eraf` },
  dief: { naam: 'De snorrendief', kort: 'Dief', uit: (wij, zij) => `Steelt ${BUIT} punten van ${zij}` }, schuim: { naam: 'Schuimbom', kort: 'Schuim', uit: (wij, zij) => `${zij} krijgen straks de halve tijd` },
  sleutel: { naam: 'De sleutel', kort: 'Sleutel', uit: () => `Kies nog ${SLEUTEL} laatjes!` }, wissel: { naam: 'Wisseltruc', kort: 'Wissel', uit: () => 'Alle punten worden omgeruild' }
};
export const POGINGEN = 5, LENGTES = [5, 6];                                      // letters in ronde 1 en ronde 2
export const FINALE = { tijd: 120, woorden: [5, 5, 6, 6, 7] };
export const DUUR = { intro: 5.7, klaar: 2.6, ronde: 3.4, goed: 1.9, mis: 2.8, vlug: .95, finale: 5.2, afval: 6.6, laden: 20 };      // laden: zo lang mag je nadenken, daarna kiest het spel zelf
export const LADEDUUR = { goud: 5.6, tondeuze: 5.3, dief: 5.4, schuim: 5.2, sleutel: 4.2, wissel: 5.2 }, PRIJSDUUR = 4.7;      // seconden

const kies = l => l[Math.floor(Math.random() * l.length)], hussel = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
export function keur(w, doel) { const u = Array(doel.length).fill('niet'), over = {}; [...doel].forEach((c, i) => { if (w[i] === c) u[i] = 'goed'; else over[c] = (over[c] || 0) + 1; }); [...w].forEach((c, i) => { if (u[i] !== 'goed' && over[c]) { u[i] = 'bijna'; over[c]--; } }); return u; }

export function maakSpel({ wijzig = () => { }, gehad = [], bewaar = () => { }, herstel = null } = {}) {
  const S = {
    fase: 'lobby', stap: 0, sinds: 0, tot: 0, pauze: false, spelers: ['Speler 1', 'Speler 2', 'Speler 3', 'Speler 4'], team: ['De Kammen', 'De Scharen'], host: 'Nabil', inst: { sec: 20, woorden: 4, zelf: false, intro: true, bot: [false, false, false, false] },
    punten: [0, 0], nr: 0, ronde: 0, soort: 'gewoon', ploeg: 0, typ: [0, 0], woord: '', n: 5, bekend: [], rijen: [], invoer: '', extra: false, over: false, reden: '', rest: 20, vol: 20, laden: [], wijst: null, lade: null, fin: [], trek: 0, goud: [false, false, false, false], schuim: null, schuimNu: false, melding: null, forceer: null
  };
  let t = 0, vorig = performance.now(); const al = new Set(gehad); if (herstel) { Object.assign(S, herstel.S); t = herstel.t; }      // na het verversen van de pagina gaat het potje verder
  const fase = (f, duur = 0) => { S.fase = f; S.stap++; S.sinds = t; S.tot = duur ? t + duur : 0; wijzig(); };
  const wie = () => S.ploeg * 2 + S.typ[S.ploeg];
  function pak(n) { let l = DOEL[n].filter(w => !al.has(w)); if (!l.length) { DOEL[n].forEach(w => al.delete(w)); l = DOEL[n]; } const w = kies(l); al.add(w); bewaar([...al].slice(-400)); return w; }
  function zetWoord(n) { S.n = n; S.woord = pak(n); S.bekend = Array(n).fill(false); S.bekend[0] = true; S.rijen = []; S.extra = false; S.over = false; S.invoer = ''; S.melding = null; S.reden = ''; }
  function letter() { const o = S.bekend.map((b, i) => b ? -1 : i).filter(i => i >= 0); if (o.length < 2) return false; S.bekend[o[0]] = true; return true; }
  const vol = s => { S.rest = S.vol = s; }, nieuweKast = () => { S.laden = hussel(LADEN).map(w => ({ w, open: false })); };
  const zeg = x => { S.melding = { x, k: (S.melding?.k || 0) + 1 }; wijzig(); };

  function begin(intro = S.inst.intro) { S.punten = [0, 0]; S.nr = 0; S.fin = []; S.soort = 'gewoon'; S.typ = [0, 0]; S.woord = ''; S.rijen = []; S.lade = null; S.goud = [false, false, false, false]; S.schuim = null; S.schuimNu = false; nieuweKast(); if (intro) fase('intro', DUUR.intro); else volgend(); }
  function volgend() {
    S.nr++; S.lade = null; S.trek = 0; if (S.schuimNu) { S.schuim = null; S.schuimNu = false; } if (S.nr > S.inst.woorden * LENGTES.length) return S.punten[0] === S.punten[1] ? beslis() : finale(S.punten[0] > S.punten[1] ? 0 : 1);
    S.soort = 'gewoon'; const r = Math.floor((S.nr - 1) / S.inst.woorden), eerste = (S.nr - 1) % S.inst.woorden === 0; S.ronde = r + 1; S.ploeg = (S.nr - 1) % 2; if (S.schuim === S.ploeg) S.schuimNu = true; zetWoord(LENGTES[r]); vol(sec()); S.nieuweRonde = eerste; fase('klaar', eerste ? DUUR.ronde : DUUR.klaar);
  }
  function beslis() { S.soort = 'beslis'; S.ploeg = Math.random() < .5 ? 0 : 1; S.nieuweRonde = true; S.schuim = null; zetWoord(6); vol(S.inst.sec); fase('klaar', DUUR.ronde); }
  /* eerst valt het andere team af, daarna begint de finale */
  function finale(p) { S.soort = 'finale'; S.ploeg = p; S.fin = []; S.schuim = null; S.schuimNu = false; S.over = false; S.woord = ''; S.rijen = []; fase('afval', DUUR.afval); }
  function startFinale() { S.nieuweRonde = true; zetWoord(FINALE.woorden[0]); vol(FINALE.tijd); fase('klaar', DUUR.finale); }
  const sec = () => S.soort === 'gewoon' && S.schuimNu && S.schuim === S.ploeg ? Math.ceil(S.inst.sec / 2) : S.inst.sec;
  const raad = () => { S.invoer = ''; fase('raad'); };
  function wissel(reden) { if (S.rijen.length >= POGINGEN) S.extra = true; S.ploeg = 1 - S.ploeg; S.over = true; S.nieuweRonde = false; S.letter = letter(); S.reden = reden; S.invoer = ''; vol(sec()); fase('klaar', DUUR.klaar + .3); }
  function teLaat(reden = 'Te laat') { S.rest = 0; if (S.soort === 'finale') { while (S.fin.length < FINALE.woorden.length) S.fin.push(false); S.reden = 'Tijd!'; return fase('mis', DUUR.mis); } S.rijen.push({ w: '', x: reden }); S.typ[S.ploeg] ^= 1; if (S.extra) return mis(reden); wissel(reden); }
  function mis(reden) { S.reden = reden; if (S.soort === 'finale') S.fin.push(false); fase('mis', S.soort === 'finale' ? 1.5 : DUUR.mis); }
  function knip() {
    if (S.fase !== 'raad') return; const w = S.invoer; if (w.length < S.n) return zeg(`Het woord heeft ${S.n} letters`); if (w[0] !== S.woord[0]) return zeg(`Het begint met de ${S.woord[0].toUpperCase()}`); if (S.rijen.some(r => r.w === w)) return zeg('Dat woord had je al'); if (!bestaat(w)) return zeg('Dat woord ken ik niet');
    const u = keur(w, S.woord); S.rijen.push({ w, u }); S.melding = null; fase('kijk', S.soort === 'finale' ? .3 + S.n * .13 : .65 + S.n * .3);
  }
  function beoordeel() {
    const r = S.rijen.at(-1); r.u.forEach((q, i) => { if (q === 'goed') S.bekend[i] = true; });
    if (r.w === S.woord) { if (S.soort === 'finale') S.fin.push(true); else if (S.soort === 'gewoon') S.punten[S.ploeg] += PUNT; return fase('goed', S.soort === 'finale' ? DUUR.vlug : DUUR.goed); }
    S.typ[S.ploeg] ^= 1; if (S.soort === 'finale') return S.rijen.length >= POGINGEN ? mis('Vijf keer mis') : raad(); if (S.extra) return mis('Weer mis'); if (S.rijen.length >= POGINGEN) return wissel('Vijf keer mis');
    if (S.soort === 'beslis') S.ploeg = 1 - S.ploeg; vol(sec()); raad();
  }
  function naWoord() { if (S.soort === 'finale') { S.typ[S.ploeg] ^= 1; if (S.fin.length >= FINALE.woorden.length) return fase('einde'); zetWoord(FINALE.woorden[S.fin.length]); return raad(); } if (S.soort === 'beslis') return S.fase === 'goed' ? finale(S.ploeg) : beslis(); if (S.fase === 'mis') return volgend(); if (S.laden.every(l => l.open)) nieuweKast(); S.trek = 1; naarLaden(); }
  function naarLaden() { if (S.laden.every(l => l.open)) nieuweKast(); S.wijst = null; S.lade = null; fase('laden', S.inst.zelf ? 0 : DUUR.laden); }
  function open(i) {
    const l = S.laden[i]; if (S.fase !== 'laden' || !l || l.open) return; if (S.forceer !== null) { const j = S.laden.findIndex((q, k) => !q.open && k !== i && q.w === S.forceer); if (l.w !== S.forceer) { if (j >= 0) S.laden[j].w = l.w; l.w = S.forceer; } S.forceer = null; }
    /* een schuimbom heeft geen zin als het andere team geen woord meer krijgt: ruil hem dan met een ander laatje */
    if (l.w === 'schuim' && (S.nr >= S.inst.woorden * LENGTES.length || S.schuim !== null)) { const q = S.laden.find(z => !z.open && typeof z.w === 'number'); if (q) { l.w = q.w; q.w = 'schuim'; } else l.w = 200; }
    l.open = true; S.trek = Math.max(0, S.trek - 1); const a = S.ploeg, z = 1 - a, ik = wie(), oud = [...S.punten], P = S.punten, w = l.w;
    if (typeof w === 'number') P[a] += w; if (w === 'goud') { P[a] += GOUD; S.goud[ik] = true; } if (w === 'tondeuze') { P[a] = Math.max(0, P[a] - STRAF); S.goud[ik] = false; } if (w === 'dief') { P[z] = Math.max(0, P[z] - BUIT); P[a] += BUIT; } if (w === 'schuim') S.schuim = z; if (w === 'sleutel') S.trek += SLEUTEL; if (w === 'wissel') P.reverse();
    S.lade = { i, w, oud, nieuw: [...P], wie: ik }; if (!S.trek) S.typ[a] ^= 1; fase('lade', LADEDUUR[w] || PRIJSDUUR);
  }
  /* de volgende stap: vanzelf als de tijd om is, of met de gouden knop van de host */
  function verder() { ({ lobby: () => begin(), intro: volgend, klaar: raad, kijk: beoordeel, goed: naWoord, mis: naWoord, lade: () => S.trek > 0 ? naarLaden() : volgend(), afval: startFinale, einde: () => begin(), laden: () => open(S.wijst ?? kies(S.laden.map((l, i) => l.open ? -1 : i).filter(i => i >= 0))) })[S.fase]?.(); }
  const wacht = () => S.inst.zelf && ['klaar', 'goed', 'mis', 'lade', 'afval'].includes(S.fase) && !(S.soort === 'finale' && !['klaar', 'afval'].includes(S.fase));
  function tik() {
    const nu = performance.now(), dt = Math.min(1, (nu - vorig) / 1000); vorig = nu; if (S.pauze) return; t += dt; if (S.fase === 'raad') { const oud = Math.ceil(S.rest); S.rest -= dt; if (S.rest <= 0) teLaat(); else if (Math.ceil(S.rest) !== oud) wijzig(); } else if (S.tot && t >= S.tot && !wacht()) verder(); else if (S.fase === 'laden' && S.tot && Math.ceil(S.tot - t) !== Math.ceil(S.tot - t + dt)) wijzig();
  }
  return {
    S, tik, begin, volgend, wie, stand: () => ({ S, t }),
    /* een zet van speler i: alleen als hij aan de beurt is, en alleen wat er in het spel bestaat */
    zet(i, a) { if (!a || typeof a !== 'object' || i !== wie()) return; if (S.fase === 'raad' && (a.t === 'typ' && typeof a.w === 'string' || a.t === 'knip')) this.doe({ t: a.t, w: a.t === 'typ' ? a.w.slice(0, 9) : '' }); if (S.fase === 'laden' && ['wijs', 'pak'].includes(a.t) && Number.isInteger(a.i) && S.laden[a.i]) this.doe({ t: a.t, i: a.i }); },
    doe(a) { if (S.pauze) return; if (a.t === 'typ' && S.fase === 'raad') { S.invoer = String(a.w).toLowerCase().replace(/[^a-z]/g, '').slice(0, S.n); S.melding = null; wijzig(); } if (a.t === 'letter' && S.fase === 'raad' && S.invoer.length < S.n) { S.invoer += a.c; S.melding = null; wijzig(); } if (a.t === 'wis' && S.fase === 'raad') { S.invoer = S.invoer.slice(0, -1); S.melding = null; wijzig(); } if (a.t === 'knip') knip(); if (a.t === 'wijs' && S.fase === 'laden' && !S.laden[a.i]?.open) { S.wijst = a.i; wijzig(); } if (a.t === 'pak') open(a.i); },
    host(a) {
      if (a.t === 'verder') { if (!S.pauze && !['raad', 'kijk'].includes(S.fase)) verder(); } if (a.t === 'pauze') { S.pauze = !S.pauze; wijzig(); } if (a.t === 'lobby') { S.pauze = false; S.woord = ''; S.rijen = []; S.soort = 'gewoon'; fase('lobby'); }
      if (S.fase === 'raad') { if (a.t === 'tijd') { S.rest += 10; S.vol = Math.max(S.vol, S.rest); wijzig(); } if (a.t === 'letter' && letter()) wijzig(); if (a.t === 'kwijt') teLaat('Beurt kwijt'); if (a.t === 'ander') { const r = S.rest; zetWoord(S.n); S.rest = S.soort === 'finale' ? r : S.vol; wijzig(); } }
      if (a.t === 'punten') { S.punten[a.p] = Math.max(0, S.punten[a.p] + a.d); wijzig(); } if (a.t === 'inst') { Object.assign(S.inst, a.w); wijzig(); } if (a.t === 'namen') { Object.assign(S, a.w); wijzig(); }
      /* alleen om te testen */
      if (a.t === 'naarlade') { S.pauze = false; if (!S.laden.length || ['lobby', 'einde'].includes(S.fase) || S.soort !== 'gewoon') { S.punten = [100, 100]; S.nr = 1; S.ronde = 1; S.soort = 'gewoon'; S.ploeg = 0; nieuweKast(); } if (S.laden.every(l => l.open) || !S.laden.some(l => !l.open && l.w === a.w)) nieuweKast(); if (!S.woord) zetWoord(5); S.forceer = a.w; S.trek = 1; if (a.w === 'schuim') { S.schuim = null; S.nr = Math.min(S.nr, S.inst.woorden * LENGTES.length - 1); } if (a.w === 'wissel' && S.punten[0] === S.punten[1]) S.punten = [200, 500]; naarLaden(); }
      if (a.t === 'naarfinale') { S.pauze = false; if (S.punten[0] === S.punten[1]) S.punten = [450, 300]; if (!S.laden.length) nieuweKast(); finale(S.punten[0] > S.punten[1] ? 0 : 1); }
    },
    /* wat iedereen mag zien; het woord zelf alleen als het geraden of voorbij is. alles = voor de regie */
    beeld(alles) { return { ...S, wie: wie(), t, woord: alles || ['goed', 'mis', 'einde', 'laden', 'lade'].includes(S.fase) ? S.woord : S.woord[0] || '', hint: S.bekend.map((b, i) => b ? S.woord[i] : ''), laden: S.laden.map(l => ({ open: l.open, w: l.open || alles ? l.w : null })), wacht: wacht() }; },
    muziek() { const f = S.fase; return S.pauze || f === 'intro' || f === 'afval' ? null : f === 'lobby' ? 'wacht' : f === 'einde' ? 'einde' : f === 'lade' ? null : S.soort === 'finale' ? 'finale' : 'spel'; }
  };
}

/* een meespelende computer, om het spel alleen te kunnen testen */
export function maakBot(spel) {
  let stap = -1, wanneer = 0, woord = '', i = 0; const nu = () => performance.now() / 1000;
  return () => {
    const S = spel.S; if (S.pauze || !S.inst.bot[spel.wie()]) return; if (S.stap !== stap) { stap = S.stap; woord = ''; i = 0; wanneer = nu() + (S.fase === 'laden' ? 1.2 : S.soort === 'finale' ? .8 : 1.4 + Math.random() * 1.8); } if (nu() < wanneer) return;
    if (S.fase === 'raad') { if (!woord) { const l = DOEL[S.n].filter(w => w[0] === S.woord[0] && S.bekend.every((b, k) => !b || w[k] === S.woord[k]) && S.rijen.every(r => !r.u || (r.w !== w && keur(r.w, w).join() === r.u.join()))); woord = kies(l.length ? l : [S.woord]); if (S.rijen.length < 4 && Math.random() < .55 || Math.random() < .2) woord = kies(DOEL[S.n].filter(w => w[0] === S.woord[0] && !S.rijen.some(r => r.w === w))) || woord; } i++; if (i <= S.n) { spel.doe({ t: 'typ', w: woord.slice(0, i) }); wanneer = nu() + .16 + Math.random() * .16; } else { spel.doe({ t: 'knip' }); wanneer = nu() + 9; } }
    if (S.fase === 'laden') { const vrij = S.laden.map((l, k) => l.open ? -1 : k).filter(k => k >= 0); if (i < 2) { i++; spel.doe({ t: 'wijs', i: kies(vrij) }); wanneer = nu() + .7; } else spel.doe({ t: 'pak', i: S.wijst ?? kies(vrij) }); }
  };
}
