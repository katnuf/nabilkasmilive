// De plekken: de straat voor de bank, het hol en de line-up. Elke plek is een groep met eigen licht en lucht.
import * as T from './three.js?v=42';
import { V3, deel, geo, verf, veel, vlak, info, tijd, klem, lerp, rnd, rand, matVerf } from './kern.js?v=42';
export const LUCHT = { boven: '#0b1c4e', midden: '#2c4fa6', onder: '#ff7f3a' };
/* nachtlucht: donkerblauw boven, oranje gloed van de stad onderaan, sterren en een grote maan */
export function lucht(ouder, { maan = [-.3, .3, -1], groot = .115, zak = 0 } = {}) {
  const m = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color(LUCHT.boven) }, b: { value: new T.Color(LUCHT.midden) }, c: { value: new T.Color(LUCHT.onder) }, mr: { value: V3(...maan).normalize() }, g: { value: groot }, zak: { value: zak }, t: tijd2 },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 q=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=q; gl_Position.z=gl_Position.w*.99995; }',
    fragmentShader: `varying vec3 d; uniform vec3 a,b,c,mr; uniform float g,t,zak; float h(vec3 p){ return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.5453); }
      void main(){ vec3 n=normalize(d); float y=max(n.y+zak,0.); vec3 k=mix(c,b,smoothstep(-.02,.2,y)); k=mix(k,a,smoothstep(.12,.62,y));
        vec3 q=n*46.,i=floor(q),f=fract(q)-.5; float r=h(i); vec3 o=(vec3(h(i+1.7),h(i+3.1),h(i+5.3))-.5)*.6; float s=smoothstep(.09,.02,length(f-o))*step(.955,r)*smoothstep(.1,.3,y); k+=s*(.55+.45*sin(t*2.+r*90.))*vec3(1.,.95,.85);
        float m=acos(clamp(dot(n,mr),-1.,1.)); vec3 u=normalize(cross(vec3(0.,1.,0.),mr)),v=cross(mr,u); vec2 p=vec2(dot(n,u),dot(n,v))/g;
        float mv=1.; mv-=.07*smoothstep(.22,.16,length(p-vec2(-.45,.4)))+.07*smoothstep(.3,.24,length(p-vec2(.4,.45)))+.06*smoothstep(.16,.1,length(p-vec2(.1,-.62)));
        float sx=abs(p.x); float sn=smoothstep(.05,.0,abs(p.y+.12-(.1*cos(sx*4.6)+.30*sx*sx*sx))-.15*(1.-sx*1.25))*step(sx,.8); mv-=.17*sn;
        k+=vec3(1.,.82,.55)*exp(-max(m-g,0.)*6.)*.32; k=mix(k,vec3(1.18,1.05,.84)*mv,smoothstep(g,g-.004,m)); gl_FragColor=vec4(k,1.); }` });
  const l = new T.Mesh(new T.SphereGeometry(200, 32, 24), m); l.frustumCulled = false; l.renderOrder = -10; ouder.add(l); return l;
}
const tijd2 = { value: 0 };
function schijn(kl, kracht, x, y, z, bereik, ouder) { const l = new T.PointLight(kl, kracht, bereik, 1.6); l.position.set(x, y, z); ouder.add(l); return l; }
function zon(kl, kracht, van, naar, vak, ouder, maat = 2048) { const z = new T.DirectionalLight(kl, kracht); z.position.set(...van); z.target.position.set(...naar); z.castShadow = true; z.shadow.mapSize.set(maat, maat); Object.assign(z.shadow.camera, { left: -vak, right: vak, top: vak, bottom: -vak, near: 1, far: 70 }); z.shadow.bias = -.0004; z.shadow.normalBias = .035; z.shadow.radius = 4; ouder.add(z, z.target); return z; }
/* lichtkegel die je ziet hangen in de lucht */
export function kegel(ouder, r0, r1, h, kl = '#ffbf7a', sterk = .3) {
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: new T.Color(kl) }, s: { value: sterk } }, vertexShader: 'varying vec2 u; varying float r; void main(){ u=uv; vec4 p=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*normal); r=abs(dot(n,normalize(-p.xyz))); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec2 u; varying float r; uniform vec3 k; uniform float s; void main(){ gl_FragColor=vec4(k*s*pow(u.y,1.6)*pow(r,1.8),1.); }' });
  const g = new T.CylinderGeometry(r0, r1, h, 48, 1, true); g.translate(0, -h / 2, 0); const q = new T.Mesh(g, m); q.renderOrder = 5; ouder.add(q); return q;
}
/* zachte plas licht op de grond of tegen de muur */
export function plas(ouder, x, y, z, r, kl, sterk = .5, op = true) {
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: new T.Color(kl) }, s: { value: sterk } }, vertexShader: 'varying vec2 u; void main(){ u=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform vec3 k; uniform float s; void main(){ float d=max(0.,1.-length(u)*2.); gl_FragColor=vec4(k*s*d*d,1.); }' });
  const q = new T.Mesh(new T.PlaneGeometry(r * 2, r * 2), m); if (op) q.rotation.x = -Math.PI / 2; q.position.set(x, y, z); q.renderOrder = 4; ouder.add(q); return q;
}
class Plek { constructor(p) { this.p = p; this.g = new T.Group(); this.g.visible = false; p.scene.add(this.g); } aan(j) { this.g.visible = j; if (j) { rand.links.value.set(this.randL || '#4a8dff'); rand.rechts.value.set(this.randR || '#ff7a2a'); this.p.scene.background = this.achter || null; this.p.scene.fog = this.mist || null; } } update() { tijd2.value = tijd.nu; } }

