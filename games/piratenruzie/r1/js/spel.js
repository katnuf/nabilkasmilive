// Het spel zelf: menu, instellingen en de finale (samen richten, trekken en loslaten).
import { hostvenster } from '../../basis/hostvenster.js?v=44';      // zelfde bestand als basis/hostvenster.js; staat bovenaan, want in het hostvenster start het spel zelf niet
import * as T from '../../basis/three.js?v=44';
import { Wereld, V3, tijd, golf, deel, geo, matVerf, klem, lerp, zacht, rnd, info } from '../../basis/wereld.js?v=44';
import { Piraat, KLEUR } from '../../basis/boot.js?v=44';
import { Dek } from '../../basis/dek.js?v=44';
import { Film } from './film.js?v=44';
import { Tele } from './telepathie.js?v=44';
import { Vijf } from './vijf.js?v=44';
import { Verrassing, VONDST } from './verrassing.js?v=44';
import { maakHostkaart } from './host.js?v=44';
import { cameras } from '../../basis/camera.js?v=44';      // zelfde bestand als basis/camera.js
import { Spelers } from '../../basis/spelers.js?v=44';           // zelfde bestand als basis/spelers.js
import * as G from '../../basis/geluid.js?v=44';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const GR = 11, VMIN = 5, VMAX = 33, HMIN = 30, HMAX = 80, TIJD = 20;       // tijd per schot in tellen
const DICHT = 9.6, VER = 26;        // zo ver liggen de boten van het midden: dicht bij elkaar in de films, ver uit elkaar in de finale
const GELIJK = .2, LAAT = 1.2;      // binnen 0,2 tel is het samen; na 1,2 tel schiet hij vanzelf
let BOT = .075;
export const NAAM = ['De Krulsnorren', 'De Borstelsnorren'];
const STD = { noten: [11, 9], treffers: 6, wie: ['maatje', 'bot'], gelijk: 'extra', namen: ['Speler 1', 'Speler 2', 'Speler 3', 'Speler 4'], vragen: 7, typ: 20, host: 'nabilkasmilive', kist: 'gok', meeuw: 'soms', aftel: 'nee' };
let inst = structuredClone(STD);
try { const o = JSON.parse(localStorage.getItem('piratenruzie-2') || 'null'), oud = JSON.parse(localStorage.getItem('piratenruzie-finale') || '{}'); if (o) { for (const k in STD) if (typeof o[k] === typeof STD[k]) inst[k] = o[k]; } else for (const k of ['noten', 'treffers', 'namen']) if (oud[k]) inst[k] = oud[k]; } catch { }
if (inst.host === 'Host') inst.host = STD.host;
const bewaar = () => { try { localStorage.setItem('piratenruzie-2', JSON.stringify(POT ? { ...inst, namen: STD.namen, noten: STD.noten, host: STD.host } : inst)); } catch { } };
/* op de site komen de namen en de verdiende kokosnoten van het hele potje */
const POT = globalThis.PIRATENRUZIE;
if (POT) { inst.namen = POT.namen.map((n, i) => String(n || STD.namen[i]).slice(0, 16)); inst.host = POT.host || inst.host; if (POT.ronde === 6) inst.noten = POT.stand.map(n => Math.max(1, Math.min(16, n))); }
/* speelt deze speler op zijn eigen telefoon? */
const opTel = (i, j) => !!POT?.telefoon?.[i * 2 + j];
/* is speler j van team i een mens (op dit scherm of op zijn telefoon)? */
const mens = (i, j) => opTel(i, j) || inst.wie[i] === 'duo' || (inst.wie[i] === 'maatje' && j === 0);

/* ---------- opbouw ---------- */
const w = new Wereld($('#doek')); const boten = [new Dek(w, 'k', 1, 0), new Dek(w, 'b', -1, 1)]; w.omgeving();
boten.forEach(b => b.bijPlons = () => G.speel('plons'));
const noot = new T.Mesh(geo('noot'), matVerf); noot.scale.setScalar(.8); noot.castShadow = true; noot.visible = false; w.scene.add(noot);
/* bolletjes die laten zien welke kant de noot op gaat; hoe harder je trekt, hoe verder uit elkaar */
const stippen = Array.from({ length: 46 }, (_, i) => { const g = new T.Group(), b = new T.SphereGeometry(1, 16, 12); [['#1d2150', 1.5, 20], ['#ffffff', 1, 21]].forEach(([c, m, o]) => { const e = new T.Mesh(b, new T.MeshBasicMaterial({ color: c, depthTest: false, transparent: true })); e.scale.setScalar(m); e.renderOrder = o; g.add(e); }); g.scale.setScalar(.185 - Math.min(i, 9) * .01); g.visible = false; w.scene.add(g); return g; });
function stippellijn(b) { const q = S.sm, e = verras.eff(), ver = e === 'kijker', aan = S.fase === 'samen' && e !== 'mist' && (q.r.vast || q.eerst); if (!aan) { if (stippen[0].visible) stippen.forEach(g => g.visible = false); return; } const l = b.loop(), v = (ver ? 1 : 0) * snel(b.rek) + (ver ? 0 : 1) * Math.max(9, snel(b.rek)), uit = lerp(.44, 1.02, b.rek); const tot = ver ? (v * l.d.y + Math.sqrt((v * l.d.y) ** 2 + 2 * GR * l.p.y)) / GR : 0; stippen.forEach((g, i) => { if (!ver && i > 8) { g.visible = false; return; } const t = ver ? (i + 1) / 46 * tot : (i + 1.4) * uit / v; g.visible = true; g.scale.setScalar(ver ? .42 : .185 - i * .01); g.position.set(l.p.x + l.d.x * v * t, l.p.y + l.d.y * v * t - GR * t * t / 2, l.p.z + .2); }); }
const snel = (k, i = S.aan) => (VMIN + (VMAX - VMIN) * k) * verras.kracht(i);
const zetBoten = v => boten.forEach(b => { b.x = b.x0 = b.doel = -b.kant * v; });
const S = { fase: 'start', modus: 'finale', aan: 0, teams: [], t: 0, traag: 1, kam: { p: V3(0, 5, 30), k: V3(0, 3.5, 0) }, extra: 0 };

/* plaatjes van de piraten en de kokosnoot, getekend met dezelfde modellen */
function plaatjes() {
  const sc = new T.Scene(), c = new T.PerspectiveCamera(24, 1, .1, 50), uit = {}; const z = new T.DirectionalLight('#fff2d6', 2.6); z.position.set(4, 5, 5); sc.add(z, new T.HemisphereLight('#d5ecff', '#e8b98a', 1.9)); sc.environment = w.scene.environment;
  w.r.setPixelRatio(1); w.r.setSize(560, 560, false); w.r.setClearColor('#000', 0); const klik = () => { w.r.render(sc, c); return w.r.domElement.toDataURL('image/png'); };
  for (let i = 0; i < 4; i++) { const p = new Piraat(i); p.update(1); sc.add(p.g); const h = info(`p${i}_info`).hz; p.g.rotation.y = -Math.PI / 2 + (i < 2 ? .42 : -.42); c.position.set(0, h + .25, 7.2); c.lookAt(0, h + .12, 0); uit['p' + i] = klik(); sc.remove(p.g); }
  { const g = new T.Group(); for (const k of ['meeuw_lijf', 'meeuw_vL', 'meeuw_vR']) { const m = deel(k, g); if (k !== 'meeuw_lijf') m.rotation.x = (k === 'meeuw_vL' ? 1 : -1) * .45; } g.rotation.y = -Math.PI / 2 + .75; sc.add(g); c.position.set(0, .5, 7.4); c.lookAt(0, .05, 0); uit.meeuw = klik(); sc.remove(g); }
  const n = deel('noot', sc); n.rotation.y = -Math.PI / 2 + .3; c.position.set(0, .1, 2.45); c.lookAt(0, .02, 0); uit.noot = klik(); sc.remove(n);
  for (const i of [0, 2]) { const g = new T.Group(); for (const k of ['snorL', 'snorR']) { const m = deel(`p${i}_${k}`, g); m.position.set(0, 0, 0); } g.rotation.y = -Math.PI / 2; g.position.y = i ? .18 : -.14; sc.add(g); c.position.set(0, 0, i ? 5.4 : 6.6); c.lookAt(0, 0, 0); uit['s' + i / 2] = klik(); sc.remove(g); }
  return uit;
}
const P = plaatjes(); cameras.plaatjes(P); $$('[data-pl]').forEach(e => e.src = P[e.dataset.pl]); w.r.setClearColor('#000', 1);

