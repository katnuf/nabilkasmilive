// Ronde 4, Het verboden woord: scherm, geluid en het verloop. Spelregels staan in ronde.js, de kaarten in kaarten.js.
import { Toneel } from './toneel.js?v=44';
import { film } from './film.js?v=44';
import { Ronde } from './ronde.js?v=44';
import { maakHost, UITSLAG } from './host.js?v=44';
import { WOORDEN } from './kaarten.js?v=44';
import { begin, einde, TEAMS } from '../../basis/ploeg.js?v=44';
import { cameras } from '../../basis/camera.js?v=44';
import { Spelers } from '../../basis/spelers.js?v=44';
import * as geluid from '../../basis/geluid.js?v=44';
import { V3 } from '../../basis/wereld.js?v=44';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], B = document.body, speel = geluid.speel;
const el = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; if (x !== undefined) e.textContent = x; return e; };
const kies = a => a[Math.floor(Math.random() * a.length)];

/* ---------- instellingen ---------- */
const start = begin(), vast = !!globalThis.PIRATENRUZIE, STANDAARD = { namen: start.namen, tijd: 30, beurten: 1, afdrukken: 1, begint: 0 };
let inst = { ...STANDAARD, namen: [...STANDAARD.namen] };
try { const o = JSON.parse(localStorage.getItem('piratenruzie-r4c') || 'null') || (({ beurten, ...rest }) => rest)(JSON.parse(localStorage.getItem('piratenruzie-r4b') || '{}')); inst = { ...inst, ...o, namen: vast ? start.namen : inst.namen.map((n, i) => o.namen?.[i] || n) }; } catch {}
const bewaar = () => { try { localStorage.setItem('piratenruzie-r4c', JSON.stringify(inst)); } catch {} };
function toonInst() { inst.namen.forEach((n, i) => { $('#naam' + i).value = n === STANDAARD.namen[i] ? '' : n; $('#naam' + i).placeholder = STANDAARD.namen[i]; }); $('#uTijd').textContent = inst.tijd + ' s'; for (const k of ['beurten', 'afdrukken', 'begint']) $('#' + k).value = inst[k]; cameras.namen(inst.namen); }
for (let i = 0; i < 4; i++) $('#naam' + i).oninput = e => { inst.namen[i] = e.target.value.trim() || STANDAARD.namen[i]; cameras.namen(inst.namen); bewaar(); };
for (const k of ['beurten', 'afdrukken', 'begint']) $('#' + k).onchange = e => { inst[k] = +e.target.value; bewaar(); };
$$('[data-tijd]').forEach(b => b.onclick = () => { inst.tijd = Math.min(180, Math.max(10, inst.tijd + +b.dataset.tijd)); toonInst(); bewaar(); });
$('#herstel').onclick = () => { inst = { ...STANDAARD, namen: [...STANDAARD.namen] }; toonInst(); bewaar(); };
const naam = p => inst.namen[p];

