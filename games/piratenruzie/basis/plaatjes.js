// Portretten van de vier piraten (p0 t/m p3), de twee teamsnorren (s0, s1) en de kokosnoot (noot) als plaatje voor in de schermen.
// Gebruik: const P = plaatjes(w) meteen nadat de Wereld en w.omgeving() klaar zijn, en daarna pas w.maat(breedte, hoogte).
import * as T from './three.js?v=44';
import { deel, info } from './wereld.js?v=44';
import { Piraat } from './boot.js?v=44';
export function plaatjes(w) {
  const sc = new T.Scene(), c = new T.PerspectiveCamera(24, 1, .1, 50), uit = {}, z = new T.DirectionalLight('#fff2d6', 2.6); z.position.set(4, 5, 5); sc.add(z, new T.HemisphereLight('#d5ecff', '#e8b98a', 1.9)); sc.environment = w.scene.environment;
  w.r.setPixelRatio(1); w.r.setSize(300, 300, false); w.r.setClearColor('#000', 0); const klik = () => { w.r.render(sc, c); return w.r.domElement.toDataURL('image/png'); };
  for (let i = 0; i < 4; i++) { const p = new Piraat(i); p.update(1); p.doe('rust'); sc.add(p.g); const h = info(`p${i}_info`).hz; p.g.rotation.y = -Math.PI / 2 + (i < 2 ? .42 : -.42); c.position.set(0, h + .25, 7.2); c.lookAt(0, h + .12, 0); uit['p' + i] = klik(); sc.remove(p.g); }
  const n = deel('noot', sc); n.rotation.y = -Math.PI / 2 + .3; c.position.set(0, .1, 2.45); c.lookAt(0, .02, 0); uit.noot = klik(); sc.remove(n);
  for (const i of [0, 2]) { const g = new T.Group(); for (const k of ['snorL', 'snorR']) deel(`p${i}_${k}`, g).position.set(0, 0, 0); g.rotation.y = -Math.PI / 2; g.position.y = i ? .18 : -.14; sc.add(g); c.position.set(0, 0, i ? 5.4 : 6.6); c.lookAt(0, 0, 0); uit['s' + i / 2] = klik(); sc.remove(g); }
  w.r.setClearColor('#000', 1); dispatchEvent(new CustomEvent('piratenruzie:plaatjes', { detail: uit })); return uit;
}
