// Ronde 3: Ooglapjes. De één stuurt zonder iets te zien, de ander wijst de weg.
import { Wereld, V3, golf, tijd, lerp, zacht, klem, rnd } from '../../basis/wereld.js?v=44';
import { KLEUR } from '../../basis/boot.js?v=44';
import { VrijDek } from '../../basis/dek.js?v=44';
import { plaatjes } from '../../basis/plaatjes.js?v=44';
import { telefoon, TEAMS, begin, einde } from '../../basis/ploeg.js?v=44';
import * as geluid from '../../basis/geluid.js?v=44';
import { cameras } from '../../basis/camera.js?v=44';
import { Spelers } from '../../basis/spelers.js?v=44';
import { tweeParcoursen } from './parcours.js?v=44';
import { Vaart, wijs, VAAR } from './varen.js?v=44';
import { Baan, Spoor, stuurwiel, zeeVoorVaren, lapPlaatjes, lapjesOp, lapjesAf, zetNeer, houVast } from './dingen.js?v=44';
import { Film } from './film.js?v=44';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], speel = geluid.speel, B = document.body, rustig = matchMedia('(prefers-reduced-motion:reduce)').matches;
const el = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; if (x !== undefined) e.textContent = x; return e; };

/* ---------- instellingen ---------- */
const kreeg = begin(), START = { wie0: 'duo', wie1: 'duo', tijd: 90, niveau: 'normaal', eerst: 'loten', namen: kreeg.namen }, SLEUTEL = 'piratenruzie-ronde3';
let I = { ...START, namen: [...START.namen] }; try { const o = JSON.parse(localStorage.getItem(SLEUTEL)); if (o) I = { ...I, ...o, namen: globalThis.PIRATENRUZIE?.namen ? I.namen : I.namen.map((n, i) => String(o.namen?.[i] || n).slice(0, 16)) }; } catch {}
const naam = n => I.namen[n].trim() || START.namen[n];
function toonInst() { for (const k of ['wie0', 'wie1', 'niveau', 'eerst']) { $('#' + k).value = I[k]; if (!$('#' + k).value) $('#' + k).value = I[k] = START[k]; } I.tijd = klem(Math.round(I.tijd / 15) * 15 || 90, 30, 240); $('#uT').textContent = I.tijd + ' s'; I.namen.forEach((n, i) => $('#naam' + i).value = n); }
const bewaar = () => { try { localStorage.setItem(SLEUTEL, JSON.stringify(I)); } catch {} };
for (const k of ['wie0', 'wie1', 'niveau', 'eerst']) $('#' + k).onchange = e => { I[k] = e.target.value; bewaar(); };
for (let i = 0; i < 4; i++) $('#naam' + i).oninput = e => { I.namen[i] = e.target.value; bewaar(); };
$$('[data-stap]').forEach(b => b.onclick = () => { I.tijd = klem(I.tijd + +b.dataset.stap, 30, 240); $('#uT').textContent = I.tijd + ' s'; bewaar(); });
$('#herstel').onclick = () => { I = { ...START, namen: [...START.namen] }; toonInst(); bewaar(); }; $('#inst').onsubmit = e => e.preventDefault(); toonInst();

