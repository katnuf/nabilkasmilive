// De denkzaal: het 3D-decor van De Slimste Drerrie en alle filmpjes. Elk filmpje is een functie van de tijd (f = seconden sinds het begin).
import * as T from './three.js?v=47';
import { V3, Podium, deel, veel, verf, vlak, tijd, klem, lerp, zacht, veer, uitrol, stuk, rnd, rand } from './kern.js?v=47';
import { Figuur, SPELERS, PROF } from './figuur.js?v=47';
const S = Math.sin, C = Math.cos, PI = Math.PI;
/* Zo lang duurt elk filmpje. De klappen vallen gelijk met het geluid (geluid/*.mp3): titel en ondertitel staan in FILM.titel in shared.js. */
export const DUUR = { open: 5.8, r1i: 3.4, r2i: 3.4, r3i: 4.9, weg: 4.2, einde: 4.4 };
const HOEK = [-.3, 0, .3], PLEK = [[-3.7, .55], [0, -.25], [3.7, .55]];

function lichtplas(ouder, x, y, z, r, kl, sterk) {
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: new T.Color(kl) }, s: { value: sterk } }, vertexShader: 'varying vec2 u; void main(){ u=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform vec3 k; uniform float s; void main(){ float d=max(0.,1.-length(u)*2.); gl_FragColor=vec4(k*s*d*d,1.); }' });
  const q = new T.Mesh(new T.PlaneGeometry(r * 2, r * 2), m); q.position.set(x, y, z); q.renderOrder = 4; ouder.add(q); q.sterk = v => { m.uniforms.s.value = v; q.visible = v > .003; }; return q;
}
function bundel(ouder, r0, r1, h, kl, sterk) {
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: new T.Color(kl) }, s: { value: sterk } }, vertexShader: 'varying vec2 u; varying float r; void main(){ u=uv; vec4 p=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*normal); r=abs(dot(n,normalize(-p.xyz))); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec2 u; varying float r; uniform vec3 k; uniform float s; void main(){ gl_FragColor=vec4(k*s*pow(u.y,1.4)*pow(r,1.8),1.); }' });
  const g = new T.CylinderGeometry(r0, r1, h, 48, 1, true); g.translate(0, -h / 2, 0); const q = new T.Mesh(g, m); q.renderOrder = 5; ouder.add(q); q.sterk = v => { m.uniforms.s.value = v; q.visible = v > .003; }; return q;
}
function punt(kl, kracht, x, y, z, bereik, ouder) { const l = new T.PointLight(kl, kracht, bereik, 1.6); l.position.set(x, y, z); l.vol = kracht; ouder.add(l); return l; }

