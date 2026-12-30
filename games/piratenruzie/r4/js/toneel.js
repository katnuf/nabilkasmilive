// Het 3D-decor van ronde 4: de twee boten uit de basis, wie er praat, de octopus erachter en de camera.
import { Wereld, V3, tijd, lerp, klem, rnd, golf } from '../../basis/wereld.js?v=43';
import { VrijDek } from '../../basis/dek.js?v=43';
import { plaatjes } from '../../basis/plaatjes.js?v=43';
import { Octopus } from './octopus.js?v=43';

const PLEK_A = V3(1.1, 0, .4), PLEK_B = V3(-.65, 0, .45), OCTO = V3(3.5, 2.5, -1.85);
const DEK = { voor: [1.1, .4], mid: [-.65, .45], mast: -.95, ton: false };      // ruimte voor de octopus op de boeg
const TAN = Math.tan(16 * Math.PI / 180);

export class Toneel {
  constructor(doek) {
    const w = this.w = new Wereld(doek); this.boten = [new VrijDek(w, 'k', 1, 0, DEK), new VrijDek(w, 'b', -1, 1, DEK)]; this.boten.forEach(b => { b.update(0); b.g.updateMatrixWorld(true); for (const k of ['kanon', 'affuit']) if (b.d[k]) b.d[k].visible = false; }); // geen katapult nodig in deze ronde
    w.omgeving(); this.plaatjes = plaatjes(w); w.gezichtslicht = .55;
    this.octo = new Octopus(this.boten[0].in); this.octo.g.position.copy(OCTO); this.octo.g.rotation.y = -.12; this.team = 0; this.praat = null; this.vak = { x: 0, y: 0, w: 100, h: 100 }; this.fw = this.fh = 100;
    this.c = null; this.straks = []; this.wijs = { yaw: 0, pitch: 0 }; this.menu();
  }
  man(p) { return this.boten[p >> 1].man[p & 1]; }
  maat(fw, fh, vak) { this.vak = vak; if (fw === this.fw && fh === this.fh) return; this.fw = fw; this.fh = fh; this.w.maat(Math.max(2, fw), Math.max(2, fh)); this.update(0); } // meteen tekenen, anders knippert het beeld
  na(s, f) { this.straks.push({ t: tijd.nu + s, f }); }
  /* camera: kijk naar p, zorg dat b bij h meter in het vrije vak past, vanuit yaw en pitch */
  shot(p, b, h, yaw, pitch, { sprong = false, snel = 3.2, heel = false } = {}) { this.doel = { p: p.clone(), b, h, yaw, pitch, snel, heel }; if (sprong) this.c = null; }
  plek(team, p) { return this.boten[team].in.localToWorld(p.clone()); }

