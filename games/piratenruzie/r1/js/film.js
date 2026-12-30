// De films: de korte opening van de finale, het zinken en het feest van de winnaar.
import * as T from '../../basis/three.js?v=44';
import { V3, deel, geo, matVerf, golf, tijd, klem, lerp, zacht, uitrol, veer, rnd } from '../../basis/wereld.js?v=44';
import { speel, muziek } from '../../basis/geluid.js?v=44';

const LET = [...'FINALE'].map((l, i) => 'L_' + l + i);
export class Film {
  constructor(w, boten, beeld) {
    this.w = w; this.b = boten; this.ui = beeld; const s = w.scene;
    this.mw = new T.Group(); deel('meeuw_lijf', this.mw); this.vL = deel('meeuw_vL', this.mw); this.vR = deel('meeuw_vR', this.mw); this.mw.scale.setScalar(1.15); s.add(this.mw);
    this.let = LET.map((n, i) => { const g = new T.Group(); const m = deel(n, g); m.position.y = -.9; g.scale.setScalar(1.95); g.visible = false; s.add(g); g.plekX = [-7.6, -5.35, -2.5, .95, 4.05, 6.9][i]; return g; });
    this.val = []; this.bezig = null; this.meeuwRust();
  }
  meeuwRust() { this.mwf = null; }
  /* camera: kijkt van p naar k; op een smal scherm wordt het beeld wijder */
  cam(p, k, fov = 32, rol = 0, br, c = this.w.cam) { const a = c.aspect; br ??= a < .75 ? .84 : 1.4; const f = a >= br ? fov : 2 * Math.atan(Math.tan(fov * Math.PI / 360) * Math.min(br / a, 2.4)) * 180 / Math.PI; c.fov = f; c.up.set(Math.sin(rol), Math.cos(rol), 0); c.position.copy(p); c.lookAt(k); c.updateProjectionMatrix(); c.updateMatrixWorld(); }
  /* rechtop (het filmpje voor de telefoon): eigen camera, de boten liggen dan achter elkaar */
  get staand() { return this.w.cam.aspect < .75; }
  achter(a, b) { this.b[0].z = a; this.b[1].z = b; }
  gezicht(b, j) { b.g.updateMatrixWorld(true); const m = b.man[j], v = m.kop.getWorldPosition(V3()); v.y += .45; return v; }
  speel(shots, klaar) { this.bezig = { shots, i: -1, t: 0, klaar }; this.volgende(); }
  volgende() { const f = this.bezig; if (!f) return; f.shots[f.i]?.uit?.(); f.i++; f.t = 0; f.ev = 0; const s = f.shots[f.i]; if (!s) { this.bezig = null; f.klaar(); return; } s.in?.(); if (this.bezig === f) s.tik(0, 0, 0); }
  stop() { const f = this.bezig; if (!f) return; this.bezig = null; this.opruimen(); f.klaar(); }
  opruimen() { this.let.forEach(l => { l.visible = false; }); this.val.forEach(v => this.w.scene.remove(v.m)); this.val = []; this.w.split = null; this.w.gezichtslicht = 0; this.w.stemming(0); this.ui.kaart(null); this.ui.split(false); this.w.deksel.rotation.set(0, 0, 0); this.b.forEach(b => { b.d.kanon.visible = true; b.trek = 0; b.laad(false); b.rollen(null); b.til = 0; b.rolz = b.rolx = 0; b.draai = 0; b.x = b.x0; b.z = 0; b.g.visible = true; b.man.forEach(m => { if (!m.vrij) m.doe('rust'); m.kijkY = 0; }); }); this.meeuwRust(); }
  bij(tt, f) { const b = this.bezig; if (b && b.t >= tt && b.ev < tt) { this._n = Math.max(this._n || 0, tt); f(); } }
  update(dt) {
    this.vogel(dt); this.kokos(dt); this.letters(dt);
    const f = this.bezig; if (!f) return false; f.t += dt; const s = f.shots[f.i]; this._n = 0; s.tik(klem(f.t / s.d), f.t, dt); if (this.bezig !== f) return !!this.bezig; f.ev = Math.max(f.ev, f.t); if (f.t >= s.d) this.volgende(); return true;
  }
  vogel(dt) { const t = tijd.nu, m = this.mw; let vl = .5 * Math.sin(t * 7); if (this.mwf) vl = this.mwf(dt) ?? vl; else { const a = t * .22; m.position.set(4 + 13 * Math.cos(a), 11 + Math.sin(t * .7), -14 + 7 * Math.sin(a)); m.rotation.set(0, -a - Math.PI / 2, 0); if (Math.sin(t * .9) > .2) vl = .12; } this.vL.rotation.x = -vl; this.vR.rotation.x = vl; }
  kokos(dt) {
    for (let i = this.val.length - 1; i >= 0; i--) { const v = this.val[i]; v.t += dt; if (v.t < 0) { v.m.visible = false; continue; } v.m.visible = true; const u = v.t / v.d, e = v.boot.punt(...v.doel); v.m.position.set(lerp(e.x + v.dx, e.x, u), lerp(17, e.y, u * u), lerp(e.z + 1, e.z, u)); v.m.rotation.x += dt * 8; v.m.rotation.z += dt * 5; if (u >= 1) { this.w.scene.remove(v.m); this.val.splice(i, 1); v.klaar(); } }
  }
  regen(b, n, start, stap) { for (let i = 0; i < n; i++) { const m = new T.Mesh(geo('noot'), matVerf); m.scale.setScalar(.56); m.castShadow = true; m.visible = false; this.w.scene.add(m); const p = b.noten[Math.min(i, 15)].plek; this.val.push({ m, boot: b, t: -start - i * stap, d: .62, dx: rnd(-2, 2), doel: [p.x, p.y, p.z], klaar: () => { b.toonNoten(i + 1); this.ui.tel(b.nr, i + 1); speel('noot'); b.duw = { t: tijd.nu, k: .12 }; } }); } }
  letters(dt) { const t = tijd.nu; for (const l of this.let) { if (!l.visible) continue; const a = t - l.t0, z6 = l.plekZ ?? 6; if (a < 0) { l.position.set(l.plekX, 40, z6); continue; } const wy = golf(l.plekX, z6) + 1.9 * l.scale.x / 1.95; if (l.weg) { l.v.y -= 13 * dt; l.position.addScaledVector(l.v, dt); l.rotation.x += l.w.x * dt; l.rotation.z += l.w.z * dt; if (l.position.y < -4) l.visible = false; continue; } const val = 17 - a * a * 24; if (val > wy - .5 && !l.nat) { l.position.set(l.plekX, val, z6); l.rotation.set(0, 0, (l.plekX > 0 ? 1 : -1) * .25 * klem(val / 12)); } else { if (!l.nat) { l.nat = t; this.w.plons(l.plekX, z6 + .4, 2.2); this.w.schok = Math.max(this.w.schok, .45); speel('dreun'); speel('plons'); } const q = t - l.nat; l.position.set(l.plekX, wy - 1.25 * Math.cos(q * 7) * Math.exp(-q * 2.6), z6); l.rotation.set(.05 * Math.sin(t * 1.7 + l.plekX), 0, .06 * Math.sin(t * 1.4 + l.plekX) + .2 * Math.sin(q * 7) * Math.exp(-q * 2)); } } }