export class Zaal {
  constructor(canvas, { staand = false } = {}) {
    const p = this.p = new Podium(canvas, { gloed: .5 }), s = p.scene, g = this.g = new T.Group(); s.add(g); this.staand = staand;
    s.background = new T.Color('#0b1238'); s.fog = new T.Fog('#1a2668', 26, 60); rand.links.value.set('#5a93ff'); rand.rechts.value.set('#ff8a3a');
    /* licht */
    this.hemel = new T.HemisphereLight('#a9bcff', '#ff9a5a', 1.5); s.add(this.hemel);
    const z = this.zon = new T.DirectionalLight('#fff0dc', 2.3); z.position.set(5, 13, 13); z.target.position.set(0, 1, -1); z.castShadow = true; z.shadow.mapSize.set(2048, 2048); Object.assign(z.shadow.camera, { left: -11, right: 11, top: 11, bottom: -8, near: 1, far: 45 }); z.shadow.bias = -.0004; z.shadow.normalBias = .035; z.shadow.radius = 4; s.add(z, z.target);
    this.warm = [punt('#ffb04a', 34, 0, 6.2, -4.6, 15, s), punt('#ff8a3a', 14, -8.5, 4.4, 1, 12, s), punt('#5a93ff', 14, 8.5, 4.4, 1, 12, s)];
    /* zaal */
    const W = -7.4; deel('grond', g, undefined, false); deel('vloer', g, undefined, false); (this.emb = deel('embleem', g, undefined, false)).position.set(0, 0, 4.35); deel('muur', g, undefined, false).position.z = W;
    const nis = deel('nis', g); nis.position.set(0, 1.35, W + .1); nis.scale.setScalar(1.06);
    const K = [['kast0', -4.75], ['kast1', -8.0], ['kast2', -11.25], ['kast2', 4.75], ['kast0', 8.0], ['kast1', 11.25]]; for (const [n, x] of K) deel(n, g).position.set(x, 0, W + .75);
    deel('ladder', g).position.set(6.4, 0, W + 1.75); g.children.at(-1).rotation.set(-.14, 0, .03);
    /* de grote snorlamp met een krans van lampjes */
    const L = this.snorlamp = new T.Group(); L.position.set(0, 3.15, W + .72); L.scale.setScalar(.98); g.add(L); this.lampstof = verf({ gloed: 1.25 }); deel('snorlamp', L, this.lampstof, false); this.lampsnor = deel('snorlamp_snor', L); deel('snorlamp_voet', L);
    this.lampgloed = lichtplas(g, 0, 5.2, W + .62, 5.4, '#ffb03a', .5);
    this.krans = verf({ gloed: 1.4 }); this.krans2 = verf({ gloed: 1.4 }); const kr = []; for (let i = 0; i <= 26; i++) { const a = PI * i / 26, b = 3.2; kr.push([-C(a) * b, 5.5 + S(a) * b, W + .62]); } for (let i = 1; i < 9; i++) for (const q of [1, -1]) kr.push([3.2 * q, 5.5 - i * .44, W + .62]); [this.krans, this.krans2].forEach((m, j) => veel('bolletje', kr.filter((_, i) => i % 2 === j), g, m, false));
    this.stralen = new T.Group(); L.add(this.stralen); this.stralen.position.set(0, 2.1, .1); for (let i = 0; i < 9; i++) { const q = new T.Group(); q.rotation.z = (i - 4) * .36; const m = deel('straal', q, this.lampstof, false); m.position.y = 1.95; m.scale.set(.75, .55, .75); this.stralen.add(q); }
    /* hangende lampen */
    this.hang = [[-6.3, 7.3, -2.2], [-3.1, 8.2, -3.4], [3.1, 8.2, -3.4], [6.3, 7.3, -2.2], [-8.6, 6.4, .8], [8.6, 6.4, .8]].map(([x, y, zz], i) => { const q = new T.Group(); q.position.set(x, y + 3, zz); const b = new T.Group(); b.position.y = -3; q.add(b); deel('hanglamp', b, undefined, false); const k = deel('hangpeer', b, this.hangstof ||= verf({ gloed: 1.25 }), false); k.scale.setScalar(1.35); g.add(q); q.i = i; return q; });
    /* spullen */
    const zet = (n, x, zz, r = 0, sch = 1, y = 0) => { const m = deel(n, g); m.position.set(x, y, zz); m.rotation.y = r; m.scale.setScalar(sch); return m; };
    zet('krijtbord', -7.2, -2.6, .55); zet('wereldbol', 7.3, -2.6, -.5, 1.15); zet('stapel2', 8.9, -.9, .4, 1.05); zet('stapel1', -9.1, .3, -.3, 1.05); zet('stapel3', 6.0, -4.2, .2, 1.1); zet('stapel1', -5.4, -4.7, .9, 1); const po = zet('potlood', -8.7, 1.8, 0, .8, .2); po.rotation.set(PI / 2, 0, .5);
    this.beker = zet('beker', 0, 0, 0, 1); this.beker.visible = false;
    /* drie lessenaars met een lamp, een knop en een speler erachter */
    this.tafel = SPELERS.map((o, i) => { const q = new T.Group(), [x, zz] = PLEK[i]; q.position.set(x, 0, zz); q.rotation.y = -HOEK[i]; g.add(q); const st = verf({ trui: o.kleur }); q.scale.y = .9; deel('lessenaar', q, st); const kn = deel('knopje', q); kn.position.set(-.62, 1.41, .12); const v = deel('lampvoet', q); v.position.set(.72, 1.32, -.02); const uit = deel('peer_uit', q), stof = verf({ gloed: 1.5 }), aan = deel('peer', q, stof, false); for (const b of [uit, aan]) { b.position.set(.72, 1.82, -.02); b.scale.setScalar(1.12); } const gl = lichtplas(q, .72, 2.25, .1, 1.5, '#ffd24a', 0); return { g: q, uit, aan, stof, gl, kn, licht: 0, zet(v) { this.licht = v; aan.visible = v > .02; uit.visible = !aan.visible; stof.u.gloed.value = .5 + 1.15 * v; gl.sterk(.7 * v); } }; });
    this.sp = SPELERS.map((o, i) => { const f = new Figuur(o); g.add(f.g); return f; }); this.prof = new Figuur(PROF); g.add(this.prof.g);
    /* luik in de vloer */
    const lk = this.luik = new T.Group(); lk.position.set(0, .005, 3.4); g.add(lk); deel('luik_rand', lk); this.gat = deel('luik_gat', lk, undefined, false); this.deur = [1, -1].map(q => { const d = new T.Group(); d.position.set(-1.0 * q, .02, 0); d.scale.x = q; deel('luik_deur', d); lk.add(d); return d; }); lk.visible = false;
    /* grote dingen voor de filmpjes */
    this.vragen = Array.from({ length: 7 }, (_, i) => { const m = deel(i === 6 ? 'uitroep' : 'vraag', g, verf({ trui: ['#ff6a14', '#4aa8ff', '#ffc93a', '#fff0d2', '#ff6a14', '#4aa8ff', '#ffc93a'][i] })); m.visible = false; return m; });
    this.stukken = ['#ff6a14', '#4aa8ff', '#ffc93a', '#fff0d2'].map((k, i) => { const m = deel('puzzel' + i, g, verf({ trui: k })); m.visible = false; return m; }); this.psnor = deel('puzzelsnor', g); this.psnor.visible = false;
    this.spot = [0, 1, 2].map(i => { const b = bundel(g, .25, 1.9, 10, '#fff0d0', 0); b.position.set(PLEK[i][0], 10, PLEK[i][1] - .5); b.sterk(0); return b; });
    this.donker = 0; this.film = null; this.f0 = 0; this.gedaan = new Set(); this.wie = [0, 1, 2]; this.stand = 'spel'; this.stem = 'rust'; this.leeg();
  }
  leeg() {
    for (const m of [...this.vragen, ...this.stukken, this.psnor, this.luik, this.beker]) m.visible = false; this.spot.forEach(b => b.sterk(0)); this.donker = 0; this.p.schok = 0;
    this.sp.forEach((f, i) => { f.wis(999); this.achter(f, i); f.g.visible = this.wie.includes(i); f.g.scale.setScalar(1); f.kijk = null; f.extra = null; f.doe('sta'); f.vers = 1; if (f.d.hoed) f.d.hoed.visible = true; }); this.tafel.forEach((q, i) => { q.g.visible = true; q.zet(0); q.g.scale.x = 1; q.g.position.set(PLEK[i][0], 0, PLEK[i][1]); q.g.rotation.y = -HOEK[i]; });
    const P = this.prof; P.kijk = null; P.extra = null; P.g.visible = true; P.g.scale.setScalar(1); P.vers = 1; P.wis(999); this.krijgPet(null);
  }
  achter(f, i, y = 0) { const h = -HOEK[i], [x, z] = PLEK[i]; f.zet(x - S(h) * 1.0, y + .24, z - C(h) * 1.0, h); }
  krijgPet(f) { if (this.pet) { this.pet.removeFromParent(); this.pet = null; } if (f) { this.pet = new T.Group(); deel('h_prof', this.pet); const k = deel('kwast', this.pet); k.position.set(.78, 1.3, .42); f.kop.add(this.pet); } return this.pet; }
  /* start een filmpje. o: { i: speler, wie: [spelers die er nog zijn] } */
  speel(naam, o = {}) { this.wie = o.wie || this.wie; this.leeg(); this.film = naam; this.o = o; this.f0 = 0; this.gedaan.clear(); this.p.vlieg.stop(); this.vers = 1; }
  rust(stand = 'spel') { this.film = null; this.stand = stand; this.leeg(); this.p.vlieg.stop(); this.vers = 1; }
  eens(k, t, fn) { if (this.f0 >= t && !this.gedaan.has(k)) { this.gedaan.add(k); fn(); } }
  nu() { return tijd.nu; }
  cam(x, y, z, a, b, c, fov = 32) { this.p.kijk(V3(x, y, z), V3(a, b, c), fov); }
  update(dt) {
    const t = tijd.nu, p = this.p; this.f0 += dt; if (!this.film) this.donker += ((this.doel || 0) - this.donker) * (1 - Math.exp(-4 * dt)); const f = this.f0; this.lichtAan = 1; this.lamp = null; this.emb.visible = true;
    if (this.film) FILMS[this.film].call(this, f, dt); else STAND[this.stand].call(this, f, dt);
    if (this.vers) { for (const q of [...this.sp, this.prof]) q.vers = 1; this.vers = 0; }
    for (const q of [...this.sp, this.prof]) if (q.g.visible) q.update(dt);
    const L = this.lichtAan * (1 - this.donker), kn = .88 + .12 * S(t * 2.1); const Q = this.lamp ?? L; this.lampstof.u.gloed.value = .3 + Q * kn; this.lampgloed.sterk(.62 * Q * kn); this.krans.u.gloed.value = .3 + L * (1.05 + .55 * S(t * 4)); this.krans2.u.gloed.value = .3 + L * (1.05 - .55 * S(t * 4)); this.hangstof.u.gloed.value = .3 + 1.0 * L;
    this.stralen.scale.setScalar(.94 + .06 * S(t * 3) + (this.lamp > 1 ? .35 * (this.lamp - 1) : 0)); this.stralen.visible = Q > .3; this.lampsnor.rotation.z = .035 * S(t * 1.7); this.hang.forEach(q => { q.rotation.z = .035 * S(t * .8 + q.i * 1.7); q.rotation.x = .02 * S(t * .7 + q.i); });
    const d = 1 - .86 * this.donker; this.hemel.intensity = 1.5 * d * (.25 + .75 * this.lichtAan); this.zon.intensity = 2.3 * d * (.15 + .85 * this.lichtAan); this.warm.forEach(l => { l.intensity = l.vol * L; }); p.teken(dt);
  }
  maat(w, h) { this.staand = h > w; this.p.maat(w, h); }
}

