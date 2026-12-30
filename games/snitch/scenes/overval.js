// De overval, gelijk met de intromuziek: 3,0 de knal, tot 10,0 feest met de buit, dan stilte, 14,1 het telefoontje, 18,3 klaar.
import { Ronde, el } from '../basis/ronde.js?v=42';
import { Straat } from '../basis/decors.js?v=42';
import { V3, deel, stuk, zacht, veer, uitrol, lerp, klem, rnd, kies } from '../basis/kern.js?v=42';
import { CREW } from '../basis/figuur.js?v=42';
const grond = z => z > 3.1 ? 0 : .16 + 1.2 * klem((-1.2 - z) / 2.5);
const PLEK = [[-5.2, 1.1], [5.2, 1.1], [-3.4, 1.9], [3.4, 1.9], [-1.75, .7], [1.75, .7]], BUIT = ['stapel', 'zak', 'goudberg', 'stapel', 'zak', 'goudberg'];
export const FILM = 18.3, DUUR = 22.2;
export default class Overval extends Ronde {
  maak() {
    this.breed = 1.02; this.plek = new Straat(this.p); this.boef = [1, 3, 2, 4, 6, 7].map((n, i) => { const f = this.figuur(CREW[n], 0, 0, -20, 0, 'ren'); f.buit(BUIT[i]); if (i % 3 === 0) f.rugzak(); f.tempo = 15; return f; });
    this.held = this.figuur(CREW[0], 0, 0, -20); this.held.rugzak(); this.tel = this.held.draagt('telefoon', 'L'); this.grondgeld = deel('stapel', this.g); this.grondgeld.position.set(1.0, .16, .9); this.grondgeld.rotation.y = .5;
    this.kreten = [[3.15, 4.9, 'Eén kraak', 'l'], [6.4, 8.8, 'Eén buit', 'r'], [10.7, 12.9, 'Eén crew…', 'l'], [14.3, 16.1, 'En iemand praat', 'l o']].map(([a, b, x, k]) => { const e = el('div', 'kreet ' + k, x); e.hidden = true; this.hud.append(e); return { a, b, e }; });
    this.logo = el('div', 'filmlogo'); const im = el('img'); im.src = 'basis/logo.webp'; im.alt = 'De Snitch'; this.logo.append(el('i'), im); this.logo.hidden = true; this.hud.append(this.logo);
  }
  bijStart() { this.knal = this.schrok = 0; this.kw = 0; const P = this.plek; P.open = P.loeit = 0; P.auto.forEach(a => a.aan = false); this.logo.hidden = true; this.held.buit('stapel'); }
  loop(dt, t) {
    if (t > DUUR && !this.vast) { this.start(this.b); return; } const P = this.plek, v = this.p.vlieg;
    if (t > 3 && !this.knal) { this.knal = 1; P.loeit = 1; if (t < 4) { this.p.schok = .9; v.geld(0, 2.6, -3.4, 70, 8.5, .16); v.wolk(0, 1.8, -3.2, 26, .75, '#ffe6c4'); v.sterren(0, 3, -2.8, 16, 8); } }
    P.open = veer(stuk(t, 2.95, 3.6)); if (t > 3 && t < 10.4 && (this.kw += dt) > .1) { this.kw = 0; v.regen(0, 9.5, 1, 7, 3, 1, .16); if (t > 6 && Math.random() < .25) { const q = kies(PLEK); v.geld(q[0], 1.8, q[1] + .5, 6, 6, .16); } }
    this.boef.forEach((f, i) => {
      const [px, pz] = PLEK[i], a = t - 3.25 - i * .42, u = klem(a / 1.7), w = stuk(t, 10 + (5 - i) * .1, 11.7 + (5 - i) * .1); f.g.visible = a > 0 && w < 1 && t < 12.3; if (!f.g.visible) return;
      if (u < 1) { const q = zacht(u) * .6 + u * .4, z = lerp(-5.2, pz, q), x = lerp(px * .06, px, klem(q * 1.5 - .5)); f.zet(x, grond(z), z, Math.atan2(px * klem(q * 3 - 1), 5.5)); f.doe('ren'); }
      else if (w <= 0) { f.zet(px, grond(pz), pz, lerp(f.g.rotation.y, -px * .05, .1)); f.doe('dans'); }
      else { const k = Math.sign(px); f.zet(px + k * 12 * w * w, grond(pz), pz + 1.2 * w, k * 1.45); f.doe('ren'); }
    });
    const h = this.held; { const u = klem((t - 5.9) / 1.5), z = lerp(-5, 1.7, zacht(u) * .6 + u * .4), terug = zacht(stuk(t, 12.6, 13.8)); h.g.visible = t > 5.9; h.zet(0, grond(z), lerp(z, .55, terug), 0); h.doe(t < 7.4 ? 'ren' : t < 10.15 ? 'dans' : t < 13.95 ? 'kijkom' : t < 16.5 ? 'bel' : t < 17.1 ? 'schrik' : 'sst'); h.tempo = 15; if (t > 13.9 && h.draag) h.buit(null); this.grondgeld.visible = t > 13.9 && t < 18.4; this.grondgeld.position.y = .16 + .5 * (1 - veer(stuk(t, 13.9, 14.4))) * (t < 14.4); this.tel.visible = t > 13.95 && t < 17.05; h.kijk = t > 16.5 ? [0, 0] : null; if (t > 16.5 && !this.schrok) { this.schrok = 1; if (t < 17) v.geld(0, 1.8, .8, 26, 6, .16); } }
    if (t > 17.2) for (const q of v.s.biljet.p) if (q.l > .25 && q.y > .4) q.l = .25;   // geen briefje voor zijn gezicht bij het slot
    P.auto.forEach((a, i) => { const s = i ? 15.95 : 15.7, u = stuk(t, s, s + .85); a.aan = t > s; a.g.position.set((i ? 1 : -1) * lerp(24, 4.9, uitrol(u)), 0, 6.1 + i * .3); a.g.rotation.y = i ? Math.PI + .22 * zacht(u * 2 - 1) : -.22 * zacht(u * 2 - 1); a.g.rotation.z = u > 0 && u < 1 ? -.02 : .03 * Math.exp(-(t - s - .85) * 4) * Math.sin((t - s - .85) * 14); if (u > .5 && u < 1 && Math.random() < dt * 22) v.wolk(a.g.position.x, .2, 7.2, 1, .35, '#cfd8ff'); });
    this.breed = this.p.cam.aspect < .8 ? .8 : 1.02; this.camera(t, [[0, [0, 7.5, 19], [-7.5, 15.5, -12], 34], [.4, [0, 7.5, 19], [-7.5, 15.5, -12], 34], [2.7, [0, 3.0, 17.5], [0, 4.5, -3], 34], [3.4, [0, 2.7, 16.5], [0, 4.0, -3], 34], [6.2, [0, 1.8, 13.6], [0, 2.9, -2], 36], [7.6, [-2.6, 1.7, 12.2], [0, 2.3, 0], 36], [10, [2.6, 1.7, 12.2], [0, 2.3, 0], 36], [11.6, [0, 1.9, 9.8], [0, 1.9, 1], 32], [13.7, [.5, 1.95, 7.6], [.2, 1.75, .8], 30], [15.6, [.9, 1.95, 5.6], [.2, 1.78, .55], 30], [15.6, [0, 2.7, 18], [0, 2.5, 0], 32], [16.6, [0, 2.6, 17], [0, 2.4, 0], 32], [17.3, [0, 1.8, 6.6], [0, 1.85, .55], 32], [18.2, [0, 1.85, 4.9], [0, 1.74, .55], 30]]);
    const dicht = t < 1 ? 3 * zacht(t / .9) : t > 17.5 ? lerp(1.3, .3, zacht(stuk(t, 17.5, 17.95))) * (1 - zacht(stuk(t, 18.05, 18.25))) : 3; this.p.cam.updateMatrixWorld(); this.iris(dicht, V3(0, 1.8, 1));
    for (const k of this.kreten) { const aan = t > k.a && t < k.b; if (k.e.hidden === aan) k.e.hidden = !aan; } const lg = t > FILM && !this.vast; if (this.logo.hidden === lg) this.logo.hidden = !lg;
  }
}
