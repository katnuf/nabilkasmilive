// De figuren: boeven, advocaat, rechercheur en agent. Armen en benen buigen als rubber, de rest is los te bewegen.
import * as T from './three.js?v=39';
import { V3, geo, deel, verf, info, tijd, klem, lerp, rnd, matVerf as gedeeld } from './kern.js?v=39';
const MAAT = info('maten'), H = MAAT.heup;
/* twaalf boeven, elk met een eigen kleur, snor en hoed. De kleuren zijn die van regels.js. */
export const CREW = [
  { kleur: '#ff6a1a', snor: 'logo', haar: '#0c1c40' }, { kleur: '#3fa7ff', snor: 'krul', haar: '#6b3a1c', hoed: 'pet', huid: '#8a5230' }, { kleur: '#ffd23f', snor: 'walrus', haar: '#8c8f9c', hoed: 'pom', huid: '#f4bd98' },
  { kleur: '#3ddc84', snor: 'dali', haar: '#1b1410', hoed: 'kop', huid: '#c98a5c' }, { kleur: '#ff6fb1', snor: 'potlood', haar: '#2a1712', hoed: 'bolhoed', huid: '#f6c4a2' }, { kleur: '#b79cff', snor: 'borstel', haar: '#e9d9b8', huid: '#efb08a' },
  { kleur: '#ff4a3f', snor: 'krul', haar: '#15120f', hoed: 'lamp', huid: '#6d4128' }, { kleur: '#2ed9d9', snor: 'walrus', haar: '#c65a1e', hoed: 'pet', huid: '#f7c7a6' }, { kleur: '#c4e64f', snor: 'logo', haar: '#3a2415', hoed: 'pom', huid: '#a9683f' },
  { kleur: '#b8743f', snor: 'borstel', haar: '#1d1a1a', hoed: 'kop', huid: '#d99a6c' }, { kleur: '#f3f5ff', snor: 'dali', haar: '#2b2b38', hoed: 'bolhoed', huid: '#f3b993' }, { kleur: '#98a4c4', snor: 'potlood', haar: '#7a2f16', hoed: 'lamp', huid: '#7f4d2e' }];
