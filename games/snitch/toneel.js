// Tekent De Snitch: het beeld van de stream (1920 x 1080) en het scherm van een speler. Allebei met 3D.
// Een speler krijgt de lichte stand op zijn eigen toestel: er gaat geen extra beeld over de verbinding van Nabil. Lukt 3D niet of is het te traag, dan blijft het gewone scherm met de camera's over (spelerPlan).
// const toneel = maakToneel(element, { soort: 'studio' | 'speler', doe, geluid, cam, naTegels, status, stil });  toneel.toon(v)
// v komt uit regels.js: beeld() voor de stream (alles wat kijkers mogen weten), voor(id) voor een speler (alleen wat hij mag weten).
const $ = (s, r = document) => r.querySelector(s);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = n => '€ ' + Math.round(n).toLocaleString('nl-NL');
const PORTRET = id => `plaatjes/${id === 0 ? 'host' : 'speler' + ((id - 1) % 12 + 1)}.webp`, HAND = k => `<img src="plaatjes/hand_${k}.webp" alt="${k}">`;
const ROLINFO = {
  boef: { naam: 'Boef', tekst: 'Jullie hebben net een bank overvallen. Maar er zitten snitches in de crew. Praat, let goed op en stem ze weg, voordat jij achter de tralies zit.' },
  snitch: { naam: 'Snitch', tekst: 'Jij wilt de buit voor jezelf. Elke nacht verlink je één boef bij de politie. Overdag doe je alsof je een gewone boef bent.' },
  advocaat: { naam: 'Advocaat', tekst: 'Elke nacht kies je één speler die je verdedigt. Wordt juist die verlinkt, dan is hij vrijgesproken. Niet twee nachten achter elkaar dezelfde.' },
  recherche: { naam: 'Undercover rechercheur', tekst: 'Elke nacht vul je één naam in het politiesysteem in. Groen = snitch. Rood = geen snitch. Zeg nooit dat jij undercover bent, anders ben je de volgende.' }
};
/* n vakken zo groot mogelijk in een rechthoek. Een halve laatste rij staat in het midden. */
function rooster(n, x, y, b, h, g = 14, vorm = 16 / 9) {
  if (!n) return []; let best = 0, K = 1; for (let k = 1; k <= n; k++) { const r = Math.ceil(n / k), m = Math.min((b - g * (k - 1)) / k, (h - g * (r - 1)) / r * vorm); if (m > best + .5) { best = m; K = k; } }
  const R = Math.ceil(n / K), cb = best, ch = best / vorm, y0 = y + (h - R * ch - (R - 1) * g) / 2;
  return Array.from({ length: n }, (_, i) => { const r = i / K | 0, in_ = r === R - 1 ? n - K * r : K, x0 = (b - in_ * cb - (in_ - 1) * g) / 2; return [x + x0 + (i - K * r) * (cb + g), y0 + r * (ch + g), cb, ch]; });
}
const rijtje = (n, y, w, max = 1840, g = 22) => { const b = Math.min(w, (max - (n - 1) * g) / Math.max(1, n)), x0 = (1920 - n * b - (n - 1) * g) / 2; return Array.from({ length: n }, (_, i) => [x0 + i * (b + g), y, b, b * 9 / 16]); };

