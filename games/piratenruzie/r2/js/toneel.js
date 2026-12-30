// Alles in 3D wat alleen bij Tong Verloren hoort: het podium, de rekbare tong, de meeuw en de piraten die toneelspelen.
import * as T from '../../basis/three.js?v=40';
import { V3, deel, geo, matVerf, golf, tijd, klem, lerp, zacht, veer, rnd } from '../../basis/wereld.js?v=40';
import { Piraat } from '../../basis/boot.js?v=40';

export const VLOER = 1.05, VOOR = -Math.PI / 2;               // hoogte van het podium; zo draait een piraat naar de camera
export const PLEK = { spel: V3(-1.75, VLOER, 4.5), maat: V3(1.85, VLOER, 4.5), kist: V3(0, VLOER, 3.15), meeuw: V3(.05, VLOER + 1.43, 3.2) };

/* ---------- zelf modellen maken, in dezelfde verf als de rest ---------- */
const kl = new T.Color();
function verf(g, kleur, soort = 1) { // soort: 1 mat, .6 glanzend, .3 goud
  const n = g.attributes.position.count, c = new Uint8Array(n * 4); kl.set(kleur); const [r, gr, b] = kl.getHexString().match(/../g).map(h => parseInt(h, 16));
  for (let i = 0; i < n; i++) c.set([r, gr, b, soort * 255], i * 4); g.setAttribute('color', new T.BufferAttribute(c, 4, true)); g.deleteAttribute('uv'); return g;
}
function blok(w, h, d, r = .08) { // doos met ronde randen
  const g = new T.BoxGeometry(w, h, d, 5, 5, 5), p = g.attributes.position, m = g.attributes.normal, v = V3(), q = V3(), half = [w / 2 - r, h / 2 - r, d / 2 - r];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); q.set(klem(v.x, -half[0], half[0]), klem(v.y, -half[1], half[1]), klem(v.z, -half[2], half[2])); v.sub(q).normalize(); m.setXYZ(i, v.x, v.y, v.z); q.addScaledVector(v, r); p.setXYZ(i, q.x, q.y, q.z); }
  return g;
}
function vlak(nu, nv, f, dubbel) { // raster van punten f(u, v)
  const P = [], I = [], w = nu + 1; for (let k = 0; k < (dubbel ? 2 : 1); k++) { const o = P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(...f(i / nu, j / nv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * w + i, b = a + 1, c = a + w, d = c + 1; k ? I.push(a, b, c, b, d, c) : I.push(a, c, b, b, c, d); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const paal = (r, h, bol = 0) => vlak(14, 8, (u, v) => { const a = -u * 6.2832, R = r * (1 + bol * Math.sin(v * 3.14)); return [Math.cos(a) * R, h * (.5 - v), Math.sin(a) * R]; });
class Bouw { // veel losse stukjes, samen één model
  constructor() { this.s = []; }
  bij(g, x, y, z, rx = 0, ry = 0, rz = 0) { g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z)); this.s.push(g); return this; }
  klaar(ouder) {
    const n = this.s.reduce((a, g) => a + g.attributes.position.count, 0), p = new Float32Array(n * 3), m = new Float32Array(n * 3), c = new Uint8Array(n * 4), I = []; let o = 0;
    for (const g of this.s) { p.set(g.attributes.position.array, o * 3); m.set(g.attributes.normal.array, o * 3); c.set(g.attributes.color.array, o * 4); for (const i of g.index.array) I.push(i + o); o += g.attributes.position.count; g.dispose(); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(m, 3)); g.setAttribute('color', new T.BufferAttribute(c, 4, true)); g.setIndex(I);
    const q = new T.Mesh(g, matVerf); q.castShadow = q.receiveShadow = true; ouder.add(q); return q;
  }
}

export function podium(w) {
  const b = new Bouw(), hout = ['#b8763f', '#c98549', '#ad6c39', '#c07d44'], Z = 4.35, D = 3.9, y = VLOER;
  for (let i = 0; i < 15; i++) b.bij(verf(blok(.6, .2, D + (i * 7 % 5) * .05, .06), hout[i * 7 % 4]), (i - 7) * .615, y - .1, Z);
  for (const z of [Z - 1.6, Z + 1.6]) b.bij(verf(blok(9.3, .26, .26, .07), '#8a5230'), 0, y - .32, z);
  for (const x of [-4.2, 0, 4.2]) for (const z of [Z - 1.6, Z + 1.6]) b.bij(verf(paal(.17, 3), '#7c482a'), x, y - 1.6, z);
  // twee masten met een ra, een vlaggenlijn en gordijnen in de teamkleuren
  for (const k of [-1, 1]) { b.bij(verf(paal(.14, 5.6), '#8a5230'), k * 4.45, y + 2.7, Z - 1.5).bij(verf(new T.SphereGeometry(.24, 16, 12), '#ffc53a', .3), k * 4.45, y + 5.6, Z - 1.5); }
  b.bij(verf(paal(.11, 9.4), '#9a5c34'), 0, y + 5.2, Z - 1.5, 0, 0, Math.PI / 2);
  for (const k of [-1, 1]) {
    const c = k < 0 ? '#e0352b' : '#ffc01f';
    b.bij(verf(vlak(44, 18, (u, v) => { const knoop = Math.exp(-(((v - .62) / .13) ** 2)), br = lerp(2.0, 1.25, zacht(v * 1.6)) * (1 - .62 * knoop) + .5 * zacht((v - .72) * 3.4); return [k * (4.35 - u * br), y + 5.12 - v * 5.0, Z - 1.42 + .13 * Math.sin(u * 31) * (1 - .5 * knoop) + .1 * knoop]; }, true), c), 0, 0, 0);
    b.bij(verf(new T.TorusGeometry(.4, .075, 8, 20), '#ffc53a', .3), k * 3.96, y + 2.02, Z - 1.36, Math.PI / 2, 0, 0);
  }
  const vl = ['#e0352b', '#fff3dc', '#ffc01f', '#fff3dc'];
  for (let i = 0; i < 15; i++) { const u = (i + .5) / 15, x = lerp(-4.3, 4.3, u), h = y + 5.0 - 1.15 * 4 * u * (1 - u) * .62, r = (u - .5) * .55; b.bij(verf(vlak(1, 3, (a, v) => [(a - .5) * .5 * (1 - v), -v * .6, .02 * Math.sin(v * 3)], true), vl[i % 4]), x, h, Z - 1.28, 0, 0, r); }
  b.bij(verf(vlak(40, 5, (u, v) => { const a = v * 6.283; return [lerp(-4.4, 4.4, u), y + 5.05 - 1.15 * 4 * u * (1 - u) * .62 + .025 * Math.cos(a), Z - 1.28 - .025 * Math.sin(a)]; }), '#fff3dc'), 0, 0, 0);
  for (let i = 0; i < 8; i++) b.bij(verf(new T.SphereGeometry(.2, 14, 10).scale(1, .75, .6), i % 2 ? '#ffe9c4' : '#ffb9a0', .6), (i - 3.5) * 1.17, y + .1, Z + 1.86); // schelpen langs de rand
  const m = b.klaar(w.scene); w.kist.position.copy(PLEK.kist); w.kist.rotation.y = -.12; return m;
}

/* ---------- de tong: een zachte slang waarvan we elk beeld de vorm opnieuw bepalen ---------- */
const N = 44, M = 14;
export class Tong {
  constructor(w) {
    const g = this.g = vlak(M, N, (u, v) => [u, v, 0]), c = new Uint8Array((M + 1) * (N + 1) * 4); g.computeBoundingSphere();
    for (let j = 0; j <= N; j++) for (let i = 0; i <= M; i++) { const a = i / M * 6.283, groef = Math.exp(-(((a - 1.571) / .34) ** 2)) * (j < N * .9 ? 1 : 0); c.set([255 - 38 * groef, 112 - 50 * groef, 142 - 40 * groef, 165], (j * (M + 1) + i) * 4); }
    g.setAttribute('color', new T.BufferAttribute(c, 4, true)); this.m = new T.Mesh(g, matVerf); this.m.castShadow = true; this.m.frustumCulled = false; this.m.visible = false; w.scene.add(this.m);
    this.P = Array.from({ length: N + 1 }, () => V3()); this.boven = V3(0, 1, 0);
  }
  /* f(s, punt): s = 0 bij de wortel, 1 bij de punt. br = halve breedte, dk = halve dikte, boven = kant met de groef */
  vorm(f, br = .2, dk = .09, boven = this.boven) {
    const P = this.P, p = this.g.attributes.position, t = V3(), z = V3(), o = V3(); this.m.visible = true; for (let j = 0; j <= N; j++) f(j / N, P[j]);
    for (let j = 0; j <= N; j++) {
      const s = j / N; t.copy(P[Math.min(N, j + 1)]).sub(P[Math.max(0, j - 1)]); if (t.lengthSq() < 1e-9) t.set(0, -1, 0); t.normalize(); z.crossVectors(t, boven); if (z.lengthSq() < 1e-4) z.set(1, 0, 0); z.normalize(); o.crossVectors(z, t).normalize();
      const eind = s > .82 ? Math.sqrt(Math.max(0, 1 - ((s - .82) / .18) ** 2)) : 1, b = br * lerp(.72, 1.18, zacht(s * 1.1)) * eind, d = dk * lerp(1.15, .95, s) * Math.max(.0, eind ** .6);
      for (let i = 0; i <= M; i++) { const a = i / M * 6.283, x = Math.cos(a) * b, y = Math.sin(a) * d * (1 - .3 * Math.exp(-(((a - 1.571) / .5) ** 2))); p.setXYZ(j * (M + 1) + i, P[j].x + z.x * x + o.x * y, P[j].y + z.y * x + o.y * y, P[j].z + z.z * x + o.z * y); }
    }
    p.needsUpdate = true; this.g.computeVertexNormals(); const n = this.g.attributes.normal; // naad dichtstrijken
    for (let j = 0; j <= N; j++) { const a = j * (M + 1), b = a + M, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), q = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, q) || 1; n.setXYZ(a, x / l, y / l, q / l); n.setXYZ(b, x / l, y / l, q / l); }
  }
  /* strak van a naar b, met doorhang en trilling */
  rek(a, b, { zak = 0, tril = 0, lengte = 1 } = {}) {
    const d = V3().subVectors(b, a), L = d.length(), dun = klem(1.25 / Math.sqrt(Math.max(.6, L)), .52, 1), t = tijd.nu, op = V3(0, 1, 0).addScaledVector(d, -d.y / (L * L || 1)).normalize();
    this.vorm((s, p) => { const u = s * lengte; p.copy(a).addScaledVector(d, u); p.y -= zak * 4 * u * (1 - u); p.addScaledVector(op, tril * (Math.sin(u * 9.42) * Math.sin(t * 31) + .6 * Math.sin(u * 15.7) * Math.sin(t * 47)) * (1 - Math.abs(2 * u - 1) ** 4)); }, .24 * dun, .11 * dun, V3(0, .8, .6));
  }
  /* wapperen of bungelen vanaf een snavel: r is de kant waar hij heen wijst */
  wapper(b, r, L = 1.5, slag = .25, snel = 9) {
    const t = tijd.nu, z = V3().crossVectors(r, V3(0, 1, 0)); if (z.lengthSq() < .01) z.set(1, 0, 0); z.normalize(); const o = V3().crossVectors(z, r).normalize();
    this.vorm((s, p) => { p.copy(b).addScaledVector(r, s * L).addScaledVector(o, slag * s * Math.sin(s * 6.5 - t * snel)).addScaledVector(z, slag * .5 * s * Math.sin(s * 4 - t * snel * .7 + 1)); }, .22, .1, V3(0, .35, 1));
  }
  weg() { this.m.visible = false; }
}

