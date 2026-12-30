// Ronde 5, Aura farm: opbieden, "Bewijs het!" en waarmaken.
import { Wereld, V3, tijd, klem, rnd } from '../../basis/wereld.js?v=44';
import { VrijDek } from '../../basis/dek.js?v=44';
import { plaatjes } from '../../basis/plaatjes.js?v=44';
import { TEAMS, begin, einde } from '../../basis/ploeg.js?v=44';
import { speel, muziek, start as startGeluid, zet as zetGeluid, pauze as pauzeGeluid, staat as geluid } from '../../basis/geluid.js?v=44';
import { Gloed, Vluchter, niveau } from './aura.js?v=44';
import { Reuzengolf } from './golfslag.js?v=44';
import { Camera } from './camera.js?v=44';
import { maakFilm } from './film.js?v=44';
import { maakHost } from './host.js?v=44';
import { cameras } from '../../basis/camera.js?v=44';
import { Spelers } from '../../basis/spelers.js?v=44';
import { startExtra, pauzeExtra, extra } from './geluid-extra.js?v=44';
import { ONDERWERPEN } from './onderwerpen.js?v=44';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], body = document.body.classList;
const MAX = 50, NATIJD = 1.6;       // hoogste bod, en hoe lang de host na de klok nog "goed" kan geven (het laatste woord viel nog net op tijd)

/* ---------- instellingen ---------- */
const STANDAARD = { aantal: 3, tijd: 30, wie: 'loten', namen: begin().namen, host: true }, GRENS = { aantal: [1, 9], tijd: [10, 90] };
let inst = { ...STANDAARD, namen: [...STANDAARD.namen] };
try { const o = JSON.parse(localStorage.getItem('piratenruzie-r5') || '{}'); for (const k of ['aantal', 'tijd']) if (Number.isFinite(o[k])) inst[k] = klem(o[k], ...GRENS[k]); if (['loten', '0', '1'].includes(o.wie)) inst.wie = o.wie; if (typeof o.host === 'boolean') inst.host = o.host; if (Array.isArray(o.namen) && !globalThis.PIRATENRUZIE) inst.namen = inst.namen.map((n, i) => String(o.namen[i] || n).slice(0, 16)); } catch { /* geen opslag: standaard */ }
const bewaar = () => { try { localStorage.setItem('piratenruzie-r5', JSON.stringify(inst)); } catch { /* geen opslag */ } };

/* ---------- wereld ---------- */
const w = new Wereld($('#doek')), boten = [new VrijDek(w, 'k', 1, 0), new VrijDek(w, 'b', -1, 1)];
[w.eilS, w.palm, w.kist].forEach(m => m.visible = false); w.land[2].z = 0;      // het eilandje tussen de boten moet plaatsmaken
const opstellen = () => boten.forEach((b, i) => { b.x0 = i ? 6.1 : -6.1; b.x = b.x0; b.draai = i ? .2 : -.2; b.rolx = 0; });
opstellen(); w.omgeving(); const P = plaatjes(w);
const gloed = boten.map((b, i) => new Gloed(w, b, i)), vlucht = new Vluchter(w), golfslag = new Reuzengolf(w), camera = new Camera(w);
$$('[data-pl]').forEach(i => i.src = P[i.dataset.pl]);
{ const p = []; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, r = i % 2 ? 80 : 97; p.push((Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1)); } $('#bod path').setAttribute('d', 'M' + p.join('L') + 'Z'); }

/* ---------- tijdens het spel: de spelers groot in beeld, tussen het onderwerp en de knoppen ---------- */
const wand = new Spelers($('#toneel')); wand.ruimte = () => { const h = $('#toneel').clientHeight, r = innerWidth > innerHeight ? Math.max(8, h * .014) : 8, o = $('#onderwerp'), b = o.classList.contains('groots') ? wand.kop || 0 : wand.kop = o.offsetTop + o.offsetHeight; return { boven: Math.max($('#stand').offsetHeight, b) + r * .6, onder: Math.max($('#bieden').offsetHeight, $('#melding').offsetHeight) + r * 2.4, links: r, rechts: r }; };
const plekken = () => { wand.leg(); const p = wand.aan && wand.plek(); if (p) { $('#toneel').style.setProperty('--px', p.x + 'px'); $('#toneel').style.setProperty('--py', p.y + 'px'); } }; { const ro = new ResizeObserver(plekken); ['#stand', '#onderwerp', '#bieden', '#melding', '#toneel'].forEach(q => ro.observe($(q))); }