const vijf = new Vijf(document.body, P);
/* finale: de zee boven, de spelers groot eronder. Wie richt en trekt is het grootst */
const onderin = document.createElement('div'); onderin.id = 'spelersonder'; document.documentElement.append(onderin);
const wand = new Spelers(onderin); wand.ruimte = () => { const r = innerWidth > innerHeight ? Math.max(8, innerHeight * .014) : 7; return { boven: r, onder: r + 6, links: r, rechts: r }; };
const wandAan = a => { document.documentElement.classList.toggle('finalewand', a); if (!a) wand.weg(); };
/* de gedeelde camerabalk: na afloop staan de winnaars groot */
function balk() {
  const f = S.fase, tm = S.aan, t = S.teams[tm], wie = S.modus === 'finale' ? S.win : tele.win;
  if (S.modus === 'finale' && t && ['beurt', 'samen', 'vlucht', 'na', 'kist', 'gevolg', 'donder'].includes(f)) { const r = tm * 2 + t.rol, k = tm * 2 + 1 - t.rol, o = 2 - tm * 2; wandAan(true); wand.toon({ groot: [tm * 2, tm * 2 + 1], midden: ['host'], klein: [o, o + 1], rol: { [r]: 'Richt', [k]: 'Trekt' } }); return; }
  wandAan(false); if (S.modus !== 'tele') cameras.stand('balk');
  cameras.rollen(['einde', 'eindfilm', 'teleklaar'].includes(f) && wie != null ? { [wie * 2]: 'Winnaar', [wie * 2 + 1]: 'Winnaar' } : {});
}

/* ---------- beeld (alles wat over de zee heen ligt) ---------- */
const ballonnen = [];
const beeld = {
  hud(a) { document.body.classList.toggle('hud', a); },
  tel(i, n) { $$('.team')[i].querySelector('.aantal').textContent = n; const e = $$('.team')[i].querySelector('.noten'); e.classList.remove('hop'); void e.offsetWidth; e.classList.add('hop'); },
  stuk() { S.teams.forEach((t, i) => { const o = $$('.team')[i].querySelector('ol'); o.innerHTML = Array.from({ length: inst.treffers }, (_, k) => `<li class="${k < inst.treffers - t.stuk ? '' : 'kapot'}"></li>`).join(''); o.setAttribute('aria-label', `${inst.treffers - t.stuk} van ${inst.treffers} stukken boot heel`); }); },
  kaart(i) { const k = $('#kaart'); if (i === null || i === undefined) { k.className = ''; return; } $('#kaart b').textContent = NAAM[i]; $('#kaart span').textContent = `${inst.namen[i * 2]} en ${inst.namen[i * 2 + 1]}`; $('#kaart img').src = P['s' + i]; k.className = 'aan t' + i; },
  au(i) { const p = $$('.team')[i]; p.classList.remove('au'); void p.offsetWidth; p.classList.add('au'); },
  tekst(s) { const e = $('#tekst'); if (s) e.textContent = s; e.classList.toggle('aan', !!s); },
  titel(a, b) { const e = $('#rondetitel'); if (a) { e.children[0].textContent = a; e.children[1].textContent = b; } e.classList.toggle('aan', !!a); },
  split(a) { document.body.classList.toggle('split', a); },
  strip(s, v, soort, klein) { S.strip = { id: (S.strip?.id || 0) + 1, t: s, s: soort, k: klein || '', x: Math.round(v.x * 10) / 10, y: Math.round(v.y * 10) / 10 }; $$('.strip').forEach(q => q.remove()); const e = document.createElement('div'); e.className = 'strip ' + soort; e.textContent = s; if (klein) { const k = document.createElement('small'); k.textContent = klein; e.append(k); } const q = w.naarScherm(v); $('#veld').append(e); if (e.offsetWidth > w.w * .94) e.style.fontSize = parseFloat(getComputedStyle(e).fontSize) * w.w * .94 / e.offsetWidth + 'px'; const hb = Math.min(w.w / 2, Math.max(150, e.offsetWidth / 2 + 12)); e.style.left = klem(q.x, hb, w.w - hb) + 'px'; e.style.top = klem(q.y, Math.max(w.h * .29, $('#stand').getBoundingClientRect().bottom + e.offsetHeight / 2 + 14), w.h - 60) + 'px'; setTimeout(() => e.remove(), klein ? 2100 : 1500); },
  /* tekstballon die een piraat of papegaai blijft volgen */
  ballon(bij, s, kant, duur, soort = '') { const e = document.createElement('div'); e.className = `ballon ${kant} ${soort}${s.length > 9 ? ' lang' : ''}`; e.textContent = s; $('#veld').append(e); const b = { e, bij, tot: duur ? tijd.nu + duur : Infinity }; ballonnen.push(b); beeld.volg(); return b; },
  /* de naam van een speler boven zijn poppetje; de tekstballon komt daar weer boven */
  naam(bij, s, i) { const e = document.createElement('div'); e.className = `naamvlag t${i}`; e.textContent = s; $('#veld').append(e); ballonnen.push({ e, bij, tot: Infinity, vlag: 1 }); beeld.volg(); },
  ballonWeg() { while (ballonnen.length) ballonnen.pop().e.remove(); },
  volg() { for (let i = ballonnen.length - 1; i >= 0; i--) { const b = ballonnen[i]; if (tijd.nu > b.tot) { b.e.remove(); ballonnen.splice(i, 1); continue; } const q = w.naarScherm(b.bij.getWorldPosition(V3()).add(V3(0, .55, 0))), l = b.e.offsetWidth, v = !b.vlag && ballonnen.find(n => n.vlag && n.bij === b.bij); if (v) q.y -= v.e.offsetHeight + w.h * .008; const k = b.vlag ? .5 : b.e.classList.contains('l') ? .82 : b.e.classList.contains('r') ? .18 : .5; b.e.style.left = klem(q.x - l * k, 6, Math.max(6, w.w - l - 6)) + 'px'; b.e.style.top = Math.max(b.e.offsetHeight + (b.vlag ? 90 : 64), q.y) + 'px'; } },
  beurt(i, tekst, extra) { const e = $('#beurt'); if (i === null) { e.className = ''; return; } $('#beurt b').textContent = NAAM[i]; $('#beurt span').textContent = tekst; $('#beurt em').textContent = extra || ''; e.className = 'aan t' + i; },
  namen() { cameras.namen(inst.namen, inst.host); vijf.namen(inst.namen, inst.host); },
  bediening() {
    const zie = S.fase === 'samen', b = $('#bediening'); if (!zie) { b.className = ''; return; } const t = S.teams[S.aan], q = S.sm; b.className = `aan t${S.aan} ${inst.wie[S.aan]}`;
    for (const [rol, el] of [['r', '#padR'], ['k', '#padK']]) { const j = q[rol].j, e = $(el), m = mens(S.aan, j); e.classList.toggle('mens', m); e.classList.toggle('vast', !!q[rol].vast); e.classList.toggle('los', !!q.eerst && q.eerst.rol === rol); e.querySelector('b').textContent = inst.namen[S.aan * 2 + j]; e.querySelector('span').textContent = q.eerst?.rol === rol ? 'Los!' : q[rol].vast ? 'Houdt vast' : m ? (rol === 'r' ? 'richt' : 'trekt') : 'computer'; }
    const m0 = mens(S.aan, 0), m1 = mens(S.aan, 1); $('#hint').textContent = !m0 && !m1 ? 'De computer speelt' : q.wapen ? (m0 && m1 ? 'Allebei vast! Tel samen af en laat tegelijk los' : inst.aftel === 'ja' ? 'Luister naar je maatje en laat los op “Los!”' : 'Laat los wanneer je wilt, de computer doet mee') : S.terug ? 'Hou allebei vast, dan pas kan hij weg' : m0 && m1 ? 'Hou allebei vast en laat tegelijk los' : `Hou vast en ${mens(S.aan, q.r.j) ? 'schuif met je vinger' : 'trek naar achteren'}`;
  },
};