function maakToneel(root, opts = {}) {
  const st = opts.soort !== 'speler', doe = opts.doe || (() => { }), metGeluid = !!opts.geluid;
  let V = null, Z = null, off = 0, W = 1920, H = 1080, staand = false, tegelKey = '', U = {}, uKey = '', oudK = {}, legKey = '', praat = new Set(), stad = {}, D3 = null, stand = { vorm: 'scene', licht: [], host: 'gewoon', namen: true };
  const nu = () => Date.now() + off, K = metGeluid ? KLANK : { snd() { }, stil() { }, muziek() { } };
  root.classList.add('toneel', st ? 'studio' : 'speler');
  root.innerHTML = `${st ? '<canvas class="drie"></canvas><div class="huds"></div>' : '<div class="scene"><canvas class="drie"></canvas><div class="huds"></div><canvas class="plat" hidden></canvas><div class="wijs"></div><div class="plussen"></div><div class="droomgeld" hidden><b></b><span></span></div></div>'}<div class="waas"></div><div class="veld"></div><div class="kop"><div class="bord"><h1></h1><time hidden></time></div><p></p></div><div class="buit" hidden></div><div class="laag"></div><div class="paneel"></div>`;
  const E = Object.fromEntries(['waas', 'veld', 'kop', 'buit', 'laag', 'paneel'].map(k => [k, $('.' + k, root)])); E.klok = $('time', E.kop);
  const vul = (e, h, k = h) => { if (e._k !== k) { e._k = k; e.innerHTML = h; return true; } return false; };
  const sp = id => (Z || V).spelers.find(p => p.id === id), naam = id => id === 0 ? 'Nabil' : sp(id)?.naam ?? '?';

  /* ---------- formaat ---------- */
  function maten() {
    const b = root.parentElement, bw = b?.clientWidth, bh = b?.clientHeight; if (!bw || !bh) return;
    if (st) { W = 1920; H = 1080; root.style.transform = `scale(${bw / 1920})`; D3?.maat(Math.min(1920, bw * Math.min(1.5, devicePixelRatio || 1)), Math.min(1080, bw * 9 / 16 * Math.min(1.5, devicePixelRatio || 1))); }
    else { staand = bw < bh * 1.15; W = staand ? 1080 : 1920; H = Math.max(staand ? 1500 : 860, Math.round(W * bh / bw)); root.style.zoom = bw / W; root.classList.toggle('staand', staand); root.classList.toggle('liggend', !staand); if (typeof MZ !== 'undefined') MZ.schaal = bw / W * Math.min(2, devicePixelRatio || 1); }
    root.style.width = W + 'px'; root.style.height = H + 'px'; legKey = ''; if (V) teken();
  }
  if (root.parentElement) new ResizeObserver(maten).observe(root.parentElement);

  /* ---------- 3D bij een speler ----------
     sceneV: wat de 3D-scène van een speler te zien krijgt. Ook hier geldt: alleen wat hij mag weten. v komt uit regel.voor(id), dus wie slaapt weet niet eens welke beurt het is. */
  const WACHTERS = [1, 2, 3, 4, 5].map(id => ({ id, naam: '', kleur: KLEUREN[id - 1], staat: 'vrij' }));   // in de wachtkamer hangt alvast wat crew rond
  function sceneV(v) {
    if (v.fase === 'lobby' && !v.spelers.length) return { ...v, spelers: WACHTERS }; const w = v.wakker; if (v.fase !== 'nacht' || v.inslaap || !w) return v;
    return { ...v, stap: w.stap, nep: false, doel: null, wakker: [v.ik.id, ...(w.stap === 'snitch' ? (v.ik.maten || []).filter(i => sp(i)?.staat === 'vrij') : [])], keus: w.keus || {}, check: w.check || null, red: w.red ?? null };
  }
  /* Het droomspel: wie slaapt vangt geld met een mand (droomspel.js). Ook wie al uit het spel is, speelt mee. */
  const droom = st ? null : maakDroom(), droomt = v => !st && v?.fase === 'nacht' && !v.inslaap && !v.wakker && !!v.ik, dG = $('.droomgeld', root), dP = $('.plussen', root), dC = $('.plat', root); let dB = 2.6, platT = 0;
  function droomStand() {
    const in3 = D3?.naam === 'droom' && D3.s.droom.binnen?.visible, aan = droomt(V) && (in3 || !D3) && !V.pauze; if (dG.hidden === aan) dG.hidden = !aan; if (!aan) return; const d = droom.d, t = eur(d.geld), r = d.reeks > 2 ? d.reeks + ' op rij' : d.bezig ? '' : 'Schuif met je vinger';
    if (dG.firstChild.textContent !== t) dG.firstChild.textContent = t; if (dG.lastChild.textContent !== r) dG.lastChild.textContent = r;
  }
  if (droom) {
    droom.opVang = (q, w) => { D3?.s.droom?.raak?.(q, w); K.snd('tel', { g: .2, snelheid: 1 + Math.min(.8, droom.d.reeks * .035) }); const B = D3 ? Math.max(2.5, Math.min(4.6, 3.5 * D3.p.cam.aspect)) : dB, p = document.createElement('b'); p.textContent = '+' + w.toLocaleString('nl-NL'); p.className = w >= 2500 ? 'veel' : ''; p.style.left = (50 + 50 * q.x / B) + '%'; p.onanimationend = () => p.remove(); if (dP.children.length > 7) dP.firstChild.remove(); dP.append(p); };
    droom.opMis = q => D3?.s.droom?.mis?.(q);
    const mik = e => { if (!droomt(V)) return; const r = root.parentElement.getBoundingClientRect(), b = r.width * (E.sc?.[2] || W) / W; droom.mik((e.clientX - r.left) / b * 2 - 1); }; root.addEventListener('pointerdown', mik); root.addEventListener('pointermove', mik);
    const pijl = { ArrowLeft: -1, ArrowRight: 1 }; addEventListener('keydown', e => { if (pijl[e.key] && droomt(V)) { e.preventDefault(); droom.duw(pijl[e.key]); } }); addEventListener('keyup', e => { if (pijl[e.key]) droom.duw(0); });
  }
  /* zonder 3D: hetzelfde spelletje, plat getekend */
  function plat(n) {
    const aan = droomt(V) && !D3; dC.hidden = !aan; if (!aan) { platT = 0; droomStand(); return; } requestAnimationFrame(plat); const dt = platT ? Math.min(.1, (n - platT) / 1000) : 0; if (dt && dt < .024) return; platT = n; if (document.hidden) return; droom.nacht(V.nacht);
    const z = root.parentElement.clientWidth / W * Math.min(1.5, devicePixelRatio || 1), b = Math.round(E.sc[2] * z), h = Math.round(E.sc[3] * z); if (dC.width !== b || dC.height !== h) { dC.width = b; dC.height = h; } if (!V.pauze) droom.stap(dt, dB); const x = dC._x ||= dC.getContext('2d', { alpha: false }); PLAAT[V.ik.id] ||= Object.assign(new Image(), { src: PORTRET(V.ik.id) }); dB = tekenDroom(x, b, h, droom, PLAAT[V.ik.id], sp(V.ik.id)?.kleur); droomStand();
  }
  /* hoe het scherm verdeeld is: S = deel van de hoogte voor de animatie, C = voor de camera's, de rest is voor de knoppen. In het liggende scherm staan de knoppen rechts. */
  function driePlan(v, s) {
    const ids = v.spelers.map(p => p.id), vrijI = v.spelers.filter(p => p.staat === 'vrij').map(p => p.id), ik = v.ik, f = v.fase, w = v.wakker, B = staand ? W : 1250, vak = {}, gap = staand ? 14 : 18; let S, C, L = [0, ...ids], groot = [], los = null, top = 185;
    if (f === 'lobby') { [S, C] = ids.length ? [.44, .32] : [.64, 0]; top = 120; } else if (f === 'intro') { [S, C] = s.scene === 'c' && staand ? [.52, .28] : [1, 0]; L = s.scene === 'c' && ids[s.mug] ? [ids[s.mug]] : []; top = s.scene === 'c' ? 40 : staand ? H * .12 : 0; }
    else if (f === 'rol') { [S, C] = [.46, .15]; }
    else if (f === 'nacht') { if (v.inslaap) [S, C, L] = [.66, 0, []]; else if (!w) { [S, C, L] = [.76, 0, []]; los = ik.id; top = 60; } else if (w.stap === 'snitch') { [S, C] = [.3, .4]; groot = [0, ik.id, ...(ik.maten || []).filter(i => vrijI.includes(i))]; L = w.doelen; } else if (w.stap === 'recherche') { [S, C, L] = [w.doelen.length > 8 ? .33 : .39, 0, []]; los = 'duo'; } else { [S, C] = [.22, .19]; L = [0, ...(w.doelen.includes(ik.id) ? [] : [ik.id]), ...w.doelen]; } }
    else if (f === 'ochtend') { const wie = v.ochtend.wie; [S, C] = s.o === 1 ? [.58, .2] : [.48, .26]; if (s.o === 1 && wie) L = [wie]; }
    else if (f === 'verhoor' || f === 'herstem') [S, C] = [.3, .4]; else if (f === 'uitslag') [S, C] = [.36, .42];
    else if (f === 'sps') { [S, C] = [.44, v.sps.wie.includes(ik.id) ? .17 : .28]; L = v.sps.wie; } else if (f === 'gum') { [S, C] = [.54, .23]; L = [v.weg.id]; }
    else if (f === 'einde') { [S, C] = [.45, .3]; if (v.winnaars.length) { groot = v.winnaars; L = [0, ...ids.filter(i => !v.winnaars.includes(i))]; } }
    const sh = Math.round(staand ? H * S : C ? H * S / (S + C) : H), y0 = sh + (staand ? 6 : 0), ch = (staand ? H * C : H - sh - 30) - 6, vm = staand ? 1.25 : 16 / 9, zet = (l, r, k) => l.forEach((id, i) => { if (r[i]) vak[id] = [...r[i], k]; });
    if (f === 'intro' && s.scene === 'c') zet(L, staand ? [[170, sh - 40, 740, 460]] : [[1010, H * .16, 690, 388]], 'mug');
    else if (groot.length) { const g1 = ch * (L.length ? .45 : 1); zet(groot, rooster(groot.length, 20, y0, B - 40, g1 - gap, gap, vm), 'gewoon'); zet(L, rooster(L.length, 20, y0 + g1, B - 40, ch - g1, gap, vm), 'gewoon'); }
    else if (ch > 0 && L.length) { const lv = L.filter(i => i === 0 || vrijI.includes(i) || L.length < 3), lu = L.filter(i => !lv.includes(i)), stk = lu.length && lv.length ? Math.round(ch * .26) : 0; zet(lv, rooster(lv.length, 20, y0, B - 40, ch - stk - (stk ? gap : 0), gap, vm), L.length < 3 ? 'groot' : 'gewoon'); zet(lu, rooster(lu.length, 20, y0 + ch - stk, B - 40, stk || ch, gap, vm), 'klein'); }
    let pn = staand ? [0, y0 + Math.max(0, ch), W, H - y0 - Math.max(0, ch)] : [1264, 214, 632, H - 234]; if (f === 'intro' && (s.scene !== 'c' || !staand)) pn = [0, H, W, 0];
    if (los === 'duo') zet([0, ik.id], staand ? [[24, 196, 236, 178], [W - 260, 196, 236, 178]] : [[34, 40, 300, 169], [916, 40, 300, 169]], 'klein');
    else if (los) { if (staand) { const th = Math.min(300, H - sh - 80); vak[los] = [34, sh + 20, th * 1.25, th, 'gewoon']; pn = [34 + th * 1.25 + 10, sh, W - 44 - th * 1.25, H - sh]; } else { vak[los] = [1264 + 146, H - 250, 340, 200, 'gewoon']; pn = [1264, 214, 632, H - 484]; } }
    return { vak, sc: [0, 0, f === 'intro' ? W : B, sh], pn, top: staand ? Math.min(.42, top / sh) : 0 };   // liggend staat de titel boven de knoppen, dan is het hele beeld voor de animatie
  }
  /* bordjes boven de hoofden in de scène: jij, en wie er praat */
  function wijzers() {
    droomStand();
    const k = D3?.naam === 'kamer' && D3.s.kamer, box = $('.wijs', root); if (!box || !V) return; const ikI = V.ik?.id, L = !k || V.fase === 'lobby' && !V.spelers.length ? [] : [...new Set([ikI, ...praat])].filter(id => id && k.m.get(id)?.f.g.visible && sp(id)).slice(0, 5), sch = E.sc ? E.sc[2] / D3.p.w : 1;
    while (box.children.length < L.length) box.append(document.createElement('b')); [...box.children].forEach((b, i) => { const id = L[i]; b.hidden = !id; if (!id) return; const F = k.m.get(id).f, p = F.g.position, q = D3.p.naarScherm(p.clone().set(p.x, p.y + 2.62 + Math.max(0, F.n.hoog), p.z)), t = id === ikI ? 'Jij' : naam(id); if (b.textContent !== t) { b.textContent = t; b.classList.toggle('ik', id === ikI); b.style.setProperty('--k', sp(id).kleur); } b.style.transform = `translate(${(q.x * sch).toFixed(1)}px,${Math.max(staand ? 262 : 70, q.y * sch).toFixed(1)}px) translate(-50%,-100%)`; });
  }

  /* ---------- waar zijn we in de animatie? ---------- */
  function stadium(v) {
    const t = nu(), s = { k: '' };
    if (v.fase === 'intro') { const d = t - v.intro.van, n = v.spelers.length; s.scene = d < TIJD.introB ? 'a' : d < TIJD.introF ? 'b' : d < TIJD.introA ? 'f' : d < TIJD.introA + n * TIJD.mug ? 'c' : 'd'; s.mug = s.scene === 'c' ? Math.floor((d - TIJD.introA) / TIJD.mug) : -1; s.k = s.scene + s.mug; }
    if (v.fase === 'ochtend') { const d = t - v.ochtend.van; s.o = d < 2600 ? 0 : d < (v.ochtend.wie ? TIJD.cel : TIJD.vrij) ? 1 : 2; s.dicht = d >= 5480; s.k = 'o' + s.o + s.dicht; s.lk = 'o' + s.o; }
    if (v.fase === 'uitslag') { const d = t - v.uitslag.van, n = v.uitslag.stemmen.length; s.n = Math.max(0, Math.min(n, Math.floor((d - 600) / TIJD.stem) + 1)); s.klaar = d > 600 + n * TIJD.stem + TIJD.stemNa; s.k = 'u' + s.n + s.klaar; }
    if (v.fase === 'gum') { const d = t - v.weg.van; s.g = d < TIJD.gumWis ? 0 : v.weg.snitch === null ? 1 : 2; s.k = 'g' + s.g; }
    if (v.fase === 'sps' && v.sps.uit) { const d = t - v.sps.uit.van; s.s = d < TIJD.spsTel ? 1 : d < TIJD.spsTel + 1000 ? 2 : 3; s.tel = Math.min(2, Math.floor(d / 800)); s.k = 's' + s.s + s.tel; }
    return s;
  }

  /* ---------- wie staat waar, op de stream ----------
     vorm: 'scene' = camera's boven en onder, 'groot' = de camera's vullen het beeld, 'uit' = alleen de scène. licht = wie er uitgelicht is (0 = de host). */
  function studioPlan(v, s) {
    const f = v.fase, ids = v.spelers.map(p => p.id), vrijI = v.spelers.filter(p => p.staat === 'vrij').map(p => p.id), hostW = stand.host !== 'weg', M = stand.vorm, vak = {}, zet = (L, r, k) => L.forEach((id, i) => { if (r[i]) vak[id] = [...r[i], k]; }), licht = stand.licht.filter(i => i === 0 || ids.includes(i)); let kop = 40;
    const met = L => hostW ? [0, ...L.filter(i => i !== 0)] : L.filter(i => i !== 0), strip = (L, h = 104) => { const b = h * 16 / 9; zet(L, rijtje(L.length, 1080 - 30 - h, b, 1840, 16), 'klein'); };
    if (f === 'intro') { if (s.scene === 'c' && ids[s.mug]) vak[ids[s.mug]] = [1010, 250, 760, 427, 'mug']; return { vak, kop, zonder: true }; }
    if (licht.length && !['ochtend', 'gum', 'sps', 'einde'].includes(f) && !(f === 'nacht' && !v.inslaap)) {   // uitlichten: zij groot, de rest ernaast
      const rest = (hostW && !licht.includes(0) ? [0] : []).concat(ids.filter(i => !licht.includes(i))), k = rest.length > 7 ? 2 : 1, rb = k === 2 ? 520 : 300; zet(licht, rooster(licht.length, 40, 150, 1840 - rb - 40, 890, 40), 'groot'); zet(rest, rooster(rest.length, 1920 - rb - 40, 150, rb, 890, 20), 'klein'); return { vak, kop: 28, dim: true };
    }
    if (f === 'nacht' && !v.inslaap) {
      if (splits(v)) { const w = v.wakker || [], L = met(w), rest = ids.filter(i => !w.includes(i)); if (M !== 'uit') { zet(L, M === 'groot' ? rooster(L.length, 40, 150, 880, 740, 46) : rooster(L.length, 40, 34, 880, 236, 30), M === 'groot' ? 'groot' : 'gewoon'); zet(rest, rooster(rest.length, 40, 944, 880, 104, 14), 'klein'); } return { vak, kop: M === 'groot' ? 28 : M === 'uit' ? 40 : 300, dim: M === 'groot' }; }
      const w = v.wakker || [], rest = ids.filter(i => !w.includes(i)); if (M === 'uit') return { vak, kop }; if (M === 'groot' && w.length) { const L = met(w), p = v.stap !== 'snitch' ? 780 : 0; zet(L, rooster(L.length, 40, 156, 1840 - p, 734, 46), 'groot'); strip(rest); return { vak, kop: 28, dim: true }; }
      const top = met(w); zet(top, rijtje(top.length, 34, top.length > 4 ? 330 : 390, 1840, 30), 'gewoon'); strip(rest); const h = top.length ? vak[top[0]][3] : 0; return { vak, kop: 34 + h + 30 };
    }
    if (f === 'ochtend' && s.o === 1) { const w = v.ochtend.wie; if (w) vak[w] = [1240, 330, 610, 343, 'groot']; if (hostW) vak[0] = [40, 34, 330, 186, 'gewoon']; return { vak, kop: 34 }; }
    if (f === 'gum') { vak[v.weg.id] = [40, 34, 560, 315, 'groot']; if (hostW) vak[0] = [1550, 34, 330, 186, 'gewoon']; strip(ids.filter(i => i !== v.weg.id)); return { vak, kop: 34 }; }
    if (f === 'sps') { const w = v.sps.wie, b = w.length > 2 ? 380 : 470; w.forEach((id, i) => { const l = i % 2 === 0, r = Math.floor(i / 2); vak[id] = [l ? 60 : 1860 - b, (w.length > 2 ? 280 : 380) + r * (b * 9 / 16 + 50), b, b * 9 / 16, 'groot']; }); if (hostW) vak[0] = [40, 34, 280, 158, 'gewoon']; strip(ids.filter(i => !w.includes(i))); return { vak, kop: 34 }; }
    if (f === 'einde' && v.winnaars.length) { const w = met(v.winnaars); zet(w, rijtje(w.length, 34, w.length > 5 ? 290 : 350, 1840, 26), 'gewoon'); strip(ids.filter(i => !v.winnaars.includes(i))); return { vak, kop: 34 + vak[w[0]][3] + 30 }; }
    const L = met(ids); if (M === 'uit') { if (hostW) vak[0] = [40, 34, 330, 186, 'gewoon']; return { vak, kop }; }
    if (M === 'groot') { zet(L, rooster(L.length, 40, 146, 1840, 904, 40), 'groot'); return { vak, kop: 24, dim: true }; }
    if (!L.length) return { vak, kop }; const k = Math.ceil(L.length / 2), boven = L.length < 4 ? L.length : k, r1 = rijtje(boven, 34, stand.host === 'groot' ? 330 : 360), h = r1[0][3]; zet(L.slice(0, boven), r1, 'gewoon'); const o = L.slice(boven); zet(o, rijtje(o.length, 1080 - 40 - h, r1[0][2]), 'gewoon'); return { vak, kop: 34 + h + 30 };
  }
  /* op het scherm van een speler */
  function spelerPlan(v) {
    const ids = v.spelers.map(p => p.id), vrijI = v.spelers.filter(p => p.staat === 'vrij').map(p => p.id), uit = ids.filter(i => !vrijI.includes(i)), ik = v.ik, f = v.fase, w = v.wakker; let g = { groot: [], gewoon: [0, ...vrijI], klein: uit }; const ph = Math.round(Math.max(640, H * (w && w.stap !== 'snitch' ? w.stap === 'recherche' ? .6 : .56 : .4)));
    if (f === 'lobby' || f === 'rol') g = { groot: [], gewoon: [0, ...ids], klein: [] }; if (f === 'intro') g = { groot: [], gewoon: [], klein: [] };
    if (f === 'nacht' && !v.inslaap) { if (w) { const m = (ik.maten || []).filter(i => vrijI.includes(i)); g = w.stap === 'snitch' ? { groot: [0, ik.id, ...m], gewoon: w.doelen, klein: [] } : w.stap === 'advocaat' ? { groot: [0], gewoon: w.doelen.includes(ik.id) ? w.doelen : [ik.id, ...w.doelen], klein: [] } : { groot: [0, ik.id], gewoon: [], klein: [] }; } else g = { groot: [ik.id], gewoon: [], klein: [] }; }   // wie slaapt, ziet alleen zichzelf
    if (f === 'ochtend' && v.ochtend.wie) g = { groot: [v.ochtend.wie], gewoon: [], klein: [0, ...ids.filter(i => i !== v.ochtend.wie)] }; if (f === 'gum') g = { groot: [v.weg.id], gewoon: [], klein: [0, ...ids.filter(i => i !== v.weg.id)] }; if (f === 'sps') g = { groot: v.sps.wie, gewoon: [], klein: [0, ...ids.filter(i => !v.sps.wie.includes(i))] }; if (f === 'einde' && v.winnaars.length) g = { groot: v.winnaars, gewoon: [], klein: [0, ...ids.filter(i => !v.winnaars.includes(i))] };
    const [x, y, b, h] = staand ? [20, 190, W - 40, H - 210 - ph] : [24, 188, 1216, H - 212], vak = {}, gap = 18, zet = (L, r, k) => L.forEach((id, i) => { vak[id] = [...r[i], k]; }), rest = [...g.gewoon, ...g.klein], vm = staand ? 1.25 : 16 / 9;
    if (g.groot.length) { const gh = rest.length ? h * (g.gewoon.length ? .42 : .6) : h; zet(g.groot, rooster(g.groot.length, x, y, b, gh, gap, vm), 'groot'); if (rest.length) rooster(rest.length, x, y + gh + gap, b, h - gh - gap, gap, vm).forEach((r, i) => { vak[rest[i]] = [...r, g.gewoon.includes(rest[i]) ? 'gewoon' : 'klein']; }); }
    else { const stk = g.klein.length ? Math.round(h * .17) : 0; zet(g.gewoon, rooster(g.gewoon.length, x, y, b, h - (stk ? stk + gap : 0), gap, vm), 'gewoon'); if (stk) zet(g.klein, rooster(g.klein.length, x, y + h - stk, b, stk, gap, vm), 'klein'); }
    const ps = E.paneel.style;[ps.left, ps.top, ps.width, ps.height] = (staand ? [0, H - ph, W, ph] : [1264, 150, 632, H - 174]).map(q => q + 'px'); return { vak };
  }
  function leg(v, s) {
    const g = st ? studioPlan(v, s)   : D3 || droomt(v) ? driePlan(v, s) : spelerPlan(v), key = JSON.stringify([g, W, H]); if (key === legKey) return; legKey = key;
    if (!st) { const [, , pb, ph] = g.pn || (staand ? [0, 0, W, parseFloat(E.paneel.style.height)] : [0, 0, 632, 0]); root.style.setProperty('--dos', Math.round(staand ? Math.min(pb - 68, Math.max(420, (ph - 420) * 1.333)) : 470) + 'px'); }
    if (g.sc) { E.sc = g.sc; root.style.setProperty('--lw', Math.round(g.sc[2]) + 'px'); root.style.setProperty('--lh', Math.round(g.sc[3]) + 'px'); const px = (e, r) => { [e.left, e.top, e.width, e.height] = r.map(q => Math.round(q) + 'px'); }, z = root.parentElement.clientWidth / W; px($('.scene', root).style, g.sc); px(E.laag.style, g.sc); px(E.paneel.style, g.pn); D3?.maat(g.sc[2] * z, g.sc[3] * z, g.top); } root.style.setProperty('--top', (g.kop ?? 24) + 'px'); root.classList.toggle('dim', !!g.dim); if (D3 && st) D3.rem = g.dim ? 45 : 0;
    for (const e of E.veld.children) { const r = g.vak[e.dataset.id], c = e.classList; c.toggle('niet', !r); for (const k of ['groot', 'gewoon', 'klein', 'mug']) c.toggle(k, r?.[4] === k); if (r) { const q = e.style;[q.left, q.top, q.width, q.height] = r.slice(0, 4).map(a => Math.round(a) + 'px'); q.setProperty('--u', Math.min(st ? 15.5 : 17, r[2] / (st ? 24 : 21)).toFixed(2) + 'px'); } }
  }

  /* ---------- de camera's ---------- */
  function tegels(v) {
    const key = JSON.stringify(v.spelers.map(p => [p.id, p.naam, p.kleur])); if (key === tegelKey) return; tegelKey = key; legKey = ''; const oud = new Map([...E.veld.children].map(e => [e.dataset.id, e]));
    E.veld.replaceChildren(...[{ id: 0, naam: 'Nabil', kleur: '#ffbf3a' }, ...v.spelers].map(p => {
      let e = oud.get(String(p.id)); const k = p.naam + p.kleur; if (e && e._wie === k) return e; e = document.createElement('div'); e._wie = k; e.className = 'tegel cam niet' + (p.id ? '' : ' host'); e.dataset.id = p.id; e.style.setProperty('--k', p.kleur);
      e.innerHTML = `<div class="beeld"><img class="leeg" src="${PORTRET(p.id)}" alt="">${opts.cam ? opts.cam(p.id) : ''}<i class="tralies"></i></div><p class="st" hidden></p><b>${esc(p.naam)}</b><i class="merk"></i><em class="rol" hidden></em><div class="stemmen"></div><i class="mic" title="Gedempt"></i>`; return e;
    })); opts.naTegels?.();
  }
  function merken(v, s) {
    const ik = v.ik, f = v.fase, w = v.wakker, kanStem = (f === 'verhoor' || f === 'herstem') && ik?.staat === 'vrij' && !ik.stem, tel = {}; if (f === 'uitslag') v.uitslag.stemmen.slice(0, s.n).forEach(([wie, d]) => (tel[d] ||= []).push(wie)); const max = Math.max(0, ...Object.values(tel).map(l => l.length));
    for (const e of E.veld.children) {
      const id = +e.dataset.id, p = id ? sp(id) : null, c = e.classList, zet = (k, aan) => c.toggle(k, !!aan); if (id && !p) continue; const nacht = f === 'nacht' && !v.inslaap;
      const kan = !st && p && (kanStem ? p.staat === 'vrij' && id !== ik.id && (!v.kandidaten || v.kandidaten.includes(id)) : w?.stap === 'snitch' ? w.doelen.includes(id) : w?.stap === 'advocaat' ? w.red === null && w.doelen.includes(id) : false), wis = f === 'gum' && v.weg.id === id;
      zet('cel', p?.staat === 'cel'); zet('weg', p?.staat === 'weg' && !(wis && s.g === 0)); if (wis && s.g === 0 && e._gum !== v.weg.van) { e._gum = v.weg.van; gumWeg(e, TIJD.gumWis - 150, v.weg.van, nu); }
      zet('slaapt', st && nacht && id && !v.wakker?.includes(id) && p.staat === 'vrij' && v.doel !== id && v.red !== id && v.check?.doel !== id); zet('wakker', st && nacht && v.wakker?.includes(id)); zet('praat', praat.has(id)); zet('kan', kan); zet('ik', ik?.id === id); zet('wint', f === 'einde' && v.winnaars.includes(id));
      zet('gekozen', !st && (U.kies === id || ik?.stem === id || w?.keus?.[ik.id] === id || w?.red === id)); zet('gestemd', (f === 'verhoor' || f === 'herstem') && v.gestemd.includes(id) || f === 'rol' && v.klaar.includes(id)); zet('kandidaat', f === 'herstem' && v.kandidaten?.includes(id) || f === 'uitslag' && s.klaar && v.uitslag.top.includes(id));
      zet('doel', st && nacht && (v.doel === id || v.stap === 'snitch' && Object.values(v.keus || {}).includes(id))); zet('gered', st && nacht && v.stap === 'advocaat' && v.red === id); zet('gezocht', st && nacht && v.stap === 'recherche' && v.check?.doel === id); zet('verliest', f === 'sps' && (s.s === 3 && v.sps.uit.verliezers.includes(id) || v.sps.klaar === id));
      const m = $('.merk', e), rol = p?.rol || (ik?.id === id ? ik.rol : ik?.maten?.includes(id) ? 'snitch' : null); m.dataset.t = st && nacht && v.stap ? ROLINFO[v.stap].naam.replace('Undercover ', '') : '';
      // rol bij de camera: op de stream alleen 's nachts bij wie naar voren komt (.merk) en na afloop, bij een speler alleen die van zijn mede-snitches
      const rE = $('.rol', e), toon = rol && (f === 'einde' || !st && f !== 'intro' && ik?.maten?.includes(id)); rE.hidden = !toon; if (toon) { rE.dataset.rol = rol; rE.textContent = ROLINFO[rol].naam.replace('Undercover ', ''); }
      const uit = p?.staat === 'cel' ? 'Achter de tralies' : p?.staat === 'weg' && !(wis && s.g < 2) ? (p.bleek === 'snitch' ? 'Snitch' : p.bleek === 'onschuldig' ? 'Onschuldig' : 'Weg') : '', status = uit || opts.status?.(id) || '', sE = $('.st', e); sE.hidden = !status || wis; sE.textContent = status; zet('snitch', p?.bleek === 'snitch' && p.staat === 'weg'); zet('stil', opts.stil?.(id));
      let h = ''; if (f === 'uitslag' && tel[id]) h = `<b class="${tel[id].length === max ? 'max' : ''}">${tel[id].length}</b>${tel[id].filter(Boolean).map(x => `<i style="--k:${sp(x)?.kleur}">${esc(naam(x))}</i>`).join('')}`;
      if (nacht && (st ? v.stap === 'snitch' : w?.stap === 'snitch')) { const kz = Object.entries((st ? v.keus : w.keus) || {}).filter(([, d]) => d === id).map(([x]) => +x); if (kz.length) h = kz.map(x => `<i style="--k:${sp(x)?.kleur}">${esc(naam(x))}</i>`).join(''); }
      if (f === 'sps' && !st && v.sps.wie.includes(id)) { const u = v.sps.uit; h = `<span class="hand">${u ? HAND(s.s > 1 ? u.keus[id] : 'steen') : v.sps.gekozen.includes(id) ? '✓' : '…'}</span>`; } vul($('.stemmen', e), h);
    }
  }

  /* ---------- titelbord en klok ---------- */
  function kop(v, s) {
    const f = v.fase, ik = v.ik, n = v.spelers.length, vr = v.spelers.filter(p => p.staat === 'vrij').length; let t = 'De Snitch', u = '';
    if (f === 'lobby') u = st ? (n ? `${n} ${n === 1 ? 'boef' : 'boeven'} in de crew` : 'De crew komt bij elkaar') : '';
    if (f === 'rol') { t = st ? 'De rollen zijn verdeeld' : 'Dit ben jij'; u = st ? `${v.klaar.length} van de ${n} kennen hun rol` : 'Laat dit scherm aan niemand zien'; }
    if (f === 'nacht') { t = 'Nacht ' + v.nacht; if (v.inslaap) u = 'Iedereen gaat slapen'; else if (st) u = v.nep ? (v.stap === 'snitch' ? 'Er is geen snitch meer over' : `De ${v.stap === 'recherche' ? 'rechercheur' : 'advocaat'} is er niet meer bij`) : v.stap === 'snitch' ? (v.doel ? `${naam(v.doel)} is verlinkt` : `${v.wakker?.length === 1 ? 'De snitch is' : 'De snitches zijn'} wakker. Wie wordt verlinkt?`) : v.stap === 'recherche' ? 'De undercover rechercheur zoekt één naam op' : v.red ? `De advocaat verdedigt ${naam(v.red)}` : 'Wie verdedigt de advocaat vannacht?'; else u = v.wakker ? { snitch: 'Jullie zijn wakker. Fluister, en tik op wie je verlinkt.', recherche: 'Jij bent wakker. Vul één naam in.', advocaat: 'Jij bent wakker. Wie verdedig je vannacht?' }[v.wakker.stap] : 'Vang het geld in je droom'; }
    if (f === 'ochtend') { const o = v.ochtend; t = 'Ochtend'; u = s.o === 0 ? 'Is er vannacht iemand verlinkt?' : o.wie ? `${naam(o.wie)} is verlinkt bij de politie` : o.gered ? 'Niemand naar de gevangenis' : 'Niemand is verlinkt'; }
    if (f === 'verhoor') { t = 'Verhoor'; u = st ? `${v.gestemd.length} van de ${vr} hebben gestemd` : ik?.staat !== 'vrij' ? 'Je kijkt mee' : ik.stem ? 'Je stem is binnen' : 'Praat, en tik op wie weg moet'; }
    if (f === 'herstem') { t = 'Herstemmen'; u = 'Kies tussen ' + v.kandidaten.map(naam).join(' en '); }
    if (f === 'uitslag') { const x = v.uitslag; t = x.ronde === 2 ? 'Tweede stemming' : 'De stemmen'; u = !s.klaar ? (x.stemmen.length ? 'Wie krijgt de meeste stemmen?' : '') : !x.top.length ? 'Niemand heeft gestemd. Iedereen blijft.' : x.top.length === 1 ? `${naam(x.top[0])} moet weg` : x.ronde === 1 ? 'We stemmen opnieuw' : 'Steen, papier, schaar beslist'; }
    if (f === 'sps') { const x = v.sps; t = 'Steen, papier, schaar'; u = 'Wie verliest, wordt weggegumd'; void x; }
    if (f === 'gum') { t = 'Weggegumd'; u = ''; } if (f === 'einde') { t = v.winnaar === 'snitches' ? 'De snitches winnen' : 'De boeven winnen'; u = v.winnaars.length ? `${eur(v.deel)} ${v.winnaars.length === 1 ? 'voor' : 'per persoon voor'} ${v.winnaars.map(naam).join(', ')}` : 'Niemand is over om de buit te verdelen'; } if (v.pauze) u = 'Even pauze. Het spel gaat zo verder.';
    const h1 = $('h1', E.kop), p = $('p', E.kop); if (h1.textContent !== t) h1.textContent = t; if (p.textContent !== u) p.textContent = u; p.hidden = !u; E.kop.hidden = st && f === 'intro';
    const uitN = k => v.spelers.filter(q => q.staat === k).length, inUit = !st || splits(v) || ['lobby', 'intro', 'einde', 'sps', 'gum'].includes(f) || f === 'ochtend' && s.o === 1; E.buit.hidden = inUit; if (!inUit) vul(E.buit, `<b>${eur(v.inst.buit)}</b><span>${vr} vrij${uitN('cel') ? `, ${uitN('cel')} vast` : ''}${uitN('weg') ? `, ${uitN('weg')} weg` : ''}</span>`);
  }
  let laatsteTik = 0;
  function klok(v) {
    const over = v.tot && !v.pauze ? Math.max(0, Math.ceil((v.tot - nu()) / 1000)) : null, toon = over !== null && ['verhoor', 'herstem', 'sps', 'nacht'].includes(v.fase) && !v.inslaap && !(v.fase === 'sps' && v.sps.uit); E.klok.hidden = !toon; if (!toon) return; const t = Math.floor(over / 60) + ':' + String(over % 60).padStart(2, '0');
    if (E.klok.textContent !== t) { E.klok.textContent = t; if (st && over <= 10 && over > 0 && over !== laatsteTik && ['verhoor', 'herstem', 'sps'].includes(v.fase)) { laatsteTik = over; K.snd('tik'); } } E.klok.classList.toggle('haast', over <= 30 && v.fase === 'verhoor' || over <= 10);
  }

  /* ---------- het politiesysteem en het dossier van de advocaat ---------- */
  /* Het scherm op de laptop wordt getekend in politie.js. bron = de camera van die speler als die loopt, anders zijn portret */
  const PLAAT = {}, bron = id => { const f = E.veld.querySelector(`[data-id="${id}"] video`); if (f && !f.hidden && f.readyState > 1 && f.videoWidth) return f; return PLAAT[id] ||= Object.assign(new Image(), { src: PORTRET(id) }); };
  let pol = null, polT = {};
  function politie(e, v, check, log) {   // e = het blok met de canvas. Het blijft staan zolang de rechercheur wakker is
    const c = $('canvas', e); if (!c) return; if (pol?.doek !== c) { pol?.stop(); pol = maakPolitie(c, { bron, kleur: id => sp(id)?.kleur || '#6bffc9' }); pol.doek = c; }
    const sl = check ? v.nacht + '/' + check.doel : ''; if (check && polT.sl !== sl) polT = { sl, van: performance.now() }; const van = polT.van;
    pol.zet({ nacht: v.nacht, lijst: v.spelers.filter(x => x.staat === 'vrij' && x.id !== (v.ik?.id ?? v.wakker?.[0])).map(x => ({ id: x.id, naam: x.naam })), log: log.map(l => ({ naam: naam(l.doel), snitch: l.snitch })), check: check ? { ...check, naam: naam(check.doel) } : null, van });
    e.classList.toggle('zoekt', !!check); if (check) { const u = zoekUit(naam(check.doel).length); e.style.setProperty('--uit', u + 's'); e.style.setProperty('--tel', Math.round(u / .17)); e.dataset.uit = check.snitch ? 'ja' : 'nee'; } else delete e.dataset.uit;
  }
  const LAPTOP = `<div class="lap"><img class="kast" src="plaatjes/laptop.webp" alt=""><canvas></canvas><i class="glas"></i><i class="zwaai"></i><img class="hand l" src="plaatjes/hand_typL.webp" alt=""><img class="hand r" src="plaatjes/hand_typR.webp" alt=""></div>`;
  /* het bureau van de advocaat: foto van de cliënt, naam met de vulpen, handtekening en stempel */
  const BUREAU = `<div class="bureau"><div class="in"><img class="blad" src="plaatjes/bureau.webp" alt=""><div class="pola"><canvas width="400" height="400"></canvas><i>?</i><b></b></div><img class="clip" src="plaatjes/clip.webp" alt=""><span class="veldn">Cliënt</span><b class="naam"></b><svg class="krabbel" viewBox="0 0 200 80"><path pathLength="1" d="M8 52C18 20 30 8 36 20S22 66 30 62s18-40 26-38-10 34 0 32 14-24 22-22-6 22 4 20 12-18 20-16 0 16 10 12 14-20 24-18-8 24 6 20 22-12 40-22M20 70C70 58 130 60 186 66"/></svg><span class="briefje" hidden></span><img class="pen" src="plaatjes/pen.webp" alt=""><span class="inkt">Verdedigd</span><img class="stemp" src="plaatjes/stempel.webp" alt=""></div></div>`;
  function bureau(e, v, red, verboden) {
    const b = $('.bureau', e); if (!b) return; const br = $('.briefje', b); br.hidden = !verboden; if (verboden) br.innerHTML = 'Niet weer<br>' + esc(naam(verboden)) + '!';
    if (b._red === red) return; b._red = red; b.classList.toggle('klaar', red != null); if (red == null) return; const nm = naam(red), n = nm.length; $('.pola b', b).textContent = nm; $('.naam', b).textContent = nm; b.style.setProperty('--n', n); b.style.setProperty('--lt', Math.min(52, 236 / (n * .44)).toFixed(1)); b.style.setProperty('--stil', stempelOp(n) + 's');
    const c = $('.pola canvas', b), x = c.getContext('2d'), foto = () => { const p = bron(red), w = p.videoWidth || p.naturalWidth, h = p.videoHeight || p.naturalHeight; x.fillStyle = sp(red)?.kleur || '#ccc'; x.fillRect(0, 0, 400, 400); x.fillStyle = '#0003'; x.fillRect(0, 0, 400, 400); if (w) { const s = Math.max(400 / w, 400 / h); x.drawImage(p, (400 - w * s) / 2, (400 - h * s) / 2, w * s, h * s); } }; foto(); const p = bron(red); if (p.tagName === 'IMG' && !p.complete) p.addEventListener('load', foto, { once: true });
  }

  /* ---------- de laag over het beeld: grote teksten ---------- */
  const splits = v => st && v.fase === 'nacht' && !v.inslaap && !v.nep && ['recherche', 'advocaat'].includes(v.stap);   // links de speler, rechts wat hij doet
  function laag(v, s) {
    const f = v.fase; let h = '', k = f + v.seq + (s.lk ?? s.k); const kreet = (a, b = '', kl = '') => `<div class="uitroep ${kl}">${b ? `<span>${b}</span>` : ''}<b class="kreet">${a}</b></div>`;
    if (f === 'intro') { if (s.scene === 'c') { const p = v.spelers[s.mug]; h = p ? `<div class="mugbord" style="--k:${p.kleur}"><span>Verdachte ${s.mug + 1}</span><b>${esc(p.naam)}</b></div>` : ''; } if (s.scene === 'd') { h = `<div class="filmlogo"><i></i><img src="logo-rand.webp" alt="De Snitch"></div>`; k = 'logo' + v.intro.van; } if (!st && !D3) { h = s.scene === 'd' || s.scene === 'c' ? h : `<div class="filmlogo"><i></i><img src="logo-rand.webp" alt="De Snitch"></div>`; k = s.scene === 'c' ? k : 'logo'; } if ((st || D3) && 'abf'.includes(s.scene)) k = 'film'; }
    if (splits(v)) { h = `<div class="zij ${v.stap}">${v.stap === 'recherche' ? LAPTOP : BUREAU}</div>`; k = 'zij' + v.stap + v.nacht; }
    if (f === 'nacht' && v.inslaap) h = kreet('Nacht ' + v.nacht, '', 'nacht');
    if (f === 'ochtend') { const o = v.ochtend; if (s.o === 0) h = kreet('Goedemorgen', '', 'dag'); if (s.o === 1 && o.wie && s.dicht) { h = `<div class="uitroep onder"><span class="stempel">Verlinkt</span></div>`; k += 'd'; } if (s.o === 1 && !o.wie && o.gered) h = `<div class="uitroep onder laat"><span class="stempel goed">Vrijgesproken</span></div>`; if (s.o === 1 && !o.wie && !o.gered) h = kreet('Rustige nacht'); }
    if (f === 'uitslag' && s.klaar) { const x = v.uitslag; h = kreet(!x.top.length ? 'Geen stemmen' : x.top.length === 1 ? esc(naam(x.top[0])) : 'Gelijkspel', '', 'onder' + (x.top.length === 1 ? ' o' : '')); }
    if (f === 'sps') { const x = v.sps; h = !x.uit ? '' : s.s === 1 ? kreet(['Steen', 'Papier', 'Schaar'][s.tel], '', 'onder kort') : s.s === 3 || x.klaar ? kreet(x.klaar || x.uit.verliezers.length === 1 ? esc(naam(x.klaar || x.uit.verliezers[0])) + ' verliest' : 'Nog een keer', '', 'onder klein') : ''; k += x.klaar; }
    if (f === 'gum') { const w = v.weg, nm = esc(naam(w.id)); h = s.g === 0 ? '' : s.g === 1 ? kreet('<i>.</i><i>.</i><i>.</i>', nm + ' was', 'onder bouw') : w.snitch ? kreet('een snitch!', nm + ' was', 'onder o') : kreet('onschuldig', nm + ' was', 'onder mis'); }
    if (f === 'einde') h = st ? '' : kreet(v.winnaar === 'snitches' ? 'De snitches winnen' : 'De boeven winnen', '', 'o'); if (v.pauze) { h = kreet('Pauze'); k = 'pauze'; } vul(E.laag, h, k);
    if (splits(v) && !v.pauze) v.stap === 'recherche' ? politie(E.laag.firstChild, v, v.check, v.log.slice(0, v.check ? -1 : undefined)) : bureau(E.laag, v, v.red, v.red == null ? v.verboden : null);
  }

  /* ---------- het paneel van een speler ---------- */
  function paneel(v, s) {
    if (st) return; const ik = v.ik, f = v.fase; const wacht = `<div class="blok wacht"><img src="logo-rand.webp" alt="De Snitch"><h2>${esc(opts.wachtTekst?.() || 'Even geduld…')}</h2><p>Kijk je mee op Twitch? Zet daar het geluid uit, dan hoor je geen echo.</p>${opts.animatie ? `<button type="button" class="anim" data-anim>${D3 ? 'Hapert het? Zet de animaties uit' : 'Zet de animaties aan'}</button>` : ''}</div>`; if (!ik || f === 'lobby') return vul(E.paneel, wacht);
    const R = ROLINFO[ik.rol], w = v.wakker, mat = (ik.maten || []).map(naam), kz = U.kies ? esc(naam(U.kies)) : '', knop = (a, t, uit) => `<button type="button" class="knop" data-a="${a}" ${uit ? 'disabled' : ''}>${t}</button>`, blok = (t, p = '', k = '') => `<div class="blok ${k}"><h2>${t}</h2>${p ? `<p>${p}</p>` : ''}</div>`; let h = '';
    const strip = f === 'intro' || f === 'rol' || droomt(v) ? '' : `<div class="mijnrol" data-rol="${ik.rol}"><img src="plaatjes/rol_${ik.rol}.webp" alt=""><span>Jouw rol<b>${R.naam}</b></span>${mat.length ? `<em>Mede-snitch: ${mat.map(esc).join(', ')}</em>` : ''}</div>`;
    if (f === 'intro' && D3) h = ''; else if (f === 'intro') h = blok('De overval', 'Zo meteen krijg je je rol te zien. Zorg dat niemand meekijkt.');
    else if (f === 'rol') h = `<div class="rolkaart${v.klaar.includes(ik.id) ? ' al' : ''}" data-rol="${ik.rol}"><img src="plaatjes/rol_${ik.rol}.webp" alt=""><div><h2>${R.naam}</h2><p>${R.tekst}</p>${mat.length ? `<p class="maat">Je mede-${mat.length === 1 ? 'snitch is' : 'snitches zijn'} ${mat.map(esc).join(', ')}.</p>` : ''}</div></div>${v.klaar.includes(ik.id) ? '<p class="ok">Begrepen. We wachten op de anderen.</p>' : knop('gezien', 'Ik begrijp mijn rol')}`;
    else if (droomt(v)) h = blok(ik.staat === 'vrij' ? 'Je droomt' : ik.staat === 'cel' ? 'Dromen in de cel' : 'Droom lekker door', 'Schuif met je vinger over het scherm en vang al het geld met je mand.', 'droomt');
    else if (ik.staat === 'weg' && f !== 'einde') h = blok('Je bent weggegumd', 'Je doet niet meer mee en krijgt geen geld. Je kunt nog wel meekijken. Je microfoon staat uit.'); else if (ik.staat === 'cel' && f !== 'einde') h = blok('Je zit achter de tralies', 'Je bent verlinkt bij de politie. Je microfoon staat uit en je kunt niet meer stemmen. Je kijkt mee tot het einde.');
    else if (f === 'nacht') {
      if (v.inslaap) h = blok('Ogen dicht', 'Iedereen gaat slapen. Houd je vinger klaar: in je droom regent het geld.');
      else if (w.stap === 'snitch') { const mijn = w.keus[ik.id], alle = [ik.id, ...(ik.maten || []).filter(i => sp(i)?.staat === 'vrij')], eens = mijn && alle.every(i => w.keus[i] === mijn); h = blok(eens ? 'Verstuurd naar de politie' : alle.length > 1 ? 'Wie verlinken jullie?' : 'Wie verlink je?', eens ? `${esc(naam(mijn))} wordt vannacht verlinkt.` : alle.length > 1 ? 'Fluister met elkaar en tik op een boef. Jullie moeten het eens zijn, anders wint de meerderheid.' : 'Tik op een boef.') + `<ul class="keuzes">${alle.map(i => `<li><b style="--k:${sp(i).kleur}">${i === ik.id ? 'Jij' : esc(naam(i))}</b>${w.keus[i] ? esc(naam(w.keus[i])) : '…'}</li>`).join('')}</ul>`; }
      else if (w.stap === 'recherche') h = w.check ? '<div class="scherm"><canvas></canvas></div>' : `<div class="scherm kiezen"><div class="sbalk"><b>Snorpol</b><span>Nacht ${v.nacht}</span></div><div class="gezichten" style="--k:${w.doelen.length > 8 ? 4 : 4}">${w.doelen.map(d => `<button type="button" data-kies="${d}" aria-pressed="${U.kies === d}"><img src="${PORTRET(d)}" alt="" style="background:${sp(d).kleur}"><span>${esc(naam(d))}</span></button>`).join('')}</div><p class="prompt">&gt; ${U.kies ? `<b>${kz}</b>` : 'Wie is de verdachte?'}<i></i></p>${(ik.log || []).length ? `<p class="log">${ik.log.slice(-3).map(l => `<span class="${l.snitch ? 'g' : 'r'}">${esc(naam(l.doel))}: ${l.snitch ? 'snitch' : 'geen snitch'}</span>`).join('')}</p>` : ''}</div>${knop('check', U.kies ? 'Zoek ' + kz + ' op' : 'Kies eerst een gezicht', !U.kies)}`;
      else h = `<div class="dos">${BUREAU}</div>` + (w.red ? `<p class="uitleg">Wordt ${esc(naam(w.red))} vannacht verlinkt, dan is hij vrijgesproken.</p>` : `<p class="uitleg">${U.kies ? `Je kiest ${kz}.` : 'Tik op wie je verdedigt. Jezelf mag ook.'}${w.verboden ? ` ${esc(naam(w.verboden))} mag niet, die had je vorige nacht.` : ''}</p>${knop('red', U.kies ? 'Verdedig ' + kz : 'Tik op een speler', !U.kies)}`);
    }
    else if (f === 'ochtend') h = blok('Het is ochtend', s.o === 0 ? 'Even kijken wat er vannacht is gebeurd…' : v.ochtend.wie === ik.id ? 'Jij bent verlinkt.' : v.ochtend.wie ? `${esc(naam(v.ochtend.wie))} zit achter de tralies.` : v.ochtend.gered ? 'Vrijgesproken. De advocaat had het goed.' : 'Niemand is verlinkt.');
    else if (f === 'verhoor' || f === 'herstem') h = ik.stem ? blok('Stem ingediend', `Jij stemde op ${esc(naam(ik.stem))}. Praat gerust verder.`, 'gestemd') : blok(f === 'herstem' ? 'Stem opnieuw' : 'Wie moet weg?', f === 'herstem' ? 'Kies tussen ' + v.kandidaten.map(naam).map(esc).join(' en ') + '.' : 'Praat met elkaar en tik op de speler die jij een snitch vindt. Je stem is definitief.') + knop('stem', U.kies ? 'Stem op ' + kz : 'Tik op een speler', !U.kies);
    else if (f === 'uitslag') h = blok('De stemmen', 'Kijk mee wie de meeste stemmen krijgt.');
    else if (f === 'sps') { const x = v.sps, mee = x.wie.includes(ik.id); h = mee && !x.uit ? (ik.sps ? `<div class="blok"><h2>Je koos ${ik.sps}</h2><span class="reus">${HAND(ik.sps)}</span><p>Even wachten op de ander…</p></div>` : `<div class="blok"><h2>Kies snel!</h2><div class="handen">${SPS.map(q => `<button type="button" data-sps="${q}">${HAND(q)}<span>${q}</span></button>`).join('')}</div></div>`) : blok('Steen, papier, schaar', mee ? 'Daar gaan we…' : x.wie.map(naam).map(esc).join(' tegen ') + '. Wie verliest, wordt weggegumd.'); }
    else if (f === 'gum') h = blok(v.weg.id === ik.id ? 'Je wordt weggegumd' : esc(naam(v.weg.id)) + ' wordt weggegumd', v.weg.snitch === null ? 'Was het een snitch?' : v.weg.snitch ? 'Het was een snitch!' : 'Het was geen snitch…');
    else if (f === 'einde') { const win = v.winnaars.includes(ik.id); h = blok(win ? 'Je hebt gewonnen!' : v.winnaar === 'snitches' ? 'De snitches zijn ermee vandoor' : 'De boeven hebben gewonnen', win ? `Jouw deel van de buit: ${eur(v.deel)}` : ik.staat === 'vrij' ? 'Jij krijgt deze keer niets.' : 'Alleen wie overblijft, deelt in de buit.', win ? 'win' : ''); }
    if (droom.d.geld && ik.staat === 'vrij' && f === 'ochtend' && s.o !== 1) h += `<p class="ok">In je droom ving je ${eur(droom.d.geld)}.</p>`; if (droom.d.totaal && f === 'einde') h += `<p class="ok">In je dromen ving je samen ${eur(droom.d.totaal)}.</p>`;
    vul(E.paneel, strip + h); if (f === 'nacht' && w?.stap === 'recherche' && w.check) politie($('.scherm', E.paneel), v, w.check, (ik.log || []).slice(0, -1)); if (f === 'nacht' && w?.stap === 'advocaat') bureau(E.paneel, v, w.red ?? null, w.red == null ? w.verboden : null);
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('button,[data-id]'); if (!b || !V) return; if (b.dataset.anim !== undefined) return opts.animatie?.(!D3); if (st) { if (b.dataset.id !== undefined) opts.klik?.(+b.dataset.id); return; } const w = V.wakker;
    if (b.dataset.a === 'gezien') return doe({ t: 'gezien' }); if (b.dataset.sps) return doe({ t: 'sps', k: b.dataset.sps }); if (b.dataset.kies) { U.kies = +b.dataset.kies; return teken(); } if (b.dataset.a && U.kies) { doe({ t: b.dataset.a, doel: U.kies }); if (b.dataset.a === 'stem') K.snd('stem'); return; }
    if (b.classList.contains('tegel') && b.classList.contains('kan')) { const id = +b.dataset.id; if (w?.stap === 'snitch') return doe({ t: 'snitch', doel: id }); U.kies = U.kies === id ? null : id; teken(); }
  });

  /* ---------- geluid en muziek: horen bij wat er in beeld gebeurt ---------- */
  function klank(v, s) {
    const f = v.fase, o = oudK, sec = van => (nu() - van) / 1000, nieuw = (k, w) => { const was = o[k]; o[k] = w; return was !== w; };
    if (nieuw('intro', v.intro?.van)) { for (const x of ['intro', 'mugs', 'logo', 'flits']) K.stil(x); if (v.intro) { const e = sec(v.intro.van), n = v.spelers.length; K.muziek(null); K.snd('intro', { van: e }); K.snd('mugs', { van: e - TIJD.introA / 1000, duur: n * TIJD.mug / 1000 }); for (let i = 0; i < n; i++) K.snd('flits', { van: e - (TIJD.introA + i * TIJD.mug) / 1000 }); K.snd('logo', { van: e - (TIJD.introA + n * TIJD.mug) / 1000 }); } }
    if (nieuw('fase', f + (v.inslaap ? 'in' : ''))) { if (f === 'rol') { for (const x of ['intro', 'mugs', 'logo', 'flits']) K.stil(x, .4); K.snd('rol'); } if (f === 'nacht' && v.inslaap) K.snd('slaap'); if (f === 'verhoor' || f === 'herstem') laatsteTik = 0; }
    if (f === 'nacht' && !v.inslaap && nieuw('stap', v.nacht + (st ? v.stap : v.wakker?.stap || 'slaap'))) { if (st ? !v.nep : v.wakker) K.snd('wakker'); } if (f !== 'nacht') o.stap = '';
    if (f === 'nacht') {
      if (st && nieuw('doel', v.nacht + '/' + (v.doel ?? ''))) { if (v.doel) K.snd('snitch'); } if (!st && v.wakker?.stap === 'snitch') { const mijn = v.wakker.keus[v.ik.id]; if (nieuw('mijn', v.nacht + '/' + mijn) && mijn) K.snd('schild', { g: .5 }); }
      const ch = st ? v.check : v.wakker?.check; if (nieuw('check', v.nacht + '/' + (ch?.doel ?? ''))) { if (ch) { const n = naam(ch.doel).length; K.demp?.(zoekUit(n) + 2.4); for (let i = 0; i < n; i++) K.snd('typ', { van: -i * ZOEK.letter, g: .85 + .15 * Math.sin(i * 7), snelheid: [1, .93, 1.07, .97, 1.12][i % 5] }); K.snd('enter', { van: -n * ZOEK.letter }); K.snd('zoek', { van: -(n * ZOEK.letter + ZOEK.start) }); K.snd(ch.snitch ? 'groen' : 'rood', { van: -zoekUit(n) }); } }
      const rd = st ? v.red : v.wakker?.red; if (nieuw('red', v.nacht + '/' + (rd ?? ''))) { if (rd) { const n = naam(rd).length; K.snd('foto', { van: -.24 }); for (let i = 0; i < n; i++) K.snd('pen', { van: -(AKTE.schrijf + i * AKTE.letter), snelheid: [1, 1.12, .92, 1.05][i % 4] }); K.snd('krabbel', { van: -(AKTE.schrijf + n * AKTE.letter + AKTE.krabbel) }); K.snd('stempel', { van: -stempelOp(n) }); K.snd('schild', { van: -(stempelOp(n) + .12), g: .7 }); } }
    }
    if (nieuw('ochtend', v.ochtend?.van)) { if (v.ochtend) { const e = sec(v.ochtend.van); K.snd('ochtend', { van: e }); if (v.ochtend.wie) { K.snd('sirene', { van: e - 2.6 }); K.snd('cel', { van: e - (KLANK.versie('cel') === 'B' ? 5.48 : 5.06) }); } else if (v.ochtend.gered) { for (const t of [2.95, 3.65, 4.41]) K.snd('hamer', { van: e - t }); K.snd('vrij', { van: e - 4.6 }); } } }
    if (f === 'uitslag') { if (nieuw('tal', v.uitslag.van + '/' + s.n) && s.n) K.snd('tel', { snelheid: 1 + s.n * .05 }); if (nieuw('uk', v.uitslag.van + '/' + s.klaar) && s.klaar) K.snd(v.uitslag.top.length === 1 ? 'aangewezen' : 'gelijk'); }
    if (f === 'sps') { if (nieuw('sps', v.sps.uit?.van)) { if (v.sps.uit) K.snd('spsTel', { van: sec(v.sps.uit.van) }); } if (nieuw('spsu', (v.sps.uit?.van || 0) + '/' + s.s) && s.s === 3) K.snd('spsUit'); }
    if (nieuw('gum', v.weg?.van)) { if (v.weg) { const e = sec(v.weg.van); K.snd('gum', { van: e }); K.snd('opbouw', { van: e - TIJD.gumWis / 1000 }); } } if (f === 'gum' && nieuw('bleek', v.weg.van + '/' + v.weg.snitch) && v.weg.snitch !== null) { K.stil('opbouw', .05); K.snd(v.weg.snitch ? 'raak' : 'onschuldig'); } if (nieuw('win', f === 'einde' ? v.seq : 0) && f === 'einde') K.snd(v.winnaar === 'snitches' ? 'winSnitch' : 'winBoeven');
    const over = v.tot ? (v.tot - nu()) / 1000 : 99;   // op de stream past de muziek bij het moment; een speler hoort alleen het wachtmuziekje als hij slaapt
    if (st) K.muziek(v.pauze ? null : f === 'lobby' || f === 'rol' ? 'wacht' : f === 'nacht' && !v.inslaap ? 'sluip' : f === 'verhoor' ? (over <= 30 ? 'haast' : 'verhoor') : f === 'herstem' ? 'haast' : f === 'sps' && !v.sps.klaar && !(s.s === 3 && v.sps.uit?.verliezers.length === 1) ? 'duel' : f === 'einde' ? 'einde' : null); else K.muziek(f === 'nacht' && !v.inslaap && !v.wakker && v.ik?.staat === 'vrij' ? 'nacht' : null);
  }

  /* ---------- alles tekenen ---------- */
  // Wie vannacht verlinkt is, zit in het geheugen meteen vast. In beeld pas als de celdeur dichtvalt, anders is de verrassing weg.
  function zicht(v, s) { if (v.fase !== 'ochtend' || !v.ochtend.wie || s.dicht) return v; const w = v.ochtend.wie; return { ...v, spelers: v.spelers.map(p => p.id === w ? { ...p, staat: 'vrij' } : p), ik: v.ik?.id === w ? { ...v.ik, staat: 'vrij' } : v.ik }; }
  function teken() {
    if (!V) return; const s = stad = stadium(V), v = Z = zicht(V, s), f = v.fase, uk = [f, v.seq, v.wakker?.stap].join(); if (uk !== uKey) { uKey = uk; U = {}; }
    root.dataset.fase = f; root.dataset.scene = s.scene || ''; root.dataset.sfeer = f === 'nacht' ? 'nacht' : 'dag'; root.dataset.stap = st ? v.stap || '' : v.wakker?.stap || (f === 'nacht' && !v.inslaap ? 'slaap' : ''); root.classList.toggle('pauze', !!v.pauze); root.classList.toggle('splits', splits(v)); root.classList.toggle('zondernaam', !stand.namen);
    if (!st) { const dr = droomt(v); root.classList.toggle('met3d', !!D3 || dr); if (dr && !D3 && !platT) { platT = 1; requestAnimationFrame(n => { platT = 0; plat(n); }); } if (f === 'rol' || f === 'intro') droom.opnieuw(); }
    tegels(v); if (!st) leg(v, s); D3?.toon(st ? v : sceneV(v), s); leg(v, s); merken(v, s); kop(v, s); klok(v); laag(v, s); paneel(v, s); klank(v, s);
  }
  setInterval(() => { if (!V || document.hidden && !st) return; const k = stadium(V).k; if (k !== stad.k) teken(); else klok(V); if (st || V.fase === 'verhoor') klank(V, stad); }, 60);
  maten();
  return {
    toon(v) { V = v; off = st ? 0 : (v.nu ?? Date.now()) - Date.now(); teken(); }, wis() { V = Z = null; tegelKey = ''; E.veld.replaceChildren(); root.dataset.fase = ''; K.muziek(null); },
    praat(l) { praat = new Set(l); D3?.praat(l); if (V) for (const e of E.veld.children) e.classList.toggle('praat', praat.has(+e.dataset.id)); },
    /* de 3D-studio laden bij de host, in volle kwaliteit */
    async laad(voortgang) { globalThis.SNITCH_MODEL ||= await import('./basis/modellen.js?v=42'); const { default: Studio } = await import('./basis/studio.js?v=42'); const d = new Studio($('.drie', root), $('.huds', root), { nu }); await d.warm(voortgang); D3 = d; maten(); d.start(); if (V) teken(); },
    /* 3D bij een speler: de lichte stand. opStop wordt aangeroepen als het toestel het niet aankan */
    async laadLicht(opStop) {
      if (D3) return; globalThis.SNITCH_MODEL ||= await import('./basis/modellen_licht.js?v=42'); const { default: Studio } = await import('./basis/studio.js?v=42'); if (D3) return;
      let c = $('.drie', root); if (c._op) { const n = document.createElement('canvas'); n.className = 'drie'; c.replaceWith(n); c = n; } c._op = 1; $('.huds', root).replaceChildren(); const d = new Studio(c, $('.huds', root), { nu, licht: true, spel: droom, opTraag: () => opStop?.('traag') });
      c.addEventListener('webglcontextlost', () => { if (D3 === d) opStop?.('weg'); }); d.scene('kamer'); d.naBeeld = wijzers; D3 = d; root.classList.add('met3d'); legKey = ''; d.maat(320, 240); maten(); d.start(); if (V) teken(); d.klaarzetten();
    },
    stop3D() { if (!D3 || st) return; const d = D3; D3 = null; d.stop(); dP.replaceChildren(); root.classList.remove('met3d'); E.laag.style.cssText = ''; $('.wijs', root).replaceChildren(); legKey = ''; E.paneel._k = E.laag._k = null; if (V) teken(); },
    zetStand(n) { stand = { ...stand, ...n }; legKey = ''; if (V) teken(); }, effect(n) { D3?.effect(n); }, teken, maten, get V() { return V; }, get stad() { return stad; }, get d3() { return D3; }, veld: E.veld
  };
}
/* de gum veegt de camera weg, gelijk met de grote gum in de scène: van boven naar beneden, met een rafelige rand */
function gumWeg(e, duur, van, nu) { const b = e.querySelector('.beeld'), stap = () => { const q = (nu() - van) / duur; if (q >= 1 || !e.isConnected) { b.style.maskImage = b.style.webkitMaskImage = ''; return; } const p = q * 108 - 4, r = Math.sin(q * 60) * 3, m = `linear-gradient(${180 + Math.sin(q * 34) * 9}deg,#0000 ${p + r}%,#000 ${p + r + 5}%)`; b.style.maskImage = b.style.webkitMaskImage = m; requestAnimationFrame(stap); }; stap(); }