/* ---------- de meeuw ---------- */
export class Meeuw {
  constructor(w) {
    this.w = w; this.g = new T.Group(); this.in = new T.Group(); this.g.add(this.in); deel('meeuw_lijf', this.in); this.vL = deel('meeuw_vL', this.in); this.vR = deel('meeuw_vR', this.in);
    this.g.scale.setScalar(1.45); w.scene.add(this.g); this.slag = .3; this.tempo = 7; this.fase = 0; this.knik = 0; this.rol = 0; this.v = V3(); this.oud = V3();
  }
  snavel(uit = V3()) { this.g.updateMatrixWorld(true); return this.in.localToWorld(uit.set(.82, .17, 0)); }
  zet(p, naar) { this.g.position.copy(p); if (naar !== undefined) this.g.rotation.y = naar; }
  update(dt) {
    this.fase += dt * this.tempo; const s = this.slag * Math.sin(this.fase), zit = this.slag < .1;
    this.vL.rotation.x = zit ? .55 : -s; this.vR.rotation.x = zit ? -.55 : s; const k = zit ? .62 : 1; this.vL.scale.set(1, 1, k); this.vR.scale.set(1, 1, k);
    this.in.position.y = zit ? .015 * Math.sin(tijd.nu * 3) : -s * .12; this.in.rotation.set(this.rol, 0, this.knik); const a = zit ? 1 + .02 * Math.sin(tijd.nu * 3) : 1; this.in.scale.set(1, a, 1);
  }
}

