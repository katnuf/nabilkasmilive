// ALLES WAT JE ZIET. Eén toneel voor de stream (liggend, 1920 bij 1080) en voor de telefoon (rechtop, 390 breed en zo hoog als het scherm).
// Een telefoon krijgt alleen de stand (beeld() uit regels.js) en tekent het spel zelf: er gaat geen video van het spel over de lijn.
// De decors en koffers zijn foto's uit Blender (map plaatjes), de kluisdeur is een filmpje (map film). Daar bovenop komen de camera's en de tekst.
import { TIJD, RONDENAAM } from './regels.js?v=1';
import { pop } from './poppen.js?v=1';
import { maak, zie, zegOp, klem } from './gedeeld.js?v=1';
import * as KLANK from './klank.js?v=1';
const HIER = new URL('.', import.meta.url).href, P = n => HIER + 'plaatjes/' + n;
// Waar de rechterkoffer in het decor staat, als deel van het plaatje. Komt uit de 3D-camera (decor.py maat). De linker is het spiegelbeeld.
const MAAT = { lig: { x: .51577, y: .36440, b: .36163, h: .49500 }, sta: { x: .52180, y: .45733, b: .49989, h: .19228 } }, DICHT = .53;   // DICHT = zo ver onder de bovenkant begint de koffer als hij dicht is
const BEELDEN = 11, KOL = 5;                 // een koffer gaat in 11 beelden open. In het vel: 0 = dicht, 1-11 met goud, 12-22 leeg
export const WNAAM = { west: 'de saloon', show: 'de spelshow', maffia: 'de achterkamer', kluis: 'de kluis' };
const NAAR = { 8: 'de kwartfinale', 4: 'de halve finale', 2: 'de finale' };
const laadt = {}; export const plaatje = n => laadt[n] ||= new Promise((ok, fout) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => { }) : Promise.resolve()).then(() => ok(i)); i.onerror = () => { delete laadt[n]; fout(Error(n)); }; i.src = P(n); });
const vergeet = n => { delete laadt[n]; };