export const ROLLEN = {
  advocaat: { lijf: 'lijf_toga', arm: 'arm_toga', kleur: '#20263c', kaal: 1, huid: '#f3b993', snor: 'dali', haar: '#e9edf6', hoed: 'haar_advocaat', bril: 'bril_goud', broek: '#20263c', schoen: '#11152a' },
  recherche: { lijf: 'lijf_jas', arm: 'arm_effen', kleur: '#d9a45e', kaal: 1, huid: '#e3a578', snor: 'krul', haar: '#ff6a1a', hoed: 'h_fedora', hoedkleur: '#8d5a34', pleister: 1, broek: '#4a3a34', schoen: '#5a3420', wenkkleur: '#2a1b14' },
  host: { lijf: 'lijf_pak', arm: 'arm_effen', kleur: '#1b2f6b', kaal: 1, huid: '#d9a074', snor: 'logo', haar: '#16110f', hoed: 'h_bolhoed', broek: '#101a34', schoen: '#0b0f1e' },
  agent: { lijf: 'lijf_agent', arm: 'arm_effen', kleur: '#1c4fb8', kaal: 1, huid: '#f0b088', snor: 'walrus', haar: '#4a2c1a', hoed: 'h_politie', broek: '#101a34', schoen: '#0b0f1e' }
};
const buig = {};   // geometrie met gewichten voor de elleboog en de knie
function buigbaar(naam, L) {
  if (buig[naam]) return buig[naam]; const g = geo(naam).clone(), p = g.attributes.position, n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { let w = klem((-p.getY(i) - L / 2) / .26 + .5); w = w * w * (3 - 2 * w); si[i * 4 + 1] = 1; sw[i * 4] = 1 - w; sw[i * 4 + 1] = w; }
  g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); return buig[naam] = g;
}
const _d = V3(), _p = V3(), _e = V3(), _z = V3(), _x = V3(), _y = V3(), _m = new T.Matrix4();
class Slang {
  constructor(naam, L, mat, ouder, kant) {
    this.L = L; this.g = new T.Group(); this.g.scale.x = kant; ouder.add(this.g); this.a = new T.Bone(); this.b = new T.Bone(); this.a.add(this.b); this.b.position.y = -L / 2;
    const m = this.m = new T.SkinnedMesh(buigbaar(naam, L), mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.add(this.a); m.updateMatrixWorld(true); m.bind(new T.Skeleton([this.a, this.b])); this.g.add(m);
    this.rek = new T.Group(); this.rek.position.y = -L / 2; this.b.add(this.rek); this.eind = new T.Group(); this.rek.add(this.eind);   // rek maakt het uitrekken van de arm ongedaan, zodat de hand zijn vorm houdt
  }
  /* reik met het uiteinde naar (x,y,z), de elleboog of knie wijst naar de pool */
  naar(x, y, z, px, py, pz) {
    _d.set(x, y, z); let d = _d.length() || .001; _d.divideScalar(d); const k = klem(d / (this.L * .985), 1, 1.45); d = Math.min(d, this.L * k * .985); _p.set(px, py, pz); _p.addScaledVector(_d, -_p.dot(_d)).normalize();
    const c = klem(d / (this.L * k), 0, 1), s = Math.sqrt(1 - c * c); _e.copy(_d).multiplyScalar(c).addScaledVector(_p, s); _z.copy(_d).multiplyScalar(s).addScaledVector(_p, -c); _y.copy(_e).negate(); _x.crossVectors(_y, _z); _m.makeBasis(_x, _y, _z);
    this.a.quaternion.setFromRotationMatrix(_m); this.b.rotation.x = -2 * Math.acos(c); this.a.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k)); this.rek.scale.set(Math.sqrt(k), 1 / k, Math.sqrt(k));
  }
}
/* Een houding is een lijst getallen. Handen: [x naar buiten, y vanaf de grond, z naar voren].
   uL en uR zeggen hoe de hand staat: [waar de vingers heen wijzen x,y,z, waar de palm heen kijkt x,y,z]. Zonder u volgt de hand de arm. */
