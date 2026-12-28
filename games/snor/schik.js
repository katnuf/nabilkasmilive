// Waar staat iedereen in beeld? Twee dingen die met gewone css niet gaan:
// 1. De reacties: is iemand geschoren, dan wordt hij groot en komen alle anderen groot om hem heen. In de studio, op TikTok en bij de spelers.
// 2. Het staande scherm van een speler: bovenin de camera's, onderin wat hij zelf moet doen.
let reaK = '', reaT, reaAan = false, tikId = null, schikK = '';
const TIK = ['lobby', 'intro', 'resultaat', 'overleg'];   // hier kan een speler op iemand tikken om hem groot te zien
const REA_NA = 2700;   // zo lang na 'geschoren' komen de reacties: eerst het scheermes en de naam

function reactie(v) {
  const k = v.fase === 'uitslag' && v.uitslag?.klaar ? v.seq + '/' + v.uitslag.nu.p : ''; if (k === reaK) return; reaK = k; clearTimeout(reaT); reaAan = false;
  if (k) reaT = setTimeout(() => { if (reaK === k) { reaAan = true; schik(); } }, REA_NA);
}

/* n vakken netjes in een rechthoek, zo groot mogelijk. Een halve laatste rij wordt opgerekt. */
// naam = hoogte van de naam onder de camera, vorm = liefste verhouding van de camera
function rooster(n, x, y, b, h, g = 14, vorm = 1.15, naam = 0) {
  if (!n) return []; let best = 0, K = 1; for (let k = 1; k <= n; k++) { const r = Math.ceil(n / k), cb = (b - g * (k - 1)) / k, ch = (h - g * (r - 1)) / r, m = Math.min(cb, (ch - naam) * vorm) * (n % k ? .94 : 1); if (m > best) { best = m; K = k; } }
  const R = Math.ceil(n / K), ch = (h - g * (R - 1)) / R; return Array.from({ length: n }, (_, i) => { const r = i / K | 0, in_ = r === R - 1 ? n - K * r : K, cb = Math.min((b - g * (in_ - 1)) / in_, Math.max((b - g * (K - 1)) / K, (ch - naam) * 1.8)), x0 = (b - in_ * cb - (in_ - 1) * g) / 2; return [x + x0 + (i - K * r) * (cb + g), y + r * (ch + g), cb, ch]; });
}