export function maakToneel(doos, { vorm = 'lig', cam = () => [], ik = () => null, stil = false, host = false } = {}) {
  const lig = vorm === 'lig', T = maak('div', `tb ${vorm}`), $ = {}, sheet = w => `koffer-${w}${lig ? '' : '-s'}.webp`, bg = w => `${w}-${vorm}.webp`, snd = (n, na) => { if (!stil) KLANK.snd(n, na); };
  T.innerHTML = `<div class="wereld"><img alt="" class="bg"><img alt="" class="bg twee"><div class="stof"></div></div><div class="gloed"></div><canvas class="koffer" data-k="0"></canvas><canvas class="koffer" data-k="1"></canvas><div class="kaartje l"></div><div class="kaartje r"></div>
    <div class="mot"><i></i><i></i><b></b></div><div class="waas"></div><div class="schema"></div><div class="cams"></div><div class="klok" hidden><b></b></div><div class="vs" hidden>VS</div>
    <img class="lobbylogo" alt="Truth or Bluf" src="${P('logo-heel.webp')}"><div class="kop"></div><div class="onder"></div><img class="stempel" alt="" hidden><div class="intro" hidden></div><video class="film" muted playsinline preload="none" hidden></video><canvas class="fx"></canvas><div class="flits"></div><div class="klep" hidden><i class="b"></i><i class="o"></i><b></b></div><div class="pauzeL" hidden><b>Pauze</b></div>`;
  doos.append(T); for (const k of ['wereld', 'gloed', 'mot', 'waas', 'schema', 'cams', 'klok', 'vs', 'kop', 'onder', 'stempel', 'intro', 'film', 'fx', 'flits', 'klep', 'pauzeL']) $[k] = T.querySelector('.' + k);
  const bgs = [...T.querySelectorAll('.bg')], koffers = [...T.querySelectorAll('.koffer')], kaartjes = [...T.querySelectorAll('.kaartje')], cams = {};
  let VW = lig ? 1920 : 390, VH = lig ? 1080 : 780, s = 1, G = {}, v = null, stap = null, skew = 0, tijden = [], wereldNu = null, dicht = false, gem = null;
  const zet = (e, x, y, w, h) => { const t = e.style; t.left = x * s + 'px'; t.top = y * s + 'px'; if (w !== undefined) { t.width = w * s + 'px'; t.height = h * s + 'px'; } };

  /* ---------- maten ---------- */
  function maat() {
    const w = doos.clientWidth, h = doos.clientHeight; if (!w || !h) return; s = lig ? Math.min(w / 1920, h / 1080) : w / 390; VH = lig ? 1080 : h / s; T.style.setProperty('--u', s + 'px'); T.style.width = VW * s + 'px'; T.style.height = VH * s + 'px';
    const m = MAAT[vorm], iw = lig ? 1920 : Math.max(390, VH / 2), ih = lig ? 1080 : iw * 2, paneel = lig ? 0 : klem(VH * .33, 196, 290), oy = lig ? 0 : klem(VH - paneel - 8 - .645 * ih, VH - ih, 0), ox = (VW - iw) / 2;
    G = { iw, ih, ox, oy, r: [ox + m.x * iw, oy + m.y * ih, m.b * iw, m.h * ih] }; G.l = [VW - G.r[0] - G.r[2], G.r[1], G.r[2], G.r[3]]; G.open = G.r[1]; G.dicht = G.r[1] + G.r[3] * DICHT; G.bodem = G.r[1] + G.r[3] * .94; G.paneel = lig ? 0 : Math.min(G.bodem + 10, VH - 190);
    T.style.setProperty('--paneel', (VH - G.paneel) * s + 'px'); for (const b of bgs) zet(b, ox, oy, iw, ih); [G.l, G.r].forEach((r, i) => { const c = koffers[i]; zet(c, ...r); const d = Math.min(2, self.devicePixelRatio || 1), W = Math.round(Math.min(720, r[2] * s * d)), H = Math.round(W * r[3] / r[2]); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; c._b = null; } zet(kaartjes[i], r[0] + r[2] / 2, G.bodem + (lig ? 4 : 1)); });
    const d = Math.min(lig ? 1 : 1.5, self.devicePixelRatio || 1); $.fx.width = Math.round(VW * s * d); $.fx.height = Math.round(VH * s * d); $.fx._d = d * s;
    koffers.forEach(teken1); if (v) { schemaTeken(); plaatsAlles(true); }
  }
  /* ---------- de plek: decor en koffers ---------- */
  let velNu = null;
  async function wereld(w, meteen) {
    if (w === wereldNu) return; wereldNu = w; T.dataset.w = w; const [a, b] = bgs[0].classList.contains('aan') ? [bgs[0], bgs[1]] : [bgs[1], bgs[0]];
    try { const i = await plaatje(bg(w)); if (wereldNu !== w) return; b.src = i.src; b.style.transition = meteen ? 'none' : ''; b.classList.add('aan'); a.classList.remove('aan'); } catch (e) { console.warn('Decor:', e); }
    try { const v2 = await plaatje(sheet(w)); if (wereldNu === w) { velNu = v2; koffers.forEach(c => { c._b = null; teken1(c); }); } } catch (e) { console.warn('Koffer:', e); }
  }
  /* één koffer tekenen: soort 'goud' of 'leeg', beeld 0 (dicht) tot 11 (open) */
  function tekenVel(c, vel, soort, i, spiegel) { const n = i <= 0 ? 0 : soort === 'goud' ? i : BEELDEN + i, sl = n + (spiegel ? 100 : 0); if (!vel || c._b === sl) return; c._b = sl; const w = vel.naturalWidth / KOL, h = vel.naturalHeight / 5, x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); if (spiegel) x.setTransform(-1, 0, 0, 1, c.width, 0); x.drawImage(vel, n % KOL * w, Math.floor(n / KOL) * h, w, h, 0, 0, c.width, c.height); }
  function teken1(c) { tekenVel(c, velNu, c._soort, c._i || 0, c.dataset.k === '0'); }
  const zetKoffer = (k, soort, i) => { const c = koffers[k]; c._soort = soort; c._i = i; teken1(c); };
  function beweeg(ms, f, klaar) { const t0 = performance.now(), nr = stap; const loop = t => { if (nr !== stap) return; const q = klem((t - t0) / ms); f(q); if (q < 1) requestAnimationFrame(loop); else klaar?.(); }; requestAnimationFrame(loop); }
  const gaOpen = (k, soort, ms = 620) => beweeg(ms, q => zetKoffer(k, soort, Math.round(q * BEELDEN)));
  const koffersZien = ja => T.classList.toggle('koffers', ja);
  /* de koffers wisselen van plek: de een voorlangs, de ander achterlangs */
  function ruil(ms = 1500) {
    const d = (G.r[0] - G.l[0]) * s; koffers.forEach((c, k) => { const z = k ? -1 : 1, op = lig ? 120 : 46; c.style.zIndex = k ? 3 : 5; c.animate([{ transform: 'none' }, { transform: `translate(${z * d * .5}px,${(k ? -op * 1.25 : op * .28) * s}px) scale(${k ? .8 : 1.16}) rotate(${z * 3}deg)`, offset: .5 }, { transform: `translate(${z * d}px,0) scale(1)` }], { duration: ms, easing: 'cubic-bezier(.55,.05,.35,1)' }); }); setTimeout(() => koffers.forEach(c => { c.style.zIndex = ''; }), ms);
  }

  /* ---------- camera's ---------- */
  function camVan(id) {
    if (cams[id]) return cams[id]; const e = maak('div', 'cam'), b = maak('div', 'beeldj'), naam = maak('div', 'naam'); e.dataset.i = id; b.append(id === 'h' ? pop(9) : pop(+id), ...[cam(id)].flat().filter(Boolean)); naam.append(maak('b')); e.append(b, maak('i', 'rand'), naam, maak('em', 'rol'), maak('div', 'ballon')); $.cams.append(e); e._naam = naam.firstChild; e._rol = e.querySelector('.rol'); e._ballon = e.querySelector('.ballon'); return cams[id] = e;
  }
  const aantal = () => v ? v.spelers.length || v.zaal?.length || 0 : 0, naamVan = i => (v.spelers[i] || v.zaal?.[i])?.naam || '';
  /* tegels: n vakjes van 4:3 zo groot mogelijk in een vlak */
  function tegels(n, x, y, w, h, gx, gy, max = 9999) { if (!n) return []; let beste = null; for (let k = 1; k <= n; k++) { const r = Math.ceil(n / k), b = Math.min((w - gx * (k - 1)) / k, ((h - gy * r) / r) * 4 / 3, max); if (!beste || b > beste.b + .5) beste = { k, r, b }; } const { k, r, b } = beste, a = b * .75, th = r * (a + gy) - gy; return Array.from({ length: n }, (_, i) => { const rij = Math.floor(i / k), inRij = rij === r - 1 ? n - k * (r - 1) : k, tw = inRij * b + (inRij - 1) * gx; return [x + (w - tw) / 2 + (i % k) * (b + gx), y + (h - gy - th) / 2 + rij * (a + gy), b, a]; }); }
  /* waar staat welke camera? Per fase een lijst { id: [x, y, breed, hoog, klasse] } */
  function plekken() {
    const L = {}, f = v.fase, n = aantal(), mij = ik(), { a, b, kijker: kj, kiezer: kz } = v, H = host && v.host, doet = mij === a || mij === b;
    if (f === 'lobby') { tegels(n, ...(lig ? [150, 390, 1620, 660, 44, 74, 380] : [16, 206, 358, G.paneel - 206, 12, 28, 170])).forEach((r, i) => { L[i] = r; }); if (H && lig) L.h = [1610, 40, 250, 188]; return L; }
    if (f === 'intro') return L;
    if (f === 'spelers') { tegels(n, ...(lig ? [110, 210, 1700, 830, 46, 78, 520] : [16, 128, 358, VH - 190, 12, 30, 240])).forEach((r, i) => { L[i] = r; }); if (H && lig) L.h = [1650, 24, 220, 165]; return L; }
    if (f === 'schema') { for (const [i, r] of schemaPlek()) L[i] = r; if (H && lig) L.h = [835, 756, 250, 188]; return L; }
    if (f === 'winnaar') { L[v.winnaar] = lig ? [575, 130, 770, 577] : [35, 96, 320, 240]; if (H) L.h = lig ? [60, 60, 300, 225] : [147, 366, 96, 72]; return L; }
    if (lig) {
      if (H) L.h = f === 'kijk' ? [1540, 590, 300, 225] : f === 'uit' ? [1540, 640, 300, 225] : f === 'open' ? [830, 36, 260, 195] : ['duel', 'finale'].includes(f) ? [840, 762, 240, 180] : [800, 64, 320, 240];
      if (f === 'duel' || f === 'finale') { L[a] = [120, 168, 740, 555]; L[b] = [1060, 168, 740, 555]; }
      if (f === 'kijk') { L[kj] = [510, 40, 900, 675, 'groot']; L[kz] = [80, 590, 300, 225]; }
      if (['praat', 'haast', 'gekozen'].includes(f)) { L[a] = [96, 60, 660, 495]; L[b] = [1164, 60, 660, 495]; }
      if (f === 'open') { L[a] = [150, 34, 480, 360]; L[b] = [1290, 34, 480, 360]; }
      if (f === 'uit') { const w = v.win, z = w === a ? b : a; L[w] = [580, 130, 760, 570]; L[z] = [100, 640, 320, 240, 'weg']; }
      return L;
    }
    const top = 50, vrij = G.dicht - top - 16, duo = (y, h) => { h = Math.min(h, 250); const w = Math.min(176, h * 1.1), x0 = 195 - w - 6; L[a] = [x0, y, w, h]; L[b] = [201, y, w, h]; if (H) L.h = [195 - 37, y + h - 34, 74, 56, 'klein']; };
    if (f === 'duel' || f === 'finale') { const h = Math.min(236, (VH - 220) / 2), w = h * 4 / 3, y = (VH - 60 - 2 * h - 84) / 2 + 26; L[a] = [195 - w / 2, y, w, h]; L[b] = [195 - w / 2, y + h + 84, w, h]; if (H) L.h = [304, y + h + 14, 74, 56, 'klein']; return L; }
    if (f === 'kijk') { if (mij === kj) { L[kj] = [24, top + 2, 84, 63, 'klein']; if (H) L.h = [282, top + 2, 84, 63, 'klein']; return L; } const h = Math.min(262, G.dicht - top - 8), w = h * 4 / 3; L[kj] = [195 - w / 2, top + 6, w, h, 'groot']; L[kz] = [16, G.dicht + 4, 88, 66, 'klein']; if (H) L.h = [286, G.dicht + 4, 88, 66, 'klein']; return L; }
    if (f === 'open') { const h = Math.min(150, G.open - top - 12); duo(top + 4, h); return L; }
    if (f === 'uit') { const w = v.win, z = w === a ? b : a; L[w] = [45, 100, 300, 225]; L[z] = [40, 372, 120, 90, 'weg']; if (H) L.h = [262, 380, 88, 66, 'klein']; return L; }
    if (doet) { const o = mij === a ? b : a, h = Math.min(264, vrij - 8), w = Math.min(352, h * 4 / 3); L[o] = [195 - w / 2, top + 4, w, h]; L[mij] = [195 + w / 2 - 88, top + h - 54, 96, 72, 'klein']; if (H) L.h = [195 - w / 2 - 8, top + h - 54, 96, 72, 'klein']; return L; }
    duo(top + 4, vrij - 26); return L;
  }
  let klepT = 0;
  function plaatsAlles(meteen) {
    if (klepT > Date.now() && !meteen) return;
    const L = plekken(), H = host && v.host; for (const id of new Set([...Object.keys(L), ...Object.keys(cams)])) {
      const r = L[id], e = r ? camVan(id) : cams[id]; if (!r) { e.classList.remove('aan'); continue; } const nieuw = !e.classList.contains('aan'); if (meteen || nieuw) { e.style.transition = 'none'; } zet(e, r[0], r[1], r[2], r[3]); e.style.setProperty('--r', Math.max(lig ? 9 : 5, r[2] * (r[4] === 'klein' ? .05 : .055)) * s + 'px'); e.style.setProperty('--n', klem(r[2] * .085, lig ? 17 : 11, lig ? 46 : 19) * s + 'px'); if (meteen || nieuw) { e.offsetWidth; e.style.transition = ''; }
      e.classList.toggle('klein', r[4] === 'klein'); e.classList.toggle('weg', r[4] === 'weg'); e.classList.add('aan'); e.classList.toggle('links', +id === v.a); zegOp(e._naam, id === 'h' ? H : naamVan(+id));
      const rol = ['kijk', 'praat', 'haast', 'gekozen'].includes(v.fase) && !stilRol ? +id === v.kijker ? 'bluft' : +id === v.kiezer ? 'kiest' : '' : ''; e.dataset.rol = rol; zegOp(e._rol, rol ? { bluft: 'Bluft', kiest: 'Kiest' }[rol] : ''); const zin = v.zin && v.zin.i === +id && ['praat', 'haast'].includes(v.fase) && r[4] !== 'klein' ? v.zin.t : ''; if (e._ballon.textContent !== zin) { e._ballon.textContent = zin; e._ballon.classList.remove('nu'); e._ballon.offsetWidth; if (zin) e._ballon.classList.add('nu'); }
    }
  }
  let stilRol = false;

  /* ---------- het schema ---------- */
  function schemaPlek() {
    const uit = [], R = Math.log2(v.n), laatste = {}; v.rondes.forEach((ds, r) => ds.forEach((d, k) => { laatste[d.a] = [r, k * 2]; laatste[d.b] = [r, k * 2 + 1]; }));
    if (lig) { for (const i in laatste) { const [x, y, w, h] = vak(...laatste[i], R); uit.push([i, [x, y, h * 4 / 3, h, v.spelers[i].uit !== null ? 'weg' : 'klein']]); } return uit; }
    const ds = v.rondes[v.r], k = ds.length, m = lijstMaat(k); ds.forEach((d, j) => { const [x, y, w, h] = m[j], c = h * 4 / 3; for (const [i, X] of [[d.a, x], [d.b, x + w - c]]) uit.push([i, [X, y, c, h, v.spelers[i].uit !== null ? 'weg' : 'klein']]); }); return uit;
  }
  /* het vakje van plek p in ronde r op de stream: links en rechts naar het midden toe */
  function vak(r, p, R) { const n = 2 ** (R - r); if (r === R - 1) { const w = 300, h = 108; return [810, p ? 588 : 392, w, h]; } const kol = R - 1, st = 760 / kol, w = Math.min(st - 24, 330), h = Math.min(w * .36, 610 / (n / 2) * .78), rij = n / 2, links = p < rij, q = links ? p : p - rij, x = 36 + r * st + (kol === 1 ? 190 : 0), y = 180 + 820 * (q + .5) / rij - h / 2; return [links ? x : 1920 - x - w, y, w, h]; }
  function lijstMaat(k) { const kol = k > 4 ? 2 : 1, rij = Math.ceil(k / kol), y0 = 118, H = (VH - y0 - 90) / rij, w = kol === 2 ? 172 : 320, h = Math.min(kol === 2 ? 56 : 104, H - 34); return Array.from({ length: k }, (_, j) => [kol === 2 ? 16 + (j % 2) * 186 : 35, y0 + Math.floor(j / kol) * H + (H - h - 20) / 2, w, h]); }
  function schemaTeken() {
    const E = $.schema; E.replaceChildren(); if (v.fase !== 'schema' && v.fase !== 'winnaar') return; if (v.fase === 'winnaar') return;
    if (lig) {
      const laatst = {}; v.rondes.forEach((q, r) => q.forEach(d => { laatst[d.a] = laatst[d.b] = r; })); const R = Math.log2(v.n), ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', '0 0 1920 1080'); E.append(svg);
      for (let r = 0; r < R; r++) for (let p = 0; p < 2 ** (R - r); p++) {
        const [x, y, w, h] = vak(r, p, R), d = v.rondes[r]?.[p >> 1], i = d ? (p % 2 ? d.b : d.a) : null, e = maak('div', 'vak'); zet(e, x, y, w, h); e.style.setProperty('--h', h * s + 'px');
        if (i !== null) { const hier = laatst[i] === r, nm = naamVan(i); e.append(maak('span', '', nm)); if (!hier) e.classList.add('zonder'); e.style.fontSize = Math.min(h * .33, (w - (hier ? h * 4 / 3 : 0) - 26) / Math.max(4, nm.length) / .54) * s + 'px'; if (d.win !== null) e.classList.add(d.win === i ? 'win' : 'uit'); if (r === v.r && p >> 1 === v.d) e.classList.add('nu'); } else e.classList.add('leeg'); E.append(e);
        if (r < R - 1) { const [X, Y, W, Hh] = vak(r + 1, p >> 1, R), li = x < 960, x1 = li ? x + w : x, y1 = y + h / 2, x2 = li ? X : X + W, y2 = Y + Hh / 2, mx = (x1 + x2) / 2, l = document.createElementNS(ns, 'path'); l.setAttribute('d', r === R - 2 ? `M${x1} ${y1}H${x2}` : `M${x1} ${y1}H${mx}V${y2}H${x2}`); if (d?.win === i && i !== null) l.setAttribute('class', 'win'); if (r === R - 2) l.setAttribute('d', `M${x1} ${y1}H${mx}V${y2}H${x2}`); svg.append(l); }
      } const f = maak('b', 'fin', 'Finale'); zet(f, 810, 318, 300, 50); E.append(f); return;
    }
    const ds = v.rondes[v.r], m = lijstMaat(ds.length); ds.forEach((d, j) => { const [x, y, w, h] = m[j], e = maak('div', 'rij' + (ds.length > 4 ? ' smal' : '')); zet(e, x, y, w, h); e.append(maak('b', '', 'VS')); if (j === v.d) e.classList.add('nu'); if (d.win !== null) e.classList.add('klaar'); E.append(e); });
  }

  /* ---------- teksten ---------- */
  function kop(t, k = '') { $.kop.className = 'kop ' + k; $.kop.replaceChildren(...[t].flat().filter(Boolean).map((x, i) => maak('span', i ? 'twee' : '', x))); if (t) { $.kop.offsetWidth; $.kop.classList.add('aan'); } }
  function onder(t) { if ($.onder.textContent === t) return; $.onder.textContent = t; $.onder.classList.remove('aan'); if (t) { $.onder.offsetWidth; $.onder.classList.add('aan'); } }
  const flits = (k = '#fff') => { $.flits.style.background = k; $.flits.animate([{ opacity: .95 }, { opacity: 0 }], { duration: 520, easing: 'ease-out' }); }, schud = (px = 14) => T.animate([0, 1, -.8, .6, -.4, .2, 0].map((q, i) => ({ transform: `translate(${q * px * s * (i % 2 ? 1 : -.6)}px,${q * px * s * .7}px)` })), { duration: 420 });

  /* ---------- munten ---------- */
  let munt = null, deel = [], fxLoop = 0; plaatje('munt.webp').then(i => { munt = i; }).catch(() => { });
  function munten(n, x, y, { kracht = 1, breed = 1, regen = false } = {}) { n = Math.round(n * (lig ? 1 : .55)); const g = lig ? 1 : .36; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 1.5 * breed, k = (.55 + Math.random() * .75) * 1350 * kracht * g; deel.push(regen ? { x: Math.random() * VW, y: -40 - Math.random() * VH * 1.1, vx: (Math.random() - .5) * 60 * g, vy: 260 * g + Math.random() * 240 * g, r: (20 + Math.random() * 22) * g * 1.15, f: Math.random() * 12, d: 9 + Math.random() * 12, z: .25 } : { x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k, r: (18 + Math.random() * 20) * g * 1.15, f: Math.random() * 12, d: 10 + Math.random() * 16, z: 1, t: Math.random() * -.25 }); } if (!fxLoop) { fxLoop = performance.now(); requestAnimationFrame(fx); } }
  function fx(t) { const x = $.fx.getContext('2d'), dt = Math.min(.05, (t - fxLoop) / 1000), g = lig ? 1 : .36, d = $.fx._d; fxLoop = t; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, $.fx.width, $.fx.height); deel = deel.filter(p => p.y < VH + 60); for (const p of deel) { if (p.t < 0) { p.t += dt; continue; } p.vy += 1900 * g * dt * p.z; p.x += p.vx * dt; p.y += p.vy * dt; p.f += p.d * dt; if (munt) { const k = munt.naturalWidth / 12; x.drawImage(munt, Math.floor(p.f) % 12 * k, 0, k, k, (p.x - p.r) * d, (p.y - p.r) * d, p.r * 2 * d, p.r * 2 * d); } } if (deel.length) requestAnimationFrame(fx); else fxLoop = 0; }

  /* ---------- de klep: een koffer die dichtklapt en op een nieuwe plek weer opengaat ---------- */
  function klepDoor(tekst, wissel) {
    const [b, o] = $.klep.children, nr = stap; zie($.klep, true); zegOp($.klep.lastChild, tekst); $.klep.classList.add('tekst'); const D = { duration: 300, easing: 'cubic-bezier(.6,0,.9,.4)', fill: 'forwards' }; b.animate([{ transform: 'translateY(-101%)' }, { transform: 'none' }], D); o.animate([{ transform: 'translateY(101%)' }, { transform: 'none' }], D);
    setTimeout(() => { snd('klep'); schud(10); wissel(); }, 290); setTimeout(() => { snd('klik'); $.klep.classList.remove('tekst'); const U = { duration: 480, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }; b.animate([{ transform: 'none' }, { transform: 'translateY(-101%)' }], U); o.animate([{ transform: 'none' }, { transform: 'translateY(101%)' }], U).onfinish = () => { if (nr === stap || true) zie($.klep, false); }; }, 1750);
  }

  /* ---------- de intro ---------- */
  function intro(na) {
    const E = $.intro; E.replaceChildren(); zie(E, true); na(0, snel => { if (!snel) snd('intro'); }); const W = ['west', 'show', 'maffia', 'kluis'], zin = ['Twee koffers.', 'In één zit het geld.', 'De ander is leeg.', 'Wie geloof jij?'];
    W.forEach((w, i) => na(i * .95, snel => {
      if (snel) return; const d = maak('div', 'shot'), im = maak('img'); im.alt = ''; d.dataset.w = w; d.append(im); const ks = [0, 1].map(k => { const c = maak('canvas', 'ks'); const r = k ? G.r : G.l; zet(c, ...r); c.width = koffers[k].width; c.height = koffers[k].height; d.append(c); return c; }); const inn = maak('div', 'in'); inn.append(...d.childNodes); d.append(inn, maak('b', '', zin[i])); zet(im, G.ox, G.oy, G.iw, G.ih); E.append(d); while (E.children.length > 2) E.firstChild.remove(); inn.style.transformOrigin = `50% ${(G.dicht + G.bodem) / 2 / VH * 100}%`; snd('cut');
      plaatje(bg(w)).then(q => { im.src = q.src; }); plaatje(sheet(w)).then(vel => { const toon = [[1, 'goud'], [0, 'leeg'], null, [0, 'goud']][i]; ks.forEach((c, k) => tekenVel(c, vel, 'goud', 0, !k)); const q = i === 2 ? null : null; const doe = i === 0 ? [] : i === 1 ? [[1, 'goud']] : i === 2 ? [[0, 'leeg']] : [[0, 'leeg'], [1, 'goud']]; const t0 = performance.now(); const loop = t => { if (!d.isConnected) return; const p = klem((t - t0 - 160) / 480); for (const [k, so] of doe) tekenVel(ks[k], vel, so, Math.round(p * BEELDEN), !k); if (p < 1) requestAnimationFrame(loop); }; requestAnimationFrame(loop); if (i === 1 || i === 3) setTimeout(() => { if (d.isConnected) munten(i === 3 ? 26 : 34, G.r[0] + G.r[2] / 2, G.r[1] + G.r[3] * .5); }, 330); }).catch(() => { });
    }));
    na(3.8, () => { E.replaceChildren(); const L = maak('div', 'logo'); for (const n of ['bluf', 'truth', 'or']) { const i = maak('img', n); i.alt = ''; i.src = P(`logo-${n}.webp`); L.append(i); } E.append(maak('div', 'stralen'), L, maak('p', '', `${v.n} spelers. 1 winnaar.`)); E.classList.add('zwart'); });
    na(4.0, snel => { E.classList.add('t'); if (!snel) { snd('truth'); setTimeout(() => { flits('#cfe0ff'); schud(16); }, 330); } }); na(5.0, snel => { E.classList.add('b'); if (!snel) { snd('bluf'); setTimeout(() => { flits('#ff2b3f'); schud(24); }, 330); } }); na(5.9, snel => { E.classList.add('o'); if (!snel) { snd('kling'); munten(90, VW / 2, VH * .62, { kracht: 1.1, breed: 1.5 }); } });
  }
  const introWeg = () => { zie($.intro, false); $.intro.className = 'intro'; $.intro.replaceChildren(); };

  /* ---------- een nieuwe fase ---------- */
  const verloop = () => v ? ((v.pauze ? v.nu : Date.now() - skew) - v.van) / 1000 : 0;
  function begin(oud) {
    tijden.forEach(clearTimeout); tijden = []; const f = v.fase, mij = ik(), na = (sec, doe) => { const w = (sec - verloop()) * 1000; if (w <= 15) doe(w < -900); else tijden.push(setTimeout(() => doe(false), w)); }, N = naamVan, klaar = verloop() > 1.5;
    T.dataset.f = f; T.classList.remove('haast', 'lot'); zie($.klok, ['praat', 'haast'].includes(f)); zie($.vs, false); zie($.stempel, false); $.mot.classList.remove('aan'); $.gloed.classList.remove('aan'); if (f !== 'intro') introWeg(); if (f !== 'finale') { zie($.film, false); $.film.pause?.(); } stilRol = false; kop(''); koffersZien(['kijk', 'praat', 'haast', 'gekozen', 'open'].includes(f)); koffers.forEach(c => { c.classList.remove('winst', 'niks'); }); if (!['open'].includes(f)) [0, 1].forEach(k => zetKoffer(k, 'goud', 0));
    // op zijn eigen telefoon ziet een speler zijn koffer links
    const om = !lig && mij === v.b && v.b !== undefined, KA = om ? 1 : 0, KB = om ? 0 : 1, vanK = i => i === v.a ? KA : KB; if (v.a !== undefined) { zegOp(kaartjes[KA], mij === v.a ? 'Jouw koffer' : N(v.a)); zegOp(kaartjes[KB], mij === v.b ? 'Jouw koffer' : N(v.b)); }
    const plek = v.finale && ['intro', 'spelers', 'schema'].includes(f) ? (wereldNu && wereldNu !== 'kluis' ? wereldNu : 'west') : v.wereld; if (f !== 'lobby' && plek && !(f === 'schema' && !v.d && v.r && !v.finale) && f !== 'finale') wereld(plek, klaar);
    if (f === 'lobby') { wereld('west', true); onder(''); }
    if (f === 'intro') { onder(''); intro(na); klaarzetten('west'); }
    if (f === 'spelers') { wereld(plek, true); kop(`${v.n} spelers. 1 winnaar.`, 'top'); onder(''); const n = v.n; Object.values(cams).forEach(c => c.classList.remove('inn')); plaatsAlles(true); for (let i = 0; i < n; i++) { const c = camVan(i); c.classList.add('wacht'); na(.15 + i * Math.min(.42, 3.6 / n), snel => { c.classList.remove('wacht'); if (!snel) { c.classList.add('inn'); snd('plop' + (1 + i % 3)); } }); } klaarzetten(v.wereld); }
    else Object.values(cams).forEach(c => c.classList.remove('wacht', 'inn'));
    if (!['duel', 'finale'].includes(f)) Object.values(cams).forEach(c => c.classList.remove('licht'));
    if (f === 'schema') { const nieuw = !v.d, doe = () => { wereld(plek, true); schemaTeken(); plaatsAlles(true); kop(v.finale ? 'De finale' : v.ronde, 'top'); }; onder(''); if (nieuw && v.r && !v.finale && !klaar) { klepT = Date.now() + 290; klepDoor(v.ronde, () => { klepT = 0; doe(); }); } else doe(); klaarzetten(v.wereld); na(nieuw && v.r && !v.finale ? 3.1 : 1.1, snel => { onder(`${N(v.a)} tegen ${N(v.b)}`); if (!snel) snd('tel'); }); } else schemaTeken();
    if (f === 'duel') duel(na, 0); if (f === 'finale') finale(na);
    if (f === 'kijk') { if (mij === v.kijker) { onder(''); } else { onder(`${N(v.kijker)} kijkt in de koffer. Let goed op dat gezicht!`); } if (!klaar) snd('klik'); }
    if (f === 'praat') onder(lig ? `${N(v.kijker)} weet wat erin zit. ${N(v.kiezer)} mag houden of ruilen.` : '');
    if (f === 'haast') { T.classList.add('haast'); onder(lig ? `${N(v.kiezer)} moet nu kiezen!` : ''); if (!klaar) snd('gong'); }
    if (f === 'gekozen') { const r = v.keuze === 'ruil', wie = mij === v.kiezer ? 'Jij' : N(v.kiezer); onder(''); na(.05, snel => { kop([wie, r ? (wie === 'Jij' ? 'ruilt!' : 'ruilt!') : 'houdt de eigen koffer!'].map((x, i) => i && wie === 'Jij' ? (r ? 'ruilt!' : 'houdt je eigen koffer!') : x), r ? 'rood' : 'blauw'); if (!snel) snd(r ? 'ruilA' : 'houA'); }); na(1.35, snel => { if (snel) return; kop(''); if (r) { snd('zoef'); ruil(); } else { koffers.forEach(c => c.animate([{ transform: 'none' }, { transform: `translateY(${-16 * s}px)` }, { transform: 'none' }], { duration: 380, delay: 200 })); snd('dreun'); } }); }
    if (f === 'open') openen(na, vanK);
    if (f === 'uit') { const w = v.win, z = w === v.a ? v.b : v.a, naar = NAAR[v.n / 2 ** (v.r + 1)]; kop([mij === w ? 'Je bent door!' : `${N(w)} is door!`], 'laag'); onder(mij === z ? 'Jij ligt eruit. Kijk mee wie er wint!' : naar ? `Op naar ${naar}. ${N(z)} ligt eruit.` : ''); if (!klaar) snd('door'); }
    if (f === 'winnaar') { onder(''); wereld('kluis', true); na(.1, snel => { kop([mij === v.winnaar ? 'Jij wint!' : N(v.winnaar), mij === v.winnaar ? '' : 'wint Truth or Bluf!'], 'win'); if (!snel) { snd('win'); flits('#ffd76a'); } munten(lig ? 170 : 130, 0, 0, { regen: true }); }); for (let i = 1; i < 6; i++) na(i * 4, () => munten(lig ? 110 : 90, 0, 0, { regen: true })); }
    if (klepT <= Date.now()) plaatsAlles(klaar || f === 'schema');
  }
  function duel(na, t) {
    const N = naamVan, mij = ik(), { a, b, kijker: kj, kiezer: kz } = v; stilRol = true; T.classList.add('lot'); kop(v.fase === 'finale' ? 'De finale' : v.ronde, 'top');
    na(t + .05, snel => { for (const [i, x] of [[a, -1], [b, 1]]) { const c = camVan(i); if (!snel) c.animate([{ transform: `translateX(${x * VW * .7 * s}px)` }, { transform: `translateX(${-x * 14 * s}px)`, offset: .75 }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.2,.7,.2,1)' }); } if (!snel) snd('zoef'); }); na(t + .5, snel => { zie($.vs, true); if (!snel) { snd('vs'); schud(18); flits('#ffe7a8'); } });
    na(t + 1.7, () => onder('Wie mag er stiekem kijken?')); const e = camVan(kj), o = camVan(kz); for (let i = 0; i < 9; i++) na(t + 1.9 + i * .14 + i * i * .012, snel => { const c = i % 2 ? o : e; [e, o].forEach(q => q.classList.toggle('licht', q === c)); if (!snel) snd('tik'); });
    na(t + 4.1, snel => { e.classList.add('licht'); o.classList.remove('licht'); stilRol = false; for (const [c, r] of [[e, 'bluft'], [o, 'kiest']]) { c.dataset.rol = r; zegOp(c._rol, r === 'bluft' ? 'Bluft' : 'Kiest'); } onder(mij === kj ? 'Jij mag kijken. Daarna ga je bluffen!' : mij === kz ? `${N(kj)} kijkt en gaat bluffen. Geloof jij het?` : `${N(kj)} kijkt en bluft. ${N(kz)} kiest.`); if (!snel) snd('kling'); }); na(t + 5.3, () => [e, o].forEach(q => q.classList.remove('licht')));
  }
  function finale(na) {
    onder(''); Object.values(cams).forEach(c => c.classList.add('wacht')); const F = $.film; na(0, snel => { if (snel) return; zie(F, true); F.classList.remove('weg'); F.poster = P(`film-${vorm}.webp`); F.currentTime = 0; F.play().catch(() => { }); snd('finale'); kop('De finale', 'film_'); }); na(1.6, () => kop('')); na(3.95, snel => { wereld('kluis', true); if (!snel) { flits('#ffcf5e'); munten(80, VW / 2, VH * .75, { kracht: 1.25, breed: 1.6 }); } zie(F, false); Object.values(cams).forEach(c => c.classList.remove('wacht')); }); duel(na, 4.35);
  }
  function openen(na, vanK) {
    const N = naamVan, mij = ik(), w = v.win, z = w === v.a ? v.b : v.a, kw = vanK(w), kz = 1 - kw, mid = k => { const r = k ? G.r : G.l; return [r[0] + r[2] / 2, r[1] + r[3] * .55]; }; onder('Waar zit het geld?');
    na(.1, snel => { if (!snel) { snd('trom'); koffers.forEach(c => c.animate([0, 1, -1, 1.4, -1.4, 1.8, -1.8, 0].map(q => ({ transform: `translate(${q * 3 * s}px,0) rotate(${q * .35}deg)` })), { duration: 300, iterations: 5 })); } });
    na(1.75, snel => { if (snel) { zetKoffer(kw, 'goud', BEELDEN); zetKoffer(kz, 'leeg', BEELDEN); } else { gaOpen(kw, 'goud'); gaOpen(kz, 'leeg'); snd('open'); } });
    na(2.0, snel => { koffers[kw].classList.add('winst'); koffers[kz].classList.add('niks'); const [x, y] = mid(kw); zet($.gloed, x, y); $.gloed.classList.add('aan'); const [mx, my] = mid(kz); zet($.mot, mx, my); $.mot.classList.add('aan'); onder(''); kop([mij === w ? 'Jij hebt het geld!' : `${N(w)} heeft het geld!`], 'goudt'); if (!snel) { munten(110, x, y); flits('#ffdf8a'); schud(12); snd('goud'); } });
    if (v.waar !== null && v.waar !== undefined) na(3.9, snel => { kop(''); $.stempel.src = P(`stempel-${v.waar ? 'truth' : 'bluf'}.webp`); $.stempel.className = 'stempel ' + (v.waar ? 't' : 'b'); zie($.stempel, true); const zei = v.zegt === 'geld' ? 'er zit geld in' : 'hij is leeg'; onder(v.waar ? `${N(v.kijker)} zei “${zei}” en dat klopte.` : `${N(v.kijker)} zei “${zei}” en dat was bluf!`); if (!snel) snd(v.waar ? 'truth' : 'bluf'); });
  }

  /* ---------- van buiten ---------- */
  function klaarzetten(w) { return Promise.all([bg(w), sheet(w)].map(n => plaatje(n).catch(() => { }))); }
  async function laad() { await Promise.all([klaarzetten('west'), plaatje('munt.webp').catch(() => { }), ...['truth', 'bluf', 'or', 'heel'].map(n => plaatje(`logo-${n}.webp`).catch(() => { }))]); ['show', 'maffia', 'kluis'].reduce((p, w) => p.then(() => klaarzetten(w)), Promise.resolve()); $.film.src = `${HIER}film/kluis-${vorm}.mp4`; $.film.preload = 'auto'; }
  function toon(n) {
    if (n !== gem) { gem = n; const q = Date.now() - n.nu; if (v === null || q < skew || q > skew + 1500 || n.pauze) skew = q; } v = n; zie($.pauzeL, !!v.pauze); const nr = `${v.fase}/${v.stap ?? 0}/${v.r}/${v.d}/${ik()}`; if (nr !== stap) { const oud = stap; stap = nr; begin(oud); } else plaatsAlles(false); klokken();
  }
  let laatsteTel = null; function klokken() { if (!v?.tot || !['praat', 'haast'].includes(v.fase)) return; const r = Math.max(0, Math.ceil((v.tot - (v.pauze ? v.nu : Date.now() - skew)) / 1000)); zegOp($.klok.firstChild, String(r)); $.klok.classList.toggle('kort', v.fase === 'haast' || r <= 10); if (r !== laatsteTel) { laatsteTel = r; if (!v.pauze && (v.fase === 'haast' || r <= 5) && r > 0) { snd('tik'); $.klok.animate([{ transform: 'scale(1.18)' }, { transform: 'none' }], { duration: 260 }); } } }
  const klokT = setInterval(klokken, 120), ro = new ResizeObserver(maat); ro.observe(doos); maat();
  /* de koffer op de telefoon van wie mag kijken */
  const eigenKoffer = (c, geld) => { const nr = stap; plaatje(sheet(v.wereld)).then(vel => { const t0 = performance.now(), loop = t => { if (!c.isConnected) return; const p = klem((t - t0 - 500) / 700); tekenVel(c, vel, geld ? 'goud' : 'leeg', Math.round(p * BEELDEN), false); if (p < 1) requestAnimationFrame(loop); }; tekenVel(c, vel, 'goud', 0, false); requestAnimationFrame(loop); }); };
  return { e: T, toon, maat, laad, cams, camVan, eigenKoffer, munten, geo: () => ({ ...G, s, VH }), get wereld() { return wereldNu; }, stop() { clearInterval(klokT); ro.disconnect(); tijden.forEach(clearTimeout); T.remove(); } };
}

/* welke muziek hoort bij dit moment? */
export function muziekVoor(v) { const f = v.fase; return f === 'lobby' ? 'wacht' : f === 'intro' || f === 'finale' || f === 'open' || f === 'uit' ? null : f === 'winnaar' ? 'einde' : f === 'haast' ? 'haast' : v.wereld || 'wacht'; }
