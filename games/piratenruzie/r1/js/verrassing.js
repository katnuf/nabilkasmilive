// Finale: de meeuw die je niet moet raken en de schatkist met verrassingen (vijf voordelen, vijf keer pech).
import * as T from '../../basis/three.js?v=39';
import { V3, deel, geo, matVerf, tijd, klem, lerp, zacht, uitrol, veer, rnd } from '../../basis/wereld.js?v=39';
import { speel } from '../../basis/geluid.js?v=39';

const I = s => `<svg viewBox="0 0 64 64" fill="none" stroke="#1d2150" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${s}</svg>`;
/* nu: gebeurt meteen op de boot; anders geldt het voor het volgende schot. kan: alleen als het zin heeft */
export const VONDST = {
  extra: { goed: 1, nu: 1, kop: 'Extra kokosnoot', uit: 'Jullie krijgen er een schot bij.', noot: '+1', kan: () => true },
  reus: { goed: 1, kop: 'Reuzennoot', uit: 'Het volgende schot telt voor twee treffers.', noot: '×2', kan: t => t.noten > 0 },
  heel: { goed: 1, nu: 1, kop: 'Timmerman', uit: 'Eén treffer op jullie boot wordt gerepareerd.', kan: t => t.stuk > 0, beeld: I('<path d="M12 52 36 28" stroke="#1d2150" stroke-width="13"/><path d="M12 52 36 28" stroke="#c98148" stroke-width="6"/><path d="M27 19 40 6l18 18-13 13z" fill="#cfd8e6"/><path d="m33 13 18 18"/>') },
  kijker: { goed: 1, kop: 'Toverkijker', uit: 'Bij het volgende schot zie je waar de noot landt.', kan: t => t.noten > 0, beeld: I('<path d="m6 40 28-16 7 12-28 16z" fill="#c98148"/><path d="m34 24 17-10 9 15-19 7z" fill="#ffc53a"/><path d="M22 47v11M22 47l-8 11M22 47l9 11"/>') },
  schild: { goed: 1, nu: 1, kop: 'Zeepbel', uit: 'De volgende treffer op jullie boot ketst af.', kan: t => !t.schild, beeld: I('<circle cx="32" cy="32" r="25" fill="#bfeefa"/><path d="M17 27c2-6 7-10 13-11" stroke="#fff" stroke-width="6"/><circle cx="43" cy="43" r="3" fill="#fff" stroke="none"/>') },
  steel: { goed: 0, nu: 1, kop: 'Dief!', uit: 'Een meeuw pikt een kokosnoot van jullie.', plaat: 'meeuw', kan: t => t.noten > 0 },
  slap: { goed: 0, kop: 'Slap elastiek', uit: 'Het volgende schot gaat minder ver.', kan: t => t.noten > 0, beeld: I('<path d="M32 60V38M32 38 14 24V8M32 38l18-14V8" stroke-width="12"/><path d="M32 60V38M32 38 14 24V8M32 38l18-14V8" stroke="#e0352b" stroke-width="5"/><path d="M14 12c4 26 32 26 36 0" stroke="#1d2150"/>') },
  lek: { goed: 0, nu: 1, kop: 'Lek!', uit: 'Jullie boot verliest een leven.', kan: (t, n) => t.stuk < n - 1, beeld: I('<path d="M32 5c12 16 19 25 19 35a19 19 0 0 1-38 0C13 30 20 21 32 5z" fill="#4fc3e8"/><path d="M22 41c1 6 5 10 11 10" stroke="#fff"/>') },
  mist: { goed: 0, kop: 'Dichte mist', uit: 'Het volgende schot is zonder bolletjes.', kan: t => t.noten > 0, beeld: I('<path d="M17 34a11 11 0 0 1 1-22 15 15 0 0 1 28 3 10 10 0 0 1 1 19z" fill="#fff"/><path d="M8 45h34M50 45h6M14 56h8M30 56h26"/>') },
  woest: { goed: 0, kop: 'Woeste zee', uit: 'Bij het volgende schot schommelt jullie boot.', kan: t => t.noten > 0, beeld: I('<path d="M4 44c0-22 14-34 30-30 12 3 14 17 4 19-6 1-9-4-7-8-9 1-10 13 0 17 9 3 20 1 29-6v20H4z" fill="#4fc3e8"/>') },
};
const NIKS = { goed: 0, niks: 1, kop: 'Oude sok', uit: 'Er zat niks in. Alleen een stinksok.', beeld: I('<path d="M22 6h18v28l12 9c7 6 1 17-8 15L24 47c-3-2-3-5-2-8z" fill="#ffc53a"/><path d="M22 15h18"/>') };
const KIST = V3(.45, 1.5, 1.7), $ = s => document.querySelector(s);