export class Straat extends Plek {
  constructor(p) {
    super(p); const g = this.g; this.mist = new T.Fog('#3a5cb8', 34, 130); lucht(g); deel('weg', g, matVerf, false); deel('stoep', g, matVerf, false); this.bank = deel('bank', g); this.bank.position.set(0, .16, -3.6);
    for (const [n, x, z, s] of [['pand1', -9.6, -3.4, 1], ['pand2', -15.4, -3.8, 1], ['pand5', -21, -3.4, 1], ['pand4', 9.8, -3.4, 1], ['pand3', 15.1, -3.6, 1], ['pand2', 20.6, -3.4, 1]]) { const m = deel(n, g); m.position.set(x, .16, z); m.scale.setScalar(s); }
    const R = [[-34, 1, 0], [-28, 0, 0], [-23, 2, -6], [-18.5, 1, -2], [-13, 0, -7], [-8.5, 2, -3], [-3.4, 1, -8], [2, 0, -5], [6.5, 2, -9], [11, 1, -3], [16, 0, -8], [21, 2, -2], [25, 1, -7], [30, 0, -3], [36, 1, -5]]; for (const [x, k, z] of R) { const m = deel('flat' + (k + 1), g, matVerf, false); m.position.set(x, -1, -24 + z); m.scale.setScalar(1.25); }
    this.deur = [1, -1].map(s => { const q = new T.Group(); q.position.set(-1.25 * s, 1.4, -4.55); q.scale.x = s; deel('bankdeur', q); g.add(q); return q; });
    for (const x of [-6.9, 6.9]) { const l = deel('lantaarn', g); l.position.set(x, .16, 1.9); const k = kegel(g, .3, 2.1, 4.6, '#ffbf7a', .16); k.position.set(x, 4.7, 2.65); plas(g, x, .2, 2.65, 3.2, '#ff9a4a', .55); }
    const kr = deel('kraan', g); kr.position.set(4.6, .16, 2.3); this.alarm = deel('alarm', g); this.alarm.position.set(0, 6.05, -4.62); this.alarm.visible = false; this.auto = [0, 1].map(() => auto(g));
    this.maan = zon('#b9ceff', 2.1, [-9, 14, 19], [0, 1, 1], 15, g); g.add(new T.HemisphereLight('#8fabff', '#d98a78', 1.25)); this.deurlicht = schijn('#ffb45a', 0, 0, 3.4, -1.2, 13, g); this.deurplas = plas(g, 0, .19, 1.6, 4.4, '#ffb45a', 0); schijn('#ff9a4a', 9, -6.9, 4.2, 3.2, 10, g); schijn('#ff9a4a', 9, 6.9, 4.2, 3.2, 10, g);
    this.rood = schijn('#ff2a2a', 0, 0, 5.4, -2.6, 14, g); this.sirene = [schijn('#2f7bff', 0, -9, 2.4, 7, 20, g), schijn('#2f7bff', 0, 9, 2.4, 7, 20, g)]; this.open = 0; this.loeit = 0;
    this.zoek = [0, 1].map(i => { const k = kegel(g, 4.6, .25, 34, '#9fc0ff', .15); k.geometry.translate(0, 34, 0); k.position.set(i ? 13 : -13, 6, -17); k.material.uniforms.s.value = .15; k.scale.y = 1; k.material.fragmentShader = k.material.fragmentShader.replace('pow(u.y,1.6)', 'pow(1.-u.y,1.4)'); return k; });
  }
  update(dt) {
    super.update(dt); const t = tijd.nu; this.deur.forEach(d => { d.rotation.y = -11.1 * this.open; }); this.deurlicht.intensity = 13 * this.open; this.deurplas.material.uniforms.s.value = 1.1 * this.open; this.alarm.visible = this.loeit > 0; const f = Math.max(0, Math.sin(t * 9)); this.rood.intensity = this.loeit * f * 14; this.alarm.scale.setScalar(1 + .12 * f * this.loeit);
    this.auto.forEach((a, i) => { const b = Math.sin(t * 13 + i) > 0; a.blauw.visible = !a.aan || b; a.rood.visible = !a.aan || !b; this.sirene[i].intensity = a.aan ? (b ? 26 : 10) : 0; this.sirene[i].position.set(a.g.position.x, 2.7, a.g.position.z + .6); a.g.visible = a.aan; }); this.zoek.forEach((k, i) => { k.rotation.z = (i ? 1 : -1) * (.32 + .28 * Math.sin(t * .5 + i * 2)); k.rotation.x = -.1 + .08 * Math.sin(t * .37 + i); });
  }
}
export function auto(ouder) { const g = new T.Group(); deel('auto', g); const o = { g, wiel: [], aan: false }; o.blauw = deel('auto_blauw', g, matVerf, false); o.rood = deel('auto_rood', g, matVerf, false); for (const x of [-1.25, 1.3]) for (const s of [1, -1]) { const w = deel('wiel', g); w.position.set(x, .42, .74 * s); w.rotation.y = s > 0 ? Math.PI : 0; o.wiel.push(w); } g.scale.setScalar(1.25); ouder.add(g); return o; }

