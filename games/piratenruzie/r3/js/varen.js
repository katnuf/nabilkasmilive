// Het varen: hoe de boot stuurt, glijdt, botst en meters maakt. Geen 3D hier, zodat het los te testen is.
import { plek } from './parcours.js?v=39';
const klem = (a, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, a));
export const VAAR = {
  top: 10, gas: 4.4, uitrol: .30, rem: 5.5, achteruit: -3.2,   // meter per seconde (per seconde)
  draai: .74, traag: .42, glij: .85,                            // draaisnelheid, hoe laat het roer pakt, hoe lang hij doorglijdt
  buiten: 1.1, ver: 30,                                               // extra weerstand buiten het parcours, en vanaf hoeveel meter ernaast een golf je terugbrengt
  straf: 2.8, hard: 2.6,                                        // seconden vast na een klap, en vanaf welke snelheid het een klap is
};
const LIJF = [2.7, 0, -2.5], DIK = 1.45;

export class Vaart {
  constructor(P) {
    this.P = P; const p = plek(P, P.start - 6); Object.assign(this, { x: p.x, z: p.z, h: p.h, vx: 0, vz: 0, om: 0, v: 0, i: P.start - 6, zij: 0, binnen: true, meters: 0, botsingen: 0, klap: null, klaar: false, tijd: 0, verkeerd: 0, kiel: 0 });
    this.gehad = new Uint8Array(P.N); this.dingen = [...P.dingen, ...P.decor].map(d => ({ ...d })); this.nieuws = [];
  }
  meld(soort, extra = {}) { this.nieuws.push({ soort, ...extra }); }
  zoek() { // waar op het parcours ben ik: dichtstbijzijnde punt van de middellijn
    const P = this.P; let b = 1e9, k = 0; for (let i = 0; i < P.N; i++) { const d = (P.x[i] - this.x) ** 2 + (P.z[i] - this.z) ** 2; if (d < b) { b = d; k = i; } }
    const dx = this.x - P.x[k], dz = this.z - P.z[k], h = P.h[k]; this.i = klem(k + dx * Math.cos(h) - dz * Math.sin(h), 0, P.N - 1); this.zij = -dx * Math.sin(h) - dz * Math.cos(h); this.k = k;
    const was = this.binnen; this.binnen = Math.abs(this.zij) <= P.half[k] + .5; if (was && !this.binnen) { this.uit = this.i; this.meld('eraf'); } if (!was && this.binnen) this.meld('erop');
  }
  /* inv: { stuur: -1 links .. 1 rechts, gas: 0..1, rem: 0..1 } */
  stap(dt, inv) {
    this.tijd += dt; if (this.klap) return this.terug(dt);
    const c = Math.cos(this.h), s = Math.sin(this.h); let v = this.vx * c - this.vz * s, zij = -this.vx * s - this.vz * c;
    const gas = klem(inv.gas), rem = klem(inv.rem), w = VAAR.gas / VAAR.top;
    if (rem) v -= (v > 0 ? VAAR.rem : (VAAR.achteruit - v) / VAAR.achteruit * 2.2) * rem * dt; else v += VAAR.gas * gas * dt;
    v -= v * (gas ? w : VAAR.uitrol) * dt; if (!this.binnen) v -= v * VAAR.buiten * klem(Math.abs(v) / 4) * dt;
    zij *= Math.exp(-dt / VAAR.glij); const pak = klem(v / 4.5, -.55, 1), roer = Math.abs(pak) > .3 ? pak : gas ? .3 : pak;
    this.om += (-klem(inv.stuur, -1, 1) * VAAR.draai * roer - this.om) * (1 - Math.exp(-dt / VAAR.traag)); this.h += this.om * dt;
    const nc = Math.cos(this.h), ns = Math.sin(this.h); // de vaart blijft nog even de oude kant op gaan: dat is het glijden
    const wx = v * c - zij * s, wz = -v * s - zij * c, v2 = wx * nc - wz * ns, z2 = -wx * ns - wz * nc; this.vx = v2 * nc - z2 * ns; this.vz = -v2 * ns - z2 * nc; this.v = v2; this.kiel = z2;
    this.x += this.vx * dt; this.z += this.vz * dt; this.bots(); if (this.klap) return; this.zoek(); this.tel();
    if (Math.abs(this.zij) > this.P.half[this.k] + VAAR.ver) { const a = Math.hypot(this.vx, this.vz) || 1; return this.begin({ soort: 'golf', x: this.x, z: this.z, r: 0, i: this.uit }, -this.vx / a, -this.vz / a, 3); }
    const recht = Math.cos(this.h - this.P.h[this.k]); this.verkeerd = this.binnen && recht < -.35 && this.v > 1 ? this.verkeerd + dt : 0;
  }
  tel() { // een meter telt als de boot hem binnen de boeien heeft gevaren, elke meter één keer
    const P = this.P, i = Math.floor(this.i); if (this.binnen && this.vi !== undefined && Math.abs(i - this.vi) < 8 && !this.klaar) for (let k = Math.min(i, this.vi); k <= Math.max(i, this.vi); k++) if (k >= P.start && k < P.eind && !this.gehad[k]) { this.gehad[k] = 1; this.meters++; if (this.meters % 100 === 0) this.meld('honderd', { m: this.meters }); }
    this.vi = this.binnen ? i : undefined; if (i >= P.eind && this.binnen && !this.klaar) { this.klaar = true; this.meld('finish'); }
  }
  bots() {
    const c = Math.cos(this.h), s = Math.sin(this.h);
    for (const d of this.dingen) {
      if (d.weg || Math.abs(d.x - this.x) > 14 || Math.abs(d.z - this.z) > 14) continue;
      for (const l of LIJF) {
        const px = this.x + c * l, pz = this.z - s * l, dx = px - d.x, dz = pz - d.z, a = Math.hypot(dx, dz) || .001, diep = d.r + DIK - a; if (diep <= 0) continue;
        const nx = dx / a, nz = dz / a, in_ = -(this.vx * nx + this.vz * nz);
        if (d.soort === 'ton') { d.weg = 1; this.vx *= .55; this.vz *= .55; this.meld('ton', { d, x: d.x, z: d.z, nx, nz }); break; }
        this.x += nx * diep; this.z += nz * diep; if (in_ <= 0) continue;
        if (in_ > VAAR.hard) { this.botsingen++; this.begin(d, nx, nz, in_); return; }
        this.vx += nx * in_ * 1.5; this.vz += nz * in_ * 1.5; this.om += (nx * s + nz * c) * -.25 * Math.sign(l || 1); if (in_ > .6) this.meld('schraap', { x: px, z: pz });
      }
    }
  }
  /* Een klap: de boot stuitert met een boog terug naar een vrij stuk van het parcours, altijd recht vooruit. */
  begin(d, nx, nz, kracht) {
    const P = this.P; const hier = this.binnen ? Math.min(this.i, d.i) : this.uit ?? this.i; let i = klem(hier - (this.binnen ? 11 : 3), P.start - 6, P.N - 1), n = 0; const vrij = q => this.dingen.every(e => e.weg || e.soort === 'ton' || LIJF.every(l => Math.hypot(q.x + Math.cos(q.h) * l - e.x, q.z - Math.sin(q.h) * l - e.z) > e.r + DIK + 1.2));
    let q = plek(P, i, P.lijn[Math.floor(i)]); while (!vrij(q) && i > P.start - 6 && n++ < 60) { i -= 1; q = plek(P, i, P.lijn[Math.max(0, Math.floor(i))]); }
    let draai = q.h - this.h; draai = Math.atan2(Math.sin(draai), Math.cos(draai)); this.klap = { t: 0, x: this.x, z: this.z, h: this.h, naar: q, draai: draai + 2 * Math.PI * (draai < 0 ? -1 : 1), ding: d }; this.vx = this.vz = this.om = this.v = this.kiel = 0; this.vi = undefined; this.verkeerd = 0;
    this.meld(d.soort === 'golf' ? 'golf' : 'klap', { d, x: d.x + nx * d.r, z: d.z + nz * d.r, nx, nz, kracht });
  }
  terug(dt) {
    const k = this.klap; k.t += dt; const t = klem((k.t - .35) / 1.35), u = t * t * (3 - 2 * t); this.x = k.x + (k.naar.x - k.x) * u; this.z = k.z + (k.naar.z - k.z) * u; this.h = k.h + k.draai * u; this.hoog = Math.sin(Math.PI * t) * 3.6;
    if (t >= 1 && !k.land) { k.land = 1; this.meld('land', { x: this.x, z: this.z }); } if (k.t >= VAAR.straf) { this.h = k.naar.h; this.klap = null; this.hoog = 0; this.binnen = true; this.zoek(); this.vi = undefined; this.meld('verder'); }
  }
}

/* De computer aan het roer. Ook de bron voor "computer wijst de weg". */
export function wijs(b) {
  const P = b.P, v = Math.max(b.v, 0), ver = 6 + v * 1.05, j = klem(b.i + ver, 0, P.N - 1), q = plek(P, j, P.lijn[Math.floor(j)]); let a = Math.atan2(-(q.z - b.z), q.x - b.x) - b.h; a = Math.atan2(Math.sin(a), Math.cos(a));
  let kr = 0; for (let i = Math.floor(b.i); i < Math.min(P.N, b.i + 8 + v * 2); i++) kr = Math.max(kr, Math.abs(P.k[i]), Math.abs((P.lijn[Math.min(P.N - 1, i + 2)] - P.lijn[i]) / 2) * .09);
  const doel = Math.abs(a) > 1.1 ? 3 : klem(9.6 - kr * 62, 5.2, 9.6), stuur = klem(-a * 2.1 + b.om * .75, -1, 1); return { stuur, gas: b.v < doel ? 1 : 0, rem: b.v > doel + 1.6 ? 1 : 0, doel, a };
}
