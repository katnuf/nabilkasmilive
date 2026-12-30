// Ooglapjes op de telefoon: het parcours van boven, met de boot altijd naar boven toe. Zo is links ook echt links.
// Het parcours komt één keer binnen (vast), daarna tien keer per seconde waar de boot is (vaart). Ertussen rekent de telefoon zelf, dan loopt het vloeiend.
import { klem } from './gedeeld.js?v=44';
import { los, letter } from './los.js?v=44';
const INKT = '#1d2150', lerp = (a, b, u) => a + (b - a) * u, draai = d => Math.atan2(Math.sin(d), Math.cos(d));
export function maakKaart(nu) {
  let P = null, rij = [], kh = null, spoor = [], vorig = null, schok = 0, sinds = 0, golfpat = null;
  function vast(d) { P = d; rij = []; kh = null; spoor = []; vorig = null; }
  function nieuw(v) { if (!v || rij.at(-1)?.t === v.t) return; if (rij.length && rij.at(-1).id !== v.id) { rij = []; kh = null; spoor = []; } const o = rij.at(-1); if (o && !o.hoog && v.hoog) schok = 1; rij.push(v); if (rij.length > 12) rij.shift(); }
  function waar() { // de stand van net iets geleden, precies tussen twee berichten in
    const t = nu() - 170, n = rij.length; let a = rij[0], b = a; for (let i = 0; i < n; i++) { if (rij[i].t <= t) a = b = rij[i]; else { b = rij[i]; break; } } const u = b === a ? 0 : klem((t - a.t) / (b.t - a.t)); return { ...b, x: lerp(a.x, b.x, u), z: lerp(a.z, b.z, u), h: a.h + draai(b.h - a.h) * u, hoog: lerp(a.hoog, b.hoog, u) };
  }
  function teken(x, W, H, dt) {
    x.fillStyle = '#2fb4cf'; x.fillRect(0, 0, W, H); if (!P || !rij.length) return; const V = waar(), t = performance.now() / 1000, s = Math.max(W / 36, H / 58);
    kh = kh === null ? V.h : kh + draai(V.h - kh) * (1 - Math.exp(-dt * 3.2)); schok = Math.max(0, schok - dt * 2.2);
    const cy = H * .74, ox = Math.sin(t * 60) * schok * 9, oy = Math.cos(t * 53) * schok * 9; x.save(); x.translate(W / 2 + ox, cy + oy); x.rotate(kh - Math.PI / 2); x.scale(s, s); x.translate(-V.x, -V.z);
    const ver = Math.hypot(W, H) / s, dicht = (a, b, r) => Math.hypot(a - V.x, b - V.z) < ver + r;
    /* water: één stuk zee, om en om gespiegeld zodat je geen naden ziet */
    const wa = los('water'); if (wa) { const g = 26, x0 = Math.floor((V.x - ver) / g), x1 = Math.ceil((V.x + ver) / g), z0 = Math.floor((V.z - ver) / g), z1 = Math.ceil((V.z + ver) / g); for (let i = x0; i < x1; i++) for (let j = z0; j < z1; j++) { if (!dicht((i + .5) * g, (j + .5) * g, g * .7 - ver * .2)) continue; x.save(); x.translate((i + .5) * g, (j + .5) * g); x.scale(i & 1 ? -1 : 1, j & 1 ? -1 : 1); x.drawImage(wa, -g / 2 - .03, -g / 2 - .03, g + .06, g + .06); x.restore(); } }
    /* de vaargeul met zijn boeien: links oranje, rechts groen, net als in het spel */
    const a = Math.max(0, V.i - 26), b = Math.min(P.x.length - 1, V.i + 95), rand = (i, k) => [P.x[i] - Math.sin(P.h[i]) * P.half[i] * k, P.z[i] - Math.cos(P.h[i]) * P.half[i] * k];
    x.beginPath(); for (let i = a; i <= b; i++) x.lineTo(...rand(i, 1)); for (let i = b; i >= a; i--) x.lineTo(...rand(i, -1)); x.closePath(); x.fillStyle = 'rgba(222,255,248,.5)'; x.fill(); x.lineJoin = 'round';
    for (const k of [1, -1]) { x.beginPath(); for (let i = a; i <= b; i++) x.lineTo(...rand(i, k)); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = .55; x.stroke(); }
    /* pijlen wijzen de route */
    x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = .95; x.lineCap = 'round'; const loop = t * 5 % 11; for (let i = Math.floor(a / 11) * 11; i <= b; i += 11) { const q = i + loop, j = Math.floor(q); if (j < a || j >= b || j < P.start - 6) continue; const u = q - j, px = lerp(P.x[j], P.x[j + 1], u), pz = lerp(P.z[j], P.z[j + 1], u); x.save(); x.translate(px, pz); x.rotate(-P.h[j]); x.beginPath(); x.moveTo(-1.1, -2.3); x.lineTo(1.1, 0); x.lineTo(-1.1, 2.3); x.stroke(); x.restore(); }
    for (const [i, kl] of [[P.start, '#ff7d1a'], [P.eind, INKT]]) if (i >= a && i <= b) { const hf = P.half[i], n = 10, g = hf * 2 / n; x.save(); x.translate(P.x[i], P.z[i]); x.rotate(-P.h[i]); for (let k = 0; k < n; k++) for (let r = 0; r < 2; r++) { x.fillStyle = (k + r) % 2 ? '#fff' : kl; x.fillRect(r * g * .7, -hf + k * g, g * .7 + .02, g + .02); } x.restore(); }
    for (const k of [1, -1]) for (let i = Math.ceil(a / 7) * 7; i <= b; i += 7) { const [bx, bz] = rand(i, k), r = .78 + .06 * Math.sin(t * 3 + i); x.beginPath(); x.arc(bx, bz, r, 0, 7); x.fillStyle = k > 0 ? '#ff7d1a' : '#35c566'; x.fill(); x.lineWidth = .26; x.strokeStyle = INKT; x.stroke(); x.beginPath(); x.arc(bx, bz, r * .4, 0, 7); x.fillStyle = '#fff'; x.fill(); }
    /* rotsen, eilandjes en tonnen */
    const weg = new Set(V.weg); for (const [k, soort, dx, dz, r, nr] of P.dingen) { if (weg.has(k) || !dicht(dx, dz, r * 2 - ver * .15)) continue; const [n, m] = soort === 'rots' ? ['rots' + nr % 3, 1.35] : soort === 'ton' ? ['ton', 1.7] : soort === 'eiland' ? ['eilandboven', 1.5] : ['land' + soort, 1.45], p = los(n); if (!p) continue; const q = r * m; x.save(); x.translate(dx, dz); if (soort === 'rots' || soort === 'ton') { x.beginPath(); x.arc(0, 0, r * (1.12 + .04 * Math.sin(t * 2 + k)), 0, 7); x.fillStyle = 'rgba(255,255,255,.55)'; x.fill(); } x.rotate(k * 2.4 + (soort === 'ton' ? t * .5 : 0)); x.drawImage(p, -q, -q, q * 2, q * 2); x.restore(); }
    { const e = P.x.length - 1, sx = P.x[e] + Math.cos(P.h[e]) * 11, sz = P.z[e] - Math.sin(P.h[e]) * 11, p = los('schatboven'); if (p && dicht(sx, sz, 0)) x.drawImage(p, sx - 9, sz - 9, 18, 18); }
    /* schuimspoor en de boot */
    if (!V.hoog && (!vorig || Math.hypot(V.x - vorig.x, V.z - vorig.z) > .7)) { vorig = { x: V.x, z: V.z }; spoor.push({ x: V.x - Math.cos(V.h) * 3.6, z: V.z + Math.sin(V.h) * 3.6, t }); if (spoor.length > 40) spoor.shift(); } if (V.hoog) spoor = [];
    for (const q of spoor) { const l = 1 - (t - q.t) / 2.6; if (l <= 0) continue; x.beginPath(); x.arc(q.x, q.z, .5 + (1 - l) * 1.7, 0, 7); x.fillStyle = `rgba(255,255,255,${(l * .5).toFixed(3)})`; x.fill(); }
    const bo = los('boven' + P.team), hg = V.hoog || 0; x.save(); x.translate(V.x, V.z); if (hg > .05) { x.beginPath(); x.ellipse(0, 0, 4, 1.8, -V.h, 0, 7); x.fillStyle = 'rgba(9,40,80,.25)'; x.fill(); } x.rotate(-V.h); const m = 1.12 + hg * .1; if (bo) x.drawImage(bo, -5.2 * m, -2.6 * m, 10.4 * m, 5.2 * m); x.restore(); x.restore();
    /* hoe ver, en een waarschuwing als hij ernaast vaart */
    letter(x, `${V.m} m`, W / 2, 34, 30, '#fff3dc'); if (V.uit && !V.hoog && Math.sin(t * 9) > -.4) letter(x, 'Terug naar het parcours!', W / 2, H * .5, Math.min(27, W / 14), '#ffd23a');
  }
  return { vast, nieuw, teken };
}