/* ---------- de wereld ---------- */
const w = new Wereld($('#doek')); zeeVoorVaren(w); w.omgeving(); const PL = plaatjes(w), LAP = lapPlaatjes(w), touch = matchMedia('(pointer:coarse)').matches; w.pr = Math.min(devicePixelRatio || 1, touch ? 1.6 : 2); if (touch) w.zon.shadow.mapSize.set(1024, 1024);
const thuisland = w.land.map(l => l.clone()), sier = [...w.eilanden, w.palm, w.kist];
const DEK = { mast: -.8 }, boten = [new VrijDek(w, 'k', 1, 0, DEK), new VrijDek(w, 'b', 1, 1, DEK)]; boten.forEach(b => { b.wiel = stuurwiel(); b.wiel.position.set(1.0, b.i.dek, 0); b.in.add(b.wiel); b.bijPlons = () => speel('plons'); });
const kaal = b => { b.toonNoten(0); b.d.kanon.visible = false; b.d.mand.visible = false; } /* geen katapult en geen mand in deze ronde */, spoor = new Spoor(w), wijsvak = $('#wijs');
const maat = () => { const r = wijsvak.getBoundingClientRect(); if (r.width > 2 && r.height > 2) w.maat(r.width | 0, r.height | 0); const s = $('#stuur').getBoundingClientRect(); $('#stuur').classList.toggle('breed', s.width > s.height * .95); $('#stuur').classList.toggle('smal', s.width < 520); }; new ResizeObserver(maat).observe(wijsvak); new ResizeObserver(maat).observe($('#stuur'));
/* het scherm voor de kijkers: links de boot, rechts de spelers groot in beeld */
const wand = new Spelers($('#spelersvak')); wand.ruimte = () => { const r = innerWidth > innerHeight ? Math.max(8, innerHeight * .014) : 8; return { boven: r, onder: r + 6, links: r, rechts: r }; };
if (!touch) { B.dataset.zicht = 'kijk'; $$('#zicht button').forEach(q => q.setAttribute('aria-pressed', q.dataset.z === 'kijk')); }
let S = { fase: 'laad' };
const fase = f => { S.fase = f; B.dataset.fase = f; B.classList.toggle('film', f === 'film'); cams(); maat(); };
function cams() { // camera's: wie stuurt en wie wijst staan groot
  const f = S.fase, w = S.einde?.winnaar; cameras.namen([0, 1, 2, 3].map(naam)); if (f === 'bord' || f === 'spel') { const [a, b] = TEAMS[S.team].spelers, st = S.stuurt[S.team] ? b : a, wi = st === a ? b : a, rol = { [st]: 'Stuurt blind', [wi]: 'Wijst de weg' }; cameras.rollen(rol); if (B.dataset.zicht === 'kijk') wand.toon({ groot: [st, wi], midden: ['host'], klein: TEAMS[1 - S.team].spelers, rol }); else wand.weg(); return; }
  wand.weg();
  cameras.rollen(f === 'uitslag' && w !== null && w !== undefined ? { [w * 2]: 'Winnaar', [w * 2 + 1]: 'Winnaar' } : {});
}
function thuis() { // de vaste plek met het palmeilandje: menu, animatie en uitslag
  S.baan?.weg(); S.baan = null; sier.forEach(m => m.visible = true); w.land.forEach((l, i) => l.copy(thuisland[i])); w.zeem.uniforms.midden_.value.set(0, 0, 0); licht(0, 0); spoor.leeg(); w.koers.forEach(k => k.set(1, 0)); w.cam.fov = 32; w.cam.updateProjectionMatrix();
  boten.forEach((b, i) => { b.g.rotation.order = 'XYZ'; b.kant = i ? -1 : 1; b.in.scale.x = b.kant; b.x0 = -b.kant * 9.6; b.man.forEach(m => { lapjesAf(m); m.kijkY = 0; }); b.heel(); kaal(b); b.wiel.visible = false; b.man.forEach((m, j) => zetNeer(m, V3([1.95, -.45][j], b.i.dek + .05, [.3, .5][j]))); });
}
const licht = (x, z) => { w.zon.position.set(x - 15, 27, z + 13); w.zon.target.position.set(x, 0, z); };

/* ---------- roepwoorden en ballonnen ---------- */
const roepers = $('#roepers'), zwevend = []; const kopVan = m => m.kop.getWorldPosition(V3());
function volg(z) { const r = wijsvak.getBoundingClientRect(), p = kopVan(z.m); p.y += z.op; const s = w.naarScherm(p); z.e.style.left = klem(r.left + s.x, z.rand, innerWidth - z.rand) + 'px'; z.e.style.top = Math.max(z.boven, r.top + s.y) + 'px'; }
function zweef(k, tekst, m, duur, op) { const e = el('div', k, tekst); roepers.append(e); const z = { e, m, op, tot: tijd.nu + duur }; z.rand = Math.min(innerWidth / 2, e.offsetWidth / 2 + 10); z.boven = e.offsetHeight * (k === 'ballon' ? 1 : .5) + 62; zwevend.push(z); volg(z); return z; }
const ballon = (t, m, d) => zweef('ballon', t, m, d, 1.35), roep = (t, m, d = 1.5) => zweef('strip', t, m, d, 1.9);
function strip(t, mis, waar) { for (const v of waar || ['#wijs', '#stuur']) { const r = $(v).getBoundingClientRect(); if (r.width < 4) continue; const e = el('div', 'strip' + (mis ? ' mis' : ''), t); e.style.left = r.left + r.width / 2 + 'px'; e.style.top = r.top + r.height * .44 + 'px'; e.style.fontSize = Math.min(r.width / (t.length * .62 + 1), r.height * .2, 120) + 'px'; e.style.webkitTextStrokeWidth = '.2em'; roepers.append(e); setTimeout(() => e.remove(), 1500); } }
const wisRoepers = () => { roepers.replaceChildren(); zwevend.length = 0; };