  /* ============ de opening: samen ruim 6 tellen ============ */
  opening(noten, klaar) {
    const w = this.w, [A, B] = this.b, ui = this.ui, S = V3; let vast = {};
    this.b.forEach((b, i) => { b.heel(); b.toonNoten(Math.min(16, noten[i])); ui.tel(i, noten[i]); b.x = b.x0 - b.kant * 15; }); w.stemming(.8); muziek('film'); const st = this.staand; if (st) { w.eilS.visible = w.palm.visible = w.kist.visible = false; w.land[2].z = 0; this.b.forEach(b => { b.x0_ = b.x0; b.x0 = -b.kant * .4; }); }
    this.speel([
      { // 1. de Krulsnorren springen uit een golf, de Borstelsnorren komen driftend binnen
        d: 2.1, in: () => { speel('golf'); A.man.forEach(m => m.doe('juich')); B.man[0].doe('schrik'); B.man[1].doe('juich'); },
        tik: (u, t) => { const s = klem(t / 1.15), l = Math.sin(s * Math.PI), e = uitrol(t / 1.55), g = uitrol(t / 1.7), r = 1 - g; w.stemming(.8 * (1 - zacht(t / 1.8)));
          A.x = lerp(A.x0 - 13, A.x0, e); A.til = -3.4 * (1 - zacht(t / .4)) + l * 3.6; A.rolz = t < 1.15 ? Math.cos(s * Math.PI) * .42 : -.4 * Math.exp(-(t - 1.15) * 3) * Math.cos((t - 1.15) * 8);
          B.x = lerp(B.x0 + 14, B.x0, g); B.z = -7 * r * r - 2.4 * Math.sin(g * Math.PI) * r; B.draai = -2.1 * r; B.rolx = .4 * Math.sin(klem(t / 1.6) * Math.PI);
          if (t < 1.4) for (let i = 0; i < 5; i++) w.deeltje('nat', { x: B.x + rnd(-3.4, 3.4), y: .1, z: B.z + 1.7, vx: rnd(-2, 1), vy: rnd(2, 7) * (1 - t / 2), vz: rnd(3, 8) * (1 - t / 2), r: rnd(.08, .24), l: rnd(.5, .9), c: '#eafcff', water: 1 });
          this.bij(.08, () => { for (let i = 0; i < 4; i++) w.plons(A.x + 2 + i * .8, rnd(-1, 1.6), 2); speel('plons'); });
          this.bij(1.12, () => { for (let i = 0; i < 6; i++) w.plons(A.x + rnd(-3.5, 4), rnd(.6, 2.8), 2); speel('plons'); speel('dreun'); w.schok = .7; A.man.forEach(m => m.doe('twirl')); }); this.bij(1.3, () => B.man.forEach(m => m.doe('borstel')));
          if (st) { A.z = 7.5; B.z += -11; this.cam(S(lerp(-1.5, 0, u), lerp(9, 15, zacht(u)), lerp(30, 33, zacht(u))), S(0, 2.2, -1), 30, .04 * (1 - u), .5625); } else this.cam(S(lerp(-1.5, .5, u), lerp(1.3, 3.2, zacht(u)), lerp(27, 30, zacht(u))), S(0, lerp(3.4, 3.2, u), 0), 32, .04 * (1 - u), 1.75); }, uit: () => { A.til = A.rolz = 0; B.rolx = B.draai = B.z = 0; if (st) this.achter(7.5, -11); } },
      { // 2. snor tegen snor, in een gedeeld beeld
        d: 1.35, in: () => { ui.split(true); w.gezichtslicht = 1; w.split = [new T.PerspectiveCamera(), new T.PerspectiveCamera()]; this.b.forEach(b => { b.x = b.x0; b.d.kanon.visible = false; b.man[0].doe('boos'); b.man[0].kijkY = -.2; b.update(0); }); speel('dreun'); vast.a = this.gezicht(A, 0); vast.b = this.gezicht(B, 0); },
        tik: (u, t) => { vast.a.lerp(this.gezicht(A, 0), .15); vast.b.lerp(this.gezicht(B, 0), .15); const z = lerp(4.6, 3.3, uitrol(u)), a = st ? this.w.w / (this.w.h / 2) : this.w.w / 2 / this.w.h; [[w.split[0], vast.a, 1], [w.split[1], vast.b, -1]].forEach(([c, p, k]) => { c.aspect = a; c.near = .1; c.far = 900; c.fov = a < .5 ? 46 : 34; c.up.set(k * .05 * Math.sin(t * 9) * (t > .6 ? .6 : 0), 1, 0); c.position.set(p.x + k * z * .55, p.y + .05, p.z + z * .8); c.lookAt(p.x + k * .1, p.y - .1, p.z); c.updateProjectionMatrix(); c.updateMatrixWorld(); }); this.bij(.6, () => { speel('dreun'); w.schok = .4; this.b.forEach(b => b.man[0].doe('vuur')); }); }, uit: () => { w.split = null; w.gezichtslicht = 0; ui.split(false); this.b.forEach(b => { b.d.kanon.visible = true; b.man[0].kijkY = 0; }); } },
      { // 3. FINALE valt in zee en wordt meteen weggeschoten
        d: 2.8, in: () => { w.stemming(0); if (st) { this.achter(-4, -19); this.let.forEach((l, i) => { l.scale.setScalar(1.55); l.plekX = [-2.25, -.42, 1.85, -2.35, .15, 2.4][i]; l.plekZ = i < 3 ? 4.6 : 11.2; }); } this.let.forEach((l, i) => { l.visible = true; l.nat = 0; l.weg = 0; l.t0 = tijd.nu - .45 + i * .09; l.rotation.set(0, 0, 0); }); this.b.forEach(b => { b.hoek = 58; b.laad(true); b.rollen(0); b.man[0].doe('richt'); b.man[1].doe('trek'); }); speel('toeter', .1); },
        tik: (u, t) => { const q = zacht((t - 1.6) / 1.1); if (st) this.cam(S(lerp(-1.5, .4, zacht(t / 1.8)) * (1 - q), lerp(14, 15, q), lerp(34, 36, q)), S(0, lerp(2.6, 1.9, q), 0), 31, .03 * (1 - u), .5625); else this.cam(S(lerp(-2.5, .8, zacht(t / 1.8)) * (1 - q), lerp(1.8, 6.2, q), lerp(28, 31, q)), S(0, lerp(3.5, 3.0, q), 0), lerp(33, 32, q), .03 * (1 - u), 1.75);
          if (t > .9 && t < 1.95) this.b.forEach(b => { b.trek = zacht((t - .9) / .9); }); this.bij(1.95, () => { this.b.forEach(b => { const l = b.loop(); b.laatlos(); b.man.forEach(m => m.doe('juich')); w.schot(l.p, l.d, 1); w.feest(l.p.x + b.kant * 2, l.p.y + 2, 1, 110); }); speel('twang'); speel('boem', .1); w.schok = .6; this.let.forEach((l, i) => { l.weg = 1; l.v = S((i - 2.5) * 2.6, rnd(13, 17), rnd(0, 5)); l.w = S(rnd(-5, 5), 0, rnd(-5, 5)); }); }); } },
    ], () => { this.opruimen(); if (st) { w.eilS.visible = w.palm.visible = w.kist.visible = true; w.land[2].z = 2.7; this.b.forEach(b => { b.x0 = b.x0_; b.x = b.x0; }); this.let.forEach((l, i) => { l.scale.setScalar(1.95); l.plekZ = 6; l.plekX = [-7.6, -5.35, -2.5, .95, 4.05, 6.9][i]; }); } klaar(); });
  }

