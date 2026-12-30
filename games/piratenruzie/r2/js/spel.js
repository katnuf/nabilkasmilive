// Ronde 2, Tong Verloren: beurten, klok, punten, schermen en de hostbediening.
import { Wereld, V3, tijd } from '../../basis/wereld.js?v=44';
import { TEAMS, begin, einde } from '../../basis/ploeg.js?v=44';
import { plaatjes } from '../../basis/plaatjes.js?v=44';
import * as G from '../../basis/geluid.js?v=44';
import { cameras } from '../../basis/camera.js?v=44';
import { Spelers } from '../../basis/spelers.js?v=44';
import { Toneel } from './film.js?v=44';
import { WOORDEN } from './woorden.js?v=44';
import { wek, extra, extraPauze } from './extra.js?v=44';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], el = (t, k = '', x) => { const e = document.createElement(t); if (k) e.className = k; if (x !== undefined) e.textContent = x; return e; };
const body = document.body, lagen = $('#lagen'), schud = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pot = { lees(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, zet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* geen opslag, dan niet */ } } };

/* ---------- instellingen ---------- */
const start = begin(), inst = { tijd: 60, wie: 0, namen: start.namen, ...pot.lees('tongverloren-inst', {}) };
const naam = i => globalThis.PIRATENRUZIE ? begin().namen[i] : (inst.namen[i] || '').trim() || `Speler ${i + 1}`;
function toonInst() { $('#uT').textContent = inst.tijd; $('#tMin').disabled = inst.tijd <= 10; $('#tPlus').disabled = inst.tijd >= 180; $('#wie').value = inst.wie; for (let i = 0; i < 4; i++) $('#naam' + i).value = inst.namen[i]; $('#uitlegWoorden').textContent = `Er zitten ${WOORDEN.length} woorden in de pot.`; }
const bewaar = () => { pot.zet('tongverloren-inst', inst); $('#uT').textContent = inst.tijd; $('#tMin').disabled = inst.tijd <= 10; $('#tPlus').disabled = inst.tijd >= 180; };
$('#tMin').onclick = () => { inst.tijd = Math.max(10, inst.tijd - 10); bewaar(); G.speel('tik'); }; $('#tPlus').onclick = () => { inst.tijd = Math.min(180, inst.tijd + 10); bewaar(); G.speel('tik'); };
$('#wie').onchange = e => { inst.wie = +e.target.value; bewaar(); }; for (let i = 0; i < 4; i++) $('#naam' + i).oninput = e => { inst.namen[i] = e.target.value; bewaar(); };
$('#begin_ form').onsubmit = e => e.preventDefault(); toonInst();

