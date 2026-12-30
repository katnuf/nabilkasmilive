// De katten van oma. kat({...}) bouwt er één; leeft() laat hem ademen, knipperen, met zijn staart zwaaien en meekijken met het spel.
import * as T from './three.js?v=44';
import { V3, lerp, klem, verf, licht, mesh, sliert, smelt } from './kern.js?v=44';
const bol = (r, a = 30, b = 22) => new T.SphereGeometry(r, a, b);
function kneed(g, f) { const p = g.attributes.position, v = V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
/* houding: 'zit', 'lig' (als een broodje) of 'slaap' (opgerold). buik en pootjes krijgen de tweede kleur. */
export function kat({ vacht = '#ee9a4b', buik = '#fff3e2', streep = null, iris = '#7fb04f', houding = 'zit', w = 0, hang = false }) {
  const g = new T.Group(), A = verf(vacht, { ruw: .85, rand: .9, envMapIntensity: .35 }), B = verf(buik, { ruw: .85, rand: .7, envMapIntensity: .3 }), S = streep && verf(streep, { ruw: .85, rand: .6, envMapIntensity: .3 }), roze = verf('#ef8f98', { ruw: .6, rand: .5 }), zw = verf('#2b1a18', { ruw: .3, rand: .3 }), slaapt = houding === 'slaap';
  const lijf = new T.Group(); g.add(lijf); let staart = new T.Group(), kopY, kopZ;
  if (houding === 'zit') {
    mesh(kneed(bol(.42), v => { const h = (v.y + .42) / .84; v.x *= 1.06 - .36 * h; v.z *= .95 - .3 * h; v.y = v.y * 1.18 + .47; }), A, lijf); mesh(kneed(bol(.27), v => { v.y = v.y * 1.35 + .44; v.z = v.z * .62 + .19; v.x *= .82; }), B, lijf, 0, 0, 0, false);
    for (const k of [-1, 1]) { mesh(kneed(bol(.2), v => { v.x *= .8; v.y = v.y * .9 + .19; v.z *= 1.15; }), A, lijf, k * .29, 0, .06); mesh(new T.CapsuleGeometry(.082, .3, 6, 16), A, lijf, k * .12, .3, .3); mesh(kneed(bol(.1), v => { v.y *= .75; v.z *= 1.25; }), B, lijf, k * .125, .075, .36); mesh(kneed(bol(.095), v => { v.y *= .75; v.z *= 1.3; }), B, lijf, k * .31, .07, .27); }
    staart.position.set(.3, .1, -.12); mesh(sliert([[0, 0, 0, .085], [.24, .02, .12, .085], [.4, .2, .16, .08], [.36, .46, .12, .07], [.46, .62, .1, .045]], 30, 14), A, staart); mesh(bol(.055), B, staart, .465, .63, .1); kopY = 1.14; kopZ = .12;
  } else {
    mesh(kneed(bol(.5), v => { v.x *= 1.24; v.y = v.y * (v.y < 0 ? .5 : .82) + .25; v.z *= .86; }), A, lijf); if (!slaapt) { for (const k of [-1, 1]) mesh(kneed(bol(.105), v => { v.y *= .75; v.z *= 1.35; }), B, lijf, -.24 + k * .125, .08, .43); mesh(kneed(bol(.22), v => { v.z *= .5; }), B, lijf, -.24, .27, .32, false); }
    if (S) for (let i = 0; i < 4; i++) mesh(sliert([[0, .04, .36, .012], [0, .3, .33, .035], [0, .47, .1, .04], [0, .42, -.2, .012]].map(q => [.02 + i * .16 + q[0], q[1] - i * i * .018, q[2] * (1 - i * .1), q[3]]), 20, 8), S, lijf, 0, .2, 0, false);
    if (hang) { staart.position.set(.52, .2, .3); mesh(sliert([[0, 0, -.05, .085], [.12, -.02, .16, .085], [.16, -.26, .24, .08], [.13, -.58, .22, .07], [.24, -.76, .22, .045]], 30, 14), A, staart); mesh(bol(.055), B, staart, .245, -.77, .22); }
    else { staart.position.set(.5, .12, .1); mesh(sliert(slaapt ? [[.05, 0, -.1, .09], [.06, -.03, .26, .095], [-.28, -.05, .42, .09], [-.6, -.05, .4, .075], [-.76, -.04, .32, .045]] : [[0, 0, -.1, .085], [.22, 0, .08, .085], [.2, -.02, .34, .08], [-.06, -.04, .42, .05]], 30, 14), A, staart); if (slaapt) mesh(bol(.052), B, staart, -.77, -.04, .315); }
    kopY = slaapt ? .34 : .62; kopZ = slaapt ? .3 : .24;
  }
  lijf.add(staart);
  // kop: rond en breed, met bolle wangetjes en grote ogen
  const K = new T.Group(); K.position.set(houding === 'zit' ? 0 : -.3, kopY, kopZ); if (slaapt) K.rotation.set(.1, -.1, .22); g.add(K); mesh(kneed(bol(.36), v => { v.x *= 1.14 + .1 * Math.exp(-(((v.y + .1) / .14) ** 2)); v.y *= .88; v.z *= .9; }), A, K); for (const k of [-1, 1]) mesh(kneed(bol(.125), v => { v.y *= .82; }), B, K, k * .085, -.115, .27, false); mesh(kneed(bol(.08), v => { v.y *= .7; }), B, K, 0, -.2, .25, false);
  const oren = [-1, 1].map(k => { const o = new T.Group(); o.position.set(k * .235, .235, -.01); o.rotation.set(-.05, k * .25, k * -.36); K.add(o); const oor = (r, h) => kneed(new T.ConeGeometry(r, h, 26, 8), v => { const u = (v.y + h / 2) / h; v.x *= 1 + .35 * u * (1 - u) * 2; v.z *= .55; if (u > .9) v.y -= .02; }); mesh(oor(.15, .3), A, o, 0, .09, 0); mesh(oor(.095, .2), roze, o, 0, .075, .045, false); return o; });
  mesh(kneed(bol(.036), v => { v.x *= 1.25; v.y *= .8; }), roze, K, 0, -.05, .375, false); for (const k of [-1, 1]) mesh(sliert([[0, -.075, .385, .008], [k * .035, -.112, .385, .009], [k * .085, -.095, .372, .006]], 12, 6), zw, K, 0, 0, 0, false);
  const ogen = [-1, 1].map(k => { const o = new T.Group(); o.position.set(k * .162, .035, .268); o.rotation.y = k * .3; K.add(o); if (slaapt) { mesh(sliert([[-.07, .01, .04, .007], [0, -.03, .056, .013], [.07, .01, .04, .007]], 14, 8), zw, o, 0, 0, 0, false); return o; } mesh(kneed(bol(.088), v => { v.y *= 1.12; v.z *= .62; }), licht(iris), o, 0, 0, 0, false); mesh(kneed(bol(.072), v => { v.y *= 1.14; v.z *= .62; }), licht('#1c1012'), o, 0, 0, .016, false); mesh(bol(.024, 12, 10), licht('#ffffff', 1.1), o, .026, .035, .055, false); mesh(bol(.012, 10, 8), licht('#ffffff'), o, -.024, -.03, .056, false); return o; });
  const snorH = verf('#fffaf0', { ruw: .5, rand: 0 }); for (const k of [-1, 1]) for (const q of [-1, 0, 1]) mesh(sliert([[k * .16, -.11 + q * .025, .32, .0065], [k * .34, -.1 + q * .06, .3, .005], [k * .5, -.12 + q * .1, .24, .002]], 10, 5), snorH, K, 0, 0, 0, false);
  if (S) { for (const x of [-.075, 0, .075]) mesh(sliert([[x, .3, .12, .01], [x * .9, .245, .235, .024], [x * .8, .16, .295, .008]], 12, 8), S, K, 0, 0, 0, false); for (const k of [-1, 1]) for (const q of [0, 1]) mesh(sliert([[k * .41, -.02 - q * .085, .06, .008], [k * .375, -.03 - q * .085, .17, .02], [k * .3, -.035 - q * .07, .25, .006]], 10, 8), S, K, 0, 0, 0, false); }
  smelt(g);
  const basis = K.rotation.clone(), y0 = K.position.y; let kx = 0, sch = 0;
  /* kijk = -1 (links) tot 1 (rechts) als er iets te zien is, anders null. schrik = 0 tot 1. */
  return { g, kop: K, leeft(t, kijk = null, schrik = 0) {
    const a = t + w * 7.3, ad = Math.sin(a * (slaapt ? 1.3 : 1.9)); lijf.scale.set(1 + ad * .008, 1 + ad * (slaapt ? .028 : .014), 1 + ad * .008); staart.rotation[hang ? 'z' : 'y'] = Math.sin(a * (hang ? 1.5 : 1.2)) * (slaapt ? .03 : hang ? .2 : .26); if (slaapt) { K.position.y = y0 + ad * .009; return; }
    kx = lerp(kx, kijk === null ? Math.sin(a * .37) * .55 * klem(Math.sin(a * .21) * 3, -1, 1) : kijk * .7, .06); sch = lerp(sch, schrik, .3); K.rotation.set(basis.x + (kijk === null ? Math.sin(a * .5) * .06 : -.02), kx, Math.sin(a * .45) * .09 * (1 - sch)); K.position.y = y0 + ad * .008 + sch * .06; ogen.forEach(o => { o.scale.set(1 + sch * .16, (a % 4.3) < .13 && !sch ? .08 : 1 + sch * .16, 1); }); const tr = (a % 5.7) < .22 ? Math.sin(a * 60) * .16 : 0; oren.forEach((o, i) => { o.rotation.z = (i ? -1 : 1) * (.36 + sch * .3) + (i ? tr : 0); });
  } };
}
/* de vier katten van oma */
export const KATTEN = { rooie: { vacht: '#ee9a4b', streep: '#cf7429', iris: '#8cbf5a' }, poes: { vacht: '#4a4348', buik: '#fff6ea', iris: '#f0c24a' }, muis: { vacht: '#a9a6ad', streep: '#7d7a84', iris: '#6fb3c9' }, wolk: { vacht: '#f6e7d0', buik: '#fffaf0', iris: '#6fb3c9' } };