/* ---------- het stuur, gas en rem ---------- */
const spaken = $('#spaken'); for (let i = 0; i < 8; i++) { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('transform', `rotate(${i * 45})`); g.innerHTML = `<rect x="-3.200" y="-34" width="6.400" height="28" rx="2" fill="#a9683a" stroke="#1d2150" stroke-width="1.600"/><rect x="-4" y="-48" width="8" height="15" rx="4" fill="${i ? '#c98a52' : '#ff7d1a'}" stroke="#1d2150" stroke-width="1.600"/>`; spaken.append(g); }
const M = { hoek: 0, vast: null, toets: {}, gas: false, rem: false }, MAX = 125, wiel = $('#wiel'), wielen = $$('#wiel svg use,#roer svg use');
const hoekVan = e => { const r = wiel.querySelector('svg').getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
wiel.onpointerdown = e => { e.preventDefault(); wiel.setPointerCapture(e.pointerId); M.vast = { id: e.pointerId, a: hoekVan(e) }; }; wiel.onpointermove = e => { if (M.vast?.id !== e.pointerId) return; const a = hoekVan(e); let d = a - M.vast.a; if (d > 180) d -= 360; if (d < -180) d += 360; M.vast.a = a; M.hoek = klem(M.hoek + d, -MAX, MAX); };
wiel.onpointerup = wiel.onpointercancel = wiel.onlostpointercapture = e => { if (M.vast?.id === e.pointerId) M.vast = null; };
for (const k of ['gas', 'rem']) { const b = $('#' + k); b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); M[k] = true; }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { M[k] = false; }; b.oncontextmenu = e => e.preventDefault(); }
const TOETS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'g', KeyW: 'g', ArrowDown: 'm', KeyS: 'm', Space: 'm' };
addEventListener('keydown', e => { const t = TOETS[e.code]; if (!t || S.fase !== 'spel') return; e.preventDefault(); M.toets[t] = true; }); addEventListener('keyup', e => { const t = TOETS[e.code]; if (t) M.toets[t] = false; }); const laatLos = () => { M.ver = null; M.toets = {}; M.gas = M.rem = false; M.vast = null; }; addEventListener('blur', laatLos);
function bediening(dt) {
  const V = S.V, wie = telefoon(TEAMS[S.team].spelers[S.stuurt[S.team]]) ? 'duo' : I['wie' + S.team]; let uit;
  if (wie === 'bot') { const a = wijs(V); M.hoek = lerp(M.hoek, a.stuur * MAX, 1 - Math.exp(-dt * 7)); uit = { gas: a.gas * .86, rem: a.rem }; }
  else if (M.ver) { M.hoek = lerp(M.hoek, M.ver.stuur * MAX, 1 - Math.exp(-dt * 16)); uit = { gas: M.ver.gas, rem: M.ver.rem }; }
  else { const r = (M.toets.r ? 1 : 0) - (M.toets.l ? 1 : 0); if (r) M.hoek = klem(M.hoek + r * dt * (Math.sign(M.hoek) === -r ? 480 : 240), -MAX, MAX); else if (!M.vast) M.hoek *= Math.exp(-dt * 4.5); uit = { gas: M.gas || M.toets.g ? 1 : 0, rem: M.rem || M.toets.m ? 1 : 0 }; }
  const s = klem(M.hoek / MAX, -1, 1); return { stuur: Math.sign(s) * Math.abs(s) ** 1.15, ...uit };
}