/* ---------- maten ---------- */
function maat() { const r = $('#veld').getBoundingClientRect(); w.pr = Math.min(w.pr, Math.max(1, Math.sqrt(4.2e6 / Math.max(1, r.width * r.height)))); w.maat(Math.max(2, Math.round(r.width)), Math.max(2, Math.round(r.height))); if (S.klaar) w.teken(0); }
addEventListener('resize', maat); new ResizeObserver(maat).observe($('#veld')); maat();
const film = new Film(w, boten, beeld);
const tele = new Tele({ vijf, cameras, w, boten, film, beeld, S, P, NAAM, mens, opTel, fase, uitslag, inst: () => inst });

const verras = new Verrassing({ w, boten, beeld, film, noot, S, P, fase, verder, inst: () => inst });

/* ---------- verloop van de finale ---------- */
function fase(f) { S.fase = f; S.t = 0; document.body.dataset.fase = f; beeld.bediening(); balk(); $('#bOver').hidden = !kanOver(); }
function schoon(modus) { G.start(); film.kistTerug(); tele.weg(); S.modus = modus; voor = null; stil(false); zetBoten(DICHT); document.body.classList.remove('start', 'klaar', 'tele', 'cams'); document.body.classList.toggle('tele', modus === 'tele'); beeld.namen(); beeld.beurt(null); beeld.tekst(null); beeld.titel(null); beeld.ballonWeg(); vijf.leeg(); document.body.classList.toggle('finale', modus === 'finale'); cameras.mic([true, true, true, true]); S.win = null; noot.visible = false; S.traag = 1; S.bord = S.bordweg = 0; S.teams = []; S.extra = 0; verras.nieuw(); }
function nieuw(metFilm) {
  schoon('finale'); S.teams = [0, 1].map(i => ({ noten: inst.noten[i], start: inst.noten[i], stuk: 0, schoten: 0, raak: 0, samen: 0, rol: 0 })); S.extra = 0;
  boten.forEach((b, i) => { b.heel(); b.toonNoten(S.teams[i].noten); }); beeld.stuk(); beeld.bediening();
  const los = () => { zetBoten(VER); S.hard = 1; document.body.classList.remove('film'); beeld.hud(true); S.teams.forEach((t, i) => { beeld.tel(i, t.noten); boten[i].toonNoten(t.noten); }); G.muziek('finale'); const [a, b] = S.teams; S.aan = a.noten === b.noten ? (Math.random() < .5 ? 0 : 1) : a.noten > b.noten ? 0 : 1; naarBeurt(); };
  if (metFilm) { fase('film'); document.body.classList.add('film'); beeld.hud(false); film.opening(inst.noten, los); } else los();
}
/* ---------- de host: pauze, en een schot overdoen ---------- */
let voor = null;      // alles zoals het was vlak voor het laatste schot
const kopie = t => t.map(q => ({ ...q })), kanOver = () => S.modus === 'finale' && !!voor && ['beurt', 'samen', 'vlucht', 'na', 'kist', 'gevolg', 'donder', 'eindfilm', 'einde'].includes(S.fase);
function overdoen() {
  if (!kanOver()) return; const o = voor; voor = null; stil(false); film.bezig = null; film.opruimen(); film.kistTerug(); verras.opruimen(); noot.visible = false; S.traag = 1; S.hard = 1; S.win = null; S.teams = kopie(o.teams); S.aan = o.aan; S.extra = o.extra; verras.terugNaar(o.kist);
  document.body.classList.remove('klaar', 'film', 'onweer', 'flits'); $$('.strip').forEach(q => q.remove()); beeld.ballonWeg(); beeld.beurt(null); beeld.titel(null); beeld.hud(true); zetBoten(VER);
  boten.forEach((b, i) => { b.heel(); b.zetStuk(S.teams[i].stuk, inst.treffers); b.toonNoten(Math.min(16, S.teams[i].noten)); beeld.tel(i, S.teams[i].noten); }); beeld.stuk(); G.muziek('finale'); naarBeurt(); beeld.tekst('Dat schot gaat over'); setTimeout(() => $('#tekst').textContent === 'Dat schot gaat over' && beeld.tekst(null), 1900);
}
function stil(p) { if (!!S.pauze === !!p) return; S.pauze = !!p; document.body.classList.toggle('pauze', S.pauze); $('#bPauze').textContent = p ? 'Verder' : 'Pauze'; G.pauze(S.pauze || document.hidden); if (!p && S.fase === 'samen') { for (const k in vinger) delete vinger[k]; toets = null; naarSamen(); } }      // na een pauze pakt het team het elastiek opnieuw vast
const pauzeer = () => { if (S.pauze || !['start', 'einde', 'teleklaar', 'film'].includes(S.fase)) stil(!S.pauze); };
function naarBeurt() {
  const t = S.teams[S.aan], o = S.teams[1 - S.aan]; boten.forEach((b, i) => { b.doel = -b.kant * (VER + rnd(-.4, .4)); b.trek = 0; b.hoek = 50; b.laad(i === S.aan); b.rollen(i === S.aan ? t.rol : null); b.man.forEach(m => m.vrij || m.doe('rust')); });
  verras.beurt(); if (S.bord) return naarSamen(); S.bord = 1;      // het bord komt alleen bij het eerste schot, daarna gaat het meteen door
  fase('beurt'); const [x, y] = [t.rol, 1 - t.rol].map(j => inst.namen[S.aan * 2 + j]), d = t.noten - o.noten; beeld.beurt(S.aan, `${x} richt, ${y} trekt`, !S.extra && d > 1 ? `Meeste noten: eerst ${d} schoten achter elkaar` : ''); G.speel('beurt');
}
/* Samen: r = richten (hoek in graden), k = trekken (0 tot 1) */
function naarSamen() {
  const t = S.teams[S.aan], b = boten[S.aan]; beeld.beurt(null); S.sm = { r: { j: t.rol, vast: 0, w: 50 }, k: { j: 1 - t.rol, vast: 0, w: 0 }, wapen: 0, eerst: null, tel: null, rustig: 0, bots: {} }; S.terug = 0;
  const br = !mens(S.aan, t.rol), bk = !mens(S.aan, 1 - t.rol);
  if (br && bk) { const p = denk(S.aan, rnd(42, 62), BOT); S.sm.bots = { r: { w: p.h, op: rnd(.5, .8) }, k: { w: p.k, op: rnd(.6, 1) } }; S.sm.slordig = Math.random() < .38 ? rnd(.25, .8) : rnd(0, .17); }
  else if (br) S.sm.bots = { r: { w: rnd(42, 60), op: .5 } }; else if (bk) S.sm.bots = { k: { w: denk(S.aan, rnd(42, 60), .03).k, op: .5 } };
  fase('samen'); if (S.bordweg) G.speel('beurt'); S.bordweg = 1; b.man[t.rol].doe('richt'); b.man[1 - t.rol].doe('trek');
}
const klokT = e => S.t + (e ? klem((e.timeStamp - vorig) / 1000, 0, .1) : 0);
function grijp(rol, val) { const q = S.sm; if (S.pauze || S.fase !== 'samen' || (q.eerst && q.eerst.rol === rol) || q[rol].vast) return; q[rol].vast = 1; zet(rol, val); G.speel('klik'); if (q.r.vast && q.k.vast && !q.eerst) { q.wapen = 1; q.rustig = S.t; } beeld.bediening(); }
function zet(rol, v) { const q = S.sm; if (S.fase !== 'samen' || !q[rol].vast || v === undefined) return; v = rol === 'r' ? klem(v, HMIN, HMAX) : klem(v); if (Math.abs(v - q[rol].w) > (rol === 'r' ? 1.6 : .025)) q.rustig = S.t; if (rol === 'k' && Math.abs(v - (q.piep || 0)) > .07) { q.piep = v; G.speel('rek'); } q[rol].w = v; }
function laat(rol, tm = S.t) {
  const q = S.sm; if (S.pauze || S.fase !== 'samen' || !q[rol].vast) return; q[rol].vast = 0;
  if (!q.wapen) { S.terug = 1; if (rol === 'k') q.k.w = 0; } else if (!q.eerst) { q.eerst = { rol, t: tm }; G.speel('tik'); } else return schiet(Math.abs(tm - q.eerst.t));
  beeld.bediening();
}
function schiet(dt, opTijd) {
  voor = { teams: kopie(S.teams), aan: S.aan, extra: S.extra, kist: verras.stand() };
  const t = S.teams[S.aan], b = boten[S.aan], q = S.sm, e = klem((dt - GELIJK) / .9), mooi = dt <= GELIJK && !opTijd, laatste = q.eerst ? (q.eerst.rol === 'r' ? 'k' : 'r') : 'k';
  b.hoek = klem(q.r.w + verras.schommel() + (Math.random() < .5 ? -1 : 1) * e * 9, HMIN, HMAX + 5); const k = klem(q.k.w * (1 + (Math.random() < .6 ? -1 : .8) * e * .14), .02, 1); b.rek = b.trek = Math.max(q.k.w, .1); b.katapult(0);
  const l = b.loop(); t.noten--; t.schoten++; if (mooi) t.samen++; beeld.tel(S.aan, t.noten); b.toonNoten(Math.min(t.noten, 16)); b.laatlos(); beeld.ballonWeg();
  S.n = { p: l.p.clone(), v: l.d.clone().multiplyScalar(snel(k)), t: 0, mooi }; verras.los(S.n, GR); noot.scale.setScalar(S.n.groot); noot.visible = true; noot.position.copy(l.p); w.schot(l.p, l.d, mooi); G.speel('twang'); G.speel('fluit', .15); if (mooi) G.speel('ting', .05);
  const naam = inst.namen[S.aan * 2 + q[laatste].j], tel = dt.toFixed(1).replace('.', ','); beeld.strip(opTijd ? 'Tijd is om!' : mooi ? 'Perfect samen!' : dt < .55 ? 'Bijna samen' : 'Niet samen!', l.p.clone().add(V3(0, 2.4, 0)), mooi ? 'raak' : 'mis', mooi ? 'Zuiver schot' : opTijd ? '' : `${naam} was ${tel} tel te laat`);
  b.man.forEach(m => m.doe(mooi ? 'juich' : 'vuur', .8)); boten[1 - S.aan].man.forEach(m => m.doe('schrik')); fase('vlucht');
}
const stap = (p, v, dt) => { v.y -= GR * dt; p.addScaledVector(v, dt); };
/* de computer: zoekt bij een hoek de goede kracht en zit er dan een beetje naast */
function denk(i, h, ruis) {
  const b = boten[i], doel = boten[1 - i], oud = b.hoek; b.hoek = h; doel.g.updateMatrixWorld(true); const l = b.loop(); b.hoek = oud; const goed = [], kist = verras.aan() && verras.dicht && Math.random() < .28;      // de computer gokt soms op de schatkist
  for (let k = .05; k <= 1; k += .01) { const p = l.p.clone(), v = l.d.clone().multiplyScalar(snel(k, i)); if (kist) { const q = verras.landt(p, v, GR); if (q && Math.abs(q.x - .45) < 1.2) goed.push(k); continue; } for (let q = 0; q < 400; q++) { stap(p, v, 1 / 60); if (doel.raakt(p)) { goed.push(k); break; } if (p.y < -.3 || w.eilandRaakt(p, .45)) break; } }
  const m = goed.length ? goed[goed.length >> 1] : .5; return { h, k: klem(m + (Math.random() + Math.random() + Math.random() - 1.5) * ruis * 2, .04, .98) };
}
function geraakt(waar, p) {
  const t = S.teams[S.aan], j = 1 - S.aan, o = S.teams[j], b = boten[j]; t.raak++; o.stuk = Math.min(inst.treffers, o.stuk + S.n.schade); noot.visible = false; w.schok = .9; S.traag = .22; G.speel('raak'); G.speel('bonk', .05); w.splinters(p, KLEUR[b.tag]); b.tref(o.stuk, inst.treffers, p); beeld.stuk(); beeld.au(j);
  if (waar.startsWith('man')) b.van_boord(+waar[3]); b.man.forEach(m => m.vrij || m.doe('boos', 2)); boten[S.aan].man.forEach(m => m.doe('juich')); beeld.strip(waar.startsWith('man') ? 'Man overboord!' : S.n.schade > 1 ? 'Dubbel raak!' : 'Raak!', p.clone().add(V3(0, 2.2, 0)), 'raak'); G.speel('blij', .25);
  for (let i = 0; i < 6; i++) { const a = rnd(6.28); w.deeltje('rook', { x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * 3, vy: 2 + Math.sin(a) * 3, vz: 2, g: 8, r: rnd(.12, .2), l: .9, c: '#fffaf0' }); } S.plek = p.clone(); S.was = 'raak'; fase('na');
}
function ketst(e, n) { // tegen de palmboom, de schatkist of het zand
  n.dood = 1; n.v.set(-n.v.x * .28, Math.abs(n.v.y) * .3 + 3.2, 3.4); G.speel('bonk'); if (e === 'palm') { w.wuif = tijd.nu; for (let i = 0; i < 12; i++) w.deeltje('feest', { x: rnd(-1.2, 1.4), y: rnd(4, 4.8), z: rnd(-.6, 1), vx: rnd(-2, 2), vy: rnd(0, 3), vz: rnd(0, 2), g: 3.5, wr: 1.4, r: rnd(.16, .3), l: rnd(1.4, 2.4), c: i % 2 ? '#3fae49' : '#1f8a4c' }); } beeld.strip('Boing!', n.p.clone().add(V3(0, 1.6, 0)), 'mis'); n.boing = 1;
}
function mis(p) { noot.visible = false; w.plons(p.x, p.z, 1.8); G.speel('plons'); boten[S.aan].man.forEach(m => m.doe('bah')); boten[1 - S.aan].man.forEach(m => m.doe('juich')); const m = (boten[1 - S.aan].x - p.x) * boten[S.aan].kant, ver = Math.max(1, Math.round(Math.abs(m) - 3.8)); const bijKist = verras.dicht && verras.aan() && Math.abs(p.x - .45) < 9; if (!S.n.boing) beeld.strip('Plons!', p.clone().setY(2.6), 'mis', bijKist ? `${Math.max(1, Math.round(Math.abs(p.x - .45) - 1.7))} meter naast de schatkist` : Math.abs(m) < 4.2 ? 'Net ernaast' : `${ver} meter te ${m > 0 ? 'kort' : 'ver'}`); G.speel('jammer', .3); S.plek = p.clone(); S.was = 'mis'; fase('na'); }
/* Wie de meeste noten heeft schiet door tot het gelijk staat, daarna om de beurt. */
function verder() {
  const t = S.teams[S.aan], o = S.teams[1 - S.aan]; t.rol = 1 - t.rol; if (t.stuk >= inst.treffers) return eind(1 - S.aan, 'donder'); if (o.stuk >= inst.treffers) return eind(S.aan, 'zonk');
  if (S.extra) { if (S.extra === 2) { S.extra = 1; S.aan = 1 - S.aan; return naarBeurt(); } return beslis(); }
  if (t.noten <= 0 && o.noten <= 0) return beslis(); if (t.noten <= o.noten) S.aan = 1 - S.aan; naarBeurt();
}
function beslis() { // alle kokosnoten zijn op
  const [a, b] = S.teams; if (a.stuk !== b.stuk) return eind(a.stuk < b.stuk ? 0 : 1, 'minst'); if (!S.extra && inst.gelijk === 'noten' && a.start !== b.start) return eind(a.start > b.start ? 0 : 1, 'noten');
  S.extra = 2; a.noten++; b.noten++; [a, b].forEach((t, i) => { beeld.tel(i, t.noten); boten[i].toonNoten(t.noten); }); S.aan = 1 - S.aan; beeld.tekst('Gelijk! Elk team krijgt één extra schot'); S.strip = { id: (S.strip?.id || 0) + 1, t: 'Gelijk!', s: 'raak', k: 'Elk team krijgt één extra schot', x: 0, y: 6 }; setTimeout(() => beeld.tekst(null), 2600); naarBeurt();
}
const meldEinde = (ronde, winnaar, score, punten) => dispatchEvent(new CustomEvent('piratenruzie:einde', { detail: { ronde, winnaar, score, punten, stand: inst.noten } }));
function eind(i, hoe) {
  verras.opruimen(); $('#kistje').classList.remove('aan'); S.win = i; S.hoe = hoe; fase('eindfilm'); boten.forEach(b => { b.rollen(null); b.laad(false); }); const v = boten[1 - i], b = boten[i]; const feest = () => { if (!v.zink) v.man.forEach(m => m.vrij || m.doe('bah')); film.winnaar(b, () => { fase('einde'); const t = S.teams; meldEinde(6, i, t.map(q => q.raak), [0, 0]); uitslag({ i, kop: NAAM[i] + ' winnen!', hoe: hoe === 'donder' ? `${NAAM[1 - i]} raakten een meeuw en zonken door de donderslag.` : hoe === 'zonk' ? `Ze lieten ${NAAM[1 - i]} zinken met ${t[i].raak} ${t[i].raak === 1 ? 'treffer' : 'treffers'}.` : hoe === 'minst' ? 'Alle kokosnoten zijn op en hun boot is het minst kapot.' : 'Allebei even kapot, maar zij hadden de meeste kokosnoten gespaard.', regels: t.map(q => `${q.raak} raak van ${q.schoten}, ${q.samen} keer perfect samen`), weer: nieuw }); }); };
  if (hoe === 'zonk' || hoe === 'donder') film.zinken(v, feest); else feest();
}
function uitslag({ i, kop, hoe, regels, weer, punten, score }) {
  if (punten) meldEinde(1, i, score, punten);
  const e = $('#einde'), g = i ?? 0; e.className = i === null ? 'gelijk' : 't' + g; $('#einde h2').textContent = kop; $('#einde .duo').textContent = i === null ? '' : `${inst.namen[g * 2]} en ${inst.namen[g * 2 + 1]}`; $('#einde .hoe').textContent = hoe;
  $$('#einde [data-pp]').forEach((m, k) => m.src = P['p' + (i === null ? k * 2 : g * 2 + k)]); $('#einde dl').innerHTML = regels.map((q, k) => `<div class="t${k}"><dt>${NAAM[k]}</dt><dd>${q}</dd></div>`).join(''); document.body.classList.add('klaar'); S.weer = weer; $('#nogeens').focus({ preventScroll: true });
}