/* ---------- gedeeld door host en speler ---------- */
function film(v, s) { if (v.srcObject !== s) v.srcObject = s || null; v.hidden = !s; if (s && v.paused) v.play().catch(() => { }); }
let meldT; const meld = t => { $('.melding')?.remove(); clearTimeout(meldT); const d = document.createElement('div'); d.className = 'melding'; d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); meldT = setTimeout(() => d.remove(), 6000); };
async function openCam(cam, mic) {
  const s = await navigator.mediaDevices.getUserMedia({
    video: { width: { ideal: 960 }, height: { ideal: matchMedia('(pointer:coarse)').matches ? 720 : 540 }, frameRate: { ideal: 30, max: 30 }, ...(cam ? { deviceId: { exact: cam } } : { facingMode: 'user' }) },
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, ...(mic ? { deviceId: { exact: mic } } : {}) }
  });
  if (!s.getVideoTracks().length || !s.getAudioTracks().length) { s.getTracks().forEach(t => t.stop()); throw new DOMException('', 'NotFoundError'); } return s;
}
const camFout = e => ({ NotAllowedError: 'Je browser blokkeert je camera of microfoon. Klik op het slotje of camera-icoon naast de link, zet camera én microfoon op toestaan en probeer het opnieuw.', NotFoundError: 'Ik vind geen camera of microfoon. Sluit ze aan en probeer het opnieuw.', NotReadableError: 'Je camera is al in gebruik door een ander programma. Sluit dat programma en probeer het opnieuw.', OverconstrainedError: 'Deze camera of microfoon is er niet meer. Kies een andere.' }[e?.name] || 'Je camera en microfoon konden niet worden gestart. Open de link in Chrome, Safari of Edge en probeer het opnieuw.');
/* beeld klein houden, zodat ook veel camera's soepel lopen. [kbps, hoogte, beelden per seconde]. Geluid krijgt voorrang. */
function begrens(pc, [kbps, h, fps = 20]) {
  for (const t of pc.getTransceivers()) {
    const s = t.sender, video = t.receiver.track.kind === 'video'; if (!s.track) continue; const p = s.getParameters(); if (!p.encodings?.length) continue; const e = p.encodings[0]; e.maxBitrate = (video ? kbps : 32) * 1000;
    if (video) { e.maxFramerate = fps; const m = s.track.getSettings(), y = Math.min(m.width || m.height, m.height); if (y > h) e.scaleResolutionDownBy = y / h; else delete e.scaleResolutionDownBy; p.degradationPreference = 'balanced'; }
    s.setParameters(p).then(() => { if (video || s._v) return; s._v = 1; const q = s.getParameters(); if (q.encodings?.[0]) { q.encodings[0].priority = q.encodings[0].networkPriority = 'high'; return s.setParameters(q); } }).catch(x => console.warn('Begrens:', x));
  }
}
