// Het 3D-beeld van de stream: oma's huiskamer met een kast vol koffers, haar katten, en oma zelf achter de geraniums.
import * as T from './three.js?v=44';
import { Podium, V3, klem, lerp, zacht, veer, uitrol, stuk, rnd, tijd, verf, licht, mesh, blok, sliert, doek, snorTekening, schulp, smelt } from './kern.js?v=44';
import { RIJEN, euro } from './regels.js?v=44';
import { OMAS } from './omas.js?v=44';
import { kat, KATTEN } from './katten.js?v=44';
import { DEAL } from './config.js?v=44';

const KB = 1.62, KH = 1.14, KD = .5;                          // maat van een koffer
export const KLEUR = { koffer: '#a4683f', hoek: '#6e4127', creme: '#fff3dc', kast: '#f1e6d0', wand: '#a9c4b1', binnen: '#93b3a0', roze: '#e08a92', goud: '#e9b85c', inkt: '#4a2418' };
/* de kast bestaat in twee maten: liggend voor de stream, staand voor de telefoon. gat = de lege vakjes [rij, plek]: de vier hoeken, met boven een geranium en onder een kat. Alles is links en rechts gelijk.
   De onderste plank ligt altijd op 1.2, de andere komen daar per 1.5 bovenop. */
const KAST = { liggend: { rijen: RIJEN, breed: 14.4, laden: 4 }, staand: { rijen: [5, 5, 5, 5, 5, 5], gat: [[0, 0], [0, 4], [5, 0], [5, 4]], breed: 10.1, laden: 3 } };
for (const K of Object.values(KAST)) { let k = 1; K.top = 1.2 + (K.rijen.length - 1) * 1.5; K.plek = []; K.rijen.forEach((n, r) => { for (let i = 0; i < n; i++) if (!K.gat?.some(g => g[0] === r && g[1] === i)) K.plek[k++] = [(i - (n - 1) / 2) * 1.92, K.top - r * 1.5 + KH / 2, .26]; }); }
const LOGE = V3(-70, 13, -2), TAN = Math.tan(Math.PI / 12);

export default class Theater {
  /* staand = de versie voor de telefoon: smalle hoge kast, geen gloed, en het beeld past zich aan aan th.vak (het vrije stuk scherm, in pixels) */
  constructor(canvas, { staand = false } = {}) {
    const K = this.K = KAST[staand ? 'staand' : 'liggend']; this.staand = staand; this.PLEK = K.plek; this.EIGEN = staand ? V3(0, K.top + 1.87 + KH / 2, .4) : V3(0, -.12 + KH / 2, 6);
    const p = this.p = new Podium(canvas, staand ? { gloed: 0, pr: 2 } : { gloed: .22 }), s = this.s = p.scene; this.t = 0; this.vorig = performance.now(); this.v = null; this.dim = 0;
    s.background = new T.Color('#8fae9a'); s.fog = staand ? null : new T.Fog('#8fae9a', 34, 80);
    s.add(this.lucht = new T.HemisphereLight('#fff2dc', '#7a5a48', 1.12));
    const z = this.zon = new T.DirectionalLight('#fff0d6', 2.05); z.position.set(5, 13, 14); z.target.position.set(0, 2.5, 0); z.castShadow = true; z.shadow.mapSize.set(2048, 2048); Object.assign(z.shadow.camera, { left: -10, right: 10, top: 9, bottom: -8, near: 2, far: 34 }); if (staand) { z.position.set(5, 17, 15); z.target.position.set(0, 6, 0); z.shadow.mapSize.set(1024, 1024); Object.assign(z.shadow.camera, { left: -11, right: 9, top: 9, bottom: -9, far: 44 }); p.r.shadowMap.autoUpdate = false; p.r.shadowMap.needsUpdate = true; } z.shadow.bias = -.0006; z.shadow.normalBias = .03; s.add(z, z.target);
    this.pos = V3(0, 4.0, 21.5); this.naar = V3(0, 3.32, 0); this.koffers = [];
    this.zaal(); this.maakKoffers(); this.maakHeld(); if (staand) for (const q of [this.held.g, this.tweede]) q.traverse(o => { o.castShadow = false; }); this.loge(); this.lus = this.lus.bind(this);
  }

