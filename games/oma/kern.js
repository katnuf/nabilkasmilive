// De kern: rekenhulpjes, verf, vormen, beeld met gloed, en alles wat rondvliegt. Komt uit De Snitch basis, met eigen kleuren en vormen.
import * as T from './three.js?v=43';
export const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const klem = (a, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, a));
export const lerp = (a, b, t) => a + (b - a) * t;
export const zacht = t => { t = klem(t); return t * t * (3 - 2 * t); };
export const veer = t => { t = klem(t); return 1 - Math.exp(-6 * t) * Math.cos(9 * t); };
export const uitrol = t => 1 - (1 - klem(t)) ** 3;
export const stuk = (t, a, b) => klem((t - a) / (b - a));                    // hoever zijn we tussen a en b
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const kies = a => a[Math.floor(Math.random() * a.length)];
export const tijd = { nu: 0 };


/* ---------- verf en vormen ----------
   Alles krijgt een randje licht: roze van links, goud van rechts. Dat is de look van dit spel. */
export const rand = { links: { value: new T.Color('#8fd6cf') }, rechts: { value: new T.Color('#ffd08a') }, sterk: { value: .4 } };
export function verf(kleur, { ruw = .55, metaal = 0, rand: rs = 1, ...rest } = {}) {
  const m = new T.MeshStandardMaterial({ color: kleur, roughness: ruw, metalness: metaal, envMapIntensity: .6, ...rest });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { randL: rand.links, randR: rand.rechts, randS: rand.sterk });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 randL,randR; uniform float randS;')
      .replace('#include <opaque_fragment>', `float rk=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.6); vec3 rl=mix(randL,randR,smoothstep(-.35,.35,normal.x));
        outgoingLight+=(diffuseColor.rgb*.75+.05)*rl*rk*randS*${(2 * rs).toFixed(2)}*(.4+.6*smoothstep(-.6,.5,normal.y)); outgoingLight=min(outgoingLight,vec3(1.16));
        #include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'dealverf' + rs; return m;
}
export const licht = (kleur, sterk = 1) => new T.MeshBasicMaterial({ color: new T.Color(kleur).multiplyScalar(sterk) });
export function mesh(g, m, ouder, x = 0, y = 0, z = 0, schaduw = true) { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = schaduw; o.receiveShadow = true; ouder && ouder.add(o); return o; }
/* smelt alle stilstaande onderdelen van een groep met dezelfde verf tot één model: dat tekent veel sneller, vooral op een telefoon.
   Losse groepen (een staart, een kop) blijven los en kunnen dus gewoon bewegen. Een mesh met userData.los = true doet niet mee. */
export function smelt(g) {
  const per = new Map(); for (const o of [...g.children]) { if (o.isGroup) smelt(o); else if (o.isMesh && !o.isInstancedMesh && !o.children.length && !o.userData.los && !o.renderOrder) { o.updateMatrix(); if (o.matrix.determinant() <= 0) continue; const k = o.material.uuid + o.castShadow + o.receiveShadow; per.has(k) ? per.get(k).push(o) : per.set(k, [o]); } }
  for (const l of per.values()) { if (l.length < 2) continue; const kaart = !!(l[0].material.map || l[0].material.alphaMap), gs = l.map(o => { const q = new T.BufferGeometry(), b = o.geometry, n = b.attributes.position.count; q.setAttribute('position', b.attributes.position.clone()); q.setAttribute('normal', b.attributes.normal.clone()); if (kaart) q.setAttribute('uv', b.attributes.uv ? b.attributes.uv.clone() : new T.Float32BufferAttribute(new Float32Array(n * 2), 2)); q.setIndex(b.index ? [...b.index.array] : Array.from({ length: n }, (_, i) => i)); return q.applyMatrix4(o.matrix); }), m = mesh(T.mergeGeometries(gs), l[0].material, g, 0, 0, 0, l[0].castShadow); m.receiveShadow = l[0].receiveShadow; l.forEach(o => g.remove(o)); }
  return g;
}
/* blok met ronde hoeken en een zachte rand, met het midden op 0 */
export function blok(b, h, d, r = .1, rand = .04, seg = 5) {
  const s = new T.Shape(), w = b / 2 - rand, k = h / 2 - rand; r = Math.min(r, w, k);
  s.moveTo(-w + r, -k); s.lineTo(w - r, -k); s.quadraticCurveTo(w, -k, w, -k + r); s.lineTo(w, k - r); s.quadraticCurveTo(w, k, w - r, k); s.lineTo(-w + r, k); s.quadraticCurveTo(-w, k, -w, k - r); s.lineTo(-w, -k + r); s.quadraticCurveTo(-w, -k, -w + r, -k);
  const g = new T.ExtrudeGeometry(s, { depth: Math.max(.001, d - rand * 2), bevelEnabled: true, bevelThickness: rand, bevelSize: rand, bevelSegments: 3, curveSegments: seg }); g.translate(0, 0, -d / 2 + rand); return g;
}
/* een gebogen worst die naar de punten dunner wordt: voor snorren. punten = [[x,y,z,dikte], ...] */
export function sliert(punten, n = 26, rondom = 12, plat = 1) {
  const c = new T.CatmullRomCurve3(punten.map(p => V3(p[0], p[1], p[2]))), pos = [], idx = [], q = V3(), t = V3(), a = V3(), b = V3(), op = V3(0, 0, 1);
  for (let i = 0; i <= n; i++) { const u = i / n, j = u * (punten.length - 1), k = Math.min(punten.length - 2, Math.floor(j)), r = lerp(punten[k][3], punten[k + 1][3], zacht(j - k)); c.getPoint(u, q); c.getTangent(u, t); a.crossVectors(op, t).normalize(); b.crossVectors(t, a).normalize(); for (let m = 0; m < rondom; m++) { const h = m / rondom * 6.2832, x = Math.cos(h) * r, z = Math.sin(h) * r * plat; pos.push(q.x + a.x * x + b.x * z, q.y + a.y * x + b.y * z, q.z + a.z * x + b.z * z); } }
  for (let i = 0; i < n; i++) for (let m = 0; m < rondom; m++) { const p = i * rondom + m, r = i * rondom + (m + 1) % rondom; idx.push(p, r, p + rondom, r, r + rondom, p + rondom); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export const SNOR = [[.02, 0, 0, .15], [.3, -.1, .03, .2], [.62, -.13, 0, .17], [.93, .02, -.06, .1], [1.06, .3, -.1, .03]];
export function snor(mat, ouder, s = 1) { const g = new T.Group(), a = sliert(SNOR), b = sliert(SNOR); mesh(a, mat, g); const m = mesh(b, mat, g); m.scale.x = -1; mat.side = T.DoubleSide; g.scale.setScalar(s); ouder && ouder.add(g); return g; }
/* een plaatje dat we zelf tekenen */
export function doek(b, h, teken) { const c = document.createElement('canvas'); c.width = b; c.height = h; const x = c.getContext('2d'); teken(x, b, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.x = x; t.b = b; t.h = h; return t; }
/* de snor als platte tekening, voor op koffers en geld */
export function snorTekening(x, cx, cy, s, kleur) { x.save(); x.translate(cx, cy); x.scale(s, s); x.fillStyle = kleur; for (const k of [1, -1]) { x.save(); x.scale(k, 1); x.beginPath(); x.moveTo(0, -.12); x.bezierCurveTo(.2, -.3, .5, -.14, .66, -.02); x.bezierCurveTo(.82, .08, .98, -.04, .96, -.3); x.bezierCurveTo(1.16, -.02, .98, .3, .62, .3); x.bezierCurveTo(.32, .3, .08, .16, 0, .1); x.fill(); x.restore(); } x.restore(); }
/* een roos met blaadjes, voor op het geld */
export function roosTekening(x, cx, cy, r, kl = '#e2566f', licht_ = '#f59bab', blad = '#5f9e5b', draai = 0) {
  x.save(); x.translate(cx, cy); x.rotate(draai); x.scale(r, r); if (blad) { x.fillStyle = blad; for (const h of [.5, 2.5, 4.4]) { x.save(); x.rotate(h); x.beginPath(); x.moveTo(.7, 0); x.quadraticCurveTo(1.15, -.42, 1.7, 0); x.quadraticCurveTo(1.15, .42, .7, 0); x.fill(); x.restore(); } }
  x.fillStyle = kl; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; x.beginPath(); x.arc(Math.cos(a) * .52, Math.sin(a) * .52, .46, 0, 7); x.fill(); } x.fillStyle = licht_; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .5; x.beginPath(); x.arc(Math.cos(a) * .3, Math.sin(a) * .3, .32, 0, 7); x.fill(); } x.fillStyle = kl; x.beginPath(); x.arc(0, 0, .34, 0, 7); x.fill(); x.strokeStyle = licht_; x.lineWidth = .09; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i < 22; i++) { const a = i * .42, q = .03 + i * .0115; x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.stroke(); x.restore();
}
/* simpel schulprandje: effen, met alleen één rijtje kleine gaatjes */
export const schulp = (n = 14, kl = '#fffaf0') => { const t = doek(1024, 128, (x, b, h) => { const w = b / n; x.fillStyle = kl; x.fillRect(0, 0, b, h * .5); for (let i = 0; i < n; i++) { x.beginPath(); x.arc((i + .5) * w, h * .47, w * .51, 0, Math.PI); x.fill(); } x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { x.beginPath(); x.arc((i + .5) * w, h * .52, w * .09, 0, 7); x.fill(); } }); t.wrapS = T.RepeatWrapping; return t; };
const biljet = () => doek(256, 124, (x, b, h) => { x.fillStyle = '#fbeecb'; x.fillRect(0, 0, b, h); x.strokeStyle = '#2f7f78'; x.lineWidth = 6; x.strokeRect(9, 9, b - 18, h - 18); x.lineWidth = 2; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(b / 2, h / 2, 26 + i * 7, 16 + i * 3.4, 0, 0, 7); x.stroke(); } roosTekening(x, b / 2, h / 2, 30); });

/* ---------- het podium: tekenen met gloed ---------- */
export class Podium {
  constructor(canvas, { gloed = .55, pr = 1.75 } = {}) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NoToneMapping; this.pr = Math.min(devicePixelRatio || 1, pr);
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(32, 1.78, .3, 400); this.schok = 0;
    this.cmp = new T.EffectComposer(r, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 })); this.pas = new T.RenderPass(this.scene, this.cam); this.cmp.addPass(this.pas);
    if (gloed) { this.gloed = new T.UnrealBloomPass(new T.Vector2(4, 4), gloed, .55, 1.18); this.cmp.addPass(this.gloed); }
    this.eind = new T.ShaderPass({
      uniforms: { tDiffuse: { value: null }, t: { value: 0 }, vig: { value: .5 }, dicht: { value: 1 }, flits: { value: 0 }, iris: { value: new T.Vector3(.5, .5, 2) }, vorm: { value: 1.78 } },
      vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float t,vig,dicht,flits,vorm; uniform vec3 iris; varying vec2 u;
        void main(){ vec3 c=max(texture2D(tDiffuse,u).rgb,0.); vec3 h=max(c-.72,0.); c=min(c,.72)+.28*(1.-exp(-h/.28)); vec2 q=u-.5; c*=1.-vig*smoothstep(.25,.95,length(q*vec2(1.,.9))*1.25); c+=flits; c*=dicht;
          vec2 k=(u-iris.xy)*vec2(vorm,1.); c=mix(c,vec3(.006,.005,.003),smoothstep(iris.z-.004,iris.z+.004,length(k))); gl_FragColor=linearToOutputTexel(vec4(c,1.)); gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5453)-.5)/160.; }` });
    this.cmp.addPass(this.eind); this.vlieg = new Vlieg(this); this.omgeving();
  }
  /* zachte weerspiegeling: goud van rechts, roze van links, warm van boven */
  omgeving() {
    const p = new T.PMREMGenerator(this.r), s = new T.Scene(), b = (k, x, y, z, w, h, st) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k).multiplyScalar(st), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.background = new T.Color('#7d8f84'); b('#ffdca0', 9, 3, 3, 7, 9, 3); b('#a9e2dc', -9, 3, 3, 7, 9, 2.2); b('#fff0d8', 1, 9, 5, 9, 5, 2.6); b('#ffffff', -2, 4, 11, 3, 2, 3); this.scene.environment = p.fromScene(s, .03).texture; p.dispose();
  }
  maat(w, h) { this.w = w; this.h = h; this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false); this.cmp.setPixelRatio(this.pr); this.cmp.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.eind.uniforms.vorm.value = w / h; }
  kijk(van, naar, fov) { this.cam.position.copy(van); this.cam.lookAt(naar); if (fov && fov !== this.cam.fov) { this.cam.fov = fov; this.cam.updateProjectionMatrix(); } }
  /* het punt van het scherm (in pixels) waar de camera recht op kijkt. Zo past het beeld netjes tussen de knoppen. */
  midden(x, y) { this.cam.setViewOffset(this.w, this.h, this.w / 2 - x, this.h / 2 - y, this.w, this.h); }
  naarScherm(v) { const p = v.clone().project(this.cam); return { x: (p.x * .5 + .5) * this.w, y: (-p.y * .5 + .5) * this.h, z: p.z }; }
  teken(dt) {
    this.eind.uniforms.t.value = tijd.nu % 10; this.vlieg.update(dt); const s = this.schok; this.schok = Math.max(0, s - dt * 1.6); let ox = 0, oy = 0;
    if (s > 0) { const q = s * s * .3; ox = Math.sin(tijd.nu * 71) * q; oy = Math.sin(tijd.nu * 93) * q; this.cam.position.x += ox; this.cam.position.y += oy; }
    this.cmp.render(dt); this.cam.position.x -= ox; this.cam.position.y -= oy;
  }
}