/* ---------- elke tel ---------- */
let vorig = performance.now(), meet = 0, frames = 0;
function tikSamen(ech, b) {
  const q = S.sm, rest = TIJD - S.t, m = [0, 1].map(j => mens(S.aan, j)), bots = !m[0] && !m[1]; $('#klok').style.setProperty('--r', klem(rest / TIJD));
  if (toets && q[toets.rol].vast && toets.d) zet(toets.rol, q[toets.rol].w + toets.d * ech * (toets.rol === 'r' ? 24 : .5));
  for (const r in q.bots) { const x = q.bots[r]; if (S.t > x.op && !q[r].vast && !q.eerst && !x.weg) { grijp(r, r === 'r' ? 50 : .05); x.van = q[r].w; } if (q[r].vast && !x.weg) q[r].w = lerp(x.van, x.w, zacht((S.t - x.op) / (bots ? .9 : .8))); }
  // zonder aftellen: de computer laat meteen na jou los; twee computers doen het gewoon samen
  if (q.wapen && inst.aftel !== 'ja' && Object.keys(q.bots).length) {
    if (bots) { if (q.nul === undefined && S.t - q.rustig > .7) { q.nul = S.t + .1; q.wie1 = Math.random() < .5; } const a = q.nul ?? Infinity, [e1, e2] = q.wie1 ? ['r', 'k'] : ['k', 'r']; if (S.t >= a && !q.bots[e1].weg) { q.bots[e1].weg = 1; laat(e1, a); } if (S.fase === 'samen' && S.t >= a + q.slordig && q.eerst && !q.bots[e2].weg) { q.bots[e2].weg = 1; laat(e2, a + q.slordig); } }
    else { const r = Object.keys(q.bots)[0], x = q.bots[r]; if (!x.weg && q.eerst && q.eerst.rol !== r && S.t > q.eerst.t + (x.schrik ??= rnd(.02, .24))) { x.weg = 1; laat(r, S.t); } }
  }
  // alleen om te testen: de computer telt af zodra je stil houdt
  if (q.wapen && inst.aftel === 'ja' && Object.keys(q.bots).length) {
    const spreker = b.man[bots ? q.k.j : 1], stapT = bots ? .28 : .5; if (!q.tel && !q.eerst && S.t - q.rustig > (bots ? .7 : .8)) q.tel = { t0: S.t, n: -1 };
    if (q.tel) { const n = Math.floor((S.t - q.tel.t0) / stapT); if (n !== q.tel.n && n < 4) { q.tel.n = n; beeld.ballonWeg(); beeld.ballon(spreker.kop, ['Drie', 'Twee', 'Eén', 'Los!'][n], 'm', n === 3 ? 1 : stapT, 'telt' + (n === 3 ? ' los' : '')); G.speel(n === 3 ? 'los' : 'tel'); } }
    const nul = q.tel ? q.tel.t0 + 3 * stapT : Infinity;
    if (bots) { const w0 = q.bots.r, w1 = q.bots.k, a = nul + .06, c = a + q.slordig; if (q.wie1 === undefined) q.wie1 = Math.random() < .5; const [e1, e2] = q.wie1 ? ['r', 'k'] : ['k', 'r']; if (S.t >= a && !q.bots[e1].weg) { q.bots[e1].weg = 1; laat(e1, a); } if (S.fase === 'samen' && S.t >= c && q.eerst && !q.bots[e2].weg) { q.bots[e2].weg = 1; laat(e2, c); } }
    else { const r = Object.keys(q.bots)[0], x = q.bots[r]; x.fout ??= (Math.random() + Math.random() - 1) * .11; if (!x.weg && (S.t >= nul + .09 + x.fout || (q.eerst && q.eerst.rol !== r && S.t > q.eerst.t + (x.schrik ??= rnd(.3, .5))))) { x.weg = 1; laat(r, S.t); } }
  }
  if (S.fase !== 'samen') return; if (q.eerst && S.t - q.eerst.t > LAAT) return schiet(LAAT); if (rest <= 0) { q.k.w = q.k.w || .35; return schiet(LAAT, true); }
  [[q.r.j, 'richt'], [q.k.j, 'trek']].forEach(([j, wat]) => { const m = b.man[j]; if (!m.vrij && m.wat !== wat) m.doe(wat); });      // wie net terug aan boord is pakt meteen zijn taak op
  b.hoek = lerp(b.hoek, klem(q.r.w + verras.schommel(), HMIN - 6, HMAX + 5), 1 - Math.exp(-18 * ech)); b.trek = q.k.vast || q.eerst ? q.k.w : 0; pads();
}
export function tik(ech) {
  S.traag = Math.min(1, S.traag + ech * (S.traag < .5 ? .75 : 2.4)); const dt = ech * S.traag * (S.fase === 'eindfilm' ? 1.25 : 1); tijd.nu += dt; S.t += ech; const b = boten[S.aan], f = S.fase;
  boten.forEach(q => { if (q.doel !== undefined && !['film', 'eindfilm', 'einde', 'start'].includes(f) && !q.zink) q.x = lerp(q.x, q.doel, 1 - Math.exp(-1.6 * dt)); q.update(dt); });
  const K = S.kam; let p = V3(0, 6.2, 32), k = V3(0, 2.9, 0), s = 2.6, br = ['samen', 'vlucht', 'start'].includes(f) ? 1.72 : 1.4;
  if (f === 'start') { const a = tijd.nu * .16; p = V3(Math.sin(a) * 7, 5.4 + Math.sin(a * 1.7), 30); k = V3(0, 3.9, 0); }
  if (f === 'beurt') { p = V3(b.x + b.kant * 2.6, 4.8, 23); k = V3(b.x + b.kant * 1.6, 3.2, 0); s = 3; if (S.t > ($('#beurt em').textContent ? 2.8 : 2)) naarSamen(); }
  if (f === 'samen') { const sm = w.cam.aspect < 1; p = V3(b.x + b.kant * (sm ? 4.6 : 4), sm ? 6.6 : 5.6, 26); s = 6; k = V3(p.x, sm ? 7.2 : 2.2, 0); br = sm ? 1.5 : 1.72; if (verras.eff() === 'kijker') { p = V3(0, 11, sm ? 58 : 68); k = V3(0, sm ? 14 : 9.5, 0); } tikSamen(ech, b); }      // alleen je eigen boot in beeld
  if (f === 'vlucht') {
    const n = S.n; let rest = dt * 1.35; const doel = boten[1 - S.aan]; doel.g.updateMatrixWorld(true);
    while (rest > 0 && S.fase === 'vlucht') { const d = Math.min(rest, 1 / 120); rest -= d; stap(n.p, n.v, d); n.t += d; if (verras.vlucht(n)) break; const e = !n.dood && !n.kist && w.eilandRaakt(n.p); if (e) ketst(e, n); const r = !n.dood && !n.kist && doel.raakt(n.p, n.r); if (r) geraakt(r, n.p); else if (n.p.y < golf(n.p.x, n.p.z) - .1) mis(n.p); }
    noot.position.copy(n.p); noot.rotation.z -= dt * (n.mooi ? 5 : 13) * b.kant; noot.rotation.x += dt * (n.mooi ? 1 : 9); if ((S.sp = (S.sp || 0) - dt) < 0) { S.sp = .035; const wb = n.mooi ? 0 : .22 * Math.sin(n.t * 30); w.deeltje(n.mooi ? 'ster' : 'rook', { x: n.p.x, y: n.p.y + wb, z: n.p.z, g: n.mooi ? 1 : 0, r: n.mooi ? .2 : .15, groei: .1, l: .6, c: n.mooi ? '#ffd23a' : '#ffffff' }); }
    const h = Math.max(0, n.p.y - 6); p = V3(n.p.x + b.kant * 2, lerp(5.6, n.p.y, .6), 23 + h * .5); k = V3(n.p.x + b.kant * 2, 3.4 + h * .72, 0); s = 9;
  }
  if (f === 'na') { const x = S.plek.x + klem(boten[1 - S.aan].x - S.plek.x, -9, 9) * (S.was === 'raak' ? .9 : .55); p = V3(x, 5, 23); k = V3(x, 2.1, 0); s = 3.6; if (S.t > (S.was === 'raak' ? (S.teams[1 - S.aan].stuk >= inst.treffers ? 1.3 : 1.7) : 1.3)) verder(); }
  { const c = verras.tik(ech, dt); if (c) ({ p, k, s, br } = c); }
  if (S.modus === 'tele' && f !== 'film' && f !== 'start') { const c = tele.tik(ech, dt); if (c) ({ p, k, s, br } = c); }
  else if (f === 'einde') { film.feestAan(dt); const q = boten[S.win], a = Math.sin(tijd.nu * .3) * .35, sm = w.cam.aspect < 1; p = V3(q.x + q.kant * 1 + Math.sin(a) * 18, 4.6, Math.cos(a) * 19); k = V3(q.x + q.kant * 1.2, sm ? -2 : .4, 0); s = 1.6; if (w.cam.aspect < .75) { p.x = q.x + q.kant * .5 + Math.sin(a) * 9; k = V3(q.x + q.kant * .35, 2.9, 0); p.z = 16.8; br = 1.0; } }
  stippellijn(b); tele.dieren(dt);
  if (!film.update(dt)) { const e = 1 - Math.exp(-s * ech); K.p.lerp(p, S.hard ? 1 : e); K.k.lerp(k, S.hard ? 1 : e); film.cam(K.p, K.k, 32, 0, br); S.hard = 0; } else { K.p.copy(w.cam.position); K.k.copy(K.p).add(w.cam.getWorldDirection(V3()).multiplyScalar(K.p.z)); if (S.fase === 'eindfilm') K.k.set(boten[S.win ?? 0].x, 3.5, 0); }
  // het licht en het fijne deel van de zee schuiven mee met waar je kijkt
  const fx = film.bezig ? (S.fase === 'eindfilm' ? w.cam.position.x : 0) : K.k.x; w.zon.position.set(fx - 15, 27, 13); w.zon.target.position.set(fx, 0, 0); w.zeem.uniforms.midden_.value.x = fx;
  w.teken(dt); if (ballonnen.length) beeld.volg();
}
function lus(nu) {
  if (S.stop) return; requestAnimationFrame(lus); const e = Math.min(.05, (nu - vorig) / 1000); vorig = nu; if (S.pauze) return; tik(e);
  frames++; meet += e; if (meet > 2.5 && !globalThis.OPNAME) { const fps = frames / meet; if (fps < 38 && w.pr > .75) { w.pr = Math.max(.75, w.pr * .8); maat(); } else if (fps < 26 && w.zon.castShadow && w.pr <= .8) w.zon.castShadow = false; meet = frames = 0; }
}

