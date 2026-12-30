// De beginanimatie (de meeuw pikt de tong), het slot (de winnaar krijgt hem terug) en de camera tijdens het spel.
import { V3, golf, tijd, klem, lerp, zacht, uitrol, veer, rnd } from '../../basis/wereld.js?v=44';
import { VrijDek } from '../../basis/dek.js?v=44';
import { speel, muziek } from '../../basis/geluid.js?v=44';
import { podium, Tong, Meeuw, Acteur, PLEK, VLOER, VOOR, UITBEELDEN } from './toneel.js?v=44';
import { extra } from './extra.js?v=44';

const kant = (van, naar) => Math.atan2(-(naar.z - van.z), naar.x - van.x);            // draai zodat iemand op 'van' naar 'naar' kijkt
const mix = (a, b, u) => V3().lerpVectors(a, b, u);

export class Toneel {
  constructor(w, ui) {
    this.w = w; this.ui = ui; podium(w); this.b = [new VrijDek(w, 'k', 1, 0), new VrijDek(w, 'b', -1, 1)];
    this.a = [0, 1, 2, 3].map(n => new Acteur(n, w)); this.mw = new Meeuw(w); this.tong = new Tong(w); this.bezig = null; this.team = null; this.los = false;
    this.camP = V3(0, 3.6, 18); this.camK = V3(0, 2.6, 4); this.mw.zet(PLEK.meeuw, VOOR + .35); this.mw.slag = 0; this.wissel = 0; this.midden = 0;
  }
  noten(st) { this.b.forEach((b, i) => b.toonNoten(Math.min(16, st[i]))); }
  bemanning(team) { this.b.forEach((b, i) => b.man.forEach(m => { m.g.visible = i !== team; })); }
  /* smal scherm: beeld wijder, zodat alles er toch op past */
  cam(p, k, fov = 32, br = 1.4, rol = 0) { const c = this.w.cam, a = c.aspect; if (a < .75 && this.bezig) { br = this.bezig.br || .94; p = p.clone(); k = k.clone(); if (br < 1) { p.x -= .45; k.x -= .45; } } c.fov = a >= br ? fov : 2 * Math.atan(Math.tan(fov * Math.PI / 360) * Math.min(br / a, 2.4)) * 180 / Math.PI; c.up.set(Math.sin(rol), Math.cos(rol), 0); c.position.copy(p); c.lookAt(k); this.kijkt = k; c.updateProjectionMatrix(); c.updateMatrixWorld(); }

  /* ---------- tijdens het spel ---------- */
  opkomst(speler, snel) { // speler en maatje springen van hun boot op het podium
    const team = speler >> 1, maat = speler ^ 1; if (this.team !== null && this.team !== team) this.af(snel); this.team = team; const boot = this.b[team]; boot.g.updateMatrixWorld(true);
    [[speler, PLEK.spel, VOOR + .22], [maat, PLEK.maat, VOOR - .5]].forEach(([n, plek, r], i) => {
      const m = this.a[n]; m.zonderTong(true); m.kijkY = 0; m.g.rotation.set(0, r, 0); const was = m.g.visible; m.g.visible = true;
      if (snel) { m.g.position.copy(plek); m.baan = null; m.doe('rust'); return; }
      if (!was) boot.man[n & 1].g.getWorldPosition(m.g.position); m.doe('schrik'); m.spring(plek, .85 + i * .16, was ? .9 : 2.4, () => { m.doe('rust'); speel('bonk'); });
    });
    this.bemanning(team);
  }
  af(snel) { // team terug naar de eigen boot
    const team = this.team; if (team === null) return; const boot = this.b[team]; boot.g.updateMatrixWorld(true);
    [0, 1].forEach(j => { const m = this.a[team * 2 + j]; if (snel) { m.g.visible = false; return; } const p = boot.man[j].g.getWorldPosition(V3()); m.doe('schrik'); m.spring(p, .8 + j * .1, 2.4, () => { m.g.visible = false; boot.man[j].g.visible = true; }); }); this.team = null;
  }
  speelt(speler, aan) { this.speler = aan ? speler : null; this.wissel = 0; const m = this.a[speler]; if (!aan) { m.doe('rust'); this.a[speler ^ 1].doe('rust'); } else this.a[speler ^ 1].doe('denk'); }
  goed(speler) { const m = this.a[speler], q = this.a[speler ^ 1]; m.doe('juich'); q.doe('hetidee'); this.wissel = .85; const p = q.hoofd(); this.w.feest(0, p.y + .4, 5, 22); this.mw.schrik = 1; }
  pas(speler) { this.a[speler].doe('bah'); this.a[speler ^ 1].doe('bah'); this.wissel = .5; }

