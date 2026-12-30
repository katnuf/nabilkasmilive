// Alles wat alleen in deze ronde drijft: boeien, rotsen, tonnen, poorten, het stuurwiel en de ooglapjes. Gemaakt in code.
import * as T from '../../basis/three.js?v=40';
import { V3, deel, golf, tijd, matVerf, klem, rnd } from '../../basis/wereld.js?v=40';
import { Piraat } from '../../basis/boot.js?v=40';
import { plek } from './parcours.js?v=40';

export const INKT = '#1d2150', CREME = '#fff3dc', ORANJE = '#ff7d1a', GROEN = '#4fc46a';
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

/* Bouwdoos: plakt vormen met een eigen kleur aan elkaar tot één model. glans: 1 mat, .6 glanzend, .2 goud */
export class Bouw {
  constructor() { this.p = []; this.n = []; this.c = []; this.ix = []; }
  bij(g, kleur, glans = 1, pos = [0, 0, 0], rot = [0, 0, 0], maat = [1, 1, 1]) {
    const m = new T.Matrix4().compose(V3(...pos), new T.Quaternion().setFromEuler(new T.Euler(...rot)), V3(...maat)); g = g.clone().applyMatrix4(m); const p = g.attributes.position, n = g.attributes.normal, o = this.p.length / 3, k = typeof kleur === 'string' && rgb(kleur);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); this.p.push(x, y, z); this.n.push(n.getX(i), n.getY(i), n.getZ(i)); this.c.push(...(k || rgb(kleur(x, y, z, n.getY(i)))), glans * 255 | 0); }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.ix.push(g.index.getX(i) + o); else for (let i = 0; i < p.count; i++) this.ix.push(i + o); return this;
  }
  draai(rijen, seg, ...r) { // rijen: [kleur, [straal, hoogte], ...]
    for (const [kleur, ...pt] of rijen) { const g = new T.BufferGeometry(), p = [], ix = []; pt.forEach(([s, y]) => { for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2; p.push(Math.cos(a) * s, y, -Math.sin(a) * s); } }); for (let j = 0; j < pt.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg; ix.push(a, b, a + seg, b, b + seg, a + seg); } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); this.bij(g, kleur, ...r); } return this;
  }
  klaar() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.BufferAttribute(new Uint8Array(this.c), 4, true)); g.setIndex(this.ix); g.computeBoundingSphere(); return g; }
}
const doos = new T.BoxGeometry(1, 1, 1), bol = new T.SphereGeometry(1, 16, 12), ring = (r, d, s = 28) => new T.TorusGeometry(r, d, 8, s);
const mesh = (g, ouder, schaduw = true) => { const m = new T.Mesh(g, matVerf); m.castShadow = schaduw; m.receiveShadow = true; ouder && ouder.add(m); return m; };

/* ---------- modellen ---------- */
const G = {};
const eens = (n, f) => G[n] || (G[n] = f());
const boei = links => eens('boei' + links, () => { const k = links ? ORANJE : GROEN, b = new Bouw().draai([[INKT, [0, -.55], [.6, -.5], [.86, -.2]], [k, [.86, -.2], [.92, .1], [.8, .34], [.56, .46]], [CREME, [.5, .46], [.42, .95]], [k, [.42, .95], [.32, 1.5], [.0, 1.58]]], 12, .6);
  links ? b.draai([[INKT, [.05, 1.5], [.05, 2.5], [0, 2.52]]], 6).bij(doos, k, 1, [.42, 2.22, 0], [0, 0, 0], [.8, .5, .06]) : b.bij(new T.SphereGeometry(1, 12, 9), CREME, .6, [0, 1.86, 0], [0, 0, 0], [.36, .36, .36]); return b.klaar(); });