export class Hol extends Plek {
  constructor(p) {
    super(p); const g = this.g; const achter = new T.Group(); g.add(achter); lucht(achter, { maan: [-.262, .036, -1], groot: .052, zak: .14 }); for (const [x, k, z] of [[-14, 1, -9], [-11, 0, -7], [-7.6, 2, -9], [-4, 1, -8]]) { const m = deel('flat' + (k + 1), achter, matVerf, false); m.position.set(x, -12.5, -9 + z); }
    for (const n of ['hol_muur', 'hol_plint', 'hol_raam', 'bord', 'buizen', 'neon_bord', 'hol_plafond']) deel(n, g); this.neon = [deel('neon', g, this.neonstof = verf({ gloed: 1.7 }), false), deel('neon_tekst', g, this.neonstof, false)]; deel('hol_vloer', g, matVerf, false); deel('hol_kleed', g, matVerf, false).position.z = .4;
    const voor = vlak(60, 40, new T.MeshBasicMaterial({ color: '#160f22' })); voor.rotation.x = -Math.PI / 2; voor.position.set(0, -.12, 24); g.add(voor);
    for (const s of [1, -1]) { const z = deel('hol_zij', g); z.position.set(8.5 * s, 0, 0); z.rotation.y = -s * Math.PI / 2; const y = deel('hol_zij', g, matVerf, false); y.position.set(8.52 * s, 0, 10); y.rotation.y = -s * Math.PI / 2; }
    this.deur = deel('deur', g); this.deur.position.set(8.4, 0, 1.2); this.deur.rotation.y = -Math.PI / 2; const kl = deel('kluis', g); kl.position.set(-7.1, 0, -3.9); kl.rotation.y = .35; const ra = deel('radio', g); ra.position.set(-7.1, 1.97, -3.9); ra.rotation.y = .4;
    const pl = deel('plank', g); pl.position.set(.2, 3.35, -4.95); veel('goud', [[-.9, 3.48, -4.6, .1], [-.35, 3.48, -4.6, -.1], [-.62, 3.62, -4.6, 0]], g); veel('stapel', [[.5, 3.41, -4.6, .2], [1.1, 3.41, -4.6, -.2]], g);
    veel('zak', [[7.2, 0, -3.8, .3, 1.35], [6.1, 0, -4.2, -.4, 1.1], [7.6, 0, -2.6, 1, 1.1], [-7.5, 0, -1.9, .6, 1.25], [-7.7, 0, -.7, 1.4, 1]], g); veel('krat', [[5.0, 0, -4.35, .1, 1.1], [-5.5, 0, -4.4, -.15, 1.15], [-5.45, .66, -4.4, .25, .95]], g);
    this.tafel = deel('tafel', g); this.tafel.position.set(0, 0, .5); this.berg = deel('berg', g); this.berg.position.set(0, 1.19, .5); const tg = veel('goud', [[-1.95, 1.25, .75, .5], [1.9, 1.25, .2, -.4], [2.15, 1.25, .55, .3]], g); this.tafelspul = [this.tafel, this.berg, tg];
    const los = []; for (let i = 0; i < 26; i++) los.push([rnd(-6.5, 6.5), .045 + rnd(.02), rnd(-2.5, 4.4), rnd(6.28), rnd(.8, 1.05)]); veel('biljet', los, g, verf({ side: T.DoubleSide }), false);
    this.lamp = new T.Group(); this.lamp.position.set(0, 9.6, .5); g.add(this.lamp); this.lampstof = verf({ gloed: 2.2 }); const l = deel('lamp', this.lamp, this.lampstof, false); l.position.y = -3.6; this.kegel = kegel(this.lamp, .9, 4.6, 5, '#ffb870', .22); this.kegel.position.y = -3.55;
    this.licht = new T.SpotLight('#ffd3a0', 150, 16, 1.12, .55, 1.25); this.licht.position.set(0, 7.4, 1.6); this.licht.target.position.set(0, 0, .4); this.licht.castShadow = true; this.licht.shadow.mapSize.set(2048, 2048); this.licht.shadow.bias = -.0004; this.licht.shadow.normalBias = .03; this.licht.shadow.radius = 4; g.add(this.licht, this.licht.target);
    this.voor = new T.DirectionalLight('#ffe3c4', 1.1); this.voor.position.set(2, 5, 12); this.hemel = new T.HemisphereLight('#7d9cff', '#ff8a4a', 1); this.neonlicht = schijn('#ff6a1a', 16, .2, 5.2, -3.7, 8, g); this.maanlicht = zon('#8fb4ff', .5, [-13, 11, -13], [1, 0, 1], 9, g, 1024); this.maanvul = schijn('#6f9cff', 6, -4.4, 4, -2.6, 9, g); g.add(this.voor, this.hemel); this.maanlicht.castShadow = false; this.nacht = this.n = 0;
    this.straal = kegel(g, 1.55, 2.5, 9.5, '#8fb8ff', 0); this.straal.position.set(-5, 4.1, -4.9); this.straal.quaternion.setFromUnitVectors(V3(0, -1, 0), V3(.52, -.42, .74).normalize()); this.straalplas = plas(g, -.9, .06, 1.6, 3.3, '#6f9cff', 0);
  }
  /* plekken rond de tafel voor n spelers. Vanaf 9 staat een deel op kratten achter de rest. */
  plekken(n) {
    const uit = [], rij = (k, r, hoog, van) => { for (let i = 0; i < k; i++) { const q = k > 1 ? i / (k - 1) * 2 - 1 : 0, x = q * r, z = .35 - van * Math.sqrt(Math.max(0, 1 - (x / (r * 1.06)) ** 2)); uit.push({ x, y: hoog, z, r: -q * .75 }); } };
    if (n <= 8) rij(n, Math.min(4.9, .72 * n), 0, 2.55); else { const v = Math.ceil(n / 2) + 1; rij(v, 4.9, 0, 2.3); rij(n - v, 3.5, .72, 3.75); } return uit;
  }
  /* nacht 0 = lamp aan, 1 = lamp uit en maanlicht door het raam */
  update(dt) {
    super.update(dt); const n = this.n = lerp(this.n, this.nacht, 1 - Math.exp(-3.2 * dt)), t = tijd.nu; this.lamp.rotation.z = .035 * Math.sin(t * .9); this.licht.position.x = -Math.sin(this.lamp.rotation.z) * -5;
    this.licht.intensity = lerp(40, 0, n); this.kegel.material.uniforms.s.value = lerp(.2, 0, n); this.lampstof.u.gloed.value = lerp(1.5, .16, n); this.voor.intensity = lerp(1.25, .42, n); this.voor.color.set('#ffe3c4').lerp(_k.set('#7fa6ff'), n); this.hemel.intensity = lerp(1, .5, n); this.hemel.groundColor.set('#ff8a4a').lerp(_k.set('#33509e'), n);
    this.neonlicht.intensity = lerp(5, 5, n) * (Math.sin(t * 31) * Math.sin(t * 2.3) > .93 ? .4 : 1); this.maanvul.intensity = lerp(2, 7, n); this.maanlicht.intensity = lerp(.2, 1.7, n); this.straal.material.uniforms.s.value = .62 * n; this.straalplas.material.uniforms.s.value = .8 * n;
  }
}
const _k = new T.Color();
export class Lineup extends Plek {
  constructor(p) {
    super(p); const g = this.g; this.achter = new T.Color('#16285c'); deel('meetwand', g, matVerf, false).position.z = -.9; deel('podium', g, matVerf, false).position.z = -.9; this.zon = zon('#fff1dc', 2.1, [3, 9, 12], [0, 1, 0], 9, g); g.add(new T.HemisphereLight('#a9c0ff', '#ff9a5a', .95)); schijn('#ff7a2a', 14, 6.4, 2.6, 3.4, 9, g); schijn('#3f7dff', 14, -6.4, 2.6, 3.4, 9, g);
    this.vlekken = [-3.45, -1.15, 1.15, 3.45].map(x => plas(g, x, 2.1, -.84, 1.9, '#ffcf9a', .18, false));
  }
}