  /* ---------- filmpjes ---------- */
  start(shots, klaar) { this.bezig = { shots, i: -1, t: 0, klaar, br: this.br }; this.br = 0; this.volgende(); }
  volgende() { const f = this.bezig; f.i++; f.t = 0; f.ev = 0; const s = f.shots[f.i]; if (!s) { this.bezig = null; this.camP.copy(this.w.cam.position); this.camK.copy(this.kijkt); f.klaar(); return; } s.in?.(); }
  stop() { const f = this.bezig; if (!f) return; this.bezig = null; this.rustig(); f.klaar(); }
  rustig() { this.a.forEach(m => { m.baan = null; m.doe('rust'); m.kijkY = 0; m.g.rotation.x = m.g.rotation.z = 0; m.g.visible = false; }); this.team = null; this.bemanning(null); this.meeuwZit(); this.ui.wis(); this.b.forEach(b => b.man.forEach(m => { m.kijkY = 0; m.doe('rust'); })); this.w.gezichtslicht = 0; }
  meeuwZit() { const m = this.mw; m.slag = 0; m.rol = m.knik = 0; m.zet(PLEK.meeuw, VOOR + .35); m.g.rotation.set(0, VOOR + .35, 0); this.los = true; }
  bij(tt, f) { const b = this.bezig; if (b && b.t >= tt && b.ev < tt) f(); }