/* ---------- het verloop ---------- */
function menu() { stopSpel(); thuis(); fase('menu'); geluid.muziek('thema'); boten.forEach(b => b.man.forEach(m => m.doe('dans'))); boten.forEach(b => lapjesOp(b.man[0])); }
function stopSpel() { S.film?.stop(); S.film = null; S.V = null; S.loopt = false; wisRoepers(); laatLos(); M.hoek = 0; clearTimeout(S.wacht); $('#stuur').classList.remove('schud'); }
function speelRonde(metFilm) {
  geluid.start(); speel('klik'); stopSpel(); S.zaad = (Math.random() * 1e9 | 0) + 1; S.banen = tweeParcoursen(I.tijd, I.niveau, S.zaad); S.orde = I.eerst === 'loten' ? (Math.random() < .5 ? [0, 1] : [1, 0]) : +I.eerst ? [1, 0] : [0, 1]; S.uit = [null, null]; S.beurt = 0; S.stuurt = [0, 0];
  if (metFilm) { thuis(); boten[1].g.visible = false; boten[1].x = 900; fase('film'); geluid.muziek('thema'); S.film = new Film({ w, kaal, boot: boten[0], spoor, rustig, roep, ballon, titel: a => $('#rondetitel').classList.toggle('aan', a), klaar: () => { stopSpel(); bord(); } }); } else bord();
}
function bemand(b, stuurt) { const j = stuurt, [a, c] = [b.man[j], b.man[1 - j]]; zetNeer(a, V3(-.12, b.i.dek + .05, 0)); zetNeer(c, V3(2.2, b.i.dek + .05, 0)); lapjesOp(a); lapjesAf(c); b.wiel.visible = true; }
function bord() { // wie doet wat, en welk parcours
  stopSpel(); const t = S.team = S.orde[S.beurt], T = TEAMS[t], P = S.P = S.banen[S.beurt]; sier.forEach(m => m.visible = false); S.baan?.weg(); w.land.forEach(l => l.set(0, 0, 0, 0)); S.baan = new Baan(w, P); S.baan.geraakt = () => S.loopt && speel('noot');
  boten.forEach((b, i) => { b.kant = 1; b.in.scale.x = 1; b.g.rotation.order = 'YZX'; b.heel(); kaal(b); b.g.visible = i === t; if (i !== t) b.x = b.z = 9999; }); w.schip.forEach(q => q.w = 0); S.V = new Vaart(P); spoor.leeg(); S.camh = S.V.h; S.kaart = null; bemand(boten[t], S.stuurt[t]); boten[t].man.forEach(m => m.doe('rust'));
  const s = $('#bord section'); s.className = 'team t' + t; s.querySelector('h2').textContent = T.naam; const ander = S.uit[1 - t]; s.querySelector('.vorig').textContent = ander ? `${TEAMS[1 - t].naam} kwamen ${ander.meters} meter ver. Dit parcours gaat anders, maar is even moeilijk.` : `Jullie beginnen. ${I.tijd} seconden om zo ver mogelijk te komen, binnen de boeien.`;
  rollen(); fase('bord'); geluid.muziek('spel'); speel('beurt'); if (I['wie' + t] === 'bot') S.wacht = setTimeout(aftellen, 3200);
}
function rollen() { const t = S.team, [a, b] = TEAMS[t].spelers, st = S.stuurt[t] ? b : a, wi = S.stuurt[t] ? a : b, k = $$('#bord .speler'); S.namen = [naam(st), naam(wi)]; k.forEach((e, i) => { e.className = 'speler t' + t; e.querySelector('img').src = i ? PL['p' + wi] : LAP[st]; e.querySelector('b').textContent = S.namen[i]; }); $('#wissel').hidden = I['wie' + t] === 'bot'; $('.toetsuitleg').hidden = telefoon(st); }
$('#wissel').onclick = () => { speel('klik'); S.stuurt[S.team] ^= 1; bemand(boten[S.team], S.stuurt[S.team]); rollen(); cams(); };
function aftellen() {
  if (S.fase !== 'bord') return; clearTimeout(S.wacht); geluid.start(); speel('klik'); const t = S.team, st = TEAMS[t].spelers[S.stuurt[t]]; laatLos(); M.hoek = 0; $('#stuur').classList.remove('t0', 't1'); $('#stuur').classList.add('t' + t); $('#teamkaart').className = 'team t' + t; $('#teamkaart h2').textContent = TEAMS[t].naam; $('#blind').src = LAP[st]; $('#blindnaam').textContent = S.namen[0]; $('#stuur .speler').className = 'speler t' + t;
  zeg(null); S.rest = I.tijd; S.loopt = false; S.tel = 3.4; S.telt = 4; fase('spel'); hud(true); document.activeElement?.blur?.();
}
$('#varen').onclick = aftellen;
function zeg(t, sub) { const p = $('#luister'), [a, b] = p.children, wijst = I['wie' + S.team] === 'wijs'; p.classList.toggle('roept', !!t); a.textContent = t || 'Jij ziet niets!'; b.textContent = t ? sub || '' : wijst ? 'De computer wijst de weg.' : I['wie' + S.team] === 'bot' ? 'De computer stuurt.' : `Luister goed naar ${S.namen[1]}.`; }
function computerWijst(dt) { // om in je eentje het stuurscherm te testen
  if ((S.zegt = (S.zegt || 0) - dt) > 0) return; S.zegt = .4; if (S.V.klap) return zeg('Oeps!', 'Even wachten'); const a = wijs(S.V), h = Math.abs(a.stuur), k = a.stuur < 0 ? 'links' : 'rechts'; zeg(h < .16 ? 'Rechtdoor' : h < .55 ? 'Beetje ' + k : 'Naar ' + k + '!', a.rem ? 'Rem af!' : S.V.v < a.doel - 1 ? 'Geef gas' : 'Goed zo');
}
let meldTot = 0; function meld(t, fout, duur = 1.8) { const m = $('#melding'); if (t) m.textContent = t; m.classList.toggle('fout', !!fout); m.classList.toggle('aan', !!t); meldTot = t ? tijd.nu + duur : 0; }