/* ---------- 3D ---------- */
const w = new Wereld($('#doek')); w.omgeving(); const P = plaatjes(w); $$('[data-pl]').forEach(i => i.src = P[i.dataset.pl]);
const MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><rect x="8.500" y="2" width="7" height="12" rx="3.500" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8.500 22h7"/><g class="streep"><path d="M2 2 22 22" stroke="#1d2150" stroke-width="7"/><path d="M2 2 22 22" stroke="#ff7d1a" stroke-width="3.600"/></g></svg>';
const borden = [0, 1].map(() => { const n = el('div', 'naam'), i = el('i'); i.innerHTML = MIC; n.append(i, el('b'), el('small')); lagen.append(n); return n; });
let ballonnen = [];
const ui = {
  ballon(tekst, waar, k = '') { const b = el('div', 'ballon ' + k, tekst); lagen.append(b); ballonnen.push({ b, waar }); plaatsBallon(ballonnen.at(-1)); },
  wis() { ballonnen.forEach(q => q.b.remove()); ballonnen = []; if (S.fase === 'film') lagen.querySelectorAll('.strip').forEach(q => q.remove()); },
  strip(tekst, plek, k = '') { if (!plek) lagen.querySelectorAll('.strip.los').forEach(q => q.remove()); const s = el('div', `strip ${k} ${plek ? '' : 'los'}`, tekst), p = plek && w.naarScherm(plek); s.style.left = p ? Math.min(w.w * .84, Math.max(w.w * .16, p.x)) + 'px' : '50%'; s.style.top = p ? p.y - w.h * .07 + 'px' : (kader.midden * 100 - 4) + '%'; const g = !p && wand.aan && wand.plek(); if (g) { s.style.left = g.x + 'px'; s.style.top = g.y + 'px'; } lagen.append(s); setTimeout(() => s.remove(), k.includes('tel') ? 850 : 1550); },
  titel(aan) { $('#rondetitel').classList.toggle('aan', aan); },
};
const plaatsBallon = q => { const p = w.naarScherm(q.waar()), h = q.b.offsetWidth / 2 + 12; q.b.style.left = Math.min(w.w - h, Math.max(h, p.x)) + 'px'; q.b.style.top = Math.max(q.b.offsetHeight + 30, p.y) + 'px'; };
/* tijdens het spel: de spelers groot in beeld, tussen het bord bovenin en de bediening onderin */
const wand = new Spelers($('#veld')); wand.ruimte = () => { const r = innerWidth > innerHeight ? Math.max(8, innerHeight * .014) : 8; return { boven: $('#stand').offsetHeight, onder: Math.max($('#onder').offsetHeight, r), links: r, rechts: r }; };
{ const ro = new ResizeObserver(() => wand.leg()); ro.observe($('#stand')); ro.observe($('#onder')); }
const T = new Toneel(w, ui); T.noten(start.stand);

/* ---------- de stand van het spel ---------- */
export const S = { fase: 'menu', volgorde: [0, 2, 1, 3], nr: 0, beurten: [[], [], [], []], woord: null, pot: [], gezien: [], rest: 60, zicht: 'maat', host: true, tel: 0, uitslag: null };
const speler = () => S.volgorde[S.nr], maat = () => speler() ^ 1, team = () => speler() >> 1;
const telSpeler = i => (S.beurten[S.volgorde.indexOf(i)] || []).filter(x => x.goed).length, telTeam = t => telSpeler(t * 2) + telSpeler(t * 2 + 1);
const zet = f => { S.fase = f; toon(); };
function vulPot() { let oud = pot.lees('tongverloren-woorden', []); if (!Array.isArray(oud)) oud = []; let a = WOORDEN.filter(x => !oud.includes(x)); if (a.length < 90) { oud = []; a = [...WOORDEN]; pot.zet('tongverloren-woorden', []); } S.pot = schud(a); S.gezien = []; }
function trek() { // nooit twee keer hetzelfde woord in één potje, en liefst ook niet in het potje daarna
  if (!S.pot.length) S.pot = schud(WOORDEN.filter(x => !S.gezien.includes(x))); S.woord = S.pot.pop() ?? null; if (S.woord) { if (!S.gezien.includes(S.woord)) S.gezien.push(S.woord); pot.zet('tongverloren-woorden', [...new Set([...pot.lees('tongverloren-woorden', []), S.woord])]); }
}