  /* ============ ronde 1: twee papegaaien roepen precies hetzelfde ============ */
  telepathie(pg, klaar) {
    const w = this.w, ui = this.ui, S = V3, [a, b] = pg; this.b.forEach(q => { q.heel(); q.toonNoten(0); }); w.stemming(0); muziek('film'); this.mwf = () => { this.mw.position.set(-9, 9, -20); return .5 * Math.sin(tijd.nu * 8); };
    [a, b].forEach((p, i) => { w.scene.add(p.g); p.g.visible = true; p.g.scale.setScalar(1.02); p.g.position.set(.45 + (i ? .5 : -.5), 1.95, 1.78); p.g.rotation.set(0, -Math.PI / 2 + (i ? -.3 : .3), 0); p.kijk = 0; p.doe('rust'); });
    const zeg = (tx, d) => { [a, b].forEach((p, i) => { p.doe('kraai', d * .55); ui.ballon(p.kop, tx, i ? 'r' : 'l', d, 'b' + i); }); speel('kraai'); speel('kraai', .03); w.schok = .12; };
    this.speel([ // samen ruim 4 tellen
      { d: .8, in: () => { a.kijk = .5; b.kijk = -.5; speel('golf'); }, tik: (u, t) => { const e = zacht(u); this.cam(S(lerp(4.6, 1.2, e), lerp(4.2, 3.1, e), lerp(13, 8.2, e)), S(.45, lerp(2.5, this.staand ? 2.55 : 2.75, e), 1.7), 32, .04 * (1 - u), this.staand ? .92 : 1.4); this.bij(.45, () => { a.kijk = b.kijk = 0; }); } },
      { d: 3.5, tik: (u, t) => { const e = zacht((t - 1.9) / .7); this.cam(S(lerp(1.2, -.4, zacht(t / 2)), 3.1, lerp(lerp(8.2, 7.3, zacht(t / 1.6)), 9.4, e)), S(.45, this.staand ? lerp(2.55, 2.5, e) : lerp(2.85, 3.25, e), 1.7), 32, 0, this.staand ? .92 : 1.4);
          this.bij(.02, () => zeg('Kokosnoot!', .8)); this.bij(.72, () => { a.kijk = -.95; b.kijk = .95; a.doe('verbaasd'); b.doe('verbaasd'); }); this.bij(1.0, () => zeg('Dat zei ik net!', .85)); this.bij(1.75, () => { a.kijk = b.kijk = 0; });
          this.bij(1.9, () => { zeg('Telepathie!', 1.6); ui.titel('Ronde 1', 'Telepathie'); speel('blij', .1); speel('ting', .15); w.feest(.5, 4.4, .6, 70); }); this.bij(2.5, () => { a.doe('dans'); b.doe('dans'); }); } },
    ], () => { ui.titel(null); ui.ballonWeg(); [a, b].forEach(p => { p.kijk = 0; }); this.mwf = null; klaar(); });
  }