function nieuws(n) {
  const b = boten[S.team], V = S.V, [st, wi] = S.stuurt[S.team] ? [b.man[1], b.man[0]] : b.man;
  if (n.soort === 'klap') { meld(null); speel('bots'); strip('Boem!', false, ['#wijs', '#stuur']); w.splinters(V3(n.x, 1.4, n.z), KLEUR[b.tag], 16); w.plons(n.x, n.z, 1.3); if (!rustig) w.schok = .8; S.baan.trilPalm(n.d); st.doe('schrik', 1.6); if (n.kracht > 5) b.van_boord(b.man.indexOf(wi)); else wi.doe('schrik', 1.6); b.duw = { t: tijd.nu, k: 1 }; schud(); }
  else if (n.soort === 'golf') { speel('golf'); strip('Terug!', true); meld('Een golf spoelt je terug naar het parcours', true, 2.4); w.plons(V.x, V.z, 2.2); st.doe('schrik', 1.6); wi.doe('schrik', 1.6); schud(); }
  else if (n.soort === 'land') { w.plons(n.x, n.z, 1.8); speel('plons'); } else if (n.soort === 'verder') { st.doe('rust'); speel('ting'); meld('Verder!', false, .9); }
  else if (n.soort === 'schraap') { speel('bonk'); for (let i = 0; i < 6; i++) w.deeltje('ster', { x: n.x, y: 1, z: n.z, vx: rnd(-3, 3), vy: rnd(1, 5), vz: rnd(-3, 3), g: 6, r: rnd(.1, .2), l: .5, c: '#ffd23a' }); schud(); }
  else if (n.soort === 'ton') { speel('bonk'); S.baan.raakTon(n.d, n.nx, n.nz, V.v); w.splinters(V3(n.x, 1, n.z), ['#a9683a', '#ffc53a'], 6); strip('Bonk!', false, ['#wijs']); st.doe('schrik', .6); }
  else if (n.soort === 'eraf') { speel('jammer'); meld('Buiten de boeien! Meters tellen niet', true, 99); } else if (n.soort === 'erop') { speel('ting'); meld('Weer op het parcours', false, 1.1); }
  else if (n.soort === 'honderd') { speel('blij'); strip(n.m + ' meter!', false, ['#wijs']); wi.doe('juich', 1.4); }
  else if (n.soort === 'finish') { speel('toeter'); S.loopt = false; S.binnen = I.tijd - S.rest; const q = S.baan.schat.position; w.feest(V.x, 5, V.z, 90); w.feest(q.x, 4, q.z, 60); strip('Finish!'); afloop(); }
}
function schud() { const s = $('#stuur'); s.classList.remove('schud'); void s.offsetWidth; s.classList.add('schud'); try { if (!rustig) navigator.vibrate?.(120); } catch {} }
function afloop() { const V = S.V, t = S.team; S.uit[t] = { meters: V.meters, van: S.P.meters, binnen: V.klaar ? S.binnen : null, botsingen: V.botsingen }; laatLos(); S.na = 2.8; boten[t].man.forEach(m => { if (!m.vrij) m.doe(V.klaar || V.meters > 60 ? 'juich' : 'bah'); }); }
function volgende() { S.na = 0; if (S.beurt === 0) { S.beurt = 1; bord(); } else uitslag(); }
function uitslag() {
  const [a, b] = S.uit; let win = a.meters === b.meters ? null : a.meters > b.meters ? 0 : 1; if (win === null && a.binnen !== null && b.binnen !== null && Math.abs(a.binnen - b.binnen) > .05) win = a.binnen < b.binnen ? 0 : 1; // allebei gefinisht: snelste wint
  const u = S.einde = einde(3, win, [a.meters, b.meters]); stopSpel(); thuis(); boten.forEach((q, i) => { lapjesOp(q.man[S.stuurt[i]]); q.man.forEach(m => m.doe(win === null || win === i ? 'dans' : 'bah')); q.wiel.wiel.rotation.x = 0; }); fase('uitslag'); geluid.muziek('feest'); speel('toeter');
  const d = $('#uitslag .winst'), ps = win === null ? [PL.s0, PL.s1] : TEAMS[win].spelers.map(n => PL['p' + n]); d.className = 'winst' + (win === null ? '' : ' t' + win); d.querySelectorAll('img').forEach((e, i) => e.src = ps[i]); $('#uitslag h2').textContent = win === null ? 'Gelijkspel!' : TEAMS[win].naam + ' winnen!'; const v = Math.abs(a.meters - b.meters); $('#uitslag p').textContent = win === null ? 'Precies even ver gevaren.' : v ? `Met ${v} meter voorsprong.` : 'Allebei gefinisht, maar zij waren sneller.';
  $('#uitslag dl').replaceChildren(...[0, 1].map(i => { const r = S.uit[i], e = el('div', 't' + i), n = el('dd', 'n'); for (let k = 0; k < u.punten[i]; k++) { const m = el('img'); m.src = PL.noot; m.alt = ''; n.append(m); } n.append(el('span', '', `${u.punten[i]} ${u.punten[i] === 1 ? 'kokosnoot' : 'kokosnoten'}` + (u.stand[i] !== u.punten[i] ? `, samen ${u.stand[i]}` : ''))); e.append(el('dt', '', TEAMS[i].naam), el('dd', 'm', r.meters + ' m'), el('dd', '', (r.binnen !== null ? `Finish in ${r.binnen.toFixed(1).replace('.', ',')} s, ` : `van ${r.van} m, `) + (r.botsingen === 1 ? '1 botsing' : r.botsingen + ' botsingen')), n); return e; }));
  S.feest = 0;
}
$('#start').onclick = $('#metfilm').onclick = () => speelRonde(true); $('#direct').onclick = $('#nogeens').onclick = () => speelRonde(false); $('#terug').onclick = $('#stop').onclick = () => { speel('klik'); menu(); }; $('#sla').onclick = () => { stopSpel(); bord(); };
$('#geluid').onclick = e => { geluid.start(); const a = !geluid.staat.aan; geluid.zet(a); e.target.textContent = a ? 'Geluid aan' : 'Geluid uit'; e.target.setAttribute('aria-pressed', a); };
$$('#zicht button').forEach(b => b.onclick = () => { B.dataset.zicht = b.dataset.z; $$('#zicht button').forEach(q => q.setAttribute('aria-pressed', q === b)); laatLos(); wisRoepers(); cams(); maat(); });