/* ---------- vingers: één vlak om te richten, één om te trekken ---------- */
const PR = { x: 30, y: 112, r: 84 }, PK = { rust: 150, ver: 118 };
function pads() {
  const q = S.sm, a = q.r.w * Math.PI / 180, x = PR.x + Math.cos(a) * PR.r, y = PR.y - Math.sin(a) * PR.r; $('#kR').setAttribute('transform', `translate(${x} ${y})`);
  const t = q.k.vast || q.eerst ? q.k.w : 0, px = PK.rust - t * PK.ver; $('#kK').setAttribute('transform', `translate(${px} 64)`); $('#elastiek').setAttribute('d', `M168 26L${px} 58M168 102L${px} 70`); $('#elastiek').style.strokeWidth = 9 - 4 * t;
}
const meetPad = (rol, e) => { const r = (rol === 'r' ? $('#padR svg') : $('#padK svg')).getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 200; const y = (e.clientY - r.top) / r.height * 128; if (S.aan) x = 200 - x; return rol === 'r' ? Math.atan2(PR.y - y, Math.max(1, x - PR.x)) * 180 / Math.PI : (PK.rust - x) / PK.ver; };
const vinger = {}; // pointerId -> { rol, waar }
for (const [rol, el] of [['r', '#padR'], ['k', '#padK']]) {
  const p = $(el); p.addEventListener('pointerdown', e => { if (S.fase !== 'samen' || !mens(S.aan, S.sm[rol].j)) return; e.preventDefault(); try { p.setPointerCapture(e.pointerId); } catch { } vinger[e.pointerId] = { rol, f: x => meetPad(rol, x) }; grijp(rol, meetPad(rol, e)); });
}
$('#veld').addEventListener('pointerdown', e => { // met een computermaatje mag je ook gewoon in het beeld slepen
  if (S.fase !== 'samen' || inst.wie[S.aan] !== 'maatje' || opTel(S.aan, 0)) return; const rol = S.sm.r.j === 0 ? 'r' : 'k', b = boten[S.aan], r = $('#doek').getBoundingClientRect(); try { $('#veld').setPointerCapture(e.pointerId); } catch { }
  const x0 = e.clientX, y0 = e.clientY, ver = Math.min(r.width, r.height) * .42, f = rol === 'r' ? q => { const c = w.naarScherm(b.kanonPos()); return Math.atan2(c.y - (q.clientY - r.top), Math.max(1, (q.clientX - r.left - c.x) * b.kant)) * 180 / Math.PI; } : q => Math.max(0, ((x0 - q.clientX) * b.kant * .8 + (q.clientY - y0) * .6) / ver); vinger[e.pointerId] = { rol, f }; grijp(rol, f(e));
});
addEventListener('pointermove', e => { const v = vinger[e.pointerId]; if (v) zet(v.rol, v.f(e)); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { const v = vinger[e.pointerId]; if (v) { delete vinger[e.pointerId]; laat(v.rol, klokT(e)); } });
for (const e of ['#padR', '#padK', '#veld']) { $(e).addEventListener('touchstart', q => { if (S.fase === 'samen') q.preventDefault(); }, { passive: false }); $(e).addEventListener('contextmenu', q => q.preventDefault()); }
/* toetsenbord: spatie vasthouden, pijltjes om te richten of te trekken, spatie los */
let toets = null;
addEventListener('keydown', e => {
  if (e.target.closest?.('input,select,summary,textarea')) return; if (e.key === 'Escape' && S.fase === 'film') film.stop(); if (S.fase !== 'samen') return; const q = S.sm;
  if (e.key === ' ') { e.preventDefault(); if (e.repeat || toets) return; const rol = inst.wie[S.aan] === 'maatje' ? (q.r.j === 0 ? 'r' : 'k') : q.k.vast ? 'r' : 'k'; if (!mens(S.aan, q[rol].j)) return; toets = { rol, d: 0 }; grijp(rol, rol === 'r' ? 50 : .3); }
  const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d && toets) { e.preventDefault(); toets.d = toets.rol === 'k' ? -d : d; if (toets.rol === 'k' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && S.aan) toets.d *= -1; }
});
addEventListener('keyup', e => { if (!toets) return; if (e.key === ' ') { const r = toets.rol; toets = null; laat(r, klokT(e)); } else toets.d = 0; });
addEventListener('blur', () => { toets = null; }); document.addEventListener('visibilitychange', () => G.pauze(document.hidden || S.pauze));