/* ---------- beeld ---------- */
const T = new Toneel($('#doek')); $$('[data-pl]').forEach(i => i.src = T.plaatjes[i.dataset.pl]);
/* tijdens het spel: de spelers groot in beeld, op de plek waar anders de boot staat */
const wand = new Spelers($('#scherm')); wand.ruimte = () => { const s = $('#scherm').getBoundingClientRect(), r = $('#vak').getBoundingClientRect(); return { boven: r.top - s.top, onder: s.bottom - r.bottom, links: r.left - s.left, rechts: s.right - r.right }; }; new ResizeObserver(() => wand.leg()).observe($('#vak'));
let ronde = null, rol = null, fase = 'menu', gebruikt = [], ballonnen = [], zicht = 'kaart';
function meet() {
  const s = $('#scherm').getBoundingClientRect(); let v = { x: 0, y: 0, w: s.width, h: s.height }; if (!s.width) return;
  if (fase === 'menu') { const m = $('#menu').getBoundingClientRect(), l = $('#links').getBoundingClientRect(); v = m.width > m.height ? { x: s.width * .34, y: s.height * .1, w: s.width * .34, h: s.height * .85 } : { x: 0, y: l.top + $('#links h1').offsetHeight, w: s.width, h: $('#links ul').offsetTop - $('#links h1').offsetTop - $('#links h1').offsetHeight }; }
  else if (fase === 'uit') { const e = $('#einde').getBoundingClientRect(); v = { x: s.width * .1, y: 6, w: s.width * .8, h: Math.max(120, e.top - s.top - 12) }; }
  else if (fase !== 'film') { const r = $('#vak').getBoundingClientRect(); v = { x: r.left - s.left, y: r.top - s.top, w: Math.max(40, r.width), h: Math.max(40, r.height) }; }
  $('#scherm').style.setProperty('--bx', v.x + v.w / 2 + 'px'); T.maat(Math.round(s.width), Math.round(s.height), v); T.vakR = v;
}
new ResizeObserver(meet).observe($('#scherm')); new ResizeObserver(() => ronde && meet()).observe($('#vak'));
function strip(tekst, mis, hoog = .2) { $$('.strip').forEach(e => e.remove()); const e = el('div', 'strip' + (mis ? ' mis' : ''), tekst), v = T.vakR; e.style.left = v.x + v.w / 2 + 'px'; e.style.top = v.y + v.h * hoog + 'px'; const g = wand.aan && wand.plek(); if (g) { e.style.left = g.x + 'px'; e.style.top = g.y + 'px'; } $('#scherm').append(e); setTimeout(() => e.remove(), 1500); }
function ballon(tekst, wie, duur, soort = '') { if (tekst === null) { ballonnen.forEach(b => b.e.remove()); ballonnen = []; return; } if (wand.aan) return; ballonnen = ballonnen.filter(b => b.wie !== wie || (b.e.remove(), false)); const e = el('div', 'ballon ' + soort + (wie === 'o' ? ' octo' : ''), tekst); $('#scherm').append(e); ballonnen.push({ e, wie, t: duur }); }
function legBallonnen(dt) {
  const W = T.fw; ballonnen = ballonnen.filter(b => {
    if ((b.t -= dt) <= 0) { b.e.remove(); return false; } const p = b.wie === 'o' ? T.naarScherm(T.octo.kop.localToWorld(V3(0, 1.75, 0))) : T.mondVan(b.wie), w = b.e.offsetWidth, h = b.e.offsetHeight, x = Math.min(W - w - 10, Math.max(10, p.x - w / 2)), y = Math.max(10, p.y - h - 14);
    b.e.style.translate = `${x}px ${y}px`; return true;
  });
}

/* ---------- het verloop ---------- */
const host = maakHost($('#host'), stuur);
function stuur(wat, x) { if (ronde && !(wat === 'afdruk' && !inst.afdrukken)) { ronde.doe(wat, x); teken(); } }
function zetFase(f) { fase = f; B.dataset.fase = f; }

