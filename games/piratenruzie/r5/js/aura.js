// De aura: gloed, vlammen, stralen en glinsteringen om een duo, plus wat er gebeurt als de aura weg is.
import * as T from '../../basis/three.js?v=44';
import { V3, deel, geo, matVerf, tijd, klem, lerp, zacht, uitrol, rnd } from '../../basis/wereld.js?v=44';

// Hoe hoger het bod, hoe meer aura (0 tot 1).
export const niveau = bod => bod ? klem(.24 + .76 * (1 - Math.exp(-(bod - 1) / 13))) : 0;
const KLEUREN = [['#ff3d2e', '#ff9a2b', '#fff0b8'], ['#ff9d0a', '#ffd62e', '#fffbe0']];   // rand, midden, kern per team

const RUIS = `float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y);}`;
const VLAK = 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const doorzichtig = (fragmentShader, uniforms, meer = {}) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms, vertexShader: VLAK, fragmentShader, ...meer });

// Zelfde verf als alle piraten, met een gloeiende rand en een glans die eroverheen loopt.
function glimVerf(u) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, envMapIntensity: .42 });
  m.onBeforeCompile = s => {
    matVerf.onBeforeCompile(s); Object.assign(s.uniforms, u);
    s.fragmentShader = 'uniform float aura,grijs,glimt; uniform vec3 kaura;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      float rnd1=1.-saturate(dot(normalize(vViewPosition),normal)); outgoingLight+=kaura*rnd1*rnd1*aura*1.25+diffuseColor.rgb*aura*.28;
      float sw=fract(vViewPosition.y*.34+vViewPosition.x*.2-glimt*.55); outgoingLight+=vec3(1.,.94,.72)*smoothstep(0.,.05,sw)*(1.-smoothstep(.05,.13,sw))*aura*.6;
      float gr=dot(outgoingLight,vec3(.3,.59,.11)); outgoingLight=mix(outgoingLight,vec3(gr*.82,gr*.92,gr*1.06),grijs);
      #include <opaque_fragment>`);
  };
  return m;
}