export class Verrassing {
  constructor(c) {
    Object.assign(this, c); const s = this.w.scene;
    const g = this.mw = new T.Group(); deel('meeuw_lijf', g); this.vL = deel('meeuw_vL', g); this.vR = deel('meeuw_vR', g); g.scale.setScalar(1.25); g.visible = false; s.add(g);
    this.buit = new T.Mesh(geo('noot'), matVerf); this.buit.scale.setScalar(.5); this.buit.position.set(.1, -.62, 0); this.buit.visible = false; g.add(this.buit);
    const wm = this.w.wolkm.clone(); wm.uniforms.a.value = new T.Color('#7d86a8'); wm.uniforms.b.value = new T.Color('#3a4068'); this.wolk = new T.Group(); [[0, 0, 0, 1], [-2.1, -.3, .4, .74], [2.2, -.25, .3, .8]].forEach(([x, y, z, m], i) => { const q = new T.Mesh(geo('wolk' + i), wm); q.position.set(x, y, z); q.scale.set(.56 * m, 1.15 * m, .6 * m); this.wolk.add(q); }); this.wolk.visible = false; s.add(this.wolk);
    /* bliksem: vier rechte stukken, geel met een inktrand */
    this.flits = new T.Group(); const P = [[.2, 4.4], [-.75, 2.7], [.35, 2.45], [-.35, 0]]; [['#1d2150', .5, -.12], ['#ffd23a', .3, 0], ['#fffbe0', .12, .1]].forEach(([kl, d, z]) => { const m = new T.MeshBasicMaterial({ color: kl }); for (let i = 0; i < 3; i++) { const [a, b] = [P[i], P[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), q = new T.Mesh(new T.BoxGeometry(d, l + d * .8, .06), m); q.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z); q.rotation.z = Math.atan2(b[0] - a[0], a[1] - b[1]); this.flits.add(q); } }); this.flits.visible = false; s.add(this.flits);
    const bel = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 n,v; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 n,v; uniform float t; void main(){ vec3 m=normalize(n); float f=1.-abs(dot(m,normalize(v))); vec3 c=mix(vec3(.75,.95,1.),mix(vec3(1.,.8,.95),vec3(.6,.95,.85),.5+.5*sin(m.y*5.+m.x*3.+t)),f); float g=smoothstep(.975,.99,dot(m,normalize(vec3(-.5,.62,.6)))); gl_FragColor=vec4(mix(c,vec3(1.),g),clamp(.13+.95*pow(f,1.7)+g*.95,0.,.97)); }' });
    this.bellen = [0, 1].map(() => { const m = new T.Mesh(new T.SphereGeometry(1, 40, 28), bel); m.visible = false; m.renderOrder = 12; s.add(m); return m; }); this.belm = bel; this.belt = [0, 0]; this.nieuw();
  }
  /* ---------- stand ---------- */
  nieuw() { this.dicht = true; this.basis = null; this.gehad ??= []; this.zak ??= []; this.sinds = 0; this.schot = 0; this.mee = 0; this.effect = null; this.opruimen(); this.chips(); }
  opruimen() { this.mee = 0; this.mw.visible = this.buit.visible = this.wolk.visible = this.flits.visible = false; this.w.deksel.rotation.x = 0; this.bellen.forEach(b => { b.visible = false; }); this.kaart(null); this.mist(false); this.boten.forEach(b => { b.rolz = 0; }); document.body.classList.remove('flits'); }
  /* voor "schot overdoen": zo stond de schatkist erbij */
  stand() { return { dicht: this.dicht, basis: this.basis && [...this.basis], zak: [...this.zak], gehad: [...this.gehad], sinds: this.sinds, schot: this.schot }; }
  terugNaar(o) { Object.assign(this, { ...o, zak: [...o.zak], gehad: [...o.gehad] }); this.valt = null; this.w.deksel.rotation.x = this.dicht ? 0 : -1.35; this.chips(); }
  aan() { return this.S.modus === 'finale' && !this.S.extra; }
  eff(i = this.S.aan) { return this.S.teams[i]?.vlg || null; }
  /* aan het begin van elke beurt */
  beurt() {
    const S = this.S, I = this.inst(), T_ = S.teams; this.schot++; this.boten.forEach(b => { b.rolz = 0; });
    if (!this.dicht && this.basis && T_.every((t, i) => t.schoten >= this.basis[i] + 2)) { this.dicht = true; this.basis = null; this.w.deksel.rotation.x = 0; speel('ting', .4); this.melding = tijd.nu + 4; }
    const e = this.eff(); this.mist(e === 'mist'); const b = this.boten[S.aan]; b.lading.scale.setScalar(e === 'reus' ? 1.25 : .72);
    this.mee = 0; this.sinds++; const kans = I.meeuw === 'altijd' ? 1 : I.meeuw === 'nooit' ? 0 : .1; if (this.aan() && e !== 'kijker' && (I.meeuw === 'altijd' || (this.schot > 2 && this.sinds > 3)) && Math.random() < kans) { this.mee = 1; this.mt = 0; this.mf = rnd(6); this.sinds = 0; this.mw.visible = true; this.buit.visible = false; speel('meeuw', .5); }
    this.chips();
  }
  chips() {
    const S = this.S; [0, 1].forEach(i => { const e = $('#eff' + i), t = S.teams[i], v = t && VONDST[t.vlg]; e.textContent = S.modus !== 'finale' || !t ? '' : v ? `Dit schot: ${v.kop.toLowerCase()}` : t.schild ? 'Zeepbel om de boot' : ''; e.classList.toggle('pech', !!v && !v.goed); });
    const k = $('#kistje'), r = this.basis && S.teams.length ? Math.max(1, 2 - Math.min(...S.teams.map((t, i) => t.schoten - this.basis[i]))) : 0; k.classList.toggle('open', !this.dicht); k.classList.toggle('aan', this.aan() && S.teams.length > 0); k.querySelector('span').textContent = this.dicht ? 'Schatkist op het eiland' : `Nieuwe schatkist over ${r} ${r === 1 ? 'ronde' : 'rondes'}`;
  }
  /* hoe hard en hoe scheef dit schot gaat */
  kracht(i = this.S.aan) { return this.eff(i) === 'slap' ? .8 : 1; }
  schommel() { if (this.eff() !== 'woest') return 0; const t = tijd.nu; return 7 * Math.sin(t * 1.9) + 3 * Math.sin(t * 3.1 + 1); }
  landt(p, v, GR, y = KIST.y) { const d = v.y * v.y + 2 * GR * (p.y - y); return d < 0 ? null : (t => ({ t, x: p.x + v.x * t }))((v.y + Math.sqrt(d)) / GR); }
  /* net na het loslaten: n is de vliegende noot */
  los(n, GR) {
    const S = this.S, t = S.teams[S.aan]; n.eff = t.vlg; t.vlg = null; n.r = n.eff === 'reus' ? .8 : .3; n.schade = n.eff === 'reus' ? 2 : 1; n.groot = n.eff === 'reus' ? 1.5 : .8; this.mist(false); this.boten[S.aan].rolz = 0;
    if (this.dicht && this.aan()) { const l = this.landt(n.p, n.v, GR); if (l && Math.abs(l.x - KIST.x) < 2.1 + (n.eff === 'reus' ? .7 : 0)) { n.kist = l.t; n.v.x = (KIST.x + klem(l.x - KIST.x, -.5, .5) - n.p.x) / l.t; } }
    this.chips();
  }
  /* bij elk stapje van de vlucht; true als er iets geraakt is */
  vlucht(n) {
    if (n.dood) return false; const S = this.S;
    if (this.mee === 1 && Math.hypot(n.p.x - this.mw.position.x, n.p.y - this.mw.position.y) < .7 + n.r) { this.donder(n); return true; }
    if (n.kist) { n.p.z = lerp(0, KIST.z, zacht((n.t / n.kist - .3) / .6)); if (n.t >= n.kist) { this.open(n); return true; } return false; }
    const j = 1 - S.aan, o = S.teams[j], d = this.boten[j]; if (o.schild && ((n.p.x - d.x) / 5) ** 2 + ((n.p.y - 2.5) / 4) ** 2 < 1) { this.plop(j, n); return false; } return false;
  }
  /* ---------- de meeuw ---------- */
  donder(n) {
    const S = this.S, w = this.w, p = this.mw.position; n.dood = 1; this.mee = 2; this.dt0 = 0; this.op = {}; this.valt = n; n.v.set(n.v.x * .15, 2.5, 1.5); w.schok = .4; S.traag = .3; speel('meeuw'); speel('bonk'); speel('meeuw', .35);
    for (let i = 0; i < 26; i++) w.deeltje('feest', { x: p.x, y: p.y, z: p.z + .3, vx: rnd(-3.5, 3.5), vy: rnd(0, 4.5), vz: rnd(0, 2), g: 2.2, wr: 1.6, r: rnd(.14, .28), l: rnd(1.4, 2.6), c: i % 4 ? '#ffffff' : '#c9d6ea' });
    this.beeld.strip('Oei, een meeuw!', p.clone().add(V3(0, 1.8, 0)), 'mis'); this.plek = p.clone(); this.fase('donder');
  }
  tikDonder(ech, dt) {
    const S = this.S, t = S.t, b = this.boten[S.aan], w = this.w, bij = (q, f) => { if (t >= q && !this.op[q]) { this.op[q] = 1; f(); } }, tm = S.teams[S.aan], n = this.valt;
    if (n) { n.v.y -= 11 * dt; n.p.addScaledVector(n.v, dt); this.noot.position.copy(n.p); this.noot.rotation.z += dt * 9; if (n.p.y < 0) { w.plons(n.p.x, n.p.z, 1.4); speel('plons'); this.noot.visible = false; this.valt = null; } }
    const x = b.x - b.kant * .4, u = t - .95; this.wolk.visible = u > 0; this.wolk.position.set(x + b.kant * 9 * (1 - uitrol(u / .5)), 8.1 + .08 * Math.sin(t * 40) * (u > .5 ? 1 : 0), .4);
    bij(.95, () => { this.noot.visible = false; this.valt = null; speel('trom'); document.body.classList.add('onweer'); });
    bij(1.75, () => { document.body.classList.add('flits'); setTimeout(() => document.body.classList.remove('flits'), 420); w.schok = 1; S.traag = .5; speel('dreun'); speel('boem', .03); tm.stuk = Math.min(this.inst().treffers, tm.stuk + 1); const q = V3(x, 3, .8); b.tref(tm.stuk, this.inst().treffers, q); w.splinters(q, ['#ffd23a', '#fff1d2', '#a9683a']); b.man.forEach(m => m.vrij || m.doe('schrik')); this.beeld.stuk(); this.beeld.au(S.aan); this.beeld.strip('Donderslag!', V3(x, 6.4, 0), 'mis', 'Eén leven kwijt'); speel('jammer', .4); for (let i = 0; i < 16; i++) w.deeltje('rook', { x: x + rnd(-1.4, 1.4), y: rnd(2.4, 3.6), z: 1, vx: rnd(-1, 1), vy: rnd(.6, 2), vz: rnd(0, 1), g: -.6, r: rnd(.2, .42), groei: .8, wr: 2, l: rnd(.8, 1.7), c: i % 2 ? '#5a6080' : '#8f97b4' }); });
    this.flits.visible = t > 1.75 && t < 2.15 && Math.sin(t * 60) > -.55; this.flits.position.set(x, 3.4, 1.2); if (t > 1.75) b.man.forEach(m => { if (!m.vrij && t < 2.8) m.wat !== 'schrik' && m.doe('schrik'); });
    if (t > 3.35) { this.wolk.visible = this.flits.visible = false; this.mw.visible = false; document.body.classList.remove('onweer'); this.verder(); return null; }
    return t < .9 ? { p: V3(this.plek.x, this.plek.y - .5, 17), k: V3(this.plek.x, this.plek.y - .6, 0), s: 7, br: 1.4 } : { p: V3(b.x + b.kant * 1, 5.4, 25), k: V3(b.x + b.kant * .6, 5, 0), s: 9, br: 1.4 };
  }
  /* ---------- de schatkist ---------- */
  kies() {
    const S = this.S, I = this.inst(), t = S.teams[S.aan]; if (VONDST[I.kist]) return I.kist;
    if (!this.zak.length) this.zak = [1, 1, 0, 0].sort(() => Math.random() - .5); const kant = this.zak.pop();      // per vier kisten twee keer voordeel en twee keer pech
    let L = Object.keys(VONDST).filter(k => VONDST[k].goed === kant && VONDST[k].kan(t, I.treffers)); const vers = L.filter(k => !this.gehad.includes(k)); if (vers.length) L = vers; else this.gehad = this.gehad.filter(k => !L.includes(k)); if (!L.length) return 'niks'; const k = L[Math.floor(Math.random() * L.length)]; this.gehad.push(k); return k;
  }
  open(n) {
    const S = this.S, w = this.w; this.dicht = false; this.basis = S.teams.map(t => t.schoten); this.noot.visible = false; this.k = this.kies(); this.v = VONDST[this.k] || NIKS; this.op = {}; w.schok = .35; speel('bonk'); speel('noot', .05);
    for (let i = 0; i < 24; i++) w.deeltje('ster', { x: KIST.x + rnd(-.6, .6), y: 1.7, z: 2.1, vx: rnd(-3, 3), vy: rnd(2, 7), vz: rnd(0, 2), g: 6, r: rnd(.08, .2), l: rnd(.7, 1.5), c: i % 2 ? '#ffd23a' : '#fff6c8' });
    this.boten[S.aan].man.forEach(m => m.vrij || m.doe('juich')); this.fase('kist'); this.chips();
  }
  tikKist() {
    const S = this.S, t = S.t, w = this.w, v = this.v, bij = (q, f) => { if (t >= q && !this.op[q]) { this.op[q] = 1; f(); } }; w.deksel.rotation.x = -1.35 * veer((t - .12) / .8) * (t > .12 ? 1 : 0);
    bij(.12, () => speel('ting')); bij(.5, () => { this.kaart(v); speel(v.goed ? 'blij' : 'jammer'); if (v.goed) w.feest(KIST.x, 3, 1.4, 60); });
    if (t > 2.75) { this.kaart(null); if (v.nu) { this.op = {}; this.fase('gevolg'); } else { if (!v.niks) S.teams[S.aan].vlg = this.k; this.chips(); this.verder(); } return null; }
    const sm = w.cam.aspect < 1; return { p: V3(1.6, 3.9, sm ? 13 : 12), k: V3(.45, sm ? 4.2 : 3.2, 1.7), s: 8, br: 1.2 };
  }
  tikGevolg(ech, dt) {
    const S = this.S, t = S.t, w = this.w, b = this.boten[S.aan], tm = S.teams[S.aan], N = this.inst().treffers, bij = (q, f) => { if (t >= q && !this.op[q]) { this.op[q] = 1; f(); } }, strip = (a, soort, klein) => this.beeld.strip(a, V3(b.x + b.kant * .4, 5.6, 0), soort, klein); let duur = 1.6;
    if (this.k === 'extra') bij(.35, () => { const m = new T.Mesh(geo('noot'), matVerf), p = b.noten[Math.min(tm.noten, 15)].plek; m.scale.setScalar(.56); m.castShadow = true; w.scene.add(m); this.film.val.push({ m, boot: b, t: 0, d: .6, dx: 1.5, doel: [p.x, p.y, p.z], klaar: () => { tm.noten++; b.toonNoten(Math.min(16, tm.noten)); this.beeld.tel(S.aan, tm.noten); speel('noot'); strip('Plus één!', 'raak'); b.man.forEach(q => q.vrij || q.doe('juich')); } }); });
    if (this.k === 'heel') { [.35, .6, .85].forEach(q => bij(q, () => { speel('bonk'); b.duw = { t: tijd.nu, k: .3 }; for (let i = 0; i < 9; i++) w.deeltje('ster', { x: b.x + rnd(-2, 2), y: rnd(1.5, 3.5), z: 1.8, vx: rnd(-3, 3), vy: rnd(1, 4), g: 4, r: rnd(.1, .2), l: .6, c: i % 2 ? '#ffd23a' : '#ffffff' }); })); bij(1, () => { tm.stuk = Math.max(0, tm.stuk - 1); b.maakHeel(tm.stuk, N); this.beeld.stuk(); strip('Gemaakt!', 'raak'); speel('blij'); b.man.forEach(q => q.vrij || q.doe('juich')); }); duur = 1.95; }
    if (this.k === 'schild') bij(.3, () => { tm.schild = 1; this.belt[S.aan] = tijd.nu; speel('ting'); speel('aura', .05); strip('Zeepbel!', 'raak'); this.chips(); });
    if (this.k === 'lek') { bij(.45, () => { tm.stuk++; b.tref(tm.stuk, N, V3(b.x, 1, 1.4)); this.beeld.stuk(); this.beeld.au(S.aan); w.schok = .5; speel('bonk'); speel('plons', .1); strip('Lek!', 'mis', 'Eén leven kwijt'); b.man.forEach(q => q.vrij || q.doe('schrik')); }); if (t > .45 && t < 1.7) for (let i = 0; i < 3; i++) w.deeltje('nat', { x: b.x + b.kant * .9 + rnd(-.15, .15), y: 1.9, z: .9, vx: rnd(-1.2, 1.2), vy: rnd(5, 9), vz: rnd(0, 1.4), r: rnd(.06, .17), l: rnd(.7, 1.2), c: i % 2 ? '#e9fbff' : '#9fe9f2', water: 1 }); duur = 1.95; }
    if (this.k === 'steel') { // meeuw duikt naar de mand, pakt een noot en is weg
      const m = this.mw, d = b.punt(b.d.mand.thuis.x, 3.0, b.d.mand.thuis.z), u = klem(t / .85), e = klem((t - .95) / .9); m.visible = true; const v = V3(d.x + b.kant * 10, 9.5, 2.5), z = V3(d.x - b.kant * 11, 9.5, 2); if (t < .95) m.position.lerpVectors(v, d, uitrol(u)); else m.position.lerpVectors(d, z, e * e * .6 + e * .4); m.position.y += .1 * Math.sin(t * 14); m.rotation.set(0, b.kant > 0 ? Math.PI + .3 : -.3, t < .95 ? .35 * (1 - u) : -.3); this.klap(t < .95 ? 11 : 17);
      bij(.05, () => speel('meeuw')); bij(.95, () => { this.buit.visible = true; tm.noten = Math.max(0, tm.noten - 1); b.toonNoten(Math.min(16, tm.noten)); this.beeld.tel(S.aan, tm.noten); speel('noot'); speel('meeuw', .1); strip('Dief!', 'mis', 'Eén kokosnoot weg'); b.man.forEach(q => q.vrij || q.doe('boos')); }); duur = 1.95; if (t > duur) m.visible = this.buit.visible = false;
    }
    if (t > duur) { this.chips(); this.verder(); return null; } return { p: V3(b.x + b.kant * .8, 4.9, 20), k: V3(b.x + b.kant * .3, 3.6, 0), s: 9, br: 1.4 };
  }
  kaart(v) { const e = $('#vondst'); if (!v) { e.className = ''; return; } e.querySelector('small').textContent = v.niks ? 'Niks' : v.goed ? 'Voordeel' : 'Pech'; e.querySelector('i').innerHTML = v.noot ? `<img src="${this.P.noot}" alt=""><u>${v.noot}</u>` : v.plaat ? `<img src="${this.P[v.plaat]}" alt=""><u>−1</u>` : v.beeld; e.querySelector('i').className = v.plaat ? 'lucht' : ''; e.querySelector('b').textContent = v.kop; e.querySelector('span').textContent = v.uit; e.className = 'aan ' + (v.goed ? 'goed' : 'pech'); }
  mist(a) { $('#mist').classList.toggle('aan', a); }
  /* ---------- de zeepbel ---------- */
  plop(j, n) { const S = this.S, d = this.boten[j], w = this.w; S.teams[j].schild = 0; this.bellen[j].visible = false; n.dood = 1; n.boing = 1; n.v.set(-n.v.x * .35, Math.abs(n.v.y) * .25 + 3.5, 3.6); speel('stil'); speel('ting', .05); w.schok = .25; for (let i = 0; i < 46; i++) { const a = rnd(6.28), r = Math.sqrt(Math.random()); w.deeltje('nat', { x: d.x + Math.cos(a) * 4.8 * r, y: 2.5 + Math.sin(a) * 3.7 * r, z: 1.6, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3 + 1, vz: rnd(1.5), g: 5, r: rnd(.05, .15), l: rnd(.5, 1.1), c: i % 2 ? '#d9f8ff' : '#ffd9f2' }); } this.beeld.strip('Plop!', n.p.clone().add(V3(0, 1.4, 0)), 'mis', 'De zeepbel ving hem op'); d.man.forEach(m => m.vrij || m.doe('juich')); this.chips(); }
  klap(s = 9) { const v = .55 * Math.sin(tijd.nu * s); this.vL.rotation.x = -v; this.vR.rotation.x = v; }
  /* ---------- elke tel ---------- */
  tik(ech, dt) {
    const S = this.S, f = S.fase; this.belm.uniforms.t.value = tijd.nu * 1.4;
    [0, 1].forEach(i => { const m = this.bellen[i], b = this.boten[i], a = S.modus === 'finale' && S.teams[i]?.schild && !['einde', 'eindfilm', 'film', 'start'].includes(f); m.visible = !!a; if (a) { const q = klem(veer((tijd.nu - this.belt[i]) / .9), 0, 1.3), z = 1 + .015 * Math.sin(tijd.nu * 3); m.position.set(b.x - b.kant * .1, 2.5 + b.g.position.y * .5, 0); m.scale.set(5 * q * z, 4 * q / z, 3.4 * q); } });
    if (this.mee === 1) {
      if (f === 'beurt') this.mw.visible = false;
      else if (f !== 'samen' && f !== 'vlucht') { this.mee = 0; this.mw.visible = false; }
      else { this.mw.visible = true; const b = this.boten[S.aan], m = this.mw, t = this.mt += dt, u = uitrol(t / 1.5), sm = this.w.cam.aspect < 1, x = (sm ? 6.6 : 7.8) + (sm ? 2.2 : 3.4) * Math.sin(t * .75 + this.mf), y = 6.7 + 1.35 * Math.sin(t * 1.15 + this.mf * 2), r = Math.cos(t * .75 + this.mf) * b.kant; m.position.set(b.x + b.kant * lerp(19, x, u), lerp(10.5, y, u), 0); m.rotation.set(0, lerp(m.rotation.y, r > 0 ? .35 : Math.PI - .35, 1 - Math.exp(-6 * dt)), .12 * Math.cos(t * 1.15)); this.klap(8); if (t > .9 && t - dt <= .9) this.beeld.strip('Pas op, een meeuw!', m.position.clone().add(V3(0, 1.3, 0)), 'mis', 'Niet raken'); }
    } else if (this.mee === 2) { const m = this.mw; m.position.y += dt * 3.2; m.position.x += dt * 5 * this.boten[S.aan].kant; m.position.z -= dt * 2; m.rotation.z = .5 * Math.sin(tijd.nu * 22); this.klap(26); if (f !== 'donder') { this.mee = 0; m.visible = false; } }
    if (this.eff() === 'woest' && f === 'samen') { const q = this.schommel(), b = this.boten[S.aan]; b.rolz = b.kant * q * .013; }
    if (f === 'donder') return this.tikDonder(ech, dt); if (f === 'kist') return this.tikKist(); if (f === 'gevolg') return this.tikGevolg(ech, dt); return null;
  }
}