/* ---------- shots: waar kijkt de camera ---------- */
const staand = () => w.cam.aspect < 1, duoPunt = (i, y) => { const m = gloed[i].midden(); return [m.x, 1.15 + y, m.z]; };
const SHOT = {
  menu: () => ({ op: [0, 2.8, 0], uit: [Math.sin(tijd.nu * .16) * .22, .16, 1], b: staand() ? 9 : 19, h: 9, vak: staand() ? [0, 1, .5, 1] : [0, 1, .1, 1] }),
  beide: () => ({ op: [0, 2.7, 0], uit: [0, .13, 1], b: staand() ? 15.5 : 18, h: 6, vak: staand() ? [0, 1, .3, .8] : [0, 1, .2, .84] }),
  team: i => () => staand() ? { op: duoPunt(i, 1.5), uit: [i ? -.12 : .12, .07, 1], b: 4.6, h: 4.3, vak: [0, .94, Math.min(.45, 232 / w.h), Math.max(.6, 1 - 200 / w.h)] } : { op: duoPunt(i, 1.45), uit: [i ? -.16 : .16, .06, 1], b: 5, h: 4.7, vak: i ? [.52, .98, .2, .78] : [.02, .48, .2, .78] },
  duo: i => () => ({ op: duoPunt(i, 1.5), uit: [(i ? -.1 : .1) + .05 * Math.sin(tijd.nu * .5), .05, 1], b: 4.2, h: 4.4, vak: staand() ? [.02, .98, .4, .78] : [.26, .74, .2, .8] }),
  weg: () => ({ op: [0, 3.4, 0], uit: [0, .1, 1], b: staand() ? 15.5 : 18, h: 7, vak: staand() ? [0, 1, .3, .82] : [0, 1, .16, .9] }),
  klaar: () => ({ op: [0, 3, 0], uit: [Math.sin(tijd.nu * .2) * .14, .12, 1], b: staand() ? 16 : 18, h: 6.5, vak: staand() ? [0, 1, .02, .46] : [0, 1, .02, .56] }),
};
camera.zet(SHOT.menu, 3, true);

/* ---------- klusjes op tijd (staan stil tijdens pauze) ---------- */
let klusjes = []; const na = (s, f) => klusjes.push({ t: tijd.nu + s, f }), wis = () => { klusjes = []; };

/* ---------- tekst in beeld ---------- */
let ballonnen = [], praatje = 0;
const strip = (t, x = 50, y = 42, k = '') => { $$('.strip').forEach(e => e.remove()); return pop(t, staand() ? 50 : x, staand() ? 45 : y, k); };
function pop(t, x, y, k = '') { const e = document.createElement('div'); e.className = 'strip ' + k; e.textContent = t; e.style.left = x + '%'; e.style.top = y + '%'; const q = wand.aan && wand.plek(); if (q) { e.style.left = q.x + 'px'; e.style.top = q.y + 'px'; } $('#toneel').append(e); e.addEventListener('animationend', () => e.remove()); return e; }
function ballon(i, t, los) { wegBallon(); const j = praatje++ % 2; if (wand.aan) return j; const e = document.createElement('div'); e.className = 'ballon' + (los ? ' los' : ''); e.textContent = t; $('#toneel').append(e); ballonnen.push({ e, p: boten[i].man[j], tot: tijd.nu + 1.9 }); return j; }
const wegBallon = () => { ballonnen.forEach(b => b.e.remove()); ballonnen = []; };
function kaart(i, a, b, duur = 2) { const k = $('#beurt'); k.className = 'beurt t' + i; k.children[0].textContent = a; k.children[1].textContent = b; k.offsetWidth; k.classList.add('aan'); na(duur, () => k.classList.remove('aan')); }
const weer = (e, k = 'hop') => { e.classList.remove(k); e.offsetWidth; e.classList.add(k); };
function spoel() { weer($('#spoel'), 'aan'); }
$('#spoel').addEventListener('animationend', () => $('#spoel').classList.remove('aan'));

/* ---------- het spel ---------- */
const S = { fase: 'start' };
let stapel = []; const gebruikt = new Set();
function trek() { // een onderwerp dat in dit potje nog niet geweest is
  if (gebruikt.size >= ONDERWERPEN.length) gebruikt.clear();
  stapel = stapel.filter(o => !gebruikt.has(o.i));
  if (!stapel.length) { stapel = ONDERWERPEN.filter(o => !gebruikt.has(o.i)); for (let i = stapel.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [stapel[i], stapel[j]] = [stapel[j], stapel[i]]; } }
  const o = stapel.pop(); gebruikt.add(o.i); return o;
}
const houding = (i, a, b = a, duur = 0) => { boten[i].man[0].doe(a, duur); boten[i].man[1].doe(b, duur); };
const naam = p => inst.namen[p], duoVan = i => TEAMS[i].spelers.map(naam), nadenk = i => i ? 'borstel' : 'twirl';

