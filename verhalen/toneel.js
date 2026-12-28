/* Het beeld van de studio: de 18 plekken (6 per spel), het licht, wat er beweegt, de tekst op het papier en de geluiden erbij. */
import { SC, MIST } from './scenes.js?v=2';
import { PLEK } from './plek.js?v=2';
import { $, el as el_ } from './beeld.js?v=2';

const RUST = matchMedia('(prefers-reduced-motion:reduce)').matches, el = (t, p = {}, ...k) => { const { className, ...r } = p; return el_(t, className ? { class: className, ...r } : r, ...k); };
let MIX, id = 'r1', s = SC.r1, key = 'r1', vr = false, duo = false, stand = 'wacht', licht = 0, doel = 0, blad = 0, klok = [], typ = 0;
const na = (ms, f) => klok.push(setTimeout(f, RUST ? Math.min(ms, 60) : ms)), stopKlok = () => { klok.forEach(clearTimeout); klok = []; clearInterval(typ); };

/* ---------- plek kiezen ---------- */
export const sleutel = (n, vrolijk, gast) => { const k = n + (vrolijk && SC[n].overz ? 'z' : ''); return PLEK[k + (gast ? 'g' : '')] ? k + (gast ? 'g' : '') : k; };
const laad = u => new Promise(ok => { const i = new Image(); i.onload = i.onerror = ok; i.src = u; }), pad = f => `decor/${f}.webp`;
const LETTERS = Promise.all([['600', 'Gar'], ['600', 'Mont'], ['400', 'Elite'], ['700', 'Kalam'], ['400', 'Fell'], ['700', 'Cinzel'], ['400', 'VT']].map(([w, f]) => document.fonts.load(`${w} 40px ${f}`).catch(() => { })));
/* Wisselt van plek. Het licht gaat even uit, daarna gaat alles verder waar het was. */
export async function zetPlek(n, vrolijk, gast) {
  const k = sleutel(n, vrolijk, gast); if (k === key && $('aan').getAttribute('src')) return true; key = k; const was = doel; doel = licht = 0; $('aan').style.opacity = 0; $('tekst').style.visibility = 'hidden'; stopKlok();
  await Promise.all([LETTERS, laad(pad(k + '-uit')), laad(pad(k + '-aan'))]); if (key !== k) return false;
  id = n; s = SC[n]; vr = !!vrolijk && !!s.overz; duo = gast; D = []; const P = PLEK[k]; doel = Math.max(doel, was); $('st').classList.toggle('vrolijk', vr); $('uit').src = pad(k + '-uit'); $('aan').src = pad(k + '-aan');
  ['A', 'B'].forEach((c, i) => { const r = P.cam[i], e = $('cam' + c); e.hidden = !r; if (r) { e.style.cssText = `left:${r[0] - 3}px;top:${r[1] - 3}px;width:${r[2] - r[0] + 6}px;height:${r[3] - r[1] + 6}px`; $('pers' + c).src = pad('pg'[i] + '-' + (vr ? s.pz : s.p)); } });
  const w = vr && s.buiten && P.raam; $('buiten').hidden = !w; if (w) $('buiten').style.cssText = `left:${w[0]}px;top:${w[1]}px;width:${w[2] - w[0]}px;height:${w[3] - w[1]}px`;
  maakFx(); sfeer(); if (stand === 'donker') hart(true); return true;
}