  opening(klaar) {
    const st = this.w.cam.aspect < .75, w = this.w, [A, B] = this.a, mw = this.mw, tong = this.tong, ui = this.ui, S = V3, zit = PLEK.meeuw, HOME = S(-2.7, VLOER, 4.6), k = {}; const bk = this.b[1].man;
    this.rustig(); this.los = false; tong.weg(); this.bemanning(0); [A, B].forEach(m => m.zonderTong(false)); A.g.visible = true; A.g.position.copy(HOME); A.g.rotation.set(0, VOOR, 0); B.zonderTong(true);
    bk.forEach(m => m.doe('kijk')); mw.zet(zit, kant(zit, HOME)); mw.slag = 0; mw.knik = 0; mw.tempo = 13;
    const sterren = (p, n = 14) => { for (let i = 0; i < n; i++) { const a = i / n * 6.28; w.deeltje('ster', { x: p.x, y: p.y, z: p.z + .4, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6, g: 1, r: rnd(.14, .3), l: rnd(.4, .7), c: ['#ffd23a', '#ffffff', '#ff9ab4'][i % 3] }); } };
    const bleh = (L, zwiep = 1) => { const m = A.mond(), r = A.g.rotation.y, f = S(Math.cos(r), 0, -Math.sin(r)), z = S(-f.z, 0, f.x), t = tijd.nu; tong.vorm((s, p) => { p.copy(m).addScaledVector(f, L * (.95 * Math.sin(s * 1.5))).addScaledVector(z, zwiep * .26 * s * Math.sin(t * 15 - s * 2)); p.y += L * (.12 * Math.sin(s * 3) - .32 * s * s) + zwiep * .1 * s * Math.sin(t * 21); }, .23, .105, S(0, 1, .2)); };
    this.start([ // samen ruim 4 tellen
      { d: .95, in() { muziek('film'); w.gezichtslicht = .5; A.g.rotation.y = -.62; A.doe('plaag'); extra('blah'); ui.ballon('Bèèèh!', () => A.hoofd(), 't0 r'); }, tik: (u, t) => { // tong uitsteken naar de meeuw
          this.cam(mix(S(1.3, 3.5, 12.4), S(.7, 3.1, 10.6), zacht(u)), S(-1.15, 2.75, 4.2)); bleh(1.55 * veer((t + .05) * 1.7)); mw.rol = .42 * Math.sin(klem((t - .3) * 1.7) * 3.14); } },
      { d: .45, in() { ui.wis(); mw.rol = 0; k.van = mw.g.position.clone(); }, tik: (u, t) => { // hap!
          bleh(1.55, t < .2 ? 1 : .2); const p = tong.P[tong.P.length - 1], sn = mw.snavel(), v = klem(t / .2); mw.slag = 1; mw.tempo = 26; if (t < .2) { mw.g.position.lerp(mw.g.position.clone().add(p).sub(sn), v); } else mw.g.position.add(p.clone().sub(sn));
          this.bij(.18, () => { speel('bonk'); w.schok = .4; ui.strip('Hap!', p); A.doe('schrik'); sterren(p, 8); }); this.cam(S(.7, 3.1, 10.6 - .4 * u), S(-1.1, 2.75, 4.2)); } },
      { d: .8, in() { k.van = mw.g.position.clone(); A.doe('houvast'); extra('rek'); bk.forEach(m => m.doe('schrik')); }, tik: (u, t) => { // rekken maar
          const e = zacht(u * 1.05), ruk = .34 * Math.sin(t * 14) * u; const doel = st ? S(1.1 + ruk, 9.6 + .5 * Math.sin(t * 9) * u, 5.2) : S(7.4 + ruk, 6.3 + .5 * Math.sin(t * 9) * u, 5.2); mw.g.position.copy(mix(k.van, doel, e)); mw.slag = 1.15; mw.tempo = 30; A.g.position.x = lerp(HOME.x, HOME.x + 1.35, e) + .05 * Math.sin(t * 40) * u; A.g.rotation.y = lerp(-.62, -.42, e);
          mw.g.rotation.y = kant(mw.g.position, A.g.position); mw.knik = -.32 * e; tong.rek(A.mond(), mw.snavel(), { zak: .35 * (1 - u), tril: .02 + .13 * u * u }); const c = zacht(u * 1.4); if (st) this.cam(mix(S(.7, 3.1, 10.2), S(1.2, 4.4, 16.4), c), mix(S(-1.1, 2.75, 4.2), S(-.5, 5.2, 4.6), c)); else this.cam(mix(S(.7, 3.1, 10.2), S(2.1, 4.2, 18.6), c), mix(S(-1.1, 2.75, 4.2), S(2.2, 3.9, 4.6), c)); } },
      { d: .6, in: () => { const m = A.mond(); A.zonderTong(true); extra('plop'); extra('boing'); ui.strip('Plop!', m); sterren(m, 18); w.schok = .6; A.doe('plof'); k.m = m; k.mw = mw.g.position.clone(); k.x = A.g.position.x; bk.forEach(q => q.doe('juich')); }, tik: (u, echt) => { const t = echt * 1.6; // de wortel schiet als een elastiek naar de meeuw
          mw.g.position.copy(k.mw).add(st ? S(.5 * uitrol(t), .5 * uitrol(t * 1.1), 0) : S(2.3 * uitrol(t * 1.1), .5 * uitrol(t), 0)); mw.rol = -9.42 * uitrol(t * .75); mw.slag = 1; const b = mw.snavel(), v = klem(t / .55);
          tong.vorm((s, p) => { const g = (1 - s) * (1 - uitrol(v)); p.lerpVectors(b, k.m, g); const q = (1 - s) * uitrol(v); p.x -= q * 1.5; p.y += q * (.7 * Math.sin(s * 9 - t * 26) + .2) + .3 * (1 - v) * Math.sin(s * 14 - t * 40) * s; }, lerp(.12, .22, v), lerp(.06, .1, v), S(0, .4, 1));
          A.g.position.x = lerp(k.x, HOME.x + 1.15, uitrol(t * 1.6)); A.g.position.y = VLOER + .55 * Math.abs(Math.sin(klem(t / 1.1) * 7.5)) * (1 - klem(t / 1.1)); if (st) this.cam(mix(S(1.2, 4.4, 16.4), S(1, 4.6, 17), uitrol(u * 2)), mix(S(-.5, 5.2, 4.6), S(-.3, 5.4, 4.6), uitrol(u * 2))); else this.cam(mix(S(2.1, 4.2, 18.6), S(2.4, 4.4, 20), uitrol(u * 2)), mix(S(2.2, 3.9, 4.6), S(2.6, 4.3, 4.6), uitrol(u * 2))); } },
      { d: 1.5, in: () => { ui.wis(); w.gezichtslicht = 0; mw.rol = mw.knik = 0; mw.tempo = 13; A.g.position.copy(HOME); A.g.rotation.set(0, VOOR + .15, 0); A.doe('mmf'); ui.ballon('Mmmf!', () => A.hoofd(), 't0 r'); extra('mmf'); ui.titel(true); speel('toeter'); }, tik: (u, t) => { // de meeuw landt met de tong op de kist
          const v = zacht(t / .95), p = mix(S(8, 7.5, 0), zit, v); mw.zet(p, lerp(Math.PI + .3, VOOR + .35, zacht((v - .6) * 2.5))); if (v < .99) { mw.slag = .8; tong.wapper(mw.snavel(), S(lerp(.9, .05, v), lerp(-.25, -1, v), .25).normalize(), lerp(2.3, 1.25, v), lerp(.35, .1, v), 10); } else if (!this.los) this.meeuwZit();
          if (st) this.cam(mix(S(-1.1, 3.4, 12.6), S(-1, 3.9, 14.4), zacht(u * 1.3)), mix(S(-1.2, 2.5, 4.4), S(-1.1, 2.1, 4.2), zacht(u * 1.3))); else this.cam(mix(S(-.4, 3.4, 13.8), S(0, 3.9, 17), zacht(u * 1.3)), mix(S(-.5, 2.8, 4.4), S(0, 2.6, 4.2), zacht(u * 1.3))); this.bij(.15, () => { w.schok = .3; w.feest(0, 6, 5, 50); }); } },
    ], () => { ui.wis(); ui.titel(false); klaar(); });
  }