function schoon() { wis(); wegBallon(); $$('.strip').forEach(e => e.remove()); $('#beurt').classList.remove('aan'); vlucht.weg(); golfslag.weg(); $('#rondetitel').classList.remove('aan'); if (S.pauze) pauzeer(false); }
function nieuwPotje(metFilm) {
  startGeluid(); startExtra(); schoon(); gebruikt.clear(); opstellen(); boten.forEach(b => { b.heel(); b.toonNoten(0); }); opstellen(); gloed.forEach(g => g.leeg());
  Object.assign(S, { nr: 0, wint: [0, 0], log: [], eerste: inst.wie === 'loten' ? Math.floor(Math.random() * 2) : Number(inst.wie), begintMet: [0, 0], onderwerp: null, bod: 0, bodTeam: null, beurt: 0, goed: 0, stappen: [], klok: inst.tijd, gelukt: null });
  if (metFilm) { S.fase = 'film'; toon(); film.begin(); } else volgende();
}
function volgende() { S.nr++; S.beurt = (S.eerste + S.nr - 1) % 2; leg(trek()); }
function leg(o) { // nieuw onderwerp op tafel, het bieden begint opnieuw bij hetzelfde team
  schoon(); S.beurt = (S.eerste + S.nr - 1) % 2; Object.assign(S, { fase: 'onderwerp', onderwerp: o, bod: 0, bodTeam: null, goed: 0, stappen: [], klok: inst.tijd, keus: 5, dicht: false });
  opstellen(); gloed.forEach((g, i) => { g.doel = 0; g.grijsDoel = 0; g.regen = false; g.solo = -1; houding(i, 'rust', 'kijk', 0); }); camera.zet(SHOT.beide, 2.6); muziek('denk'); speel('ting'); toon();
  na(2.5, () => { S.fase = 'bieden'; naarTeam(); kaart(S.beurt, TEAMS[S.beurt].naam, 'mogen als eerste bieden', 1.5); });
}
function naarTeam() { camera.zet(SHOT.team(S.beurt), 2.7); houding(S.beurt, nadenk(S.beurt), S.bod ? 'boos' : 'rust'); toon(); }
const ROEP = [n => `Wij noemen er ${n}!`, n => `Wij ${n}!`, n => `Doe maar ${n}!`, n => `${n}, makkelijk!`, n => `Pff, ${n}!`, n => `Wij doen er ${n}!`];
function bied() {
  if (S.fase !== 'bieden' || S.dicht || S.keus <= S.bod) return; const i = S.beurt, n = S.keus; $('#beurt').classList.remove('aan');
  ballon(i, (S.bod ? ROEP[1 + Math.floor(Math.random() * (ROEP.length - 1))] : ROEP[0])(n)); S.bod = n; S.bodTeam = i; S.keus = Math.min(MAX, n + 1); S.dicht = true;
  const g = gloed[i], k = niveau(n); g.doel = k; g.flits(.9); g.sterren(0, 8 + 14 * k); g.sterren(1, 8 + 14 * k); g.glans(praatje % 2, 1.8, 1.4 + 1.6 * k); houding(i, 'juich'); extra('aura', k); speel('bod'); toon(); weer($('#bod'));
  na(1, () => houding(i, 'stoer')); na(1.25, () => { S.beurt = 1 - i; S.dicht = false; naarTeam(); });
}
function bewijs() {
  if (S.fase !== 'bieden' || S.dicht || !S.bod) return; const i = S.bodTeam, uitdager = 1 - i; S.fase = 'klaarstaan'; S.dicht = true;
  ballon(uitdager, 'Bewijs het!', true); houding(uitdager, 'boos'); speel('bewijs'); w.schok = .4; S.spreker = S.begintMet[i]; S.begintMet[i] = 1 - S.spreker; S.goed = 0; S.stappen = []; S.klok = inst.tijd; toon();
  na(.9, () => { strip('Bewijs het!', 50, 40); camera.zet(SHOT.weg, 3); speel('dreun'); gloed[i].flits(1); houding(i, 'schrik', 'schrik', .8); });
  na(2.3, () => { S.dicht = false; camera.zet(SHOT.duo(i), 2.8); houding(i, 'stoer'); toon(); });
}
function startKlok() {
  if (S.fase !== 'klaarstaan' || S.dicht) return; S.fase = 'aftellen'; toon(); muziek(null);
  [3, 2, 1].forEach((n, q) => na(q * .8, () => { strip(n, 50, 44, 'tel'); speel('tel'); }));
  na(2.4, () => { strip('Start!'); speel('los'); muziek('race'); S.fase = 'bewijzen'; denk(); toon(); });
}
const denk = () => { const i = S.bodTeam; boten[i].man.forEach((m, j) => m.doe(j === S.spreker ? nadenk(i) : 'stoer')); };
function goed() {
  if (!['bewijzen', 'natijd'].includes(S.fase)) return false; const i = S.bodTeam, j = S.spreker, g = gloed[i];
  S.stappen.push(j); S.goed++; S.spreker = 1 - j; g.flits(.7); g.sterren(j, 16); g.glans(j, 1.9, 1.6); speel('ting'); strip(['Ja!', 'Goed!', 'Lekker!', 'Hup!', 'Top!'][S.goed % 5], rnd(38, 62), 40); denk(); boten[i].man[j].doe('juich', .55); na(.6, () => { if (S.fase === 'bewijzen') denk(); });
  toon(); weer($('#teller')); if (S.goed >= S.bod) uitslag(true); return true;
}
function mis(t) { if (!['bewijzen', 'natijd'].includes(S.fase)) return false; strip(t, 50, 40, 'mis'); speel('bonk'); gloed[S.bodTeam].flits(-1); boten[S.bodTeam].man[S.spreker].doe('schrik', .5); na(.55, () => { if (S.fase === 'bewijzen') denk(); }); return true; }

