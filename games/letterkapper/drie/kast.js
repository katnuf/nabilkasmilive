// DE LADEKAST in 3D, 30 laatjes: 6 breed op de stream, 5 breed op een telefoon rechtop (staand). zet(laden) laat zien wat open is, wijs(i) laat een laatje bewegen, open(i, w) speelt de animatie.
// Bonus (4,7 s): inzoomen, rammelen met licht door de kieren, het laatje knalt open, munten en het bord met het bedrag vliegen eruit.
// Tondeuze (5,3 s): het laatje kraakt langzaam open, de tondeuze komt omhoog, kijkt om zich heen en springt op de speler af. naar() zegt waar die in beeld staat.
import * as T from './three.js?v=42';
import { TIJD } from './tijd.js?v=42';
import { VONDST } from '../regels.js?v=42';
import { Podium, V3, deel, verf, geo, klem, lerp, zacht, veer, uitrol, stuk, rnd, tijd } from './kern.js?v=42';
const PX = 2.06, PY = 1.32, TAN = 2 * Math.tan(Math.PI / 12);      // TAN: hoe breed de camera (30 graden) kijkt
export { TIJD };
const wit = k => new T.Color(k);

export class Kast {
  constructor(canvas, { klank = () => { }, staand = false } = {}) {
    this.staand = staand; const KOL = this.kol = staand ? 5 : 6, RIJ = this.rij = staand ? 6 : 5, HY = RIJ * PY / 2, plek = i => this.plek(i); this.WIJD = { van: V3(0, .6, 25.2), naar: V3(0, -1.2, 0) }; this.ver = 1; this.mid = { laden: .5, lade: .5 }; this.schuif = .5;
    this.klank = klank; const p = this.p = new Podium(canvas, { gloed: .5 }); p.eind.uniforms.vig.value = .34; const s = p.scene; this.t = 0; this.anim = null; this.wijst = null; this.aan = false;
    const mat = this.mat = verf();
    { const x = new T.TextureLoader().load(new URL('../beeld/zaak.webp', import.meta.url).href); x.colorSpace = T.SRGBColorSpace; this.wand = new T.Mesh(new T.PlaneGeometry(32, 18), new T.MeshBasicMaterial({ map: x })); this.wand.position.set(0, -.2, -4.6); if (staand) this.wand.scale.setScalar(1.75); this.wandK = this.wand.material.color; s.add(this.wand); }
    const zon = this.zon = new T.DirectionalLight('#fff0d6', 2.5); zon.position.set(-5, 9, 11); zon.castShadow = true; zon.shadow.mapSize.set(1024, 1024); zon.shadow.bias = -.0006; zon.shadow.normalBias = .03; zon.shadow.radius = 5; Object.assign(zon.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 1, far: 36 }); s.add(zon, zon.target);
    this.hemel = new T.HemisphereLight('#eafff8', '#7a4a2a', 1.05); s.add(this.hemel); this.licht = new T.PointLight('#ffc24a', 0, 9, 1.4); s.add(this.licht);
    const g = this.g = new T.Group(); s.add(g); deel(staand ? 'kaststaand' : 'kast', g, mat); this.lades = [];
    for (let i = 0; i < KOL * RIJ; i++) {
      const [x, y] = plek(i), l = new T.Group(), m = verf(); l.position.set(x, y, 0); deel('lade', l, m); g.add(l); const c = document.createElement('canvas'); c.width = 256; c.height = 132; const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
      const bord = new T.Mesh(new T.PlaneGeometry(.82, .42), new T.MeshBasicMaterial({ map: tex, transparent: true })); bord.position.set(0, .13, .181); l.add(bord); const kier = new T.Mesh(new T.PlaneGeometry(2.05, 1.31), new T.MeshBasicMaterial({ color: 0, toneMapped: false })); kier.position.set(x, y, -.015); kier.visible = false; g.add(kier); this.lades.push({ l, m, c, tex, bord, kier, z: 0, doel: 0, tekst: '' });
    }
    (staand ? [[-4.6, 1], [-3.85, 0], [-3.15, 2], [3.1, 3], [3.85, 0], [4.6, 1]] : [[-6.1, 1], [-5.4, 0], [-4.75, 2], [4.6, 3], [5.3, 0], [6.0, 1]]).forEach(([x, f]) => { const o = deel('fles' + f, g, mat); o.position.set(x, HY + .44, -.6 - (f % 2) * .4); o.scale.setScalar(1.05); });
    { const hout = new T.MeshStandardMaterial({ color: '#8a4a22', roughness: .35, envMapIntensity: .7 }), toog = new T.Mesh(new T.BoxGeometry(44, .5, 7), hout), voor = new T.Mesh(new T.BoxGeometry(44, staand ? 16 : 6, 6.6), new T.MeshStandardMaterial({ color: '#5e2f16', roughness: .6 })), bies = new T.Mesh(new T.BoxGeometry(44, .1, .06), new T.MeshStandardMaterial({ color: '#ffbf3a', roughness: .25, metalness: .75 })); toog.position.set(0, -HY - 1.3, -1.2); voor.position.set(0, -HY - (staand ? 9.5 : 4.5), -1.2); bies.position.set(0, -HY - 1.32, 2.33); toog.receiveShadow = voor.receiveShadow = true; s.add(toog, voor, bies); }
    /* het bord met het bedrag, met stralen erachter */
    const b = this.bord = new T.Group(); deel('bord', b, verf()); this.bc = document.createElement('canvas'); this.bc.width = this.bc.height = 512; this.btex = new T.CanvasTexture(this.bc); this.btex.colorSpace = T.SRGBColorSpace; this.btex.anisotropy = 4; for (const k of [1, -1]) { const v = new T.Mesh(new T.PlaneGeometry(2.2, 2.2), new T.MeshBasicMaterial({ map: this.btex, transparent: true })); v.position.z = k > 0 ? .245 : -.02; if (k < 0) v.rotation.y = Math.PI; b.add(v); } b.visible = false; s.add(b);
    { const c = document.createElement('canvas'); c.width = c.height = 512; const q = c.getContext('2d'), gr = q.createRadialGradient(256, 256, 20, 256, 256, 256); gr.addColorStop(0, '#fffbe6'); gr.addColorStop(.35, '#ffd76acc'); gr.addColorStop(1, '#ffb01f00'); q.fillStyle = gr; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, d = i % 2 ? .13 : .2; q.beginPath(); q.moveTo(256, 256); q.arc(256, 256, 256, a - d, a + d); q.fill(); }
      const x = new T.CanvasTexture(c); this.straal = new T.Mesh(new T.PlaneGeometry(9, 9), new T.MeshBasicMaterial({ map: x, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 })); s.add(this.straal); }
    /* de tondeuze */
    const td = this.tond = new T.Group(); this.tk = new T.Group(); td.add(this.tk); deel('tondeuze', this.tk, verf()); this.ogen = [-1, 1].map(k => { const o = deel('oog', this.tk, verf()); o.position.set(.145 * k, .3, .25); o.scale.setScalar(.78); const u = deel('pupil', o, verf()); u.position.set(0, 0, .185); const w = deel('wenk', this.tk, verf({ trui: '#1d2150' })); w.position.set(.15 * k, .5, .4); w.rotation.set(-.15, 0, .42 * k); w.scale.setScalar(.8); return u; }); td.visible = false; s.add(td);
    /* de bijzondere vondsten */
    const D = this.dingen = {}, ding = (n, f) => { const o = D[n] = new T.Group(), k = o.k = new T.Group(); o.add(k); f(k, o); o.visible = false; s.add(o); };
    ding('goud', k => deel('goudsnor', k, verf({ envMapIntensity: 1.1 }))); ding('sleutel', k => { deel('sleutel', k, verf({ envMapIntensity: 1 })).position.y = .15; }); ding('wissel', k => deel('wissel', k, verf())); ding('schuim', k => deel('bus', k, verf()));
    ding('dief', (k, o) => { deel('dief', k, verf()); const z = deel('buit', k, verf()); z.position.set(-.66, .18, -.02); z.rotation.z = .24; z.scale.setScalar(.9); o.ogen = [-1, 1].map(q => { const e = deel('oog', k, verf()); e.position.set(.17 * q, .12, .44); e.scale.setScalar(.72); const u = deel('pupil', e, verf()); u.position.set(0, 0, .185); return u; }); });
    this.van = this.WIJD.van.clone(); this.naar = this.WIJD.naar.clone(); this.a = V3(); this.b = V3(); this.maat(640, 360);
  }
  plek(i) { return [(i % this.kol - (this.kol - 1) / 2) * PX, ((this.rij - 1) / 2 - Math.floor(i / this.kol)) * PY]; }
  /* staand: boven = waar de ruimte voor de kast begint, onder = waar die ophoudt (0 is de bovenkant van het beeld, 1 de onderkant), open = waar het laatje dat opengaat in beeld staat */
  maat(w, h, { boven = 0, onder = 1, open = .4 } = {}) {
    w = Math.max(2, w); h = Math.max(2, h); if (w !== this.p.w || h !== this.p.h) this.p.maat(w, h); if (!this.staand) return; const vorm = w / h, ruim = Math.max(.2, onder - boven), d = Math.max(11.7 / (TAN * vorm) + .6, 10.9 / (TAN * ruim));
    this.WIJD.van.set(0, 2.2, d); this.WIJD.naar.set(0, .25, 0); this.ver = Math.max(1, 4.5 / (TAN * vorm) / 6.1); this.mid = { laden: boven + ruim / 2, lade: open }; if (!this.anim) this.schuif = this.mid.laden;
  }
  /* waar staan de laatjes in beeld? Voor de knoppen die er op een telefoon onzichtbaar overheen liggen */
  vakken() { return this.lades.map((L, i) => { const [x, y] = this.plek(i), a = this.p.naarScherm(this.a.set(x - PX / 2, y + PY / 2, .1)), b = this.p.naarScherm(this.a.set(x + PX / 2, y - PY / 2, .1)); return [a.x / this.p.w, a.y / this.p.h, (b.x - a.x) / this.p.w, (b.y - a.y) / this.p.h]; }); }
  etiket(L, x, k = '#1d2150') { if (L.tekst === x + k) return; L.tekst = x + k; const q = L.c.getContext('2d'); q.clearRect(0, 0, 256, 132); q.fillStyle = k; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `900 ${x.length > 5 ? 56 : x.length > 3 ? 74 : this.staand ? 134 : 104}px Grand`; q.fillText(x, 128, 74); L.tex.needsUpdate = true; }
  bedrag(w) { const q = this.bc.getContext('2d'); q.clearRect(0, 0, 512, 512); q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.font = '900 206px Grand'; q.lineWidth = 34; q.strokeStyle = '#1d2150'; q.fillStyle = '#ffc01f'; q.strokeText('+' + w, 256, 258); q.fillText('+' + w, 256, 258); q.font = '900 58px Grand'; q.fillStyle = '#1d2150'; q.fillText('punten', 256, 396); this.btex.needsUpdate = true; }
  zet(laden) { this.data = laden; if (this.anim) return; this.lades.forEach((L, i) => { const d = laden[i], o = !!d?.open; L.l.position.set(...this.plek(i), L.z); L.l.rotation.z = 0; L.doel = o ? .5 : 0; if (!this.aan) L.z = L.doel; this.etiket(L, o ? (VONDST[d.w]?.kort || '+' + d.w) : String(i + 1), o ? (d.w === 'tondeuze' ? '#c22a1c' : typeof d.w === 'string' && d.w !== 'goud' ? '#3d3f8f' : '#a35d00') : '#1d2150'); L.m.u.trui.value.set('#fff'); L.m.color.set(o ? '#8b7d74' : '#ffffff'); L.kier.visible = false; }); }
  wijs(i) { if (i !== this.wijst && i !== null) this.klank('klik'); this.wijst = i; this.tw = 0; }
  toon(ja, opnieuw) { if (opnieuw && this.anim) this.stop(); if (ja && (!this.aan || opnieuw)) { this.van.copy(this.WIJD.van); this.naar.copy(this.WIJD.naar); this.p.eind.uniforms.dicht.value = 1; this.begin = 0; } this.aan = ja; if (!ja) this.stop(); }
  stop() { this.anim = null; this.p.gloed.strength = .5; this.flits = 0; this.wijst = null; this.bord.visible = this.tond.visible = false; for (const n in this.dingen) this.dingen[n].visible = false; this.straal.material.opacity = 0; this.licht.intensity = 0; this.zon.intensity = 2.5; this.hemel.intensity = 1.05; this.wandK.set('#fff'); this.p.vlieg.stop(); this.p.eind.uniforms.flits.value = 0; if (this.data) this.zet(this.data); }
  open(i, w, { naar, kant = 1 } = {}) { this.bord.visible = this.tond.visible = false; for (const n in this.dingen) this.dingen[n].visible = false; this.straal.material.opacity = 0; this.anim = { i, w, t: 0, naar, kant, d: {} }; this.wijst = null; if (typeof w === 'number') this.bedrag(w); const L = this.lades[i]; L.kier.visible = true; this.klank('zoef'); }
  /* iets één keer doen als de animatie op dat moment is */
  keer(n, op, f) { const A = this.anim; if (A.t >= op && !A.d[n]) { A.d[n] = 1; f(); } }

  /* sinds = hoeveel seconden het laatje al open aan het gaan is; zo loopt het beeld gelijk met geluid en regels, ook op een trage telefoon */
  loop(dt, sinds) {
    if (!this.aan) return; dt = Math.min(dt, .1); tijd.nu += dt; this.t += dt; this.begin += dt; const t = this.t; const A = this.anim;
    if (A) { A.t = sinds === undefined ? A.t + dt : Math.max(A.t, sinds); A.w === 'tondeuze' ? this.pech(A, dt) : typeof A.w === 'number' ? this.prijs(A, dt) : this.ding(A, dt); }
    else {
      const k = 1 - zacht(this.begin / .8); this.van.copy(this.WIJD.van); this.van.x += Math.sin(t * .35) * (this.staand ? .3 : .5); this.van.y += Math.sin(t * .27) * .16; this.van.z += k * 5 * this.ver; this.schuif = this.mid.laden; this.naar.copy(this.WIJD.naar);
      this.lades.forEach((L, i) => { let z = L.doel; if (i === this.wijst) { this.tw += dt; z = .2 + Math.sin(this.tw * 9) * .035; L.m.color.set('#fff3c8'); L.kier.visible = true; L.kier.material.color.set('#ffb42e').multiplyScalar(1.6 + .5 * Math.sin(this.tw * 9)); L.l.rotation.z = Math.sin(this.tw * 18) * .012; } else if (!this.data?.[i]?.open) { L.m.color.set('#ffffff'); L.kier.visible = false; L.l.rotation.z = 0; } L.z = lerp(L.z, z, 1 - Math.exp(-14 * dt)); L.l.position.z = L.z; });
      this.licht.intensity = 0;
    }
    this.p.kijk(this.van, this.naar, 30); if (this.staand) { const { w, h } = this.p; this.p.cam.setViewOffset(w, h, 0, (.5 - this.schuif) * h, w, h); } this.p.teken(dt);
  }
  vlieg(A, dichtbij = 6.1) { // de camera schiet naar het laatje
    const [x, y] = this.plek(A.i), k = zacht(stuk(A.t, 0, .62)), q = this.ver, z = lerp(this.WIJD.van.z, dichtbij * q, k); this.schuif = lerp(this.mid.laden, this.mid.lade, k); this.van.set(lerp(this.WIJD.van.x, x * .86, k), lerp(this.WIJD.van.y, y + .75 * q, k), z); this.naar.set(x * k, lerp(this.WIJD.naar.y, y + (dichtbij > 6.3 ? .5 : -.08), k), 0);
    const d = 1 - .62 * zacht(stuk(A.t, .3, 1.05)); this.zon.intensity = 2.5 * d; this.hemel.intensity = 1.05 * d; this.wandK.setScalar(d); return [x, y];
  }
  prijs(A, dt) {
    this.licht.color.set('#ffc24a'); const [x, y] = this.vlieg(A), L = this.lades[A.i], t = A.t, groot = A.w >= 300; this.p.gloed.strength = lerp(.5, .2, stuk(t, TIJD.bord, TIJD.bord + .5)); const B = TIJD.knal, v = this.p.vlieg;
    this.keer('rammel', .5, () => { this.klank('rammel'); this.klank('opbouw', -.9); });
    const sp = stuk(t, .45, B); if (t < B) { const q = sp * sp; L.l.position.set(x + Math.sin(t * 71) * .035 * q, y + Math.sin(t * 53) * .02 * q, .05 + .12 * q + Math.abs(Math.sin(t * 38)) * .1 * q); L.l.rotation.z = Math.sin(t * 61) * .03 * q; L.kier.material.color.set('#ffb42e').multiplyScalar(.3 + 3.4 * Math.sqrt(q) * (.75 + .25 * Math.sin(t * 40))); this.licht.position.set(x, y, .9); this.licht.intensity = 7 * q; if (q > .4) this.p.schok = Math.max(this.p.schok, .22 * q); }
    this.keer('knal', B, () => {
      this.klank('ladeopen'); this.klank(groot ? 'muntenveel' : 'munten', .06); this.p.schok = groot ? 1 : .72; this.flits = groot ? .34 : .2; L.l.rotation.z = 0; const n = { 50: 16, 100: 28, 200: 48, 300: 80, 500: 125 }[A.w] || 30;
      for (let i = 0; i < n; i++) { const a = rnd(6.28), k = rnd(.3, 1) * (groot ? 1.25 : 1); v.een('munt', { x: x + rnd(-.6, .6), y: y + rnd(-.1, .3), z: rnd(.1, 1), vx: Math.cos(a) * 3.6 * k, vy: rnd(2.6, 6.4) * k, vz: rnd(-.4, 3.4) * k, g: 9.5, r: rnd(.45, .85), l: rnd(1.5, 2.6), w: rnd(-13, 13) }); }
      if (A.w >= 200) v.geld(x, y + .2, .2, groot ? 30 : 14, 5.4, -20); if (groot) v.confetti(x, y + .3, 1, 110); v.sterren(x, y, 1.1, groot ? 22 : 12, 6);
    });
    if (t >= B) { const k = veer(stuk(t, B, B + .75)); L.l.position.set(x, y, 1.32 * k); L.kier.material.color.set('#ffb42e').multiplyScalar(1.5 * (1 - .6 * stuk(t, B, B + 1))); this.licht.position.set(x, y + .35, 1.6); this.licht.intensity = lerp(groot ? 17 : 13, 4, zacht(stuk(t, B, B + 1.1))); }
    this.flits = Math.max(0, (this.flits || 0) - dt * 2.2); this.p.eind.uniforms.flits.value = this.flits;
    /* het bord met het bedrag draait uit het laatje omhoog */
    const b0 = TIJD.bord, k = uitrol(stuk(t, b0, b0 + .8)), b = this.bord; b.visible = t > b0 && t < TIJD.vlucht + .12; if (b.visible) { const w = stuk(t, TIJD.vlucht - .15, TIJD.vlucht + .12), m = (.08 + .44 * veer(stuk(t, b0, b0 + .95))) * (1 - w); b.position.set(x * .97, lerp(y - .1, y + .3, k), lerp(.7, 2.55, k)); b.scale.setScalar(Math.max(.001, m)); b.rotation.set(-.07, (1 - k) * -12.6 + Math.sin(t * 2.2) * .1 * k, Math.sin(t * 1.7) * .035); }
    this.keer('land', b0 + .62, () => { this.klank(groot ? 'win' : 'goed'); this.p.schok = Math.max(this.p.schok, .35); if (groot) v.confetti(x, y + 1, 1.6, 70); });
    const st = this.straal; st.position.set(x * .97, y + .3, 1.6); st.quaternion.copy(this.p.cam.quaternion); st.rotateZ(t * .5); st.material.opacity = (groot ? .3 : .26) * zacht(stuk(t, b0 + .1, b0 + .7)) * (1 - stuk(t, TIJD.vlucht - .1, TIJD.vlucht + .25)); st.scale.setScalar(groot ? 1 : .8);
    if (groot && t > B && t < TIJD.vlucht && Math.random() < dt * 34) v.een('munt', { x: x + rnd(-2.4, 2.4), y: y + 2.4, z: rnd(.6, 2.4), vy: -1, g: 7, r: rnd(.4, .7), l: 1.5, w: rnd(-10, 10) });
    if (t > TIJD.vlucht) { const q = zacht(stuk(t, TIJD.vlucht, TIJD.vlucht + 1.1)); this.van.z += q * 2.6 * this.ver; }
  }
  /* gouden snor, snorrendief, schuimbom, sleutel en wisseltruc: rammelen, open knallen, en dan komt het ding zelf omhoog */
  ding(A, dt) {
    const w = A.w, kl = { goud: '#ffc24a', dief: '#a58bff', schuim: '#a9e4ff', sleutel: '#ffc24a', wissel: '#ffffff' }[w], [x, y] = this.vlieg(A, 7.4), L = this.lades[A.i], t = A.t, B = TIJD.knal, S = TIJD.sprong, v = this.p.vlieg, o = this.dingen[w], k = o.k, goud = w === 'goud'; this.licht.color.set(w === 'dief' ? '#ffd9ae' : w === 'schuim' ? '#e8f7ff' : kl); this.p.gloed.strength = goud ? .3 : .28;
    this.keer('rammel', .5, () => { this.klank('rammel'); if (goud) this.klank('opbouw', -.9); });
    if (t < B) { const q = stuk(t, .45, B) ** 2; L.l.position.set(x + Math.sin(t * 71) * .035 * q, y + Math.sin(t * 53) * .02 * q, .05 + .12 * q + Math.abs(Math.sin(t * 38)) * .1 * q); L.l.rotation.z = Math.sin(t * 61) * .03 * q; L.kier.material.color.set(kl).multiplyScalar(.3 + 3.2 * Math.sqrt(q) * (.75 + .25 * Math.sin(t * 40))); this.licht.position.set(x, y, .9); this.licht.intensity = 7 * q; if (q > .4) this.p.schok = Math.max(this.p.schok, .22 * q); }
    this.keer('knal', B, () => { this.klank('ladeopen'); this.klank({ goud: 'muntenveel', dief: 'giechel', schuim: 'plets', sleutel: 'rinkel', wissel: 'tover' }[w], .1); this.p.schok = goud ? 1 : .6; this.flits = goud ? .4 : .2; L.l.rotation.z = 0; v.sterren(x, y, 1.1, goud ? 26 : 12, 6); if (goud) { v.confetti(x, y + .3, 1, 130); for (let i = 0; i < 80; i++) { const a = rnd(6.28), q = rnd(.4, 1.25); v.een('munt', { x: x + rnd(-.6, .6), y, z: rnd(.1, 1), vx: Math.cos(a) * 3.8 * q, vy: rnd(2.6, 6.6) * q, vz: rnd(-.4, 3) * q, g: 9.5, r: rnd(.45, .8), l: rnd(1.5, 2.6), w: rnd(-13, 13) }); } } if (w === 'dief') for (let i = 0; i < 26; i++) v.een('lok', { x: x + rnd(-.5, .5), y: y + .3, z: .9, vx: rnd(-3, 3), vy: rnd(2, 5), vz: rnd(0, 2), g: 7, r: rnd(.6, 1.2), l: 1.3 }); if (w === 'schuim') v.wolk(x, y + .4, 1, 16, .32, '#ffffff'); });
    if (t >= B) { L.l.position.set(x, y, 1.28 * veer(stuk(t, B, B + .75))); L.kier.material.color.set(kl).multiplyScalar(1.3 * (1 - .6 * stuk(t, B, B + 1))); this.licht.position.set(x, y + .6, 2.1); this.licht.intensity = lerp(goud ? 12 : 13, goud ? 4 : 7, zacht(stuk(t, B, B + 1.1))); }
    this.flits = Math.max(0, (this.flits || 0) - dt * 2.2); this.p.eind.uniforms.flits.value = this.flits;
    const op = veer(stuk(t, TIJD.ding, TIJD.ding + .7)), spr = goud || w === 'dief', T0 = goud ? 3.05 : S + .1, T1 = T0 + .42, sp = spr ? stuk(t, T0, T1) : 0, weg = spr ? 1 : 1 - zacht(stuk(t, 4.4, 4.7)); o.visible = t > TIJD.ding && (spr ? t < T1 : weg > 0);
    if (o.visible) {
      this.a.set(x, lerp(y - .3, y + (goud ? 1.05 : 1.0), op), lerp(.4, 1.7, zacht(stuk(t, 1.4, 1.85)))); const z = A.naar?.(); if (z && sp > 0) { this.b.set(z.x * 2 - 1, 1 - z.y * 2, .5).unproject(this.p.cam).sub(this.p.cam.position).normalize().multiplyScalar((goud ? 3.6 : 3) * this.ver).add(this.p.cam.position); this.a.lerp(this.b, sp * sp); this.a.y += Math.sin(sp * 3.14) * .8; } o.position.copy(this.a); o.rotation.set(0, 0, 0); k.position.set(0, 0, 0); k.rotation.set(0, 0, 0);
      const gr = { goud: 1.05, dief: 1.0, schuim: .72, sleutel: .78, wissel: .92 }[w] * klem(op * 1.15, .02, 1.2) * weg * (goud ? 1 - .45 * sp : 1); o.scale.setScalar(Math.max(.001, gr));
      if (goud) { k.rotation.y = (1 - uitrol(stuk(t, TIJD.ding, 2.3))) * -12.6 + Math.sin(t * 2.4) * .22; k.rotation.z = Math.sin(t * 3.1) * .06; k.position.y = Math.sin(t * 2.6) * .05; if (Math.random() < dt * 14) v.een('ster', { x: x + rnd(-1.2, 1.2), y: y + 1 + rnd(-.5, .5), z: 2.2, vy: .3, g: 0, r: rnd(.06, .15), l: .4, c: '#fffbe0' }); }
      if (w === 'dief') { const kijk = Math.sin(klem((t - 1.75) / .62) * 6.28); o.ogen.forEach(u => { u.position.x = .06 * kijk; }); k.rotation.y = kijk * .45; k.position.y = Math.abs(Math.sin(t * 11)) * .09 * (1 - sp); k.rotation.z = Math.sin(t * 11) * .07 - sp * .5; k.scale.y = 1 - .12 * zacht(stuk(t, T0 - .2, T0 - .02)) * (1 - sp); }
      if (w === 'schuim') { const sch = stuk(t, 1.7, 1.8) * (1 - stuk(t, 2.32, 2.42)), sproei = t > S && t < 3.5; k.position.y = Math.sin(t * 44) * .16 * sch; k.rotation.z = .2 * Math.sin(t * 22) * sch; const mik = zacht(stuk(t, 2.32, 2.5)); k.rotation.x = .12 * mik; k.rotation.y = .75 * mik * A.kant; if (sproei) { k.position.x = Math.sin(t * 90) * .015; const n = Math.random() < dt * 60 ? 2 : 1; for (let i = 0; i < n; i++) v.een('rook', { x: x + .28 * A.kant, y: y + 1.62, z: 2.0, vx: rnd(2.6, 4.6) * A.kant, vy: rnd(-.7, .5), vz: rnd(1.6, 3.2), g: 1.4, r: rnd(.05, .1), groei: rnd(.35, .6), l: rnd(.5, .8), wr: .6, c: '#ffffff' }); } }
      if (w === 'sleutel') { k.rotation.y = (1 - uitrol(stuk(t, TIJD.ding, 2.2))) * -12.6 + Math.sin(t * 2.2) * .5; k.rotation.z = .35 + Math.sin(t * 3) * .05; }
      if (w === 'wissel') { const q = t - TIJD.ding; k.rotation.z = -q * q * 1.5; k.rotation.y = Math.sin(t * 2) * .25; }
    }
    if (w === 'schuim') { this.keer('schud', 1.72, () => this.klank('schud')); this.keer('spuit', S, () => this.klank('spuit')); } if (spr) this.keer('sprong', T0, () => this.klank('zoef')); if (w === 'wissel') this.keer('tover2', 2.5, () => this.klank('tover')); if (goud) this.keer('land', 2.0, () => { this.klank('win'); v.confetti(x, y + 1, 1.6, 80); });
    if (goud || w === 'sleutel') { const st = this.straal; st.position.set(x, y + 1.0, 1.0); st.quaternion.copy(this.p.cam.quaternion); st.rotateZ(t * .5); st.material.opacity = (goud ? .4 : .3) * zacht(stuk(t, 1.5, 2.1)) * (1 - stuk(t, goud ? T0 : 3.6, goud ? T0 + .3 : 4)); st.scale.setScalar(goud ? .95 : .7); }
    /* bij de sleutel lichten er laatjes op die nog dicht zijn */
    if (w === 'sleutel') { this.keer('kies', 2.7, () => { A.op = this.lades.map((_, i) => i).filter(i => !this.data?.[i]?.open && i !== A.i).sort(() => Math.random() - .5).slice(0, 9); }); A.op?.forEach((i, n) => { const q = this.lades[i], g = zacht(stuk(t, 2.7 + n * .06, 2.95 + n * .06)); q.kier.visible = true; q.kier.material.color.set('#ffb42e').multiplyScalar(1.8 * g * (.7 + .3 * Math.sin(t * 12 + n))); q.l.position.z = .16 * g * Math.abs(Math.sin(t * 9 + n * 2)); }); }
    const uitz = zacht(stuk(t, 2.7, 3.7)); this.van.z += uitz * (w === 'sleutel' ? 6 : 2.4) * this.ver;
  }
  pech(A, dt) {
    const [x, y] = this.vlieg(A, 7.4), L = this.lades[A.i], t = A.t, v = this.p.vlieg, td = this.tond; L.kier.material.color.set('#ff2a1a').multiplyScalar(2.2 * stuk(t, .4, 1.2) * (.7 + .3 * Math.sin(t * 24)));
    this.keer('kraak', .72, () => this.klank('kraak')); this.keer('zoem', 1.35, () => this.klank('zoem')); this.keer('sprong', TIJD.sprong, () => { this.klank('zoef'); });
    const o = zacht(stuk(t, .75, 1.35)); L.l.position.set(x + (t > 1.2 && t < 2.5 ? Math.sin(t * 90) * .012 : 0), y, 1.25 * o); this.licht.color.set('#ff4a2a'); this.licht.position.set(x, y + .2, 1.5); this.licht.intensity = 11 * o * (.8 + .2 * Math.sin(t * 31));
    td.visible = t > 1.3 && t < TIJD.sprong + .42; if (td.visible) {
      const op = veer(stuk(t, 1.3, 1.95)), sp = stuk(t, TIJD.sprong, TIJD.sprong + .42), hurk = zacht(stuk(t, TIJD.sprong - .24, TIJD.sprong - .02)) * (1 - stuk(t, TIJD.sprong - .02, TIJD.sprong + .08)), kijk = Math.sin(klem((t - 1.72) / .62) * 6.28) * (1 - sp);
      this.a.set(x, lerp(y - .3, y + 1.0, op) - .3 * hurk, lerp(.4, 1.55, zacht(stuk(t, 1.4, 1.85)))); const z = A.naar?.(); if (z && sp > 0) { this.b.set(z.x * 2 - 1, 1 - z.y * 2, .5).unproject(this.p.cam).sub(this.p.cam.position).normalize().multiplyScalar(2.1 * this.ver).add(this.p.cam.position); this.a.lerp(this.b, sp * sp); this.a.y += Math.sin(sp * 3.14) * .7; }
      td.position.copy(this.a); td.rotation.set(-.1 + .9 * sp, kijk * .7, Math.sin(t * 5) * .06 - 1.1 * sp); const gr = .82 * klem(op * 1.15, .02, 1); td.scale.set(gr + .12 * hurk, gr - .2 * hurk, gr); this.tk.position.set(Math.sin(t * 131) * .016, Math.sin(t * 117) * .012, 0); this.ogen.forEach(u => { u.position.x = .055 * kijk; u.position.y = -.02; });
      if (Math.random() < dt * 26) v.een('lok', { x: x + rnd(-.5, .5), y: y + rnd(0, .8), z: 1.2, vx: rnd(-1.6, 1.6), vy: rnd(1, 3), vz: rnd(0, 1.4), g: 6, r: rnd(.6, 1.1), l: 1.3 });
    }
    if (t > 2.6) { const q = zacht(stuk(t, 2.6, 3.6)); this.van.z += q * 3 * this.ver; }
    if (t > TIJD.sprong + .5) this.licht.color.set('#ffc24a');
  }
}