  /* ============ de boot van de verliezer zinkt ============ */
  zinken(b, klaar) {
    this.naam = 'zink-' + b.tag;
    const w = this.w; muziek(null); speel('jammer'); speel('bel', .5); speel('bel', 2); const x = b.x;
    this.speel([{ d: 5.3, in: () => { b.ga_zinken(); }, tik: (u, t) => {
      [0, 1].forEach(j => this.bij(.5 + j * .55, () => { const m = b.man[j]; if (!m.vrij) b.van_boord(j); m.vrij.v.z = 3.1; m.band = deel(b.tag === 'k' ? 'bandK' : 'bandB', m.g); m.band.position.set(0, [.8, .58, .63, .47][m.n], 0); m.doe('schrik'); }));
      if (t > 2.6) b.man.forEach(m => { if (m.vrij?.fase === 'nat' && m.wat !== 'drijf') m.doe('drijf'); }); this.bij(1.2, () => { for (let i = 0; i < 5; i++) w.plons(x + rnd(-3, 3), rnd(.5, 2.5), 1.4); speel('plons'); }); this.bij(4.4, () => { w.plons(x, 0, 3); speel('plons'); });
      if (this.staand) { const e = b.kant * lerp(.2, 1.45, zacht(t / 1.6)); this.cam(V3(x + e - b.kant * 2, lerp(5.4, 4.6, u), lerp(21, 18, zacht(u))), V3(x + e, lerp(2.6, 1.2, u), lerp(0, 2, u)), 34, 0, lerp(.98, 1.32, u)); } else this.cam(V3(x - b.kant * lerp(3, 1, u), lerp(5.4, 4.2, u), lerp(21, 17, zacht(u))), V3(x - b.kant * lerp(0, .6, u), lerp(2.6, 1.3, u), lerp(0, 2, u)), 34); } }], klaar);
  }
  /* ============ feest op de winnende boot ============ */
  winnaar(b, klaar) {
    this.naam = 'win-' + b.tag;
    const w = this.w; muziek('feest'); speel('toeter'); const x = b.x, k = w.kist, thuis = k.position.clone(), rot = k.rotation.y; let q = 0;
    this.speel([{ d: 4.6, in: () => { b.naarFeest(); b.man.forEach(m => { m.vrij || m.doe('dans'); }); }, tik: (u, t, dt) => {
      const v = zacht(t / 1.5), e = b.schatplek(); const v2 = zacht(t / 1.0), hoog = e.y + 8; k.position.set(lerp(thuis.x, e.x, v2), t < .9 ? lerp(thuis.y, hoog, zacht(t / .55)) : lerp(hoog, e.y, zacht((t - .9) / .6)), lerp(thuis.z, e.z, v2)); k.scale.setScalar(lerp(1, .62, v2)); k.rotation.y = lerp(rot, b.kant * .12, v) + v * (1 - v) * 9; w.deksel.rotation.x = -1.5 * veer((t - 1.6) / .9) * (t > 1.6 ? 1 : 0); this.bij(1.5, () => speel('bonk')); this.bij(1.7, () => { speel('ting'); for (let i = 0; i < 26; i++) w.deeltje('ster', { x: e.x, y: e.y + .8, z: e.z, vx: rnd(-3, 3), vy: rnd(3, 8), vz: rnd(0, 2), g: 7, r: rnd(.09, .2), l: rnd(.8, 1.6), c: '#ffd23a' }); });
      b.man.forEach(m => { if (!m.vrij && m.wat !== 'dans') m.doe('dans'); }); q -= dt; if (q < 0) { q = .75; w.feest(x + rnd(-3, 3), rnd(6, 9), 1, 42); } const a = lerp(-.35, .4, zacht(u)) * (this.staand ? .5 : 1); if (this.staand) this.cam(V3(x + b.kant * .5 + Math.sin(a) * 14, lerp(5, 4.4, u), Math.cos(a) * lerp(18.5, 16.5, u)), V3(x + b.kant * .35, 2.9, 0), 34, 0, 1.0); else this.cam(V3(x + b.kant * 1.4 + Math.sin(a) * 14, lerp(4.4, 3.8, u), Math.cos(a) * lerp(17.5, 15.5, u)), V3(x + b.kant * 1.3, 3.0, 0), 34); } }], () => { this.naFeest = { b, k, thuis, rot }; klaar(); });
  }
  feestAan(dt) { const f = this.naFeest; if (!f) return; const e = f.b.schatplek(); f.k.position.copy(e); this.fq = (this.fq || 0) - dt; if (this.fq < 0) { this.fq = 1.1; this.w.feest(f.b.x + rnd(-4, 4), rnd(7, 10), 1, 30); } f.b.man.forEach(m => { if (!m.vrij && m.wat !== 'dans') m.doe('dans'); }); }
  kistTerug() { const f = this.naFeest; if (f) { f.k.position.copy(f.thuis); f.k.rotation.y = f.rot; f.k.scale.setScalar(1); this.w.deksel.rotation.x = 0; } this.naFeest = null; }
}