/* ---------- rustig beeld tijdens het spel: de professor kijkt mee boven het bord ---------- */
const STAND = {
  /* Het vraagbord ligt links over het beeld. De professor staat er zo achter dat zijn hoofd er net boven uitkomt. */
  spel(f) {
    const P = this.prof, st = this.stem, a = tijd.nu - (this.stemT || 0); this.sp.forEach(q => { q.g.visible = false; }); this.tafel.forEach(q => { q.g.visible = false; });
    P.zet(-4.6, 3.72 + .05 * S(tijd.nu * 1.3), 2.4, .22); P.g.scale.setScalar(.74); P.doe(st === 'goed' ? 'juich' : st === 'fout' ? 'sip' : this.praat ? 'praat' : 'rust'); P.kijk = st === 'goed' || st === 'fout' ? null : this.blik || null; P.kop.scale.setScalar(1);
    if (a > 1.8 && (st === 'goed' || st === 'fout')) this.stem = 'rust';
    this.cam(.5 + .12 * S(tijd.nu * .16), 2.55, 15.2, .5, 2.05, 0, 34);
  },
  /* achter de camera's bij een afvaller en aan het einde */
  wijd(f) { this.prof.g.visible = false; this.sp.forEach((q, i) => { q.g.visible = this.wie.includes(i); q.doe('sta'); }); this.cam(S(tijd.nu * .13) * .7, 3.6, 14.6, 0, 2.7, -1, 34); }
};

