// Boten en piraten: opbouw, bewegen, raken, stukgaan, zinken.
import * as T from './three.js?v=44';
import { V3, deel, info, golf, tijd, klem, lerp, zacht, uitrol, rnd, geo, matVerf } from './wereld.js?v=44';

const DRAAI = -.8;
const DELEN = ['romp', 'plankA', 'plankB', 'reling', 'ton', 'dak', 'zeil', 'mast', 'nest', 'vlag', 'voet', 'vork', 'mand'];
export const SLOOP = ['vlag', 'ton', 'reling', 'plankA', 'nest', 'plankB', 'dak', 'zeil', 'mast'];     // in deze volgorde gaat de boot stuk
export const KLEUR = { k: ['#e0352b', '#ffeccb', '#ffc53a', '#a9683a'], b: ['#ffc01f', '#1fa59a', '#f2791d', '#a9683a'] };

export class Piraat {
  constructor(n) {
    this.n = n; const g = this.g = new T.Group(), d = this.d = {}; this.i = info(`p${n}_info`);
    this.lijf = new T.Group(); g.add(this.lijf); d.lijf = deel(`p${n}_lijf`, this.lijf);
    const kop = this.kop = new T.Group(), kp = info(`p${n}_hoofd`).p; kop.position.fromArray(kp); this.lijf.add(kop); this.kop0 = kop.position.y;
    for (const k of ['hoofd', 'ogen', 'brauw', 'mond', 'hoed', 'snorL', 'snorR']) { d[k] = deel(`p${n}_${k}`, kop); d[k].position.sub(kop.position); d[k].b = d[k].position.clone(); }
    for (const k of ['armL', 'armR']) { d[k] = deel(`p${n}_${k}`, this.lijf); }
    d.mond.scale.setScalar(.001); this.fase = rnd(9); this.knip = rnd(1, 4); this.doe('rust'); this.nu = { aL: 0, aR: 0, zL: .08, zR: .08, buk: 0, kx: 0, ky: 0, mond: 0, wen: 0, hoog: 0 }; this.t = 0;
  }
  doe(wat, duur = 0) { this.wat = wat; this.t0 = tijd.nu; this.duur = duur; }
  update(dt) {
    const t = tijd.nu, a = t - this.t0, n = this.nu, f = this.fase; if (this.duur && a > this.duur) this.doe('rust');
    const w = { aL: .12 + .05 * Math.sin(t * 1.7 + f), aR: .12 + .05 * Math.sin(t * 1.7 + f + 1), zL: .1, zR: .1, buk: .02 * Math.sin(t * 1.4 + f), kx: .03 * Math.sin(t * .9 + f), ky: .1 * Math.sin(t * .55 + f), mond: 0, wen: 0, hoog: 0, snor: .02 * Math.sin(t * 2 + f), wenk: 0 };
    let snel = 9;
    switch (this.wat) {
      case 'richt': w.aR = 1.57 + (this.hoek || 45) * .0175; w.aL = .5; w.buk = .04; w.kx = -.1; w.wenk = .05; snel = 14; break;
      case 'kracht': case 'trek': { const q = this.trek || 0, b = q > .55 ? .03 * Math.sin(t * 38) : 0; w.aL = w.aR = lerp(2.15, 1.45, q) + b; w.zL = w.zR = -.12; w.buk = -.34 * q + b; w.wenk = -.09 * q; w.mond = q > .6 ? .5 : 0; w.kx = .04; w.snor = .25 * q + b * 4; snel = 16; break; }
      case 'vuur': w.aL = w.aR = .6; w.buk = -.22; w.mond = 1; w.wenk = .1; w.hoog = .12 * Math.max(0, Math.sin(a * 12)); snel = 18; break;
      case 'juich': w.aL = 2.75 + .3 * Math.sin(t * 13 + f); w.aR = 2.75 - .3 * Math.sin(t * 13 + f); w.zL = w.zR = .35; w.mond = .9; w.wenk = .12; w.hoog = .42 * Math.abs(Math.sin(t * 6.5 + f)); w.kx = -.12; w.snor = .28 * Math.sin(t * 13); snel = 14; break;
      case 'schrik': w.aL = w.aR = 2.5 + .12 * Math.sin(t * 34); w.zL = w.zR = .6; w.mond = 1.25; w.wenk = .16; w.buk = -.16; w.hoog = .25 * Math.max(0, Math.sin(Math.min(a * 9, Math.PI))); w.snor = .5; snel = 20; break;
      case 'bah': w.aL = w.aR = .0; w.buk = .2; w.kx = .28; w.snor = -.45; w.wenk = -.04; break;
      case 'kijk': w.aR = 2.0; w.zR = -.55; w.buk = .12; w.ky = .12 * Math.sin(t * 1.5); break;
      case 'twirl': w.aR = 2.05 + .13 * Math.sin(t * 9); w.zR = -.42 + .1 * Math.cos(t * 9); w.ky = .1; w.kx = -.12; w.snor = .3 * Math.sin(t * 9); w.wenk = .1 * Math.max(0, Math.sin(t * 3)); w.buk = -.06; break;
      case 'borstel': w.aR = 2.0 + .06 * Math.sin(t * 20); w.zR = -.45 + .26 * Math.sin(t * 10); w.snor = .2 * Math.sin(t * 20); w.kx = -.06; break;
      case 'dans': { const b = t * 7 + (this.n % 2) * .4; w.aL = 1.4 + 1.2 * Math.sin(b); w.aR = 1.4 - 1.2 * Math.sin(b); w.zL = w.zR = .5; w.hoog = .3 * Math.abs(Math.sin(b)); w.wen = -.3 + .45 * Math.sin(b * .5); w.mond = .6; w.snor = .3 * Math.sin(b * 2); w.ky = .3 * Math.sin(b * .5); snel = 14; break; }
      case 'boos': w.aL = .9; w.aR = 2.2 + .35 * Math.sin(t * 16); w.zR = .3; w.mond = .8; w.wenk = -.09; w.buk = .14; break;
      case 'drijf': w.aL = 2.4 + .4 * Math.sin(t * 3 + f); w.aR = 2.4 - .4 * Math.sin(t * 3 + f); w.zL = w.zR = .8; w.snor = -.35; w.kx = -.1; w.mond = .3; break;
    }
    const k = 1 - Math.exp(-snel * dt); for (const q in w) n[q] = lerp(n[q] ?? 0, w[q], k);
    const d = this.d; d.armL.rotation.set(n.zL * 1, 0, n.aL); d.armR.rotation.set(-n.zR * 1, 0, n.aR); this.lijf.rotation.set(n.wen, 0, -n.buk); this.lijf.position.y = n.hoog;
    const pl = 1 + .012 * Math.sin(t * 2.6 + f) + Math.min(.12, n.hoog * .2); this.lijf.scale.set(1 / Math.sqrt(pl), pl, 1 / Math.sqrt(pl));
    this.kop.rotation.set(0, n.ky + (this.kijkY || 0), -n.kx); d.mond.scale.setScalar(Math.max(.001, n.mond)); d.brauw.position.y = d.brauw.b.y + n.wenk;
    d.snorL.rotation.x = -n.snor; d.snorR.rotation.x = n.snor; d.hoed.position.y = d.hoed.b.y + Math.max(0, n.hoog * .35) + (this.wat === 'schrik' ? .28 * Math.max(0, Math.sin(Math.min(a * 7, Math.PI))) : 0);
    if ((this.knip -= dt) < 0) this.knip = rnd(1.6, 5); d.ogen.scale.y = this.knip < .13 ? .12 : 1 + Math.max(0, n.wenk) * 1.2;
  }
}