/* ---------- beeld van het spel ---------- */
const klokken = $$('.klok'), klokb = $$('#tijd b,#tijd2 b'); let oudeTijd = -1, oudeM = -1, kaartT = 0;
function hud(nu) {
  const V = S.V, s = Math.max(0, Math.ceil(S.rest - .001)); klokken.forEach(k => k.style.setProperty('--r', klem(S.rest / I.tijd))); if (s !== oudeTijd || nu) { oudeTijd = s; klokb.forEach(b => b.textContent = s); $$('#tijd,#tijd2').forEach(e => e.classList.toggle('haast', s <= 10 && S.loopt)); if (S.loopt && s <= 5 && s > 0) speel('tik'); }
  if (V.meters !== oudeM || nu) { oudeM = V.meters; $('#meters').textContent = V.meters + ' m'; $('#van').textContent = 'van ' + S.P.meters + ' m'; $('#teamkaart').style.setProperty('--p', klem((V.i - S.P.start) / S.P.meters)); }
  if (meldTot && tijd.nu > meldTot) meld(null); if ((kaartT -= 1) < 0 || nu) { kaartT = 7; kaart(); }
}
function kaart() { // kaartje: crème is nog te varen, teamkleur is gevaren
  const c = $('#kaart'), g = c.getContext('2d'), P = S.P, V = S.V; if (!S.kaart) { let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (let i = 0; i < P.N; i++) { a = Math.min(a, P.x[i]); b = Math.max(b, P.x[i]); d = Math.min(d, P.z[i]); e = Math.max(e, P.z[i]); } const s = Math.min(460 / (b - a), 164 / (e - d)); S.kaart = { s, x: 260 - (a + b) / 2 * s, y: 110 - (d + e) / 2 * s }; }
  const k = S.kaart, X = i => k.x + P.x[i] * k.s, Y = i => k.y + P.z[i] * k.s, lijn = (kl, br, f) => { g.strokeStyle = kl; g.lineWidth = br; g.beginPath(); let aan = false; for (let i = P.start; i <= P.eind; i++) { if (f(i)) { aan ? g.lineTo(X(i), Y(i)) : g.moveTo(X(i), Y(i)); aan = true; } else aan = false; } g.stroke(); };
  g.clearRect(0, 0, 520, 220); g.lineJoin = g.lineCap = 'round'; lijn('#1d2150', 21, () => 1); lijn('#fff3dc', 14, () => 1); lijn(S.team ? '#ffc01f' : '#e0352b', 14, i => V.gehad[i]); const e = P.eind; g.fillStyle = '#ff7d1a'; g.strokeStyle = '#1d2150'; g.lineWidth = 4; g.beginPath(); g.arc(X(e), Y(e), 12, 0, 7); g.fill(); g.stroke();
  g.save(); g.translate(k.x + V.x * k.s, k.y + V.z * k.s); g.rotate(-V.h); g.beginPath(); g.moveTo(20, 0); g.lineTo(-13, 12); g.lineTo(-7, 0); g.lineTo(-13, -12); g.closePath(); g.fillStyle = '#fff'; g.lineWidth = 5; g.stroke(); g.fill(); g.restore();
}
function zetBoot(dt) { // de boot volgt het rekenwerk uit varen.js en deint op de golven
  const V = S.V, b = boten[S.team], c = Math.cos(V.h), s = Math.sin(V.h), hoog = V.klap ? V.hoog || 0 : 0; b.x = V.x; b.z = V.z; b.draai = V.h; b.til = hoog; b.update(dt); const f = golf(V.x + c * 2.6, V.z - s * 2.6), a = golf(V.x - c * 2.6, V.z + s * 2.6), l = golf(V.x - s * 1.2, V.z - c * 1.2), r = golf(V.x + s * 1.2, V.z + c * 1.2), acc = (V.v - (S.vv ?? V.v)) / Math.max(dt, .001); S.vv = V.v;
  S.kn = lerp(S.kn || 0, klem(acc * .012, -.07, .07) + klem(V.v / 10) * .035, 1 - Math.exp(-dt * 4)); S.he = lerp(S.he || 0, V.om * V.v * .022, 1 - Math.exp(-dt * 4)); const w1 = b.duw ? Math.sin((tijd.nu - b.duw.t) * 7) * Math.exp(-(tijd.nu - b.duw.t) * 2.2) * .16 : 0;
  b.g.position.set(V.x, (f + a + l + r) / 4 * .85 + hoog, V.z); b.g.rotation.set(Math.atan2(l - r, 2.4) * -.5 + S.he, V.h, Math.atan2(f - a, 5.2) * .75 + S.kn + w1); b.g.updateMatrixWorld(true); w.koers[S.team].set(c, s); w.schip[S.team].w = klem(1 - hoog); b.wiel.wiel.rotation.x = M.hoek / 180 * Math.PI * 1.4;
  const j = S.stuurt[S.team], st = b.man[j], wi = b.man[1 - j]; if (!st.vrij) { st.g.rotation.y = 0; st.kijkY = -M.hoek / MAX * .3; houVast(st, b.wiel.wiel.rotation.x); } if (!wi.vrij) { wi.g.rotation.y = S.fase === 'bord' ? -.5 : 0; if (wi.wat === 'rust') wi.doe('kijk'); }
  if (hoog > .3) spoor.p = []; else spoor.update(dt, V.x - c * 3.6, V.z + s * 3.6, V.h, V.v); if (V.v > 4 && !hoog && Math.random() < dt * V.v * 4) { const k = Math.random() < .5 ? 1 : -1; w.deeltje('nat', { x: V.x + c * 3.9 - s * k * .7, y: .25, z: V.z - s * 3.9 - c * k * .7, vx: V.vx * .5 - s * k * rnd(1.5, 3.5), vy: rnd(1.5, 3.6), vz: V.vz * .5 - c * k * rnd(1.5, 3.5), r: rnd(.05, .14), l: .7, water: 1 }); }
}
function camera(dt) {
  const V = S.V, c = w.cam, a = c.aspect; let d = V.h - S.camh; d = Math.atan2(Math.sin(d), Math.cos(d)); if (!V.klap) S.camh += d * (1 - Math.exp(-dt * 2.1)); else { let q = V.klap.naar.h - S.camh; q = Math.atan2(Math.sin(q), Math.cos(q)); S.camh += q * (1 - Math.exp(-dt * 2)); }
  const f = a < .8 ? 62 : a < 1.25 ? 50 : 42, h = S.camh, cx = Math.cos(h), sx = Math.sin(h); S.cx = lerp(S.cx ?? V.x, V.x, 1 - Math.exp(-dt * 7)); S.cz = lerp(S.cz ?? V.z, V.z, 1 - Math.exp(-dt * 7)); if (Math.hypot(S.cx - V.x, S.cz - V.z) > 40) { S.cx = V.x; S.cz = V.z; }
  if (S.fase === 'bord') { const q = h + Math.PI * .80 + .12 * Math.sin(tijd.nu * .3), r = a < 1 ? 21 : 18; c.position.set(V.x - Math.cos(q) * r, 5.6, V.z + Math.sin(q) * r); c.lookAt(V.x, a < 1 ? -2.4 : -1.9, V.z); S.cx = V.x; S.cz = V.z; S.camin = 0; }
  else { S.camin = Math.min(1, (S.camin || 0) + dt * .8); const u = zacht(S.camin), r = lerp(26, 18.5, u), y = lerp(17, 13.2, u); c.position.set(S.cx - cx * r, y, S.cz + sx * r); c.lookAt(S.cx + cx * 12.5, 0, S.cz - sx * 12.5); }
  if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); } w.zeem.uniforms.midden_.value.set(V.x + cx * 8, 0, V.z - sx * 8); licht(V.x + cx * 5, V.z - sx * 5);
}
/* loopt het beeld te traag, dan iets minder scherp tekenen */
let som = 0, tel = 0, vorig = 0, oud = 0, vast = false; function wissel(ms) {
  if (vast || ms > 200 || !(S.fase === 'film' || S.fase === 'spel' && B.dataset.zicht !== 'stuur')) return; som += ms; if (++tel < 50) return; const gem = som / tel; som = tel = 0; if (gem < 25) { vorig = 0; return; }
  if (vorig && gem > vorig * .93) { w.pr = oud; vast = true; } else if (w.pr > .9) { vorig = gem; oud = w.pr; w.pr *= .8; } maat(); // hielp het niet, dan ligt het niet aan de scherpte
}