  /* de winnaar krijgt zijn tong terug; bij gelijkspel staan er twee kapiteins */
  slot(winnaar, klaar) {
    const w = this.w, tong = this.tong, ui = this.ui, S = V3, mw = this.mw, k = {}; this.rustig(); const [i, j] = winnaar === null ? [0, 2] : [winnaar * 2, winnaar * 2 + 1], A = this.a[i], B = this.a[j];
    [[A, PLEK.spel, VOOR + .35], [B, PLEK.maat, VOOR - .35]].forEach(([m, p, r]) => { m.g.visible = true; m.g.position.copy(p); m.g.rotation.set(0, r, 0); m.zonderTong(true); m.doe('rust'); });
    if (winnaar === null) this.b.forEach((b, t) => { b.man[0].g.visible = false; b.man[1].doe('juich'); }); else { this.team = winnaar; this.bemanning(winnaar); this.b[1 - winnaar].man.forEach(m => m.doe('bah')); }
    this.br = 1.16; this.start([
      { d: 3.4, in: () => { this.los = false; A.doe('schrik'); extra('lach'); }, tik: (u, t) => { // meeuw komt naar voren, de tong springt terug en wordt opgeslurpt
          const e = zacht(u * 1.4), heen = zacht(t / .7), terug = zacht((t - 2.1) / 1), voor = S(.75, 3.35, 6.3); this.cam(mix(S(0, 3.6, 17), S(-.5, 3.4, 13.6), e), mix(S(0, 2.6, 4), S(-.4, 2.9, 4.4), e));
          const g = mix(mix(PLEK.meeuw, voor, heen), PLEK.meeuw, terug); g.y += .5 * Math.sin(heen * 3.14) + .8 * Math.sin(terug * 3.14); mw.zet(g, lerp(lerp(VOOR + .35, kant(voor, PLEK.spel) + 6.2832 * (kant(voor, PLEK.spel) > 1.6), heen), VOOR + .35, terug)); mw.slag = terug >= 1 ? 0 : .8; mw.tempo = 17;
          const m = A.mond(), b = mw.snavel(), v = uitrol((t - .75) / .4), z = zacht((t - 1.3) / .4), c = mix(m, b, .35).add(S(0, -.35, .95));
          this.bij(.75, () => extra('boing')); this.bij(1.3, () => extra('slurp'));
          if (t < 1.72) tong.vorm((s, p) => { const hang = V3(b.x - .25 * (1 - s), b.y - 1.25 * (1 - s), b.z + .25 * (1 - s)), q = 1 - s, vast = V3().addScaledVector(m, q * q).addScaledVector(c, 2 * q * s).addScaledVector(b, s * s); vast.y += .16 * Math.sin(s * 9 + t * 34) * 4 * s * q; p.lerpVectors(hang, vast, v).lerp(m, z * (.2 + .8 * s)); }, .24 * (1 - .3 * z), .11, S(0, .6, 1)); else tong.weg();
          this.bij(1.72, () => { tong.weg(); A.zonderTong(false); if (winnaar === null) B.zonderTong(false); speel('blij'); extra('plop'); [A, B].forEach(q => q.doe('juich')); ui.ballon('La la laaa!', () => A.hoofd(), 'r'); w.feest(-1.7, 4, 5, 40); w.feest(1.8, 4, 5, 40); }); } },
    ], () => { ui.wis(); this.feest = [A, B]; A.doe('dans'); B.doe('dans'); mw.slag = 0; klaar(); });
  }