function uitslag(gelukt) {
  wis(); const i = S.bodTeam, win = gelukt ? i : 1 - i, los = 1 - win, G = gloed; S.fase = 'resultaat'; S.dicht = true; S.gelukt = gelukt; S.wint[win]++; S.log.push({ naam: S.onderwerp.naam, team: i, bod: S.bod, goed: S.goed, win }); muziek(null);
  if (gelukt) {
    G[i].regen = G[1 - i].regen = false; G[i].grijsDoel = 0; G[i].doel = 1; G[i].flits(1.4); G[i].sterren(0, 26); G[i].sterren(1, 26); houding(i, 'dans'); houding(los, 'bah'); G[los].doel = 0; speel('toeter'); extra('aura', 1); strip('Waargemaakt!', 50, 38); w.schok = .4;
    const m = G[i].midden(); w.feest(m.x, 5, 1, 90); na(.7, () => w.feest(m.x, 6, 1, 70)); na(1.6, () => camera.zet(SHOT.weg, 1.8)); na(2.6, () => na_uitslag(win));
  } else { // de aura gaat er als een leeglopend ballonnetje vandoor, naar het andere team
    strip('Aura weg!', 50, 38, 'mis'); speel('jammer'); houding(i, 'schrik'); G[i].doel = 0; const van = G[i].midden().add(V3(0, 1.6, .8)), naar = G[win].midden().add(V3(0, 1.5, .5));
    na(.5, () => { camera.zet(SHOT.weg, 2.4); extra('prrt'); vlucht.start(van, naar, () => { G[win].doel = 1; G[win].flits(1.4); G[win].sterren(0, 24); G[win].sterren(1, 24); houding(win, 'dans'); speel('blij'); extra('aura', 1); w.feest(naar.x, 4.6, 1, 70); }); houding(win, 'kijk', 'rust'); });
    na(1.3, () => { G[i].grijsDoel = 1; G[i].regen = true; houding(i, 'bah'); speel('golf'); }); na(4, () => na_uitslag(win));
  }
  toon();
}
function na_uitslag(win) { S.dicht = false; weer($(`#stand .t${win} .gewonnen`)); toon(); }
const beslist = () => S.nr >= inst.aantal || Math.max(...S.wint) > inst.aantal / 2;
function omdraaien() { if (S.fase !== 'resultaat' || S.dicht) return; const l = S.log.pop(); S.wint[l.win]--; schoon(); camera.zet(SHOT.duo(S.bodTeam), 3); gloed[l.win].doel = 0; uitslag(!S.gelukt); }
function verder() { if (S.dicht) return; if (S.fase === 'klaarstaan') startKlok(); else if (S.fase === 'resultaat') beslist() ? afsluiten() : volgende(); }

function afsluiten() {
  schoon(); const [a, b] = S.wint, win = a === b ? null : a > b ? 0 : 1, uit = einde(5, win, S.wint); S.fase = 'klaar'; camera.zet(SHOT.klaar, 1.6); muziek('feest'); speel('toeter');
  gloed.forEach((g, i) => { g.regen = false; g.grijsDoel = 0; g.doel = win === null || win === i ? 1 : 0; houding(i, win === null || win === i ? 'dans' : 'bah'); }); (win === null ? [0, 1] : [win]).forEach(i => { for (let q = 0; q < 3; q++) na(q * 1.1, () => w.feest(boten[i].x, 6, 1, 60)); });
  const oud = uit.stand.map((s, i) => s - uit.punten[i]); uit.punten.forEach((n, i) => { boten[i].toonNoten(oud[i]); for (let q = 1; q <= n; q++) na(.8 + q * .35 + i * .15, () => { boten[i].toonNoten(oud[i] + q); speel('noot'); }); });
  const s = $('#einde section'), kop = win === null ? [0, 2] : TEAMS[win].spelers; s.className = win === null ? 'gelijk' : 't' + win; $$('#einde .pp img').forEach((e, i) => e.src = P['p' + kop[i]]);
  $('#einde h2').textContent = win === null ? 'Gelijkspel!' : `${TEAMS[win].naam} winnen!`; $('#einde .duonamen').textContent = win === null ? 'Allebei evenveel aura' : duoVan(win).join(' en ');
  $('#einde .hoe').textContent = win === null ? `${a} tegen ${b} onderwerpen` : `${S.wint[win]} tegen ${S.wint[1 - win]} onderwerpen`;
  $('#einde dl').replaceChildren(...TEAMS.map((t, i) => { const d = maak('div', 't' + i), dd = maak('dd'); dd.append(maak('span', '', '+' + uit.punten[i])); for (let q = 0; q < uit.punten[i]; q++) { const m = maak('img'); m.src = P.noot; m.alt = ''; m.style.animationDelay = .9 + q * .35 + i * .15 + 's'; dd.append(m); } dd.setAttribute('aria-label', uit.punten[i] + ' kokosnoten'); d.append(maak('dt', '', t.kort), dd); return d; }));
  $('#einde ul').replaceChildren(...S.log.map(l => { const li = maak('li'), wie = maak('span', 't' + l.team); wie.append(maak('em', '', TEAMS[l.team].kort), ` ${l.goed} van ${l.bod}`); li.append(maak('b', '', l.naam), wie); return li; })); toon(); $('#nogeens').focus({ preventScroll: true });
}
const maak = (t, k = '', x) => { const e = document.createElement(t); if (k) e.className = k; if (x !== undefined) e.textContent = x; return e; };
function menu() { film.stop(false); schoon(); muziek(null); S.fase = 'start'; opstellen(); boten.forEach(b => b.heel()); opstellen(); gloed.forEach((g, i) => { g.leeg(); g.doel = .62; houding(i, 'stoer', 'dans'); }); camera.zet(SHOT.menu, 2.2); toon(); }
function pauzeer(p) { S.pauze = p; body.toggle('stil', p); pauzeGeluid(p); pauzeExtra(p); toon(); if (p) $('#hervat').focus({ preventScroll: true }); }