/* ---------- alles wat rondvliegt: biljetten, rook, sterren, confetti ---------- */
class Vlieg {
  constructor(p) {
    this.p = p; const maak = (g, n, m, s) => { const i = new T.InstancedMesh(g, m, n); i.instanceMatrix.setUsage(T.DynamicDrawUsage); if (!m.vertexColors) i.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); i.frustumCulled = false; i.castShadow = !!s; i.p = Array.from({ length: n }, () => ({ l: 0 })); i.k = 0; p.scene.add(i); return i; };
    this.s = {
      biljet: maak(new T.PlaneGeometry(.62, .3).rotateX(-Math.PI / 2), 260, new T.MeshStandardMaterial({ map: biljet(), roughness: .8, side: T.DoubleSide }), false), rook: maak(new T.SphereGeometry(1, 14, 10), 120, new T.MeshStandardMaterial({ roughness: 1 })),
      ster: maak(ster(), 70, new T.MeshBasicMaterial()), feest: maak(new T.PlaneGeometry(1, .55), 300, new T.MeshStandardMaterial({ roughness: .6, side: T.DoubleSide }))
    };
    this.M = new T.Matrix4(); this.Q = new T.Quaternion(); this.E = new T.Euler(); this.C = new T.Color(); this.A = V3(); this.B = V3();
  }
  stop() { for (const k in this.s) for (const p of this.s[k].p) p.l = 0; }
  een(s, o) { const m = this.s[s], i = m.k++ % m.p.length; m.p[i] = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 9, r: .15, l: 1, groei: 0, wr: 0, rx: rnd(6), ry: rnd(6), rz: rnd(6), w: rnd(-6, 6), f: rnd(9), grond: -99, ...o }; m.p[i].d = m.p[i].l; if (m.instanceColor) { m.setColorAt(i, this.C.set(o.c || '#ffffff')); m.instanceColor.needsUpdate = true; } }
  /* geld: spuit omhoog en dwarrelt naar beneden */
  geld(x, y, z, n = 20, kracht = 6, grond = 0) { for (let i = 0; i < n; i++) { const a = rnd(6.28), s = rnd(.4, 1) * kracht; this.een('biljet', { x: x + rnd(-.3, .3), y, z: z + rnd(-.2, .2), vx: Math.cos(a) * s * .45, vy: rnd(.6, 1.2) * kracht, vz: Math.sin(a) * s * .4, g: 7, r: rnd(.8, 1.1), l: rnd(6, 9), grond: grond + rnd(.02, .05), dwarrel: 1 }); } }
  regen(x, y, z, bx, bz, n = 1, grond = 0) { for (let i = 0; i < n; i++) this.een('biljet', { x: x + rnd(-bx, bx), y: y + rnd(1), z: z + rnd(-bz, bz), vy: -1, g: 7, r: rnd(.8, 1.1), l: 9, grond: grond + rnd(.02, .05), dwarrel: 1 }); }
  wolk(x, y, z, n = 8, r = .3, c = '#e8ecff') { for (let i = 0; i < n; i++) this.een('rook', { x: x + rnd(-.3, .3), y: y + rnd(.1), z: z + rnd(-.2, .2), vx: rnd(-1.6, 1.6), vy: rnd(.2, 1.2), vz: rnd(-.6, .9), g: -.6, r: rnd(.5, 1) * r, groei: r * 1.3, l: rnd(.4, .9), wr: 2.5, c }); }
  sterren(x, y, z, n = 10, kr = 5) { for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd(.4); this.een('ster', { x, y, z, vx: Math.cos(a) * kr, vy: Math.sin(a) * kr, vz: rnd(1), g: 3, r: rnd(.1, .22), l: rnd(.35, .7), c: kies(['#ffd27a', '#ff5a6a', '#ffffff']) }); } }
  confetti(x, y, z, n = 60) { const k = ['#e2566f', '#f0b653', '#fff3dc', '#7fb0d6', '#8fcdb6']; for (let i = 0; i < n; i++) this.een('feest', { x: x + rnd(-2, 2), y, z: z + rnd(-1, 1), vx: rnd(-5, 5), vy: rnd(4, 11), vz: rnd(-1, 3), g: 5, wr: 1.1, r: rnd(.14, .26), l: rnd(2, 3.6), c: kies(k) }); }
  update(dt) {
    for (const s in this.s) {
      const m = this.s[s]; let bezig = false;
      for (let i = 0; i < m.p.length; i++) {
        const p = m.p[i]; if (p.l <= 0) { if (!p.uit) { this.M.makeScale(0, 0, 0); m.setMatrixAt(i, this.M); p.uit = 1; bezig = true; } continue; }
        bezig = true; p.l -= dt; const ligt = p.y <= p.grond;
        if (!ligt) {
          p.vy -= p.g * dt; if (p.wr) { const f = Math.exp(-p.wr * dt); p.vx *= f; p.vy *= f; p.vz *= f; }
          if (p.dwarrel) { const f = Math.exp(-1.7 * dt); p.vx = p.vx * f + Math.sin(tijd.nu * 2.6 + p.f) * dt * 3.4; p.vz = p.vz * f + Math.cos(tijd.nu * 2.1 + p.f) * dt * 2; if (p.vy < -1.7) p.vy = -1.7 + .35 * Math.sin(tijd.nu * 5 + p.f); }
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.w * dt * (p.dwarrel ? .5 : 1); p.rz += p.w * .7 * dt * (p.dwarrel ? .35 : 1);
          if (p.y <= p.grond) { p.y = p.grond; p.rx = 0; p.rz = 0; }
        }
        p.r += p.groei * dt; const a = klem(p.l / p.d * (s === 'rook' ? 2 : p.dwarrel ? 12 : 4)), r = p.r * a;
        if (s === 'rook') this.Q.identity(); else if (s === 'ster') this.Q.copy(this.p.cam.quaternion); else this.Q.setFromEuler(this.E.set(p.rx, p.ry, p.rz));
        this.M.compose(this.A.set(p.x, p.y, p.z), this.Q, this.B.setScalar(r)); m.setMatrixAt(i, this.M);
      }
      m.visible = bezig; if (bezig) m.instanceMatrix.needsUpdate = true;
    }
  }
}
function ster() { const g = new T.BufferGeometry(), p = []; const f = j => { const a = j / 10 * 6.283 + 1.571, r = j % 2 ? .45 : 1; return [Math.cos(a) * r, Math.sin(a) * r, 0]; }; for (let i = 0; i < 10; i++) p.push(0, 0, 0, ...f(i), ...f(i + 1)); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 2 ? 1 : 0), 3)); return g; }