function speelFilm() { stopFilm(); wand.weg(); zetFase('film'); B.classList.add('film'); meet(); rol = film(T, { ballon, titel: a => $('#rondetitel').classList.toggle('aan', a) }, () => { rol = null; B.classList.remove('film'); zetFase('klaar'); nieuw(); }); }
function stopFilm() { const r = rol; rol = null; if (r) { ballon(null); $('#rondetitel').classList.remove('aan'); B.classList.remove('film'); T.kijkNaar = null; } }
function nieuw(oud) {
  geluid.muziek('spel'); ballon(null); T.los(); ronde = new Ronde({ tijd: inst.tijd, beurten: inst.beurten, begint: inst.begint, gebruikt }, gebeurt, oud); $('#beurt').classList.remove('aan');
  T.beurt(ronde.speler, true); T.octo.hoog = 1; if (!oud) gebeurt('klaar'); teken();
}
let bordT;
function gebeurt(wat, x) {
  const r = ronde; if (!r) return; const p = r.speler;
  switch (wat) {
    case 'klaar': T.beurt(p); { const b = $('#beurt'); b.className = 'beurt t' + r.team; b.children[0].textContent = TEAMS[r.team].naam; b.children[1].textContent = `${naam(p)} legt uit, ${naam(r.maatje)} raadt`; clearTimeout(bordT); requestAnimationFrame(() => b.classList.add('aan')); bordT = setTimeout(() => b.classList.remove('aan'), 2600); } speel('beurt'); break;
    case 'tel': $('#beurt').classList.remove('aan'); speel('tel'); if (r.s.wacht > 2600) T.let_op(true); break;
    case 'kaart': ballon(null); if (x === 'tel') speel('los'); else T.los(); T.let_op(true); break;
    case 'goed': speel('blij'); if (r.s.fase === 'speel') { strip(r.kaart.every(w => w.st === 'goed') ? 'Alle vijf!' : 'Goed!'); T.goed(); } hop(r.team); break;
    case 'terug': speel('klik'); hop(r.team); break;
    case 'fout': speel('afdruk'); strip(kies(['Betrapt!', 'Mond dicht!', 'Oeps!', 'Klap!']), true, .9); ballon('Mmmpf!', p, 60, 'mmpf'); T.klap(); break;
    case 'gezegd': speel('bonk'); break;
    case 'vals': ballon(null); T.los(); T.let_op(true); speel('klik'); strip('Ga door!'); break;
    case 'pauze': speel('klik'); T.praat = x || r.s.fase !== 'speel' ? null : T.man(p); break;
    case 'seconde': if (x <= 10 && x > 0) speel('tik'); break;
    case 'op': ballon(null); speel(x ? 'toeter' : 'tijd'); T.los(); T.let_op(false); T.man(p).doe('dans', 1.6); T.man(r.maatje).doe('dans', 1.6); if (x) { const q = T.plek(r.team, V3(.4, 4.6, .8)); T.w.feest(q.x, q.y, q.z, 60); } break;
    case 'uit': klaar(); break;
  }
}
function hop(t) { const e = $$('.woorden')[t]; e.classList.remove('hop'); void e.offsetWidth; e.classList.add('hop'); }

function klaar() {
  const w = ronde.winnaar, uit = einde(4, w, ronde.score); gebruikt = [...new Set([...gebruikt, ...ronde.gebruikt()])]; if (gebruikt.length > WOORDEN.length * .6) gebruikt = ronde.gebruikt();
  toonEinde(uit); zetFase('uit'); meet(); T.uit(w, uit.stand); geluid.muziek('feest'); uit.punten.forEach((n, t) => { for (let i = 0; i < n; i++) speel('noot', .6 + i * .22 + t * .8); });
}
function toonEinde(uit) {
  const w = uit.winnaar, e = $('#einde'), eerder = uit.stand.map((x, i) => x - uit.punten[i]); e.className = w === null ? 'gelijk' : 't' + w; const duo = w === null ? [0, 2] : TEAMS[w].spelers;
  $$('#einde .pp img').forEach((m, i) => m.src = T.plaatjes['p' + duo[i]]); $('#einde h2').textContent = w === null ? 'Gelijkspel!' : `${TEAMS[w].naam} winnen!`; $('#einde .kop p').textContent = w === null ? 'Beide teams raadden evenveel woorden.' : TEAMS[w].spelers.map(naam).join(' en ');
  $('#einde dl').replaceChildren(...TEAMS.map((t, i) => { const d = el('div', 't' + i), n = el('dd', 'nootjes'); for (let k = 0; k < uit.punten[i]; k++) { const m = el('img'); m.src = T.plaatjes.noot; m.alt = ''; m.style.animationDelay = .6 + k * .22 + i * .8 + 's'; n.append(m); } d.append(el('dt', '', t.kort), el('dd', '', `${uit.score[i]} ${uit.score[i] === 1 ? 'woord' : 'woorden'} geraden`), n, el('dd', '', `${uit.punten[i]} ${uit.punten[i] === 1 ? 'kokosnoot' : 'kokosnoten'} erbij${eerder[i] ? `, samen ${uit.stand[i]}` : ''}`)); return d; }));
}