  zetPraters(prater) { // prater vooraan, het maatje ernaast
    const team = prater >> 1; this.boten.forEach((b, i) => b.man.forEach((m, j) => { const voor = i === team ? (prater & 1) === j : j === 0, q = voor ? PLEK_A : PLEK_B; if (m.vrij) return; m.plek.set(q.x, b.i.dek + .05, q.z); m.doel?.copy(m.plek); m.g.position.copy(m.plek); m.g.rotation.y = voor ? -1.02 : -.55; m.doe('rust'); m.band_ = 0; }));
  }
  menu() { this.stand = 'menu'; this.praat = null; this.straks = []; this.zetPraters(0); this.boten.forEach(b => b.man.forEach(m => m.doe('dans'))); this.octoNaar(0, 1); this.octo.alles('rust'); this.octo.zet(1, 'juich'); this.octo.gezicht = 'blij'; this.shot(this.plek(0, V3(1.45, 2.7, 0)), 5.6, 5, .2, .12, { sprong: true }); }
  octoNaar(team, hoog = 1) { const o = this.octo; if (this.team !== team) { o.armen.forEach(a => { if (a.stand === 'klap') a.stand = 'rust'; }); o.wil = 0; const ga = () => { this.boten[team].in.add(o.g); this.team = team; o.hoog = o.v = 0; o.wil = hoog; this.bubbel(team); }; if (o.hoog < .1) ga(); else this.na(.55, ga); } else o.wil = hoog; }
  bubbel(team) { const p = this.plek(team, OCTO); for (let i = 0; i < 26; i++) this.w.deeltje('nat', { x: p.x + rnd(-1, 1), y: golf(p.x, p.z) + rnd(.4), z: p.z + rnd(-.8, 1.2), vx: rnd(-1.4, 1.4), vy: rnd(2, 6), vz: rnd(-.4, 1.4), r: rnd(.05, .15), l: rnd(.7, 1.2), c: '#dff8ff', water: 1 }); }
  beurt(prater, sprong) { // nieuwe spreker: camera naar die boot, octopus komt mee
    this.stand = 'beurt'; this.straks = []; this.prater = prater; const team = prater >> 1; this.zetPraters(prater); this.praat = null; this.octoNaar(team); this.octo.alles('rust'); this.octo.gezicht = 'blij';
    this.shot(this.plek(team, V3(1.0, 2.72, 0)), 5.9, 4.5, team ? -.2 : .2, .13, { sprong, snel: 2.4 });
  }
  let_op(aan) { this.octo.zet(0, aan ? 'dreig' : 'rust'); this.octo.gezicht = aan ? 'schalks' : 'blij'; this.praat = aan ? this.man(this.prater) : null; if (this.prater !== undefined) this.man(this.prater ^ 1).doe(aan ? 'twirl' : 'rust'); }
  goed() { const a = this.man(this.prater), b = this.man(this.prater ^ 1), p = this.plek(this.prater >> 1, V3(.4, 4.6, .8)); a.doe('juich', .9); b.doe('juich', .9); this.na(.95, () => this.praat && b.doe('twirl')); this.w.feest(p.x, p.y, p.z, 26); this.octo.gezicht = 'lach'; this.octo.zet(1, 'juich'); this.octo.zet(3, 'juich'); this.na(.9, () => { this.octo.zet(1, 'rust'); this.octo.zet(3, 'rust'); if (this.praat) this.octo.gezicht = 'schalks'; }); }
  klap(p = this.prater, arm = 0) { // tentakel voor de mond
    const m = this.man(p); if (this.praat === m) this.praat = null; m.doe('schrik'); this.octo.klap(m, arm); this.w.schok = Math.max(this.w.schok, .42);
    this.na(.09, () => { const q = m.kop.localToWorld(V3(.75, m.d.mond.b.y, 0)); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; this.w.deeltje('ster', { x: q.x, y: q.y, z: q.z + .5, vx: Math.cos(a) * 4.2, vy: Math.sin(a) * 4.2, g: 1, r: rnd(.1, .2), l: .5, c: i % 2 ? '#ffd23a' : '#ffffff' }); } this.w.deeltje('nat', { ...q, vy: 3, r: .1 }); });
    this.na(.55, () => { this.octo.zet(1, 'nee'); this.octo.gezicht = 'lach'; });
  }
  los() { const o = this.octo; o.alles('rust'); this.boten.forEach(b => b.man.forEach(m => { if (m.wat === 'schrik') m.doe('bah', .8); })); }
  uit(winnaar, stand) {
    this.stand = 'uit'; this.praat = null; this.straks = []; const t = winnaar ?? 0; this.zetPraters(t * 2); this.octoNaar(t); this.octo.alles('rust'); [3, 1, 0].forEach(i => this.octo.zet(i, 'juich')); this.octo.gezicht = 'lach';
    this.boten.forEach((b, i) => { b.man.forEach(m => m.doe(winnaar === null || winnaar === i ? 'dans' : 'bah')); b.toonNoten(Math.min(16, stand[i])); });
    this.shot(winnaar === null ? V3(0, 2.6, 0) : this.plek(t, V3(1.0, 2.7, 0)), winnaar === null ? 24 : 6, winnaar === null ? 8 : 5, t ? -.16 : .16, .12, { sprong: true }); this.feestT = 0;
  }
  update(dt, teken = true) { // teken = false: de spelers staan groot in beeld, de 3D rekent wel door maar wordt niet getekend
    tijd.nu += dt; const w = this.w, t = tijd.nu; for (let i = 0; i < this.straks.length; i++) if (this.straks[i].t <= t) { const [s] = this.straks.splice(i--, 1); s.f(); }
    this.boten.forEach(b => b.update(dt)); const pr = this.praat;
    if (pr && pr.wat === 'rust') { const g = Math.sin(t * 2.1), h = Math.sin(t * 3.7); pr.d.mond.scale.setScalar(.28 + .55 * Math.abs(Math.sin(t * 9) * Math.sin(t * 3.1 + 1))); pr.d.armL.rotation.z += .75 + .5 * g; pr.d.armR.rotation.z += .95 + .6 * h; pr.kop.rotation.y += .22 * Math.sin(t * 1.3); }
    for (const a of this.octo.armen) if (a.stand === 'klap' && a.prooi) a.prooi.d.mond.scale.setScalar(.001);
    const o = this.octo; o.kijk.wx = o.gezicht === 'lach' ? 0 : -.38 + .1 * Math.sin(t * .8); o.kijk.wy = o.gezicht === 'lach' ? 0 : -.1; if (this.kijkNaar) { o.kijk.wx = this.kijkNaar[0]; o.kijk.wy = this.kijkNaar[1]; }
    this.boten[0].g.updateMatrixWorld(true); this.boten[1].g.updateMatrixWorld(true); o.update(dt);
    if (this.stand === 'uit' && (this.feestT -= dt) < 0) { this.feestT = .9; const q = this.doel.p; w.feest(q.x + rnd(-2.5, 2.5), q.y + 3.2, q.z, 34); }
    if (teken) { this.camera(dt); w.teken(dt); }
  }
  camera(dt) {
    const d = this.doel, v = d.heel ? { x: 0, y: 0, w: this.fw, h: this.fh } : this.vak, laag = !d.heel && v.h < 250 && this.stand !== 'uit', pm = Math.min(v.w / (d.b * (d.heel && this.fw < this.fh ? 1.2 : 1)), v.h / (d.h * (laag ? .8 : 1))) / this.fh; // meters naar beeldhoogte; in een laag vak dichter op de gezichten
    const wil = [d.p.x, d.p.y + (laag ? .3 : 0), d.p.z, 1 / pm, d.yaw, d.pitch, (v.x + v.w / 2) / this.fw - .5, (v.y + v.h / 2) / this.fh - .5]; const k = 1 - Math.exp(-d.snel * dt); this.c = this.c ? this.c.map((a, i) => lerp(a, wil[i], k)) : wil;
    const [x, y, z, H, ya, pi, ox, oy] = this.c, r = H / 2 / TAN, s = .03 * Math.sin(tijd.nu * .4), cam = this.w.cam;
    cam.position.set(x + Math.sin(ya + s) * Math.cos(pi) * r, Math.max(.7, y + Math.sin(pi) * r), z + Math.cos(ya + s) * Math.cos(pi) * r); cam.lookAt(x, y, z);
    cam.setViewOffset(this.fw, this.fh, -ox * this.fw, -oy * this.fh, this.fw, this.fh); cam.updateMatrixWorld(true);
  }
  naarScherm(v) { return this.w.naarScherm(v); }
  mondVan(p) { const m = this.man(p); return this.naarScherm(m.kop.localToWorld(V3(.3, m.d.mond.b.y + 1.35, 0))); }
}
