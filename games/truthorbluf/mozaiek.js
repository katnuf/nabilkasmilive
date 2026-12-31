// (Overgenomen van Wie is de Snor, met meer vakjes.) Iedereen ziet iedereen: Nabil plakt alle camera's in vakjes op één videobeeld en stuurt dat naar de spelers. Elke telefoon knipt de vakjes er weer uit.
// Zo haalt niemand tien losse camera's binnen en krijgt niemand het IP-adres van een ander te zien.
const MOZ = { B: 960, H: 720, S: 16 };   // onderin staat een streepjescode met het nummer van de indeling, zodat beeld en indeling altijd bij elkaar passen

/* de vakjes: t camera's, waarvan f groot (0, 1 of 2). De grote staan vooraan. Tot 20 camera's. */
function mozSloten(t, f) {
  const rij = (x, y, b, h, k, r) => Array.from({ length: k * r }, (_, i) => [x + i % k * b / k, y + (i / k | 0) * h / r, b / k, h / r]);
  // n vakjes in een strook: zoveel kolommen dat een vakje ongeveer liggend blijft
  const strook = (x, y, b, h, n) => { if (n <= 0) return []; let k = 1; while (Math.ceil(n / k) * (b / k) * .72 > h && k < n) k++; return rij(x, y, b, h, k, Math.ceil(n / k)); };
  if (t <= 1) return [[0, 0, 960, 720]];
  if (!f) { const k = t <= 4 ? 2 : t <= 9 ? 3 : t <= 16 ? 4 : 5, r = Math.ceil(t / k); return rij(0, 0, 960, Math.min(720, r * 960 / k * .84), k, r); }
  if (f === 1) { const n = t - 1, rechts = Math.min(n, n <= 5 ? 2 : n <= 8 ? 3 : 4); return [[0, 0, 640, 480], ...rij(640, 0, 320, 480, rechts > 3 ? 2 : 1, rechts > 3 ? 2 : rechts), ...strook(0, 480, 960, 240, n - rechts)]; }
  return [[0, 0, 480, 400], [480, 0, 480, 400], ...strook(0, 400, 960, 320, t - 2)];
}

/* ---------- bij Nabil: het beeld maken ---------- */
// bron() geeft { ids, groot, rustig, video(id) }. bij(nr, vakken) wordt aangeroepen als de indeling verandert.
function maakMozaiek(bron, bij) {
  const c = document.createElement('canvas'), x = c.getContext('2d', { alpha: false }); c.width = MOZ.B; c.height = MOZ.H + MOZ.S; let nr = 0, soort = '', waar = {}, sleutel = '', S = [], spoor, tikker, beurt = 0;
  function deel({ ids, groot }) {
    const g = groot.filter(i => ids.includes(i)).slice(0, 2), s = ids.length + '/' + g.length; if (s !== soort) { soort = s; waar = {}; S = mozSloten(ids.length, g.length); }
    // iedereen blijft zoveel mogelijk op zijn plek, dan blijft het beeld rustig en scherp
    const nw = {}, vrij = new Set(S.keys()), zet = (id, i) => { nw[id] = i; vrij.delete(i); }, open = [];
    for (const id of g) if (waar[id] < g.length) zet(id, waar[id]); for (const id of g) if (nw[id] === undefined) zet(id, [...vrij][0]);
    for (const id of ids) if (nw[id] === undefined) { if (waar[id] >= g.length && vrij.has(waar[id])) zet(id, waar[id]); else open.push(id); }
    for (const id of open) zet(id, [...vrij].find(i => i >= g.length)); waar = nw;
    const k = JSON.stringify([soort, nw]); if (k === sleutel) return; sleutel = k; nr = (nr + 1) % 16; x.fillStyle = '#02030f'; x.fillRect(0, 0, MOZ.B, MOZ.H); bij(nr, vakken());
  }
  const vakken = () => Object.fromEntries(Object.entries(waar).map(([id, i]) => [id, S[i].map(Math.round)]));
  function teken() {
    const b = bron(); if (!b) return; deel(b); if (b.rustig && ++beurt % 3 === 0) return;   // tijdens een spel tien beelden per seconde, anders vijftien
    for (const id in waar) { const v = b.video(+id), [X, Y, W, H] = S[waar[id]]; if (!v?.videoWidth) continue; const s = Math.max(W / v.videoWidth, H / v.videoHeight), w = W / s, h = H / s; x.drawImage(v, (v.videoWidth - w) / 2, (v.videoHeight - h) * .35, w, h, X, Y, W, H); }
    const bits = [1, nr & 1, nr >> 1 & 1, nr >> 2 & 1, nr >> 3 & 1]; bits.push(bits.reduce((a, q) => a ^ q, 0)); bits.forEach((q, i) => { x.fillStyle = q ? '#fff' : '#000'; x.fillRect(i * 80, MOZ.H, 80, MOZ.S); }); x.fillStyle = '#000'; x.fillRect(480, MOZ.H, 480, MOZ.S);
  }
  return { spoor: () => { if (!spoor) { teken(); spoor = c.captureStream(15).getVideoTracks()[0]; spoor.contentHint = 'motion'; tikker = setInterval(teken, 66); } return spoor; }, stand: () => ({ t: 'moz', n: nr, v: vakken() }), doek: c };
}