/* ---------- tekst in perspectief op het papier ---------- */
function leg(q, w, h) {   // homografie van rechthoek w x h naar vier punten
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, n = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / n, k = (dx1 * dy3 - dx3 * dy1) / n;
  const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3; return `matrix3d(${[a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].join()})`;
}
let past = () => true;
function vel(v) {
  const T = $('tekst'), q = PLEK[key].tekst, w = (q[1][0] - q[0][0] + q[2][0] - q[3][0]) / 2, h = (q[3][1] - q[0][1]) * 1.02, p = el('p'), L = el('div', { className: 'lijf' }, p);
  T.className = [s.l, s.k, s.boek && 'boek', s.midden && 'midden'].filter(Boolean).join(' '); T.style.cssText = `width:${w}px;height:${h}px;transform:${leg(q, w, h)};visibility:hidden`;
  T.replaceChildren(el('header', {}, el('b', {}, v.titel), s.kop && v.id ? el('span', { className: 'stempel' }, s.kop) : '', el('span', {}, v.rechts)), L);
  past = t => { p.textContent = t; return s.boek ? L.scrollWidth <= L.clientWidth + 2 : p.offsetHeight <= L.clientHeight; }; return p;
}
/* De letter wordt per plek net zo groot dat er een paar zinnen op een bladzijde passen. */
const MAAT = {}, PROEF = 'Toen ik thuiskwam zat iedereen al aan tafel en niemand zei iets tegen mij. Mijn moeder keek naar mijn vader, mijn vader keek naar zijn bord en mijn broertje begon heel hard te lachen. Toen wist ik genoeg en ben ik weer gegaan.';
function letter() { const T = $('tekst'); if (!MAAT[key]) { let f = parseFloat(getComputedStyle(T).fontSize); while (f > 29 && !past(PROEF)) T.style.fontSize = (f *= .97) + 'px'; MAAT[key] = f; past(''); } T.style.fontSize = MAAT[key] + 'px'; }
/* Verdeelt een verhaal over bladzijden: hele zinnen bij elkaar, en alleen een te lange zin wordt geknipt. */
export function bladen(v) {
  vel(v); letter(); const uit = []; let nu = ''; const weg = () => { if (nu.trim()) uit.push(nu.trim()); };
  for (const z of v.tekst.replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim().match(/[^.!?…\n]*[.!?…]+[”’"')\]]*\s*|[^.!?…\n]+\s*|\n/g) || []) {
    if (past((nu + z).trim())) { nu += z; continue; } weg(); nu = z;
    while (!past(nu.trim())) { const w = nu.split(/(?<=\s)/); if (w.length < 2) break; let a = 1, b = w.length; while (a < b - 1) { const m = (a + b) >> 1; past(w.slice(0, m).join('').trim()) ? a = m : b = m; } uit.push(w.slice(0, a).join('').trim()); nu = w.slice(a).join(''); }
  }
  weg(); return uit.length ? uit : [''];
}
/* v = { id, titel, rechts, tekst }, i = bladzijde. zacht = zonder verschijnen, bijvoorbeeld na het wisselen van plek. */
export function toonBlad(v, i, zacht) { stopKlok(); hart(false); stand = 'lees'; blad = i; doel = 1; $('donker').classList.remove('op'); const L = bladen(v); i = Math.min(i, L.length - 1); const p = vel(v); letter(); p.textContent = L[i]; $('tekst').style.visibility = ''; if (!zacht) komt(); return { blad: i, bladen: L.length, tekst: L[i] }; }
function komt() {
  const T = $('tekst'), P = T.querySelector('p'), kop = T.querySelector('header'); if (RUST) return;
  if (s.komt === 'ontwikkel') { const a = [kop, P]; a.forEach(x => x.classList.add('ontw')); void T.offsetWidth; na(250, () => kop.classList.add('op')); na(900, () => P.classList.add('op')); return; }
  const stuk = s.komt === 'typ' ? /(\s+|[^\s])/ : /([^.!?…]+[.!?…]+[”’]?\s*)/, delen = []; const loop = document.createTreeWalker(P, 4), N = []; while (loop.nextNode()) N.push(loop.currentNode);
  for (const n of N) n.replaceWith(...n.data.split(stuk).filter(Boolean).map(t => { const i = el('i', { textContent: t }); delen.push(i); return i; }));
  if (!blad) { const h = [...kop.children]; h.forEach(x => { x.style.cssText = 'opacity:0;transition:opacity .8s'; }); na(200, () => h.forEach(x => { x.style.opacity = ''; })); }
  const start = blad ? 100 : 1100;
  if (s.komt === 'typ') { delen.forEach(i => { i.style.transition = 'none'; }); let k = 0; na(start, () => { clearInterval(typ); typ = setInterval(() => { for (let j = 0; j < 2 && k < delen.length; j++) delen[k++].classList.add('op'); if (k % 4 < 2) klink('tik'); if (k >= delen.length) clearInterval(typ); }, 52); }); }
  else { let t = start; delen.forEach((i, k) => { na(t, () => i.classList.add('op')); t += 350 + i.textContent.length * 17; }); }
}

/* ---------- het moment: licht uit, spanning, licht aan ---------- */
export function maakDonker(kop, klein) { stopKlok(); stand = 'donker'; klink('uit', id[0]); doel = 0; blad = 0; $('tekst').style.visibility = 'hidden'; $('dNr').textContent = kop; $('dKlein').textContent = klein; $('donker').classList.remove('op'); na(750, () => $('donker').classList.add('op')); hart(true); }
export function maakLicht(f) {
  stopKlok(); stand = 'lees'; hart(false); $('donker').classList.remove('op'); klink('aan', id[0]);
  if (RUST) { doel = licht = 1; } else if (['tl', 'peer', 'scherm'].includes(s.licht) && !vr) { doel = .55; na(130, () => { doel = .12; }); na(480, () => { doel = 1; }); } else doel = 1;
  na(420, f);
}
/* Tussendoor: licht aan en een uitnodiging op het papier. */
export function wacht(v) { stopKlok(); hart(false); stand = 'wacht'; blad = 0; doel = 1; $('donker').classList.remove('op'); const p = vel(v); letter(); if (!past(v.tekst)) { let f = parseFloat(getComputedStyle($('tekst')).fontSize); while (f > 24 && !past(v.tekst)) $('tekst').style.fontSize = (f *= .95) + 'px'; } p.textContent = v.tekst; $('tekst').style.visibility = ''; }

/* ---------- licht en beweging ---------- */
const FX = $('fx'), X = FX.getContext('2d'); let D = [], bliksem = 0, volgendeBliksem = 6000, t0 = 0;
function maakFx() {
  D = []; const r = Math.random, f = vr ? s.fxz : s.fx; if (RUST) return;
  if (f.includes('vlieg')) for (let i = 0; i < 26; i++) D.push({ k: 'g', x: r() * 960, y: 150 + r() * 260, a: r() * 6.3, b: r() * 6.3 });
  if (f.includes('confetti')) for (let i = 0; i < 90; i++) D.push({ k: 'c', x: r() * 960, y: -r() * 540, v: .7 + r() * 1.1, a: r() * 6.3, h: ['#ff3b30', '#ffcf33', '#34c3ff', '#ff6ec7', '#3ddc84', '#ff9a1f'][i % 6] });
  if (f.includes('stof')) for (let i = 0; i < 46; i++) D.push({ k: 's', x: 150 + r() * 660, y: r() * 540, z: .4 + r() * 1.5, a: r() * 6.3, v: .05 + r() * .12 });
  if (f.includes('vonk')) for (let i = 0; i < 34; i++) D.push({ k: 'v', l: r(), s: r() * 9, w: s.vuur.map(v => v / 2) });
  if (f.includes('regen')) for (const w of s.ramen) for (let i = 0; i < 70; i++) D.push({ k: 'r', w: w.map(v => v / 2), x: r(), y: r(), v: .6 + r() * .7 });
  if (f.includes('mist')) for (let i = 0; i < 7; i++) D.push({ k: 'm', x: r() * 960, y: 330 + r() * 170, g: 150 + r() * 170, v: (.04 + r() * .09) * (r() < .5 ? -1 : 1), a: r() * 6 });
  if (f.includes('ruis')) D.push({ k: 'q' });
}
/* uitzicht uit de trein: heuvels, bomen, molens en koeien */
const LC = $('land').getContext('2d');
function land(t) {
  const W = 430, H = 520, x = RUST ? 0 : t * .001, g = LC.createLinearGradient(0, 0, 0, H * .8); g.addColorStop(0, '#4fa8e8'); g.addColorStop(1, '#d9f0fb'); LC.fillStyle = g; LC.fillRect(0, 0, W, H); LC.fillStyle = '#fff4c4'; LC.beginPath(); LC.arc(318, 96, 27, 0, 7); LC.fill();
  LC.fillStyle = '#ffffffd9'; for (let i = 0; i < 4; i++) { const a = ((i * 190 - x * 9) % 640 + 640) % 640 - 100, b = 70 + i % 3 * 46; for (const [p, q, r] of [[0, 0, 22], [24, -9, 27], [52, 0, 21], [26, 8, 25]]) { LC.beginPath(); LC.arc(a + p, b + q, r, 0, 7); LC.fill(); } }
  const laag = (v, y, h, k, f) => { LC.fillStyle = k; LC.beginPath(); LC.moveTo(0, H); for (let i = 0; i <= W; i += 6) LC.lineTo(i, f(i + x * v)); LC.lineTo(W, H); LC.fill(); }, h1 = u => 300 + Math.sin(u * .011) * 34 + Math.sin(u * .023 + 1) * 14, h2 = u => 352 + Math.sin(u * .014 + 2) * 26 + Math.sin(u * .031) * 9, h3 = u => 418 + Math.sin(u * .009 + 1) * 16;
  const langs = (v, stap, f) => { const o = x * v; for (let i = Math.floor((o - 90) / stap); i * stap < o + W + 90; i++) f(i * stap - o, i, i * stap); };
  laag(16, 0, 0, '#9fcf8a', h1); laag(40, 0, 0, '#6fb75a', h2);
  langs(40, 330, (a, i, u) => { const y = h2(u) + 4; LC.fillStyle = '#7d4a2c'; LC.beginPath(); LC.moveTo(a - 17, y); LC.lineTo(a - 10, y - 62); LC.lineTo(a + 10, y - 62); LC.lineTo(a + 17, y); LC.fill(); LC.fillStyle = '#c8402f'; LC.beginPath(); LC.arc(a, y - 62, 11, Math.PI, 0); LC.fill(); LC.strokeStyle = '#fff'; LC.lineWidth = 5; for (let k = 0; k < 4; k++) { const w = x * .9 + k * Math.PI / 2 + i; LC.beginPath(); LC.moveTo(a, y - 64); LC.lineTo(a + Math.cos(w) * 46, y - 64 + Math.sin(w) * 46); LC.stroke(); } });
  langs(40, 74, (a, i, u) => { const y = h2(u + 30); if (i % 5 === 0) return; LC.fillStyle = '#5b3d25'; LC.fillRect(a + 27, y - 16, 5, 20); LC.fillStyle = i % 2 ? '#3f8f3c' : '#57a548'; LC.beginPath(); LC.arc(a + 30, y - 27, 17 + i * 7 % 6, 0, 7); LC.fill(); });
  laag(92, 0, 0, '#4d9a3e', h3);
  langs(92, 270, (a, i, u) => { const y = h3(u) + 20; LC.fillStyle = '#fff'; LC.fillRect(a - 17, y - 21, 34, 17); LC.fillRect(a + 14, y - 27, 13, 11); LC.fillRect(a - 14, y - 5, 4, 10); LC.fillRect(a + 9, y - 5, 4, 10); LC.fillStyle = '#2a2320'; LC.fillRect(a - 11, y - 21, 11, 9); LC.fillRect(a + 5, y - 13, 9, 8); LC.fillRect(a + 21, y - 26, 6, 5); });
  langs(210, 118, a => { LC.fillStyle = '#8a5a34'; LC.fillRect(a, 446, 6, 74); }); LC.fillStyle = '#8a5a34'; LC.fillRect(0, 460, W, 5); LC.fillRect(0, 484, W, 5);
}
function beeld(t) {
  requestAnimationFrame(beeld);
  const dt = Math.max(0, Math.min(50, t - t0)); t0 = t; licht += (doel - licht) * (1 - Math.exp(-dt / (doel < licht ? 90 : 160)));
  let n = 1; if (!RUST) { const w = Math.sin(t * .0091) * .5 + Math.sin(t * .0173 + 1) * .3 + Math.sin(t * .0041 + 2) * .4; if (vr) n = s.licht === 'vuur' ? .97 + w * .03 : 1; else if (s.licht === 'vuur') n = .9 + w * .09; else if (s.licht === 'kaars') n = .94 + w * .05; else if (s.licht === 'peer') n = .97 + (Math.sin(t * .0007) > .993 ? -.35 : 0); else if (s.licht === 'trein') n = .95 + Math.max(0, Math.sin(t * .0016)) ** 12 * .05 - (Math.sin(t * .00083) > .995 ? .4 : 0); else if (s.licht === 'zak') n = .96 + w * .02; }
  const L = Math.max(0, Math.min(1, licht * n)); $('aan').style.opacity = L; const br = `brightness(${(vr ? .16 + .84 * L : .34 + .85 * L).toFixed(3)})`; for (const x of ['persA', 'persB', 'vN', 'vG']) $(x).style.filter = br; if (vr && s.buiten) { $('land').style.filter = br; land(t); }
  if (s.bliksem && !vr && !RUST && t > volgendeBliksem) { bliksem = 1; volgendeBliksem = t + 9000 + Math.random() * 9000; setTimeout(() => klink('donder'), 700); }
  bliksem *= Math.exp(-dt / 260); $('uit').style.filter = bliksem > .02 ? `brightness(${1 + bliksem * 1.3})` : '';
  X.clearRect(0, 0, 960, 540); const k = dt / 16;
  FX.style.mixBlendMode = vr && s.fxz.includes('confetti') ? 'normal' : 'screen';
  for (const d of D) {
    if (d.k === 'g') { d.a += .012 * k; d.b += .03 * k; d.x += Math.sin(d.a) * .5 * k; d.y += Math.cos(d.a * 1.3) * .35 * k; const v = Math.max(0, Math.sin(d.b)), G = X.createRadialGradient(d.x, d.y, 0, d.x, d.y, 9); G.addColorStop(0, `rgba(235,255,140,${v})`); G.addColorStop(.25, `rgba(210,255,90,${v * .5})`); G.addColorStop(1, 'rgba(180,255,60,0)'); X.fillStyle = G; X.fillRect(d.x - 9, d.y - 9, 18, 18); }
    if (d.k === 'c') { if (licht < .5 && d.y < 0) continue; d.y += d.v * k; d.a += .09 * k; if (d.y > 552) { if (blad) d.y = 9999; else d.y = -10 - Math.random() * 60; } if (d.y > 600) { if (stand === 'donker') d.y = -Math.random() * 300; continue; } X.save(); X.translate(d.x + Math.sin(d.a * .5) * 9, d.y); X.rotate(d.a); X.fillStyle = d.h; X.fillRect(-3.4, -2 * Math.cos(d.a * 1.7), 6.8, 4 * Math.cos(d.a * 1.7)); X.restore(); }
    if (d.k === 's') { d.a += .006 * k; d.x += Math.sin(d.a) * .16 * k; d.y -= d.v * k; if (d.y < -4) d.y = 544; X.fillStyle = `rgba(255,215,160,${(.10 + .16 * Math.sin(d.a * 2.3) ** 2) * (.2 + .8 * L)})`; X.beginPath(); X.arc(d.x, d.y, d.z, 0, 7); X.fill(); }
    if (d.k === 'v') { d.l += .0042 * k; if (d.l > 1) { d.l = 0; d.s = Math.random() * 9; } const [x, y, b] = d.w, q = d.l, px = x + Math.sin(d.s * 7) * b * .5 + Math.sin(d.s + q * 7) * 16 * q, py = y - q * (150 + d.s * 22); X.fillStyle = `rgba(255,${150 - q * 90 | 0},40,${(1 - q) * .9 * L})`; X.beginPath(); X.arc(px, py, 1.5 * (1 - q * .5), 0, 7); X.fill(); }
    if (d.k === 'r') { d.y += .035 * d.v * k; if (d.y > 1) { d.y = 0; d.x = Math.random(); } const [a, b, c, e] = d.w, x = a + d.x * (c - a), y = b + d.y * (e - b), l = Math.min(20 * d.v, e - y); X.strokeStyle = `rgba(175,205,255,${.13 + .13 * d.v + bliksem * .4})`; X.lineWidth = .8; X.beginPath(); X.moveTo(x, y); X.lineTo(Math.max(a, x - l * .16), y + l); X.stroke(); }
    if (d.k === 'm') { d.x += d.v * k; if (d.x < -d.g) d.x = 960 + d.g; if (d.x > 960 + d.g) d.x = -d.g; const g = X.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.g), a = (.075 + .03 * Math.sin(t * .0003 + d.a)), c = MIST[id] || '160,170,200'; g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); X.fillStyle = g; X.fillRect(d.x - d.g, d.y - d.g, d.g * 2, d.g * 2); }
    if (d.k === 'q') for (let i = 0; i < 5; i++) { const l = Math.random() < .5, x = (l ? Math.random() * 215 : 740 + Math.random() * 215), y = Math.random() * 350; X.fillStyle = `rgba(150,215,235,${.05 + Math.random() * .1 * L})`; X.fillRect(x, y, 90, 1.2); }
  }
}


