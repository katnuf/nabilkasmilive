// De wereld: beeld, lucht, zee, licht, spetters en rook.
import * as T from './three.js?v=44';
import { lijst, data } from './modellen.js?v=44';

export const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const klem = (a, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, a));
export const lerp = (a, b, t) => a + (b - a) * t;
export const zacht = t => { t = klem(t); return t * t * (3 - 2 * t); };
export const veer = t => { t = klem(t); return 1 - Math.exp(-6 * t) * Math.cos(9 * t); };       // schiet even door
export const uitrol = t => 1 - (1 - klem(t)) ** 3;
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);

/* ---------- modellen ---------- */
const bin = Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer;
const geos = {};
export const info = n => lijst[n];
export function geo(naam) {
  if (geos[naam]) return geos[naam];
  const e = lijst[naam]; if (!e) throw Error('model ontbreekt: ' + naam);
  const g = new T.BufferGeometry(); let o = e.o;
  const src = new Int16Array(bin, o, e.v * 4), p = new Float32Array(e.v * 3); o += e.v * 8;
  for (let i = 0; i < e.v; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = src[i * 4 + k] / 32767 * e.s;
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  const ns = new Int8Array(bin, o, e.v * 4), n = new Int8Array(e.v * 4); n.set(ns); o += e.v * 4;
  g.setAttribute('normal', new T.BufferAttribute(n, 4, true));
  g.setAttribute('color', new T.BufferAttribute(new Uint8Array(bin, o, e.v * 4), 4, true)); o += e.v * 4;
  g.setIndex(new T.BufferAttribute(e.b ? new Uint32Array(bin, o, e.i) : new Uint16Array(bin, o, e.i), 1));
  g.computeBoundingSphere(); return geos[naam] = g;
}
// Eén materiaal voor alles: de alfa van de kleur zegt mat, glanzend of goud.
function verf(m) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb=pow(vColor.rgb,vec3(2.2));');
    s.fragmentShader = s.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'float soort=vColor.a; float roughnessFactor = soort>.85?.86:soort>.45?.36:.26;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = soort<.45?.72:0.;')
      .replace('#include <opaque_fragment>', `float rand=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);
        outgoingLight+=diffuseColor.rgb*vec3(1.,.93,.8)*rand*.55; diffuseColor.a=1.;
        #include <opaque_fragment>`);
  }; return m;
}
export const matVerf = verf(new T.MeshStandardMaterial({ vertexColors: true, envMapIntensity: .42 }));
export function deel(naam, ouder, schaduw = true) {
  const m = new T.Mesh(geo(naam), matVerf); m.castShadow = schaduw; m.receiveShadow = true; m.name = naam;
  m.position.fromArray(lijst[naam].p); ouder && ouder.add(m); return m;
}

/* ---------- golven: zelfde formule in de tekening en in het spel ---------- */
const G = [[.21, .43, .10, 1.05], [.13, .30, -.55, 1.35], [.075, -.82, .75, 1.9], [.045, 1.5, 1.2, 2.6]];
export const tijd = { nu: 0 };
export const golf = (x, z, t = tijd.nu) => { let h = 0; for (const [a, kx, kz, w] of G) h += a * Math.sin(kx * x + kz * z + w * t); return h; };

