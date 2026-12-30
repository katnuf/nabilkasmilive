// De korte animatie: een piraat krijgt twee ooglapjes en mag meteen aan het stuur.
import { V3, tijd, lerp, zacht, uitrol, veer, klem, rnd } from '../../basis/wereld.js?v=44';
import { KLEUR } from '../../basis/boot.js?v=44';
import { speel } from '../../basis/geluid.js?v=44';
import { lapje, lapjesAf, zetNeer, houVast } from './dingen.js?v=44';

const VAART = 1.9, KLAP = 2.4;        // vanaf hier vaart de boot, en dan ligt hij tegen de rots
export class Film {
  constructor(s) { // s: { w, boot, roep, ballon, titel, klaar, rustig }
    Object.assign(this, s); this.T = 0; const b = this.boot, w = this.w; this.k = 0; b.heel(); this.kaal(b); b.g.visible = true; b.x = -24; b.z = 0; b.g.rotation.order = 'YZX'; const [p, q] = this.p = b.man; lapjesAf(p); lapjesAf(q);
    this.zet(p, V3(-.35, b.i.dek + .05, .1), -.75); this.zet(q, V3(2.12, b.i.dek + .05, .02), Math.PI + .35); b.wiel.visible = true; this.wielV = 0;
    const F = this; q.doe('juich', .9); this.lijst = [ // samen ruim 4 tellen: flop, flop, licht uit, boem
      [.05, () => { F.gooi(1); speel('fluit'); }], [.42, () => F.plak(1)], [.55, () => F.gooi(-1)], [.92, () => F.plak(-1)], [1.0, () => { this.ballon('Wie doet het licht uit?', p, 1); F.zoekt = 1; speel('stil'); }],
      [VAART, () => { F.zoekt = 0; b.x = -15; this.zet(p, V3(.05, b.i.dek + .05, 0), 0); this.zet(q, V3(1.95, b.i.dek + .05, -.05), 0); q.doe('schrik'); F.wielV = 16; }],
      [KLAP, () => F.klap()], [KLAP + .3, () => { this.titel(true); speel('dreun'); p.g.rotation.y = -.4; q.g.rotation.y = -.5; }], [KLAP + .55, () => { this.ballon('Zijn we er al?', p, 1.4); p.doe('juich'); q.doe('bah'); }], [KLAP + 1.95, () => this.klaar()] ];
  }
  zet(m, plek, draai) { zetNeer(m, plek, draai); }
  gooi(kant) { const p = this.p[0], g = lapje(p, kant); g.band.visible = false; g.naar = g.lap.position.clone(); g.van = V3(2.6, 1.1, -.6); g.t = 0; g.duur = .37; this.vlieg = g; }
  plak(kant) { const g = this.vlieg; this.vlieg = null; if (!g) return; g.lap.position.copy(g.naar); g.lap.scale.setScalar(1); g.lap.rotation.set(0, kant * .22, 0); g.band.visible = true; g.plak = 1; (this.plakt ||= []).push(g); speel('bonk'); this.p[0].doe('schrik', .35); this.roep('Flop!', this.p[0], .42); const q = g.lap.getWorldPosition(V3()); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; this.w.deeltje('ster', { x: q.x, y: q.y, z: q.z, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3, vz: 1, g: 1, r: .11, l: .45, c: i % 2 ? '#ffd23a' : '#ffffff' }); } }
  klap() { const b = this.boot, w = this.w; this.botst = tijd.nu; w.wuif = tijd.nu; if (!this.rustig) w.schok = .8; speel('bots'); this.wielV = 30; w.splinters(V3(-1.7, 1.2, .8), KLEUR[b.tag], 16); w.plons(-3, 1.6, 1.2); this.p.forEach(m => m.doe('schrik')); this.roep('Boem!', b.man[1]); }
  update(dt) {
    this.T += dt; const T = this.T, b = this.boot, w = this.w, c = w.cam, [p, q] = this.p, t = tijd.nu, sm = c.aspect < 1; while (this.lijst[this.k] && T >= this.lijst[this.k][0]) { this.lijst[this.k++][1](); if (this.uit) return; }
    b.rolx = 0; b.rolz = 0; b.til = 0; let v = 0;
    if (T < VAART) { b.x += (v = .7) * dt; b.draai = 0; }
    else if (T < KLAP) { const u = (T - VAART) / (KLAP - VAART); b.draai = .1 * Math.sin(u * 6); b.x = lerp(-15, -6.1, u); v = 11; b.rolx = .12 * Math.sin(T * 14); } else { const u = T - KLAP; b.draai = 0; b.x = -6.1 - .7 * Math.sin(Math.min(1, u * 1.6) * Math.PI); b.rolz = .14 * veer(u * 1.1); b.til = .35 * uitrol(u * 2); b.rolx = .05 * Math.sin(u * 5) * Math.exp(-u); }
    b.wiel.wiel.rotation.x += this.wielV * dt; if (T > KLAP) this.wielV *= Math.exp(-dt * 1.2); p.kijkY = this.zoekt ? .75 * Math.sin((T - 1) * 6.5) : 0;
    const g = this.vlieg; if (g) { g.t += dt; const u = klem(g.t / g.duur); g.lap.position.lerpVectors(g.van, g.naar, u); g.lap.position.y += Math.sin(u * Math.PI) * .75; g.lap.rotation.set(u * 12.6, 0, 0); g.lap.scale.setScalar(1.5 - .5 * u); } this.plakt?.forEach(h => { if (h.plak > 0) { h.plak = Math.max(0, h.plak - dt * 2.2); h.lap.scale.setScalar(1 + .35 * Math.sin(h.plak * 18) * h.plak); } });
    b.update(dt); if (T > VAART) houVast(p, b.wiel.wiel.rotation.x); b.g.updateMatrixWorld(true); this.spoor?.update(dt, b.x - 3.9 * Math.cos(b.draai), b.z + 3.9 * Math.sin(b.draai), b.draai, v);
    if (v > 5 && Math.random() < dt * 40) w.deeltje('nat', { x: b.x + 4 * Math.cos(b.draai), y: .4, z: b.z - 4 * Math.sin(b.draai) + rnd(-.8, .8), vx: rnd(1, 4), vy: rnd(2, 4.5), vz: rnd(-3, 3), r: rnd(.06, .16), l: .8, water: 1 });
    /* camera */
    let van, naar; const fov = c.aspect < .75 ? 2 * Math.atan(Math.tan(16 * Math.PI / 180) * .5625 / c.aspect) * 180 / Math.PI : 32; const L = (x, y, z) => V3(b.x + x, b.i.dek + y, b.z + z); if (T < VAART) { const u = zacht(T / VAART); van = L(2.6 - u * .9, 2.2, sm ? 9 : 6.4 - u * 1.1); naar = L(sm ? .5 : .75 - u * .5, 1.55, 0); if (c.aspect < .75) { van = L(1.5 - u * .7, 2.15, 7.6 - u * .9); naar = L(.12 - u * .3, 1.45, 0); } }
    else { const u = zacht((T - KLAP - .15) / .7); van = V3(lerp(-3, -4.6, u), lerp(4.6, 4, u), lerp(sm ? 30 : 18, sm ? 15 : 9.5, u)); naar = V3(lerp(-3.4, -4.8, u), lerp(2.8, 3, u), 0); if (c.aspect < .75) { van = V3(lerp(-1.5, -5.2, u), lerp(6.5, 4.6, u), lerp(25, 13.4, u)); naar = V3(lerp(-4.6, -5.6, u), lerp(2.6, 2.1, u), 0); } }
    if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); } c.position.copy(van); c.lookAt(naar);
  }
  stop() { this.uit = true; this.p.forEach(m => m.kijkY = 0); this.titel(false); const b = this.boot; b.rolx = b.rolz = b.til = 0; }
}