function nieuw(film) {
  G.start(); wek(); G.pauze(false); extraPauze(false); const b = inst.wie === 2 ? Math.floor(Math.random() * 2) : inst.wie; Object.assign(S, { volgorde: b ? [2, 0, 3, 1] : [0, 2, 1, 3], nr: 0, beurten: [[], [], [], []], woord: null, uitslag: null }); vulPot(); T.noten(begin().stand);
  T.bezig = null; T.speler = null; T.rustig(); if (film) { zet('film'); T.opening(() => klaarVoor(0)); } else { G.muziek('spel'); klaarVoor(0); }
}
function klaarVoor(nr) { S.nr = nr; S.rest = inst.tijd; S.woord = null; G.muziek('spel'); T.opkomst(speler()); zet('klaar'); beurtbord(`${naam(speler())} beeldt uit`, `${naam(maat())} raadt`); G.speel('beurt'); }
let bordKlok; function beurtbord(a, b) { const e = $('.beurt'); e.className = `beurt t${team()} aan`; e.querySelector('b').textContent = a; e.querySelector('span').textContent = b; clearTimeout(bordKlok); bordKlok = setTimeout(() => e.classList.remove('aan'), 2400); }
function aftellen() { $('.beurt').classList.remove('aan'); S.tel = 3.2; S.telN = 4; zet('tel'); }
function los() { trek(); S.rest = inst.tijd; T.speelt(speler(), true); zet('speel'); ui.strip('Mic uit!'); extra('af'); G.speel('los', .45); }
let vorige = 0;
function oordeel(goed) {
  if (S.fase !== 'speel' || !S.woord || performance.now() - vorige < 350) return; vorige = performance.now(); S.beurten[S.nr].push({ w: S.woord, goed });
  if (goed) { T.goed(speler()); G.speel('blij'); ui.strip('Goed!'); hop(team()); } else { T.pas(speler()); G.speel('fluit'); ui.strip('Pas', null, 'mis'); } trek(); toon(); if (!S.woord) tijdOm();
}
function herstel() { // laatste Goed of Pas terugdraaien
  if (S.fase !== 'speel' && S.fase !== 'pauze') return; const l = S.beurten[S.nr].pop(); if (!l) return; if (S.woord) S.pot.push(S.woord); S.woord = l.w; G.speel('klik'); toon();
}
function pauze(aan) { if (aan && S.fase === 'speel') { zet('pauze'); T.speelt(speler(), false); G.pauze(true); extraPauze(true); } else if (!aan && S.fase === 'pauze') { G.pauze(false); extraPauze(false); T.speelt(speler(), true); zet('speel'); } }
function tijdOm() { G.pauze(false); extraPauze(false); if (S.woord) S.beurten[S.nr].push({ w: S.woord, goed: false, laatste: true }); S.woord = null; S.rest = Math.max(0, S.rest); T.speelt(speler(), false); T.a[speler()].doe('juich', 1.6); T.a[maat()].doe('juich', 1.6); G.speel('tijd'); ui.strip('Tijd!'); zet('uit'); }
function verder() { if (S.nr < 3) klaarVoor(S.nr + 1); else afsluiten(); }
function afsluiten() {
  const sc = [telTeam(0), telTeam(1)], win = sc[0] === sc[1] ? null : sc[0] > sc[1] ? 0 : 1; S.uitslag = einde(2, win, sc); S.win = win; zet('slot'); G.muziek('feest'); T.slot(win, () => { zet('einde'); T.noten(S.uitslag.stand); });
}
function naarMenu() { T.bezig = null; T.speler = null; T.rustig(); T.opkomst(0, true); T.a[0].doe('rust'); ui.titel(false); $('.beurt').classList.remove('aan'); G.pauze(false); extraPauze(false); G.muziek(null); zet('menu'); }