const rots = v => eens('rots' + v, () => {
  const b = new Bouw(), kei = (x, z, sx, sy, sz, f) => { const g = new T.SphereGeometry(1, 13, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), q = 1 + .13 * Math.sin(X * 3.1 + f) * Math.cos(Z * 2.7 + f * 2) + .09 * Math.sin(Y * 4 + f * 3 + X * 2); p.setXYZ(i, X * q, Y * q, Z * q); } g.computeVertexNormals(); b.bij(g, (x, y, z, ny) => y < .22 ? '#5d5f8c' : ny > .72 && y > 1 ? '#cfd0ea' : y > .9 ? '#a9aacd' : '#8f90b8', 1, [x, 0, z], [0, f, 0], [sx, sy, sz]); };
  if (v === 0) { kei(0, 0, .74, 1.5, .72, .4); kei(.52, .34, .42, .72, .44, 2); kei(-.5, .3, .38, .5, .4, 4); kei(-.2, -.56, .4, .62, .38, 1); } else if (v === 1) { kei(-.16, .1, .72, 1.05, .76, 3); kei(.46, -.3, .46, 1.32, .44, 5); kei(.4, .5, .36, .48, .34, 1); } else { kei(0, 0, .8, .92, .78, 6); kei(-.44, -.36, .44, 1.15, .42, 2.4); kei(.5, .36, .4, .6, .42, 7); }
  const ster = new T.ConeGeometry(.09, .3, 5); for (let i = 0; i < 5; i++) { const a = i * 1.257 + .3; b.bij(ster, '#ff8f5a', 1, [.62 + .02, .42 + .14 * Math.sin(a), .5 + .14 * Math.cos(a)], [Math.PI / 2 - a, 0, 0], [1, 1, .5]); } return b.klaar(); });
const ton = () => eens('ton', () => new Bouw().draai([['#7a4626', [0, -.95], [.6, -.95]], ['#a9683a', [.6, -.95], [.74, -.5]], ['#ffc53a', [.79, -.5], [.81, -.32]], ['#b9774a', [.77, -.32], [.8, 0], [.77, .32]], ['#ffc53a', [.81, .32], [.79, .5]], ['#a9683a', [.74, .5], [.6, .95]], ['#7a4626', [.6, .95], [0, .95]]], 14, 1, [0, 0, 0], [Math.PI / 2, 0, 0]).klaar());
export function stuurwiel() { // staat op het dek, de stuurman kijkt naar +x
  const g = new T.Group(), b = new Bouw().draai([['#8a4a26', [.2, 0], [.13, .3], [.12, .8]], ['#ffc53a', [.17, .8], [.17, 1.0], [0, 1.02]]], 10); mesh(b.klaar(), g);
  const w = new Bouw(); w.bij(ring(.56, .065), '#8a4a26', .6, [0, 0, 0], [0, Math.PI / 2, 0]).bij(ring(.56, .03), '#ffc53a', .2, [-.06, 0, 0], [0, Math.PI / 2, 0]).bij(bol, '#ffc53a', .2, [0, 0, 0], [0, 0, 0], [.13, .15, .15]);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, k = i ? '#c98a52' : ORANJE; w.bij(doos, '#a9683a', 1, [0, Math.cos(a) * .3, Math.sin(a) * .3], [a, 0, 0], [.06, .56, .07]).bij(bol, k, .6, [0, Math.cos(a) * .75, Math.sin(a) * .75], [a, 0, 0], [.07, .17, .07]); }
  g.wiel = mesh(w.klaar(), g); g.wiel.position.set(-.16, .98, 0); return g;
}
/* één ooglapje; kant 1 = links van de piraat, -1 = rechts */
const lapG = () => eens('lap', () => { const b = new Bouw().bij(new T.SphereGeometry(1, 18, 10), INKT, .6, [0, 0, 0], [0, 0, 0], [.1, .215, .19]).bij(ring(1, .07, 24), CREME, 1, [.035, 0, 0], [0, Math.PI / 2, 0], [.158, .182, .5]);
  const g = new T.ConeGeometry(.034, .1, 3); for (let i = 0; i < 5; i++) { const a = i * 1.2566; b.bij(g, '#ffc53a', .6, [.095, Math.cos(a) * .045, Math.sin(a) * .045], [a, 0, 0], [.5, 1, 1]); } return b.klaar(); });