/* ---------- alles tekenen wat bij de stand hoort ---------- */
const rijen = Array.from({ length: 5 }, (_, i) => { const li = el('li'), b = el('button', 'open'); b.append(el('span', 'uit open'), el('strong')); b.onclick = () => stuur('woord', i); li.append(b); $('#kaart ol').append(li); return b; });
let kaartNr = null;
function legKaart() {
  const s = ronde.s, dicht = !['speel', 'reactie'].includes(s.fase), nr = dicht ? null : s.beurt; $('#kaart header small').textContent = s.kies ? 'Welk woord werd gezegd? Tik het aan.' : 'Leg uit, en tik aan wat geraden is'; $('#kaart').classList.toggle('kies', s.kies);
  rijen.forEach((b, i) => { const w = ronde.kaart[i]; if (nr !== kaartNr) { const t = dicht ? '' : w.woord; b.children[1].textContent = t; b.children[1].style.setProperty('--maat', Math.min(5.7, 82 / Math.max(1, t.length)).toFixed(2)); } b.className = w.st + (s.fase === 'reactie' && w.net ? ' net' : ''); b.children[0].className = 'uit ' + w.st; b.disabled = s.fase === 'reactie' && (!s.kies || w.st !== 'open'); });
  if (nr !== kaartNr && nr !== null) { const k = $('#kaart'); k.classList.remove('nieuw'); void k.offsetWidth; k.classList.add('nieuw'); } kaartNr = nr;
}
let vorigTel = '';
function teken() {
  if (!ronde || fase === 'film' || fase === 'menu') return; const r = ronde, s = r.s, p = r.speler, m = r.maatje, t = r.team, uit = s.fase === 'uit', veranderd = fase !== s.fase, score = r.score;
  if (!uit) zetFase(s.fase); B.classList.toggle('pauze', s.pauze && ['tel', 'speel', 'reactie'].includes(s.fase)); B.classList.toggle('maatje', zicht === 'maatje'); B.classList.toggle('van1', t === 1); B.classList.toggle('stilknop', !inst.afdrukken);
  $$('.woorden').forEach((e, i) => { e.textContent = score[i]; }); $$('.team .lbl').forEach((e, i) => e.textContent = score[i] === 1 ? 'woord' : 'woorden'); $$('.team .wie').forEach((e, i) => e.textContent = TEAMS[i].spelers.map(naam).join(' en '));
  if (uit) { wand.weg(); cameras.hoogte(); cameras.rollen(r.winnaar === null ? {} : Object.fromEntries(TEAMS[r.winnaar].spelers.map(q => [q, 'Winnaar']))); }
  else { const af = inst.afdrukken ? 'Drukt af' : ''; wand.toon({ groot: [p], midden: ['host', m], klein: TEAMS[1 - t].spelers, rol: { [p]: 'Legt uit', [m]: 'Raadt', [TEAMS[1 - t].spelers[0]]: af, [TEAMS[1 - t].spelers[1]]: af } }); [0, 1, 2, 3].forEach(q => wand.v[q].classList.toggle('klap', q === p && s.fase === 'reactie')); } // afgedrukt: de tentakel slaat voor de mond van de speler zelf
  const teg = TEAMS[1 - t].spelers; $('#beeld').className = 't' + t; $('#kaart').classList.remove('t0', 't1'); $('#kaart').classList.add('t' + t); $('#afdruk').className = 't' + (1 - t); $('#afdruk b').textContent = s.fase === 'reactie' ? 'Afgedrukt!' : 'Afdrukken!'; $('#afdruk small').textContent = s.kies ? 'Welk woord werd gezegd?' : teg.map(naam).join(' en ');
  if (s.fase === 'klaar') { const k = $('#klaar'), li = k.querySelectorAll('li'), im = k.querySelectorAll('img'); k.className = 'blad t' + t; k.querySelector('small').textContent = `Beurt ${s.beurt + 1} van ${s.volgorde.length}`; k.querySelector('strong').textContent = TEAMS[t].naam; [p, m, ...teg].forEach((q, i) => { im[i].src = T.plaatjes['p' + q]; im[i].className = 't' + (q >> 1); }); li[0].querySelector('b').textContent = `${naam(p)} legt uit`; li[1].querySelector('b').textContent = `${naam(m)} raadt`; li[2].hidden = !inst.afdrukken; li[2].querySelector('b').textContent = `${teg.map(naam).join(' en ')} drukken af`; }
  if (s.fase === 'op') { const o = $('#op'), n = r.kaart.filter(x => x.st === 'goed').length; o.className = 'blad t' + t; o.querySelector('small').textContent = n === 5 ? 'Alle vijf goed!' : s.over > 0 ? 'Alle woorden gehad' : 'Tijd!'; o.querySelector('strong').textContent = `${naam(p)} en ${naam(m)}: ${n} van de 5`; o.querySelector('ol').replaceChildren(...r.kaart.map(x => { const li = el('li'), sp = el('span', '', x.woord); sp.append(el('small', '', UITSLAG[x.st])); li.append(el('i', 'uit ' + x.st), sp); return li; })); $('#verder').textContent = r.laatste ? 'Naar de uitslag' : 'Volgende beurt'; }
  const d = $('#dicht'), db = d.children[0], n = Math.min(3, Math.ceil(s.wacht / 900)), al = r.kaart.filter(x => x.st === 'goed').length, tekst = s.pauze ? 'Pauze' : s.fase === 'tel' ? String(n) : s.fase === 'reactie' ? 'Oeps!' : `${al} van 5`; d.className = 'blad t' + t;
  if (tekst + s.fase !== vorigTel) { vorigTel = tekst + s.fase; db.textContent = tekst; db.className = tekst.length > 1 ? 'tekst' : ''; void db.offsetWidth; db.classList.add('tik'); }
  d.children[1].textContent = s.pauze ? 'De woorden zijn even weg en de klok staat stil.' : s.fase === 'tel' ? `${naam(m)}, niet op de woorden kijken!` : s.fase === 'reactie' ? 'Er is afgedrukt. Dat woord telt niet meer.' : `${naam(m)}, jij raadt! Luister goed naar ${naam(p)} en roep maar raak.`;
  legKaart(); host(r); klok(); if (veranderd || meetNog) { meetNog = false; meet(); }
}
let meetNog = false;
function klok() { const s = ronde.s, n = Math.ceil(s.over / 1000), e = $('#tijd'); e.children[0].style.setProperty('--r', s.over / (inst.tijd * 1000)); if (e.children[1].textContent !== String(n)) e.children[1].textContent = n; e.classList.toggle('krap', s.fase === 'speel' && !s.pauze && n <= 10); }