export class Boot {
  constructor(w, tag, kant, i) {
    this.w = w; this.tag = tag; this.kant = kant; this.nr = i; this.i = info(tag + '_info'); this.g = new T.Group(); this.in = new T.Group(); this.g.add(this.in); this.d = {}; w.scene.add(this.g);
    for (const k of DELEN) { this.d[k] = deel(`${tag}_${k}`, this.in); this.d[k].thuis = this.d[k].position.clone(); }
    this.in.scale.x = kant; this.x = this.x0 = -kant * 9.6; this.z = 0; this.draai = 0; this.hel = 0; this.diep = 0; this.zink = 0;
    this.man = [new Piraat(tag === 'k' ? 0 : 2), new Piraat(tag === 'k' ? 1 : 3)];
    this.man.forEach((m, j) => { m.plek = V3([1.02, -.42][j], this.i.dek + .05, [.42, .78][j]); m.doel = m.plek.clone(); m.g.position.copy(m.plek); m.g.scale.setScalar(1.02); m.g.rotation.y = DRAAI; this.in.add(m.g); });
    this.hoek = 50; this.trek = this.rek = 0; this.los0 = -9; this.kracht0 = 0; this.maakKatapult(); this.oudeNamen(); this.terug = 0; this.los = []; this.noten = []; this.maakNoten(); this.heel();
  }
  maakNoten() { for (let i = 0; i < 16; i++) { const n = new T.Mesh(geo('noot'), matVerf); n.scale.setScalar(.56); n.castShadow = true; n.receiveShadow = true; const r = i < 6 ? 0 : i < 11 ? 1 : 2, q = i < 6 ? i : i < 11 ? i - 6 : i - 11, a = q * [1.05, 1.26, 1.26][r] + r * .5, rr = [.27, .19, .1][r]; n.plek = V3(this.d.mand.thuis.x + Math.cos(a) * rr, this.d.mand.thuis.y + .02 + r * .27, this.d.mand.thuis.z + Math.sin(a) * rr); n.position.copy(n.plek); n.rotation.set(rnd(6), rnd(6), rnd(6)); this.in.add(n); this.noten.push(n); } }
  /* het elastiek, het zakje en de noot die erin ligt */
  maakKatapult() {
    const m = new T.MeshStandardMaterial({ color: this.tag === 'k' ? '#fff1d2' : '#2f3547', roughness: .5 }), g = new T.CylinderGeometry(1, 1, 1, 10); this.elas = [0, 1].map(() => { const e = new T.Mesh(g, m); e.castShadow = true; this.in.add(e); return e; });
    this.zak = deel(this.tag === 'k' ? 'zakK' : 'zakB', this.in); this.lading = new T.Mesh(geo('noot'), matVerf); this.lading.scale.setScalar(.72); this.lading.castShadow = true; this.lading.visible = false; this.in.add(this.lading); this._o = V3(0, 1, 0); this._d = V3();
  }
  leun() { return (this.hoek - 50) * .0055; }
  midden() { const l = this.leun(); return V3(this.i.kx - Math.sin(l) * 1.96, this.i.vz + Math.cos(l) * 1.96, 0); }
  katapult(dt) {
    const l = this.leun(), a = this.hoek * Math.PI / 180, u = tijd.nu - this.los0; this.rek = lerp(this.rek, this.trek, 1 - Math.exp(-16 * dt)); this.d.vork.rotation.z = l + this.rek * .1 + (u < 1 ? .16 * Math.sin(u * 24) * Math.exp(-u * 5) : 0);
    const af = u < 1.2 ? .2 + 1.7 * this.kracht0 * Math.cos(u * 26) * Math.exp(-u * 5.5) * (u > .02 ? 1 : 1) * (u < .06 ? 1 : .5) : .2 + 1.7 * this.rek, M = this.midden(), p = this.pz = V3(M.x - Math.cos(a) * af, M.y - Math.sin(a) * af, 0);
    this.zak.position.copy(p); this.zak.rotation.z = a; this.lading.position.set(p.x + Math.cos(a) * .12, p.y + Math.sin(a) * .12, 0); this.lading.rotation.set(0, .3, a);
    this.elas.forEach((e, i) => { const k = i ? 1 : -1, x = .29 * k, L = this.d.vork.rotation.z, t = V3(this.i.kx + x * Math.cos(L) - 1.9 * Math.sin(L), this.i.vz + x * Math.sin(L) + 1.9 * Math.cos(L), .5 * k), q = V3(p.x - Math.cos(a) * .02, p.y - Math.sin(a) * .02, .26 * k); this._d.subVectors(q, t); const n = this._d.length(); e.position.addVectors(q, t).multiplyScalar(.5); e.quaternion.setFromUnitVectors(this._o, this._d.normalize()); const r = .062 / Math.sqrt(Math.max(.7, n)); e.scale.set(r, n, r); });
  }
  /* het kanon is nu een katapult: d.kanon of d.affuit verbergen verbergt de hele katapult */
  oudeNamen() { const b = this; for (const k of ['kanon', 'affuit']) this.d[k] = Object.defineProperty(new T.Group(), 'visible', { configurable: true, get: () => b.d.vork.visible, set(v) { for (const o of [b.d.voet, b.d.vork, b.zak, ...b.elas]) o.visible = v; } }); }
  laad(a) { this.lading.visible = a; }
  laatlos() { this.kracht0 = this.rek; this.los0 = tijd.nu; this.trek = this.rek = 0; this.laad(false); this.terug = .6; }
  /* wie richt staat achter, wie trekt staat bij het elastiek; null = gewoon op dek */
  rollen(richt) { this.richter = richt; if (richt === null) this.man.forEach((m, j) => m.doel.set([1.02, -.42][j], m.doel.y, [.42, .78][j])); }
  toonNoten(n) { this.noten.forEach((m, i) => m.visible = i < n); }
  heel() { if (this.d.kanon) this.d.kanon.visible = true; for (const k of DELEN) { const d = this.d[k]; d.visible = true; d.position.copy(d.thuis); d.rotation.set(0, 0, 0); if (d.parent !== this.in) this.in.add(d); } this.los.forEach(l => { this.w.scene.remove(l.m); }); this.los = []; this.weg = 0; this.hel = this.diep = this.zink = 0; this.stil = false; this.trek = this.rek = 0; this.los0 = -9; this.hoek = 50; this.laad && this.laad(false); this.rollen(null); this.man.forEach(m => m.plek.copy(m.doel)); this.man.forEach((m, j) => { if (m.band) { m.g.remove(m.band); m.band = null; } this.in.add(m.g); m.vrij = null; m.g.position.copy(m.plek); m.g.rotation.set(0, DRAAI, 0); m.g.scale.setScalar(1.02); m.doe('rust'); }); this.x = this.x0; this.z = 0; this.draai = 0; this.g.visible = true; }
  punt(x, y, z, uit = V3()) { return this.in.localToWorld(uit.set(x, y, z)); }
  kanonPos() { this.g.updateMatrixWorld(true); const m = this.midden(); return this.punt(m.x, m.y, m.z); }
  loop() { const a = this.hoek * Math.PI / 180, p = this.kanonPos(); return { p: p.add(V3(Math.cos(a) * .35 * this.kant, Math.sin(a) * .35, 0)), d: V3(Math.cos(a) * this.kant, Math.sin(a), 0) }; }
  /* Geraakt? p is een punt in de wereld. */
  raakt(p, r = .3) {
    const q = this.in.worldToLocal(p.clone()), i = this.i, d = this.d; if (Math.abs(q.z) > 2.2) return null;
    const inb = (x0, x1, y0, y1) => q.x > x0 - r && q.x < x1 + r && q.y > y0 - r && q.y < y1 + r;
    for (let j = 0; j < 2; j++) { const m = this.man[j]; if (!m.vrij && Math.hypot(q.x - m.plek.x, (q.y - i.dek - 1) * .62) < .5 + r) return 'man' + j; }
    if (inb(-3.6, 3.7, -1, 1.45)) return 'romp'; if (inb(i.hx - i.hb / 2, i.hx + i.hb / 2, 1, 2.75)) return 'hut'; if (inb(1.75, 2.25, 1.2, 3.3)) return 'katapult'; if (inb(3.1, 3.8, 1.2, 2.9)) return 'boeg';
    if (d.mast.visible && inb(i.mx - .12, i.mx + .12, 1, i.mt)) return 'mast'; if (d.nest.visible && inb(i.mx - .5, i.mx + .45, i.mt - .95, i.mt - .3)) return 'nest';
    if (d.zeil.visible && inb(i.zeil[2] + .1, i.zeil[3] - .1, i.zeil[0], i.zeil[1] + .2)) return 'zeil'; return null;
  }
  /* Gooi deel k van de boot af. */
  breek(k, vanaf) {
    const d = this.d[k]; if (!d || !d.visible) return; d.visible = false; this.g.updateMatrixWorld(true); const m = new T.Mesh(d.geometry, matVerf); m.castShadow = true; d.matrixWorld.decompose(m.position, m.quaternion, m.scale); m.scale.x = Math.abs(m.scale.x) * this.kant; this.w.scene.add(m);
    if (this.kant < 0) m.quaternion.copy(this.g.quaternion); const zwaar = k === 'mast' || k === 'zeil';
    this.los.push({ m, vx: rnd(-1.5, 1.5) - this.kant * 1.6, vy: zwaar ? 3.5 : rnd(5, 8), vz: ['mast', 'zeil', 'dak', 'nest'].includes(k) ? rnd(-4.2, -2.6) : rnd(1.6, 3.6), wx: rnd(-3, 3) * (zwaar ? .3 : 1), wy: rnd(-2, 2) * (zwaar ? .3 : 1), wz: rnd(-4, 4) * (zwaar ? .3 : 1), l: 7, nat: 0 });
    const p = d.getWorldPosition(V3()); this.w.splinters(p, KLEUR[this.tag], 12);
  }
  tref(stuk, totaal, p) { const tot = klem(stuk / totaal), n = Math.round(tot * SLOOP.length); while (this.weg < n) this.breek(SLOOP[this.weg++], p); this.duw = { t: tijd.nu, k: 1 }; this.hel = tot * .16; this.diep = tot * .34; }
  van_boord(j) { // piraat valt in het water en zwemt terug
    const m = this.man[j]; if (m.vrij) return; this.g.updateMatrixWorld(true); const p = m.g.getWorldPosition(V3()); m.vrij = { fase: 'val', t: 0, v: V3(-this.kant * (j ? 1.2 : 2.6), 8.5, j ? 7.4 : 5.8), p }; m.doe('schrik'); this.w.scene.add(m.g); m.g.position.copy(p); m.g.scale.set(1.02 * this.kant, 1.02, 1.02);
  }
  zwem(m, j, dt) {
    const v = m.vrij; v.t += dt;
    if (v.fase === 'val') { v.v.y -= 15 * dt; v.p.addScaledVector(v.v, dt); m.g.position.copy(v.p); m.g.rotation.z += dt * 7 * this.kant; if (v.p.y < golf(v.p.x, v.p.z) - .5) { this.w.plons(v.p.x, v.p.z, 1.5); this.bijPlons && this.bijPlons(); v.fase = 'nat'; v.t = 0; m.g.rotation.set(0, -.9 * this.kant, 0); if (!this.zink) m.doe('drijf'); } }
    else if (v.fase === 'nat') { const y = golf(v.p.x, v.p.z); m.g.position.set(v.p.x, y - 1.5 + 1.0 * uitrol(v.t * 1.6) + .06 * Math.sin(v.t * 4), v.p.z); m.g.rotation.x = .08 * Math.sin(v.t * 2.2); if (!this.zink && v.t > 1.5) { v.fase = 'terug'; v.t = 0; v.s = m.g.position.clone(); } if (this.zink) { v.p.z += dt * .25 * Math.max(0, 2 - v.t); v.p.x -= dt * .4 * this.kant * Math.max(0, 2 - v.t) * (j ? 1 : -.6); } }
    else if (v.fase === 'terug') { const u = klem(v.t / .7); this.g.updateMatrixWorld(true); const d = this.punt(m.plek.x, m.plek.y, m.plek.z); m.g.position.lerpVectors(v.s, d, zacht(u)); m.g.position.y += Math.sin(u * Math.PI) * 2.6; m.g.rotation.set(0, lerp(-.9, DRAAI, u) * this.kant, 0); if (u >= 1) { this.in.add(m.g); m.g.position.copy(m.plek); m.g.rotation.set(0, DRAAI, 0); m.g.scale.setScalar(1.02); m.vrij = null; m.doe('bah', 1.6); for (let i = 0; i < 14; i++) this.w.deeltje('nat', { x: d.x, y: d.y + 1, z: d.z, vx: rnd(-3, 3), vy: rnd(1, 4), vz: rnd(-1, 3), r: rnd(.04, .09), l: .8, water: 1 }); } }
  }
  ga_zinken() { this.zink = tijd.nu; this.stil = true; }
  update(dt) {
    const t = tijd.nu, x = this.x, z = this.z, k = this.kant; let y = 0, rz = 0, rx = 0;
    const a = golf(x - 2.6, z), b = golf(x + 2.6, z), c = golf(x, z - 1.2), d = golf(x, z + 1.2); y = (a + b + c + d) / 4 * .85; rz = Math.atan2(b - a, 5.2) * .75; rx = -Math.atan2(d - c, 2.4) * .5;
    if (this.duw) { const u = (t - this.duw.t); if (u > 2.5) this.duw = null; else rz += Math.sin(u * 7) * Math.exp(-u * 2.2) * .16 * k * this.duw.k; }
    if (this.terug > 0) this.terug = Math.max(0, this.terug - dt * 2.4); const st = this.terug * this.terug;
    this.hn = lerp(this.hn || 0, this.hel, 1 - Math.exp(-3 * dt)); this.dn = lerp(this.dn || 0, this.diep, 1 - Math.exp(-3 * dt));
    let zy = 0, zr = 0; if (this.zink) { const u = t - this.zink; zr = zacht(u / 2.6) * .72 + zacht((u - 2.6) / 2.2) * .35; zy = -zacht((u - .6) / 4.4) * 8.4;
      if (u < 5.2 && Math.random() < dt * 26) { const px = x + rnd(-2.6, 2.6), pz = z + rnd(.6, 2.2); this.w.deeltje('nat', { x: px, y: golf(px, pz), z: pz, vy: rnd(1, 3.4), vx: rnd(-.6, .6), g: 7, r: rnd(.08, .24), l: rnd(.5, 1), water: 1 }); } if (u > 5.6) this.g.visible = false; }
    this.g.position.set(x - k * st * .35, y - this.dn + zy + (this.til || 0), z); this.g.rotation.set(rx + (this.rolx || 0), this.draai, rz + k * (this.hn * .55 + st * .07) + k * zr + (this.rolz || 0));
    this.katapult(dt); if (this.richter === 0 || this.richter === 1) { this.man[this.richter].doel.set(-.8, this.i.dek + .05, .72); this.man[1 - this.richter].doel.set(klem(this.pz.x - .66, -.1, 1.15), this.i.dek + .05, .3); }
    this.man.forEach(m => { m.hoek = this.hoek; m.trek = this.rek; const dx = m.doel.x - m.plek.x, dz = m.doel.z - m.plek.z, ver = Math.hypot(dx, dz), f = 1 - Math.exp(-(m.wat === 'trek' ? 14 : 7) * dt); m.plek.x += dx * f; m.plek.z += dz * f; if (!m.vrij) { m.g.position.set(m.plek.x, m.plek.y + Math.min(.55, Math.max(0, ver - .25) * .9), m.plek.z); } });
    this.d.zeil.scale.z = 1 + .16 * Math.sin(t * 1.3 + k); this.d.vlag.rotation.x = .08 * Math.sin(t * 3 + k);
    this.man.forEach((m, j) => { if (m.vrij) this.zwem(m, j, dt); m.update(dt); });
    for (let i = this.los.length - 1; i >= 0; i--) {
      const l = this.los[i], m = l.m; l.l -= dt; if (l.l <= 0) { this.w.scene.remove(m); this.los.splice(i, 1); continue; }
      const wy = golf(m.position.x, m.position.z); if (m.position.y < wy && l.vy < 0) { if (!l.nat) { l.nat = 1; this.w.plons(m.position.x, m.position.z, .8); } l.vy *= .2; l.vx *= .94; l.vz *= .94; l.wx *= .9; l.wy *= .95; l.wz *= .9; m.position.y = wy - .05 - Math.max(0, 1.6 - l.l) * 1.6; } else l.vy -= 13 * dt;
      m.position.x += l.vx * dt; m.position.y += l.vy * dt; m.position.z += l.vz * dt; m.rotation.x += l.wx * dt; m.rotation.y += l.wy * dt; m.rotation.z += l.wz * dt;
    }
    this.w.schip[this.nr].set(x, z, 4.1, this.zink ? klem(1 - (t - this.zink - 2) / 2) : this.g.visible ? klem(1 + (this.til || 0)) : 0);
  }
}
