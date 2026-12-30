// Twee scènes die alleen een speler op zijn eigen scherm ziet: de onthulling van zijn rol, en een droom terwijl hij slaapt.
// De droom wordt gekozen op het nummer van de nacht en van de speler. Hij zegt dus nooit iets over wat er die nacht echt gebeurt.
import * as T from '../basis/three.js?v=41';
import { Ronde } from '../basis/ronde.js?v=41';
import { lucht, kegel } from '../basis/decors.js?v=41';
import { V3, erbij, deel, lerp, klem, stuk, zacht, veer, uitrol, rnd, kies, tijd } from '../basis/kern.js?v=41';
import { ROLLEN } from '../basis/figuur.js?v=41';
import { uiterlijk, stralen, zon } from './spel.js?v=41';
import { Zzz } from './nacht.js?v=41';
import { lijst as mandL, data as mandD } from '../basis/mand.js?v=41';
erbij(mandL, mandD);
const weg = (r, f) => { if (!f) return; f.g.removeFromParent(); const i = r.f.indexOf(f); if (i >= 0) r.f.splice(i, 1); };

/* ---------- dit ben jij: eerst een silhouet, dan een draai en daar is je rol ---------- */
const TOON = { boef: ['#2a5fc4', '#1c4494', ['juich', 'dans', 'kijkom', 'dans']], snitch: ['#e0561a', '#a83a0a', ['sst', 'bel', 'kijkom', 'sst']], advocaat: ['#d99a24', '#a86f10', ['hamer', 'juich', 'hamer', 'kaart']], recherche: ['#1f9d5c', '#12703f', ['speur', 'denk', 'kijkom', 'speur']] };
export const ONTHUL = 1.75;   // na zoveel seconden zie je wie je bent. De tekst op het scherm wacht hierop (snitch.css, .rolkaart)
export class Onthul extends Ronde {
  maak() {
    const g = this.g; this.st = stralen(g, -5, '#24458f', '#182f6b'); const vl = new T.Mesh(new T.CylinderGeometry(4.4, 4.7, .5, 64), new T.MeshStandardMaterial({ color: '#fff0d8', roughness: .7 })); vl.position.y = -.25; g.add(vl); const gr = new T.Mesh(new T.CylinderGeometry(14, 14, .2, 48), this.gm = new T.MeshStandardMaterial({ color: '#182f6b', roughness: .9 })); gr.position.y = -.62; g.add(gr);
    this.z = zon(g, '#fff0dc', 2.2, [3, 9, 9]); this.h = new T.HemisphereLight('#c3d4ff', '#ff9a6a', 1.1); g.add(this.h); this.k = [-1, 1].map(s => { const k = kegel(g, .25, 2.2, 9, '#fff0c8', .3); k.position.set(s * 4.4, 8, -.6); k.rotation.z = -s * .55; return k; }); this.maats = [];
  }
  bijStart() { this.p.scene.background = new T.Color('#0a1a3c'); this.sl = 0; }
  bijStop() { this.p.eind.uniforms.flits.value = 0; }
  toon(v) {
    const ik = v.ik; if (!ik) return; const p = v.spelers.find(q => q.id === ik.id), k = [ik.id, ik.rol, p.kleur, (ik.maten || []).join()].join('/'); if (k === this.key) return; this.key = k; for (const f of [this.eerst, this.straks, ...this.maats]) weg(this, f); this.t = 0; this.sl = 0;
    const o = uiterlijk(ik.id, p.kleur), R = ROLLEN[ik.rol]; this.rol = ik.rol; this.eerst = this.figuur(o, 0, 0, 0, 0, 'kijkom'); this.straks = R ? this.figuur({ ...R, huid: o.huid || '#f2b48c', snor: o.snor, haar: ik.rol === 'advocaat' ? R.haar : o.haar }, 0, 0, 0) : this.eerst;
    if (ik.rol === 'snitch') this.tel = this.eerst.draagt('telefoon', 'L'); if (ik.rol === 'advocaat') { this.ham = this.straks.draagt('hamer'); this.map = this.straks.draagt('map', 'L'); this.map.position.set(-.06, -.2, .2); } if (ik.rol === 'recherche') this.loep = this.straks.draagt('loep'); if (ik.rol === 'boef') this.eerst.buit('stapel');
    const [a, b] = TOON[ik.rol]; this.kl = [new T.Color(a), new T.Color(b)]; this.maats = (ik.maten || []).map((id, i) => { const q = v.spelers.find(x => x.id === id), s = i % 2 ? -1 : 1, f = this.figuur(uiterlijk(id, q.kleur), s * 9, 0, -.9, -s * 1.3, 'ren'); f.px = s * (2.05 + Math.floor(i / 2) * 1.5); return f; });
  }
  loop(dt, t) {
    if (!this.eerst) return; const O = ONTHUL, u = this.st.material.uniforms, d = stuk(t, O - .55, O + .15), om = t > O - .2, na = t - O, vl = this.p.vlieg; u.t.value = t;
    const licht = om ? 1 : .1 + .04 * Math.sin(t * 20); this.z.intensity = 2.2 * licht; this.h.intensity = 1.1 * (om ? 1 : .16); if (this.kl) { u.a.value.set('#1a3475').lerp(this.kl[0], om ? 1 : 0); u.b.value.set('#12265a').lerp(this.kl[1], om ? 1 : 0); this.gm.color.copy(u.b.value); }
    this.k.forEach((k, i) => { k.rotation.z = (i ? 1 : -1) * (-.5 + .16 * Math.sin(t * 1.3 + i)); k.material.uniforms.s.value = om ? .3 : .12; });
    const draai = zacht(d) * Math.PI * 4, sch = 1 - .22 * Math.sin(Math.PI * d), P = TOON[this.rol][2], w = P[Math.floor(Math.max(0, na - .1) / 3.4) % 4];
    for (const f of new Set([this.eerst, this.straks])) { f.g.visible = f === (om ? this.straks : this.eerst); f.g.rotation.y = draai; f.g.scale.set(sch, 2 - sch, sch); f.g.position.y = 1.1 * Math.sin(Math.PI * d); if (f.wat !== (om ? w : 'kijkom')) f.doe(om ? w : 'kijkom'); }
    if (this.tel) this.tel.visible = om && w === 'bel' && this.rol === 'snitch'; if (this.ham && this.rol === 'advocaat') { this.ham.visible = w === 'hamer'; this.map.visible = w === 'kaart'; }
    if (om && !this.sl) { this.sl = 1; if (na < .6) { this.p.schok = .45; vl.wolk(0, .6, .6, 14, .4, '#fff0d8'); vl.sterren(0, 1.7, 1, 12, 5.5); if (this.rol === 'boef') vl.geld(0, 1.4, .5, 40, 8); else vl.confetti(0, 1.4, 1, 60); } } this.p.eind.uniforms.flits.value = na > -.2 ? .8 * klem(1 - (na + .2) / .35) : 0;
    this.maats.forEach((f, i) => { const s = Math.sign(f.px), q = stuk(t, O + 1.1 + i * .2, O + 2 + i * .2); f.g.visible = q > 0; f.zet(lerp(s * 9, f.px, uitrol(q)), 0, -.5, q < 1 ? -s * 1.35 : -s * .32); f.doe(q < 1 ? 'ren' : Math.floor(t / 2.6 + i) % 2 ? 'sst' : 'kijkom'); });
    const n = this.maats.length, xs = n && t > O + 1 ? [0, ...this.maats.map(f => f.px)] : [0], lo = Math.min(...xs), hi = Math.max(...xs), k = t < .1 ? 1 : 1 - Math.exp(-3 * dt); this.b_ = lerp(this.b_ || 4.2, hi - lo + (hi > lo ? 3.2 : 4.2), k); this.mx = lerp(this.mx || 0, (lo + hi) / 2, k); this.kader([this.mx + Math.sin(t * .4) * .5, 2, 10], [this.mx, 1.45, 0], this.b_, 3.7);
  }
}