/* ---------- bij een speler: de vakjes eruit knippen ----------
   Elk canvas met data-mz="nummer" krijgt de camera van die speler (0 = Nabil). Je eigen camera komt rechtstreeks van je telefoon, dan zie je geen vertraging. */
const MZ = { L: {}, nu: null, ik: 0, uit: {}, eigen: null, bron: null, zoek: 0, t: 0 };
// Een videobeeld uitlezen is op een telefoon duur. Daarom nemen we het één keer over op een doek, en knippen we daaruit.
function mozCode(D) {
  const k = D.width / MOZ.B, z = MZ.streep ||= Object.assign(document.createElement('canvas'), { width: 48, height: 1 }).getContext('2d', { willReadFrequently: true }); z.drawImage(D, 0, (MOZ.H + 5) * k | 0, 480 * k, 2, 0, 0, 48, 1);   // alleen het streepje onderaan uitlezen
  const d = z.getImageData(0, 0, 48, 1).data, b = Array.from({ length: 6 }, (_, i) => +(d[(i * 8 + 4) * 4 + 1] > 127));
  if (!b[0] || b.reduce((a, q) => a ^ q, 0)) return; const n = b[1] | b[2] << 1 | b[3] << 2 | b[4] << 3; if (MZ.L[n]) { MZ.nu = MZ.L[n]; if (n === MZ.n) MZ.zoek = Math.min(MZ.zoek, Date.now() + 1500); }
}
// nieuwe indeling van Nabil: kijk de eerste seconden bij elk beeld of hij er al in zit
function mozNieuw(m) { if (m.n < 0) { MZ.nu = null; MZ.L = {}; return; } MZ.L[m.n] = m.v; MZ.n = m.n; MZ.zoek = Date.now() + 8000; MZ.nu ||= m.v; }
function tekenMoz() {
  const v = MZ.bron, nu = Date.now(); let D = MZ.doek, k = 0;
  if (v?.videoWidth) {
    if (!D) { D = MZ.doek = document.createElement('canvas'); MZ.dx = D.getContext('2d', { alpha: false }); } if (D.width !== v.videoWidth || D.height !== v.videoHeight) { D.width = v.videoWidth; D.height = v.videoHeight; }
    MZ.dx.drawImage(v, 0, 0); k = D.width / MOZ.B; if (nu < MZ.zoek || nu - MZ.t > 4000) { MZ.t = nu; mozCode(D); }
  }
  for (const c of document.querySelectorAll('canvas[data-mz]')) {
    const id = +c.dataset.mz, d = c.parentElement; if (c.dataset.vast && c._ok || !d.offsetWidth) continue;
    const e = id === MZ.ik && MZ.eigen?.videoWidth && !MZ.eigen.paused ? MZ.eigen : null, r = e ? [0, 0, e.videoWidth, e.videoHeight] : k && MZ.nu?.[id]?.map(q => q * k), kan = r && !MZ.uit[id];
    if (c._ok !== !!kan) { c._ok = !!kan; c.style.visibility = kan ? '' : 'hidden'; } if (!kan) continue;
    const B = Math.max(48, Math.min(e ? 360 : 560, Math.round(d.offsetWidth * (MZ.schaal || 1)))), H = Math.round(B * d.offsetHeight / d.offsetWidth); if (Math.abs(c.width - B) > 2 || Math.abs(c.height - H) > 2) { c.width = B; c.height = H; }
    const s = Math.max(B / r[2], H / r[3]), w = B / s, h = H / s, x = c._x ||= c.getContext('2d', { alpha: false }), q = e ? 0 : 1.5;
    if (e) x.setTransform(-1, 0, 0, 1, B, 0); x.drawImage(e || D, r[0] + (r[2] - w) / 2 + q, r[1] + (r[3] - h) * .35 + q, w - 2 * q, h - 2 * q, 0, 0, B, H); if (e) x.setTransform(1, 0, 0, 1, 0, 0);
  }
}
