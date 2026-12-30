// De nacht: iedereen blijft op zijn plek staan. Alleen de snitches worden wakker en bellen allebei. Elke ronde van dit voorbeeld zijn het andere spelers.
import { Ronde, el, cam, klok } from '../basis/ronde.js?v=42';
import { Hol } from '../basis/decors.js?v=42';
import { geo, deel, matVerf, lerp, stuk, zacht, tijd } from '../basis/kern.js?v=42';
import * as T from '../basis/three.js?v=42';
import { CREW } from '../basis/figuur.js?v=42';
const N = 8, BEURT = [[[0, 4], 6], [[2, 5], 1], [[3, 7], 4], [[1, 6], 2]];
/* zwevende Z'jes boven wie slaapt */
export class Zzz { constructor(g, n = 14) { this.z = Array.from({ length: n }, (_, i) => { const m = new T.Mesh(geo('letter_z'), matVerf); g.add(m); m.k = i / n; return m; }); } update(sl) { this.z.forEach((m, i) => { m.visible = sl.length > 0; if (!m.visible) return; const u = (tijd.nu * .34 + m.k * 3) % 1, f = sl[i % sl.length], p = f.g.position; m.position.set(p.x + .45 + .5 * u + .12 * Math.sin(u * 7), p.y + 2.5 + u * 1.3, p.z + .3); m.scale.setScalar(.75 * Math.sin(Math.PI * Math.min(1, u * 1.15)) + .001); m.rotation.z = .3 * Math.sin(u * 6); }); } }
/* licht van het scherm op het gezicht van wie wakker is */
export class Schermlicht { constructor(g, n = 4) { this.l = Array.from({ length: n }, () => { const l = new T.PointLight('#8fd4ff', 0, 4.5, 1.6); g.add(l); return l; }); } update(L, kleur = '#8fd4ff', sterk = 1) { this.l.forEach((l, i) => { const f = L[i]; l.intensity = lerp(l.intensity, f ? (2.9 + .3 * Math.sin(tijd.nu * 17 + i)) * sterk : 0, .12); if (f) { l.color.set(kleur); const p = f.g.position, r = f.g.rotation.y; l.position.set(p.x + Math.sin(r) * 1.3 + .3, p.y + 1.9, p.z + Math.cos(r) * 1.3); } }); } }
export default class Nacht extends Ronde {
  maak() {
    this.plek = Ronde.hol ||= new Hol(this.p); this.pl = this.plek.plekken(N); this.pl.forEach((q, i) => { const f = this.figuur(CREW[i], q.x, q.y, q.z, q.r, 'slaap'); f.tel = f.draagt('telefoon', 'L'); f.tel.visible = false; });
    this.z = new Zzz(this.g); this.licht = new Schermlicht(this.g);
    this.hud.append(this.boven = el('div', 'rij boven'), this.bord = el('div', 'bord mid'), this.onder = el('div', 'rij onder')); this.bord.append(el('span', '', 'Nacht 1'), this.klok = el('time', '', '0:45')); this.uitleg = el('p', 'regel', 'De snitches zijn wakker. Wie verlinken ze?'); this.hud.append(this.uitleg);
    this.cams = this.pl.map((_, i) => { const c = cam('Speler ' + (i + 1), CREW[i].kleur, Ronde.portret[i]); c.querySelector('.merk').dataset.t = 'Snitch'; (i < 4 ? this.boven : this.onder).append(c); return c; }); this.k = -1;
  }
  bijStart() { this.plek.nacht = 1; if (this.eerder) this.plek.n = 1; this.eerder = 1; }
  loop(dt, t) {
    const D = 13, k = Math.floor(t / D) % BEURT.length, d = t % D, [sn, doel] = BEURT[k], kl = klok(45 - d); if (this.klok.textContent !== kl) this.klok.textContent = kl; const wak = d > 1.2 && d < D - 1.2;
    this.cams.forEach((c, i) => { const n = 'cam' + (sn.includes(i) && wak ? ' wakker' : i === doel && d > 8 && wak ? ' doel' : ' slaapt'); if (c.className !== n) c.className = n; });
    this.f.forEach((f, i) => { const w = sn.includes(i) && wak; f.doe(!w ? 'slaap' : d < 2.6 ? 'kijkom' : d < 9.6 ? 'bel' : 'sst'); f.tel.visible = f.wat === 'bel'; }); const wakker = this.f.filter((f, i) => sn.includes(i) && wak);
    this.z.update(this.f.filter(f => !wakker.includes(f))); this.licht.update(wakker); const s = Math.sin(tijd.nu * .14); this.camera(0, [[0, [s * 1.3, 3.7, 14.6], [s * .3, 2.35, -.6], 33]]);
  }
}