const bandG = () => eens('band', () => new Bouw().bij(ring(.525, .026, 40), INKT, 1, [0, 0, 0], [Math.PI / 2, 0, 0]).klaar());
export function lapje(p, kant) {
  const g = new T.Group(), o = p.d.ogen.b, l = mesh(lapG(), g); l.position.set(o.x + .1, o.y, o.z - kant * .172); l.rotation.y = kant * .22;
  const b = mesh(bandG(), g, false); b.position.set(-.02, o.y + .06, 0); b.rotation.x = kant * .2; g.lap = l; g.band = b; p.kop.add(g); (p.lapjes ||= []).push(g); return g;
}
export const lapjesAf = p => { p.lapjes?.forEach(g => p.kop.remove(g)); p.lapjes = null; };
export const lapjesOp = p => { if (!p.lapjes) { lapje(p, 1); lapje(p, -1); } };

/* zet een piraat ergens op het dek (en laat hem daar) */
export function zetNeer(m, plek, draai) { m.plek = plek; m.doel?.copy(plek); if (!m.vrij) m.g.position.copy(plek); if (draai !== undefined) m.g.rotation.set(0, draai, 0); }
/* handen aan het stuurwiel; a = hoe ver het wiel gedraaid is, in radialen */
export function houVast(p, a) { if (p.wat !== 'rust' || p.vrij) return; const s = Math.sin(a) * .45; p.d.armL.rotation.set(.12, 0, 1.28 - s); p.d.armR.rotation.set(-.12, 0, 1.28 + s); }

/* portretten van de vier piraten met hun ooglapjes op */
export function lapPlaatjes(w) {
  const sc = new T.Scene(), c = new T.PerspectiveCamera(24, 1, .1, 50), uit = [], z = new T.DirectionalLight('#fff2d6', 2.6); z.position.set(4, 5, 5); sc.add(z, new T.HemisphereLight('#d5ecff', '#e8b98a', 1.9)); sc.environment = w.scene.environment; w.r.setPixelRatio(1); w.r.setSize(300, 300, false); w.r.setClearColor('#000', 0);
  for (let i = 0; i < 4; i++) { const p = new Piraat(i); p.update(1); lapjesOp(p); p.doe('rust'); sc.add(p.g); const h = p.i.hz; p.g.rotation.y = -Math.PI / 2 + (i < 2 ? .42 : -.42); c.position.set(0, h + .25, 7.2); c.lookAt(0, h + .12, 0); w.r.render(sc, c); uit.push(w.r.domElement.toDataURL('image/png')); sc.remove(p.g); }
  w.r.setClearColor('#000', 1); return uit;
}

/* ---------- de zee uit basis/ iets uitbreiden: schuim draait mee met de boot, en meer rotsen met een schuimrand ---------- */
export function zeeVoorVaren(w) {
  const m = w.zeem; let f = m.fragmentShader; const ruil = (a, b) => { if (!f.includes(a)) return false; f = f.replace(a, b); return true; };
  w.koers = [new T.Vector2(1, 0), new T.Vector2(1, 0)]; m.uniforms.koers = { value: w.koers };
  if (ruil('vec2 d=(q-b.xy)/vec2(b.z,1.75);', 'vec2 d0=q-b.xy; vec2 d=vec2(d0.x*koers[i].x-d0.y*koers[i].y,d0.x*koers[i].y+d0.y*koers[i].x)/vec2(b.z,1.75);')) ruil('uniform float t;', 'uniform float t; uniform vec2 koers[2];');
  if (f.includes('land[4]') && f.includes('for(int i=0;i<4;i++){ vec4 b=land[i]')) { ruil('land[4]', 'land[10]'); ruil('for(int i=0;i<4;i++){ vec4 b=land[i]', 'for(int i=0;i<10;i++){ vec4 b=land[i]'); while (w.land.length < 10) w.land.push(new T.Vector4(0, 0, 0, 0)); }
  m.fragmentShader = f; m.needsUpdate = true; w.zee.renderOrder = -5; w.golfGLSL = (m.vertexShader.match(/float golf\(vec2 p\)\{[^}]*\}/) || ['float golf(vec2 p){return 0.;}'])[0];
}
const opZee = (w, uniforms, vert, frag) => { const m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, fog: false, side: T.DoubleSide, uniforms: { t: w.zeem.uniforms.t, ...uniforms }, vertexShader: vert, fragmentShader: frag }); m.blending = 5; return m; }; // 5: zelf mengen, zodat het vóór de boten getekend wordt