/* ---------- knoppen ---------- */
$('#sla').addEventListener('click', () => film.stop());
$('#geluid').addEventListener('click', () => { G.start(); G.zet(!G.staat.aan); const a = G.staat.aan; $('#geluid').setAttribute('aria-pressed', a); $('#geluid').textContent = a ? 'Geluid aan' : 'Geluid uit'; });
const teleStart = f => { schoon('tele'); S.teams = []; tele.start(f); };
$('#start').addEventListener('click', () => nieuw(true)); $('#direct').addEventListener('click', () => nieuw(false)); $('#tStart').addEventListener('click', () => teleStart(true)); $('#tDirect').addEventListener('click', () => teleStart(false));
$('#nogeens').addEventListener('click', () => S.weer(false)); $('#metfilm').addEventListener('click', () => S.weer(true)); tele.weer = teleStart;
function terug() { voor = null; stil(false); if (film.bezig) { film.bezig = null; film.opruimen(); } film.kistTerug(); tele.weg(); G.muziek(null); zetBoten(DICHT); boten.forEach((b, i) => { b.heel(); b.toonNoten(inst.noten[i]); }); S.hard = 1; noot.visible = false; S.teams = []; S.aan = 0; S.modus = 'finale'; verras.nieuw(); document.body.classList.remove('finale', 'onweer', 'flits'); S.modus = 'finale'; beeld.hud(false); beeld.beurt(null); beeld.tekst(null); beeld.titel(null); beeld.ballonWeg(); vijf.leeg(); document.body.classList.remove('film', 'klaar', 'tele', 'cams'); document.body.classList.add('start'); fase('start'); }
$('#bPauze').addEventListener('click', pauzeer); $('#bOver').addEventListener('click', overdoen);
const hostkaart = maakHostkaart({ S, tele, verras, VONDST, NAAM, inst: () => inst, doe: { over: overdoen, kanOver, pauze: pauzeer, oordeel: (i, g) => { if (tele.st === 'oordeel' && tele.goed[i] !== g) $('#telt' + i).click(); } } }); setInterval(() => { if (hostvenster.open) hostkaart(); }, 120); addEventListener('piratenruzie:host', e => { if (e.detail.open) hostkaart(); });
$('#anders').addEventListener('click', terug); $('#stop').addEventListener('click', terug);

