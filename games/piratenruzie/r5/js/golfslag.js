// De reuzengolf uit de beginanimatie, gemaakt met three.js in de kleuren van onze zee.
import * as T from '../../basis/three.js?v=43';
import { V3, tijd, rnd, lerp, klem } from '../../basis/wereld.js?v=43';

const H = 13.5, D = 3.1, B = 46;    // hoogte, diepte, halve breedte
// Doorsnede van achter naar voor: aanloop, top, omkrullende rand, holle voorkant, voet.
const LIJN = [[-11, -.12], [-7, .12], [-4.2, .42], [-2, .78], [-.5, .97], [.7, 1], [1.7, .9], [2.35, .7], [2.05, .68], [1.35, .76], [.55, .7], [0, .52], [.05, .3], [.8, .11], [2.4, 0], [4.4, -.1]];
const RAND = 7 / 15;                 // waar op de lijn de krul zit

export class Reuzengolf {
  constructor(w) {
    this.w = w; const g = this.g = new T.Group(); g.visible = false; w.scene.add(g);
    const c = new T.CatmullRomCurve3(LIJN.map(([z, y]) => V3(0, y * H, z * D)), false, 'centripetal'), nx = 110, ns = 64, p = [], s = [], ix = [];
    this.top = x => 1 - .42 * (x / B) ** 2 + .05 * Math.sin(x * .33) + .03 * Math.sin(x * .9 + 1);
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ns; j++) { const x = (i / nx * 2 - 1) * B, q = c.getPoint(j / ns); p.push(x + .5 * Math.sin(j * .3 + x * .4), q.y * this.top(x), q.z + 1.2 * Math.sin(x * .16) + 3 * (x / B) ** 2); s.push(j / ns, x); }
    for (let i = 0; i < nx; i++) for (let j = 0; j < ns; j++) { const a = i * (ns + 1) + j, b = a + ns + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(p, 3)); ge.setAttribute('s', new T.Float32BufferAttribute(s, 2)); ge.setIndex(ix); ge.computeVertexNormals();
    const z = w.zeem.uniforms, u = this.u = { t: { value: 0 }, diep: z.diep, licht: z.licht, rand: z.rand };
    this.vlak = new T.Mesh(ge, new T.ShaderMaterial({
      side: T.DoubleSide, uniforms: u,
      vertexShader: 'attribute vec2 s; varying vec2 q; varying vec3 n; varying float h; uniform float t; void main(){ q=s; n=normalize(mat3(modelMatrix)*normal); vec3 p=position; p.y+=.25*sin(p.x*.8+t*3.)*smoothstep(.1,.4,s.x); h=p.y/13.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
      fragmentShader: `varying vec2 q; varying vec3 n; varying float h; uniform float t; uniform vec3 diep,licht,rand;
        void main(){ vec3 m=normalize(n)*(gl_FrontFacing?1.:-1.); float l=dot(m,normalize(vec3(-.4,.7,.6)))*.5+.5; float s=q.x,x=q.y;
          float voor=smoothstep(.46,.5,s); vec3 c=mix(diep*.8,licht,smoothstep(.15,1.05,h*.75+l*.35)); c=mix(c,licht*1.12+.08,voor*smoothstep(.35,.85,h)*.6);
          float w1=x*2.1+1.1*sin(s*9.+x*.35)+.4*sin(s*23.+x); float st=smoothstep(.72,.8,sin(w1+t*.6))*(.25+.75*smoothstep(.0,.5,h)); c=mix(c,vec3(.8,1.,.98),st*.42);
          float w2=x*.9+2.*sin(s*5.-x*.2); c=mix(c,diep,smoothstep(.55,.7,sin(w2-t*.5))*.28*(1.-voor*.4));
          float r=abs(s-.47)-.035-.018*sin(x*2.7+t*4.)-.014*sin(x*6.1-t*5.); c=mix(c,vec3(.97,1.,1.),1.-smoothstep(0.,.012,r));
          float v=s-.885+.012*sin(x*1.3+t*4.)+.007*sin(x*3.1-t*3.); c=mix(c,vec3(.95,1.,1.),smoothstep(0.,.03,v)*.9);
          c=mix(c,rand,.06); gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }` })); this.vlak.frustumCulled = false; g.add(this.vlak);
    // dikke schuimbollen op de krul en langs de voet
    const n = 300, sch = this.schuim = new T.InstancedMesh(new T.SphereGeometry(1, 14, 10), w.d.nat.material, n); sch.frustumCulled = false; g.add(sch);
    this.b = Array.from({ length: n }, (_, i) => { const x = rnd(-B, B), voet = i % 4 === 0, q = c.getPoint(voet ? rnd(.88, .95) : RAND + rnd(-.05, .015)); return { x, y: q.y * this.top(x), z: q.z + 1.2 * Math.sin(x * .16) + 3 * (x / B) ** 2 + rnd(-.3, .4), r: voet ? rnd(.4, 1) : rnd(.35, 1.05), f: rnd(6.28) }; });
    this.o = new T.Object3D(); this.hoog = 0;
  }
  zet(z, hoog) { this.g.visible = hoog > .01; this.g.position.set(0, -.6, z); this.hoog = hoog; this.g.scale.set(1, Math.max(.01, hoog), 1); }
  weg() { this.g.visible = false; }
  update(dt) {
    if (!this.g.visible) return; const t = tijd.nu, o = this.o; this.u.t.value = t;
    this.b.forEach((b, i) => { const r = b.r * (1 + .2 * Math.sin(t * 6 + b.f)); o.position.set(b.x, b.y + .3 * Math.sin(t * 5 + b.f), b.z); o.scale.set(r, r / Math.max(.4, this.hoog), r); o.updateMatrix(); this.schuim.setMatrixAt(i, o.matrix); }); this.schuim.instanceMatrix.needsUpdate = true;
    if (this.hoog > .5) for (let i = 0; i < 5; i++) if (Math.random() < dt * 40) { const x = rnd(-14, 14); this.w.deeltje('nat', { x, y: H * this.hoog * .85, z: this.g.position.z + 2.3 * D, vx: rnd(-1, 1), vy: rnd(0, 4), vz: rnd(2, 6), r: rnd(.08, .26), l: rnd(.6, 1.2), c: '#eafcff', water: 1 }); }
  }
}