/* ---------- knoppen ---------- */
const ga = metFilm => { geluid.start(); $('#menu').scrollTop = 0; document.activeElement?.blur(); metFilm ? speelFilm() : (zetFase('klaar'), nieuw()); };
$('#mStart').onclick = () => ga(true); $('#mDirect').onclick = () => ga(false); $('#nogeens').onclick = () => ga(false); $('#metfilm').onclick = () => ga(true); $('#sla').onclick = () => { const r = rol; if (r) r.stop(); };
function naarMenu() { stopFilm(); wand.weg(); cameras.rollen({}); cameras.hoogte(); ballon(null); ronde = null; geluid.muziek(null); B.classList.remove('pauze', 'van1'); zetFase('menu'); T.menu(); T.octo.hoog = 1; meet(); T.c = null; }
$('#anders').onclick = $('#stop').onclick = naarMenu;
$('#start').onclick = () => stuur('start'); $('#verder').onclick = () => stuur('verder'); $('#verderpauze').onclick = () => stuur('pauze');
$('#afdruk').onpointerdown = e => { if (e.button) return; e.preventDefault(); stuur('afdruk'); }; $('#afdruk').onclick = e => { if (e.detail === 0) stuur('afdruk'); };
$$('[data-zicht]').forEach(b => b.onclick = () => { zicht = b.dataset.zicht; $$('[data-zicht]').forEach(x => x.setAttribute('aria-pressed', x === b)); teken(); meet(); });
function zetHost(aan) { B.classList.toggle('hostweg', !aan); $('#hostknop').setAttribute('aria-pressed', aan); $('#hostknop .lang').textContent = aan ? 'Host verbergen' : 'Host tonen'; meet(); }
$('#hostknop').onclick = () => zetHost(B.classList.contains('hostweg'));
$('#geluid').onclick = () => { const k = $('#geluid'); geluid.start(); geluid.zet(!geluid.staat.aan); k.firstChild.textContent = geluid.staat.aan ? 'Geluid aan' : 'Geluid uit'; k.setAttribute('aria-pressed', geluid.staat.aan); };
// Toetsen: 1 t/m 5 = dat woord is goed, spatie = afdrukken, Z = foute afdruk, Esc = pauze. Spatie drukt nooit per ongeluk nog een keer op de laatst aangeklikte knop.
const TOETS = { ' ': 'afdruk', z: 'vals', Escape: 'pauze' };
addEventListener('keydown', e => { const nr = '12345'.indexOf(e.key), w = nr >= 0 && e.key.length === 1 ? 'woord' : TOETS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (!w || !ronde || e.ctrlKey || e.metaKey || e.altKey || ['menu', 'film', 'uit'].includes(fase)) return; if (e.key === ' ' && !['speel', 'reactie', 'tel'].includes(fase)) return; e.preventDefault(); if (!e.repeat) stuur(w, nr); });
addEventListener('keyup', e => { if (e.key === ' ' && ['speel', 'reactie', 'tel'].includes(fase)) e.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && ronde && ['tel', 'speel', 'reactie'].includes(ronde.s.fase) && !ronde.s.pauze) stuur('pauze'); geluid.pauze(document.hidden); });