  update(dt, kader) {
    this.b.forEach(b => b.update(dt)); this.a.forEach(m => m.g.visible && m.update(dt));
    if (this.bezig) { this.mw.update(dt); const f = this.bezig; f.t += dt; const s = f.shots[f.i]; s.tik(klem(f.t / s.d), f.t, dt); if (this.bezig === f) { f.ev = Math.max(f.ev, f.t); if (f.t >= s.d) this.volgende(); } if (this.bezig) return; }
    else {
      if (this.speler != null) { // uitbeelden: steeds iets anders, het verklapt het woord niet
        this.wissel -= dt; const m = this.a[this.speler], q = this.a[this.speler ^ 1]; if (this.wissel <= 0) { let n; do n = UITBEELDEN[Math.floor(rnd(UITBEELDEN.length))]; while (n === m.wat); m.doe(n); q.doe(['denk', 'wijs', 'denk', 'kijk'][Math.floor(rnd(4))]); this.wissel = rnd(2, 3.2); }
      }
      if (this.mw.schrik > 0) { this.mw.schrik -= dt * 1.6; const u = klem(1 - this.mw.schrik); this.mw.slag = .9; this.mw.tempo = 24; this.mw.g.position.y = PLEK.meeuw.y + 1.1 * Math.sin(u * 3.14); if (this.mw.schrik <= 0) { this.mw.slag = 0; this.mw.g.position.copy(PLEK.meeuw); } } this.mw.update(dt);
    }
    if (this.los) this.tong.wapper(this.mw.snavel(), V3(.05, -1, .32).normalize(), 1.2, .13, 3.2);
    // camera: de piraten staan altijd midden in het vrije stuk van het scherm (kader = 0 boven, 1 onder)
    const c = this.w.cam, m = kader?.midden ?? .5, br = kader?.ruimte ?? .5; this.kM = lerp(this.kM ?? m, m, 1 - Math.exp(-5 * dt)); this.kB = lerp(this.kB ?? br, br, 1 - Math.exp(-5 * dt));
    const hoog = Math.max(5 / this.kB, (kader?.breed ?? 8.6) / c.aspect), af = hoog / 2 / Math.tan(16 * Math.PI / 180), y = 2.5 + (this.kM - .5) * hoog, t = tijd.nu;
    this.camP.lerp(V3(.35 * Math.sin(t * .23), y + af * .075, 4.4 + af), 1 - Math.exp(-6 * dt)); this.camK.lerp(V3(0, y, 4.4), 1 - Math.exp(-6 * dt)); this.cam(this.camP, this.camK, 32, 0);
  }
}
