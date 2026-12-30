// De octopus van "Het verboden woord": helemaal met three.js gemaakt, met dezelfde verf als de andere figuren.
// Acht armen die elke tel opnieuw langs een kromme worden gelegd, zodat er één om een mond heen kan slaan.
import * as T from '../../basis/three.js?v=43';
import { V3, matVerf, lerp, klem, zacht, tijd, rnd } from '../../basis/wereld.js?v=43';

const HUID = '#8e4fd0', DONKER = '#6a32ab', LICHT = '#b98af0', BUIK = '#ffc4da', NAP = '#ff94bd', WIT = '#ffffff', ZWART = '#1b1740', WANG = '#ff8fc0';
const RINGEN = 44, ZIJDEN = 14, PUNTEN = 7;
const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), klem(t));
const rgb = c => { const h = new T.Color(c).getHex(); return [h >> 16, h >> 8 & 255, h & 255]; };

/* geef een vorm kleur: kl(x, y, z, nx, ny, nz) of één kleur; glans 1 = mat, .6 = glanzend */
function kleur(g, kl, glans = .6) {
  const p = g.attributes.position, n = g.attributes.normal, u = new Uint8Array(p.count * 4), vast = typeof kl === 'string' && rgb(kl);
  for (let i = 0; i < p.count; i++) { const c = vast || rgb(kl(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)).getHex()); u.set([...c, glans * 255 | 0], i * 4); }
  g.setAttribute('color', new T.BufferAttribute(u, 4, true)); return g;
}
const vorm = (g, ouder, x = 0, y = 0, z = 0) => { const m = new T.Mesh(g, matVerf); m.castShadow = m.receiveShadow = true; m.position.set(x, y, z); ouder.add(m); return m; };
const bol = (r, k, glans, a = 28, b = 20) => kleur(new T.SphereGeometry(r, a, b), k, glans);

/* ---------- vaste vorm van een arm: elk hoekpunt hoort bij een ring en ligt daar op (n, b, t) ---------- */
const dikte = s => .035 + .27 * (1 - s) ** .85 + .05 * Math.exp(-(((s - .8) / .1) ** 2));
const VORM = (() => {
  const ring = [], loc = [], nor = [], kl = [], idx = []; const donk = mix(HUID, DONKER, .35);
  for (let i = 0; i <= RINGEN; i++) for (let k = 0; k <= ZIJDEN; k++) {
    const s = i / RINGEN, a = k / ZIJDEN * Math.PI * 2, r = i === RINGEN ? 0 : dikte(s), n = Math.cos(a), b = Math.sin(a), plat = n < 0 ? .78 : 1;
    ring.push(i); loc.push(n * r * plat, b * r, i === RINGEN ? .03 : 0); nor.push(n, b, i === RINGEN ? 1 : .1);
    const onder = klem(-n * 1.9 - .35), vlek = Math.sin(s * 31 + 1) * Math.cos(a * 2) > .62 && n > .1 ? .5 : 0; const c = mix(HUID, BUIK, onder).lerp(new T.Color(LICHT), Math.max(vlek, s > .75 ? (s - .75) * 1.6 : 0) * (1 - onder)).lerp(donk, (1 - s) * .3 * (1 - onder));
    kl.push(...rgb(c), 150);
    if (i < RINGEN && k < ZIJDEN) { const q = i * (ZIJDEN + 1) + k, w = q + ZIJDEN + 1; idx.push(q, q + 1, w, q + 1, w + 1, w); }
  }
  for (let s = .16, j = 0; s < .97; j++, s += lerp(.052, .03, s)) for (const kant of [-1, 1]) { // zuignappen in twee rijen
    const i = Math.round(klem(s + (kant > 0 ? .012 : 0)) * RINGEN), r0 = dikte(i / RINGEN), h = kant * .52, o = [-Math.cos(h), Math.sin(h)], p = [-o[1], o[0]], m = r0 * .4, q = ring.length;
    const zet = (hoog, straal, a, no, st) => { const c = Math.cos(a) * straal, d = Math.sin(a) * straal, bas = r0 * .8 + hoog; ring.push(i); loc.push(o[0] * bas + p[0] * c, o[1] * bas + p[1] * c, d); nor.push(o[0] * no + p[0] * Math.cos(a) * st, o[1] * no + p[1] * Math.cos(a) * st, Math.sin(a) * st); };
    zet(m * .18, 0, 0, 1, 0); kl.push(...rgb('#e0608f'), 200);
    for (const [hg, st, no, sn, c] of [[.2, .5, .8, -.6, '#e0608f'], [.62, .82, 1, 0, NAP], [0, 1.02, .3, 1, NAP]]) for (let k = 0; k < 8; k++) { zet(m * hg, m * st, k / 8 * Math.PI * 2, no, sn); kl.push(...rgb(c), 170); }
    for (let k = 0; k < 8; k++) { const e = (k + 1) % 8; idx.push(q, q + 1 + k, q + 1 + e); for (const l of [1, 9]) idx.push(q + l + k, q + l + 8 + k, q + l + 8 + e, q + l + k, q + l + 8 + e, q + l + e); }
  }
  return { ring, loc, nor, kl: new Uint8Array(kl), idx };
})();