/* ---------- de filmpjes ---------- */
const FILMS = {
  /* het licht gaat aan, de spelers springen achter hun lessenaar en de professor landt */
  open(f) {
    const st = this.staand, P = this.prof; const aan = f < .16 ? 0 : f < .24 ? .8 : f < .42 ? .05 : f < .52 ? .9 : f < .7 ? .1 : f < .76 ? .6 : f < .95 ? .08 : 1; this.lichtAan = aan;
    for (const i of [0, 1, 2]) { const q = this.sp[i], t0 = 1.25 + .4 * i, a = f - t0; q.g.visible = a > 0; const h = klem(a / .45), y = a < .45 ? -2.4 + 2.4 * h + 1.5 * S(h * PI) : 0; this.achter(q, i, y); q.doe(a < .45 ? 'val' : a < 1.1 ? 'juich' : 'sta'); if (a > 0) q.g.scale.y = 1 - (a > .45 && a < .67 ? .16 * S((a - .45) / .22 * PI) : 0); this.eens('s' + i, t0 + .45, () => { const [x, z] = PLEK[i]; this.p.vlieg.wolk(x, .3, z - .3, 5, .22); this.p.schok = .16; }); this.tafel[i].zet(a > .45 ? .55 + .45 * veer((a - .45) * 2) : 0); }
    const b = f - 2.95, k = klem(b / .45); P.g.visible = b > 0; P.zet(0, b < .45 ? 7.5 * (1 - k * k) : 0, 4.1, 0); P.g.scale.set(1 + (b > .45 && b < .69 ? .14 * S((b - .45) / .24 * PI) : 0), 1 - (b > .45 && b < .69 ? .2 * S((b - .45) / .24 * PI) : 0), 1); P.doe(b < .45 ? 'val' : b < .88 ? 'buk' : 'toon');
    this.eens('land', 3.4, () => { this.p.schok = .55; this.p.vlieg.wolk(0, .15, 4.3, 14, .34, '#c9d4ff'); }); this.eens('feest', 3.95, () => { this.p.vlieg.confetti(-4, 5.2, 1.5, 50); this.p.vlieg.confetti(4, 5.2, 1.5, 50); });
    const q = zacht(stuk(f, 0, 1.9)), r = zacht(stuk(f, 2.7, 4.1)); /* liggend komt het logo rechts naast hem, staand komt het eronder */ st ? this.cam(0, lerp(5.6, 3.6, q) - 1.1 * r, lerp(9, 25, q) - 8.6 * r, 0, lerp(5.2, 3.1, q) - 1.9 * r, -2, 40) : this.cam(2.05 * r, lerp(5.6, 3.1, q) - .3 * r, lerp(6, 15, q) - 3.4 * r, 2.05 * r, lerp(5.2, 2.8, q) - .75 * r, -2, 34);
  },
  /* ronde 1: de professor denkt diep na, vraagtekens draaien om zijn hoofd, en dan heeft hij een idee */
  r1i(f) {
    const st = this.staand, P = this.prof, K = 1.55; this.sp.forEach(q => { q.g.visible = false; }); this.tafel.forEach(q => { q.g.visible = false; }); P.zet(0, 0, 3.2, 0); P.doe(f < K - .12 ? 'denk' : f < K + .1 ? 'schrik' : 'toon');
    this.donker = .55 * zacht(stuk(f, 0, .3)) * (1 - stuk(f, K - .05, K + .1)); const uit = uitrol(stuk(f, K, K + .7));
    this.vragen.forEach((m, i) => { const a = i / 7 * 6.283 + f * 1.9, r = (st ? 1.75 : 2.6) + uit * (st ? 3.4 : 5.5), in_ = veer(stuk(f, .02 + i * .07, .55 + i * .07)); m.visible = in_ > .01; m.position.set(C(a) * r, 2.75 + .35 * S(a * 2 + i) + uit * (1.4 * S(i * 2.1)) - (f > K + .6 ? (f - K - .6) ** 2 * 5 : 0), 3.2 + S(a) * r * .55 + uit * 1.2); m.rotation.set(.1 * S(f * 3 + i), a * .3 * uit + .35 * S(f * 2.2 + i * 2), .2 * S(f * 2.7 + i)); m.scale.setScalar(.62 * in_); });
    this.lamp = f < K ? 0 : 1 + .9 * Math.exp(-(f - K) * 3.2);
    this.eens('idee', K, () => { this.p.schok = .45; this.p.vlieg.sterren(0, 4.4, 1.5, 16, 7); });
    const q = zacht(stuk(f, 0, 1.4)), r = veer(stuk(f, K, K + .8)); st ? this.cam(0, 3.0, 15.4 - 1.6 * q + 1.2 * r, 0, 2.75 + .55 * r, 3, 36) : this.cam(0, 2.7 - .55 * r, 11.8 - 1.5 * q + 1.5 * r, 0, 2.45 - .45 * r, 3, 32);
  },
  /* ronde 2: vier puzzelstukken klikken in elkaar, de professor duwt het laatste stuk erin */
  r2i(f) {
    const st = this.staand, P = this.prof, K = 1.55; this.sp.forEach(q => { q.g.visible = false; }); this.tafel.forEach(q => { q.g.visible = false; });
    const VAK = [[-1, 1], [1, 1], [-1, -1], [1, -1]], VAN = [[-7, 6], [6.5, 7], [-7, -2.5], [st ? 1.05 : 2.6, 0]], tk = [.3, .8, 1.15, K], m0 = st ? .68 : .98, cx = st ? -.78 : 0, cy = st ? 3.1 : 3.0, z = 1.6;
    this.stukken.forEach((m, i) => { const t0 = tk[i], a = i === 3 ? zacht(stuk(f, 1.2, K)) ** 2 : stuk(f, t0 - .5, t0) ** 2, zw = 1 - a, x = cx + VAK[i][0] * m0 * (1 + 0) + (i === 3 ? VAN[3][0] : VAN[i][0]) * zw, y = cy + VAK[i][1] * m0 + (i === 3 ? 0 : VAN[i][1]) * zw; m.visible = f > (i === 3 ? 0 : t0 - .5); m.scale.setScalar(m0); m.position.set(x, y, z + (i === 3 ? 0 : 3 * zw)); m.rotation.set(i === 3 ? 0 : zw * 1.2, i === 3 ? 0 : zw * (i % 2 ? 1.6 : -1.6), (i === 3 ? .09 * S(f * 9) : 1.4 * (i % 2 ? 1 : -1)) * zw); this.eens('k' + i, t0, () => { this.p.schok = i === 3 ? .5 : .14; this.p.vlieg.sterren(cx + VAK[i][0] * m0 * .4, cy + VAK[i][1] * m0 * .4, z + .6, i === 3 ? 18 : 6, i === 3 ? 7 : 4); }); });
    const b = f - K, pl = b > 0 ? 1 + .07 * Math.exp(-b * 6) * C(b * 22) : 1; if (b > 0) this.stukken.forEach((m, i) => { m.scale.setScalar(m0 * pl); m.position.set(cx + VAK[i][0] * m0 * pl, cy + VAK[i][1] * m0 * pl, z); });
    this.psnor.visible = b > .02; this.psnor.position.set(cx, cy, z + .36); this.psnor.scale.setScalar(Math.max(.01, veer(b * 2.4)) * m0); this.psnor.rotation.z = .1 * Math.exp(-b * 3) * S(b * 20);
    const duw = zacht(stuk(f, 1.2, K)) ** 2, px = st ? 1.42 : 3.05; P.zet(b < 0 ? (st ? 2.5 - 1.05 * duw : 5.2 - 2.35 * duw) + (f < 1.2 ? .04 * S(f * 30) : 0) : px + zacht(stuk(b, .1, .5)) * (st ? .1 : .45), 0, 1.7 + (st ? .7 * stuk(b, .1, .5) : 0), b < .1 ? -1.35 : -.25); P.doe(b < 0 ? 'duw' : b < .15 ? 'duw' : 'juich'); if (st) P.g.scale.setScalar(.86);
    st ? this.cam(0, 3.0, 16.4 - .8 * zacht(f / 3), 0, 2.7, 1, 36) : this.cam(.55, 2.9 - .35 * zacht(stuk(b, 0, .7)), 12.6 - .8 * zacht(f / 3) + .5 * zacht(stuk(b, 0, .7)), .55, 2.75 - .75 * zacht(stuk(b, 0, .7)), 1, 34);
  },
  /* finale: de twee die over zijn staan tegenover elkaar, met de professor ertussen */
  r3i(f) {
    const st = this.staand, [a, b] = this.wie.length > 1 ? this.wie : [0, 2], P = this.prof, K = 2.4; this.sp.forEach((q, i) => { q.g.visible = i === a || i === b; }); this.tafel.forEach((q, i) => { q.g.visible = i === a || i === b; });
    const dx = st ? 2.15 : 3.15, dr = .95, zz = .9; for (const [i, s] of [[a, -1], [b, 1]]) { const T_ = this.tafel[i], q = this.sp[i], ko = uitrol(stuk(f, .05, .7)), x = s * (dx + (1 - ko) * 9); T_.g.position.set(x, 0, zz); T_.g.rotation.y = -s * dr; T_.g.scale.x = -s; q.zet(x + s * S(dr) * 1.0, .24, zz - C(dr) * 1.0, -s * dr); q.doe(f < .7 ? 'sta' : f < K ? 'boos' : f < K + .5 ? 'druk' : 'boos'); q.kijk = [s * -.2, .05]; T_.zet(f < .9 ? 0 : f < K ? (S(f * (7 + f * 6) + s) > 0 ? .9 : .1) : 1); }
    this.donker = .5 * zacht(stuk(f, 0, .4)) * (1 - stuk(f, K - .05, K + .12)); const h = f - K; P.g.visible = h > -.35; P.zet(0, h < 0 ? 6 * (1 - (1 + h / .35) ** 2) : 0, st ? -1.6 : -1.2, 0); P.doe(h < 0 ? 'val' : 'toon'); if (h > 0 && h < .25) P.g.scale.set(1.12, 1 - .18 * S(h / .25 * PI), 1); else P.g.scale.setScalar(1);
    this.eens('raak', K, () => { this.p.schok = .75; this.p.vlieg.wolk(0, .2, -.8, 12, .32, '#ffd9a8'); this.p.vlieg.sterren(-dx + .6, 2.4, 1.4, 10, 6); this.p.vlieg.sterren(dx - .6, 2.4, 1.4, 10, 6); }); this.eens('conf', 3.1, () => this.p.vlieg.confetti(0, 5.4, 1.5, 70));
    if (f < K) { const q = f / K, k = .5 * S(q * PI); st ? this.cam(lerp(-1.6, 1.6, zacht(q)), 2.8, 18.6, 0, 2.4, .4, 40) : this.cam(lerp(-3, 3, zacht(q)), 2.2 + k, 10.2, 0, 2.1, .4, 34); } else { const q = veer(stuk(f, K, K + 1)); st ? this.cam(0, 3.4, 17.4 + 2.2 * q, 0, 2.8, 0, 40) : this.cam(0, 2.9 - .4 * q, 9.4 + 2.6 * q, 0, 2.55 - .6 * q, 0, 34); }
  },
  /* afvallen: zwaaien, luik open, even blijven hangen, en weg */
  weg(f) {
    const st = this.staand, i = this.o.i ?? 0, q = this.sp[i], P = this.prof, A = 1.85, B = 2.3, E = 3.55; this.sp.forEach((s, j) => { s.g.visible = j === i; }); this.tafel.forEach(t => { t.g.visible = false; }); this.luik.visible = true; this.emb.visible = false; const LX = 0, LZ = 3.4;
    const v = f - B, y = f < B ? 0 : -9 * v * v; q.g.visible = y > -7; q.zet(LX, y, LZ, 0); q.doe(f < A ? 'zwaai' : f < B ? 'schrik' : 'val'); q.kijk = f > A + .12 && f < B ? [.05, -.9 + 1.5 * stuk(f, A + .28, A + .34)] : null;
    this.deur.forEach(d => { const a = f < A ? 0 : f < E - .2 ? 1.62 * veer(stuk(f, A, A + .45)) : 1.62 * (1 - zacht(stuk(f, E - .2, E))); d.rotation.z = -a * d.scale.x; }); this.gat.visible = f > A;
    this.eens('open', A, () => { this.p.schok = .3; }); this.eens('plof', B + .8, () => { this.p.vlieg.wolk(LX, -.2, LZ, 14, .36, '#dfe6ff'); this.p.vlieg.sterren(LX, .4, LZ + .5, 9, 5); }); this.eens('dicht', E, () => { this.p.schok = .22; });
    P.zet(st ? 1.5 : 2.5, 0, st ? 1.9 : 2.5, -.35 - .35 * stuk(f, B, B + .3)); P.doe(f < A ? 'zwaai' : f < B + .1 ? 'schrik' : f < E + .05 ? 'buk' : 'sip'); P.kijk = f > B ? [-.5, -.7] : null; if (st) P.g.scale.setScalar(.84);
    const d = zacht(stuk(f, B, B + .6)); st ? this.cam(.42, 3.3 + .9 * d, 15.6, .42, 2.2 - .5 * d, 3, 36) : this.cam(.8, 2.8 + 1.1 * d, 11.8, .8, 2.0 - .4 * d, 3, 34);
  },
  /* de winnaar krijgt de pet van de professor en de gouden beker. Hierna blijft het feest doorgaan. */
  einde(f) {
    const st = this.staand, i = this.o.i ?? 0, q = this.sp[i], P = this.prof, na = this.na ? zacht(stuk(f, this.na, this.na + .8)) : 0; this.sp.forEach((s, j) => { s.g.visible = j === i; }); this.tafel.forEach(t => { t.g.visible = false; });
    const zij = na * 3.05, hap = f < .75 ? 0 : 1; q.zet(zij, 0, 3.2, -.22 * na); q.doe(f < .7 ? 'kijkom' : f < 3.2 ? 'juich' : S(f * .45) > -.2 ? 'dans' : 'juich'); q.kijk = f < .7 ? [0, .9] : null;
    if (f > .2 && !this.pet) this.krijgPet(q); if (this.pet) { const a = klem((f - .2) / .55); this.pet.position.y = 4.4 * (1 - a * a) + (a >= 1 ? .1 * Math.exp(-(f - .75) * 5) * Math.abs(S((f - .75) * 14)) : 0); this.pet.rotation.y = (1 - a) * 5; this.pet.children[1].rotation.z = .35 * S(f * 7) * hap; if (q.d.hoed) q.d.hoed.visible = i !== 2 || a < .97; }
    this.eens('pet', .75, () => { this.p.schok = .35; this.p.vlieg.sterren(0, 3.2, 3.8, 14, 6); }); this.eens('c1', .8, () => { this.p.vlieg.confetti(-4.5, 3, 3, 70); this.p.vlieg.confetti(4.5, 3, 3, 70); }); this.eens('p1', 1.35, () => this.p.vlieg.petten(0, .6, 1.6, 14, 9.5, st ? 2.4 : 5)); this.eens('p2', 2.3, () => this.p.vlieg.petten(0, .6, 1.6, 10, 10, st ? 2.4 : 5));
    if (f > 3 && Math.floor(f / 1.4) !== this._c) { this._c = Math.floor(f / 1.4); this.p.vlieg.confetti(rnd(-6, 6), 7.5, 2, 26); }
    const s = -1 * lerp(st ? 1.62 : 2.9, 3.3, na); P.zet(s, 0, st ? 2.2 : 2.7, .3); P.doe(f < .8 ? 'toon' : 'dans'); if (st) P.g.scale.setScalar(.8); this.beker.visible = f > .9; const be = veer((f - .9) * 1.6); this.beker.position.set(lerp(st ? 1.62 : 2.45, 3.85, na), 0, lerp(3.6, 4.4, na)); this.beker.scale.setScalar(Math.max(.01, be) * (st ? .82 : 1.15) * (1 - .4 * na)); this.beker.rotation.y = .4 * S(f * 1.1);
    const z = veer(stuk(f, .7, 1.7)); st ? this.cam(0, 2.9, 14 + 3 * z, 0, 2.6 + .3 * z, 3, 36) : this.cam(1.05 * na, 2.6 - .35 * z + .4 * na, 9.6 + 2.6 * z + .4 * na, 1.05 * na, 2.3 - .35 * z + .55 * na, 3, 34);
  }
};