  /* ---------- de huiskamer: rustig en licht. Een crème kast met 26 dezelfde koffers, en katten ---------- */
  /* geraniums: bolletjes van bloemblaadjes en ronde blaadjes met een donkere ring */
  geranium(ouder, bloemen, blaadjes, kleuren = ['#ee3f57', '#ff6f8a', '#e2264a']) {
    const M = new T.Matrix4(), Q = new T.Quaternion(), S = V3(), C = new T.Color(); let z = 77; const r = () => (z = z * 16807 % 2147483647) / 2147483647; const per = 20, a = new T.InstancedMesh(new T.SphereGeometry(.105, 10, 8), verf('#ffffff', { ruw: .6, rand: .9 }), bloemen.length * per); let n = 0;
    bloemen.forEach(([x, y, zz, s], j) => { for (let i = 0; i < per; i++) { const h = 1 - i / per * 1.35, w = Math.sqrt(1 - h * h), hoek = i * 2.4 + j; S.set(Math.cos(hoek) * w, h, Math.sin(hoek) * w); Q.setFromUnitVectors(V3(0, 0, 1), S); M.compose(V3(x + S.x * .24 * s, y + S.y * .2 * s, zz + S.z * .24 * s), Q, V3(1, 1, .6).multiplyScalar(s * (.9 + r() * .25))); a.setMatrixAt(n, M); a.setColorAt(n++, C.set(kleuren[j % kleuren.length]).multiplyScalar(.86 + r() * .24)); } }); a.castShadow = true; ouder.add(a);
    const bt = doek(128, 128, (x, b) => { x.fillStyle = '#58a04f'; x.fillRect(0, 0, b, b); x.strokeStyle = '#2f6b38'; x.lineWidth = 13; x.beginPath(); x.arc(64, 64, 36, 0, 7); x.stroke(); x.strokeStyle = '#8fc977'; x.lineWidth = 2.5; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + Math.cos(i * .9) * 60, 64 + Math.sin(i * .9) * 60); x.stroke(); } }), bg = new T.CircleGeometry(.2, 20), bp = bg.attributes.position; for (let i = 1; i < bp.count; i++) { const q = 1 + .06 * Math.cos(i * 1.9); bp.setXYZ(i, bp.getX(i) * q, bp.getY(i) * q, .045); } bg.computeVertexNormals();
    const l = new T.InstancedMesh(bg, verf('#ffffff', { ruw: .7, map: bt, side: T.DoubleSide, rand: .7 }), blaadjes.length); blaadjes.forEach(([x, y, zz, s], i) => { Q.setFromEuler(new T.Euler(-.5 + r() * .9, r() * 1.4 - .7, r() * 6)); M.compose(V3(x, y, zz), Q, V3(s, s, s)); l.setMatrixAt(i, M); }); l.castShadow = true; ouder.add(l);
  }
  zaal() {
    const g = new T.Group(); this.s.add(g); const goud = this.goud = verf(KLEUR.goud, { ruw: .3, metaal: .65 }), stil = (k, o = {}) => verf(k, { ruw: .8, rand: .5, envMapIntensity: .25, ...o }), kast = stil(KLEUR.kast, { ruw: .6 });
    const mu = mesh(new T.PlaneGeometry(40, 24), stil(KLEUR.wand, { rand: 0 }), g, 0, 5, -4.2, false); if (this.staand) mu.receiveShadow = false; const vl = mesh(new T.PlaneGeometry(60, 40), stil('#c99a68', { rand: 0, ruw: .7 }), g, 0, -1, 4, false); vl.rotation.x = -Math.PI / 2;
    // rond kleed op de vloer
    for (const [r, k, y] of [[6.3, '#f3e6d2', -.985], [5.8, KLEUR.roze, -.975]]) { const c = mesh(new T.CircleGeometry(r, 72), stil(k, { rand: 0, ruw: 1 }), g, 0, y, 5.2, false); c.rotation.x = -Math.PI / 2; c.scale.y = .56; }
    // de kast: planken, een schulprandje bovenaan en laden onderin
    const K = this.K, W = K.breed, n = K.rijen.length, top = K.top, staand = this.staand, dak = top + 1.82, vak = (r, i) => [(i - 2) * 1.92, top - r * 1.5];
    mesh(blok(W, n * 1.5 + .9, .1, .02, .01), stil(KLEUR.binnen, { rand: 0 }), g, 0, 1.1 + n * .75, -.62); for (const k of [-1, 1]) mesh(blok(.34, n * 1.5 + 2.5, 1.3, .06, .04), kast, g, k * (W / 2 + .04), .2 + n * .75, 0); for (let r = 0; r < n; r++) mesh(blok(W - .1, .13, 1.24, .03, .02), kast, g, 0, top - r * 1.5 - .065, 0); mesh(blok(W + .9, .2, 1.62, .08, .05), kast, g, 0, dak - .1, .04);
    const sr = new T.Shape(), sb = W / 2 - .12, sn = Math.round(sb * 2 / .59), sw = sb * 2 / sn; sr.moveTo(-sb, .02); for (let i = 0; i < sn; i++) { const x0 = -sb + i * sw; sr.quadraticCurveTo(x0 + .02, -.24, x0 + sw / 2, -.24); sr.quadraticCurveTo(x0 + sw - .02, -.24, x0 + sw, -.06); } sr.lineTo(sb, .02); sr.lineTo(-sb, .02); mesh(new T.ExtrudeGeometry(sr, { depth: .06, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 2, curveSegments: 8 }), kast, g, 0, dak - .21, .56);
    mesh(blok(W, 2.1, 1.2, .05, .03), kast, g, 0, .05, 0); const lw = W * .978 / K.laden; for (let i = 0; i < K.laden; i++) { const x = (i - (K.laden - 1) / 2) * lw; mesh(blok(lw - .22, 1.5, .1, .1, .04), stil('#f8efdf', { ruw: .6 }), g, x, .16, .62); mesh(new T.SphereGeometry(.12, 20, 14), goud, g, x, .2, .76); }
    // links en rechts precies gelijk: boven in de hoeken een geranium, onder in de hoeken een kat
    const hs = new T.Shape(); hs.moveTo(0, -.11); hs.bezierCurveTo(-.2, .02, -.12, .17, 0, .07); hs.bezierCurveTo(.12, .17, .2, .02, 0, -.11); this.hart = hs;
    for (const k of [-1, 1]) { const o = new T.Group(); o.position.set(k * (staand ? 3.84 : 6.3), top, .15); o.scale.setScalar(.86); g.add(o); mesh(new T.LatheGeometry([[0, 0], [.27, 0], [.36, .42], [.4, .42], [.4, .52], [.34, .52], [.32, .44], [0, .44]].map(q => new T.Vector2(...q)), 32), stil('#cf7a52'), o); const bl = []; for (let i = 0; i < 24; i++) bl.push([Math.cos(i * 2.4) * .32 * Math.sqrt(i / 24), .56 + (i % 5) * .06, Math.sin(i * 2.4) * .32, .82]); this.geranium(o, [[-.17, .96, .05, .8], [.2, 1.0, .02, .82], [.02, .8, .26, .72]], bl); o.scale.x *= k; }
    // een kroontje op de kast met een hartje
    const kr = new T.Shape(); kr.moveTo(-2.15, 0); kr.bezierCurveTo(-1.5, .02, -1.35, .62, -.72, .68); kr.bezierCurveTo(-.5, 1.02, .5, 1.02, .72, .68); kr.bezierCurveTo(1.35, .62, 1.5, .02, 2.15, 0); kr.lineTo(-2.15, 0); mesh(new T.ExtrudeGeometry(kr, { depth: .1, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 3, curveSegments: 24 }), kast, g, 0, dak, -.5); mesh(new T.ShapeGeometry(hs, 16), stil(KLEUR.roze, { rand: 0 }), g, 0, dak + .55, -.34, false).scale.setScalar(1.9);
    // de katten: twee boven op de kast en twee op de onderste plank, om en om gespiegeld
    this.katten = []; const zet = (soort, houding, x, y, z, s, draai = 0, meer = {}) => { const q = kat({ ...KATTEN[soort], houding, w: this.katten.length + 1, ...meer }); q.g.position.set(x, y, z); q.g.scale.set(meer.spiegel ? -s : s, s, s); q.sp = meer.spiegel ? -1 : 1; q.g.rotation.y = draai; q.x = x; q.y0 = y; g.add(q.g); this.katten.push(q); return q; };
    const kx = staand ? 3.35 : 4.6, hx = staand ? 3.84 : 6.24; zet('rooie', 'lig', -kx, dak, .28, 1.12, -.12, { hang: true, spiegel: true }); zet('wolk', 'lig', kx, dak, .28, 1.12, .12, { hang: true }); zet('poes', 'zit', -hx, 1.2, .12, .9, .16); zet('muis', 'zit', hx, 1.2, .12, .9, -.16, { spiegel: true });
    // de plek van je eigen koffer: op de stream een tafeltje met een kleedje, op de telefoon een kleedje boven op de kast
    if (staand) { mesh(new T.CylinderGeometry(1.12, 1.12, .04, 56), stil('#fffaf0', { rand: 0 }), g, 0, dak + .02, .3).scale.z = .66; const lk = schulp(10); mesh(new T.PlaneGeometry(2.0, .26), new T.MeshStandardMaterial({ map: lk, alphaTest: .5, side: T.DoubleSide, roughness: 1, envMapIntensity: .2, color: '#fffaf0' }), g, 0, dak - .1, .88, false); } else { const EIGEN = this.EIGEN;
    this.sokkel = mesh(new T.CylinderGeometry(1.3, 1.3, .1, 56), kast, g, EIGEN.x, -.18, EIGEN.z); const rk = schulp(12); rk.repeat.set(2, 1); mesh(new T.CylinderGeometry(1.305, 1.34, .3, 64, 1, true), new T.MeshStandardMaterial({ map: rk, alphaTest: .5, side: T.DoubleSide, roughness: 1, envMapIntensity: .2, color: '#f1e6d2' }), g, EIGEN.x, -.28, EIGEN.z); mesh(new T.CylinderGeometry(.2, .3, .9, 24), kast, g, EIGEN.x, -.65, EIGEN.z);
    }
    // effen gordijnen: links en rechts altijd, en twee helften die bij het begin opengaan
    const stof = (b, h, n) => { const q = new T.PlaneGeometry(b, h, n * 8, 6), a = q.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), f = 1 - .25 * (y / h + .5); a.setZ(i, Math.sin((x / b + .5) * n * 6.283) * .3 * f + Math.sin(x * 1.7) * .1); } q.computeVertexNormals(); return q; };
    const lap = stil('#d9828b', { ruw: .9, side: T.DoubleSide, rand: .35 }), zoom = n => { const t = schulp(12); t.repeat.set(n, 1); return new T.MeshStandardMaterial({ map: t, alphaTest: .5, side: T.DoubleSide, roughness: 1, envMapIntensity: .2, color: '#f6ead8' }); }; const zr = zoom(1), mr = zoom(2);
    if (!staand) for (const k of [-1, 1]) { mesh(stof(6, 16, 7), lap, g, k * 11, 6, 1.6); mesh(stof(6, .6, 7), zr, g, k * 11, -.75, 1.68); } this.doekL = new T.Group(); this.doekR = new T.Group(); for (const d of [this.doekL, this.doekR]) { mesh(stof(11, 15, 12), lap, d, 0, 5.9, 0); mesh(stof(11, .7, 12), mr, d, 0, -1.3, .06); d.position.z = 8; if (staand) d.scale.y = 2.1, d.position.y = -5; g.add(d); } this.doek(1); smelt(g);
    if (staand) { const q = this.gast = kat({ ...KATTEN.rooie, houding: 'zit', w: 6 }); q.g.scale.setScalar(1.25); q.g.position.z = 9.2; q.g.visible = false; this.s.add(q.g); }
  }
  doek(open) { this.doekL.position.x = lerp(-5.3, -18, open); this.doekR.position.x = lerp(5.3, 18, open); this.doekL.scale.x = this.doekR.scale.x = lerp(1, .55, open); if (this.staand) { this.doekL.position.x = lerp(-5.3, -16, open); this.doekR.position.x = lerp(5.3, 16, open); } this.doekL.visible = this.doekR.visible = open < .999; }

  /* waar de eigen koffers staan. Met twee spelers staan ze naast elkaar boven op de kast. */
  eigPlek(i, twee) { if (!twee) return this.EIGEN; const k = i ? 1 : -1, y = this.K.top + 1.86 + KH * .43; return this.staand ? V3(k * .84, y, .42) : V3(k * 3.25, y, .3); }

  /* ---------- koffers ---------- */
  gezicht(x, b, h, n) {                                       // alleen een rond wit etiket met het nummer
    x.clearRect(0, 0, b, h); const cx = b / 2, cy = h / 2, r = h * .4; x.fillStyle = '#fff8ea'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.strokeStyle = KLEUR.hoek; x.lineWidth = h * .022; x.stroke();
    x.fillStyle = KLEUR.inkt; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `${h * .52}px Kop, Georgia, serif`; x.fillText(n, cx, cy + h * .182);
  }
  delen(d, stof) {                                            // één helft van een koffer: bruin leer met iets donkerdere hoeken
    const g = new T.Group(); mesh(blok(KB, KH, d, .17, .05, 8), stof, g); for (const x of [-1, 1]) for (const y of [-1, 1]) mesh(blok(.3, .3, d + .05, .13, .035, 8), this.bruin, g, x * (KB / 2 - .125), y * (KH / 2 - .125), 0); return g;
  }
  maakKoffers() {
    this.bruin = verf(KLEUR.hoek, { ruw: .55, rand: .8 }); this.leer = this.leerH = this.leerT = verf(KLEUR.koffer, { ruw: .55, rand: .9 });
    const B = 280, H = 196, atlas = doek(B * 6, H * 5, () => { }), x = atlas.x;
    for (let i = 0; i < 26; i++) { const c = document.createElement('canvas'); c.width = B; c.height = H; this.gezicht(c.getContext('2d'), B, H, i + 1); x.drawImage(c, (i % 6) * B, Math.floor(i / 6) * H); }
    atlas.needsUpdate = true; const vm = new T.MeshStandardMaterial({ map: atlas, transparent: true, roughness: 1, envMapIntensity: .2, color: '#f4ead8', polygonOffset: true, polygonOffsetFactor: -2 });
    // alles van een dichte koffer in één model per soort verf: dat tekent snel
    const los = this.delen(KD, this.leerH), plat = m => { const l = []; los.traverse(o => { if (o.isMesh && o.material === m) { const q = o.geometry.clone().translate(o.position.x, o.position.y, o.position.z); l.push(q.index ? q.toNonIndexed() : q); } }); return T.mergeGeometries(l); };
    const greep = sliert([[-.27, 0, 0, .055], [-.25, .17, 0, .055], [0, .2, 0, .06], [.25, .17, 0, .055], [.27, 0, 0, .055]], 18, 8), sloten = T.mergeGeometries([-1, 1].map(k => blok(.17, .16, .08, .03, .02).translate(k * .54, KH / 2 - .09, KD / 2 + .005)));
    this.vorm = { leer: plat(this.leerH), bruin: plat(this.bruin), greep, sloten }; const hoek = T.mergeGeometries([this.vorm.bruin, greep.clone().translate(0, KH / 2 - .01, 0).toNonIndexed()].map(q => { const u = q.clone(); u.deleteAttribute('uv'); return u; }));
    for (let k = 1; k <= 26; k++) {
      const g = new T.Group(); mesh(this.vorm.leer, this.leer, g); mesh(hoek, this.bruin, g, 0, 0, 0, !this.staand); mesh(sloten, this.goud, g, 0, 0, 0, false);
      const f = new T.PlaneGeometry(KB * .93, KH * .92), uv = f.attributes.uv, i = k - 1; for (let q = 0; q < 4; q++) uv.setXY(q, ((i % 6) + uv.getX(q)) / 6, 1 - (Math.floor(i / 6) + 1 - uv.getY(q)) / 5); mesh(f, vm, g, 0, 0, KD / 2 + .021, false);
      g.position.set(...this.PLEK[k]); g.rotation.y = -this.PLEK[k][0] * .012; this.s.add(g); this.koffers[k] = { g, k, op: 1, wijs: 0, w: rnd(6) };
    }
  }
  /* de koffer die van dichtbij opengaat */
  maakHeld() {
    const h = this.held = { g: new T.Group(), k: 0 }; h.g.visible = false; this.s.add(h.g);
    const achter = this.delen(KD * .56, this.leerH); achter.position.z = -KD * .22; h.g.add(achter); mesh(this.vorm.greep, this.bruin, h.g, 0, KH / 2 - .01, -.06);
    h.scharnier = new T.Group(); h.scharnier.position.set(0, -KH / 2 + .03, KD * .06); h.g.add(h.scharnier); const voor = this.delen(KD * .44, this.leerH); voor.position.set(0, KH / 2 - .03, KD * .22); h.scharnier.add(voor); mesh(this.vorm.sloten, this.goud, h.scharnier, 0, KH / 2 - .03, -KD * .06);
    h.t = doek(1024, 700, () => { }); mesh(new T.PlaneGeometry(KB * .93, KH * .92), new T.MeshStandardMaterial({ map: h.t, transparent: true, roughness: 1, envMapIntensity: .2, color: '#f4ead8' }), h.scharnier, 0, KH / 2 - .03, KD * .44 + .02, false);
    const voering = verf('#e7a3a6', { ruw: .95, rand: .3, envMapIntensity: .2 }); mesh(blok(KB * .88, KH * .84, .02, .08, .005), voering, h.scharnier, 0, KH / 2 - .03, -.005, false); mesh(blok(KB * .88, KH * .84, .02, .08, .005), voering, h.g, 0, 0, KD * .06, false);
    h.kt = doek(1024, 700, () => { }); h.kaart = new T.Group(); h.km = new T.MeshBasicMaterial({ map: h.kt }); mesh(blok(KB * .84, KH * .8, .05, .06, .012), verf(KLEUR.goud, { ruw: .3, metaal: .7 }), h.kaart); mesh(new T.PlaneGeometry(KB * .8, KH * .75), h.km, h.kaart, 0, 0, .03, false); h.g.add(h.kaart);
    const st = doek(256, 256, (x, b) => { const r = x.createRadialGradient(b / 2, b / 2, 0, b / 2, b / 2, b / 2); r.addColorStop(0, '#fff'); r.addColorStop(.35, '#ffffff77'); r.addColorStop(1, '#fff0'); x.fillStyle = r; x.fillRect(0, 0, b, b); });
    h.gloed = new T.Mesh(new T.PlaneGeometry(6.4, 5), new T.MeshBasicMaterial({ map: st, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 })); h.gloed.position.z = -.42; h.gloed.renderOrder = 3; h.g.add(h.gloed);
    const str = doek(512, 512, (x, b) => { x.translate(b / 2, b / 2); for (let i = 0; i < 16; i++) { x.rotate(Math.PI / 8); const g = x.createLinearGradient(0, 0, 0, -b / 2); g.addColorStop(0, '#ffffffaa'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.beginPath(); x.moveTo(-4, 0); x.lineTo(-24, -b / 2); x.lineTo(24, -b / 2); x.lineTo(4, 0); x.fill(); } });
    h.stralen = new T.Mesh(new T.PlaneGeometry(7.5, 7.5), new T.MeshBasicMaterial({ map: str, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 })); h.stralen.position.z = -.5; h.stralen.renderOrder = 3; h.g.add(h.stralen);
    this.scherm = new T.Mesh(new T.PlaneGeometry(40, 30), new T.MeshBasicMaterial({ color: '#3a2c22', transparent: true, opacity: 0, depthWrite: false, fog: false })); this.scherm.position.set(0, 3, 9.6); if (this.staand) { this.scherm.position.set(0, 4, 5.5); this.scherm.scale.setScalar(3.4); } this.scherm.renderOrder = 2; this.s.add(this.scherm);
    this.tweede = new T.Group(); this.tweede.visible = false; mesh(this.vorm.leer, this.leerT, this.tweede); mesh(this.vorm.bruin, this.bruin, this.tweede); mesh(this.vorm.sloten, this.goud, this.tweede); mesh(this.vorm.greep, this.bruin, this.tweede, 0, KH / 2 - .01, 0); this.t2 = doek(1024, 700, () => { }); mesh(new T.PlaneGeometry(KB * .93, KH * .92), new T.MeshStandardMaterial({ map: this.t2, transparent: true, roughness: 1, envMapIntensity: .2, color: '#f4ead8' }), this.tweede, 0, 0, KD / 2 + .021, false); this.s.add(this.tweede);
  }
  nummer(t, k) { this.gezicht(t.x, t.b, t.h, k); t.needsUpdate = true; }
  bedrag(b, goed) {
const { x, b: w, h } = this.held.kt; x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h); x.strokeStyle = goed ? '#3c9d5f' : '#d8405a'; x.lineWidth = 16; x.strokeRect(30, 30, w - 60, h - 60); const s = euro(b); x.fillStyle = KLEUR.inkt; x.textAlign = 'center'; let f = 250; do { x.font = `${f}px Kop, Georgia, serif`; f -= 8; } while (x.measureText(s).width > w - 150); x.fillText(s, w / 2, h / 2 + f * .42 + 20); this.held.kt.needsUpdate = true;
  }

  /* ---------- oma achter de geraniums ---------- */
  loge() {
    const g = new T.Group(); g.position.copy(LOGE); this.s.add(g); const goud = this.goud, B = this.bank = { g }, wit = verf('#f3e9d6', { ruw: .6, rand: .6, envMapIntensity: .3 }), boog = (r, on) => { const s = new T.Path(); s.moveTo(-r, on); s.lineTo(-r, 1); s.absarc(0, 1, r, Math.PI, 0, true); s.lineTo(r, on); s.lineTo(-r, on); return s; };
    const mu = new T.Shape(); mu.moveTo(-16, -10); mu.lineTo(16, -10); mu.lineTo(16, 11); mu.lineTo(-16, 11); mu.lineTo(-16, -10); mu.holes.push(boog(2.2, -1.6)); mesh(new T.ExtrudeGeometry(mu, { depth: .5, bevelEnabled: false, curveSegments: 40 }), verf('#ecdcc2', { ruw: 1, rand: 0, envMapIntensity: .15 }), g, 0, 0, -.5);
    // groene luiken met een hartje
    const lu = verf('#84a792', { ruw: .7, rand: .6, envMapIntensity: .25 }), lk = verf('#769a85', { ruw: .7, rand: .3, envMapIntensity: .2 }); for (const k of [-1, 1]) { const q = new T.Group(); q.position.set(k * 3.06, .05, .1); g.add(q); mesh(blok(1.24, 3.5, .14, .06, .03), lu, q); mesh(blok(.92, 1.55, .06, .05, .02), lk, q, 0, -.72, .07, false); mesh(blok(.92, 1.0, .06, .05, .02), lk, q, 0, .92, .07, false); const h = mesh(new T.ShapeGeometry(this.hart, 16), licht('#f3e7d2', .95), q, 0, .9, .125, false); h.scale.setScalar(2); }
    const ko = new T.Shape(boog(2.28, -1.74).getPoints(40)); ko.holes.push(new T.Path(boog(1.98, -1.5).getPoints(40))); mesh(new T.ExtrudeGeometry(ko, { depth: .3, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 3 }), wit, g, 0, 0, -.12); this.lampB = [];
    // binnen: een warm muurtje, opa aan de muur, een lamp en haar stoel
    const it = doek(256, 256, (x, b) => { const r = x.createRadialGradient(b * .62, b * .34, 10, b * .5, b * .5, b * .7); r.addColorStop(0, '#ffe2b0'); r.addColorStop(1, '#eebf8b'); x.fillStyle = r; x.fillRect(0, 0, b, b); }); this.gl = new T.MeshBasicMaterial({ map: it }); mesh(new T.PlaneGeometry(8, 8), this.gl, g, 0, .7, -3, false);
    const opa = doek(256, 320, (x, b, h) => { x.fillStyle = '#c9b48c'; x.fillRect(0, 0, b, h); x.fillStyle = '#4c5a50'; x.beginPath(); x.ellipse(128, 330, 104, 96, 0, 0, 7); x.fill(); x.fillStyle = '#efc7a0'; x.beginPath(); x.ellipse(128, 160, 62, 74, 0, 0, 7); x.fill(); x.fillStyle = '#4c5a50'; x.beginPath(); x.ellipse(128, 100, 78, 34, 0, Math.PI, 0); x.fill(); x.fillRect(50, 96, 156, 14); x.fillStyle = '#3a2a22'; for (const k of [-1, 1]) { x.beginPath(); x.arc(128 + k * 24, 144, 6, 0, 7); x.fill(); } x.fillStyle = '#e5a283'; x.beginPath(); x.arc(128, 168, 13, 0, 7); x.fill(); snorTekening(x, 128, 196, 62, '#7a6a5c'); }); const op = new T.Group(); op.position.set(-1.28, 1.75, -2.6); g.add(op); const ov = mesh(new T.CircleGeometry(.5, 44), new T.MeshStandardMaterial({ map: opa, roughness: .8 }), op, 0, 0, 0, false); ov.scale.set(.82, 1.05, 1); const ol = mesh(new T.TorusGeometry(.5, .075, 12, 48), goud, op); ol.scale.set(.82, 1.05, 1);
    const sl = new T.Group(); sl.position.set(1.42, 1.72, -2.1); g.add(sl); mesh(new T.CylinderGeometry(.015, .015, 2, 8), goud, sl, 0, 1.2, 0, false); mesh(new T.CylinderGeometry(.2, .52, .46, 40, 1, true), verf('#ffca7a', { ruw: .9, side: T.DoubleSide, emissive: new T.Color('#ff9a3c'), emissiveIntensity: .85 }), sl); 
    const flu = verf('#d89a35', { ruw: .9, rand: 1.2 }); mesh(blok(2.7, 3.2, .55, .85, .2, 12), flu, g, 0, .05, -1.95); for (const k of [-1, 1]) { mesh(blok(.5, 2.2, .95, .24, .16, 8), flu, g, k * 1.3, .1, -1.6).rotation.y = k * -.25; } mesh(blok(1.6, .7, .04, .1, .015), verf('#f1e6d2', { ruw: 1, envMapIntensity: .2, rand: .3 }), g, 0, 1.32, -1.65);
    // vitrage: een valletje bovenin en twee opgenomen gordijntjes
    const vt = doek(1024, 512, (x, b, h) => { x.fillStyle = '#fffaf0e8'; x.fillRect(0, 0, b, h - 60); for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(i * 64 + 32, h - 62, 33, 0, Math.PI); x.fill(); } x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(i * 64 + 32, h - 58, 7, 0, 7); x.fill(); } }), vm = new T.MeshStandardMaterial({ map: vt, transparent: true, alphaTest: .3, color: '#d9cdba', envMapIntensity: .15, side: T.DoubleSide, roughness: .95 }); const val = new T.PlaneGeometry(4.2, 1.15, 60, 4), va = val.attributes.position; for (let i = 0; i < va.count; i++) va.setZ(i, Math.sin(va.getX(i) * 9) * .05); val.computeVertexNormals(); mesh(val, vm, g, 0, 2.55, -.62);
    const zt = vt.clone(); zt.wrapS = zt.wrapT = T.RepeatWrapping; zt.repeat.set(.45, .84); zt.offset.y = .16; zt.needsUpdate = true; const zm = vm.clone(); zm.map = zt; for (const k of [-1, 1]) { const q = new T.PlaneGeometry(1.2, 4.7, 40, 16), a = q.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), f = klem((y + 2.35) / 4.7); a.setZ(i, Math.sin(a.getX(i) * 15) * .07); a.setX(i, a.getX(i) * (.34 + .9 * Math.abs(f - .3)) + k * (.42 - .55 * Math.abs(f - .3))); } q.computeVertexNormals(); mesh(q, zm, g, k * 1.6, .75, -.68); }
    // vensterbank en bloembak vol geraniums
    mesh(blok(5.1, .15, 1.5, .05, .03), wit, g, 0, -1.5, .3); mesh(blok(4.9, .72, .72, .08, .05), verf('#84a792', { ruw: .7, rand: .6, envMapIntensity: .25 }), g, 0, -2.12, 1.45); mesh(blok(5.02, .13, .84, .05, .03), wit, g, 0, -1.78, 1.45);
    const bl = [], bm = []; let z = 21; const r = () => (z = z * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 170; i++) { const x = (i / 169 - .5) * 4.9 + (r() - .5) * .3, d = Math.abs(x); bl.push([x, -1.78 + r() * .16 + klem((d - 1.65) / .7) * r() * .5, 1.35 + r() * .5, .8 + r() * .45]); } for (let i = 0; i < 15; i++) { const x = (i / 14 - .5) * 4.7, d = Math.abs(x); bm.push([x, -1.56 + (i % 2) * .08 - (i % 3 === 0 ? .1 : 0) + klem((d - 1.6) / .7) * .5, 1.62 + (i % 3) * .1, .82 + (i % 4) * .06]); } this.geranium(g, bm, bl);
    // een van de katten zit gezellig naast haar op de vensterbank
    const ka = B.kat = kat({ ...KATTEN.muis, houding: 'zit', w: 3 }); ka.g.position.set(-1.62, -1.43, .3); ka.g.scale.setScalar(.92); ka.g.rotation.y = .25; g.add(ka.g);
    // huisnummer 26
    const nr = doek(256, 200, (x, b, h) => { x.fillStyle = '#23508f'; x.beginPath(); x.roundRect(4, 4, b - 8, h - 8, 24); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 8; x.beginPath(); x.roundRect(18, 18, b - 36, h - 36, 16); x.stroke(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '128px Kop,serif'; x.fillText('26', b / 2, 146); }); mesh(new T.PlaneGeometry(.72, .56), new T.MeshStandardMaterial({ map: nr, transparent: true, roughness: .6, envMapIntensity: .3 }), g, 4.35, -.95, .03, false);
    // de telefoon
    const te = B.tel = new T.Group(); te.position.set(1.08, -1.38, .72); te.rotation.y = -.35; te.scale.setScalar(.9); g.add(te); const rd = verf('#2fa79f', { ruw: .2, rand: 1.6 }), zwart = licht('#2c1518', 1), vo = new T.Shape(); vo.moveTo(-.55, 0); vo.lineTo(.55, 0); vo.quadraticCurveTo(.5, .35, .3, .52); vo.lineTo(-.3, .52); vo.quadraticCurveTo(-.5, .35, -.55, 0); const vg = new T.ExtrudeGeometry(vo, { depth: .5, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 4, curveSegments: 10 }); mesh(vg, rd, te, 0, .05, -.28);
    const sc = mesh(new T.CylinderGeometry(.2, .2, .05, 30), verf(KLEUR.creme, { ruw: .4 }), te, 0, .28, .32); sc.rotation.x = Math.PI / 2 - .1; for (let i = 0; i < 9; i++) { const a = i / 10 * 6.28 + .6; mesh(new T.SphereGeometry(.026, 8, 6), zwart, te, Math.cos(a) * .14, .28 + Math.sin(a) * .14, .35, false); }
    B.hoorn = new T.Group(); mesh(sliert([[-.52, -.08, 0, .15], [-.42, .06, 0, .13], [0, .13, 0, .09], [.42, .06, 0, .13], [.52, -.08, 0, .15]], 24, 12), rd, B.hoorn); for (const k of [-1, 1]) mesh(new T.CylinderGeometry(.17, .15, .1, 20), rd, B.hoorn, k * .5, -.12, 0); B.hoorn.position.set(0, .72, 0); te.add(B.hoorn); B.oor = V3(1.13, .5, -.42).sub(te.position).applyAxisAngle(V3(0, 1, 0), .35).divideScalar(.9);
    B.licht = new T.PointLight('#ffc98a', 0, 9, 1.6); B.licht.position.set(1.2, 1.6, 2.6); g.add(B.licht); this.zetOma(DEAL.oma);
  }
  /* wie er achter het raam zit: zie omas.js */
  zetOma(id) {
    const B = this.bank; if (!OMAS[id] || B.id === id) return; if (B.F) { B.g.remove(B.F); B.F.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material !== this.goud) o.material.dispose(); } }); }
    const F = B.F = new T.Group(), M = B.man = new T.Group(); F.position.z = -.3; M.position.set(0, -.15, -.95); F.add(M); B.g.add(F); Object.assign(B, OMAS[id].maak({ M, F, goud: this.goud })); B.id = id;
  }

  /* ---------- stand van het spel ---------- */
  toon(v) {
    const was = this.v; this.v = v; const f = v.fase;
    if (f === 'lobby' || !v.open) { if (was && was.fase !== 'lobby') { this.p.vlieg.stop(); this.regen = this.feest = 0; } this.held.k = 0; this.held.g.visible = false; this.tweede.visible = false; for (let k = 1; k <= 26; k++) this.koffers[k].weg = false; return; }
    if (f !== was?.fase && (f === 'intro' || f === 'eigen')) { this.p.vlieg.stop(); this.regen = 0; this.feest = 0; }
    const nieuw = f === 'hand' || f === 'slot' ? (f === 'hand' ? v.hand.k : v.eigen) : 0, h = this.held;
    if (nieuw && (h.k !== nieuw || h.soort !== f)) { h.k = nieuw; h.soort = f; h.t0 = this.t; h.open = 0; h.dicht = 0; this.nummer(h.t, nieuw); h.van = f === 'slot' ? (this.duo ? this.duo[this.duo[0].k === nieuw ? 0 : 1].p.clone() : this.eigPlek(v.beurt, v.twee).clone()) : v.hand.weg ? this.eigPlek(1 - v.beurt, true).clone() : V3(...this.PLEK[nieuw]); }
    if (f === 'hand' && v.hand.open && !h.open) { h.open = this.t; h.goed = v.hand.goed; h.groot = v.hand.groot; this.bedrag(v.hand.bedrag, h.goed); }
    if (f === 'einde' && was?.fase !== 'einde') { if (h.k !== v.eigen || h.soort !== 'slot') { h.k = v.eigen; h.soort = 'slot'; h.dicht = 0; h.t0 = this.t - 2; h.van = this.eigPlek(v.beurt, v.twee).clone(); this.nummer(h.t, v.eigen); } h.open = this.t; h.goed = v.win >= v.inEigen; h.groot = true; this.bedrag(v.inEigen, h.goed); this.feest = v.sp.some(p => p.win >= 1000) ? 1 : 0; }
    if (!nieuw && f !== 'einde' && h.k && !h.dicht) h.dicht = this.t;
    if (f === 'wissel' && was?.fase !== 'wissel') { this.w0 = this.t; this.nummer(h.t, v.eigen); this.nummer(this.t2, v.ander); }
    if (f === 'deal' && was?.fase !== 'deal') this.regen = 2.6;
    // houden of stelen: de laatste twee koffers staan tegenover elkaar, links die van speler 1
    const duel = ['geheim', 'praat', 'steel'].includes(f); if (duel && !this.duo) { this.duo = v.sp.map(p => ({ k: p.eigen, p: V3() })); if (f === 'steel' && v.gestolen) this.duo.reverse(); this.w0 = this.t; this.nummer(h.t, this.duo[0].k); this.nummer(this.t2, this.duo[1].k); } if (!duel && f !== 'slot') this.duo = null;
  }
  effect(n) { const c = this.p.cam.position, d = V3(0, 0, -1).applyQuaternion(this.p.cam.quaternion), q = c.clone().addScaledVector(d, 11), w = this.p.vlieg; if (n === 'geld') this.regen = 3; if (n === 'confetti') for (const x of [-3.5, 0, 3.5]) w.confetti(q.x + x, q.y - 2.6, q.z, 60); if (n === 'schud') this.p.schok = 1; }

  /* staand beeld: zet de camera zo dat een stuk van breed bij hoog (met het midden op x, y, z) precies in het vrije vak van het scherm past */
  kader(x, y, z, breed, hoog) { const p = this.p, v = this.vak || { x: 0, y: 0, b: p.w, h: p.h }, d = Math.max(hoog * p.h / v.h, breed * p.h / v.b) / (2 * TAN); return [x, y, z + d, x, y, z]; }
  kastShot() { return this.kader(0, this.K.top - 2.28, .3, 10.7, 11.5); }
  /* hoeveel ruimte er in het vak is op diepte z, gezien vanuit een beeld */
  ruimte(q, z) { const p = this.p, v = this.vak || { b: p.w, h: p.h }, u = 2 * (q[2] - z) * TAN / p.h; return { b: v.b * u, h: v.h * u }; }
  /* waar de koffers op het scherm staan, voor de knoppen van de telefoon: [x, y, breed, hoog] van het midden, in pixels */
  plekken() { const q = this.kastShot(), v = this.vak, l = [], e = (px, py, pz) => { const s = this.p.h / (2 * (q[2] - pz) * TAN); return [v.x + v.b / 2 + (px - q[0]) * s, v.y + v.h / 2 - (py - q[1]) * s, s]; }; for (let k = 1; k <= 26; k++) { const [x, y, z] = this.PLEK[k], [a, b, s] = e(x, y, z + KD / 2); l[k] = [a, b, 1.92 * s, 1.5 * s]; } return l; }
  /* is er op een kat getikt? Dan miauwt ze en springt ze even op */
  aai(px, py) { let best = null, af = 46; for (const q of this.katten) { const s = this.p.naarScherm(V3(q.g.position.x, q.g.position.y + .5, q.g.position.z)), d = Math.hypot(s.x - px, s.y - py); if (d < af) { af = d; best = q; } } if (this.gast?.g.visible) { const g = this.gast.g.position, s = this.p.naarScherm(V3(g.x, g.y + .9, g.z)); if (Math.hypot(s.x - px, s.y - py) < 80) best = this.gast; } if (best) best.aai = this.t; return !!best; }

  /* welk beeld hoort er bij dit moment: plek van de camera en waar hij naar kijkt */
  shot() {
    const f = this.v?.fase, a = this.vorm_ || 'spel'; const w = [0, 4.0, 21.5, 0, 3.32, 0];
    if (this.staand) { if (f === 'lobby') return this.kader(0, 6, 9, 8.4, 1); if (f === 'bank' || f === 'bel' || f === 'kijk') return this.kader(LOGE.x, LOGE.y + .35, LOGE.z, 5.7, 6.6); if (f === 'bod' || f === 'nee' || f === 'deal') return this.kader(LOGE.x, LOGE.y + .5, LOGE.z, 4.1, 3.6); return this.kastShot(); }
    if (f === 'bank' || f === 'bel' || f === 'kijk') { const o = a === 'uit' ? 0 : 2.6; return [LOGE.x + o, LOGE.y, 14, LOGE.x + o, LOGE.y, -2]; }
    if (f === 'bod' || f === 'nee' || f === 'deal') { const o = a === 'uit' ? 0 : 3.7; return [LOGE.x + o, LOGE.y - 1.65, 17, LOGE.x + o, LOGE.y - 1.65, -2]; }
    return w;
  }
  heldPlek() { if (this.staand) { const q = this.kastShot(), r = this.ruimte(q, 9); this.heldS = Math.min(.66 * r.b / KB, .52 * r.h / KH); return V3(0, q[1] + Math.min(.13 * r.h, .5 * KH * this.heldS), 9); } this.heldS = 1.5; const uit = this.vorm_ === 'uit'; return V3(uit ? 0 : -1.46, 4.0, 12.4); }
  stap(dt) {
    this.t += dt; if (!this.loopt) tijd.nu += dt; const t = this.t, v = this.v, f = v?.fase, p = this.p; if (!v) return; const sinds = v.van ? (this.nu() - v.van) / 1000 : 0;
    // camera
    let q = this.shot(); if (this.eerst || (Math.abs(q[0] - this.pos.x) > 20 && (this.knip = Math.min(1, (this.knip || 0) + dt / .16)) >= 1)) { this.eerst = false; this.pos.set(q[0], q[1] - .5, q[2] + 1.6); this.naar.set(q[3], q[4], q[5]); } else if (Math.abs(q[0] - this.pos.x) > 20) q = [...this.pos, ...this.naar]; else this.knip = Math.max(0, (this.knip || 0) - dt / .28); p.eind.uniforms.dicht.value = 1 - zacht(this.knip || 0); const k = 1 - Math.exp(-dt * 4);
    this.pos.x = lerp(this.pos.x, q[0], k); this.pos.y = lerp(this.pos.y, q[1], k); this.pos.z = lerp(this.pos.z, q[2], k); this.naar.x = lerp(this.naar.x, q[3], k); this.naar.y = lerp(this.naar.y, q[4], k); this.naar.z = lerp(this.naar.z, q[5], k);
    if (this.staand) {                                          // het beeld schuift mee met het vrije vak, zonder wiebelen
      const u = this.vak || { x: 0, y: 0, b: p.w, h: p.h }, m = [u.x + u.b / 2, u.y + u.h / 2], pp = this.pp ||= [...m], kk = this.knip > .5 || !this.klaar_ ? 1 : k; this.klaar_ = true; for (const i of [0, 1]) pp[i] = lerp(pp[i], m[i], kk); p.midden(pp[0], pp[1]); this.teller = (this.teller || 0) + 1; if (this.teller % 2) p.r.shadowMap.needsUpdate = true;
      const G = this.gast, lob = f === 'lobby' || f === 'intro' && sinds < 3.6; G.g.visible = lob; if (lob) { const r = this.ruimte(q, 9.2), uit_ = f === 'intro' ? zacht(stuk(sinds, 1.2, 2.2)) : 0; G.g.position.x = uit_ * 9; G.g.position.y = (f === 'intro' ? this.gastY : this.gastY = q[1] - r.h / 2 + .02) + Math.abs(Math.sin(uit_ * 14)) * .5; G.g.rotation.y = uit_ ? 1.2 : 0; G.leeft(t, uit_ ? 1 : Math.sin(t * .4) * .8, G.aai && t - G.aai < .8 ? 1 : 0); }
    }
    const zw = this.staand ? this.pos : V3(this.pos.x + Math.sin(t * .35) * .16, this.pos.y + Math.sin(t * .27) * .07, this.pos.z); p.kijk(zw, this.naar, 30);
    // gordijn: dicht in de lobby, open tijdens de intro
    this.doekOpen = f === 'lobby' ? 0 : f === 'intro' ? zacht(stuk(sinds, 2.1, 3.6)) : 1; this.doek(this.doekOpen);
    // de katten kijken mee als er een koffer opengaat, en schrikken als er een groot bedrag weg is
    const H = this.held, kijkt = ['hand', 'slot', 'einde', 'wissel', 'steel'].includes(f), au = H.open && !H.goed && t - H.open > .3 && t - H.open < 1.7 ? 1 : 0; if (!this.staand) this.katten.slice(0, 2).forEach((q, i) => { q.x = q.g.position.x = lerp(q.x, (i ? 1 : -1) * (v.twee ? 5.95 : 4.6), 1 - Math.exp(-dt * 6)); }); this.katten.forEach(q => { const a = q.aai ? t - q.aai : 9; q.g.position.y = q.y0 + (a < .5 ? Math.sin(a * 6.283) ** 2 * .3 * (1 - a) : 0); q.leeft(t, kijkt ? klem(((this.staand ? 0 : -1.4) - q.x) / 5, -1, 1) * q.sp : null, Math.max(kijkt ? au : 0, a < .9 ? 1 : 0)); });
    // koffers in de kast
    for (let k2 = 1; k2 <= 26; k2++) {
      const o = this.koffers[k2], g = o.g, wie = v.sp ? v.sp.findIndex(p => p.eigen === k2) : -1, eigen = wie >= 0, uit = v.open?.includes(k2) || (this.held.k === k2 && this.held.g.visible) || (f === 'wissel' && (k2 === v.ander || k2 === v.eigen)) || f === 'slot' && k2 === v.eigen || !!this.duo && f !== 'slot' && eigen; let s = 1;
      if (f === 'intro') s = veer(stuk(sinds, 2.7 + (k2 * 7 % 26) * .045, 3.5 + (k2 * 7 % 26) * .045)); g.visible = !uit && s > .01; o.wijs = lerp(o.wijs, v.wijst === k2 ? 1 : 0, 1 - Math.exp(-dt * 12));
      const [x, y, z] = this.PLEK[k2], EIGEN = this.eigPlek(wie, v.twee), es = v.twee ? .86 : 1; if (eigen) { const a = f === 'gekozen' && wie === v.beurt ? zacht(stuk(sinds, 0, 1)) : 1; g.position.set(lerp(x, EIGEN.x, a), lerp(y, EIGEN.y, a) + Math.sin(a * Math.PI) * 1.2, lerp(z, EIGEN.z, a)); g.rotation.set(0, a < 1 ? a * 6.283 : Math.sin(t * .8) * (this.staand ? .04 : .08), 0); g.scale.setScalar(lerp(1, es, a)); }
      else { g.position.set(x, y + o.wijs * .16, z + o.wijs * .55); g.rotation.set(-o.wijs * .06, -x * .012 + Math.sin(t * 9) * .05 * o.wijs, 0); g.scale.setScalar(Math.max(.01, s) * (1 + o.wijs * .13)); }
    }
    this.held_(dt, sinds); this.bank_(dt, sinds);
    // geldregen en confetti
    if (this.regen > 0) { this.regen -= dt; const c = this.p.cam.position; for (let i = 0; i < 2; i++) p.vlieg.regen(c.x, c.y + (this.staand ? 5 : 3.6), c.z - 11, this.staand ? 2.2 : 6, 1.6, 1, c.y - 9); }
    if (f === 'einde' && this.feest) { this.feest -= dt * .35; if (this.feest <= 0) this.feest = 0; if (Math.random() < dt * 5) { const c = this.p.cam.position; p.vlieg.confetti(c.x + (this.staand ? rnd(-1, 1) : rnd(-5, 5)), c.y - 2.8, c.z - 10, 26); } }
  }
  held_(dt, sinds) {
    const h = this.held, g = h.g, v = this.v, f = v.fase, t = this.t, doel = this.heldPlek(); let sch = 0;
    const EIGEN = this.eigPlek(v.beurt, v.twee), PLEK = this.PLEK, vanA = f === 'wissel' && v.wsoort === 'weg' ? this.eigPlek(v.vertrok, true) : V3(...(PLEK[v.ander] || [0, 0, 0]));
    if (this.duo && f !== 'slot') {                             // de laatste twee koffers. Wordt er gestolen, dan ruilen ze van plek.
      const a = uitrol(stuk(t, this.w0, this.w0 + .9)), w = f === 'steel' && v.gestolen ? zacht(stuk(sinds, .5, 1.6)) : 0, Q = this.staand ? this.kastShot() : null, r = Q && this.ruimte(Q, 9), dx = r ? .245 * r.b : 1.64, s = r ? Math.min(.4 * r.b / KB, .46 * r.h / KH) : .86, y0 = r ? Q[1] + .02 * r.h : 2.86, z0 = r ? 9 : 12;
      [g, this.tweede].forEach((o, i) => { const k = i ? 1 : -1, van = this.eigPlek(i, true), q = this.duo[i].p; q.set(lerp(van.x, k * lerp(dx, -dx, w), a), lerp(van.y, y0, a) + Math.sin(t * 1.6 + i * 2) * .04 + (i ? -1 : 1) * Math.sin(w * Math.PI) * .55 * s, lerp(van.z, z0, a) + (i ? -1 : 1) * Math.sin(w * Math.PI) * .5); o.visible = true; o.position.copy(q); o.rotation.set(0, Math.sin(t * .9 + i * 2) * .12, 0); o.scale.setScalar(lerp(.86, s, a)); });
      h.k = this.duo[0].k; h.soort = 'duel'; h.t0 = t; h.open = 0; h.scharnier.rotation.x = 0; h.kaart.visible = false; h.gloed.material.opacity = h.stralen.material.opacity = 0; sch = .6 * a;
    } else if (f === 'wissel') {                                      // twee koffers naast elkaar: houden of wisselen
      const a = uitrol(stuk(t, this.w0, this.w0 + .9)), uit = this.vorm_ === 'uit', zet = (o, x, van, n) => { o.visible = true; o.position.set(lerp(van.x, x, a), lerp(van.y, 4.0, a) + Math.sin(t * 1.6 + n) * .04, lerp(van.z, 12, a)); o.rotation.set(0, Math.sin(t * .9 + n) * .12, 0); o.scale.setScalar(lerp(1, .86, a)); };
      const om = v.wsoort === 'weg' && v.beurt === 1 ? -1 : 1;      // elke koffer aan de kant van zijn eigen speler
      if (this.staand) { const Q = this.kastShot(), r = this.ruimte(Q, 9), s = Math.min(.4 * r.b / KB, .5 * r.h / KH), z2 = (o, x, van, n) => { o.visible = true; o.position.set(lerp(van.x, x, a), lerp(van.y, Q[1], a) + Math.sin(t * 1.6 + n) * .06, lerp(van.z, 9, a)); o.rotation.set(0, Math.sin(t * .9 + n) * .12, 0); o.scale.setScalar(lerp(1, s, a)); }; z2(g, -.245 * r.b * om, EIGEN, 0); z2(this.tweede, .245 * r.b * om, vanA, 2); }
      else { const l = uit ? [-1.1, 1.1] : [-2.3, -.66]; if (om < 0) l.reverse(); zet(g, l[0], EIGEN, 0); zet(this.tweede, l[1], vanA, 2); } h.k = v.eigen; h.soort = 'wissel'; h.t0 = t; h.open = 0; h.scharnier.rotation.x = 0; h.kaart.visible = false; h.gloed.material.opacity = h.stralen.material.opacity = 0; sch = .6 * a;
    } else {
      this.tweede.visible = false; if (!h.k) { g.visible = false; } else {
        const a = zacht(stuk(t, h.t0, h.t0 + .75)), o = h.open ? t - h.open : 0, weg = h.dicht ? stuk(t, h.dicht, h.dicht + .4) : 0; g.visible = true; h.kaart.visible = !!h.open;
        const tril = !h.open && a >= 1 ? klem((t - h.t0 - .75) / 1.6) : 0; g.position.set(lerp(h.van.x, doel.x, a) + Math.sin(t * 61) * .012 * tril, lerp(h.van.y, doel.y, a) + Math.sin(a * Math.PI) * .8 - weg * weg * (this.staand ? 14 : 6) + Math.sin(t * 1.7) * .03, lerp(h.van.z, doel.z, a)); g.rotation.set(-.03 + weg * .8, (1 - a) * 6.283 + Math.sin(t * .8) * .05, Math.sin(t * 47) * .012 * tril); g.scale.setScalar(lerp(1, this.heldS, a));
        const op = h.open ? veer(stuk(o, .08, .75)) : 0; h.scharnier.rotation.x = op * 1.78; h.scharnier.position.z = KD * .06 + op * .02; const ka = uitrol(stuk(o, .28, .8)); h.kaart.position.set(0, ka * .05, KD * .1 + ka * .2); h.kaart.scale.setScalar(.7 + .27 * ka); h.kaart.rotation.x = -.05;
        const gl = h.open ? stuk(o, .05, .35) * (1 - weg) : 0; h.gloed.material.color.set(h.goed ? '#8fe08a' : '#ff6a6a'); h.stralen.material.color.copy(h.gloed.material.color); h.gloed.material.opacity = gl * (.55 + .1 * Math.sin(t * 5)); h.stralen.material.opacity = gl * (h.groot ? .4 : .2); h.stralen.rotation.z = t * .25;
        if (h.open && !h.knal && o > .1) { h.knal = 1; if (h.groot) this.p.schok = h.goed ? .35 : .8; } if (!h.open) h.knal = 0; sch = a * (1 - weg) * .72; if (weg >= 1 && h.dicht) { h.k = 0; h.dicht = 0; h.open = 0; g.visible = false; }
      }
    }
    this.scherm.material.opacity = sch; this.scherm.visible = sch > .01;
  }
  bank_(dt, sinds) {
    const B = this.bank, f = this.v.fase === 'kijk' ? 'bank' : this.v.fase, t = this.t, hier = ['bank', 'bel', 'bod', 'nee', 'deal'].includes(f); B.g.visible = hier || Math.abs(this.pos.x - LOGE.x) < 20; if (!B.g.visible) return; const bel = f === 'bel', G = B.G;
    const ri = bel ? (sinds % 3 < 1.75 ? 1 : 0) : 0, st = stuk(sinds, 0, .5); B.tel.rotation.z = Math.sin(t * 74) * .07 * ri; B.tel.position.y = -1.38 + Math.abs(Math.sin(t * 60)) * .04 * ri;
    // ze neemt op: de hoorn gaat naar haar oor, haar arm gaat mee
    const op = f === 'bod' ? st : f === 'nee' || f === 'deal' ? 1 - stuk(sinds, .3, .9) : 0; B.op = lerp(B.op || 0, op, 1 - Math.exp(-dt * 9)); const a = B.op; B.hoorn.position.set(lerp(0, B.oor.x, a), lerp(.72, B.oor.y, a) + Math.sin(a * Math.PI) * .2, lerp(0, B.oor.z, a)); B.hoorn.rotation.set(0, lerp(0, .5, a), lerp(0, 1.38, a));
    const L = B.hand[0], R = B.hand[1], tik = f === 'bank' ? Math.max(0, Math.sin(t * 7)) : 0; L.position.set(-.72, -1.33 + tik * .04, .72); L.rotation.set(-tik * .2, .25, 0); R.position.set(lerp(1.06, 1.22, a), lerp(bel ? -.98 : -1.33, .42, a), lerp(bel ? .62 : .8, -.06, a)); if (!bel && a < .05) R.position.x = .5; R.rotation.set(lerp(0, -.35, a), -.25, lerp(0, 1.25, a));
    const knik = f === 'nee' ? Math.sin(sinds * 9) * .16 * (1 - stuk(sinds, 1, 2)) : 0; G.H.rotation.set(f === 'bank' ? .13 + Math.sin(t * 1.4) * .03 : f === 'deal' ? Math.sin(t * 7) * .05 : 0, (f === 'bank' ? Math.sin(t * .7) * .2 : bel ? .2 : .1) + knik, Math.sin(t * 1.1) * .03 + a * -.05); B.man.position.y = -.15 + Math.sin(t * 1.5) * .02;
    G.leeft(t, f); B.extra?.(t, f, sinds); B.arm(B.hand); B.kat.leeft(t, bel || f === 'bod' ? .9 : null, f === 'nee' && sinds < 1.6 ? 1 : 0); this.gl.color.setScalar(f === 'deal' ? 1 : .93); B.licht.intensity = 4.5;
  }

  /* ---------- lopen ---------- */
  nu() { return Date.now(); }
  maat(b, h) { if (b > 2 && h > 2) { this.p.maat(Math.round(b), Math.round(h)); if (this.staand) this.eerst = true; } }
  start() { this.eerst = this.loopt = true; requestAnimationFrame(this.lus); }
  /* hapert het? Dan een tikje minder scherp tekenen, tot het weer soepel loopt */
  zuinig(dt) { this.gemdt = lerp(this.gemdt || .016, dt, .04); this.sindsM = (this.sindsM || 0) + dt; if (this.gemdt > .027 && this.sindsM > 2.5 && this.p.pr > 1) { this.sindsM = 0; this.p.pr = Math.max(1, this.p.pr - .25); this.p.maat(this.p.w, this.p.h); } }
  lus(n) { requestAnimationFrame(this.lus); const dt = Math.min(.05, (n - this.vorig) / 1000); if (n - this.vorig < 14) return; this.vorig = n; if (document.hidden || this.stil || !this.v || this.p.r.domElement.clientWidth < 2) return; tijd.nu = n / 1000 % 5000; this.zuinig(dt); const d = this.v.pauze ? 0 : dt; this.stap(d); this.p.teken(d); }
}