export class Gloed {
  constructor(w, boot, i) {
    this.w = w; this.boot = boot; this.i = i; this.niv = 0; this.doel = 0; this.puls = 0; this.grijs = 0; this.grijsDoel = 0; this.regen = false; this.wk = 0; this.solo = -1;
    const k = KLEUREN[i].map(x => new T.Color(x)); this.kl = KLEUREN[i];
    this.u = { aura: { value: 0 }, grijs: { value: 0 }, glimt: { value: 0 }, kaura: { value: new T.Color(['#ff8a2a', '#ffc52e'][i]) } };
    this.verf = [0, 1].map(() => ({ aura: { value: 0 }, grijs: this.u.grijs, glimt: this.u.glimt, kaura: this.u.kaura }));
    boot.man.forEach((p, j) => { const m = glimVerf(this.verf[j]); p.g.traverse(o => { if (o.isMesh) o.material = m; }); });
    const pl = new T.PlaneGeometry(1, 1); pl.translate(0, .5, 0);
    this.vlam = boot.man.map((p, j) => {
      const u = { t: { value: 0 }, n: { value: 0 }, z: { value: j * 7.3 + i * 3.1 }, a: { value: k[0] }, b: { value: k[1] }, c: { value: k[2] } };
      const m = new T.Mesh(pl, doorzichtig(`varying vec2 u; uniform float t,n,z; uniform vec3 a,b,c; ${RUIS}
        void main(){ float x=u.x*2.-1.,y=u.y; float q=ru(vec2(x*3.+z,y*2.1-t*2.1))*.62+ru(vec2(x*6.5-z,y*4.2-t*3.6))*.38;
          float br=mix(.5,.86,smoothstep(0.,.3,y))*pow(max(1.-y,0.),.6)*1.1; float v=br-abs(x)+(q-.55)*(.18+.95*y);
          float e=fwidth(v)*1.3; vec3 k=mix(a,b,smoothstep(.13-e,.13+e,v)); k=mix(k,c,smoothstep(.32-e,.32+e,v));
          float al=smoothstep(0.,e*1.6,v)*smoothstep(0.,.07,y)*smoothstep(.03,.3,n)*mix(.78,.94,n); if(al<.01)discard; gl_FragColor=vec4(k,al);
          #include <colorspace_fragment>
        }`, u)); m.u = u; m.renderOrder = 2; m.frustumCulled = false; w.scene.add(m); return m;
    });
    const su = this.su = { t: { value: 0 }, n: { value: 0 }, b: { value: k[1] }, c: { value: k[2] } };
    this.straal = new T.Mesh(new T.PlaneGeometry(1, 1), doorzichtig(`varying vec2 u; uniform float t,n; uniform vec3 b,c;
      void main(){ vec2 p=u*2.-1.; float r=length(p),h=atan(p.y,p.x)+t*.22; float s=sin(h*11.)+.4*sin(h*5.-t*.6); float e=fwidth(s)*1.2;
        float al=smoothstep(-e,e,s)*(1.-smoothstep(.2,1.,r))*n*.62; gl_FragColor=vec4(mix(c,b,smoothstep(.05,.6,r)),al);
        #include <colorspace_fragment>
      }`, su)); this.straal.renderOrder = 1; w.scene.add(this.straal);
    this.glint = Array.from({ length: 4 }, (_, j) => {
      const m = new T.Mesh(new T.PlaneGeometry(1, 1), doorzichtig(`varying vec2 u; void main(){ vec2 p=abs(u*2.-1.); float g=1.-pow(p.x,.36)-pow(p.y,.36); float al=smoothstep(0.,.06,g)+.4*pow(max(0.,1.-length(p)*1.5),2.); if(al<.02)discard; gl_FragColor=vec4(1.,.99,.9,min(al,1.)); }`, {}, { depthTest: false }));
      m.renderOrder = 9; m.visible = false; m.wacht = rnd(.2, 2); m.man = j % 2; w.scene.add(m); return m;
    });
    this.licht = new T.PointLight(['#ff9a3c', '#ffd23c'][i], 0, 9, 1.6); w.scene.add(this.licht);
    this.wolk = new T.Mesh(geo('wolk' + i), new T.MeshStandardMaterial({ color: '#7f8da6', roughness: 1, emissive: '#3f4d68', emissiveIntensity: .3 })); this.wolk.visible = false; w.scene.add(this.wolk);
  }
  leeg() { this.niv = this.doel = this.puls = this.grijs = this.grijsDoel = this.wk = 0; this.regen = false; this.solo = -1; this.wolk.visible = false; }
  midden(uit = V3()) { const a = this.boot.man[0].g.getWorldPosition(V3()), b = this.boot.man[1].g.getWorldPosition(V3()); return uit.addVectors(a, b).multiplyScalar(.5); }
  flits(k = 1) { this.puls = Math.max(this.puls, k); }
  // felle uitbarsting van sterren rond piraat j
  sterren(j, n = 14) { const p = this.boot.man[j].g.getWorldPosition(V3()); for (let i = 0; i < n; i++) { const a = i / n * 6.283; this.w.deeltje('ster', { x: p.x, y: p.y + 1.4, z: p.z + .6, vx: Math.cos(a) * rnd(3, 6), vy: Math.sin(a) * rnd(3, 6), vz: rnd(1), g: 1.5, r: rnd(.1, .24), l: rnd(.45, .8), c: [this.kl[1], this.kl[2], '#ffffff'][i % 3] }); } }
  glans(j, y = 1.5, r = 1.5, x = rnd(-.25, .25)) { const g = this.glint.find(q => q.man === j && !(q.l > 0)) || this.glint[j]; g.man = j; g.l = g.d = .7; g.y = y; g.x = x; g.r = r; g.visible = true; }
  update(dt) {
    const t = tijd.nu, c = this.w.cam, stoer = 1 - Math.exp(-7 * dt);
    this.niv = lerp(this.niv, this.doel, 1 - Math.exp(-3.2 * dt)); this.puls = Math.max(0, this.puls - dt * 1.9); this.grijs = lerp(this.grijs, this.grijsDoel, 1 - Math.exp(-3 * dt));
    const n = this.niv, f = n + this.puls * .4; this.u.grijs.value = this.grijs * .85; this.u.glimt.value = t;
    // stoere houding: armen breed, borst vooruit, kin omhoog
    for (const p of this.boot.man) { p.sk = lerp(p.sk || 0, p.wat === 'stoer' ? 1 : 0, stoer); if (p.sk > .01) { const s = p.sk, d = p.d, h = .05 * Math.sin(t * 2.2); d.armL.rotation.x = lerp(d.armL.rotation.x, .78 + h, s); d.armR.rotation.x = lerp(d.armR.rotation.x, -.78 - h, s); d.armL.rotation.z = lerp(d.armL.rotation.z, .3, s); d.armR.rotation.z = lerp(d.armR.rotation.z, .3, s); p.lijf.rotation.z += .13 * s; p.kop.rotation.z += .1 * s; } }
    this.boot.g.updateMatrixWorld(true); const naarCam = V3(c.position.x, 0, c.position.z), m = this.midden();
    this.boot.man.forEach((p, j) => {
      const v = this.vlam[j], q = p.g.getWorldPosition(V3()), zicht = p.g.visible && this.boot.g.visible && (this.solo < 0 || this.solo === j), nn = zicht ? f : 0; this.verf[j].aura.value = nn;
      v.visible = nn > .03; if (!v.visible) return; const r = naarCam.clone().setY(0).sub(V3(q.x, 0, q.z)).normalize();
      v.position.copy(q).addScaledVector(r, -.55); v.position.y -= .25; v.rotation.y = Math.atan2(r.x, r.z); v.scale.set(2.3 + 2.1 * nn, 2.9 + 3.1 * nn + .12 * Math.sin(t * 5 + j), 1); v.u.t.value = t * (1 + .5 * n); v.u.n.value = nn;
      if (Math.random() < dt * 15 * n) this.w.deeltje('ster', { x: q.x + rnd(-.9, .9), y: q.y + rnd(.1, 1.6), z: q.z + rnd(-.2, .8), vy: rnd(1.2, 3), g: -1.4, r: rnd(.05, .13), l: rnd(.5, 1), c: Math.random() < .5 ? this.kl[2] : this.kl[1] });
    });
    const s = this.straal, k = klem((f - .42) / .5) * (this.boot.g.visible ? 1 : 0), sm = this.solo < 0 ? m : this.boot.man[this.solo].g.getWorldPosition(V3()); s.visible = k > .01; if (s.visible) { s.quaternion.copy(c.quaternion); s.position.copy(sm); s.position.y += 1.5; s.position.addScaledVector(c.position.clone().sub(s.position).normalize(), -1.1); s.scale.setScalar(7 + 5 * k); this.su.t.value = t; this.su.n.value = k; }
    this.licht.position.set(sm.x, sm.y + 1.9, sm.z + 1.3); this.licht.intensity = f * 26 * (this.boot.g.visible ? 1 : 0);
    for (const g of this.glint) {
      if (g.l > 0) { g.l -= dt; const p = this.boot.man[g.man].g.getWorldPosition(V3()), u = 1 - g.l / g.d; g.position.copy(p); g.position.y += g.y; g.position.x += g.x; g.position.addScaledVector(c.position.clone().sub(g.position).normalize(), 1.1); g.quaternion.copy(c.quaternion); g.rotateZ(u * .9); g.scale.setScalar(Math.max(.001, Math.sin(Math.min(1, u) * Math.PI) * g.r)); g.visible = g.l > 0; }
      else { g.visible = false; if (n > .3 && (g.wacht -= dt * n) < 0) { g.wacht = rnd(.6, 2.4); if (this.solo < 0 || this.solo === g.man) this.glans(g.man, rnd(.7, 2.3), rnd(.5, 1)); } }
    }
    this.wk = lerp(this.wk, this.regen ? 1 : 0, 1 - Math.exp(-4 * dt)); const wo = this.wolk; wo.visible = this.wk > .02;
    if (wo.visible) { wo.position.set(m.x + .12 * Math.sin(t * 1.3), m.y + 3.05 + .08 * Math.sin(t * 2), m.z + 1.9); wo.scale.set(.46 * this.wk, .5 * this.wk, .4 * this.wk); if (this.regen && Math.random() < dt * 34) this.w.deeltje('nat', { x: m.x + rnd(-1.2, 1.2), y: m.y + 2.9, z: m.z + rnd(1, 2.1), vy: -2, g: 9, r: rnd(.035, .06), l: .62, c: '#bfe9ff' }); }
  }
}