/* ---------- geluid, helemaal in de browser gemaakt ---------- */
let ac, uit_, S_ = [], hartT = 0, aanG = false;
export function geluidAan() { ac = MIX.start(); if (aanG) return; aanG = true; uit_ = MIX.bus('effect'); sfeer(); }
function ruis(sec) { const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; } return b; }
function toon(f, d, v, type = 'sine', t = 0, f2) { const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, n); if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + d); g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(v, n + .008); g.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(g).connect(uit_); o.start(n); o.stop(n + d + .05); }
function plof(d, v, fr, t = 0, type = 'lowpass') { const b = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(), n = ac.currentTime + t, B = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), x = B.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; b.buffer = B; f.type = type; f.frequency.value = fr; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0001, n + d); b.connect(f).connect(g).connect(uit_); b.start(n); }
function klink(k, g) {
  if (!aanG || ac?.state !== 'running') return;
  if (k === 'tik') return plof(.03, .07, 2600, 0, 'bandpass');
  if (k === 'donder') { plof(2.6, .5, 120); return plof(1.4, .3, 240, .15); }
  if (vr && k === 'uit') { toon(330, .5, .1, 'triangle', 0, 220); return; }
  if (vr && k === 'aan') { clearInterval(hartT); [[523, 0], [659, .07], [784, .14], [1047, .22], [1319, .22]].forEach(([f, t]) => toon(f, 1.5, .1, 'triangle', t)); plof(1.1, .12, 6000, .2, 'highpass'); return; }
  if (k === 'uit') { plof(.05, .25, 1800, 0, 'bandpass'); return toon(82, 1.6, .16, 'sine', .03, 38); }
  if (g === 'r') { for (const t of [0, .34]) { toon(150, .22, .5, 'triangle', t, 62); plof(.12, .6, 900, t); } } else if (g === 'd') { plof(.05, .4, 2400, 0, 'bandpass'); toon(98, 2.4, .07, 'sawtooth', .05); toon(104, 2.4, .05, 'sawtooth', .05); } else { for (const [f, v] of [[196, .16], [294, .08], [466, .06], [587, .035]]) toon(f, 3.6, v); plof(1.2, .18, 500); }
}
function hart(a) { clearInterval(hartT); if (!a) return; if (vr) { let n = 0; hartT = setInterval(() => { n++; if (aanG && ac?.state === 'running') plof(.05, .05 + Math.min(.2, n * .004), 420 + n % 2 * 160); }, 62); return; } const b = () => { if (aanG && ac?.state === 'running') { toon(58, .2, .55, 'sine', 0, 36); toon(52, .24, .4, 'sine', .24, 32); } }; hartT = setInterval(b, 980); }
function sfeer() {
  if (!ac) return; S_.forEach(x => { try { x.g.gain.setTargetAtTime(0, ac.currentTime, .3); x.n.forEach(o => o.stop(ac.currentTime + 1.5)); } catch { } }); S_ = []; if (!aanG) return;
  const g = ac.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(1, ac.currentTime, 1.2); g.connect(MIX.bus('sfeer')); const n = [], f0 = vr ? 98 : { r: 49, d: 55, v: 41 }[id[0]];
  if (!MIX.muziek) for (const [m, v] of vr ? [[1, .04], [1.26, .022], [1.5, .026], [2, .014]] : [[1, .11], [1.498, .05], [2.01, .035], [2.98, .012]]) { const o = ac.createOscillator(), a = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); o.frequency.value = f0 * m; a.gain.value = v; l.frequency.value = .05 + Math.random() * .1; lg.gain.value = v * .6; l.connect(lg).connect(a.gain); o.connect(a).connect(g); o.start(); l.start(); n.push(o, l); }
  const b = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(), nat = !vr && s.fx.includes('regen'); b.buffer = ruis(4); b.loop = true; f.type = 'lowpass'; f.frequency.value = nat ? 2400 : s.licht === 'vuur' ? 700 : 320; a.gain.value = nat ? .32 : vr && s.licht !== 'vuur' ? .05 : .2; b.connect(f).connect(a).connect(g); b.start(); n.push(b); S_.push({ g, n });
}
setInterval(() => { if (aanG && ac?.state === 'running' && s.licht === 'vuur' && licht > .5 && Math.random() < .6) plof(.03 + Math.random() * .04, .12, 1500 + Math.random() * 2500, Math.random() * .1, 'bandpass'); }, 170);

export function begin(mix) { MIX = mix; MIX.op.muziek = () => { geluidAan(); sfeer(); }; requestAnimationFrame(beeld); }
