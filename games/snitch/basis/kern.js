// De kern: rekenhulpjes, 3D-modellen, verf, beeld met gloed, en alles wat rondvliegt.
import * as T from './three.js?v=41';
/* De modellen staan al klaar voordat dit bestand laadt: modellen.js bij de host, modellen_licht.js bij een speler. */
const { lijst, data } = globalThis.SNITCH_MODEL;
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

/* ---------- modellen uit Blender ---------- */
const geos = {}, uit = {};
/* een ronde kan eigen modellen toevoegen: import { lijst, data } from './js/extra.js?v=41'; erbij(lijst, data); */
export function erbij(l, d) { const bin = Uint8Array.from(atob(d), c => c.charCodeAt(0)).buffer; for (const n in l) { uit[n] = bin; lijst[n] = l[n]; } }
erbij(lijst, data);
export const info = n => lijst[n];
export function geo(naam) {
  if (geos[naam]) return geos[naam];
  const e = lijst[naam]; if (!e) throw Error('model ontbreekt: ' + naam);
  const g = new T.BufferGeometry(), bin = uit[naam]; let o = e.o; const src = new Int16Array(bin, o, e.v * 4), p = new Float32Array(e.v * 3); o += e.v * 8;
  for (let i = 0; i < e.v; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = src[i * 4 + k] / 32767 * e.s;
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(bin, o, e.v * 4), 4, true)); o += e.v * 4;
  g.setAttribute('color', new T.BufferAttribute(new Uint8Array(bin, o, e.v * 4), 4, true)); o += e.v * 4;
  g.setIndex(new T.BufferAttribute(e.b ? new Uint32Array(bin, o, e.i) : new Uint16Array(bin, o, e.i), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return geos[naam] = g;
}
/* Eén verf voor alles. De alfa van de kleur zegt welk soort het is: mat, trui (spelerskleur), huid, lak, goud of gloei.
   Rand: links blauw en rechts oranje licht langs elk figuur. Dat is de herkenbare look van De Snitch. */
export const rand = { links: { value: new T.Color('#4a8dff') }, rechts: { value: new T.Color('#ff7a2a') }, sterk: { value: .55 } };
export function verf({ trui = '#ffffff', huid = '#f2b48c', gloed = 1.35, ...rest } = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, envMapIntensity: .55, ...rest }); const u = m.u = { trui: { value: new T.Color(trui) }, huid: { value: new T.Color(huid) }, gloed: { value: gloed }, wis: { value: 999 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, { randL: rand.links, randR: rand.rechts, randS: rand.sterk });
    s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb=pow(vColor.rgb,vec3(2.2));').replace('#include <common>','#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>','#include <project_vertex>\n vWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 trui,huid,randL,randR; uniform float gloed,randS,wis; varying vec3 vWp;')
      .replace('#include <color_fragment>', 'if(vWp.y>wis+.07*sin(vWp.x*9.)+.05*sin(vWp.x*23.+vWp.z*17.))discard; float so=vColor.a; diffuseColor.rgb*=vColor.rgb; if(so>.80&&so<.93)diffuseColor.rgb*=trui; else if(so>.68&&so<.80)diffuseColor.rgb*=huid;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = so>.80?.82:so>.68?.55:so>.5?.3:.27;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = so<.5&&so>.25?.75:0.;')
      .replace('#include <opaque_fragment>', `float rk=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.6); vec3 rl=mix(randL,randR,smoothstep(-.35,.35,normal.x));
        outgoingLight+=(diffuseColor.rgb*.75+.06)*rl*rk*randS*2.*(.4+.6*smoothstep(-.6,.5,normal.y)); outgoingLight=min(outgoingLight,vec3(1.16)); if(so<.25)outgoingLight=diffuseColor.rgb*gloed; diffuseColor.a=1.;
        #include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'snitchverf'; return m;
}
export const matVerf = verf();
export function deel(naam, ouder, mat = matVerf, schaduw = true) {
  const m = new T.Mesh(geo(naam), mat); m.castShadow = schaduw; m.receiveShadow = true; m.name = naam; m.position.fromArray(lijst[naam].p); ouder && ouder.add(m); return m;
}
/* veel dezelfde dingen in één keer: plekken = [[x,y,z, draai, schaal], ...] */
export function veel(naam, plekken, ouder, mat = matVerf, schaduw = true) {
  const m = new T.InstancedMesh(geo(naam), mat, plekken.length), o = new T.Object3D(); m.castShadow = schaduw; m.receiveShadow = true;
  plekken.forEach(([x, y, z, r = 0, s = 1], i) => { o.position.set(x, y, z); Array.isArray(r) ? o.rotation.set(...r) : o.rotation.set(0, r, 0); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; ouder && ouder.add(m); return m;
}
export function vlak(b, h, mat) { return new T.Mesh(new T.PlaneGeometry(b, h), mat); }

/* ---------- het podium: tekenen met gloed ---------- */
export class Podium {
  /* licht = de zuinige stand voor het scherm van een speler: geen gloed, geen schaduwberekening (wel een vlek onder elk figuur) */
  constructor(canvas, { gloed = .55, licht = false } = {}) {
    this.licht = licht; const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: licht ? 'default' : 'high-performance' });
    r.shadowMap.enabled = !licht; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NoToneMapping; this.pr = Math.min(devicePixelRatio || 1, 1.75);
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(32, 1.78, .3, 400); this.schok = 0;
    this.cmp = new T.EffectComposer(r, new T.WebGLRenderTarget(4, 4, licht ? { type: T.UnsignedByteType, colorSpace: T.SRGBColorSpace, samples: 4 } : { type: T.HalfFloatType, samples: 4 })); if (licht) this.cmp.renderTarget2.samples = 0; this.pas = new T.RenderPass(this.scene, this.cam); this.cmp.addPass(this.pas);
    if (!licht) { this.gloed = new T.UnrealBloomPass(new T.Vector2(4, 4), gloed, .55, 1.18); this.cmp.addPass(this.gloed); }
    this.eind = new T.ShaderPass({
      uniforms: { tDiffuse: { value: null }, t: { value: 0 }, vig: { value: .5 }, dicht: { value: 1 }, flits: { value: 0 }, iris: { value: new T.Vector3(.5, .5, 2) }, vorm: { value: 1.78 } },
      vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float t,vig,dicht,flits,vorm; uniform vec3 iris; varying vec2 u;
        void main(){ vec3 c=max(texture2D(tDiffuse,u).rgb,0.); vec3 h=max(c-.72,0.); c=min(c,.72)+.28*(1.-exp(-h/.28)); vec2 q=u-.5; c*=1.-vig*smoothstep(.25,.95,length(q*vec2(1.,.9))*1.25); c+=flits; c*=dicht;
          vec2 k=(u-iris.xy)*vec2(vorm,1.); c=mix(c,vec3(.003,.0103,.045),smoothstep(iris.z-.004,iris.z+.004,length(k))); gl_FragColor=linearToOutputTexel(vec4(c,1.)); gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5453)-.5)/160.; }` });
    this.cmp.addPass(this.eind); this.vlieg = new Vlieg(this); this.omgeving();
  }
  /* zachte weerspiegeling: oranje van rechts, blauw van links, warm van boven */
  omgeving() {
    const p = new T.PMREMGenerator(this.r), s = new T.Scene(), b = (k, x, y, z, w, h, st) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k).multiplyScalar(st), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.background = new T.Color('#1b2c5c'); b('#ff8a3c', 9, 3, 3, 7, 9, 3); b('#5b9dff', -9, 3, 3, 7, 9, 2.6); b('#fff0d8', 1, 9, 5, 9, 5, 2.6); b('#ffffff', -2, 4, 11, 3, 2, 3); this.scene.environment = p.fromScene(s, .03).texture; p.dispose();
  }
  /* top = deel van het beeld bovenaan dat vrij moet blijven voor de titel (alleen bij een speler): de scène zakt dan mee naar beneden */
  maat(w, h, top = this.top || 0) { this.w = w; this.h = h; this.top = top; this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false); this.cmp.setPixelRatio(this.pr); this.cmp.setSize(w, h); const v = h * (1 - top); this.cam.aspect = w / v; if (top) this.cam.setViewOffset(w, v, 0, v - h, w, h); else this.cam.clearViewOffset(); this.cam.updateProjectionMatrix(); this.eind.uniforms.vorm.value = w / h; }
  kijk(van, naar, fov) { this.cam.position.copy(van); this.cam.lookAt(naar); if (fov && fov !== this.cam.fov) { this.cam.fov = fov; this.cam.updateProjectionMatrix(); } }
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
      biljet: maak(geo('biljet'), 260, verf({ side: T.DoubleSide }), true), rook: maak(new T.SphereGeometry(1, 14, 10), 120, new T.MeshStandardMaterial({ roughness: 1 })),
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
  sterren(x, y, z, n = 10, kr = 5) { for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd(.4); this.een('ster', { x, y, z, vx: Math.cos(a) * kr, vy: Math.sin(a) * kr, vz: rnd(1), g: 3, r: rnd(.1, .22), l: rnd(.35, .7), c: kies(['#ffd23a', '#ff7a2a', '#ffffff']) }); } }
  confetti(x, y, z, n = 60) { const k = ['#ff5e14', '#ffbf3a', '#4a8dff', '#ffffff', '#36d07c']; for (let i = 0; i < n; i++) this.een('feest', { x: x + rnd(-2, 2), y, z: z + rnd(-1, 1), vx: rnd(-5, 5), vy: rnd(4, 11), vz: rnd(-1, 3), g: 5, wr: 1.1, r: rnd(.14, .26), l: rnd(2, 3.6), c: kies(k) }); }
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