/* zet de vakken neer: { nummer: [x, y, breed, hoog, soort] }, 0 = Nabil. null = weer zoals de css het zegt. */
function leg(vak, soort) {
  const st = $('#st'), alle = [$('#hostcam'), ...document.querySelectorAll('.sp')], id = e => e.id === 'hostcam' ? 0 : +e.id.slice(2), k = soort + JSON.stringify(vak) + rijKey; if (k === schikK) return;
  const eerst = schikK === '' || schikK.split('|')[0] !== soort.split('|')[0], z = st.getBoundingClientRect().width / st.offsetWidth || 1, oud = animAan && V && !document.hidden ? alle.map(e => e.getBoundingClientRect()) : null; schikK = k;
  st.classList.toggle('vrij', !!vak); st.classList.toggle('reactie', soort.startsWith('rea'));
  for (const e of alle) {
    const r = vak?.[id(e)], s = e.style; e._l = (vak && !r ? ' niet' : '') + (r?.[4] === 'g' ? ' grootst' : r?.[4] === 'm' ? ' mini' : ''); ['niet', 'grootst', 'mini'].forEach(c => e.classList.toggle(c, e._l.includes(c)));
    if (r) { [s.left, s.top, s.width, s.height] = r.slice(0, 4).map(q => Math.round(q) + 'px'); s.setProperty('--tb', Math.round(r[2]) + 'px'); } else s.left = s.top = s.width = s.height = '';
    const b = e.querySelector('b'); if (b) { if (r) { b._f ??= b.style.fontSize; b.style.fontSize = Math.max(opTel ? 24 : 18, Math.min(r[4] === 'g' ? 84 : r[4] === 'm' ? 30 : 46, r[2] * (speler && opTel && soort === 'rea' && r[4] === 'g' ? .46 : .92) / (Math.max(4, b.textContent.length) * .64))) + 'px'; } else if (b._f !== undefined) { b.style.fontSize = b._f; delete b._f; } }
  }
  // iedereen schuift in een halve seconde naar zijn nieuwe plek
  if (oud) alle.forEach((e, i) => { const a = oud[i], b = e.getBoundingClientRect(); if (!a.width || !b.width || Math.abs(a.left - b.left) + Math.abs(a.top - b.top) + Math.abs(a.width - b.width) < 3) return; e.animate([{ transform: `translate(${(a.left - b.left) / z}px,${(a.top - b.top) / z}px) scale(${a.width / b.width},${a.height / b.height})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: eerst ? 620 : 420, easing: 'cubic-bezier(.2,.85,.2,1)' }); });
}

/* Alle camera's: het spel staat stil en iedereen staat groot in beeld, ook wie al geschoren is. camG = wie Nabil heeft aangeklikt. */
function schikAlle(v, x, y, b, h, g, naam) {
  const alle = [0, ...v.spelers.filter(p => !p.weg).map(p => p.id)], wie_ = alle.includes(v.camG) ? v.camG : speler && alle.includes(tikId) ? tikId : null, m = alle.filter(i => i !== wie_), vak = {}; $('#st').classList.add('alle');
  if (wie_ === null) { rooster(m.length, x, y, b, h, g, 1.3, naam).forEach((r, i) => { vak[m[i]] = r; }); return leg(vak, 'rea-alle'); }
  const s = opTel ? [b, h * (m.length > 6 ? .42 : .5)] : [b * .56, h]; vak[wie_] = [x, y, s[0], s[1], 'g'];
  (opTel ? rooster(m.length, x, y + s[1] + g, b, h - s[1] - g, g, 1.25, naam) : rooster(m.length, x + s[0] + g, y, b - s[0] - g, h, g, 1.25, naam)).forEach((r, i) => { vak[m[i]] = r; }); leg(vak, 'rea-alle');
}
function schik() {
  const v = V; if (!v?.spelers) return; if (v.pauze && !(speler && opTel)) return schikAlle(v, ...(opTel ? [40, 140, 1000, 1540] : [40, 142, 1840, 922]), 16, 60); if (!v.pauze) $('#st').classList.remove('alle');
  const over = v.spelers.filter(p => !p.uit).map(p => p.id), weg = v.uitslag?.klaar ? v.uitslag.nu.p : [], rest = over.filter(i => !weg.includes(i));
  if (speler && opTel) return schikSpeler(v, over, weg, rest);
  // in de reacties staat de geschoren speler groot. Een speler kan ook zelf op iemand tikken om hem groot te zien.
  const groot = reaAan ? weg : speler && TIK.includes(v.fase) && [0, ...over].includes(tikId) ? [tikId] : null; if (!groot) return leg(null, 'css');
  const [x, y, b, h] = opTel ? [40, 140, 1000, 1540] : [40, 142, 1840, 922], m = [0, ...rest].filter(i => !groot.includes(i)), s = opTel ? [b, h * (m.length > 6 ? .42 : .48)] : [b * .42, h], vak = {}, g = 16;
  rooster(groot.length, x, y, s[0], s[1], g).forEach((r, i) => { vak[groot[i]] = [...r, 'g']; });
  (opTel ? rooster(m.length, x, y + s[1] + g, b, h - s[1] - g, g, 1.25, 60) : rooster(m.length, x + s[0] + g, y, b - s[0] - g, h, g, 1.25, 60)).forEach((r, i) => { vak[m[i]] = r; });
  leg(vak, 'rea');
}

/* ---------- het staande scherm van een speler ---------- */
function schikSpeler(v, over, weg, rest) {
  const st = $('#st'), box = $('#box'), sch = $('#scherm'), H = st.offsetHeight, u = 1080 / box.clientWidth, f = Math.max(1, Math.min(1.7, box.clientHeight / 720)), px = n => n * u * f, ik = v.ik || {}, g = px(6), W = 1080 - 2 * g, vak = {}, af = v.spelers.filter(p => p.uit).map(p => p.id);
  const kijker = ik.uit && (['rol', 'intro', 'spel', 'resultaat', 'test'].includes(v.fase) || v.fase === 'uitslag' && !v.uitslag.klaar), strook = !ik.uit && ['rol', 'spel', 'test'].includes(v.fase); st.classList.toggle('kijker', !!kijker);
  if (v.pauze) { st.classList.remove('kijker'); sch.style.top = ''; sch.classList.remove('vol_'); return schikAlle(v, g, g, W, H - sch.offsetHeight * u - 2 * g, g, 0); }
  // de strook: iedereen klein bovenin, zodat er ruimte is om te spelen
  if (strook) {
    const l = [0, ...over], k = l.length > 6 ? Math.ceil(l.length / 2) : l.length, r = Math.ceil(l.length / k), h = px(r > 1 ? 58 : 76), b = (W - g * (k - 1)) / k; l.forEach((id, i) => { const rij = i / k | 0, in_ = rij === r - 1 ? l.length - k * rij : k, x0 = (W - in_ * b - (in_ - 1) * g) / 2; vak[id] = [g + x0 + (i - k * rij) * (b + g), g + rij * (h + g), b, h, 'm']; });
    const y = g + r * (h + g); sch.style.top = Math.round(y / u) + 'px'; sch.classList.add('vol_'); return leg(vak, 'strook');
  }
  // de show: camera's zo groot mogelijk, het paneel onderin is zo hoog als nodig
  sch.style.top = ''; sch.classList.remove('vol_'); let y = g; if (kijker) y += 1080 * .5;
  const eind = H - sch.offsetHeight * u - g; let onder = eind; if (af.length && v.fase !== 'finale') { const h = px(46), l = af, b = Math.min((W - g * (l.length - 1)) / l.length, h * 1.5), x0 = g + (W - l.length * b - (l.length - 1) * g) / 2; l.forEach((id, i) => { vak[id] = [x0 + i * (b + g), eind - h, b, h, 'm']; }); onder = eind - h - g; }
  const nu_ = v.uitslag?.nu, hoofd = v.fase === 'finale' ? v.onthuld ? [v.snor] : v.over : kijker ? [] : nu_ ? nu_.p : TIK.includes(v.fase) && [0, ...over].includes(tikId) ? [tikId] : v.fase === 'intro' ? [0] : [],   // bij de uitleg staat Nabil groot
    m = [0, ...(v.fase === 'finale' ? v.spelers.map(p => p.id) : over)].filter(i => !hoofd.includes(i)), h = onder - y;
  if (!hoofd.length) { rooster(m.length, g, y, W, h, g).forEach((r, i) => { vak[m[i]] = r; }); return leg(vak, 'show'); }
  const kop_ = m.length ? h * (v.fase === 'finale' ? .58 : reaAan ? .42 : m.length > 6 ? .46 : .54) : h; rooster(hoofd.length, g, y, W, kop_, g, .8).forEach((r, i) => { vak[hoofd[i]] = [...r, 'g']; }); rooster(m.length, g, y + kop_ + g, W, h - kop_ - g, g).forEach((r, i) => { vak[m[i]] = r; }); leg(vak, reaAan ? 'rea' : 'show');
}
