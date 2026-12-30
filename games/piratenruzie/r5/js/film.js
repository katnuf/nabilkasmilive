// De beginanimatie: een piraat staat te glimmen in de mast en wordt weggespoeld door een golf.
import { V3, deel, golf, tijd, klem, lerp, zacht, uitrol, rnd } from '../../basis/wereld.js?v=39';
import { speel, muziek } from '../../basis/geluid.js?v=39';
import { extra } from './geluid-extra.js?v=39';

export function maakFilm({ w, boten, gloed, golfslag, camera, pop, titel, spoel, klaar }) {
  const boot = boten[0], held = boot.man[0], maat = boot.man[1], G = gloed[0], vis = deel('vis', null); vis.scale.setScalar(.95);
  const smal = () => w.cam.aspect < 1;
  let t = -1, rij = [], start = 0;
  const kop = () => held.g.getWorldPosition(V3()), nest = () => { const p = kop(); return [p.x, p.y + 1.15, p.z]; };
  const GOLF = 1, SLAG = 1.75, ZEE = 2.65;       // golf komt op, golf slaat over het schip, hij drijft
  const plek = V3(1.4, 0, 6.2);

  const PLAN = [ // samen ruim 4 tellen
    [0, () => { muziek('film'); extra('aura', .9); camera.zet(() => { const u = zacht(t / GOLF); return { op: nest(), uit: [lerp(.6, .1, u), lerp(-.24, -.16, u), 1], b: 4.1, h: lerp(5, 4.4, u) }; }, 60, true); maat.doe('kijk'); held.doe('stoer'); G.flits(.7); }],
    [.25, () => { held.doe('twirl'); pop('+1000 aura', smal() ? 50 : 74, smal() ? 26 : 40); speel('ting'); G.flits(1); G.sterren(0, 26); G.glans(0, 1.6, 2.6, .85); }],
    [GOLF, () => { speel('golf'); speel('dreun'); maat.doe('schrik'); camera.zet(() => ({ op: [0, 5.8, 1], uit: [.22, .1, 1], b: 13, h: 16 }), 60, true); w.schok = .35; }],
    [SLAG - .4, () => { held.doe('schrik'); G.doel = 0; }],
    [SLAG, () => { speel('golf'); w.schok = .9; }],
    [ZEE - .5, () => { spoel(); speel('plons'); }],
    [ZEE, () => { // rust: hij drijft, met een vis op zijn hoofd
      golfslag.weg(); boot.in.remove(held.g); w.scene.add(held.g); held.g.scale.setScalar(1.02); held.doe('drijf'); G.doel = G.niv = 0; maat.doe('bah'); held.kop.add(vis); vis.position.set(-.05, 1.12, 0); vis.rotation.set(0, .5, 0);
      camera.zet(() => ({ op: [plek.x, 1.5, plek.z], uit: [-.25, .3, 1], b: 5.6, h: 6.6, vak: [0, 1, .16, 1] }), 60, true); w.plons(plek.x, plek.z, 1.4); titel(true); speel('toeter');
    }],
    [ZEE + .3, () => { pop('-10.000 aura', 50, 84, 'mis'); extra('prrt'); const p = kop(); for (let i = 0; i < 9; i++) w.deeltje('rook', { x: p.x + rnd(-.3, .3), y: p.y + 2.2, z: p.z, vy: rnd(1, 2.4), vx: rnd(-.6, .6), g: -.4, r: rnd(.08, .2), groei: .4, l: rnd(.6, 1.1), c: '#d9e4ee' }); }],
    [ZEE + 1.65, () => stop(true)],
  ];
  function begin() {
    tijd.nu += .001; t = 0; start = tijd.nu; rij = PLAN.slice(); boten.forEach(b => { b.heel(); b.toonNoten(5); }); boten[1].g.visible = false; boot.x = 0; boot.draai = -.1; boot.d.vlag.visible = false;
    held.vrij = { fase: 'film', t: 0 };      // zo zet de boot hem niet terug op het dek; heel() ruimt dit weer op
    held.g.position.set(boot.i.mx, 6.5, -.12); held.g.rotation.y = -1.25; gloed.forEach(g => g.leeg()); G.solo = 0; G.doel = 1; G.niv = .75; golfslag.weg(); w.stemming(.35);
  }
  function stop(af) {
    if (t < 0) return; t = -1; rij = []; golfslag.weg(); vis.removeFromParent(); held.kijkY = 0; titel(false); boten.forEach(b => { b.heel(); b.toonNoten(0); }); gloed.forEach(g => g.leeg()); w.stemming(0); klaar(af);
  }
  function update(dt) {
    if (t < 0) return; t = tijd.nu - start; while (rij.length && t >= rij[0][0]) { rij.shift()[1](); if (t < 0) return; }
    if (t > GOLF - .1 && t < ZEE) { // de golf groeit achter hem en slaat dan over het schip
      const u = zacht((t - GOLF + .1) / .85), v = klem((t - SLAG) / .95); golfslag.zet(lerp(-34, -13.5, u) + (v ? 30 * v * v + 5 * v : 0), lerp(.05, 1, uitrol((t - GOLF + .1) / .8)));
      boot.rolx = -.12 * zacht((t - GOLF - .2) / .6) * (1 - v); if (v > .22) boot.hel = .3; held.kijkY = -1.5 * zacht((t - GOLF - .15) / .2) * (1 - zacht((t - SLAG + .35) / .15));
      if (v > .16) { const q = (v - .16) / .84; held.g.position.set(boot.i.mx + q * 2.4, 6.5 + 2.6 * Math.sin(q * 3), -.12 + q * 17); held.g.rotation.z += dt * 10; held.g.rotation.x += dt * 4; }
    } else boot.rolx = 0;
    if (t >= ZEE) { boot.hel = 0; const q = t - ZEE; held.g.position.set(plek.x, golf(plek.x, plek.z) - 1.75 + 1.1 * uitrol(q * 2.4) + .06 * Math.sin(q * 4), plek.z); held.g.rotation.set(.1 * Math.sin(q * 2.1), -1.35, .08 * Math.sin(q * 1.7)); vis.rotation.z = .35 * Math.sin(q * 11) * Math.max(0, Math.sin(q * 2.2)); }
  }
  return { begin, stop, update, bezig: () => t >= 0 };
}