const BASIS = () => ({
  hL: [.62, .66, .16], hR: [.62, .66, .16], pL: [.9, -.1, -1], pR: [.9, -.1, -1], vL: [.2, 0, 0], vR: [.2, 0, 0], tL: 0, tR: 0, hoog: 0, zak: 0, leun: 0, zij: 0, draai: 0, rx: 0,
  kx: 0, ky: 0, kz: 0, ox: 0, oy: 0, lid: .86, onder: 0, wh: 0, wt: 0, mond: 0, mb: 1, snor: 0, plet: 0, groot: 1
});
const S = Math.sin, C = Math.cos, A = Math.abs, M = Math.max;
/* t = de klok, a = seconden in deze houding, f = eigen verschuiving zodat niet iedereen gelijk beweegt, z = de figuur */
const OP = [0, 1, .15, 0, 0, 1], NAAST = [0, 1, .1, -1, 0, .3], KAART = [.15, .25, 1, 0, 1, -.2], ONDER = [-.55, .12, .8, 0, 1, 0], BOEI = [-.35, .1, 1, -.2, -1, 0];
export const HOUDING = {
  rust: (w, t, a, f) => { w.hL[1] += .02 * S(t * 1.8 + f); w.hR[1] += .02 * S(t * 1.8 + f + 1); w.leun = .015 * S(t * 1.3 + f); w.ky = .22 * S(t * .5 + f); w.kx = .03 * S(t * .9 + f); w.ox = .7 * Math.round(S(t * .37 + f * 2)); w.hoog = .012 * S(t * 1.8 + f); },
  praat: (w, t, a, f) => { const q = t * 5.5 + f; w.hR = [.42 + .1 * S(q * .7), .95 + .12 * S(q), .5]; w.hL = [.5, .8 + .08 * S(q * .8 + 2), .42]; w.mond = .35 + .55 * A(S(q * 1.7)); w.kx = .06 * S(q); w.kz = .07 * S(q * .5); w.snor = .12 * S(q * 1.7); w.wh = .05; w.leun = .06; w.hand = 'open'; w.uL = w.uR = KAART; },
  juich: (w, t, a, f) => { const q = t * 8 + f; w.hL = [.74, 1.72 + .14 * S(q), .16]; w.hR = [.74, 1.72 - .14 * S(q), .16]; w.pL = w.pR = [1, 0, -.3]; w.hoog = .3 * A(S(q * .5)); w.zak = .1 * A(C(q * .5)); w.mond = 1; w.onder = .8; w.wh = .1; w.kx = -.14; w.snor = .3 * S(q); w.hand = 'open'; w.uL = w.uR = OP; w.spring = 1; w.snel = 16; },
  dans: (w, t, a, f) => { const q = t * 6.6 + f * .2, b = S(q); w.hL = [.62, 1.1 + .4 * b, .42]; w.hR = [.62, 1.1 - .4 * b, .42]; w.pL = w.pR = [1, -.4, -.2]; w.zij = .16 * S(q * .5); w.draai = .3 * S(q * .5); w.hoog = .1 * A(b); w.zak = .08; w.kz = -.14 * S(q * .5); w.mond = .7; w.onder = .9; w.snor = .25 * S(q * 2); w.vL = [.2, M(0, .16 * S(q * .5)), .02]; w.vR = [.2, M(0, -.16 * S(q * .5)), .02]; w.snel = 16; },
  ren: (w, t, a, f, z) => { const q = t * (z.tempo || 13) + f, b = S(q), c = C(q); w.vL = [.17, M(0, c) * .34, .46 * b]; w.vR = [.17, M(0, -c) * .34, -.46 * b]; w.tL = .6 * -b; w.tR = .6 * b; w.hL = [.5, .98 - .1 * b, .1 - .5 * b]; w.hR = [.5, .98 + .1 * b, .1 + .5 * b]; w.pL = w.pR = [.7, -.6, -1]; w.leun = .24; w.kx = -.16; w.hoog = .13 * A(c); w.draai = .16 * b; w.mond = .5; w.wh = .07; w.snor = .28 * S(q * 2); w.snel = 26; },
  sluip: (w, t, a, f) => { const q = t * 4.2 + f, b = S(q), c = C(q); w.vL = [.2, M(0, c) * .36, .4 * b]; w.vR = [.2, M(0, -c) * .36, -.4 * b]; w.tL = -.35 * M(0, c); w.tR = -.35 * M(0, -c); w.hL = [.5, .98 + .1 * b, .3 + .12 * b]; w.hR = [.5, .98 - .1 * b, .3 - .12 * b]; w.pL = w.pR = [1, -.5, -.6]; w.leun = .26; w.zak = .16; w.kx = -.2; w.ky = .5 * S(t * 1.6); w.ox = S(t * 1.6) * .9; w.lid = .62; w.wt = -.12; w.snor = .1 * b; w.snel = 12; },
  /* de vinger voor de snor, net als in het logo */
  sst: (w, t, a, f) => { w.hR = [.03, 1.46 + .012 * S(t * 3), .9]; w.pR = [1, -.7, -.1]; w.uR = [0, 1, -.06, -1, 0, 0]; w.handR = 'wijs'; w.hL = [.52, .72, .2]; w.lid = .5; w.onder = .25; w.ox = klem(1.6 * S(t * 1.5 + f), -1, 1); w.wt = .16 * S(t * 1.5 + f); w.leun = .06; w.kz = .06 * S(t * .8); w.ky = .1; w.snel = 11; },
  bel: (w, t, a, f) => { w.hL = [.68, 1.6, .9]; w.pL = [1, -.7, .1]; w.uL = [.05, 1, .1, -1, 0, .1]; w.hR = [.34, 1.55, .84]; w.pR = [1, -.6, 0]; w.uR = [-.9, .35, .15, .1, 0, -1]; w.handR = 'open'; w.lid = .55; w.ox = klem(1.5 * S(t * 1.9 + f), -1, 1); w.kz = -.14; w.ky = .16 * S(t * 1.1); w.mond = .3 * A(S(t * 9)); w.mb = .6; w.leun = .1; w.wt = .14; w.zak = .04; },
  kijkom: (w, t, a, f) => { const q = S(t * 1.5 + f); w.ky = .75 * klem(q * 1.6, -1, 1); w.ox = klem(q * 2, -1, 1); w.lid = .6; w.wt = .08; w.leun = .05; w.snor = .08 * S(t * 7); },
  wijs: (w, t, a, f, z) => { const b = 1 - Math.exp(-a * 9), h = z.doelhoek || 0; w.hR = [.42 - .2 * h, 1.12, .28 + .55 * b]; w.pR = [1, -.5, -.3]; w.handR = 'wijs'; w.hL = [.52, .86, -.12]; w.leun = .16; w.draai = h * .5; w.ky = h * .6; w.mond = .9 * (a < 1.4 ? 1 : A(S(t * 7))); w.wt = -.22; w.wh = -.02; w.snor = .12 * S(t * 14); w.snel = 18; },
  denk: (w, t, a, f) => { w.hR = [.12, 1.2, .72]; w.pR = [.8, -.8, 0]; w.uR = [-.15, 1, .1, -.3, 0, -1]; w.handR = 'wijs'; w.hL = [.1, .86, .5]; w.pL = [1, -.3, -.2]; w.lid = .68; w.oy = .7; w.ox = .5 * S(t * .7 + f); w.kz = .12; w.kx = -.05; w.wt = .1; w.snor = .1 * S(t * 3); },
  speur: (w, t, a, f) => { const q = S(t * 1.1 + f); w.hR = [.2, 1.6 + .02 * S(t * 2), .82]; w.pR = [1, -.8, -.2]; w.uR = [0, .1, 1, -1, 0, 0]; w.groot = 1.32; w.hL = [.5, .8, -.1]; w.leun = .2; w.kx = .04; w.ky = -.3 * q; w.ox = -.7 * q; w.oy = -.25; w.lid = .62; w.wt = -.1; w.wh = .03; w.snor = .08 * S(t * 5); },
  hamer: (w, t, a, f) => { const q = (t * .8 + f) % 1, b = q < .55 ? Math.min(1, q * 2.4) : Math.max(0, 1 - (q - .55) * 14); w.hR = [.5, 1.02 + .5 * b, .5 - .12 * b]; w.pR = [1, -.5, -.3]; w.uR = [0, -.75 + 1.35 * b, .65 + .1 * b, -1, 0, 0]; w.hL = [.46, .78, .36]; w.leun = .14 * (1 - b) - .05; w.mond = b < .3 ? .7 : .1; w.wt = -.16; w.snor = .1 * (1 - b); w.snel = 22; },
  schrik: (w, t, a, f) => { w.hL = [.8, 1.36 + .03 * S(t * 34), .3]; w.hR = [.8, 1.36 - .03 * S(t * 34), .3]; w.pL = w.pR = [1, -.4, 0]; w.hand = 'open'; w.uL = w.uR = NAAST; w.mond = 1.35; w.mb = .8; w.wh = .15; w.wt = .2; w.leun = -.16; w.snor = .5; w.lid = 1.25; w.hoog = .24 * M(0, S(Math.min(a * 9, 3.14))); w.snel = 22; },
  boos: (w, t, a, f) => { w.hL = [.5, .8, .2]; w.hR = [.56, 1.3 + .1 * S(t * 17), .46]; w.pL = w.pR = [1, -.3, -.4]; w.mond = .8 * A(S(t * 8)); w.wt = -.3; w.wh = -.05; w.leun = .14; w.lid = .72; w.snor = -.2; w.kz = .04 * S(t * 17); w.snel = 14; },
  sip: (w, t, a, f) => { w.hL = [.42, .58, .16]; w.hR = [.42, .58, .16]; w.leun = .15; w.kx = .3; w.oy = -.7; w.lid = .6; w.wt = .3; w.snor = -.45; w.zak = .04; w.hoog = .01 * S(t * 1.5); },
  slaap: (w, t, a, f) => { const q = S(t * 1.5 + f); w.hL = [.46, .62, .2]; w.hR = [.46, .62, .2]; w.kx = .28 + .06 * q; w.kz = .22 * (f % 2 > 1 ? 1 : -1); w.lid = -.45; w.onder = 0; w.leun = .08 + .03 * q; w.mond = .22 + .16 * q; w.mb = .55; w.snor = .16 * q; w.plet = .02 * q; w.snel = 5; },
  tel: (w, t, a, f) => { const q = t * 9 + f; w.hL = [.2, .98, .62]; w.hR = [.1 + .14 * M(0, S(q)), 1.02 + .08 * M(0, S(q)), .66]; w.pL = w.pR = [1, -.5, -.2]; w.oy = -.6; w.kx = .16; w.onder = .75; w.mond = .3; w.snor = .1 * S(q); },
  /* zit = 1 kan bij elke houding: dan zit het figuur op een krat */
  zwaai: (w, t, a, f) => { const q = S(t * 7); w.hR = [.72 + .1 * q, 1.62, .3]; w.pR = [1, -.6, 0]; w.uR = [.35 * q, 1, .1, 0, 0, 1]; w.handR = 'open'; w.kx = .06; w.wt = .28; w.lid = .7; w.snor = -.3; w.mond = .2; w.mb = .6; },
  geeuw: (w, t, a, f) => { const u = Math.min(1, a / 1.1), z = a > 2 ? M(0, 1 - (a - 2) * 2) : u; w.hL = [.62 + .1 * z, .66 + 1.15 * z, .16]; w.hR = [.62 + .1 * z, .66 + 1.15 * z, .16]; w.pL = w.pR = [1, .2, -.4]; w.leun = -.14 * z; w.kx = -.2 * z; w.mond = 1.25 * z; w.mb = .8; w.lid = -.45 + 1.3 * klem((a - 1.6) / .7); w.snor = .35 * z; w.snel = 7; },
  boei: (w, t, a, f) => { w.hL = [.12, .84, .56]; w.hR = [.12, .84, .56]; w.pL = w.pR = [1, -.4, -.2]; w.uL = w.uR = BOEI; w.kx = .2; w.lid = .62; w.wt = .3; w.snor = -.4; w.oy = -.3; w.leun = .06; w.ky = .14 * S(t * .9); },
  stang: (w, t, a, f) => { w.hL = [.42, 1.2, .8]; w.hR = [.42, 1.2, .8]; w.pL = w.pR = [1, -.5, -.2]; w.uL = w.uR = [-.3, .3, 1, -1, 0, 0]; w.kx = .1; w.lid = .68; w.wt = .3; w.snor = -.42; w.leun = .1; w.oy = -.2; w.ky = .2 * S(t * .7); w.mond = .12; },
  kaart: (w, t, a, f) => { w.hL = [.22, 1.12, .66]; w.hR = [.22, 1.12, .66]; w.pL = w.pR = [1, -.5, -.2]; w.uL = w.uR = [-.2, .75, .6, -1, 0, 0]; w.hand = 'houd'; w.kx = .14; w.oy = -.55; w.ox = .5 * S(t * 3 + f); w.lid = .75; w.snor = .05 * S(t * 5 + f); },
  typ: (w, t, a, f) => { w.hL = [.2, .98 + .035 * S(t * 23), .7]; w.hR = [.2, .98 + .035 * S(t * 19 + 2), .7]; w.pL = w.pR = [1, -.4, -.3]; w.uL = w.uR = [-.1, -.35, 1, 0, -1, -.3]; w.hand = 'open'; w.kx = .2; w.oy = -.6; w.ox = .6 * S(t * 5); w.lid = .66; w.wt = -.12; w.snor = .06 * S(t * 11); },
  klop: (w, t, a, f) => { const q = A(S(a * Math.PI / .8)); w.hR = [.2, .92 + .5 * q, .72]; w.pR = [1, -.6, -.2]; w.uR = [-.1, .1, 1, -1, 0, 0]; w.hL = [.24, .86, .6]; w.uL = [-.7, 0, .6, 0, 1, 0]; w.handL = 'open'; w.wt = -.2; w.leun = .1; w.kx = .06 - .1 * q; w.snel = 24; }
};
export class Figuur {
  constructor(o = {}) {
    this.o = o = { lijf: 'lijf_boef', arm: 'arm_streep', broek: '#3a4d80', schoen: '#ffffff', huid: '#f2b48c', snor: 'logo', haar: '#0c1c40', kleur: '#ff6a1a', ...o };
    const matVerf = this.basisverf = o.los ? verf() : gedeeld;
    const g = this.g = new T.Group(), stof = this.stof = verf({ trui: o.kleur, huid: o.huid }), haar = this.haar = verf({ trui: o.haar, huid: o.huid }), wk = o.wenkkleur ? verf({ trui: o.wenkkleur }) : haar, broek = verf({ trui: o.broek }), schoen = verf({ trui: o.schoen }), hoed = o.hoedkleur ? verf({ trui: o.hoedkleur }) : stof, d = this.d = {};
    const romp = this.romp = new T.Group(); romp.position.y = H; g.add(romp); d.lijf = deel(o.lijf, romp, stof); d.lijf.position.y = 0; const kop = this.kop = new T.Group(); kop.position.y = MAAT.nek; romp.add(kop);
    d.hoofd = deel(o.kaal ? 'hoofd_kaal' : 'hoofd_muts', kop, stof); d.neus = deel('neus', kop, stof); d.mond = deel('mond', kop, matVerf); this.mond0 = d.mond.position.clone();
    const [ex, ey, ez] = MAAT.oog; this.ogen = [1, -1].map(s => { const q = new T.Group(); q.position.set(ex * s, ey, ez); q.rotation.y = .12 * s; kop.add(q); deel('oog', q, matVerf, false); const pu = deel('pupil', q, matVerf, false), lid = deel('lid', q, stof, false), on = deel('lid', q, stof, false); on.scale.y = -1; return { q, pu, lid, on, s }; });
    this.wenk = [1, -1].map(s => { const q = new T.Group(); q.position.set(.2 * s, .945, .5); q.scale.x = s; q.rotation.y = .28 * s; kop.add(q); const m = deel('wenk', q, wk); m.position.set(0, 0, 0); return q; });
    this.snor = new T.Group(); this.snor.position.fromArray(info('snor_' + o.snor).p); kop.add(this.snor); this.sn = [1, -1].map(s => { const q = new T.Group(); q.scale.x = s; const m = deel('snor_' + o.snor, q, haar); m.position.set(0, 0, 0); this.snor.add(q); return q; });
    if (o.hoed) d.hoed = deel(/_/.test(o.hoed) ? o.hoed : 'h_' + o.hoed, kop, hoed); if (o.bril) d.bril = deel(o.bril, kop, matVerf); if (o.pleister) { d.pleister = deel('pleister', this.snor, matVerf); d.pleister.position.set(0, 0, 0); }
    this.arm = {}; this.been = {}; this.hand = {};
    for (const [k, s] of [['L', 1], ['R', -1]]) {
      const a = this.arm[k] = new Slang(o.arm, MAAT.arm, stof, romp, s); a.g.position.set(MAAT.schouder[0] * s, MAAT.schouder[1], 0); this.hand[k] = {}; for (const h of ['vuist', 'open', 'wijs', 'houd', 'schaar']) { const m = deel('hand_' + h, a.eind, matVerf); m.position.set(0, 0, 0); m.visible = false; this.hand[k][h] = m; }
      const b = this.been[k] = new Slang('been', MAAT.been, broek, g, s); const sch = deel('schoen', b.eind, schoen); sch.position.set(0, 0, 0); b.voet = sch;
    }
    this.stoffen = [stof, haar, wk, broek, schoen, hoed, matVerf];
    this.fase = rnd(6.28); this.knip = rnd(1, 4); this.n = BASIS(); this.zit = 0; this.kijk = null; this.doe('rust');
  }
  doe(wat, o) { if (this.wat !== wat) { this.wat = wat; this.t0 = tijd.nu; } Object.assign(this, o); return this; }
  /* alles boven deze hoogte is weggegumd */
  wis(y) { for (const m of this.stoffen) m.u.wis.value = y; }
  zet(x, y, z, ry) { this.g.position.set(x, y, z); if (ry !== undefined) this.g.rotation.y = ry; return this; }
  /* iets vasthouden: ding aan de rechter- (R) of linkerhand (L) */
  pak(ding, k = 'R', x = 0, y = -.17, z = .02) { ding.position.set(x, y, z); this.arm[k].eind.add(ding); return ding; }
  /* buit voor de buik: 'stapel', 'goudberg' of 'zak' */
  buit(soort) { if (this.last) this.last.removeFromParent(); this.draag = !!soort; if (!soort) return this.last = null; const m = this.last = deel(soort, this.romp); if (soort === 'zak') { m.position.set(0, .2, .72); m.scale.setScalar(.74); m.rotation.x = .1; } else { m.position.set(0, .3, .7); m.scale.setScalar(soort === 'stapel' ? 1.05 : .8); } return m; }
  /* een zak geld op de rug */
  rugzak() { const z = deel('zak', this.romp); z.position.set(0, -.02, -.72); z.scale.setScalar(.95); z.rotation.x = -.1; return z; }
  /* hamer, loep of telefoon goed in de hand: draagt('hamer') */
  draagt(naam, k = 'R') {
    const d = deel(naam, this.g); this.pak(d, k); if (naam === 'telefoon') { d.position.set(-.06, -.24, .1); d.rotation.y = -Math.PI / 2 + .95; d.scale.setScalar(1.9); } else { d.rotation.x = Math.PI / 2; d.position.set(-.03, -.2, naam === 'hamer' ? .56 : .42); if (naam === 'hamer') d.scale.setScalar(.8); }
    if (naam === 'loep') { const g = new T.Mesh(new T.CircleGeometry(.19, 32), new T.MeshBasicMaterial({ color: '#cfe8ff', transparent: true, opacity: .22, side: T.DoubleSide, depthWrite: false })); d.add(g); }
    return d;
  }
  update(dt) {
    const t = tijd.nu, a = t - this.t0, w = BASIS(), n = this.n; HOUDING[this.wat](w, t, a, this.fase, this); if (this.draag) { const q = .02 * S(t * 9 + this.fase); w.hL = [.27, .84 + q, .6]; w.hR = [.27, .84 + q, .6]; w.pL = w.pR = [1, -.5, -.5]; w.uL = w.uR = ONDER; w.handL = w.handR = 'open'; } if (this.extra) this.extra(w, t, a);
    if (this.kijk) { const [x, y] = this.kijk; w.ky += x * .55; w.kx -= y * .3; w.ox = klem(x); w.oy = klem(y, -1, 1); }
    const k = this.vers ? 1 : 1 - Math.exp(-(w.snel || 10) * dt); this.vers = 0;
    for (const q in n) { if (Array.isArray(n[q])) for (let i = 0; i < 3; i++) n[q][i] = lerp(n[q][i], w[q][i], k); else n[q] = lerp(n[q], w[q], q === 'ox' || q === 'lid' ? 1 - Math.exp(-22 * dt) : k); }
    if ((this.knip -= dt) < -.13) this.knip = rnd(1.6, 5); const dichtOog = this.knip < 0 && this.wat !== 'schrik';
    const R = this.romp, zit = this.zit, y0 = H + n.hoog - n.zak - zit * .12; R.position.set(0, y0, -.02); R.rotation.set(n.leun + n.rx, n.draai, n.zij, 'YXZ'); const pl = 1 + .01 * S(t * 2.4 + this.fase) + n.plet; R.scale.set(1 / Math.sqrt(pl), pl, 1 / Math.sqrt(pl));
    this.kop.rotation.set(n.kx - n.leun * .5, n.ky, n.kz, 'YXZ');
    for (const [q, s] of [['L', 1], ['R', -1]]) {
      const h = n['h' + q], p = n['p' + q], A_ = this.arm[q]; A_.naar(h[0] - MAAT.schouder[0], h[1] - H - MAAT.schouder[1], h[2], ...p); this.pols(A_, w['u' + q], k);
      const vorm = w['hand' + q] || w.hand || 'vuist'; for (const v in this.hand[q]) this.hand[q][v].visible = v === vorm;
      const v = n['v' + q], B = this.been[q], sp = w.spring ? n.hoog : 0; B.g.position.set(.19 * s, y0 + .02, -.02); let vy = v[1] + sp * .85 + .135, vz = v[2];
      if (zit) { vy = lerp(vy, .135, zit); vz = lerp(vz, .5, zit); } B.naar(v[0] - .19, vy - (y0 + .02), vz + .02, .12, .1, 1); B.eind.quaternion.copy(B.a.quaternion).multiply(_q.setFromAxisAngle(_as, B.b.rotation.x)).invert().multiply(_q.setFromAxisAngle(_as, n['t' + q]));
    }
    for (const o of this.ogen) {
      const lx = klem(n.ox, -1.1, 1.1) * .085, ly = klem(n.oy, -1, 1) * .07, q = 1 - (lx / .178) ** 2 - (ly / .205) ** 2; o.pu.position.set(lx, ly - .005, .19 * Math.sqrt(M(.1, q)) - .006); o.pu.rotation.set(-ly * 4.4, lx * 5, 0); const l = dichtOog ? -.5 : n.lid; o.lid.rotation.x = l > .5 ? -(l - .5) * 2.1 : (.5 - l) * .95; o.on.rotation.x = lerp(1.15, .12, dichtOog ? .75 : this.wat === 'slaap' ? .8 : klem(n.onder)); o.lid.rotation.z = -o.s * n.wt * 1.1 * klem(1.6 - l);
    }
    this.ogen[1].q.scale.setScalar(n.groot);
    this.wenk.forEach((q, i) => { q.position.y = .945 + n.wh * (this.o.hoed ? .3 : 1) + (n.lid - 1) * .07; q.rotation.z = (i ? -1 : 1) * -n.wt * 1.4; });
    const sc = M(.001, n.mond); this.d.mond.scale.set(sc * n.mb * .9 + .1 * (sc > .05), sc, 1); this.d.mond.visible = sc > .05;
    this.sn.forEach(q => { q.rotation.z = n.snor * .55 * q.scale.x; q.rotation.x = 0; }); this.snor.position.y = info('snor_' + this.o.snor).p[1] + .02 * n.mond;
    if (this.d.hoed && this.wat === 'schrik') this.d.hoed.position.y = .28 * M(0, S(Math.min(a * 7, 3.14))); else if (this.d.hoed) this.d.hoed.position.y = M(0, n.hoog) * .12;
  }
  pols(A_, u, k) {   // zet de hand in de gevraagde stand, of rustig in het verlengde van de arm
    if (u) { _y.set(-u[0], -u[1], -u[2]).normalize(); _x.set(-u[3], -u[4], -u[5]); _x.addScaledVector(_y, -_x.dot(_y)).normalize(); _z.crossVectors(_x, _y); _r.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); _q.copy(A_.a.quaternion).multiply(_q2.setFromAxisAngle(_as, A_.b.rotation.x)).invert().multiply(_r); } else _q.identity();
    A_.eind.quaternion.slerp(_q, k);
  }
}
const _q = new T.Quaternion(), _q2 = new T.Quaternion(), _r = new T.Quaternion(), _as = V3(1, 0, 0);
