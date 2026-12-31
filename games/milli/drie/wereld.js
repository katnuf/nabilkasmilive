// DE STUDIO VAN WIE WIL EEN MILLIE in 3D: de toren van reuzenmunten, het publiek, de lampen en alle animaties. Bewust geen poppetje voor de speler: de camera's zijn de spelers.
// zet(stand) = hoe het nu is. speel(naam, sinds) = een animatie. plek = waar de toren in beeld staat (deel van het beeld, 0 tot 1).
import * as T from './three.js?v=48';
import { Podium, V3, deel, verf, geo, klem, lerp, zacht, veer, uitrol, stuk, rnd, tijd } from './kern.js?v=48';
export const DUUR = { start: 6.4, laatste: 6.4, ff: 3.6, chat: 3.6, nabil: 3.6, pas: 3.6, goed: 1.7, fout: 3.0, stop: 3.4, win: 8 };
const H = .46, FEEST = [3, 7], S = Math.sin, C = Math.cos, PI = Math.PI;
const kl = new T.Color();
const stuiter = t => { t = klem(t); return t < .6 ? (t / .6) ** 2 : 1 - .16 * S((t - .6) / .4 * PI); };

export class Wereld {
  constructor(canvas, { licht = false } = {}) {
    const p = this.p = new Podium(canvas, { gloed: .42, licht }), s = p.scene; this.licht = licht; s.background = new T.Color('#1a0b45'); s.fog = new T.Fog('#2a1263', 24, 46); if (!licht) p.eind.uniforms.vig.value = .42;
    this.plek = { x: .395, y: .46, w: .17, h: .27 }; this.n = 0; this.hs = 0; this.t = 0; this.anim = null; this.d = {}; this.stand = {}; this.vuur = 0; this.donker = 0; this.rood = 0; this.spanning = 0; this.komt = 0; this.bord = 0; this.juich = 0;
    // licht
    const zon = this.zon = new T.DirectionalLight('#fff0dc', 2.2); zon.position.set(5, 13, 12); zon.target.position.set(0, 2.4, 0); s.add(zon, zon.target);
    if (!licht) { zon.castShadow = true; zon.shadow.mapSize.set(1024, 1024); Object.assign(zon.shadow.camera, { left: -8, right: 8, top: 9, bottom: -5, near: 2, far: 34 }); zon.shadow.bias = -.0005; zon.shadow.normalBias = .035; zon.shadow.radius = 4; }
    this.hemel = new T.HemisphereLight('#dcc8ff', '#7a3fd0', 1.25); s.add(this.hemel); this.volg = new T.SpotLight('#fff3d6', 0, 30, .24, .6, 1.1); this.volg.position.set(0, 14, 9); s.add(this.volg, this.volg.target);
    // decor
    const g = this.g = new T.Group(); s.add(g); const m = this.mat = verf(); deel('vloer', g, m); deel('zaalvloer', g, verf({ envMapIntensity: .15 }), false); deel('gordijn', g, verf({ side: T.DoubleSide, envMapIntensity: .3 }), false); deel('valletje', g, verf({ side: T.DoubleSide }), false);
    const rad = new T.Group(); rad.position.set(0, 5.1, -7.2); g.add(rad); this.schijf = deel('rad', rad, verf({ envMapIntensity: .3 }), false); deel('radrand', rad, m, false);
    for (const k of [1, -1]) { const t = deel('tribune', g, m, false); t.scale.x = k; const z = deel('zuil', g, m, false); z.position.set(7.4 * k, -1.2, -7.4); z.scale.setScalar(1.02); }
    { const b = deel('balk', g, m, false); b.position.set(0, 12.6, -1.5); }
    // lampjes: om het rad en om het podium
    this.lamp = []; const RL = 36, PL = licht ? 30 : 48; for (let i = 0; i < RL; i++) { const a = i / RL * PI * 2; this.lamp.push([S(a) * 5.58, 5.1 + C(a) * 5.58, -6.82, 1, i / RL]); } for (let i = 0; i < PL; i++) { const a = i / PL * PI * 2; this.lamp.push([S(a) * 5.42, -.43, C(a) * 5.42, .8, i / PL * 2]); }
    { const n = this.lamp.length, L = this.bol = new T.InstancedMesh(geo('lampje'), new T.MeshBasicMaterial({ color: '#ffffff' }), n), o = new T.Object3D(); L.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); this.lamp.forEach(([x, y, z, q], i) => { o.position.set(x, y, z); o.scale.setScalar(q * 1.25); o.updateMatrix(); L.setMatrixAt(i, o.matrix); }); L.frustumCulled = false; g.add(L); }
    // lichtbundels
    { const kegel = new T.CylinderGeometry(.24, 2.1, 15, 26, 1, true); kegel.translate(0, -7.5, 0); this.bundel = []; for (let i = 0; i < 6; i++) { const mt = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: new T.Color(['#ffe2a8', '#c79bff', '#ffd1f0'][i % 3]) }, a: { value: 0 } }, vertexShader: 'varying float y; varying vec3 n, v; void main(){ y=-position.y/15.; n=normalize(normalMatrix*normal); vec4 q=modelViewMatrix*vec4(position,1.); v=normalize(-q.xyz); gl_Position=projectionMatrix*q; }', fragmentShader: 'uniform vec3 k; uniform float a; varying float y; varying vec3 n, v; void main(){ float f=pow(abs(dot(normalize(n),normalize(v))),1.6); gl_FragColor=vec4(k*a*f*(1.-y)*(.35+.65*(1.-y)),1.); }' }), b = new T.Group(), x = [-6.6, 6.6, -3.6, 3.6, -1.3, 1.3][i]; b.position.set(x, 12.2, -1.2); const c = new T.Mesh(kegel, mt); c.frustumCulled = false; b.add(c); const sp = deel('spot', b, m, false); sp.rotation.x = PI; sp.scale.setScalar(1.1); g.add(b); this.bundel.push({ b, mt, x, a: 0 }); } }
    this.publiek();
    // de muntentoren: gehaalde bedragen liggen op elkaar, de munt waar je nu voor speelt zweeft erboven
    this.toren = new T.Group(); g.add(this.toren); this.munten = []; for (let i = 0; i < 11; i++) { const q = new T.Group(); deel('munt_groot', q, verf({ envMapIntensity: 1.05 })); deel('bedrag' + i, q, m, false); q.visible = false; this.toren.add(q); this.munten.push(q); q.v = null; }
    // spullen voor de animaties
    const D = this.D = {}, ding = (n, mt = m, naam = n) => { const o = D[naam] = new T.Group(); deel(n, o, mt); o.visible = false; g.add(o); return o; }, blink = verf({ envMapIntensity: 1.1 }); ding('millie', blink); ding('goudsnor', blink); ding('gloeilamp', verf({ gloed: 1.2 }), 'lampL'); ding('gloeilamp', verf({ gloed: 1.2 }), 'lampR'); ding('doos'); ding('deksel');
    this.letters = [...'ABCD'].map(l => { const o = new T.Group(); deel('lettermunt' + l, o, verf({ envMapIntensity: 1.05 })); o.visible = false; g.add(o); return o; });
    this.luiken = [0, 1].map(() => { const o = new T.Group(), a = new T.Mesh(new T.CircleGeometry(.84, 40), new T.MeshBasicMaterial({ color: '#0b0322' })), b = new T.Mesh(new T.TorusGeometry(.86, .06, 8, 44), new T.MeshStandardMaterial({ color: '#ffbf3a', metalness: .6, roughness: .3 })); a.rotation.x = b.rotation.x = -PI / 2; b.position.y = .01; o.add(a, b); o.visible = false; g.add(o); return o; });
    { const k = D.gat = new T.Mesh(new T.CircleGeometry(1.35, 48), new T.MeshBasicMaterial({ color: '#0b0322' })); k.rotation.x = -PI / 2; k.position.y = .035; k.visible = false; g.add(k); }
    { const c = document.createElement('canvas'); c.width = c.height = 512; const q = c.getContext('2d'), gr = q.createRadialGradient(256, 256, 20, 256, 256, 256); gr.addColorStop(0, '#fffbe6'); gr.addColorStop(.3, '#ffd76abb'); gr.addColorStop(1, '#ffb01f00'); q.fillStyle = gr; for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; q.beginPath(); q.moveTo(256, 256); q.arc(256, 256, 256, a, a + PI / 16); q.fill(); } const x = new T.CanvasTexture(c); this.straal = new T.Mesh(new T.PlaneGeometry(9, 9), new T.MeshBasicMaterial({ map: x, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0, fog: false })); g.add(this.straal); }
    this.van = V3(0, 2, 19); this.naar = V3(0, 2, 0); this.fov = 30; this.cx = .5; this.cy = .5; this.a = V3(); this.b = V3(); this.maat(640, 360); this.vers = true; this.zet({ fase: 'intro', right: 0 });
  }
  /* het publiek: zes soorten kijkers op de tribunes, en een rij vooraan die je op de rug ziet. Bij de chat steken ze bordjes omhoog */
  publiek() {
    const L = [[], [], [], [], [], []], kleur = ['#ff7a1f', '#2f9bff', '#ff5fa2', '#ffd23f', '#19c8bd', '#f3f0ff']; let i = 0; const zet = (x, y, z, r, s, rij) => { L[i % 6].push({ x, y, z, r, s, f: rnd(6.28), k: rnd(.7, 1.2), rij, i }); i += i % 5 === 3 ? 2 : 1; };
    for (const k of [1, -1]) for (let rij = 0; rij < 4; rij++) { const n = this.licht ? 5 : 8 + rij, r = 8.85 + rij * 1.35; for (let j = 0; j < n; j++) { const a = .5 + (j + (rij % 2) * .5) / n * 1.32; zet(S(a) * r * k, rij * .75, -C(a) * r, Math.atan2(-S(a) * k, C(a)), 1, rij); } }
    for (let rij = 0; rij < 2; rij++) for (let j = 0; j < (this.licht ? 6 : 9) + rij; j++) zet((j - 4 - rij * .5) * 1.75, -1.35 - rij * .15, 9.6 + rij * 1.5, PI, 1.05, 9);
    this.kijkers = L.map((l, q) => { const mt = verf({ trui: kleur[q], envMapIntensity: .3 }), a = new T.InstancedMesh(geo('gast' + q), mt, l.length), b = new T.InstancedMesh(geo('gastarm'), mt, l.length); a.frustumCulled = b.frustumCulled = false; this.g.add(a, b); return { l, a, b }; });
    this.bordjes = ['A', 'B', 'C', 'D'].map(x => { const b = new T.InstancedMesh(geo('bordje' + x), this.mat, 24); b.frustumCulled = false; b.visible = false; this.g.add(b); return b; }); this.O = new T.Object3D();
  }
  kijkerstap() {
    const t = tijd.nu, o = this.O, bn = [0, 0, 0, 0], juich = this.juich, bord = this.bord;
    for (const { l, a, b } of this.kijkers) { l.forEach((k, i) => { if (k.rij === 9 && !this.vooraan) { o.scale.setScalar(0); o.updateMatrix(); a.setMatrixAt(i, o.matrix); b.setMatrixAt(i, o.matrix); return; }
      const w = t * 9 * k.k + k.f, hup = Math.abs(S(w * .5)) * .55 * juich + .025 * S(t * 1.7 + k.f), z = .1 * S(w * .5) * juich + .05 * S(t * .9 + k.f); o.position.set(k.x, k.y + hup, k.z); o.rotation.set(0, k.r, z); o.scale.setScalar(k.s); o.updateMatrix(); a.setMatrixAt(i, o.matrix); const arm = Math.max(juich * (k.i % 3 ? 1 : 0), bord * (k.i % 2 ? 1 : 0)); if (arm < .02) o.scale.setScalar(0); else o.scale.set(k.s, k.s * arm, k.s); o.updateMatrix(); b.setMatrixAt(i, o.matrix);
      if (bord > .02 && k.i % 2 && k.rij < 9) { const q = (k.i >> 1) % 4, n = bn[q]++; if (n < 24) { const u = veer(klem(bord * 1.4 - (k.i % 7) * .05)); o.position.set(k.x, k.y + .55 + hup + .3 * u, k.z); o.rotation.set(0, k.r, .22 * S(t * 7 + k.f)); o.translateZ(.35); o.scale.setScalar(u * 1.05); o.updateMatrix(); this.bordjes[q].setMatrixAt(n, o.matrix); } } }); a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = true; }
    this.bordjes.forEach((b, i) => { b.count = bn[i]; b.visible = bn[i] > 0; if (bn[i]) b.instanceMatrix.needsUpdate = true; });
  }
  lampstap() {
    const t = tijd.nu, L = this.bol, v = this.vuur, sp = this.spanning, d = this.donker, c = this.aanlamp ?? 1; this.lamp.forEach(([, , , , f], i) => { let q = v > .5 ? (Math.floor(t * 9 + i) % 2 ? 1.5 : .35) : sp > .5 ? .25 + 1.1 * Math.max(0, S(t * 7.5 - f * 12.6)) : .62 + .5 * Math.max(0, S(t * 1.8 - f * 25)); q *= (1 - d * .85) * (f * (i < 36 ? 1 : .5) <= c ? 1 : .06); L.instanceColor.setXYZ(i, 1.9 * q, (1.35 - .9 * this.rood) * q, (.72 - .55 * this.rood) * q); }); L.instanceColor.needsUpdate = true;
  }
  maat(w, h) { w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); if (w !== this.p.w || h !== this.p.h) this.p.maat(w, h); }

  /* ---------- hoe het nu is ---------- */
  zet(st) { const o = this.stand; this.stand = st; if (!this.anim && (this.vers || o.right !== st.right)) this.bouw(st.right); }
  bouw(n) { this.n = n; this.munten.forEach((q, i) => { q.visible = i < n; q.position.set(0, i * H, 0); q.rotation.set(0, 0, 0); q.scale.setScalar(1); q.v = null; }); this.hs = n * H; this.komt = 1; }
  /* de munt waar je nu voor speelt: komt van boven, zweeft en draait een beetje heen en weer */
  zweef(dt) {
    const st = this.stand, i = this.n, Q = this.munten[i], ja = Q && st.naam && st.fase !== 'end'; if (Q) Q.visible = !!ja; this.komt *= Math.exp(-5.5 * dt); if (!ja) return; const t = this.t, k = this.komt, sp = this.spanning, tr = sp > .5 ? .05 * sp : 0;
    Q.position.set(tr * S(t * 47), this.hs + .62 + .07 * S(t * 1.9) + k * 6 + tr * S(t * 61), 0); Q.rotation.set(.2 + tr * S(t * 53), .34 * S(t * .9) + k * 7, .05 * S(t * 1.3) + tr * S(t * 43)); Q.scale.setScalar(1);
  }
  /* begin een animatie; sinds = hoeveel seconden hij al bezig is (voor wie later binnenkomt) */
  speel(naam, sinds = 0, o = {}) { if (this.anim) this.klaar(true); this.opruimen(); this.anim = { naam, o, t: Math.max(0, sinds - .001) }; this.d = {}; if (naam === 'goed' || naam === 'win') this.bouw(this.stand.right - 1); if (naam === 'fout') this.bouw(o.van ?? this.n); this.komt = 0; }
  stop() { if (this.anim) this.klaar(); }
  klaar(stil) { const a = this.anim; this.anim = null; this.opruimen(); if (a.naam === 'fout') this.bouw(0); else if (!stil || a.naam === 'goed') { const k = this.n === this.stand.right && a.naam !== 'start' ? this.komt : 1; this.bouw(this.stand.right || 0); this.komt = k; } }
  opruimen() { for (const k in this.D) this.D[k].visible = false; for (const b of [...this.letters, ...this.luiken]) b.visible = false; this.radhoek = null; this.straal.material.opacity = 0; this.bord = 0; this.rood = 0; this.vuur = 0; this.aanlamp = 1; this.toren.visible = true; this.munten.forEach(m => m.scale.setScalar(1)); if (!this.licht) this.p.eind.uniforms.flits.value = 0; }
  op(wanneer, f) { const A = this.anim, k = wanneer + '_' + (this.dn++); if (A.t >= wanneer && !this.d[k]) { this.d[k] = 1; if (A.t - wanneer < .5) f(); } }
  flits(n = .5) { this.fl = n; }
  glans(x, y, z, s, a) { const q = this.straal; q.visible = a > .01; q.position.set(x, y, z); q.scale.setScalar(s); q.rotation.z = this.t * .45; q.material.opacity = a; }

  /* ---------- camera ---------- */
  rustbeeld() { // de toren precies op zijn plek tussen de camera's
    const q = this.plek, W = this.p.w, HH = this.p.h, h = Math.min(q.h, (q.w || 1) * W / 3.1 * 2.75 / HH), y = this.hs + .28, z = Math.min(20, 2.75 / h / 2 / Math.tan(15 * PI / 180)), k = 1 + .12 * this.spanning, fov = 2 * Math.atan(2.75 / h / 2 / z) * 180 / PI; return { van: [0, y + 1.9, z / k], naar: [0, y, 0], fov, cx: q.x, cy: q.y };
  }
  shot(b, dt, snel = 5) { const k = this.vers || snel === 0 ? 1 : 1 - Math.exp(-snel * dt); this.van.lerp(this.a.set(...b.van), k); this.naar.lerp(this.b.set(...b.naar), k); this.fov = lerp(this.fov, b.fov, k); this.cx = lerp(this.cx, b.cx ?? .5, k); this.cy = lerp(this.cy, b.cy ?? .5, k); }
  /* staand is het beeld smal: dan kijkt de camera wijder, zodat alles erop staat. laag = liggend iets lager in beeld, zodat de titel erboven past */
  breed(f) { const v = this.p.w / this.p.h; return v > 1.1 ? f : 2 * Math.atan(Math.tan(f * PI / 360) * 1.0 / v) * 180 / PI; }
  laag(y, s = .47) { return this.p.w > this.p.h * 1.1 ? y : s; }
  /* rij: [tijd, van, naar, fov, cx, cy], vloeiend van de een naar de ander */
  baan(t, rij, c = .5) { const f = r => r[4] === undefined ? this.breed(r[3]) : r[3]; let i = 0; while (i < rij.length - 1 && t >= rij[i + 1][0]) i++; const a = rij[i], b = rij[Math.min(i + 1, rij.length - 1)], q = zacht(a === b ? 0 : (t - a[0]) / (b[0] - a[0])), l = (x, y) => x.map((v, j) => lerp(v, y[j], q)); return { van: l(a[1], b[1]), naar: l(a[2], b[2]), fov: lerp(f(a), f(b), q), cx: lerp(a[4] ?? .5, b[4] ?? .5, q), cy: lerp(a[5] ?? c, b[5] ?? c, q) }; }
  tussen(a, b, q) { const l = (x, y) => x.map((v, i) => lerp(v, y[i], q)); return { van: l(a.van, b.van), naar: l(a.naar, b.naar), fov: lerp(a.fov, b.fov, q), cx: lerp(a.cx ?? .5, b.cx ?? .5, q), cy: lerp(a.cy ?? .5, b.cy ?? .5, q) }; }
  terug(t, a, beeld) { return this.tussen(beeld, this.rustbeeld(), zacht(stuk(t, a, a + .75))); }
  heen(t, beeld, d = .5) { return this.tussen(this.rustbeeld(), beeld, zacht(t / d)); }
  slot(t, a, b) { const R = this.rustbeeld(); return [[a, R.van, R.naar, R.fov, R.cx, R.cy], [b, R.van, R.naar, R.fov, R.cx, R.cy]]; }

  /* ---------- één stap ---------- */
  stap(dt) {
    dt = Math.min(dt, .1); tijd.nu += dt; this.t += dt; const A = this.anim, st = this.stand; this.dn = 0; this.vooraan = A && ['start', 'laatste', 'ff', 'win'].includes(A.naam); let beeld, snel = 3.2, juich = 0, donker = 0, spanning = 0; this.volgdoel = null;
    if (A) { A.t += dt; const r = this['m_' + A.naam](A.t, dt); beeld = r.beeld; snel = r.snel ?? 0; juich = r.juich ?? 0; donker = r.donker ?? 0; spanning = r.spanning ?? 0; if (A.t >= DUUR[A.naam]) this.klaar(); }
    else {
      const f = st.fase, win = f === 'end' && st.how === 'win', M = this.D.millie; this.vuur = win ? 1 : 0; juich = win ? .8 : f === 'reveal' ? .35 : f === 'end' && st.how === 'stop' ? .4 : 0; if (st.riser) { spanning = 1; donker = .5; } else if (st.bijna) spanning = .6;
      this.zweef(dt); M.visible = win || !st.naam; if (M.visible) { M.scale.setScalar(.56); M.position.set(0, this.hs + 1.12 + .06 * S(this.t * 1.7), 0); M.rotation.set(0, .7 * S(this.t * .8), 0); } if (win && rnd() < dt * 6) this.p.vlieg.briefjes(0, this.hs + 8, -1, 5, 2, 1);
      beeld = this.rustbeeld(); if (this.vers) snel = 0;
    }
    const k = 1 - Math.exp(-7 * dt); this.juich = lerp(this.juich, juich, k); this.donker = lerp(this.donker, donker, this.vers ? 1 : 1 - Math.exp(-9 * dt)); this.spanning = lerp(this.spanning, spanning, 1 - Math.exp(-2.4 * dt));
    this.shot(beeld, dt, snel); this.lichtstap(dt); if (this.radhoek == null) this.schijf.rotation.z -= dt * (.05 + this.vuur * .5 + this.spanning * .12); this.kijkerstap(); this.lampstap();
    const c = this.p.cam, w = this.p.w, h = this.p.h; if (c.fov !== this.fov) c.fov = this.fov; c.setViewOffset(w, h, (.5 - this.cx) * w, (.5 - this.cy) * h, w, h); this.p.kijk(this.van, this.naar); this.vers = false;
  }
  lichtstap(dt) {
    const d = this.donker, r = this.rood; this.zon.intensity = 2.2 * (1 - d * .93); this.hemel.intensity = 1.25 * (1 - d * .86); this.p.scene.environmentIntensity = 1 - d * .85; this.hemel.color.set('#dcc8ff').lerp(kl.set('#ff5a4a'), r * .8);
    this.volg.intensity = 260 * d; const v = this.volgdoel; this.volg.target.position.set(v ? v[0] : 0, v ? v[1] : this.hs + .5, v ? v[2] : 0); this.volg.position.set(v ? v[0] * .5 : 0, (v ? v[1] : this.hs) + 13, 9);
    this.p.scene.background.set('#1a0b45').multiplyScalar(1 - d * .7); this.p.scene.fog.color.set('#2a1263').multiplyScalar(1 - d * .75);
    this.bundel.forEach((b, i) => { const doel = this.bundelaan ? this.bundelaan(i) : .1 + .28 * this.vuur + .2 * this.juich; b.a = lerp(b.a, doel, 1 - Math.exp(-14 * dt)); b.mt.uniforms.a.value = b.a; const zw = .16 * S(this.t * (.5 + this.vuur * 1.6) + i * 1.9), n = this.bundelnaar ?? 0; b.b.rotation.z = lerp(-Math.sign(b.x) * .12 + zw, Math.atan2(-b.x, 11), n); b.b.rotation.x = .12 + .08 * C(this.t * .7 + i); }); this.bundelaan = null; this.bundelnaar = 0;
    this.fl = Math.max(0, (this.fl || 0) - dt * 2.4); if (!this.licht) this.p.eind.uniforms.flits.value = this.fl * this.fl;
  }
  teken(dt) { this.p.teken(dt); }

  /* ================= de animaties ================= */
  /* 0 / .45 / .9 / 1.35 vier lampen, 1.8 alles aan en het logo, 3.15 de millie komt uit het podium, 5.1 naar het spel */
  m_start(t, dt) {
    const v = this.p.vlieg, aan = t > 1.8, M = this.D.millie, G = this.D.gat; this.hs = 0; this.munten[0].visible = false; this.bundelnaar = aan ? 1 - zacht((t - 1.8) * 2) : 1; this.bundelaan = i => t > [0, .45, .9, 1.35, 1.8, 1.8][i] ? aan ? .34 : .62 : 0; this.aanlamp = aan ? 1 : 0;
    this.op(1.8, () => { this.flits(.75); this.p.schok = .55; v.confetti(0, 7, 1, 70); v.sterren(0, 5.4, 1.4, 18, 9); }); this.vuur = aan && t < 5.4 ? 1 : 0; if (aan && t < 5.2) { this.rg = (this.rg || 0) + dt * 26; while (this.rg > 1) { this.rg--; rnd() < .3 ? v.briefjes(0, 10.5, 1.2, 8, 3, 1) : v.snorregen(0, 10.5, 1.4, 8, 3.4, 1); } }
    G.visible = t > 2.55 && t < 5.35; G.position.z = 0; G.scale.setScalar(Math.max(.01, 1.05 * uitrol(stuk(t, 2.55, 2.9)) * (1 - stuk(t, 5.1, 5.35)))); const g = uitrol(stuk(t, 3.05, 3.6)), weg = stuk(t, 4.85, 5.25); M.visible = t > 3 && t < 5.3; M.scale.setScalar(.68); M.position.set(0, lerp(-2.4, 1.72, g) + S(klem((t - 3.05) / .55) * PI) * .9 - weg * weg * 4.4, 0); M.rotation.set(0, (1 - g) * 12.57 + .3 * S(t * 2), 0); this.glans(0, M.position.y, -1, .75, .55 * g * (1 - weg));
    this.op(3.15, () => { v.wolk(0, .3, .6, 12, .26, '#ffe9b8'); v.munten(0, .6, .6, 34, 9, 0); this.p.schok = .3; v.sterren(0, 1.8, 1, 14, 7); });
    return { beeld: this.baan(t, [[0, [0, 3.6, 23], [0, 4.2, 0], 36], [1.8, [0, 2.8, 18.5], [0, 4.0, 0], 34], [3.0, [0, 2.9, 18], [0, 3.4, 0], 34], [5.0, [0, 2.7, 16.6], [0, 3.2, 0], 34], ...this.slot(t, 6.3, 9)], this.laag(.5, .43)), juich: aan ? 1 : 0, donker: aan ? 0 : 1 };
  }
  /* 0 / .9 / 1.8 drie woorden met elk een ander beeld, 2.7 de millie komt naar beneden, 5.1 naar het spel */
  m_laatste(t, dt) {
    const v = this.p.vlieg, y = this.hs, laat = t > 2.7, Q = this.D.millie; this.munten[10].visible = false; this.bundelnaar = laat ? 0 : 1; this.bundelaan = () => laat ? .36 : .12; this.vuur = laat && t < 5.2 ? 1 : 0; this.op(2.7, () => { this.flits(.8); this.p.schok = .7; v.sterren(0, y + 2.6, 1, 22, 10); v.confetti(0, y + 6, 1, 50); });
    const weg = stuk(t, 5.0, 5.7), val = lerp(y + 13, y + 2.1, veer(stuk(t, 2.62, 3.5))); Q.visible = laat && t < 5.8; Q.position.set(0, val + weg * weg * 10, 0); Q.rotation.set(0, (1 - uitrol(stuk(t, 2.62, 4.1))) * 12.57 + .28 * S(t * 1.8), 0); Q.scale.setScalar(1.05); this.glans(0, val + .1, -1.3, 1.25, laat ? .7 * klem((t - 2.7) * 5) * (1 - stuk(t, 4.7, 5)) : 0); if (laat && t < 5) { if (rnd() < dt * 18) v.muntregen(0, y + 9, -.5, 5, 2.4, 1); if (rnd() < dt * 12) v.briefjes(0, y + 9, .5, 6, 2.4, 1); }
    let beeld; const slag = Math.exp(-(t % .9) * 7) * .5;
    if (t < .9) beeld = this.baan(t, [[0, [2.6, .3, 7.6 - slag], [0, 2.9, 0], 46], [.9, [2.2, .2, 7.1], [0, 3.0, 0], 46]], this.laag(.6));
    else if (t < 1.8) beeld = this.baan(t - .9, [[0, [-1.6, y + .5, 4.6 - slag], [0, y - .5, 0], 36], [.9, [-1.0, y + .6, 4.2], [0, y - .45, 0], 36]], this.laag(.6));
    else if (t < 2.7) beeld = this.baan(t - 1.8, [[0, [.3, y + 7 - slag, 4.4], [0, y - .8, 0], 46], [.9, [-.3, y + 6.4, 4.2], [0, y - .7, 0], 46]], this.laag(.6));
    else beeld = this.baan(t, [[2.7, [0, y + 1.6, 14.2], [0, y + 1.5, 0], 38], [5.0, [0, y + 1.8, 12.8], [0, y + 1.6, 0], 38], ...this.slot(t, 6.3, 9)], this.laag(.5)); return { beeld, juich: laat ? 1 : 0, donker: laat ? 0 : .72 };
  }
  /* 50-50: vier reuzenmunten met A, B, C en D. Het licht gaat ze langs, onder de twee foute gaat een luik open. o.weg = welke twee */
  m_ff(t, dt) {
    const v = this.p.vlieg, X = [-2.22, -.74, .74, 2.22], Z = 3.3, weg = this.anim.o.weg || [0, 3], blijft = [0, 1, 2, 3].filter(i => !weg.includes(i)); this.toren.visible = t < .2 || t > 3.1; const rij = [0, 2, 1, 3, 0, 1], k = t > .95 && t < 1.75 ? Math.floor((t - .95) / .1334) : -1, wijs = k >= 0 ? rij[k % 6] : -1;
    this.letters.forEach((m, i) => {
      const a = .05 + i * .12, q = stuk(t, a, a + .45), eruit = weg.includes(i), u = Math.max(.001, 1 - stuk(t, 2.92, 3.22)); let x = X[i], y = lerp(9, .82, stuiter(q)), ry = (1 - uitrol(q)) * 6.5 + .12 * S(t * 2.4 + i), rz = 0; m.visible = t > a;
      if (i === wijs) y += .2 * S(((t - .95) / .1334 % 1) * PI); if (t > .95 && t < 1.94) rz = .035 * S(t * 55 + i * 2);
      if (eruit && t > 1.76) { if (t < 1.94) { x += .05 * S(t * 90); y += .16; } else { const f = t - 1.94; y = .98 - f * f * 17; rz = (i % 2 ? 1 : -1) * f * 1.6; m.visible = y > -2.2; } }
      if (!eruit && t > 2.02) { y += Math.abs(S((t - 2.02) * 7)) * .75 * Math.exp(-(t - 2.02) * 1.7); ry += 6.283 * zacht(stuk(t, 2.04, 2.6)); }
      m.position.set(x, y, Z); m.rotation.set(-.04, ry, rz); m.scale.setScalar(.92 * (eruit ? 1 : u)); this.op(a + .27, () => { this.p.schok = .16; v.wolk(X[i], .08, Z + .4, 7, .16, '#d9c2ff'); });
    });
    this.luiken.forEach((g, j) => { const o = uitrol(stuk(t, 1.72, 1.86)) * (1 - stuk(t, 2.4, 2.6)); g.visible = o > .01; g.position.set(X[weg[j]], .035, Z); g.scale.setScalar(Math.max(.01, o)); });
    if (wijs >= 0) this.volgdoel = [X[wijs], .8, Z]; else if (t > 1.7 && t < 2.1) this.volgdoel = [0, .8, Z];
    this.op(.92, () => { this.flits(.35); this.p.schok = .35; v.sterren(0, 1.4, Z + .6, 12, 8); }); this.op(1.94, () => { this.p.schok = .6; for (const i of weg) { v.wolk(X[i], .2, Z + .3, 14, .24, '#d9c2ff'); v.munten(X[i], .5, Z + .2, 10, 5, 0); } }); this.op(2.14, () => { this.flits(.45); for (const i of blijft) v.sterren(X[i], 1.2, Z + .5, 14, 7); v.confetti(0, 3.6, Z - 1, 70); });
    const B = { van: [0, 2.3, 16.2], naar: [0, 1.7, 1.5], fov: this.p.w > this.p.h * 1.1 ? 37 : this.breed(27.5), cy: this.laag(.56, .5) }; return { beeld: t < 2.85 ? this.heen(t, B, .45) : this.terug(t, 2.85, B), juich: t > 2.1 ? .95 : .1, donker: t < .9 ? .1 : t < 2.05 ? .97 : 0 };
  }
  /* de chat: het hele publiek steekt bordjes omhoog */
  m_chat(t, dt) {
    const v = this.p.vlieg, y = this.hs; this.zweef(dt); this.bord = klem((t - .7) * 3.2) * (1 - stuk(t, 3.1, 3.4)); this.bundelaan = () => t > .9 ? .16 : .1; this.vuur = t > .9 && t < 3 ? 1 : 0; this.op(.9, () => { this.flits(.4); this.p.schok = .3; v.confetti(5, 5, -2, 30); }); this.op(1.9, () => { this.flits(.3); v.confetti(-5, 5, -2, 30); });
    let b; if (t < .9) b = this.heen(t, { van: [1.2, y + 2.6, 13], naar: [1.5, y + 1.6, 0], fov: this.breed(34) }, .9); else if (t < 1.9) b = this.baan(t - .9, [[0, [-1.4, 2.7, 3.6], [8.6, 1.9, -2.6], 44], [1, [-.4, 2.6, 2.8], [8.8, 2.1, -2.8], 42]], this.laag(.58)); else { b = this.baan(t - 1.9, [[0, [1.4, 2.7, 3.6], [-8.6, 1.9, -2.6], 44], [1, [.4, 2.6, 2.8], [-8.8, 2.1, -2.8], 42]], this.laag(.58)); if (t > 2.85) b = this.terug(t, 2.85, b); } return { beeld: b, juich: t > .9 ? .6 : .1 };
  }
  /* Nabil: zijn echte camera komt groot in beeld (milli.css, .fnabil). Erachter gaan de lampen uit, twee gloeilampen gaan aan en springen */
  m_nabil(t) {
    const v = this.p.vlieg, sm = this.p.w < this.p.h * 1.1, X = sm ? 1.75 : 6.1, Y = sm ? 6.9 : 3.0, Z = 1.5; this.toren.visible = t < .3 || t > 3.1; this.op(.9, () => { this.flits(.45); this.p.schok = .4; v.sterren(0, 3, Z, 22, 11); });
    for (const [n, k, a, z] of [['lampL', -1, 1.3, 1.95], ['lampR', 1, 1.5, 2.25]]) { const o = this.D[n]; o.visible = t > a && t < z; o.position.set(X * k, Y + .1 * S(t * 30 + k), Z); o.rotation.z = -.16 * k + .08 * S(t * 34); o.scale.setScalar(Math.max(.01, veer(stuk(t, a, a + .35)) * (sm ? 1.1 : 1.75))); this.op(z, () => { this.flits(.35); this.p.schok = .4; v.sterren(X * k, Y + .8, Z + .4, 20, 7); v.wolk(X * k, Y + .7, Z, 10, .3, '#ffe9b8'); }); }
    this.volgdoel = [0, 2, 0]; this.bundelnaar = 1; this.bundelaan = () => .42; this.glans(0, 3, -2, 2.1, .5 * klem((t - .7) * 5) * (1 - stuk(t, 2.8, 3.1))); const B = this.baan(t, [[0, [0, 3.2, 16.5], [0, 3, 0], 38], [2.9, [0, 3, 15], [0, 3, 0], 38]]); return { beeld: t < 2.9 ? this.heen(t, B, .4) : this.terug(t, 2.9, B), juich: t > .9 && t < 1.5 ? .8 : .1, donker: t < .85 ? .7 : t < 2.25 ? .45 : .1 };
  }
  /* pas: de camera vliegt naar het grote rad. Het draait keihard rond en stopt met een knal, precies met de gouden snor recht */
  m_pas(t, dt) {
    const v = this.p.vlieg, N = this.D.goudsnor, R = [0, 5.1, -6.35], T1 = 2.12, q = stuk(t, .3, T1), rem = 1 - (1 - q) ** 2.4, na_ = Math.max(0, t - T1), hoek = -25.133 * (1 - rem) * (t < .3 ? 1 : 1) + (na_ ? .2 * S(na_ * 17) * Math.exp(-na_ * 5) : 0), groot = uitrol(stuk(t, .15, .5)) * (1 - stuk(t, 2.98, 3.25)), stoot = na_ ? .22 * Math.exp(-na_ * 6) * C(na_ * 14) : 0;
    this.toren.visible = t < .3 || t > 3.1; N.visible = groot > .01; N.position.set(...R); N.rotation.set(0, 0, hoek); N.scale.setScalar(Math.max(.01, groot * (1.42 + stoot))); this.radhoek = this.radhoek ?? this.schijf.rotation.z; this.schijf.rotation.z = this.radhoek + hoek + 25.133; this.vuur = na_ && t < 3 ? 1 : 0;
    /* munten en sterren vliegen van de rand af zolang hij draait */
    if (t > .5 && t < 1.8) { this.rg = (this.rg || 0) + dt * 22 * (1 - q * .7); while (this.rg > 1) { this.rg--; const a = rnd(6.283); rnd() < .6 ? v.munten(S(a) * 5.4, 5.1 + C(a) * 5.4, -6, 2, 4, 0) : v.sterren(S(a) * 5.4, 5.1 + C(a) * 5.4, -6, 2, 5); } }
    this.op(.9, () => { this.flits(.25); this.p.schok = .3; }); this.op(T1, () => { this.flits(.65); this.p.schok = .65; v.sterren(0, 5.1, -5.6, 30, 12); v.munten(0, 5.4, -5.4, 46, 9, 0); v.confetti(0, 8.5, -4.5, 90); });
    this.glans(0, 5.1, -6.8, 1.35, na_ ? .75 * (1 - stuk(t, 2.8, 3.1)) : 0); this.bundelnaar = na_ ? 0 : 1; const K = this.baan(t, [[0, [0, 4.6, 12], [0, 4.7, -7], 41], [T1, [0, 4.9, 9.4], [0, 5.1, -7], 41], [2.35, [0, 4.9, 8.2], [0, 5.1, -7], 41], [3, [0, 4.9, 8.8], [0, 5.1, -7], 41]], this.laag(.52, .5));
    return { beeld: t < 2.85 ? this.heen(t, K, .5) : this.terug(t, 2.88, K), juich: na_ ? 1 : .2, donker: na_ ? 0 : .3, spanning: na_ ? 0 : 1 };
  }
  /* goed: de zwevende munt komt even omhoog, draait rond en knalt op de toren */
  m_goed(t) {
    const v = this.p.vlieg, A = this.anim, i = this.stand.right - 1, Q = this.munten[i], y = i * H, vl = FEEST.includes(i + 1), op = uitrol(stuk(t, 0, .34)), neer = stuk(t, .36, .56); this.hs = lerp(y, y + H, zacht(stuk(t, .4, .9))); Q.visible = t < 1.5 || true; const pl = t > .56 ? .22 * S((t - .56) * 20) * Math.exp(-(t - .56) * 8) : 0;
    Q.position.set(0, lerp(y + .62 + op * .9, y, neer * neer), 0); Q.rotation.set(.2 * (1 - neer) , op * 6.28, 0); Q.scale.set(1 + pl * .5, 1 - pl, 1 + pl * .5); this.toren.children.forEach((c, j) => { if (j < i && c.visible) c.scale.set(1 + pl * .25, 1 - pl * .3, 1 + pl * .25); }); this.vuur = 1;
    this.op(.56, () => { this.flits(vl ? .35 : .18); this.p.schok = vl ? .4 : .22; v.sterren(0, y + .5, 1.2, vl ? 20 : 12, 6); v.munten(0, y + H, .5, vl ? 46 : 22, 7); if (vl) { v.confetti(0, y + 4, 1, 90); for (let k = 0; k < 8; k++) v.briefjes(0, y + 4, .5, 3, 1.5, 1); } }); if (t > 1.05) { if (this.n !== i + 1) { this.n = i + 1; this.komt = 1; } this.zweef(1 / 60); }
    return { beeld: this.rustbeeld(), snel: 4.5, juich: 1 };
  }
  /* fout: alles kwijt, de hele toren schiet weg */
  m_fout(t, dt) {
    const v = this.p.vlieg, A = this.anim, van = A.o.van ?? this.n, naar = 0, T0 = .5; this.rood = klem(t * 4) * (1 - stuk(t, 1.6, 2.6)); for (let i = naar; i <= Math.min(van, 10); i++) { const Q = this.munten[i], w = T0 + (van - i) * .05, zw = i === van; if (t < .02 && zw) { Q.visible = true; Q.position.set(0, van * H + .62, 0); Q.rotation.set(.2, 0, 0); } if (t > w) { Q.v ||= { x: (i % 2 ? 1 : -1) * rnd(5, 9), y: rnd(3, 7), z: rnd(1, 5), r: rnd(3, 8) * (i % 2 ? -1 : 1) }; Q.v.y -= 16 * dt; Q.position.x += Q.v.x * dt; Q.position.y += Q.v.y * dt; Q.position.z += Q.v.z * dt; Q.rotation.z += Q.v.r * dt; if (Q.position.y < -6) Q.visible = false; } else Q.position.x = .07 * S(t * 60 + i * 2) * klem(t * 3); }
    this.op(T0, () => { this.p.schok = .65; v.munten(0, van * H + .5, .5, 26, 8); v.wolk(0, van * H + .4, .6, 12, .18, '#d9c2ff'); }); this.hs = lerp(van * H, naar * H, zacht(stuk(t, T0 + .1, 1.7))); this.op(1.7, () => { if (naar) v.sterren(0, naar * H + .5, 1, 10, 4); }); return { beeld: this.rustbeeld(), snel: 5, donker: .35 * klem(t * 4) * (1 - stuk(t, 1.8, 2.6)), juich: 0, spanning: t < T0 ? 1 : 0 };
  }
  /* stoppen: een cadeau valt op de toren en springt open */
  m_stop(t) {
    const v = this.p.vlieg, y = this.hs, c = this.anim.o.cadeau; if (this.munten[this.n]) this.munten[this.n].visible = false; this.vuur = 1; this.op(.05, () => { v.confetti(0, y + 4, 1, 90); this.flits(.25); });
    if (c) { const d = this.D.doos, k = this.D.deksel, q = stuiter(stuk(t, .15, .7)), o = stuk(t, 1.25, 1.75), u = Math.max(.001, 1 - stuk(t, 3.05, 3.35)) * .8, hy = y + lerp(9, .02, q), tr = t > .8 && t < 1.25 ? .05 * S(t * 60) : 0; d.visible = k.visible = true; d.position.set(tr, hy, 0); d.rotation.y = k.rotation.y = .35; k.position.set(tr + o * 2.2, hy + .92 * u / .8 + S(o * PI * .8) * 2.8, .2); k.rotation.z = -o * 2.6 + tr; d.scale.setScalar(u); k.scale.setScalar(u); this.op(.55, () => { this.p.schok = .35; v.wolk(0, y + .1, .9, 10, .15, '#e6d4ff'); }); this.op(1.25, () => { this.flits(.45); v.munten(0, y + 1, .3, 40, 9); v.sterren(0, y + 1.1, 1, 18, 7); for (let j = 0; j < 10; j++) v.briefjes(0, y + 2, .4, 1.6, .8, 1); }); this.glans(0, y + 1.2, -.8, .8, o * .65 * (1 - stuk(t, 2.9, 3.3))); }
    return { beeld: this.rustbeeld(), snel: 4, juich: 1 };
  }
  /* de millie! */
  m_win(t, dt) {
    const v = this.p.vlieg, i = 10, Q = this.munten[i], M = this.D.millie, y = i * H, op = uitrol(stuk(t, .05, .6)), neer = stuk(t, .66, .92); Q.visible = true; Q.position.set(0, lerp(y + .62 + op * 2.2, y, neer * neer), 0); Q.rotation.set(.2 * (1 - neer), op * 12.57, 0); this.hs = y + H * zacht(stuk(t, .7, 1.1)); this.vuur = 1; this.bundelaan = () => .16;
    this.op(.92, () => { this.flits(1); this.p.schok = .9; v.munten(0, y + 1, .8, 90, 12); v.confetti(0, y + 5, 1, 150); v.sterren(0, y + 1.5, 1.4, 30, 11); }); for (const w of [2, 3, 4, 5]) this.op(w, () => { v.confetti(w % 2 ? -4 : 4, y + 4, 1, 60); v.sterren(w % 2 ? -4 : 4, y + 4, 0, 18, 8); this.flits(.2); }); if (t > .95) { this.rg = (this.rg || 0) + dt * 32; while (this.rg > 1) { this.rg--; rnd() < .5 ? v.briefjes(0, y + 9, .8, 7, 3, 1) : v.muntregen(0, y + 9, .5, 7, 3, 1); } }
    const g = veer(stuk(t, 1.0, 1.7)), klein = zacht(stuk(t, 7.1, 7.8)); M.visible = t > 1; M.position.set(0, lerp(y - .6, y + H + lerp(1.75, 1.12, klein), g), 0); M.scale.setScalar(Math.max(.01, g * lerp(.86, .56, klein))); M.rotation.set(0, (1 - uitrol(stuk(t, 1, 2.6))) * 12.57 + .5 * S(t * 1.3), 0); this.glans(0, M.position.y, -1.4, 1.5, klem((t - .9) * 4) * .4 * (1 - stuk(t, 7, 7.6))); if (t > 7.6) this.n = 11;
    const B = this.baan(t, [[0, [0, y + 2, 11], [0, y + 1.0, 0], 38], [.95, [0, y + 1.9, 11.2], [0, y + 1.7, 0], 38], [4, [3.2, y + 1.5, 11.8], [0, y + 2.0, 0], 38], [7.1, [-1.5, y + 2, 12.4], [0, y + 1.9, 0], 38], [9, [-1.5, y + 2, 12.4], [0, y + 1.9, 0], 38]], this.laag(.6)); return { beeld: t < 7.1 ? this.heen(t, B, .4) : this.terug(t, 7.1, B), juich: 1 };
  }
}
