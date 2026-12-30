// Twee parcoursen die even moeilijk zijn. Geen 3D hier: alleen rekenwerk, zodat het los te testen is.
// Een parcours bestaat uit blokken. In elk blok zitten altijd dezelfde stukken (bocht, slinger, rotsen, eilandje, ...),
// maar elk team krijgt ze in een andere volgorde en soms gespiegeld. Zo helpt afkijken niet en blijft het eerlijk.
export const NIVEAUS = {
  makkelijk: { naam: 'Makkelijk', half: 11.5, gat: 14, rots: 1.8, ton: 0 },
  normaal: { naam: 'Normaal', half: 9.5, gat: 11.6, rots: 2.2, ton: 1 },
  moeilijk: { naam: 'Moeilijk', half: 7.6, gat: 9.4, rots: 2.4, ton: 2 },
};
export const START = 12, UITLOOP = 18;           // meters aanloop voor de start en uitloop na de finish

export function dobbel(zaad) { let a = zaad >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* Een stuk: [lengte, bocht in graden] achter elkaar. dingen: [soort, meter, zijkant (-1 rechts .. 1 links)]. lijn: mooiste route. */
const STUKKEN = {
  recht: { d: [[20, 0]], dingen: [['ton', 11, .4]], lijn: [] },
  bocht: { d: [[4, 0], [26, 62], [4, 0]], dingen: [['ton', 18, -.5]], lijn: [] },
  slinger: { d: [[3, 0], [20, 48], [20, -48], [3, 0]], dingen: [], lijn: [] },
  rotsen: { d: [[40, 0]], dingen: [['rots', 10, .46], ['rots', 29, -.46]], lijn: [[10, -.36], [29, .36]] },
  eiland: { d: [[42, 0]], breed: 1.5, dingen: [['eiland', 21, 0]], lijn: [[21, .62]] },
  draai: { d: [[4, 0], [46, 122], [4, 0]], dingen: [], lijn: [] },
  poort: { d: [[24, 0]], dingen: [['poort', 12, 0]], lijn: [[12, 0]] },
};
const BLOKKEN = [['recht', 'bocht', 'rotsen', 'slinger'], ['draai', 'eiland', 'poort', 'bocht'], ['bocht', 'rotsen', 'draai', 'slinger'], ['poort', 'bocht', 'eiland', 'bocht']];
const lengte = n => STUKKEN[n].d.reduce((s, [l]) => s + l, 0);

/* Hoeveel blokken horen bij deze tijd: een heel goed team haalt net de finish. */
export function aantalBlokken(tijd) { let l = 0, n = 0; while (l < tijd * 4.6) l += BLOKKEN[n++ % 4].reduce((s, k) => s + lengte(k), 0); return Math.max(1, n); }

function schud(a, r) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function leg(volgorde, r, nv) {
  // kies per stuk links of rechts, zodat het parcours vooruit slingert en zichzelf nooit raakt
  const uit = []; let h = 0;
  for (const naam of volgorde) {
    const s = STUKKEN[naam], som = s.d.reduce((q, [, b]) => q + b, 0); let kant = r() < .5 ? 1 : -1;
    if (som && Math.abs(h + kant * som) > 82) kant = -kant; if (som && Math.abs(h + kant * som) > 82) return null;
    if (naam === 'slinger' && Math.abs(h + kant * 48) > 82) kant = -kant;
    h += kant * som; uit.push({ naam, kant });
  }
  const bocht = [], breed = [], dingen = [], lijn = []; for (let i = 0; i < START + 6; i++) { bocht.push(0); breed.push(1); }
  for (const e of uit) {
    const s = STUKKEN[e.naam], n0 = bocht.length, L = lengte(e.naam); e.van = n0; e.tot = n0 + L;
    for (const [l, b] of s.d) for (let i = 0; i < l; i++) bocht.push(b * e.kant / l * Math.PI / 180);
    for (let i = 0; i < L; i++) breed.push(1 + ((s.breed || 1) - 1) * Math.sin(Math.PI * i / L) ** .7);
    s.dingen.forEach(([soort, m, z]) => dingen.push({ soort, i: n0 + m, z: z * e.kant })); s.lijn.forEach(([m, z]) => lijn.push([n0 + m, z * e.kant]));
  }
  const eind = bocht.length; for (let i = 0; i < UITLOOP; i++) { bocht.push(0); breed.push(1); }
  const N = bocht.length, zacht = (a, w) => a.map((_, i) => { let q = 0, c = 0; for (let k = -w; k <= w; k++) if (i + k >= 0 && i + k < N) { q += a[i + k]; c++; } return q / c; });
  const kr = zacht(bocht, 4), P = { N, start: START, eind, meters: eind - START, stukken: uit, x: [0], z: [0], h: [0], half: zacht(breed, 3).map(b => b * nv.half), k: kr, dingen: [], lijn: [] };
  for (let i = 1; i < N; i++) { const a = P.h[i - 1] + kr[i - 1]; P.h.push(a); P.x.push(P.x[i - 1] + Math.cos(a)); P.z.push(P.z[i - 1] - Math.sin(a)); }
  const ruim = nv.half * 2 + 17; for (let i = 0; i < N; i += 3) for (let j = i + 60; j < N; j += 3) if (Math.hypot(P.x[i] - P.x[j], P.z[i] - P.z[j]) < ruim) return null;
  const zet = (soort, i, z, r) => { const q = plek(P, i, z); P.dingen.push({ soort, x: q.x, z: q.z, r, i, nr: P.dingen.length }); };
  let tonnen = 0;
  for (const d of dingen) {
    const b = P.half[d.i];
    if (d.soort === 'rots') zet('rots', d.i, d.z * b, nv.rots);
    else if (d.soort === 'eiland') zet('eiland', d.i, 0, nv.half * .42);
    else if (d.soort === 'poort') for (const k of [1, -1]) { zet('rots', d.i, k * (nv.gat / 2 + 2.3), 2.3); if (b > nv.gat / 2 + 4.4) zet('rots', d.i + k * 1.5, k * (nv.gat / 2 + 5.4), 1.9); }
    else if (nv.ton === 2 || (nv.ton === 1 && tonnen++ % 2 === 0)) zet('ton', d.i, d.z * b, .75);
  }
  // mooiste route, voor de computer en als bewijs dat het parcours uit te varen is
  const ruw = P.half.map((b, i) => b * lijn.reduce((s, [m, z]) => s + z * Math.max(0, 1 - Math.max(0, Math.abs(i - m) - 4) / 13), 0));
  P.lijn = zacht(ruw, 4); P.decor = []; // eilandjes ernaast, voor de sier (wel botsbaar)
  for (let i = 8, k = r() < .5 ? 1 : -1; i < N; i += 17, k = -k) {
    const soort = r() < .5 ? 'A' : 'B', s = .75 + r() * .5, rr = (soort === 'A' ? 4.9 : 4.1) * s, q = plek(P, i, k * (P.half[i] + rr + 6 + r() * 12)); let vrij = P.decor.every(d => Math.hypot(d.x - q.x, d.z - q.z) > d.r + rr + 9);
    for (let j = 0; vrij && j < N; j += 2) if (Math.hypot(P.x[j] - q.x, P.z[j] - q.z) < P.half[j] + rr + 4.5) vrij = false;
    if (vrij) P.decor.push({ soort: 'land', model: 'eiland' + soort, s, r: rr, x: q.x, z: q.z, i, draai: r() * 6.28 });
  }
  return P;
}
/* punt op het parcours: i meter ver, z meter naar links van het midden */
export function plek(P, i, z = 0) { i = Math.min(P.N - 1, Math.max(0, i)); const a = Math.floor(i), b = Math.min(P.N - 1, a + 1), t = i - a, h = P.h[a] + (P.h[b] - P.h[a]) * t; return { x: P.x[a] + (P.x[b] - P.x[a]) * t - Math.sin(h) * z, z: P.z[a] + (P.z[b] - P.z[a]) * t - Math.cos(h) * z, h }; }

/* Twee parcoursen: zelfde stukken per blok, andere volgorde. */
export function tweeParcoursen(tijd, niveau, zaad) {
  const nv = NIVEAUS[niveau] || NIVEAUS.normaal, r = dobbel(zaad), n = aantalBlokken(tijd);
  let pogingen = 0; const maak = () => { for (;;) { if (pogingen++ > 20000) throw Error('geen parcours gevonden'); const v = []; for (let b = 0; b < n; b++) v.push(...schud(BLOKKEN[b % 4], r)); const p = leg(v, r, nv); if (p) return p; } };
  const code = p => p.stukken.map(s => s.naam + (s.kant > 0 ? 'L' : 'R')); const a = maak(), ca = code(a); let b, best = null, bs = 9;
  for (let k = 0; k < 40; k++) { b = maak(); const cb = code(b), gelijk = cb.filter((c, i) => c === ca[i]).length / cb.length + (cb[0] === ca[0] ? .5 : 0); if (gelijk < bs) { bs = gelijk; best = b; } if (bs < .13) break; }
  return [a, best];
}
