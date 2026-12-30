// De intro van het hele spel, ruim 6 tellen: de boten stormen binnen, elk team stelt zich voor met zijn eigen camera's, en dan de titel.
import { Wereld, V3, tijd, klem, lerp, zacht, uitrol, rnd } from '../basis/wereld.js?v=44';
import { Dek } from '../basis/dek.js?v=44';
import { begin } from '../basis/ploeg.js?v=44';
import { plaatjes } from '../basis/plaatjes.js?v=44';
import * as G from '../basis/geluid.js?v=44';
import { cameras } from '../basis/camera.js?v=44';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], B = document.body, EIND = 6.3;
const w = new Wereld($('#doek')), boten = [new Dek(w, 'k', 1, 0), new Dek(w, 'b', -1, 1)]; w.omgeving(); const P = plaatjes(w); cameras.plaatjes(P);
const kams = $$('.kam'); kams.forEach((k, p) => { k.querySelector('img').src = P['p' + p]; cameras.ook(p, k); });
let t = -1, op = {}; const bij = (n, f) => { if (t >= n && !op[n]) { op[n] = 1; f(); } };
function klaar() { if (t < 0) return; t = -2; $('#hostkaart').hidden = true; dispatchEvent(new CustomEvent('piratenruzie:introklaar')); }
function start() {
  G.start(); G.muziek('film'); const { namen } = begin(); cameras.namen(namen); kams.forEach((k, i) => { k.querySelector('b').textContent = namen[i]; });
  t = 0; op = {}; $('#hostkaart').hidden = false; $('#titel').classList.remove('aan'); $$('.ploeg').forEach(e => e.classList.remove('aan')); boten.forEach(b => { b.heel(); b.toonNoten(0); }); stap(0);
}
function cam(p, k, br = 1.72, fov = 32) { const c = w.cam, a = c.aspect; c.fov = a >= br ? fov : 2 * Math.atan(Math.tan(fov * Math.PI / 360) * Math.min(br / a, 2.4)) * 180 / Math.PI; c.position.copy(p); c.lookAt(k); c.updateProjectionMatrix(); c.updateMatrixWorld(); }
function stap(dt) {
  tijd.nu += dt; const [A, C] = boten; if (t >= 0) t += dt; const T = t < 0 ? (t < -1 ? EIND : 0) : t, [k0, k1] = $$('.ploeg');
  const st = w.cam.aspect < .75; if (st) { w.eilS.visible = w.palm.visible = w.kist.visible = false; w.land[2].z = 0; A.x0 = -.6; C.x0 = .6; A.z = 7; C.z = -12; }      // rechtop (het filmpje voor de telefoon): de boten achter elkaar
   const e = uitrol(T / 1.5), g = uitrol((T - .25) / 1.5); A.x = lerp(A.x0 - 22, A.x0, e); C.x = lerp(C.x0 + 22, C.x0, g); A.rolz = .16 * (1 - e); C.rolz = .16 * (1 - g); w.stemming(.8 * (1 - zacht(T / 2.4))); boten.forEach(b => b.update(dt));
  if (t > 0 && t < 1.7) for (const [b, q] of [[A, e], [C, g]]) if (Math.random() < .8) w.deeltje('nat', { x: b.x + b.kant * 3.8, y: .2, z: rnd(.6, 1.8), vx: b.kant * rnd(1, 4), vy: rnd(2, 6) * (1 - q), vz: rnd(1, 3), r: rnd(.06, .18), l: .7, c: '#eafcff', water: 1 });
  if (t >= 0) {
    bij(.02, () => { G.speel('golf'); boten.forEach(b => b.man.forEach(m => m.doe('juich'))); });
    bij(1.15, () => { for (const b of boten) for (let i = 0; i < 4; i++) w.plons(b.x + b.kant * rnd(2, 5), rnd(-.5, 2), 1.7); G.speel('plons'); });
    bij(1.35, () => { k0.classList.add('aan'); G.speel('beurt'); A.man.forEach(m => m.doe('twirl')); }); bij(2.35, () => { k1.classList.add('aan'); G.speel('beurt'); C.man.forEach(m => m.doe('borstel')); });
    bij(4.35, () => { k0.classList.remove('aan'); k1.classList.remove('aan'); });
    bij(4.55, () => { $('#titel').classList.add('aan'); G.speel('dreun'); G.speel('toeter', .15); w.schok = .8; boten.forEach(b => b.man.forEach(m => m.doe('juich'))); for (const x of [-7, 0, 7]) w.feest(x, 5, 2, 60); });
  }
  const q = zacht(T / 2), z = zacht((T - 4.2) / 1.2); if (w.cam.aspect < .75) cam(V3(lerp(-3, 0, q), lerp(7, 15, q), lerp(28, 34, q) - z * 2), V3(0, 2.4, -1), .5625, 32.5); else cam(V3(lerp(-7, 0, q), lerp(2.2, 5.2, q), lerp(24, 30, q) - z * 2), V3(0, lerp(3.6, 3, q), 0)); if (t > EIND) klaar();
}
$('#sla').onclick = klaar;
globalThis.RONDE = { doek: $('#doek'), heel: true, lagen: '.ploeg,#titel', klaar: false, begin: start, scherm: () => ({ beeld: true, film: 1, kop: 'Piratenruzie', sub: '' }), doe() { } };
function maat() { const r = $('#veld').getBoundingClientRect(); if (r.width < 4 || r.height < 4) return; w.pr = Math.min(devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(4.2e6 / (r.width * r.height)))); w.maat(r.width | 0, r.height | 0); }
new ResizeObserver(maat).observe($('#veld')); maat(); let v = performance.now(); function lus(n) { const dt = klem((n - v) / 1000, 0, .05); v = n; stap(dt); w.teken(dt); requestAnimationFrame(lus); }
B.classList.remove('laadt'); requestAnimationFrame(lus);
if (parent === self) start();      // los geopend: meteen kijken