// De aura die ervandoor gaat: een gouden ballonnetje met snor dat leegloopt en naar het andere team vliegt.
export class Vluchter {
  constructor(w) {
    this.w = w; const g = this.g = new T.Group(); g.visible = false; w.scene.add(g);
    const b = new T.Mesh(new T.SphereGeometry(.62, 28, 20), new T.MeshStandardMaterial({ color: '#ffc21f', emissive: '#ff9d0a', emissiveIntensity: .45, roughness: .25 })); b.scale.set(1, 1.1, 1); g.add(b);
    const punt = new T.Mesh(new T.ConeGeometry(.17, .26, 12), b.material); punt.position.y = -.76; g.add(punt);
    for (const k of ['ogen', 'snorL', 'snorR']) { const d = deel('p1_' + k, g); d.position.set(.44, k === 'ogen' ? .16 : -.12, 0); d.scale.setScalar(k === 'ogen' ? .95 : .62); }
    this.t = -1;
  }
  weg() { this.g.visible = false; this.t = -1; }
  start(van, naar, klaar, duur = 2.5) { this.van = van; this.naar = naar; this.klaar = klaar; this.duur = duur; this.t = 0; this.g.visible = true; this.kant = Math.sign(naar.x - van.x) || 1; }
  update(dt) {
    if (this.t < 0) return; this.t += dt; const u = klem(this.t / this.duur), g = this.g, op = uitrol(this.t / .35), a = u * 15, r = 1.7 * Math.sin(Math.PI * Math.min(1, u * 1.08));
    const v = g.position.clone(); g.position.lerpVectors(this.van, this.naar, zacht((u - .12) / .88)); g.position.x += Math.cos(a) * r * .8; g.position.y += 1.6 * Math.sin(u * Math.PI) + Math.sin(a) * r; g.position.z += 1.6 * Math.sin(u * Math.PI);
    g.scale.setScalar(op * lerp(1.25, .55, u) * (1 + .09 * Math.sin(this.t * 40))); g.rotation.set(0, -Math.PI / 2 + this.kant * .35, Math.sin(this.t * 21) * .45);
    if (this.t > .05) for (let i = 0; i < 2; i++) if (Math.random() < dt * 34) { const d = v.sub(g.position).normalize(); this.w.deeltje(i ? 'ster' : 'rook', { x: g.position.x, y: g.position.y - .3, z: g.position.z - .1, vx: d.x * 3 + rnd(-.5, .5), vy: d.y * 3, g: i ? 1 : -.4, r: i ? rnd(.08, .18) : rnd(.08, .18), groei: i ? 0 : .5, l: rnd(.4, .8), c: i ? '#ffd62e' : '#fff6dc' }); }
    if (u >= 1) { this.weg(); this.klaar && this.klaar(); }
  }
}