function stap(dt) {
  tijd.nu += dt; const f = S.fase;
  if (f === 'film') { S.film?.update(dt); if (S.fase === 'film') boten[1].update(0); }
  else if (f === 'bord' || f === 'spel') {
    const V = S.V; if (f === 'spel') {
      if (!S.loopt && S.tel > 0) { S.tel -= dt; const n = Math.ceil(S.tel - .4); if (n !== S.telt && n >= 0) { S.telt = n; strip(n ? String(n) : 'Varen!'); speel(n ? 'tel' : 'los'); if (!n) { geluid.muziek('race'); S.loopt = true; S.tel = 0; } } }
      const inv = S.loopt ? bediening(dt) : { stuur: 0, gas: 0, rem: V.klaar ? .25 : 0 }; if (!S.loopt) M.hoek *= Math.exp(-dt * 4); if (S.loopt && I['wie' + S.team] === 'wijs') computerWijst(dt);
      if (S.loopt || S.na > 0) for (let q = dt; q > .0001 && S.V;) { const d = Math.min(q, 1 / 60); q -= d; if (S.loopt) S.rest -= d; if (S.loopt && S.rest <= 0) { S.rest = 0; S.loopt = false; strip('Tijd!'); speel('tijd'); meld(null); afloop(); } const m = V.meters; V.stap(d, S.loopt ? inv : { stuur: 0, gas: 0, rem: V.v > .5 ? .3 : 0 }); if (!S.loopt && S.uit[S.team]) V.meters = Math.min(V.meters, S.uit[S.team].meters); const lijst = V.nieuws; V.nieuws = []; for (const n of lijst) if (S.loopt || n.soort === 'land' || n.soort === 'verder') nieuws(n); }
      if (V.verkeerd > 1.2 && S.loopt) meld('Verkeerde kant op! Omdraaien', true, .6);
      wielen.forEach(u => u.setAttribute('transform', `rotate(${M.hoek.toFixed(1)})`)); wiel.setAttribute('aria-valuenow', Math.round(M.hoek / MAX * 100)); for (const [k, v] of [['gas', inv.gas], ['rem', inv.rem]]) { $('#m' + k).classList.toggle('aan', !!v && S.loopt); $('#' + k).classList.toggle('in', !!v && S.loopt); }
      hud(); if (S.na > 0 && (S.na -= dt) <= 0) { volgende(); return; }
    }
    zetBoot(dt); S.baan.update(dt, S.V); camera(dt);
  } else if (f === 'menu' || f === 'uitslag') {
    boten.forEach(b => b.update(dt)); const a = tijd.nu * .16, sm = w.cam.aspect < 1.2; w.cam.position.set(Math.sin(a) * 6, 6, sm ? 46 : 27); w.cam.lookAt(V3(0, sm ? (f === 'uitslag' ? -5 : 1) : f === 'uitslag' ? 0 : 2.4, 0)); if (f === 'uitslag' && (S.feest -= dt) < 0) { S.feest = 1.6; const i = S.einde.winnaar; w.feest(i === null ? rnd(-9, 9) : i ? 9.6 : -9.6, 4, 2, 45); }
  }
  for (let i = zwevend.length - 1; i >= 0; i--) { const z = zwevend[i]; if (tijd.nu > z.tot) { z.e.remove(); zwevend.splice(i, 1); } else volg(z); }
}
const teken = dt => { if (!(S.fase === 'spel' && B.dataset.zicht === 'stuur')) w.teken(dt); else w.spetters(dt); };
let v = performance.now(); function lus(n) { const ms = n - v, dt = Math.min(.1, ms / 1000); v = n; if (dt > 0 && !globalThis.PROEFSTIL) { stap(dt); teken(dt); wissel(ms); } requestAnimationFrame(lus); }
/* ---------- wat elke speler op zijn telefoon ziet, en wat hij daar doet ---------- */
/* de telefoon tekent zelf een kaart van boven (kaart.js). Het parcours sturen we één keer per beurt (RONDE.vast), daarna alleen waar de boot is */
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
function vaart() { const V = S.V; if (!V) return undefined; return { id: S.zaad + '-' + S.beurt, t: Date.now(), team: S.team, x: r2(V.x), z: r2(V.z), h: r2(V.h), hoog: V.klap ? r1(V.hoog || 0) : 0, i: Math.round(V.i), m: V.meters, uit: V.binnen ? 0 : 1, weg: V.dingen.flatMap((d, k) => d.weg ? [k] : []) }; }
function parcours() { const P = S.P, V = S.V; if (S.fase !== 'spel' || !P || !V) return null; return { id: S.zaad + '-' + S.beurt, soort: 'kaart', team: S.team, start: P.start, eind: P.eind, x: P.x.map(r1), z: P.z.map(r1), h: P.h.map(r2), half: P.half.map(r1), dingen: V.dingen.map((d, k) => [k, d.soort === 'land' ? d.model.slice(-1) : d.soort, r1(d.x), r1(d.z), r1(d.r), d.nr || 0]) }; }
globalThis.RONDE = {
  get vast() { return parcours(); },
  doek: $('#doek'), begin(film) { I.namen = begin().namen; toonInst(); speelRonde(film); },
  get klaar() { return S.fase === 'uitslag'; }, get heel() { return S.fase === 'film' || S.fase === 'uitslag'; }, get lagen() { return S.fase === 'uitslag' ? '#uitslag section' : '#roepers>*,#rondetitel,#melding.aan'; },
  scherm(n) {
    const f = S.fase; if (f === 'film') return { beeld: true, film: 'r3', kop: '' }; if (f !== 'bord' && f !== 'spel') return null;
    const d = TEAMS[S.team].spelers, st = d[S.stuurt[S.team]], wi = st === d[0] ? d[1] : d[0], klok = f === 'spel' ? { r: S.rest, van: I.tijd, stil: !S.loopt } : undefined;
    if (n === st) return f === 'bord' ? { rol: 'Jij stuurt', aan: 1, kop: 'Maar je ziet niets!', sub: `${naam(wi)} vertelt je waar je heen moet.`, blind: 1 } : { rol: 'Jij stuurt', aan: 1, blind: 1, stuur: { id: S.beurt, trilt: S.V?.klap ? 1 : 0 }, kop: `Luister naar ${naam(wi)}`, sub: '', klok };
    if (n === wi) return f === 'bord' ? { rol: 'Jij wijst de weg', aan: 1, kop: `${naam(st)} ziet niets`, sub: 'Roep links, rechts, gas en rem.' } : { rol: 'Jij wijst de weg', aan: 1, beeld: true, vaart: vaart(), kop: 'Links, rechts, gas of rem?', sub: `${naam(st)} hoort alleen jou`, klok };
    return { rol: 'Kijk mee', beeld: f === 'spel', vaart: f === 'spel' ? vaart() : undefined, kop: `${TEAMS[S.team].naam} varen`, sub: '', klok };
  },
  doe(n, wat, x) { if (S.fase !== 'spel' || wat !== 'stuur' || !x || TEAMS[S.team].spelers[S.stuurt[S.team]] !== n) return; const g = v => klem(Number(v) || 0, -1, 1); M.ver = { stuur: g(x.s), gas: x.g ? 1 : 0, rem: x.r ? 1 : 0 }; },
};
if (globalThis.PIRATENRUZIE) $('[data-z="kijk"]').click();
maat(); menu(); teken(.016); requestAnimationFrame(lus);
globalThis.PROEF = { S, I, M, stap, teken, speelRonde, aftellen, bord, boten, w, wijs, menu, toonInst }; window.klaar = 1;