class Arm {
  constructor(ouder, i) {
    this.i = i; this.phi = [3.35, .3, -.55, 2.5, 1.42, 2.02, 4.0, 5.0][i]; this.fase = i * 1.7; this.stand = 'rust'; this.mee = 1;
    const g = this.g = new T.BufferGeometry(), n = VORM.ring.length; this.pos = new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage); this.nor = new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor); g.setAttribute('color', new T.BufferAttribute(VORM.kl, 4, true)); g.setIndex(VORM.idx);
    this.m = new T.Mesh(g, matVerf); this.m.castShadow = this.m.receiveShadow = true; this.m.frustumCulled = false; ouder.add(this.m);
    this.p = Array.from({ length: PUNTEN }, () => V3()); this.b0 = V3(0, 0, 1); this.b1 = V3(0, 0, 1); this.nieuw = true;
  }
  /* leg de arm langs de punten */
  leg() {
    const R = RINGEN, P = this.p, n = PUNTEN - 1, C = this.C ||= Array.from({ length: R + 1 }, () => [V3(), V3(), V3(), V3()]);
    for (let i = 0; i <= R; i++) {
      const u = i / R * n, k = Math.min(n - 1, Math.floor(u)), t = u - k, a = P[Math.max(0, k - 1)], b = P[k], c = P[k + 1], d = P[Math.min(n, k + 2)], q = C[i][0];
      for (const x of ['x', 'y', 'z']) q[x] = .5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t * t * t);
    }
    for (let i = 0; i <= R; i++) {
      const [, t, nn, bb] = C[i]; t.subVectors(C[Math.min(R, i + 1)][0], C[Math.max(0, i - 1)][0]).normalize();
      bb.lerpVectors(this.b0, this.b1, zacht(i / R * 1.5)); bb.addScaledVector(t, -bb.dot(t)); if (bb.lengthSq() < 1e-5) bb.set(0, 0, 1); bb.normalize(); nn.crossVectors(bb, t);
    }
    const { ring, loc, nor } = VORM, p = this.pos.array, q = this.nor.array;
    for (let v = 0, j = 0; v < ring.length; v++, j += 3) {
      const [c, t, a, b] = C[ring[v]], l = loc[j], m = loc[j + 1], o = loc[j + 2], x = nor[j], y = nor[j + 1], z = nor[j + 2];
      p[j] = c.x + a.x * l + b.x * m + t.x * o; p[j + 1] = c.y + a.y * l + b.y * m + t.y * o; p[j + 2] = c.z + a.z * l + b.z * m + t.z * o;
      q[j] = a.x * x + b.x * y + t.x * z; q[j + 1] = a.y * x + b.y * y + t.y * z; q[j + 2] = a.z * x + b.z * y + t.z * z;
    }
    this.pos.needsUpdate = this.nor.needsUpdate = true;
  }
}