/* ---------- alles op het scherm zetten ---------- */
function toon() {
  const f = S.fase, bezig = !['start', 'film', 'klaar'].includes(f), inBewijs = ['aftellen', 'bewijzen', 'natijd'].includes(f) || (f === 'klaarstaan' && !S.dicht), i = f === 'bieden' ? S.beurt : S.bodTeam ?? S.beurt ?? 0;
  for (const [k, a] of Object.entries({ start: f === 'start', film: f === 'film', spelend: bezig, hud: bezig, biedt: f === 'bieden', bewijst: inBewijs, klokt: ['bewijzen', 'natijd'].includes(f), klaar: f === 'klaar', host: inst.host })) body.toggle(k, a);
  $('#hostknop').setAttribute('aria-pressed', inst.host);
  if (S.wint) TEAMS.forEach((t, j) => { const d = $(`#stand .t${j} .gewonnen`), nodig = Math.floor(inst.aantal / 2) + 1; d.replaceChildren(...Array.from({ length: Math.max(nodig, S.wint[j]) }, (_, q) => maak('i', q < S.wint[j] ? 'ja' : ''))); d.setAttribute('aria-label', `${S.wint[j]} gewonnen`); $(`#stand .t${j} .meter i`).style.setProperty('--n', gloed[j].doel); });
  const o = $('#onderwerp'); o.classList.toggle('aan', !!S.onderwerp && bezig); o.classList.toggle('groots', f === 'onderwerp'); if (S.onderwerp) { o.children[0].textContent = `Onderwerp ${S.nr} van ${inst.aantal}`; o.children[1].textContent = S.onderwerp.naam; }
  $('#bod').className = (S.bod ? 'aan ' : '') + 't' + (S.bodTeam ?? 0); if (S.bod) { $('#bod b').textContent = S.bod; $('#bod span').textContent = TEAMS[S.bodTeam].kort; }
  // bieden
  const l = $('#bieden'), aan = f === 'bieden' && !S.dicht; l.className = `lade t${i} ${aan ? 'aan' : ''}`; l.inert = !aan; if (f === 'bieden') { S.keus = klem(S.keus, S.bod + 1, MAX); const vol = S.bod >= MAX; l.querySelector('header b').textContent = `${TEAMS[S.beurt].naam} mogen bieden`; l.querySelector('header span').textContent = S.bod ? `Meer dan ${S.bod}, of laat ze het bewijzen` : 'Hoeveel kunnen jullie er noemen?'; $('#keus').textContent = vol ? MAX : S.keus; $('#bied').textContent = `Bied ${vol ? MAX : S.keus}`; $('#bied').disabled = vol; $('#min').disabled = S.keus <= S.bod + 1; $('#plus').disabled = S.keus >= MAX; $('#bewijs').disabled = !S.bod; }
  // melding: klok starten of door naar het volgende onderwerp
  const m = $('#melding'), klaarstaan = f === 'klaarstaan' && !S.dicht, res = f === 'resultaat' && !S.dicht, mi = res ? S.log.at(-1).win : i; m.className = `lade t${mi} ${klaarstaan || res ? 'aan' : ''}`; m.inert = !(klaarstaan || res);
  if (klaarstaan) { m.querySelector('header b').textContent = `Noem er ${S.bod} in ${inst.tijd} seconden`; m.querySelector('header span').textContent = `${naam(TEAMS[i].spelers[S.spreker])} begint, daarna om en om`; $('#verder').textContent = 'Start de klok'; }
  if (res) { m.querySelector('header b').textContent = `${TEAMS[mi].naam} winnen dit onderwerp`; m.querySelector('header span').textContent = `${S.gelukt ? 'Waargemaakt' : 'Niet gelukt'}: ${S.goed} van de ${S.bod}`; $('#verder').textContent = beslist() ? 'Naar de uitslag' : 'Volgend onderwerp'; }
  // bewijzen
  if (S.bodTeam !== null && S.bodTeam !== undefined) { $('#waarmaken').className = 't' + S.bodTeam; $('#teller b').textContent = S.goed; $('#teller span').textContent = `van de ${S.bod}`; $('#teller i').style.setProperty('--v', S.goed / S.bod); $('#duo').className = 't' + S.bodTeam; $$('#duo .speler').forEach((e, j) => { const p = TEAMS[S.bodTeam].spelers[j]; e.className = `speler ${j === S.spreker ? 'bezig' : ''}`; e.querySelector('img').src = P['p' + p]; e.querySelector('b').textContent = naam(p); }); }
  klok(); $$('#bemanning .speler').forEach((e, p) => { e.querySelector('b').textContent = naam(p); e.classList.toggle('bezig', f === 'bieden' && Math.floor(p / 2) === S.beurt); });
  { // camera's: het team dat biedt, daarna het duo dat het moet bewijzen
    const [a, b] = TEAMS[i].spelers, win = S.wint && S.wint[0] !== S.wint[1] ? (S.wint[0] > S.wint[1] ? 0 : 1) : null; cameras.namen(inst.namen);
    const duo = f === 'resultaat' ? TEAMS[S.log.at(-1).win].spelers : [a, b], ander = [0, 1, 2, 3].filter(q => !duo.includes(q)), noemt = ['klaarstaan', 'aftellen', 'bewijzen', 'natijd'].includes(f);
    if (bezig) wand.toon({ groot: duo, midden: ['host'], klein: ander, rol: f === 'bieden' || f === 'onderwerp' ? { [a]: 'Biedt', [b]: 'Biedt' } : noemt ? { [a]: S.spreker === 0 ? 'Noem er één!' : '', [b]: S.spreker === 1 ? 'Noem er één!' : '' } : { [duo[0]]: 'Aura!', [duo[1]]: 'Aura!' } }); else wand.weg();
    [0, 1, 2, 3].forEach(q => { const k = wand.v[q], t = q >> 1; k.classList.toggle('wacht', noemt && duo.includes(q) && q !== TEAMS[i].spelers[S.spreker]); k.classList.toggle('grijs', f === 'resultaat' && !duo.includes(q)); k.style.setProperty('--aura', bezig ? (f === 'resultaat' ? +duo.includes(q) : S.bodTeam === t ? gloed[t].doel : 0).toFixed(2) : 0); });
    cameras.rollen(f === 'klaar' && win !== null ? { [win * 2]: 'Winnaar', [win * 2 + 1]: 'Winnaar' } : {}); plekken();
  }
  dispatchEvent(new CustomEvent('piratenruzie:staat', { detail: { fase: f, nr: S.nr, aantal: inst.aantal, onderwerp: S.onderwerp || null, bod: S.bod, bodTeam: S.bodTeam, beurt: S.beurt, goed: S.goed, klok: S.klok, spreker: S.spreker, wint: S.wint, pauze: !!S.pauze, gebruikt: [...gebruikt], namen: inst.namen } }));
}
function klok() { const t = $('#tijd'), n = Math.ceil(Math.max(0, S.klok ?? inst.tijd)); t.style.setProperty('--r', klem((S.klok ?? inst.tijd) / inst.tijd)); if (t.dataset.n !== String(n)) { t.dataset.n = n; t.lastElementChild.textContent = n; } t.classList.toggle('bijna', S.fase === 'bewijzen' && n <= 5); }