/* ---------- welterusten: jouw boef valt in slaap, je duikt zijn droom in en daar regent het geld ----------
   De regels van het vangen staan in droomspel.js. Die krijgt deze scène mee als this.spel (zie studio.js). */
const DUIK = [1.5, 2.3];   // van zoveel tot zoveel seconden duikt de camera de droomwolk in
const WERELD = [['#2c57d8', '#ffa65e'], ['#5a3fc0', '#ff7a8a'], ['#1f7fb8', '#ffd66a'], ['#3a49b8', '#ff8f4a']];   // elke nacht een andere lucht
export class Droom extends Ronde {
  maak() {
    const g = this.g, wit = new T.MeshStandardMaterial({ color: '#e9efff', roughness: 1, emissive: '#7f97e6', emissiveIntensity: .42 }), bol = new T.SphereGeometry(1, 18, 12), M = new T.Matrix4(); this.kleuren = [new T.Color(), new T.Color()];
    const wolk = (n, waar, ouder) => { const m = new T.InstancedMesh(bol, wit, n); for (let i = 0; i < n; i++) { const [x, y, z, r] = waar(i); m.setMatrixAt(i, M.compose(V3(x, y, z), new T.Quaternion(), V3(r, r * .86, r))); } m.frustumCulled = false; ouder.add(m); return m; };
    const stralenvlak = (b, h, z, ouder, midden) => { const m = new T.Mesh(new T.CircleGeometry(1, 48), new T.ShaderMaterial({ depthWrite: false, uniforms: { t: { value: 0 }, a: { value: this.kleuren[0] }, b: { value: this.kleuren[1] } }, vertexShader: 'varying vec2 u; void main(){ u=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 u; uniform float t; uniform vec3 a,b; void main(){ vec3 k=mix(b,a,smoothstep(-.75,.55,u.y)); float q=fract(atan(u.y+${midden},u.x)/6.2832*16.+t*.1); k*=mix(1.,1.13,step(.5,q)); gl_FragColor=vec4(k,1.); }` })); m.scale.set(b, h, 1); m.position.z = z; m.renderOrder = -5; ouder.add(m); return m; };
    g.add(new T.HemisphereLight('#b9cbff', '#6a7fd0', 1.25)); const z = new T.DirectionalLight('#eaf0ff', 1.8); z.position.set(-4, 8, 9); g.add(z); this.warm = new T.PointLight('#ffb070', 14, 12, 1.5); g.add(this.warm);
    // buiten: hij slaapt op een wolk, met een droomwolk boven zijn hoofd
    const A = this.buiten = new T.Group(); g.add(A); this.lucht = lucht(A, { maan: [.17, -.2, -1], groot: .085, zak: .34 }); wolk(26, i => [(i - 12.5) * .62 + rnd(-.2, .2), -.72 + rnd(-.18, .18), 1.1 + (i % 3) * .45, rnd(.62, .95)], A);
    const c = this.c = new T.Group(); A.add(c); this.rand = wolk(20, i => { const a = i / 20 * Math.PI * 2; return [Math.cos(a) * 2.75, Math.sin(a) * 1.95, .1 + .25 * Math.sin(i * 2.4), .62 + .16 * Math.sin(i * 1.9)]; }, c); wolk(9, i => [(i - 4) * .56, -1.62 + .05 * Math.sin(i * 2), .95 + .1 * Math.cos(i * 2.2), .4 + .05 * Math.sin(i * 3.1)], c); this.vl = stralenvlak(2.85, 2.05, -.9, c, '.5'); this.n = new T.Group(); this.n.position.set(0, -1.32, .35); this.n.scale.setScalar(.86); c.add(this.n);
    this.staart = [.15, .24, .36].map(r => { const m = new T.Mesh(bol, wit); m.scale.setScalar(r); A.add(m); return m; }); this.z = new Zzz(A, 6); this.tr = deel('tralies', A); this.tr.visible = false;
    // binnen: de droom zelf, met vallend geld
    const B = this.binnen = new T.Group(); g.add(B); this.ver = stralenvlak(26, 17, -7, B, '.45'); this.ver.position.y = 4.4; this.bed = wolk(34, i => [(i - 16.5) * .55 + rnd(-.15, .15), -.78 + rnd(-.12, .1), -.6 + (i % 4) * .62, rnd(.6, .82)], B);
    this.drijf = Array.from({ length: 5 }, (_, i) => { const w = new T.Group(); wolk(5, k => [(k - 2) * .62, .16 * Math.sin(k * 2.1 + i), 0, .42 + .22 * Math.sin((k + .5) / 5 * Math.PI)], w); w.position.set(rnd(-6, 6), 1.8 + i * 1.25, -4.6 - (i % 2) * .8); w.v = .16 + .08 * i; B.add(w); return w; });
    this.mand = deel('mand', B); this.pot = { biljet: [], stapel: [], goud: [], zak: [] };
  }
  bijStart() { this.duikt = 0; this.wit = 0; const s = this.spel; s?.nacht(this.v?.nacht || 1); if (s) s.d.L = []; this.lach = 0; }
  bijStop() { this.p.eind.uniforms.flits.value = 0; }
  toon(v) {
    const p = v.spelers.find(q => q.id === v.ik?.id); if (!p) return; const k = p.id + p.kleur; this.cel = v.ik.staat === 'cel'; const [a, b] = WERELD[(v.nacht || 1) % 4]; this.kleuren[0].set(a); this.kleuren[1].set(b); if (k === this.key) return; this.key = k; for (const f of [this.ik, this.mini, this.vang]) weg(this, f); const o = uiterlijk(p.id, p.kleur);
    this.ik = this.figuur(o, 0, 0, 0, 0, 'slaap'); this.buiten.add(this.ik.g); this.mini = this.figuur(o, 0, 0, 0, 0, 'dans'); this.n.add(this.mini.g); this.vang = this.figuur(o, 0, 0, 0, 0, 'rust'); this.binnen.add(this.vang.g); this.mand.removeFromParent(); this.mand.material = this.vang.stof; this.mand.position.set(0, .28, .78); this.vang.romp.add(this.mand); this.vang.draag = true; this.vang.extra = w => { w.hL = [.66, 1.12, .7]; w.hR = [.66, 1.12, .7]; w.pL = w.pR = [1, -.6, -.4]; };
  }
  loop(dt, t) {
    if (!this.ik) return; const as = this.p.cam.aspect, L = zacht(stuk(as, .95, 1.5)), vl = this.p.vlieg, [d0, d1] = DUIK, in_ = t >= d1; this.buiten.visible = !in_; this.binnen.visible = in_; this.ik.g.visible = this.mini.g.visible = !in_; this.vang.g.visible = in_; this.vl.material.uniforms.t.value = this.ver.material.uniforms.t.value = t;
    this.p.eind.uniforms.flits.value = in_ ? .95 * (1 - stuk(t, d1, d1 + .45)) : .95 * zacht(stuk(t, d1 - .3, d1)); if (!in_) return this.slaap(dt, t, as, L, zacht(stuk(t, d0, d1)));
    // het veld is zo breed als het scherm toelaat, tussen 2,5 en 4,6 meter naar elke kant
    if (!this.duikt) { this.duikt = 1; vl.stop(); } const hoog = 7, B = klem(hoog * as / 2, 2.5, 4.6), s = this.spel, F = this.vang; if (s) s.stap(dt, B); const d = s?.d || { x: 0, vx: 0, L: [] }, snel = Math.abs(d.vx) > 1.1; F.zet(d.x, .05, 0, klem(d.vx * .11, -.75, .75)); F.tempo = 15; F.doe(snel ? 'ren' : this.lach > 0 ? 'juich' : 'rust'); this.lach -= dt; const hg = d.L.filter(q => q.y > 2 && q.y < 5.5).sort((a, b) => a.y - b.y)[0]; F.kijk = [hg ? klem((hg.x - d.x) * .35, -.9, .9) : 0, .85]; this.mand.rotation.z = lerp(this.mand.rotation.z, klem(-d.vx * .025, -.16, .16), .2);
    for (const n in this.pot) { const P = this.pot[n]; let i = 0; for (const q of d.L) { if (q.soort !== n) continue; const m = P[i] ||= deel(n, this.binnen); i++; m.visible = true; m.position.set(q.x, q.y, .78); if (n === 'biljet') { m.scale.setScalar(1.5); m.rotation.set(1 + .5 * Math.sin(q.r), .4, .5 * Math.sin(q.r * .8)); } else { m.scale.setScalar(n === 'zak' ? 1 : 1.35); m.rotation.set(.35 + .25 * Math.sin(q.r), q.r * .5, .3 * Math.sin(q.r)); } } for (; i < P.length; i++) P[i].visible = false; }
    this.drijf.forEach(w => { w.position.x += w.v * dt; if (w.position.x > B + 6) w.position.x = -B - 6; }); this.warm.position.set(0, 4, 5); this.kader([Math.sin(t * .3) * .25, 3.6, 15], [0, hoog / 2 - .62, 0], B * 2, hoog);
  }
  /* een geldstuk gevangen: sterretjes uit de mand */
  raak(q, w) { const v = this.p.vlieg; v.sterren(q.x, 1.6, 1.2, w >= 2500 ? 12 : w >= 500 ? 6 : 3, w >= 2500 ? 4.4 : 2.8); if (w >= 2500) { v.geld(q.x, 1.6, 1, 12, 5, 0); this.p.schok = .3; this.lach = .9; } }
  mis(q) { this.p.vlieg.wolk(q.x, .1, 1, 3, .16, '#ffffff'); }
  slaap(dt, t, as, L, zoom) {
    const ix = lerp(-1.25, -3.2, L), iy = lerp(-1.5, -1.25, L), vl = this.p.vlieg; this.ik.g.scale.setScalar(1.34); this.lucht.material.uniforms.mr.value.set(...(L > .5 ? [-.33, .15, -1] : [.17, -.215, -1])).normalize(); this.ik.zet(ix, iy + .05 * Math.sin(t * 1.5), .5, lerp(.25, .32, L)); this.ik.doe('slaap'); this.z.update([this.ik]); this.z.z.forEach(m => { m.position.x -= .1; m.position.y += .7; m.scale.multiplyScalar(1.5); });
    const cx = lerp(.45, 1.35, L), cy = lerp(4.55, 2.55, L) + .07 * Math.sin(t * .8), op = veer(stuk(t, .15, 1)); this.c.position.set(cx, cy, -.6); this.c.scale.setScalar(Math.max(.001, op)); this.rand.rotation.z = .03 * Math.sin(t * .6); this.staart.forEach((b, i) => { const u = [.12, .36, .66][i]; b.position.set(lerp(ix + 1.15, cx + lerp(-1.5, -2.5, L), u), lerp(iy + 2.75, cy + lerp(-2.2, -1.1, L), u) + .06 * Math.sin(t * 1.7 + i), .3); b.visible = t > i * .1; });
    this.tr.visible = this.cel; if (this.cel) { this.tr.position.set(ix, iy - .1, 1.9); this.tr.scale.set(.46, .78, .6); }
    this.mini.doe('dans'); if (op > .8 && Math.random() < dt * 12) vl.een('biljet', { x: cx + rnd(-1.8, 1.8), y: cy + 1.5, z: rnd(-.6, .4), vy: -.6, g: 3, l: 2.2, dwarrel: 1, r: rnd(.34, .5), grond: cy - 1.2 }); this.warm.position.set(cx, cy, 3);
    this.kader([lerp(Math.sin(t * .25) * .35, cx, zoom), lerp(lerp(3.1, 2.4, L), cy, zoom), 13], [lerp(lerp(0, -.35, L), cx, zoom), lerp(lerp(3.05, 1.95, L), cy, zoom), 0], lerp(lerp(6.9, 10.4, L), 2.4, zoom), lerp(lerp(8.1, 5.9, L), 1.6, zoom));
  }
}