/* ---------- testinstellingen ---------- */
const TEL = { N0: [() => inst.noten[0], v => inst.noten[0] = v, 1, 16], N1: [() => inst.noten[1], v => inst.noten[1] = v, 1, 16], T: [() => inst.treffers, v => inst.treffers = v, 1, 10], V: [() => inst.vragen, v => inst.vragen = v, 1, 15] };
function vul() { beeld.namen(); for (const k in TEL) $('#u' + k).textContent = TEL[k][0](); $('#wie0').value = inst.wie[0]; $('#wie1').value = inst.wie[1]; $('#gelijk').value = inst.gelijk; $('#typtijd').value = String(inst.typ); [0, 1, 2, 3].forEach(i => $('#naam' + i).value = inst.namen[i]); $('#naam4').value = inst.host; for (const n of ['kist', 'meeuw', 'aftel']) $('#' + n).value = inst[n]; if (S.fase === 'start') boten.forEach((b, i) => b.toonNoten(inst.noten[i])); bewaar(); }
$$('[data-stap]').forEach(k => k.addEventListener('click', () => { const [n, d] = k.dataset.stap.split(','), [g, z, lo, hi] = TEL[n]; z(klem(g() + +d, lo, hi)); vul(); }));
for (const i of [0, 1]) $('#wie' + i).addEventListener('change', e => { inst.wie[i] = e.target.value; vul(); }); $('#gelijk').addEventListener('change', e => { inst.gelijk = e.target.value; vul(); }); $('#typtijd').addEventListener('change', e => { inst.typ = +e.target.value; vul(); });
[0, 1, 2, 3].forEach(i => $('#naam' + i).addEventListener('input', e => { inst.namen[i] = e.target.value.trim().slice(0, 16) || STD.namen[i]; beeld.namen(); bewaar(); })); $('#naam4').addEventListener('input', e => { inst.host = e.target.value.trim().slice(0, 20) || STD.host; beeld.namen(); bewaar(); }); $('#herstel').addEventListener('click', () => { inst = structuredClone(STD); vul(); });
for (const [k, v] of Object.entries(VONDST)) $('#kist').append(new Option(`${v.kop} (${v.goed ? 'voordeel' : 'pech'})`, k)); for (const n of ['kist', 'meeuw', 'aftel']) $('#' + n).addEventListener('change', e => { inst[n] = e.target.value; bewaar(); });
/* ---------- wat elke speler op zijn telefoon ziet, en wat hij daar doet ---------- */
/* de zeeslag zelf: de telefoon tekent hem (zee.js), wij sturen alleen waar alles is */
const rond = v => Math.round(v * 100) / 100;
function zeeVoor() {
  const f = S.fase, q = S.sm, b = boten[S.aan], n = ['vlucht', 'donder'].includes(f) ? S.n : null; if (n) { const d = n.dood ? 1 : 0; if (n.deel !== d) { n.deel = d; n.b = { id: S.teams[0].schoten + S.teams[1].schoten + d / 2, e: Date.now(), p: [rond(n.p.x), rond(n.p.y)], v: [rond(n.v.x), rond(n.v.y)], mooi: n.mooi ? 1 : 0, r: n.groot }; } }
  const e = S.fase === 'samen' || f === 'beurt' ? verras.eff() : null, m = verras.mee === 1 && ['samen', 'vlucht'].includes(f) ? verras.mw.position : null;
  return { f, aan: S.aan, x: boten.map(q => Math.round(q.x * 10) / 10), st: S.teams.map(t => t.stuk), n: S.teams.map(t => t.noten), sch: S.teams.map(t => t.schild ? 1 : 0), max: inst.treffers, h: Math.round(b.hoek * 2) / 2, k: rond(b.trek), kr: verras.kracht(), wijs: f === 'samen' && e !== 'mist' && (q.r.vast || q.eerst) ? 1 : 0, eff: e || '', kist: verras.aan() ? (verras.dicht ? 1 : 2) : 0, mw: m ? [Math.round(m.x * 5) / 5, Math.round(m.y * 5) / 5] : 0, schot: n?.b || 0, plek: ['na', 'kist'].includes(f) && S.plek ? [Math.round(S.plek.x), Math.round(S.plek.y)] : 0, was: S.was || '', strip: S.strip || 0, vondst: f === 'kist' && S.t > .5 ? verras.k : '' };
}
globalThis.RONDE = {
  doek: $('#doek'), proef: { w, boten, film, tele },
  begin(film) { if (POT) { inst.namen = POT.namen.map((n, i) => String(n || STD.namen[i]).slice(0, 16)); vul(); } if (POT?.ronde === 6) { inst.noten = POT.stand.map(n => klem(n, 1, 16)); nieuw(film); } else teleStart(film); },
  get klaar() { return ['einde', 'teleklaar'].includes(S.fase); },
  get heel() { return ['film', 'eindfilm', 'einde', 'teleklaar'].includes(S.fase) || (S.modus === 'tele' && tele.st === 'slot'); },
  get lagen() { return S.fase === 'film' || S.fase === 'eindfilm' ? '.ballon,.naamvlag,.strip,#kaart,#tekst,#rondetitel' : this.klaar ? '#einde section' : S.modus === 'tele' ? tele.st === 'slot' ? '#stand .team,#tekst,.strip' : '.naamvlag,.ballon,.strip' : '.ballon,.strip,#vondst,#tekst'; },
  scherm(n) {
    const i = n >> 1, j = n % 2, maatje = inst.namen[n ^ 1], f = S.fase; if (f === 'film') return { beeld: true, film: S.modus === 'tele' ? 'r1' : 'r6', kop: '' }; if (S.pauze) return { kop: 'Pauze', sub: 'Alles staat even stil.' };
    if (S.modus === 'tele') return tele.scherm(n, maatje);
    if (!S.teams.length || f === 'start') return null; const wij = i === S.aan, t = S.teams[S.aan], q = S.sm;
    if (f === 'eindfilm') return { beeld: true, film: film.naam, kop: '' }; if (f === 'einde') return { beeld: true, kop: S.win === i ? 'Jullie winnen!' : `${NAAM[S.win]} winnen`, uit: { win: S.win, eind: 1 } };
    const zee = zeeVoor(), richt = j === t.rol, uitleg = { r: `Schuif over de boog. ${maatje} trekt.`, k: `Trek de kokosnoot naar achteren. ${maatje} richt.` };
    const gebeurt = { vlucht: 'Daar gaat hij!', na: S.was === 'raak' ? 'Raak!' : 'Mis!', kist: 'De schatkist!', gevolg: 'De schatkist!', donder: 'O nee, een meeuw!' }[f];
    if (!wij) return { beeld: true, zee, rol: 'Kijk mee', kop: gebeurt || `${NAAM[S.aan]} schieten`, sub: gebeurt ? '' : 'Hopen dat ze missen!' };
    const rol = richt ? 'Jij richt' : 'Jij trekt', aan = 1; if (f !== 'samen') return { beeld: true, zee, rol, aan, kop: f === 'beurt' ? 'Laat straks tegelijk los!' : gebeurt, sub: f === 'beurt' ? `${maatje} ${richt ? 'trekt' : 'richt'}. Tel samen hardop af.` : '' };
    const r = richt ? 'r' : 'k', los = q.eerst?.rol === r; return { beeld: true, zee, rol, aan, [richt ? 'boog' : 'trek']: { w: Math.round((richt ? q.r.w : q.k.w) * 100) / 100, min: HMIN, max: HMAX, spiegel: i, vast: q[r].vast, los, id: S.teams[0].schoten + S.teams[1].schoten }, kop: los ? 'Los!' : q.wapen ? 'Tel af en laat tegelijk los!' : q[r].vast ? `Wacht op ${maatje}` : richt ? 'Hou vast en richt' : 'Hou vast en trek', sub: q[r].vast || los ? '' : uitleg[r], klok: { r: TIJD - S.t, van: TIJD } };
  },
  doe(n, wat, x, geleden = 0) {
    if (S.modus === 'tele') { if (wat === 'typ') tele.antwoord(n, x); return; }
    if (S.fase !== 'samen' || n >> 1 !== S.aan) return; const rol = n % 2 === S.teams[S.aan].rol ? 'r' : 'k', v = Number(x);
    if (wat === 'grijp' && Number.isFinite(v)) grijp(rol, v); if (wat === 'zet' && Number.isFinite(v)) zet(rol, v); if (wat === 'laat') laat(rol, S.t - geleden);
  },
};
if (POT) { const fin = POT.ronde === 6, n = fin ? 'De finale' : 'Telepathie', li = $$('#rondes li'); document.body.classList.add('site'); $('#titel h1').textContent = $('#rondes').dataset.host = n; li.forEach((e, i) => { if (i !== (fin ? 2 : 0)) e.style.display = 'none'; }); $('#begin_ form').dataset.host = 'Instellingen'; for (const k of fin ? ['V', 'typtijd'] : ['N0', 'N1', 'T', 'gelijk', 'kist', 'meeuw', 'aftel']) { const e = $('#u' + k) || $('#' + k); (e.closest('label') || e.closest('.st').parentNode).style.display = 'none'; } }
vul(); S.hard = 1; S.klaar = 1; document.body.classList.remove('laadt');
if (location.hash === '#test') { S.stop = 1; window.SP = { overdoen, pauzeer, kanOver, hostkaart, verras, geraakt, cameras, vijf, S, w, boten, film, get inst() { return inst; }, tik, nieuw, beeld, tijd, fase, terug, tele, teleStart, eind, grijp, zet, laat, bot: v => BOT = v }; }
/* de pagina zelf mag nooit scrollen, ook niet als iemand typt terwijl een venster nog in of uit beeld schuift */
addEventListener('scroll', e => { const d = e.target === document ? document.documentElement : e.target; if ((d === document.body || d === document.documentElement || d.id === 'veld') && d.scrollTop + d.scrollLeft) d.scrollTop = d.scrollLeft = 0; }, true);
requestAnimationFrame(t => { vorig = t; lus(t); });