/* ---------- tonen ---------- */
const hop = t => { const e = $$('#stand .aantal span')[t]; e.classList.remove('hop'); void e.offsetWidth; e.classList.add('hop'); };
const maatWoord = (e, t) => { e.textContent = t; e.style.setProperty('--n', Math.max(7, ...t.split(' ').map(x => x.length), t.length * .62)); };
function toon() {
  const f = S.fase, spel = ['klaar', 'tel', 'speel', 'pauze', 'uit'].includes(f); body.className = f === 'menu' ? 'start' : f === 'film' ? 'film' : f === 'einde' ? 'klaar' : spel ? 'hud' : ''; if (!S.host) body.classList.add('geenhost'); body.dataset.fase = f;
  const u = naam(speler()), m = naam(maat()), n = S.beurten[S.nr].filter(x => x.goed).length;
  $$('#stand .team').forEach((k, t) => { k.querySelector('.aantal span').textContent = telTeam(t); const ul = k.querySelector('ul'); ul.replaceChildren(...[0, 1].map(j => { const i = t * 2 + j, li = el('li', spel && i === speler() ? 'bezig' : ''), klaar = S.volgorde.indexOf(i) < S.nr || (i === speler() && f !== 'klaar'); li.append(el('span', '', naam(i)), el('b', '', klaar ? telSpeler(i) : '–')); return li; })); });
  const bord = $('#bord'), kop = bord.querySelector('header'), [kl, gr] = [bord.querySelector('p small'), bord.querySelector('p strong')], ziet = S.zicht === 'uit'; bord.className = `t${team()}`; kop.children[0].textContent = `${u} beeldt uit`; kop.children[1].textContent = `Beurt ${S.nr + 1} van 4`;
  if (f === 'klaar' || f === 'tel') { kl.textContent = ziet ? `Klaar, ${u}? Straks zie je hier je woord.` : `${m}, jij gaat raden.`; maatWoord(gr, 'Let op…'); }
  else if (f === 'pauze') { kl.textContent = 'De klok staat stil.'; maatWoord(gr, 'Pauze'); }
  else if (f === 'uit') { kl.textContent = `${u} en ${m}`; maatWoord(gr, `${n} geraden`); }
  else if (ziet) { kl.textContent = `Beeld dit uit voor ${m}`; maatWoord(gr, S.woord || ''); }
  else { bord.classList.add('geheim'); kl.textContent = `${m}, het woord is geheim.`; maatWoord(gr, 'Roep wat je ziet!'); }
  $('#zMaat').setAttribute('aria-pressed', !ziet); $('#zUit').setAttribute('aria-pressed', ziet); klok();
  // hostbediening
  const [a, b, c] = $('#hInhoud p').children, zie = (id, aan) => $(id).hidden = !aan; maatWoord(b, ''); c.textContent = '';
  zie('#hGoed', f === 'speel'); zie('#hPas', f === 'speel'); zie('#hTerug', f === 'speel' || f === 'pauze'); zie('#hPauze', f === 'speel'); zie('#hStop', f === 'pauze'); zie('#hHoofd', ['klaar', 'pauze', 'uit'].includes(f)); $('#hTerug').disabled = !S.beurten[S.nr].length;
  if (f === 'klaar') { a.textContent = 'Nu aan de beurt'; b.textContent = u; c.textContent = `Laat ${m} hier niet meekijken.`; knop('Start de klok'); }
  if (f === 'tel') { a.textContent = 'Zo meteen'; b.textContent = u; }
  if (f === 'speel') { a.textContent = `${u} beeldt uit`; maatWoord(b, S.woord || ''); }
  if (f === 'pauze') { a.textContent = 'Pauze, het woord was'; maatWoord(b, S.woord || ''); knop('Verder'); }
  if (f === 'uit') { a.textContent = `${u} en ${m}`; b.textContent = `${n} geraden`; c.textContent = 'Klopt er iets niet? Tik op een woord.'; knop(S.nr < 3 ? 'Volgende beurt' : 'Naar de uitslag'); }
  $('#hWoorden').replaceChildren(...(f === 'uit' ? S.beurten[S.nr].map(x => { const k = el('button'); k.type = 'button'; k.setAttribute('aria-pressed', x.goed); k.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${x.goed ? 'M4 13l5 5L20 6' : 'M6 6l12 12M18 6 6 18'}"/></svg>`; k.append(x.w + (x.laatste ? ' (laatste)' : '')); k.onclick = () => { x.goed = !x.goed; G.speel('klik'); hop(team()); toon(); }; return k; }) : []));
  if (f === 'einde') uitslag();
  borden.forEach((e, i) => { const wie = i ? maat() : speler(), stil = !i && ['speel', 'pauze'].includes(f); e.className = `naam t${team()} ${spel && f !== 'uit' ? 'aan' : ''} ${stil ? 'uit' : ''} ${f === 'speel' ? 'live' : ''}`; e.children[1].textContent = naam(wie); e.children[2].textContent = stil ? 'Mic uit' : 'Mic aan'; });
  // camera's: de uitbeelder staat extra groot in beeld (daar kijkt iedereen naar) en zijn mic gaat uit
  const wint = f === 'einde' && S.uitslag?.winnaar !== null ? S.uitslag.winnaar : null, live = f === 'speel' || f === 'pauze'; cameras.namen([0, 1, 2, 3].map(naam));
  if (spel) { const a = team() ? 0 : 2; wand.toon({ groot: [speler()], midden: ['host', maat()], klein: [a, a + 1], rol: { [speler()]: 'Beeldt uit', [maat()]: 'Raadt' } }); } else wand.weg();
  if (spel) cameras.rollen({ [speler()]: 'Beeldt uit', [maat()]: 'Raadt' }, f === 'uit' ? null : speler()); else cameras.rollen(wint === null ? {} : { [wint * 2]: 'Winnaar', [wint * 2 + 1]: 'Winnaar' });
  cameras.mic([0, 1, 2, 3].map(i => !(live && i === speler())));
  requestAnimationFrame(meet);
}
const knop = t => { const h = $('#hHoofd'); h.textContent = t; if (matchMedia('(hover:hover)').matches) h.append(el('kbd', '', 'spatie')); };
function klok() { const k = $('#bord .klok'), s = Math.ceil(S.rest - .001); k.style.setProperty('--r', Math.max(0, S.rest / inst.tijd)); k.firstElementChild.textContent = Math.max(0, s); k.classList.toggle('haast', S.fase === 'speel' && s <= 10); }
function uitslag() {
  const { winnaar: v, score, punten, stand } = S.uitslag, e = $('#einde section'), pp = e.querySelectorAll('.pp img'), wie = v === null ? [0, 2] : TEAMS[v].spelers; e.className = 't' + (v ?? 0); e.style.setProperty('--k2', v === null ? 'var(--geel)' : ''); if (v !== null) e.style.removeProperty('--k2'); wie.forEach((n, i) => pp[i].src = P['p' + n]);
  e.querySelector('h2').textContent = v === null ? 'Gelijkspel!' : `${TEAMS[v].naam} winnen!`; e.querySelector('p').textContent = v === null ? 'Allebei evenveel woorden. Iedereen krijgt zijn tong terug.' : `${naam(wie[0])} en ${naam(wie[1])} krijgen de tong terug.`;
  e.querySelector('dl').replaceChildren(...[0, 1].map(t => { const d = el('div', 't' + t), q = el('dd', 'punt'), rij = el('span'); d.append(el('dt', '', TEAMS[t].naam), el('dd', '', `${score[t]} ${score[t] === 1 ? 'woord' : 'woorden'}`), el('dd', '', TEAMS[t].spelers.map(i => `${naam(i)} ${telSpeler(i)}`).join(', '))); for (let i = 0; i < punten[t]; i++) { const m = el('img'); m.src = P.noot; m.alt = ''; m.style.animationDelay = .5 + i * .28 + t * .15 + 's'; rij.append(m); setTimeout(() => S.fase === 'einde' && G.speel('noot'), 500 + i * 280 + t * 150); } q.append(rij, `${punten[t]} ${punten[t] === 1 ? 'kokosnoot' : 'kokosnoten'}`); if (globalThis.PIRATENRUZIE) q.append(el('br'), `samen ${stand[t]}`); d.append(q); return d; }));
}

/* ---------- knoppen en toetsen ---------- */
const hoofd = () => ({ klaar: aftellen, pauze: () => pauze(false), uit: verder })[S.fase]?.();
const klik = (id, f) => $(id).onclick = e => { e.currentTarget.blur(); f(); };
klik('#start', () => nieuw(true)); klik('#direct', () => nieuw(false)); klik('#nogeens', () => nieuw(false)); klik('#metfilm', () => nieuw(true)); klik('#anders', naarMenu); klik('#stop', naarMenu); klik('#sla', () => T.stop());
klik('#hGoed', () => oordeel(true)); klik('#hPas', () => oordeel(false)); klik('#hTerug', herstel); klik('#hPauze', () => pauze(true)); klik('#hStop', tijdOm); klik('#hHoofd', hoofd);
const zetHost = a => { S.host = a; toon(); }, zetZicht = z => { S.zicht = z; toon(); }; klik('#hWeg', () => zetHost(false)); klik('#hAan', () => zetHost(true)); klik('#zMaat', () => zetZicht('maat')); klik('#zUit', () => zetZicht('uit'));
klik('#geluid', () => { G.start(); wek(); G.zet(!G.staat.aan); const g = $('#geluid'); g.textContent = G.staat.aan ? 'Geluid aan' : 'Geluid uit'; g.setAttribute('aria-pressed', G.staat.aan); });
for (const [id, t] of [['#hGoed', 'G'], ['#hPas', 'P'], ['#hTerug', 'Z'], ['#hWeg', 'H'], ['#hAan', 'H']]) $(id).append(el('kbd', '', t));
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT/.test(e.target.tagName) || !body.classList.contains('hud')) return; const k = e.key.toLowerCase(), doe = { g: () => oordeel(true), p: () => oordeel(false), z: herstel, h: () => zetHost(!S.host), ' ': () => S.fase === 'speel' ? pauze(true) : hoofd() }[k];
  if (doe && !(k === ' ' && e.target.closest('button'))) { e.preventDefault(); doe(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (S.fase === 'speel') pauze(true); else { G.pauze(true); extraPauze(true); } } else if (S.fase !== 'pauze') { G.pauze(false); extraPauze(false); } });

/* ---------- wat elke speler op zijn telefoon ziet ---------- */
globalThis.RONDE = {
  proef: T,
  doek: $('#doek'), begin: nieuw,
  get klaar() { return S.fase === 'einde'; }, get heel() { return ['film', 'slot', 'einde'].includes(S.fase); }, get lagen() { return S.fase === 'einde' ? '#einde section' : '#lagen .ballon,#lagen .strip,#rondetitel'; },
  scherm(n) {
    const f = S.fase; if (!['klaar', 'tel', 'speel', 'pauze', 'uit'].includes(f)) return f === 'film' ? { beeld: true, film: 'r2', kop: '' } : f === 'slot' ? { beeld: true, film: 'tong-' + (S.win === null ? 'g' : S.win ? 'b' : 'k'), kop: '' } : null;
    const u = speler(), m = maat(), klok = f === 'speel' ? { r: S.rest, van: inst.tijd } : undefined, team_ = n >> 1 === team();
    if (f === 'pauze') return { kop: 'Pauze', sub: 'De klok staat stil.' };
    if (f === 'uit') return { rol: 'Tijd!', kop: `${S.beurten[S.nr].filter(x => x.goed).length} geraden`, lijst: S.beurten[S.nr].map(x => ({ x: x.w, st: x.goed ? 'goed' : 'fout' })), sub: `${naam(u)} en ${naam(m)}` };
    if (n === u) return f === 'speel' ? { rol: 'Jij beeldt uit', aan: 1, kop: '', groot: S.woord || '', sub: `Zonder praten! ${naam(m)} raadt.`, klok, zelf: 1 } : { rol: 'Jij beeldt uit', aan: 1, kop: 'Zet je telefoon rechtop neer', sub: 'Zorg dat we je goed zien. Je microfoon gaat vanzelf uit.', zelf: 1 };
    if (n === m) return f === 'speel' ? { rol: 'Jij raadt', aan: 1, kop: 'Roep wat je ziet!', sub: '', klok } : { rol: 'Jij raadt', aan: 1, kop: `Let goed op ${naam(u)}`, sub: 'Roep zo veel mogelijk antwoorden.' };
    return { rol: 'Kijk mee', kop: `${naam(u)} beeldt uit`, sub: team_ ? '' : 'Niet voorzeggen!', klok };
  },
  doe() {},
};

/* ---------- beeld ---------- */
const kader = { midden: .5, ruimte: .5, breed: 8.4 };
function meet() { if (S.fase === 'film') return; // hoeveel plek is er tussen het bord bovenin en de bediening onderin?
  const H = $('#veld').clientHeight, hoog = innerWidth < innerHeight; if (S.fase === 'menu') Object.assign(kader, { midden: hoog ? .3 : .6, ruimte: hoog ? .3 : .42, breed: 8.4 });
  else if (S.fase === 'einde' || S.fase === 'slot') { const t = S.fase === 'einde' ? $('#einde section').getBoundingClientRect().top / H : .8; Object.assign(kader, { midden: (.04 + t) / 2, ruimte: Math.max(.24, t - .04), breed: hoog ? 7.4 : 8.4 }); }
  else { const boven = (hoog ? $('#bord') : $('#stand')).getBoundingClientRect(), b0 = (hoog ? boven.bottom : $('#bord').offsetTop + $('#bord').offsetHeight) / H, on = (S.host ? $('#host') : hoog ? $('#schermen') : null)?.getBoundingClientRect().top ?? H * .97, o0 = (hoog ? $('#schermen').getBoundingClientRect().top : on) / H; const v = Math.min(.5, Math.max(.05, b0)); Object.assign(kader, { midden: (v + o0) / 2 - .008, ruimte: Math.max(.2, o0 - v - .03), breed: hoog ? 7.3 : 8.4 }); }
}
function maatDoek() { const r = $('#veld').getBoundingClientRect(); w.maat(Math.max(2, r.width | 0), Math.max(2, r.height | 0)); meet(); w.teken(0); } new ResizeObserver(maatDoek).observe($('#veld')); addEventListener('resize', meet);

export function stap(dt, echt = dt) { // één stukje tijd: spel en klok (dt voor het beeld, echt voor de klok)
  tijd.nu += dt;
  if (S.fase === 'tel') { S.tel -= echt; const n = Math.ceil(S.tel / 3.2 * 4) - 1; if (n < S.telN) { S.telN = n; if (n > 0) { ui.strip(String(n), null, 'tel'); G.speel('tel'); } } if (S.tel <= .8 && S.fase === 'tel') los(); }
  else if (S.fase === 'speel') { const oud = Math.ceil(S.rest); S.rest -= echt; const nu = Math.ceil(S.rest); if (nu < oud && nu <= 10 && nu > 0) G.speel('tik'); if (S.rest <= 0) tijdOm(); else klok(); }
  T.update(dt, kader);
}
let v = performance.now();
function lus(n) {
  const e = Math.min(1, (n - v) / 1000), dt = Math.min(.05, e); v = n; if (S.fase !== 'pauze') stap(dt, e); if (!wand.aan) w.teken(S.fase === 'pauze' ? 0 : dt); if (S.fase === 'film' || S.fase === 'slot') ballonnen.forEach(plaatsBallon);
  if (body.classList.contains('hud') && !wand.aan) borden.forEach((b, i) => { const m = T.a[i ? maat() : speler()], p = w.naarScherm(V3(i ? 1.85 : -1.75, .86, 6.2)); b.style.left = p.x + (i ? 0 : 12) + 'px'; b.style.top = p.y + 'px'; b.classList.toggle('aan', !m.baan && S.fase !== 'uit'); });
  requestAnimationFrame(lus);
}

/* na een update van de pagina gaat een lopend potje verder waar het was (op pauze) */
function open(d) {
  if (d?.volgorde && ['klaar', 'tel', 'speel', 'pauze', 'uit'].includes(d.fase)) { Object.assign(S, d); T.rustig(); T.opkomst(speler(), true); zet(d.fase === 'tel' ? 'klaar' : d.fase === 'speel' ? 'pauze' : d.fase); } else naarMenu();
  maatDoek(); body.classList.remove('laadt'); requestAnimationFrame(lus);
}
const hot = window.claude?.hot; hot?.snapshot?.(() => S.fase === 'menu' || S.fase === 'film' ? null : JSON.parse(JSON.stringify(S))); hot?.ready ? hot.ready(open) : open(hot?.data);