/* ---------- opdrachten van de host (en later van zijn eigen venster) ---------- */
const doen = {
  goed, fout: () => mis('Telt niet!'), dubbel: () => mis('Dubbel!'),
  terug() { if (!['bewijzen', 'natijd'].includes(S.fase) || !S.stappen.length) return false; S.spreker = S.stappen.pop(); S.goed--; denk(); toon(); },
  speler() { if (!['klaarstaan', 'bewijzen', 'natijd'].includes(S.fase) || S.dicht) return false; S.spreker = 1 - S.spreker; if (S.fase !== 'klaarstaan') denk(); toon(); },
  beurt() { if (S.fase !== 'bieden' || S.dicht) return false; houding(S.beurt, 'stoer'); S.beurt = 1 - S.beurt; naarTeam(); },
  bod(d) { if (!S.bod || !['bieden', 'klaarstaan', 'bewijzen'].includes(S.fase)) return false; S.bod = klem(S.bod + d, Math.max(1, S.goed + (S.fase === 'bewijzen' ? 1 : 0)), MAX); gloed[S.bodTeam].doel = niveau(S.bod); toon(); weer($('#bod')); },
  ander() { if (!['onderwerp', 'bieden', 'klaarstaan', 'aftellen', 'bewijzen'].includes(S.fase)) return false; leg(trek()); },
  kies(i) { const o = ONDERWERPEN[i]; if (!o || !['onderwerp', 'bieden', 'klaarstaan'].includes(S.fase)) return false; gebruikt.add(i); leg(o); },
  pauze() { if (['start', 'film', 'klaar'].includes(S.fase)) return false; pauzeer(!S.pauze); }, omdraaien, verberg() { inst.host = !inst.host; bewaar(); toon(); },
};
const doe = (n, x) => { if (S.pauze && !['pauze', 'verberg', 'bod', 'terug', 'speler'].includes(n)) return false; return doen[n](x) !== false; };
maakHost($('#host'), doe, ONDERWERPEN);

