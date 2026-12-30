/* ===================== HET DROOMSPEL =====================
   Wie slaapt, vangt in zijn droom geld met een mand. Zo is iedereen de hele nacht met zijn telefoon bezig en valt het niet op wie er aan de beurt is.
   Alles blijft op het toestel van de speler. Stuur de score nooit door: wie 's nachts wakker was, heeft minder gevangen, en dat zou zijn rol verklappen.
   Dit bestand is alleen de regels, in meters. Het beeld staat in scenes/speler.js (3D) en in tekenDroom hieronder (plat, als 3D niet kan). */
const DROOM = {
  soort: { biljet: { w: 50, v: 1.5 }, stapel: { w: 500, v: 2.3 }, goud: { w: 1000, v: 2.7 }, zak: { w: 2500, v: 3 } },   // wat het waard is, en hoe snel het valt (meter per seconde)
  boven: 7.4, rand: 1.42, half: .76   // hier begint het te vallen, hoogte van de mand, halve breedte van de mand
};
function maakDroom({ kans = Math.random } = {}) {
  const d = { x: 0, doel: 0, vx: 0, L: [], geld: 0, totaal: 0, reeks: 0, beste: 0, t: 0, straks: .3, nacht: 0, nr: 0, bezig: false }, klem = (a, b) => Math.max(-b, Math.min(b, a));
  const nieuw = (soort, x, y = DROOM.boven) => d.L.push({ id: ++d.nr, soort, x, x0: x, y, v: DROOM.soort[soort].v * (1 + Math.min(.7, d.t / 90)) * (.9 + kans() * .25), r: kans() * 6.3, w: (kans() - .5) * 5, weg: 0 });
  return {
    d, opVang: null, opMis: null,
    nacht(n) { if (d.nacht === n) return; d.nacht = n; Object.assign(d, { L: [], geld: 0, reeks: 0, beste: 0, t: 0, straks: .3 }); },
    opnieuw() { Object.assign(d, { nacht: 0, totaal: 0, L: [], geld: 0 }); },
    mik(u) { d.u = klem(u, 1); d.bezig = true; },
    duw(k) { d.toets = k; if (k) d.bezig = true; },
    /* B = halve breedte van het veld */
    stap(dt, B) {
      const g = Math.max(.2, B - .72); if (d.toets) d.u = klem((d.u || 0) + d.toets * dt * 1.9, 1); const doel = klem((d.u || 0) * B, g), oud = d.x; d.x += klem((doel - d.x) * (1 - Math.exp(-16 * dt)), 15 * dt); d.vx = dt ? (d.x - oud) / dt : 0; d.t += dt;
      if ((d.straks -= dt) <= 0) {
        const k = kans(), p = () => (kans() < .5 ? -1 : 1) * kans() ** .6 * g; d.straks = Math.max(.42, .95 - d.t * .009) * (.75 + kans() * .5);
        if (k < .1 && d.t > 6) { const s = kans() < .5 ? 1 : -1, x = p() * .5; for (let i = 0; i < 5; i++) nieuw('biljet', klem(x + s * (i - 2) * .55, g), DROOM.boven + i * .62); d.straks += 1.1; }   // een sliert briefjes schuin naar beneden
        else nieuw(k < .45 ? 'biljet' : k < .75 ? 'stapel' : k < .93 ? 'goud' : 'zak', p());
      }
      for (const q of d.L) {
        const voor = q.y; q.y -= q.v * dt; q.r += q.w * dt; if (q.soort === 'biljet') q.x = klem(q.x0 + .34 * Math.sin(q.y * 1.9 + q.id), B - .3); if (q.weg) continue;
        if (voor >= DROOM.rand && q.y < DROOM.rand && Math.abs(q.x - d.x) < DROOM.half) { q.weg = 1; const w = DROOM.soort[q.soort].w; d.geld += w; d.totaal += w; d.reeks++; d.beste = Math.max(d.beste, d.reeks); this.opVang?.(q, w); }
        else if (q.y < .1) { q.weg = 2; d.reeks = 0; this.opMis?.(q); }
      }
      d.L = d.L.filter(q => !q.weg);
    }
  };
}
/* de platte versie, voor een toestel zonder 3D: x = 2D-doek, b en h in beeldpunten */
const DPLAAT = {}; function tekenDroom(x, b, h, spel, foto, kleur = '#fff') {
  const d = spel.d, S = h / 7, B = b / S / 2, X = m => b / 2 + m * S, Y = m => h - (m + .55) * S, pl = n => DPLAAT[n] ||= Object.assign(new Image(), { src: `plaatjes/droom_${n}.webp` }), t = performance.now() / 1000;
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2c57d8'); g.addColorStop(1, '#ffa65e'); x.fillStyle = g; x.fillRect(0, 0, b, h); x.fillStyle = '#ffffff12'; for (let i = 0; i < 16; i += 2) { const a = i / 16 * 6.283 + t * .06, R = b + h; x.beginPath(); x.moveTo(b / 2, h * .62); x.lineTo(b / 2 + Math.cos(a) * R, h * .62 + Math.sin(a) * R); x.lineTo(b / 2 + Math.cos(a + .393) * R, h * .62 + Math.sin(a + .393) * R); x.fill(); }
  const zet = (n, mx, my, maat, r = 0) => { const p = pl(n); if (!p.complete || !p.naturalWidth) return; const w = maat * S, q = w * p.naturalHeight / p.naturalWidth; x.save(); x.translate(X(mx), Y(my)); x.rotate(r); x.drawImage(p, -w / 2, -q / 2, w, q); x.restore(); };
  for (const q of d.L) zet(q.soort, q.x, q.y, { biljet: .7, stapel: .85, goud: .8, zak: 1.15 }[q.soort], q.soort === 'biljet' ? Math.sin(q.r) * .6 : Math.sin(q.r) * .2);
  if (foto?.naturalWidth) { const R = 1.02 * S, q = R * 2.3, w = q * foto.naturalWidth / foto.naturalHeight, cx = X(d.x), cy = Y(2.25); x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 6.3); x.fillStyle = kleur; x.fill(); x.clip(); x.drawImage(foto, cx - w / 2, cy - q * .5, w, q); x.restore(); x.lineWidth = .1 * S; x.strokeStyle = '#fff0d8'; x.stroke(); } zet('mand', d.x, 1.02, 2.05, Math.max(-.14, Math.min(.14, d.vx * .02)));
  x.fillStyle = '#eaf0ff'; for (let i = -1; i < 9; i++) { x.beginPath(); x.arc((i + .5) / 8 * b, h + .12 * S + Math.sin(i * 2.3 + t * .5) * .08 * S, (.62 + .2 * Math.sin(i * 1.7)) * S, 0, 6.3); x.fill(); } return B;
}
if (typeof module !== 'undefined') module.exports = { maakDroom, DROOM };