/* ---------- lus ---------- */
let v = performance.now();
// echt = verstreken tijd voor de klok, dt = begrensde tijd voor het beeld: op een trage telefoon loopt de klok dus gewoon goed
export function stap(dt, beeld = true, echt = dt) {
  if (rol) rol.update(dt); if (ronde && ['klaar', 'tel', 'speel', 'reactie', 'op'].includes(ronde.s.fase)) { const f = ronde.s.fase, w = Math.ceil(ronde.s.wacht / 900); ronde.tik(echt * 1000); if (ronde.s.fase !== f || Math.ceil(ronde.s.wacht / 900) !== w) teken(); else klok(); }
  if (beeld) { T.update(dt, !wand.aan); legBallonnen(dt); }
}
function lus(n) { const e = Math.min(1, (n - v) / 1000); v = n; if (!globalThis.HANDMATIG) stap(Math.min(.1, e), true, e); requestAnimationFrame(lus); }

/* ---------- opstarten, en verdergaan als de pagina net is bijgewerkt ---------- */
function op(d = {}) {
  if (d.inst) inst = d.inst; toonInst(); if (d.zicht === 'maatje') $('[data-zicht=maatje]').click(); if (d.host === false) zetHost(false); gebruikt = d.gebruikt || [];
  zetFase('menu'); meet(); if (d.ronde?.v === 2 && d.ronde.fase !== 'uit') { if (['tel', 'speel', 'reactie'].includes(d.ronde.fase)) d.ronde.pauze = true; zetFase('klaar'); nieuw(d.ronde); if (d.ronde.fase !== 'klaar') T.let_op(d.ronde.fase !== 'op'); }
  T.octo.hoog = 1; stap(.016); B.classList.remove('laadt'); requestAnimationFrame(lus);
}
const hot = globalThis.claude?.hot; hot?.snapshot?.(() => ({ inst, zicht, host: !B.classList.contains('hostweg'), gebruikt, ronde: ronde ? ronde.s : null }));
if (hot?.ready) hot.ready(op); else op(hot?.data ?? {});
/* ---------- wat elke speler op zijn telefoon ziet, en wat hij daar doet ---------- */
globalThis.RONDE = {
  doek: $('#doek'), begin(film) { STANDAARD.namen = begin().namen; inst.namen = [...STANDAARD.namen]; toonInst(); ga(film); }, get klap() { return ronde && ronde.s.fase === 'reactie' && fase !== 'film' ? ronde.speler : null; },
  get klaar() { return fase === 'uit'; }, get heel() { return fase === 'film' || fase === 'uit'; }, get lagen() { return fase === 'uit' ? '#einde' : '#scherm>.ballon,#scherm>.strip,#rondetitel'; },
  scherm(n) {
    if (fase === 'film') return { beeld: true, film: 'r4', kop: '' }; if (!ronde || ['menu', 'uit'].includes(fase)) return null; const r = ronde, s = r.s, p = r.speler, m = r.maatje, wij = n >> 1 === r.team;
    if (s.pauze) return { kop: 'Pauze', sub: 'De klok staat stil.' }; const klok = s.fase === 'speel' ? { r: s.over / 1000, van: inst.tijd } : undefined, lijst = r.kaart.map((w, k) => ({ x: w.woord, st: w.st, k }));
    const rol = n === p ? 'Jij legt uit' : n === m ? 'Jij raadt' : 'Let goed op', aan = 1;
    if (s.fase === 'klaar') return { rol, aan, kop: n === p ? 'Zeg nooit het woord zelf!' : n === m ? `${naam(p)} legt 5 woorden uit` : `Zegt ${naam(p)} het woord zelf?`, sub: n === p ? `${naam(m)} raadt.` : n === m ? 'Roep maar raak.' : inst.afdrukken ? 'Druk dan meteen af!' : '' };
    if (s.fase === 'tel') return { rol, aan, kop: 'Klaar?', sub: n === m ? 'Luister en roep maar raak' : 'De woorden komen eraan' };
    if (s.fase === 'op') return { rol: 'Tijd!', kop: `${r.kaart.filter(w => w.st === 'goed').length} van de 5`, lijst: lijst.map(({ x, st }) => ({ x, st })), sub: `${naam(p)} en ${naam(m)}` };
    if (n === m) return s.fase === 'reactie' ? { rol, aan, kop: 'Afgedrukt!', sub: 'Dat woord telt niet meer.' } : { rol, aan, kop: 'Roep maar raak!', sub: '', klok };
    if (n === p) return { rol, aan, kop: s.fase === 'reactie' ? 'Afgedrukt! Mond dicht!' : '', lijst: lijst.map(l => ({ ...l, k: s.fase === 'speel' ? 'woord' : undefined, v: l.k })), sub: s.fase === 'speel' ? `Tik op een woord als ${naam(m)} het raadt` : '', klok };
    return { rol, aan, kop: s.fase === 'reactie' ? 'Afgedrukt!' : `Zegt ${naam(p)} het woord zelf?`, lijst: lijst.map(({ x, st }) => ({ x, st })), knop: inst.afdrukken ? [{ k: 'afdruk', x: 'Afdrukken!', kl: 'alarm', uit: s.fase !== 'speel' }] : undefined, klok };
  },
  doe(n, wat, x) { if (!ronde) return; if (wat === 'woord' && n === ronde.speler && ronde.s.fase === 'speel') stuur('woord', x | 0); if (wat === 'afdruk' && n >> 1 !== ronde.team) stuur('afdruk'); },
};
globalThis.PROEF = { T, stap, stuur, get ronde() { return ronde; }, get fase() { return fase; } };