/* ---------- knoppen ---------- */
const film = maakFilm({ w, boten, gloed, golfslag, camera, pop, titel: a => $('#rondetitel').classList.toggle('aan', a), spoel, klaar: af => { if (af === null || S.fase !== 'film') return; boten.forEach((b, i) => { b.heel(); }); opstellen(); $$('.strip').forEach(e => e.remove()); volgende(); } });
const klik = (id, f) => $(id).addEventListener('click', () => { speel('klik'); f(); });
klik('#start', () => nieuwPotje(true)); klik('#direct', () => nieuwPotje(false)); klik('#nogeens', () => nieuwPotje(false)); klik('#metfilm', () => nieuwPotje(true)); klik('#menu', menu); klik('#stop', menu); klik('#sla', () => film.stop(true));
klik('#bied', bied); klik('#bewijs', bewijs); klik('#verder', verder); klik('#hervat', () => pauzeer(false)); klik('#hostknop', doen.verberg);
$('#geluid').addEventListener('click', e => { startGeluid(); startExtra(); zetGeluid(!geluid.aan); e.target.setAttribute('aria-pressed', geluid.aan); e.target.textContent = geluid.aan ? 'Geluid aan' : 'Geluid uit'; });
for (const [id, d] of [['#min', -1], ['#plus', 1]]) { // vasthouden telt door
  let k; const e = $(id), stap = () => { if (e.disabled) return los(); S.keus += d; speel('tik'); toon(); }, los = () => { clearTimeout(k); }; const door = () => { stap(); k = setTimeout(door, 90); };
  e.addEventListener('pointerdown', v => { if (v.button) return; stap(); k = setTimeout(door, 420); }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) e.addEventListener(n, los); e.addEventListener('click', v => { if (v.detail === 0) stap(); });
}
function vulForm() { $('#uAantal').textContent = inst.aantal; $('#uTijd').textContent = inst.tijd; $('#wie').value = inst.wie; inst.namen.forEach((n, i) => $('#naam' + i).value = n); }
$('#begin form').addEventListener('submit', e => e.preventDefault());
$$('[data-stap]').forEach(b => b.addEventListener('click', () => { const [k, d] = b.dataset.stap.split(','); inst[k] = klem(inst[k] + Number(d), ...GRENS[k]); vulForm(); bewaar(); }));
$('#wie').addEventListener('change', e => { inst.wie = e.target.value; bewaar(); });
inst.namen.forEach((_, i) => $('#naam' + i).addEventListener('input', e => { inst.namen[i] = e.target.value.trim() || STANDAARD.namen[i]; bewaar(); }));
$('#herstel').addEventListener('click', () => { inst = { ...STANDAARD, namen: [...STANDAARD.namen] }; vulForm(); bewaar(); toon(); });