export class Wereld {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NoToneMapping;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(32, 1.78, .3, 900);
    this.schok = 0; this.pr = Math.min(devicePixelRatio || 1, 2);
    this.zon = new T.DirectionalLight('#fff0cf', 2.7); this.zon.position.set(-15, 27, 13); this.zon.castShadow = true;
    const sc = this.zon.shadow; sc.mapSize.set(2048, 2048); sc.bias = -.0006; sc.normalBias = .035; sc.radius = 3;
    Object.assign(sc.camera, { left: -19, right: 19, top: 16, bottom: -9, near: 1, far: 80 });
    this.hemel = new T.HemisphereLight('#cfeaff', '#ffd9a0', 1.5); this.tegen = new T.DirectionalLight('#8fd0ff', .8); this.tegen.position.set(18, 8, -20);
    this.scene.add(this.zon, this.zon.target, this.hemel, this.tegen);
    this.vul = new T.DirectionalLight('#ffe9d2', 0); this.scene.add(this.vul, this.vul.target); this.gezichtslicht = 0;
    this.maakLucht(); this.maakZee(); this.maakDecor(); this.maakSpetters(); this.stemming(0);
  }
  /* avond 0 = dag, 1 = gouden zonsopkomst */
  maakLucht() {
    this.kl = { boven: { value: new T.Color() }, midden: { value: new T.Color() }, rand: { value: new T.Color() }, zonr: { value: V3(-.55, .34, -.76).normalize() }, zonk: { value: new T.Color() } };
    const m = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false, uniforms: { ...this.kl, t: { value: 0 } },
      vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position.z=gl_Position.w*.9999; }',
      fragmentShader: `varying vec3 d; uniform vec3 boven,midden,rand,zonr,zonk; uniform float t;
      void main(){ vec3 n=normalize(d); float h=max(n.y,0.); vec3 c=mix(rand,midden,smoothstep(0.,.22,h)); c=mix(c,boven,smoothstep(.14,.75,h));
        float s=max(dot(n,zonr),0.); c+=zonk*(pow(s,8.)*.22+pow(s,60.)*.35);
        float a=atan(n.x-zonr.x*1.02,n.y-zonr.y*1.02); c+=zonk*.05*smoothstep(.2,.8,sin(a*14.+t*.12))*smoothstep(.82,.99,s);
        c=mix(c,vec3(1.,.985,.9),smoothstep(.9972,.9982,s)); gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` });
    this.lucht = new T.Mesh(new T.SphereGeometry(400, 32, 20), m); this.lucht.frustumCulled = false; this.lucht.renderOrder = -10; this.scene.add(this.lucht);
    this.wolken = [];
    const wm = new T.ShaderMaterial({
      uniforms: { a: { value: new T.Color('#ffffff') }, b: { value: new T.Color('#a9d3f0') }, rand: this.kl.rand },
      vertexShader: 'attribute vec4 color; varying vec3 n; varying float ao; void main(){ n=normalize(mat3(modelMatrix)*normal); ao=color.r; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 n; varying float ao; uniform vec3 a,b,rand; void main(){ float l=dot(normalize(n),normalize(vec3(-.45,.8,.35)))*.5+.5; vec3 c=mix(b,a,smoothstep(.22,.72,l*mix(.65,1.,ao))); c=mix(c,rand,.16); gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` });
    this.wolkm = wm;
    [[-46, 21, -95, 5.2, 0], [30, 27, -110, 6.4, 1], [78, 17, -120, 5, 2], [-95, 30, -130, 7, 1], [4, 15, -150, 5.6, 2], [120, 33, -140, 7, 0], [-140, 16, -150, 6, 2]].forEach(([x, y, z, s, i]) => {
      const w = new T.Mesh(geo('wolk' + i), wm); w.position.set(x, y, z); w.scale.set(s, s * .8, s * .8); this.scene.add(w); this.wolken.push(w);
    });
  }
  stemming(a) {
    this.avond = a; const c = (x, y) => new T.Color(x).lerp(new T.Color(y), a);
    this.kl.boven.value.copy(c('#1f86e0', '#4a67c4')); this.kl.midden.value.copy(c('#79cbf5', '#f59a8a')); this.kl.rand.value.copy(c('#d8f1f4', '#ffd38a')); this.kl.zonk.value.copy(c('#fff0c0', '#ffb347'));
    this.zon.color.copy(c('#fff2d6', '#ffc584')); this.hemel.color.copy(c('#d5ecff', '#ffc9b5')); this.hemel.groundColor.copy(c('#e9c9a4', '#c58fa0')); this.hemel.intensity = lerp(1.5, 1.2, a); this.zon.intensity = lerp(3.3, 3.4, a);
    this.wolkm.uniforms.a.value.copy(c('#ffffff', '#fff0d2')); this.wolkm.uniforms.b.value.copy(c('#a4d2f2', '#d98fa6'));
    this.scene.fog = this.scene.fog || new T.Fog('#fff', 60, 260); this.scene.fog.color.copy(this.kl.rand.value).lerp(this.kl.midden.value, .3);
    const z = this.zeem.uniforms; z.diep.value.copy(c('#0b78b4', '#2b5fa6')); z.licht.value.copy(c('#27c4cf', '#3fb0c0'));
  }
  maakZee() {
    const n = 210, g = new T.PlaneGeometry(2, 2, n, n), p = g.attributes.position; g.rotateX(-Math.PI / 2);
    for (let i = 0; i < p.count; i++) { const f = v => Math.sign(v) * (Math.abs(v) * 26 + Math.abs(v) ** 5 * 330); p.setX(i, f(p.getX(i))); p.setZ(i, f(p.getZ(i))); }
    g.computeBoundingSphere();
    this.rimpel = Array.from({ length: 8 }, () => new T.Vector4(0, 0, -99, 0));
    this.schip = [new T.Vector4(0, 0, 0, 0), new T.Vector4(0, 0, 0, 0)]; this.land = Array.from({ length: 4 }, () => new T.Vector4(0, 0, 0, 0));
    this.zeem = new T.ShaderMaterial({
      uniforms: { t: { value: 0 }, diep: { value: new T.Color() }, licht: { value: new T.Color() }, ...this.kl, rimpel: { value: this.rimpel }, schip: { value: this.schip }, land: { value: this.land }, midden_: { value: V3() }, kleurA: { value: new T.Color('#d8322b') }, kleurB: { value: new T.Color('#ffc01f') } },
      vertexShader: `uniform float t; uniform vec3 midden_; varying vec3 w; varying float hh; ${golfGLSL()}
        void main(){ vec3 p=position+vec3(midden_.x,0.,midden_.z); float d=length(p.xz-cameraPosition.xz); float f=1.-smoothstep(60.,190.,d); hh=golf(p.xz)*f; p.y+=hh; w=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform float t; uniform vec3 diep,licht,boven,midden,rand,zonr,zonk,kleurA,kleurB; uniform vec4 rimpel[8],schip[2],land[4]; varying vec3 w; varying float hh; ${golfGLSL()}
        vec2 hs(vec2 p){ p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))); return fract(sin(p)*43758.5453); }
        float cel(vec2 p,float s){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=hs(i+g); o=.5+.42*sin(s+6.283*o); float d=length(g+o-f); if(d<a){b=a;a=d;}else if(d<b)b=d; } return b-a; }
        void main(){ vec3 v=normalize(cameraPosition-w); float ds=length(cameraPosition-w);
          vec2 e=vec2(.12,0.); float f=1.-smoothstep(30.,150.,ds);
          vec3 n=normalize(vec3((golf(w.xz-e.xy)-golf(w.xz+e.xy))*f,.24,(golf(w.xz-e.yx)-golf(w.xz+e.yx))*f));
          vec2 q=w.xz; n.xz+=.05*f*vec2(sin(q.x*3.1+q.y*1.7+t*2.3)+sin(q.y*4.3-t*1.9),cos(q.x*2.3-q.y*3.9+t*2.1)); n=normalize(n);
          float fr=pow(1.-max(dot(n,v),0.),3.2);
          float k=smoothstep(-.42,.42,hh); vec3 c=mix(diep,licht,k*.75+.12); c+=licht*.18*smoothstep(.12,.4,hh);
          vec3 rf=reflect(-v,n); float h=max(rf.y,0.); vec3 s=mix(rand,midden,smoothstep(0.,.25,h)); s=mix(s,boven,smoothstep(.2,.9,h)); c=mix(c,s,fr*.72);
          float lijn=cel(q*.62+vec2(t*.12,t*.05)+n.xz*.5,t*.55); float net=1.-smoothstep(.03,.075+.05*k,lijn); c=mix(c,vec3(.82,1.,.98),net*(.10+.34*k)*f);
          float schuim=0.; float fijn=cel(q*1.7+vec2(-t*.25,t*.2),t*1.1);
          for(int i=0;i<2;i++){ vec4 b=schip[i]; if(b.w>0.){ vec2 d=(q-b.xy)/vec2(b.z,1.75); float r=length(d); float br=.05*sin(atan(d.y,d.x)*9.+t*2.)+.05*sin(atan(d.y,d.x)*17.-t*3.);
              float bd=1.-smoothstep(0.,.36,abs(r-1.12-br*.6)); schuim=max(schuim,smoothstep(.0,.05,bd*.34-fijn)*b.w); c=mix(c,diep*.42,(1.-smoothstep(.7,1.25,r))*.75*b.w);
              vec3 kl=i==0?kleurA:kleurB; float rx=(1.-smoothstep(.5,1.,abs(d.x)))*smoothstep(0.,1.2,d.y)*(1.-smoothstep(1.4,3.6,d.y)); c=mix(c,kl*.75+.05,rx*.34*b.w*(.55+.45*sin(q.y*5.+hh*16.+t*2.))); } }
          for(int i=0;i<4;i++){ vec4 b=land[i]; if(b.z>0.){ float r=length(q-b.xy)/b.z; float br=.03*sin(atan(q.y-b.y,q.x-b.x)*11.+t); c=mix(c,mix(licht,vec3(.75,.98,.9),.45),(1.-smoothstep(.95,1.55,r))*.8); schuim=max(schuim,1.-smoothstep(0.,.045,abs(r-1.1-br-.05*sin(t*.9+float(i))))); } }
          for(int i=0;i<8;i++){ vec4 b=rimpel[i]; float a=t-b.z; if(a>0.&&a<2.6){ float r=length(q-b.xy),R=(.5+a*2.3)*b.w; float z=(1.-a/2.6); schuim=max(schuim,(1.-smoothstep(0.,.10+.28*z,abs(r-R)))*z); schuim=max(schuim,(1.-smoothstep(0.,.10,abs(r-R*.6)))*z*.7); } }
          c=mix(c,vec3(.97,1.,1.),clamp(schuim,0.,1.)*.92);
          vec3 hv=normalize(v+normalize(vec3(zonr.x,zonr.y+.12,zonr.z))); float gl=pow(max(dot(n,hv),0.),900.); c+=vec3(1.,.95,.8)*smoothstep(.3,.7,gl)*.55*(1.-smoothstep(120.,260.,ds)*.4);
          c=mix(c,mix(rand,midden,.12),smoothstep(70.,330.,ds)); gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }` });
    this.zee = new T.Mesh(g, this.zeem); this.zee.frustumCulled = false; this.scene.add(this.zee);
  }
  maakDecor() {
    this.eilanden = []; const zet = (n, x, z, s, ry, r) => { const m = deel(n, this.scene, false); m.position.set(x, 0, z); m.scale.setScalar(s); m.rotation.y = ry; m.receiveShadow = false; if (r) this.land[this.eilanden.length].set(x, z, r * s, 0); this.eilanden.push(m); return m; };
    zet('eilandA', -21, -34, 1.55, .4, 5.6); zet('eilandB', 25, -42, 1.7, 1.2, 4.3); this.eilS = zet('eilandS', 0, .4, 1, .3, 2.7); this.eilS.receiveShadow = true;
    this.palm = deel('palmS', this.scene); this.palm.position.set(-.55, .5, .05); this.wuif = -9;
    zet('rots', 60, -70, 3.2, 1); zet('rots', -62, -80, 4, 2); zet('rots', 26, -150, 5, .5); zet('eilandB', -90, -120, 3, 2); zet('eilandA', 95, -130, 3, 2.4);
    this.kist = new T.Group(); deel('kist_onder', this.kist); this.deksel = deel('kist_deksel', this.kist); this.kist.position.set(.45, .72, 1.7); this.kist.rotation.y = -.25; this.scene.add(this.kist);
  }
  /* het eilandje ligt tussen de boten: een te vlak schot ketst af op de palmboom */
  eilandRaakt(p, r = .28) {
    const y = p.y, x = p.x; if (Math.abs(x) > 2.6 || y > 5.4) return null; const u = klem((y - .5) / 3.75), bx = -.55 + .75 * u * u;
    if (y < 4.3 && Math.abs(x - bx) < .22 + r) return 'palm'; if (((x - .2) / (1.35 + r)) ** 2 + ((y - 4.35) / (.5 + r)) ** 2 < 1) return 'palm';
    if (x > -.4 && x < 1.3 && y < 1.8 + r) return 'kist'; return y < .75 * (1 - (x / 2.6) ** 2) + r ? 'zand' : null;
  }
  /* ---------- deeltjes ---------- */
  maakSpetters() {
    const maak = (g, n, m) => { const i = new T.InstancedMesh(g, m, n); i.instanceMatrix.setUsage(T.DynamicDrawUsage); i.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); i.frustumCulled = false; i.castShadow = false; i.p = Array.from({ length: n }, () => ({ l: 0 })); i.k = 0; this.scene.add(i); return i; };
    const bas = new T.MeshStandardMaterial({ roughness: .55, envMapIntensity: .5 }), hel = new T.MeshStandardMaterial({ roughness: .9, emissive: '#ffffff', emissiveIntensity: .16 }), dun = new T.MeshStandardMaterial({ roughness: .6, side: T.DoubleSide });
    this.d = { nat: maak(new T.SphereGeometry(1, 8, 6), 420, hel), rook: maak(new T.SphereGeometry(1, 14, 10), 90, hel), hout: maak(new T.BoxGeometry(1, .22, .3), 130, bas), feest: maak(new T.PlaneGeometry(1, .55), 420, dun), ster: maak(sterGeo(), 60, new T.MeshBasicMaterial({ color: '#ffffff' })) };
    this._m = new T.Matrix4(); this._q = new T.Quaternion(); this._e = new T.Euler(); this._c = new T.Color(); this._s = V3();
  }
  deeltje(s, o) { const m = this.d[s], i = m.k++ % m.p.length; m.p[i] = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 11, r: .15, l: 1, d: 1, groei: 0, wr: 0, rx: rnd(6), ry: rnd(6), rz: rnd(6), w: rnd(-8, 8), ...o }; m.p[i].d = m.p[i].l; m.setColorAt(i, this._c.set(o.c || '#ffffff')); m.instanceColor.needsUpdate = true; }
  plons(x, z, kr = 1) {
    const y = golf(x, z);
    for (let i = 0; i < 46 * kr; i++) { const a = rnd(6.28), s = rnd(.6, 2.6) * kr ** .5; this.deeltje('nat', { x: x + Math.cos(a) * .3, y, z: z + Math.sin(a) * .3, vx: Math.cos(a) * s, vy: rnd(3, 8.5) * kr ** .5, vz: Math.sin(a) * s, r: rnd(.04, .155) * kr ** .35, l: rnd(.8, 1.4), c: Math.random() < .5 ? '#e9fbff' : '#9fe9f2', water: 1 }); }
    this.rimpel[this.rk = ((this.rk || 0) + 1) % 8].set(x, z, tijd.nu, kr ** .5);
  }
  knal(p, dir) {
    for (let i = 0; i < 13; i++) { const s = rnd(1, 6); this.deeltje('rook', { x: p.x, y: p.y, z: p.z, vx: dir.x * s + rnd(-.8, .8), vy: dir.y * s + rnd(-.2, 1), vz: rnd(-.9, .9), g: -.7, r: rnd(.16, .36), groei: rnd(.5, 1), l: rnd(.6, 1.2), wr: 2.6, c: ['#ffffff', '#fff1cf', '#ffe0a8'][i % 3] }); }
    for (let i = 0; i < 9; i++) { const a = rnd(6.28), s = rnd(3, 7); this.deeltje('ster', { x: p.x, y: p.y, z: p.z + .3, vx: dir.x * 4 + Math.cos(a) * s, vy: dir.y * 4 + Math.sin(a) * s, vz: rnd(1), g: 3, r: rnd(.12, .26), l: rnd(.3, .6), c: ['#ffd23a', '#ff8a1f', '#fff3b0'][i % 3] }); }
  }
  schot(p, dir, mooi) { // het elastiek schiet los
    for (let i = 0; i < 6; i++) { const s = rnd(1, 4); this.deeltje('rook', { x: p.x, y: p.y, z: p.z, vx: dir.x * s + rnd(-.6, .6), vy: dir.y * s, vz: rnd(-.6, .6), g: -.4, r: rnd(.08, .17), groei: .5, l: rnd(.35, .6), wr: 3, c: '#fff6e2' }); }
    for (let i = 0; i < (mooi ? 22 : 5); i++) { const a = rnd(6.28), s = rnd(2, mooi ? 7 : 4); this.deeltje('ster', { x: p.x, y: p.y, z: p.z + .4, vx: dir.x * 3 + Math.cos(a) * s, vy: dir.y * 3 + Math.sin(a) * s, vz: rnd(1), g: 3, r: rnd(.1, mooi ? .26 : .16), l: rnd(.4, .9), c: ['#ffd23a', '#fff3b0', '#ffffff'][i % 3] }); }
  }
  splinters(p, kleuren, n = 22) {
    for (let i = 0; i < n; i++) this.deeltje('hout', { x: p.x, y: p.y, z: p.z, vx: rnd(-4, 4), vy: rnd(2, 8), vz: rnd(-1, 4.5), r: rnd(.14, .42), l: rnd(1.2, 2.2), c: kleuren[i % kleuren.length], water: 2 });
    for (let i = 0; i < 9; i++) this.deeltje('rook', { x: p.x, y: p.y, z: p.z + .3, vx: rnd(-2, 2), vy: rnd(0, 2), vz: rnd(0, 2), g: -.5, r: rnd(.2, .4), groei: .9, wr: 2, l: rnd(.4, .8), c: '#fff4dd' });
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; this.deeltje('ster', { x: p.x, y: p.y, z: p.z + 1, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6, g: 1, r: rnd(.16, .3), l: .55, c: i % 2 ? '#ffd23a' : '#ffffff' }); }
  }
  feest(x, y, z, n = 60) { const k = ['#ff5a3c', '#ffc53a', '#27c4cf', '#ffffff', '#ff8ab0', '#5fd068']; for (let i = 0; i < n; i++) this.deeltje('feest', { x: x + rnd(-2, 2), y, z: z + rnd(-1, 1), vx: rnd(-5, 5), vy: rnd(4, 11), vz: rnd(-1, 3), g: 5, wr: 1.1, r: rnd(.16, .3), l: rnd(2, 3.6), c: k[i % 6] }); }
  spetters(dt) {
    for (const s in this.d) {
      const m = this.d[s]; let bezig = false;
      for (let i = 0; i < m.p.length; i++) {
        const p = m.p[i]; if (p.l <= 0) { if (!p.uit) { this._m.makeScale(0, 0, 0); m.setMatrixAt(i, this._m); p.uit = 1; bezig = true; } continue; }
        bezig = true; p.l -= dt; p.vy -= p.g * dt; if (p.wr) { const f = Math.exp(-p.wr * dt); p.vx *= f; p.vz *= f; p.vy *= f; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.groei * dt * Math.max(0, p.l / p.d);
        if (p.water && p.y < golf(p.x, p.z) - .05 && p.vy < 0) { if (p.water === 2) { p.y = golf(p.x, p.z); p.vy = 0; p.vx *= .9; p.vz *= .9; p.w *= .85; } else p.l = 0; }
        const a = klem(p.l / p.d * (s === 'rook' ? 2.2 : 4)), r = p.r * a; p.rx += p.w * dt; p.rz += p.w * .7 * dt;
        if (s === 'nat' || s === 'rook') this._q.identity(); else if (s === 'ster') this._q.copy(this.cam.quaternion); else this._q.setFromEuler(this._e.set(p.rx, p.ry, p.rz));
        this._m.compose(this._s.set(p.x, p.y, p.z), this._q, this._v || (this._v = V3())); this._m.scale(this._v.set(r, s === 'nat' ? r * (1 + Math.min(1.2, Math.abs(p.vy) * .1)) : r, r)); this._v.set(1, 1, 1); m.setMatrixAt(i, this._m);
      }
      m.visible = bezig || m.visible; if (bezig) m.instanceMatrix.needsUpdate = true;
    }
  }
  /* ---------- camera en tekenen ---------- */
  maat(w, h) { this.w = w; this.h = h; this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  omgeving() { // zachte weerspiegeling van de lucht in goud en lak
    const p = new T.PMREMGenerator(this.r), s = new T.Scene(); const l = this.lucht.clone(); s.add(l); const zee = new T.Mesh(new T.CircleGeometry(300, 24), new T.MeshBasicMaterial({ color: '#2aa9c4' })); zee.rotation.x = -Math.PI / 2; zee.position.y = -6; s.add(zee);
    this.scene.environment = p.fromScene(s, .03, .1, 900).texture; p.dispose();
  }
  naarScherm(v) { const p = v.clone().project(this.cam); return { x: (p.x * .5 + .5) * this.w, y: (-p.y * .5 + .5) * this.h, z: p.z }; }
  teken(dt) {
    this.zeem.uniforms.t.value = tijd.nu; this.lucht.material.uniforms.t.value = tijd.nu; this.lucht.position.copy(this.cam.position);
    for (const w of this.wolken) { w.position.x += dt * .5; if (w.position.x > 190) w.position.x = -190; }
    const wu = tijd.nu - this.wuif; this.palm.rotation.set(.015 * Math.sin(tijd.nu * 1.1), 0, .02 * Math.sin(tijd.nu * .9) + (wu < 3 ? .2 * Math.sin(wu * 11) * Math.exp(-wu * 1.9) : 0));
    this.spetters(dt); const vc = (this.split && this.split[0]) || this.cam; this.vul.intensity = lerp(this.vul.intensity, this.gezichtslicht * 1.9, .25); this.vul.position.copy(vc.position).add(this._v || V3()); if (this.split) this.vul.position.set(0, 4, 40); this.vul.target.position.copy(this.vul.position).add(this.split ? V3(0, 0, -10) : this.cam.getWorldDirection(V3()));
    const s = this.schok; this.schok = Math.max(0, s - dt * 1.6); let ox = 0, oy = 0; if (s > 0) { const q = s * s * .55; ox = Math.sin(tijd.nu * 71) * q; oy = Math.sin(tijd.nu * 93) * q; this.cam.position.x += ox; this.cam.position.y += oy; this.cam.updateMatrixWorld(); }
    if (this.split) { const h = Math.floor(this.w / 2), hh = Math.floor(this.h / 2); this.r.setScissorTest(true); if (this.w < this.h * .75) { this.split.forEach((c, i) => { const y = i ? 0 : this.h - hh, z = i ? this.h - hh : hh; this.lucht.position.copy(c.position); this.r.setViewport(0, y, this.w, z); this.r.setScissor(0, y, this.w, z); this.r.render(this.scene, c); }); } else this.split.forEach((c, i) => { this.lucht.position.copy(c.position); this.r.setViewport(i * h, 0, i ? this.w - h : h, this.h); this.r.setScissor(i * h, 0, i ? this.w - h : h, this.h); this.r.render(this.scene, c); }); this.r.setScissorTest(false); this.r.setViewport(0, 0, this.w, this.h); }
    else this.r.render(this.scene, this.cam);
    if (s > 0) { this.cam.position.x -= ox; this.cam.position.y -= oy; }
  }
}
function golfGLSL() { return 'float golf(vec2 p){ return ' + G.map(([a, x, z, w]) => `${a.toFixed(4)}*sin(${x.toFixed(4)}*p.x+${z.toFixed(4)}*p.y+${w.toFixed(4)}*t)`).join('+').replace(/\+-/g, '-') + '; }'; }
function sterGeo() { const g = new T.BufferGeometry(), p = []; for (let i = 0; i < 10; i++) { const f = j => { const a = j / 10 * 6.283 + 1.571, r = j % 2 ? .45 : 1; return [Math.cos(a) * r, Math.sin(a) * r, 0]; }; p.push(0, 0, 0, ...f(i), ...f(i + 1)); } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 2 ? 1 : 0), 3)); return g; }