/* ---------- het parcours in 3D ---------- */
export class Baan {
  constructor(w, P) {
    this.w = w; this.P = P; const g = this.g = new T.Group(); w.scene.add(g); this.maakStrook(); this.maakBoeien(); this.dingen = [];
    for (const d of [...P.dingen, ...P.decor]) {
      let m; if (d.soort === 'ton') m = mesh(ton(), g); else if (d.soort === 'land') { m = deel(d.model, g, false); m.scale.setScalar(d.s); m.rotation.y = d.draai; }
      else if (d.soort === 'eiland') { m = new T.Group(); g.add(m); const s = d.r / 2.75, e = deel('eilandS', m), p = deel('palmS', m); e.position.set(0, 0, 0); p.position.set(-.5, .5, 0); m.scale.setScalar(s); m.palm = p; m.rotation.y = d.i; }
      else { m = mesh(rots(d.nr % 3), g); m.scale.set(d.r * 1.04, d.r * (.95 + (d.nr % 4) * .1), d.r * 1.04); m.rotation.y = d.nr * 2.4; }
      m.position.set(d.x, d.soort === 'rots' ? -.1 : 0, d.z); m.d = d; this.dingen.push(m);
    }
    this.poort(P.start, ORANJE); this.poort(P.eind + 1, INKT); const q = plek(P, P.N - 1); // schateiland na de finish
    const s = this.schat = new T.Group(), x = q.x + Math.cos(q.h) * 11, z = q.z - Math.sin(q.h) * 11; deel('eilandS', s).position.set(0, 0, 0); deel('palmS', s).position.set(-.6, .5, -.2); const k = new T.Group(); deel('kist_onder', k); s.deksel = deel('kist_deksel', k); k.position.set(.45, .72, 1.1); s.add(k); s.position.set(x, 0, z); s.scale.setScalar(1.5); s.rotation.y = q.h - Math.PI / 2; g.add(s); this.dingen.push(Object.assign(s, { d: { x, z, r: 4.2, soort: 'eiland' } }));
    this.meeuwen = [0, 1, 2].map(i => { const m = new T.Group(); deel('meeuw_lijf', m, false); m.L = deel('meeuw_vL', m, false); m.R = deel('meeuw_vR', m, false); m.f = i * 2.1; g.add(m); return m; }); this.dolfijn = deel('dolfijn', g, false); this.dolfijn.visible = false; this.sprong = 4;
  }
  maakStrook() {
    const P = this.P, B = 12, p = [], a = [], ix = []; for (let i = 0; i < P.N; i++) for (let j = 0; j <= B; j++) { const b = P.half[i], z = (1 - 2 * j / B) * b, q = plek(P, i, z); p.push(q.x, 0, q.z); a.push(i, z, b); }
    for (let i = 0; i < P.N - 1; i++) for (let j = 0; j < B; j++) { const k = i * (B + 1) + j; ix.push(k, k + 1, k + B + 1, k + 1, k + B + 2, k + B + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('baan', new T.Float32BufferAttribute(a, 3)); g.setIndex(ix);
    const c = h => ({ value: new T.Color(h) }), m = opZee(this.w, { links: c(ORANJE), rechts: c(GROEN), wit: c('#fffaf0'), inkt: c(INKT), eind: { value: V3(P.start, P.eind, P.N) } }, `attribute vec3 baan; uniform float t; varying vec3 b; varying float ds; ${this.w.golfGLSL}
      void main(){ b=baan; vec3 p=position; ds=length(p.xz-cameraPosition.xz); p.y=golf(p.xz)*(1.-smoothstep(60.,190.,ds))+.05; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, `uniform float t; uniform vec3 links,rechts,wit,inkt,eind; varying vec3 b; varying float ds;
      void main(){ float q=abs(b.y),r=b.z-q; vec3 c=vec3(.80,1.,.95); float a=.17*smoothstep(0.,2.5,r)+.05;
        float e=fract((b.x+q*.9-t*2.2)/15.)*15.; float pijl=smoothstep(0.,.12,e)*(1.-smoothstep(1.7,1.85,e))*(1.-smoothstep(3.2,3.3,q)); a=max(a,pijl*.72); c=mix(c,vec3(1.),pijl);
        float lijn=step(r,.42); if(lijn>.5){ float k=step(.5,fract(b.x/2.4)); c=mix(wit,b.y>0.?links:rechts,k); a=.95; }
        for(int i=0;i<2;i++){ float s=b.x-(i==0?eind.x:eind.y); if(s>=0.&&s<2.){ float k=mod(floor(s)+floor(b.y+50.),2.); c=mix(wit,i==0?links:inkt,k); a=.92; } }
        a*=1.-smoothstep(80.,190.,ds); a*=smoothstep(0.,6.,b.x)*(1.-smoothstep(eind.z-8.,eind.z-1.,b.x)); gl_FragColor=vec4(c,a);
        #include <colorspace_fragment>
      }`); const s = new T.Mesh(g, m); s.renderOrder = -4; s.frustumCulled = false; this.g.add(s);
  }
  maakBoeien() {
    const P = this.P, plaats = [[], []]; let l = 0; for (const [k, kant] of [[0, 1], [1, -1]]) { let vx = 1e9, vz = 1e9; for (let i = 4; i < P.N - 4; i++) { const q = plek(P, i, kant * (P.half[i] + .6)); l = Math.hypot(q.x - vx, q.z - vz); if (l > 7.5) { plaats[k].push({ x: q.x, z: q.z, r: i, st: 0 }); vx = q.x; vz = q.z; } } }
    this.boeien = plaats.map((a, k) => { const m = new T.InstancedMesh(boei(!k), matVerf, a.length); m.frustumCulled = false; m.castShadow = false; m.a = a; this.g.add(m); return m; }); this._m = new T.Matrix4(); this._q = new T.Quaternion(); this._e = new T.Euler(); this._1 = V3(1, 1, 1); this._p = V3();
  }
  poort(i, kleur) { // twee palen met een geblokt doek ertussen
    const P = this.P, b = P.half[Math.floor(i)] + 1.5, q = plek(P, i), n = Math.round(b * 2 / 1.3), B = new Bouw(), m = b * 2 / n; for (const k of [1, -1]) B.draai([['#8a4a26', [.42, -1.5], [.3, 9.4]], ['#ffc53a', [.55, 9.4], [.5, 10], [0, 10.4]]], 10, 1, [0, 0, k * b]).draai([[CREME, [.75, -.6], [.95, 0], [.75, .5], [.35, .55]]], 12, .6, [0, 0, k * b]);
    for (let j = 0; j < n; j++) for (let r = 0; r < 2; r++) { const z = -b + (j + .5) * m, y = 9.4 - r * m * .75 - 1.5 * (1 - (z / b) ** 2) * .5; B.bij(doos, (j + r) % 2 ? CREME : kleur, 1, [0, y, z], [0, 0, 0], [.1, m * .75, m]); }
    const g = mesh(B.klaar(), this.g); g.position.set(q.x, 0, q.z); g.rotation.y = q.h;
  }
  update(dt, V) { // V: waar de boot is
    const t = tijd.nu; for (const m of this.boeien) { let n = 0; m.a.forEach((b, i) => { const d = Math.hypot(b.x - V.x, b.z - V.z); if (d > 135) return; /* alleen wat in de buurt is */ if (d < 4.2 && b.st < .2) { b.st = 1; b.ri = Math.atan2(b.z - V.z, b.x - V.x); this.geraakt?.(); } b.st = Math.max(0, b.st - dt * .55); const w = b.st * b.st * Math.sin(b.st * 22) * .9 + b.st * .25, y = golf(b.x, b.z);
      this._e.set(.1 * Math.sin(t * 1.3 + i) + w * Math.sin(b.ri || 0), i, .1 * Math.cos(t * 1.1 + i * 2) - w * Math.cos(b.ri || 0)); this._m.compose(this._p.set(b.x, y, b.z), this._q.setFromEuler(this._e), this._1); m.setMatrixAt(n++, this._m); }); m.count = n; m.instanceMatrix.needsUpdate = true; }
    for (const m of this.dingen) { const d = m.d; m.dist = Math.hypot(d.x - V.x, d.z - V.z); m.visible = m.dist < 175; if (m.palm) m.palm.rotation.z = .03 * Math.sin(t + d.x) + (m.tril > 0 ? Math.sin(m.tril * 24) * m.tril * .22 : 0); if (m.tril > 0) m.tril -= dt * .7;
      if (d.soort === 'ton') { if (m.v) { m.v.y -= 12 * dt; m.position.addScaledVector(m.v, dt); m.rotation.x += dt * 9; m.rotation.z += dt * 5; if (m.position.y < golf(m.position.x, m.position.z) - .3 && m.v.y < 0) { this.w.plons(m.position.x, m.position.z, .8); m.v = null; m.weg = 1.5; } } else if (m.weg > 0) { m.weg -= dt; m.position.y = golf(m.position.x, m.position.z) - (1.5 - m.weg); if (m.weg <= 0) m.visible = false; } else if (m.weg !== undefined) m.visible = false; else { m.position.y = golf(d.x, d.z) + .1; m.rotation.set(.12 * Math.sin(t * 1.4 + d.x), d.x + .2 * Math.sin(t * .4), .1 * Math.sin(t * 1.7)); } } }
    const na = this.dingen.filter(m => m.d.soort !== 'ton').sort((a, b) => a.dist - b.dist); this.w.land.forEach((l, i) => { const m = na[i]; m ? l.set(m.d.x, m.d.z, m.d.r * (m.d.soort === 'rots' ? 1 : .92), 0) : l.set(0, 0, 0, 0); });
    this.meeuwen.forEach((m, i) => { const a = t * .32 + m.f, r = 9 + i * 4, y = 7.5 + i * 1.4 + Math.sin(t + i), v = Math.sin(t * 8 + i * 2) * .6, q = plek(this.P, V.i + 48); m.position.set(q.x + Math.cos(a) * r, y, q.z + Math.sin(a) * r); m.rotation.y = -a - Math.PI / 2; m.L.rotation.x = v; m.R.rotation.x = -v; });
    if ((this.sprong -= dt) < 0) { this.sprong = rnd(5, 9); const i = klem(V.i + rnd(22, 40), 0, this.P.N - 1), k = Math.random() < .5 ? 1 : -1, q = plek(this.P, i, k * (this.P.half[Math.floor(i)] + 5)); if (this.dingen.every(m => Math.hypot(m.d.x - q.x, m.d.z - q.z) > m.d.r + 4)) { this.dolf = { ...q, t: 0 }; this.w.plons(q.x, q.z, .8); } }
    const D = this.dolf; this.dolfijn.visible = !!D; if (D) { D.t += dt; const u = D.t / 1.5; this.dolfijn.position.set(D.x + Math.cos(D.h) * u * 6, -1.2 + Math.sin(Math.PI * u) * 4, D.z - Math.sin(D.h) * u * 6); this.dolfijn.rotation.set(0, D.h, Math.cos(Math.PI * u) * .95, 'YZX'); if (u >= 1) { this.w.plons(this.dolfijn.position.x, this.dolfijn.position.z, .9); this.dolf = null; } }
  }
  raakTon(d, nx, nz, v) { const m = this.dingen.find(q => q.d.nr === d.nr && q.d.soort === 'ton'); if (m) m.v = V3(-nx * (3 + v * .5), 8, -nz * (3 + v * .5)); }
  trilPalm(d) { const m = this.dingen.find(q => q.d.x === d.x && q.d.z === d.z); if (m) m.tril = 1; }
  weg() { this.w.scene.remove(this.g); this.w.land.forEach(l => l.set(0, 0, 0, 0)); this.g.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); }
}

/* ---------- schuimspoor achter de boot ---------- */
export class Spoor {
  constructor(w) {
    this.w = w; this.n = 46; this.p = []; const g = this.geo = new T.BufferGeometry(), ix = []; for (let i = 0; i < this.n - 1; i++) for (let j = 0; j < 4; j++) { const k = i * 5 + j; ix.push(k, k + 1, k + 5, k + 1, k + 6, k + 5); }
    this.pos = new T.BufferAttribute(new Float32Array(this.n * 15), 3); this.pos.setUsage(T.DynamicDrawUsage); this.at = new T.BufferAttribute(new Float32Array(this.n * 15), 3); this.at.setUsage(T.DynamicDrawUsage); g.setAttribute('position', this.pos); g.setAttribute('sp', this.at); g.setIndex(ix);
    const m = opZee(w, {}, `attribute vec3 sp; uniform float t; varying vec3 s; varying vec2 q; ${w.golfGLSL} void main(){ s=sp; vec3 p=position; q=p.xz; p.y=golf(p.xz)+.06; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, `uniform float t; varying vec3 s; varying vec2 q;
      void main(){ float r=abs(s.x),n=sin(q.x*3.+t)*sin(q.y*3.4-t*.8)+.6*sin(q.x*7.1-q.y*5.3+t*2.); float rand=smoothstep(.55,.92,r+n*.10)*(1.-smoothstep(.93,1.,r)); float kern=(1.-smoothstep(.25,.75,r+n*.18))*smoothstep(-.1,.5,n+.35-s.y); float a=max(rand*.75,kern*.55)*(1.-s.y)*s.z; gl_FragColor=vec4(.95,1.,1.,a);
        #include <colorspace_fragment>
      }`); this.m = new T.Mesh(g, m); this.m.frustumCulled = false; this.m.renderOrder = -3; w.scene.add(this.m);
  }
  leeg() { this.p = []; this.vul(); }
  update(dt, x, z, h, v) { // x, z: achterkant van de boot
    this.p.forEach(q => q.l += dt); const k = this.p[0]; if (!k || Math.hypot(k.x - x, k.z - z) > .8) { if (k && Math.hypot(k.x - x, k.z - z) > 6) this.p = []; this.p.unshift({ x, z, h, l: 0, v: klem(Math.abs(v) / 5) }); if (this.p.length > this.n) this.p.pop(); } this.vul(x, z, h, v);
  }
  vul(x, z, h, v) { for (let i = 0; i < this.n; i++) { const q = this.p[Math.min(i, this.p.length - 1)], a = q ? klem(q.l / 5.5) : 1, b = q ? 1.15 + q.l * .95 : 0; for (let j = 0; j < 5; j++) { const o = i * 5 + j, s = j / 2 - 1; if (q) this.pos.setXYZ(o, q.x - Math.sin(q.h) * s * b, 0, q.z - Math.cos(q.h) * s * b); else this.pos.setXYZ(o, 0, -50, 0); this.at.setXYZ(o, s, i >= this.p.length - 1 ? 1 : a, q ? q.v : 0); } } this.pos.needsUpdate = this.at.needsUpdate = true; }
}