/* ---------- de octopus zelf ---------- */
export class Octopus {
  constructor(ouder) {
    const g = this.g = new T.Group(); this.lijf = new T.Group(); g.add(this.lijf); this.kop = new T.Group(); this.lijf.add(this.kop); this.ouder(ouder);
    const h = new T.SphereGeometry(1, 56, 44), p = h.attributes.position; // de grote zachte kop, onderaan smaller
    for (let i = 0; i < p.count; i++) { let [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; const s = y > 0 ? 1 + .1 * y : 1 - .20 * y * y; p.setXYZ(i, x * 1.16 * s, y * (y > 0 ? 1.28 : .95), z * 1.08 * s); }
    h.computeVertexNormals(); vorm(kleur(h, (x, y, z) => { const vlek = [[-.62, .95, .62, .2], [.2, 1.18, .5, .13], [.75, .8, .5, .16], [-.95, .45, .5, .12], [.95, .3, .65, .1]].some(([a, b, c, r]) => Math.hypot(x - a, y - b, z - c) < r); return vlek ? new T.Color(LICHT) : mix(DONKER, HUID, (y + 1.15) * 1.1).lerp(new T.Color('#a566e6'), klem(z * .35 + y * .2)); }), this.kop);
    vorm(kleur(new T.TorusGeometry(.78, .34, 16, 36), HUID), this.lijf, 0, -.92, 0).rotation.x = Math.PI / 2;
    this.ogen = [-1, 1].map(k => {
      const o = new T.Group(); o.position.set(k * .43, .2, .86); o.rotation.y = k * .2; this.kop.add(o); vorm(bol(.37, WIT, .55), o);
      const pu = new T.Group(); o.add(pu); vorm(kleur(new T.SphereGeometry(.2, 20, 14).scale(1, 1.15, .42), ZWART, .5), pu, 0, 0, .325); vorm(bol(.062, WIT, 1, 10, 8), pu, -.07, .1, .41); vorm(bol(.032, WIT, 1, 8, 6), pu, .07, -.08, .41);
      const lid = vorm(kleur(new T.SphereGeometry(.4, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#9d5de0'), o); return { o, pu, lid, k };
    });
    for (const k of [-1, 1]) vorm(kleur(new T.SphereGeometry(.17, 18, 12).scale(1.15, .72, .3), WANG, 1), this.kop, k * .78, -.2, .81).rotation.y = k * .72;
    this.lach = vorm(kleur(new T.TorusGeometry(.2, .036, 10, 22, Math.PI), ZWART, 1), this.kop, 0, -.24, 1.07); this.lach.rotation.z = Math.PI; this.lach.rotation.x = .12;
    this.open = new T.Group(); this.open.position.set(0, -.27, 1.0); this.kop.add(this.open); vorm(kleur(new T.SphereGeometry(.23, 22, 16).scale(1, .95, .4), '#5c1238', 1), this.open); vorm(kleur(new T.SphereGeometry(.15, 16, 12).scale(1, .6, .4), '#ff7a93', .6), this.open, 0, -.09, .045);
    this.pet = new T.Group(); this.pet.position.set(-.3, 1.24, .1); this.pet.rotation.set(-.12, 0, .24); this.kop.add(this.pet); // matrozenmutsje
    vorm(kleur(new T.TorusGeometry(.42, .135, 14, 32), '#ffffff', 1), this.pet, 0, .06, 0).rotation.x = Math.PI / 2; vorm(kleur(new T.SphereGeometry(.44, 28, 12, 0, 6.2832, 0, Math.PI / 2).scale(1, .72, 1), '#fff6e4', 1), this.pet, 0, .1, 0); vorm(kleur(new T.TorusGeometry(.545, .035, 8, 32), '#1f5fd0', .6), this.pet, 0, .06, 0).rotation.x = Math.PI / 2; vorm(bol(.09, '#e0352b', 1, 14, 10), this.pet, 0, .43, 0);
    this.armen = Array.from({ length: 8 }, (_, i) => new Arm(this.lijf, i));
    this.hoog = this.wil = 0; this.v = 0; this.kijk = { x: 0, y: 0, wx: 0, wy: 0 }; this.knip = 2; this.oog = .0; this.gezicht = 'blij'; this.mond = 0; this.t0 = 0; this.stand = 'rust';
  }
  ouder(o) { o.add(this.g); }
  gezicht_(n) { this.gezicht = n; }
  zet(i, stand, prooi) { const a = this.armen[i]; if (a.stand !== stand || a.prooi !== prooi) { a.stand = stand; a.prooi = prooi; a.t0 = tijd.nu; } }
  alles(stand) { this.armen.forEach((a, i) => this.zet(i, stand)); }
  klap(piraat, i = 0) { this.zet(i, 'klap', piraat); this.gezicht = 'streng'; this.t0 = tijd.nu; }
  /* waar wil arm a heen? Alles in de ruimte van de octopus. Geeft de snelheid terug. */
  doel(a, uit, b0, b1) {
    const t = tijd.nu, f = a.fase, i = a.i, zet = (n, x, y, z) => uit[n].set(x, y, z);
    if (a.stand === 'klap' && a.prooi) {
      const k = a.prooi, my = k.d.mond.b.y, q = (x, y, z) => this.lijf.worldToLocal(k.kop.localToWorld(V3(x, y, z))), r = Math.min(1, (t - a.t0) * 9), dr = .02 * Math.sin(t * 21);
      const w = [q(-.55, my + .1, -1.15), q(.32, my + .0, -.86), q(.80, my - .02, -.12), q(.52, my + .0 + dr, .62), q(-.12, my + .1 + dr, .80)]; if (r < 1) w.forEach((v, j) => v.add(V3(.5 * (1 - r), .5 * (1 - r) * j * .2, 0)));
      const d = w[0].clone().setY(0).normalize(); zet(0, d.x * .55, -.85, d.z * .55); uit[1].lerpVectors(uit[0], w[0], .55).add(V3(0, .42, 0)); w.forEach((v, j) => uit[j + 2].copy(v));
      b0.set(d.z, 0, -d.x); b1.subVectors(q(0, 1, 0), q(0, 0, 0)).normalize(); return 34;
    }
    const zij = a.phi, dx = Math.cos(zij), dz = Math.sin(zij); b0.set(dz, 0, -dx); b1.copy(b0); // b = omhoog x richting
    const buiten = (rijtje, schuif = 0) => rijtje.forEach(([d, y], j) => zet(j, dx * d - dz * schuif * j, y, dz * d + dx * schuif * j));
    if (a.stand === 'dreig') { const s = .08 * Math.sin(t * 7 + f); buiten([[.5, -.85], [1.05, -.35], [1.32, .5], [1.3, 1.35 + s], [1.0, 1.95 + s], [.55, 2.0], [.5, 1.62 + s]]); return 9; }
    if (a.stand === 'nee') { const s = .5 * Math.sin((t - a.t0) * 8); buiten([[.5, -.85], [1.12, -.7], [1.42, -.05], [1.3, .75], [1.12 + s * .3, 1.35], [1.14 + s * .8, 1.9], [1.55 + s * .9, 1.95]]); b1.multiplyScalar(-1); return 14; }
    if (a.stand === 'juich') { const s = .3 * Math.sin(t * 9 + f), h = .25 * Math.abs(Math.sin(t * 5)); buiten([[.5, -.85], [1.15, -.5], [1.55, .2], [1.7 + s * .3, .95 + h], [1.62 + s, 1.6 + h], [1.35 + s * 1.3, 2.05 + h], [1.0 + s * 1.4, 1.9 + h]]); return 11; }
    if (a.stand === 'mond') { const s = .03 * Math.sin(t * 20); buiten([[.5, -.85], [1.3, -.6], [1.75, 0], [1.6, .55], [1.2, .5], [1.0, .1 + s], [.8, -.25 + s]]); return 12; }
    const s = .13 * Math.sin(t * 1.5 + f), q = .1 * Math.sin(t * 1.1 + f * 2); // rust: rustig krullen boven het water
    if (dz > .5) buiten([[.5, -.9], [.85, -1.08], [1.12, -1.06], [1.38, -.98 + s * .2], [1.52 + q * .3, -.74 + s * .3], [1.42 + q * .3, -.5 + s * .4], [1.22 + q * .3, -.56 + s * .4]], (dx > .1 ? -.1 : .1) + .05 * Math.sin(t * .9 + f)); // voor: laag op het dek
    else buiten([[.5, -.88], [1.05, -1.18], [1.65, -1.02 + s * .4], [2.05 + q, -.5 + s], [2.05 + q, .05 + s], [1.72 + q, .28 + s], [1.5 + q, .02 + s]], .05 * Math.sin(t * .9 + f)); return 5;
  }
  update(dt) {
    const t = tijd.nu, k = r => 1 - Math.exp(-r * dt); this.v += ((this.wil - this.hoog) * 60 - this.v * 9.5) * dt; this.hoog += this.v * dt; // veert omhoog
    this.lijf.position.y = lerp(-3.9, 0, this.hoog) + .05 * Math.sin(t * 1.6); const pl = 1 + klem(this.v * .035, -.1, .14) + .012 * Math.sin(t * 2.3); this.kop.scale.set(1 / Math.sqrt(pl), pl, 1 / Math.sqrt(pl)); this.g.visible = this.hoog > .02 || this.wil > 0;
    const D = this._d ||= Array.from({ length: PUNTEN }, () => V3()), b0 = this._0 ||= V3(), b1 = this._1 ||= V3();
    if (this.g.visible) for (const a of this.armen) { const r = this.doel(a, D, b0, b1); if (a.nieuw) { a.nieuw = false; a.p.forEach((p, j) => p.copy(D[j])); a.b0.copy(b0); a.b1.copy(b1); } a.p.forEach((p, j) => p.lerp(D[j], k(r > 30 ? r - j * 2 : r * (1 - j * .06)))); a.b0.lerp(b0, k(r)); a.b1.lerp(b1, k(r)); a.leg(); }
    const G = { blij: [-.75, 0, 0, 1], streng: [.12, .34, 0, 1], schalks: [-.05, .2, 0, 1], lach: [-.62, -.1, 1, 0], schrik: [-1.1, 0, .8, 0] }[this.gezicht]; if ((this.knip -= dt) < 0) this.knip = rnd(1.8, 5);
    this.oog = lerp(this.oog, G[0], k(12)); this.boos = lerp(this.boos || 0, G[1], k(12)); this.mond = lerp(this.mond, G[2], k(14)); const ki = this.kijk; ki.x = lerp(ki.x, ki.wx, k(9)); ki.y = lerp(ki.y, ki.wy, k(9));
    for (const o of this.ogen) { o.lid.rotation.set(this.knip < .13 ? 1.35 : this.oog, 0, o.k * this.boos); o.pu.rotation.set(-ki.y, ki.x, 0); }
    this.open.scale.set(1, Math.max(.001, this.mond * (1 + .12 * Math.sin(t * 17))), 1); this.open.visible = this.mond > .05; this.lach.visible = this.mond < .3;
    this.kop.rotation.set((this.gezicht === 'lach' ? .06 * Math.sin(t * 17) : 0) - ki.y * .12, ki.x * .3, .03 * Math.sin(t * 1.3)); this.pet.rotation.z = .24 + klem(-this.v * .05, -.2, .3);
  }
}