/* ---------- piraat die toneelspeelt ---------- */
const S = Math.sin, A = Math.abs;
// t = tijd, a = tijd sinds het begin van deze stand. aL/aR armen naar voren, zL/zR armen opzij, buk voorover, wen opzij, dr draaien, kr hoofd schuin.
const STAND = {
  vlieg: t => ({ aL: .15, aR: .15, zL: 1.35 + .95 * S(t * 11), zR: 1.35 + .95 * S(t * 11), hoog: .16 * Math.max(0, -S(t * 11)), buk: .1, wenk: .1 }),
  zwem: t => ({ aL: 1.7 + 1.5 * S(t * 5), aR: 1.7 - 1.5 * S(t * 5), zL: .3, zR: .3, buk: .32, wen: .12 * S(t * 5), kx: -.25 }),
  gewicht: t => { const u = zacht((S(t * 2.6) + 1) * .75); return { aL: lerp(.7, 2.95, u), aR: lerp(.7, 2.95, u), zL: .25, zR: .25, hoog: lerp(-.1, .1, u), buk: lerp(.22, -.08, u), wenk: lerp(-.08, .12, u), wen: .05 * S(t * 23) * u }; },
  gitaar: t => ({ aL: 1.35, zL: .75, aR: .95 + .35 * S(t * 15), zR: -.35, wen: .14 * S(t * 5), kr: .22 * S(t * 5), hoog: .1 * A(S(t * 5)), buk: -.12 }),
  aap: t => ({ aL: .5, aR: .5, zL: 2.35 + .25 * S(t * 16), zR: .55 + .28 * S(t * 16), wen: .2 * S(t * 5), hoog: .22 * A(S(t * 5)), buk: .12, kr: .2 * S(t * 5) }),
  slaap: t => ({ aL: 2.05, aR: 2.05, zL: -.42, zR: -.3, kr: .5, wen: .08 + .03 * S(t * 2), buk: .06, wenk: -.05, dicht: 1 }),
  spring: t => { const u = .5 + .5 * S(t * 9); return { aL: .1, aR: .1, zL: .2 + 2.3 * u, zR: .2 + 2.3 * u, hoog: .42 * A(S(t * 9)), wenk: .1 }; },
  stuur: t => { const s = S(t * 2.4); return { aL: 1.45 + .4 * s, aR: 1.45 - .4 * s, zL: .1, zR: .1, wen: .22 * s, kr: .15 * s, buk: .05, hoog: .03 * S(t * 30) }; },
  touw: t => ({ aL: 1.4 + .35 * S(t * 4), aR: 1.4 + .35 * S(t * 4 + 1.2), zL: -.15, zR: -.15, buk: -.24 + .1 * S(t * 4), wenk: -.08, wen: .08 }),
  draai: t => ({ dr: t * 5, aL: .2, aR: .2, zL: 1.5, zR: 1.5, hoog: .1 * A(S(t * 10)) }),
  denk: t => ({ aR: 2.25, zR: -.5 + .05 * S(t * 5), aL: .9, zL: -.35, kr: .16 * S(t * 1.6), ky: .25 * S(t * 1.1), wenk: .08 * S(t * 2) }),
  wijs: t => ({ aR: 1.6 + .2 * S(t * 9), zR: .1, aL: .3, hoog: .12 * A(S(t * 7)), buk: .1, wenk: .12, mond: .5 }),
  hetidee: t => ({ aR: 2.9, zR: .15, aL: .4, zL: .6, hoog: .28 * A(S(t * 8)), wenk: .16, mond: .9 }),
  plaag: t => ({ aL: 2.05 + .15 * S(t * 18), aR: 2.05 + .15 * S(t * 18 + 1.5), zL: .75, zR: .75, buk: .2, wen: .16 * S(t * 7), wenk: .14, mond: 1.05, hoog: .06 * A(S(t * 7)) }),
  houvast: t => ({ aL: 1.5 + .2 * S(t * 27), aR: 1.5 + .2 * S(t * 27 + 2), zL: .35, zR: .35, buk: -.42 + .04 * S(t * 31), wenk: .18, mond: 1.3, snor: .35 }),
  plof: (t, a) => ({ aL: 1.9, aR: 1.9, zL: .7, zR: .7, buk: -.8 * veer(a * 1.5) + .35 * zacht((a - .9) * 3), wenk: .16, hoog: -.2, snor: .4 }),
  mmf: t => ({ aL: 2.1, aR: 2.1, zL: -.3, zR: -.3, wenk: .14, kr: .1 * S(t * 12), hoog: .05 * A(S(t * 12)), snor: .12 * S(t * 24), mond: .35 }),
};
export const UITBEELDEN = ['vlieg', 'zwem', 'gewicht', 'gitaar', 'aap', 'slaap', 'spring', 'stuur', 'touw', 'draai'];
const tongloos = {};
function mondZonderTong(n) { // zelfde mond, maar de tong erin wordt donker geverfd
  if (tongloos[n]) return tongloos[n]; const g = geo(`p${n}_mond`).clone(), c = g.attributes.color = g.attributes.color.clone(), a = c.array; for (let i = 0; i < a.length; i += 4) if (a[i + 3] < 200) a.set([58, 14, 22, 255], i); return tongloos[n] = g;
}
export class Acteur extends Piraat {
  constructor(n, w) { super(n); this.w = w; this.g.scale.setScalar(1.02); this.g.visible = false; this.g.rotation.y = VOOR; this.ei = {}; this.mix = 0; w.scene.add(this.g); }
  zonderTong(a) { this.d.mond.geometry = a ? mondZonderTong(this.n) : geo(`p${this.n}_mond`); }
  mond(uit = V3()) { this.g.updateMatrixWorld(true); return this.kop.localToWorld(uit.copy(this.d.mond.position).add(V3(.1, -.02, 0))); }
  hoofd(uit = V3()) { this.g.updateMatrixWorld(true); return this.kop.localToWorld(uit.set(0, 1.3, 0)); }
  spring(naar, d = .8, h = 2, klaar) { this.baan = { a: this.g.position.clone(), b: naar.clone(), t: 0, d, h, klaar }; }
  update(dt) {
    super.update(dt); const eigen = STAND[this.wat], t = tijd.nu, a = t - this.t0;
    this.mix = lerp(this.mix, eigen ? 1 : 0, 1 - Math.exp(-13 * dt));
    if (eigen) { const o = { aL: .15, aR: .15, zL: .1, zR: .1, buk: 0, wen: 0, kx: 0, ky: 0, kr: 0, dr: 0, hoog: 0, wenk: 0, mond: 0, snor: .04 * S(t * 6), dicht: 0, ...eigen(t, a) }, k = 1 - Math.exp(-20 * dt); for (const q in o) this.ei[q] = q === 'dr' ? o[q] % 6.2832 : lerp(this.ei[q] ?? o[q], o[q], k); }
    if (this.mix > .01) { // eigen stand over de gewone stand heen mengen
      const e = this.ei, n = this.nu, m = this.mix, x = q => lerp(n[q] ?? 0, e[q] ?? 0, m), d = this.d, h = x('hoog');
      d.armL.rotation.set(x('zL'), 0, x('aL')); d.armR.rotation.set(-x('zR'), 0, x('aR')); this.lijf.rotation.set(x('wen'), (e.dr || 0) * (eigen ? 1 : 0), -x('buk')); this.lijf.position.y = h;
      this.kop.rotation.set((e.kr || 0) * m, x('ky') + (this.kijkY || 0), -x('kx')); d.mond.scale.setScalar(Math.max(.001, x('mond'))); d.brauw.position.y = d.brauw.b.y + x('wenk'); d.snorL.rotation.x = -x('snor'); d.snorR.rotation.x = x('snor'); d.hoed.position.y = d.hoed.b.y + Math.max(0, h * .35); if ((e.dicht || 0) * m > .5) d.ogen.scale.y = .1;
    }
    const b = this.baan; if (b) { b.t += dt; const u = klem(b.t / b.d); this.g.position.lerpVectors(b.a, b.b, u); this.g.position.y = lerp(b.a.y, b.b.y, u) + 4 * b.h * u * (1 - u); if (u >= 1) { this.baan = null; b.klaar?.(); } }
  }
}