/* ---------- lus ---------- */
let vorige = performance.now(), laatste = -1;
function beeld(dt) {
  const vrij = $('#onderwerp').offsetTop + $('#onderwerp').offsetHeight + 12;      // tekstballonnen blijven onder het onderwerp
  tijd.nu += dt; const nu = klusjes.filter(k => k.t <= tijd.nu); if (nu.length) { klusjes = klusjes.filter(k => k.t > tijd.nu); nu.sort((a, b) => a.t - b.t).forEach(k => k.f()); }
  film.update(dt); boten.forEach(b => b.update(dt)); camera.update(dt); gloed.forEach(g => g.update(dt)); vlucht.update(dt); golfslag.update(dt);
  ballonnen = ballonnen.filter(b => { if (tijd.nu > b.tot) { b.e.remove(); return false; } const p = b.p.kop.getWorldPosition(V3()); p.y += 1.15; const s = w.naarScherm(p), r = b.e.offsetWidth / 2 + 8; b.e.style.left = klem(s.x, r, w.w - r) + 'px'; b.e.style.top = Math.max(s.y, b.e.offsetHeight + vrij) + 'px'; return true; });
  if (!wand.aan) w.teken(dt);
}
function lus(n) {
  const echt = Math.min(.5, (n - vorige) / 1000), dt = Math.min(.05, echt); vorige = n; requestAnimationFrame(lus); if (S.pauze) return;
  if (S.fase === 'bewijzen') { S.klok -= echt; const s = Math.ceil(S.klok); if (s !== laatste && s <= 10 && s > 0) { speel('tik'); } laatste = s; klok(); if (S.klok <= 0) { S.klok = 0; S.fase = 'natijd'; strip('Tijd!', 50, 40); speel('tijd'); muziek(null); toon(); na(NATIJD, () => { if (S.fase === 'natijd') uitslag(false); }); } }
  beeld(dt);
}
const maat = () => { const r = $('#toneel').getBoundingClientRect(); if (r.width < 2 || r.height < 2) return; w.maat(r.width | 0, r.height | 0); camera.direct = camera.direct || !w.gezien; w.gezien = true; beeld(0); };
/* ---------- wat elke speler op zijn telefoon ziet, en wat hij daar doet ---------- */
globalThis.RONDE = {
  doek: $('#doek'), begin(film) { inst.namen = globalThis.PIRATENRUZIE.namen.map(n => String(n).slice(0, 16)); vulForm(); nieuwPotje(film); },
  /* hoe hard elke speler glimt: 0 tot 1, en -1 is grijs */
  get aura() { const f = S.fase; if (['start', 'film', 'klaar'].includes(f)) return null; const w = f === 'resultaat' ? S.log.at(-1).win : null; return [0, 1, 2, 3].map(q => w !== null ? (q >> 1 === w ? 1 : -1) : S.bodTeam === q >> 1 ? Math.round(gloed[q >> 1].doel * 10) / 10 : 0); },
  get klaar() { return S.fase === 'klaar'; }, get heel() { return S.fase === 'film' || S.fase === 'klaar'; }, get lagen() { return S.fase === 'klaar' ? '#einde section' : '.ballon,.strip,#rondetitel'; },
  scherm(n) {
    const f = S.fase, i = n >> 1; if (f === 'film') return { beeld: true, film: 'r5', kop: '' }; if (['start', 'klaar'].includes(f)) return null; if (S.pauze) return { kop: 'Pauze', sub: 'Alles staat even stil.' };
    const o = S.onderwerp?.naam || '', ander = TEAMS[1 - i].naam;
    if (f === 'onderwerp') return { rol: 'Nieuw onderwerp', kop: o, sub: 'Hoeveel kunnen jullie er samen noemen?' };
    if (f === 'bieden') { if (S.beurt !== i || S.dicht) return { rol: S.dicht && S.bodTeam === i ? 'Jullie bod staat' : 'Kijk mee', kop: o, groot: S.bod ? String(S.bod) : '', sub: S.dicht ? (S.bodTeam === i ? 'Jullie bod staat!' : `${TEAMS[S.bodTeam ?? S.beurt].naam} bieden`) : `${ander} mogen bieden` };
      const vol = S.bod >= MAX; return { rol: 'Jullie zijn aan de beurt', aan: 1, kop: o, sub: S.bod ? `${ander} noemen er ${S.bod}. Meer, of laat ze het bewijzen!` : 'Hoeveel kunnen jullie er noemen? Overleg maar!', bod: vol ? undefined : { w: S.keus, min: S.bod + 1, max: MAX }, knop: [...(vol ? [] : [{ k: 'bied', x: `Bied ${S.keus}` }]), ...(S.bod ? [{ k: 'bewijs', x: 'Bewijs het!', kl: 'alarm' }] : [])] }; }
    if (['klaarstaan', 'aftellen', 'bewijzen', 'natijd'].includes(f)) { const wij = i === S.bodTeam, spreekt = TEAMS[S.bodTeam].spelers[S.spreker], klok = f === 'bewijzen' ? { r: S.klok, van: inst.tijd } : undefined; return { rol: wij && n === spreekt ? 'Jij bent aan de beurt' : 'Luister mee', aan: wij && n === spreekt ? 1 : 0, kop: wij ? (n === spreekt ? (f === 'bewijzen' ? 'Noem er één!' : 'Jij begint') : `${naam(spreekt)} is aan de beurt`) : `${TEAMS[S.bodTeam].naam} bewijzen het`, groot: `${S.goed} van ${S.bod}`, sub: o, klok, fel: wij && n === spreekt && f === 'bewijzen' ? 1 : 0 }; }
    const l = S.log?.at(-1); return { rol: l ? (l.win === i ? 'Punt voor jullie' : 'Punt voor hen') : '', kop: l ? (l.win === i ? 'Jullie winnen dit onderwerp!' : `${ander} winnen dit onderwerp`) : o, sub: l ? `${l.goed} van de ${l.bod}` : '' };
  },
  doe(n, wat, x) { if (S.pauze || S.fase !== 'bieden' || S.dicht || n >> 1 !== S.beurt) return; if (wat === 'keus') { S.keus = klem(S.keus + Math.sign(Number(x) || 0) * Math.min(5, Math.abs(Number(x) || 0)), S.bod + 1, MAX); speel('tik'); toon(); } if (wat === 'bied') { speel('klik'); bied(); } if (wat === 'bewijs') { speel('klik'); bewijs(); } },
};
vulForm(); menu(); camera.direct = true; new ResizeObserver(maat).observe($('#toneel')); maat(); body.remove('laadt'); requestAnimationFrame(lus);
