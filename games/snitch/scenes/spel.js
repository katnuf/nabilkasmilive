// De scènes van het echte spel. Alles volgt uit v = spel.beeld() van regels.js: elke speler kan elke rol zijn.
import * as T from '../basis/three.js?v=42';
import { Ronde } from '../basis/ronde.js?v=42';
import { Hol, Straat, Lineup, lucht, kegel, plas, auto } from '../basis/decors.js?v=42';
import { V3, geo, deel, verf, matVerf, lerp, klem, stuk, zacht, veer, uitrol, rnd, kies, tijd } from '../basis/kern.js?v=42';
import { Figuur, CREW, ROLLEN } from '../basis/figuur.js?v=42';
import { Zzz, Schermlicht } from './nacht.js?v=42';
/* hoe lang de zoekactie op de laptop duurt, zie ZOEK in regels.js */
const zoekUit = n => n * .09 + 4.48;
export const uiterlijk = (id, kleur) => ({ ...CREW[(id - 1) % 12], ...(id > 12 ? { hoed: undefined, snor: ['krul', 'walrus', 'borstel', 'logo'][id % 4] } : {}), ...(kleur ? { kleur } : {}) });
const vrij = v => v.spelers.filter(p => p.staat === 'vrij');
const ring = (g, kleur) => { const m = new T.Mesh(new T.RingGeometry(.72, .92, 40), new T.MeshBasicMaterial({ color: kleur, transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .06; m.renderOrder = 6; g.add(m); return m; };
const straallicht = (g, kl, kr, van, naar, hoek = .5) => { const l = new T.SpotLight(kl, kr, 30, hoek, .6, 1.1); l.position.set(...van); l.target.position.set(...naar); g.add(l, l.target); return l; };
export const zon = (g, kl, kr, van, vak = 8) => { const z = new T.DirectionalLight(kl, kr); z.position.set(...van); z.castShadow = true; z.shadow.mapSize.set(2048, 2048); Object.assign(z.shadow.camera, { left: -vak, right: vak, top: vak, bottom: -vak, near: 1, far: 50 }); z.shadow.bias = -.0004; z.shadow.normalBias = .035; z.shadow.radius = 4; g.add(z, z.target); return z; };
/* stralen zoals achter het logo */
export function stralen(g, z, a = '#1a3475', b = '#12265a') { const m = new T.Mesh(new T.PlaneGeometry(60, 34), new T.ShaderMaterial({ depthWrite: false, uniforms: { t: { value: 0 }, a: { value: new T.Color(a) }, b: { value: new T.Color(b) } }, vertexShader: 'varying vec2 u; void main(){ u=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float t; uniform vec3 a,b; void main(){ float q=atan(u.y-1.,u.x)/6.2832*18.+t*.12; float s=smoothstep(.48,.5,abs(fract(q)-.5)*2.); s=step(.5,fract(q)); gl_FragColor=vec4(mix(a,b,s)*(1.15-.02*length(u)),1.); }' })); m.position.set(0, 3, z); g.add(m); return m; }

/* ---------- 1. de schuilplaats: lobby, rollen, nacht, verhoor, stemmen, uitslag ---------- */
export class Kamer extends Ronde {
  maak() {
    this.plek = new Hol(this.p); this.m = new Map(); this.z = new Zzz(this.g, 16); this.licht = new Schermlicht(this.g, 4); this.ringen = Array.from({ length: 4 }, () => ring(this.g, '#ff3b2c')); this.praten = new Set(); this.blik = {};
  }
  bijStart() { this.plek.n = this.plek.nacht = this.v?.fase === 'nacht' && !this.v.inslaap ? 1 : 0; this.m.forEach(q => { q.vers = 1; q.t0 = 0; }); }
  /* zorg dat er voor elke speler een figuur staat */
  toon(v, s, soort) {
    const nieuw = v.fase + (v.stap || '') + v.seq; if (nieuw !== this.sl) { this.sl = nieuw; this.t1 = this.t; this.mix = {}; } this.v = v; this.s = s;
    const L = vrij(v), pl = this.plek.plekken(Math.max(1, L.length)); this.L = L;
    for (const [id, q] of this.m) if (!v.spelers.some(p => p.id === id && p.kleur === q.kleur)) { q.f.g.removeFromParent(); this.f.splice(this.f.indexOf(q.f), 1); this.m.delete(id); }
    L.forEach((p, i) => { let q = this.m.get(p.id); if (!q) { const f = this.figuur(uiterlijk(p.id, p.kleur), pl[i].x, pl[i].y, pl[i].z, pl[i].r); f.tel = f.draagt('telefoon', 'L'); f.map = f.draagt('map'); f.map.position.set(-.06, -.2, .2); f.laptop = deel('laptop', f.romp); f.laptop.position.set(0, .34, .74); f.laptop.rotation.y = Math.PI; f.laptop.scale.setScalar(1.25); for (const d of [f.tel, f.map, f.laptop]) d.visible = false; q = { f, kleur: p.kleur, t0: this.t, vers: soort !== 'lobby' }; this.m.set(p.id, q); if (soort === 'lobby') this.p.vlieg.wolk(pl[i].x, .8, pl[i].z, 6, .22); } q.pl = pl[i]; });
    this.m.forEach((q, id) => { q.f.g.visible = L.some(p => p.id === id); });
  }
  /* wie doet wat, per moment in het spel */
  stand(p, q) {
    const v = this.v, s = this.s, a = this.t - (this.t1 || 0), id = p.id, f = v.fase, mix = this.mix[id] ||= kies(['rust', 'rust', 'kijkom', 'denk', 'rust', 'rust']), P = this.praten;
    if (f === 'lobby') return P.has(id) ? 'praat' : this.t - q.t0 < 2.2 ? 'juich' : mix;
    if (f === 'rol') return v.klaar.includes(id) ? (P.has(id) ? 'praat' : 'kijkom') : a < .5 ? 'rust' : 'kaart';
    if (f === 'nacht') { if (v.inslaap) return a < 1.9 ? 'geeuw' : 'slaap'; if (!v.wakker?.includes(id)) return 'slaap'; if (a < 1.3) return 'kijkom'; return v.stap === 'snitch' ? 'bel' : v.stap === 'recherche' ? (v.check ? (this.t - (this.tc ||= this.t) < zoekUit(v.spelers.find(p => p.id === v.check.doel)?.naam.length || 5) ? 'typ' : v.check.snitch ? 'schrik' : 'denk') : 'typ') : v.red ? 'sst' : 'kaart'; }
    if (f === 'ochtend') return v.ochtend.wie || v.ochtend.gered || s.o === 0 ? (a < 2.1 ? 'geeuw' : 'kijkom') : 'juich';
    if (f === 'uitslag') { const st = v.uitslag.stemmen.slice(0, s.n), mijn = st.find(x => x[0] === id), top = s.klaar ? v.uitslag.top : null; if (top?.includes(id)) return top.length > 1 ? 'kijkom' : 'schrik'; if (top && top.length === 1) return 'wijs'; if (st.length && st[st.length - 1][1] === id) return 'schrik'; return mijn ? 'wijs' : 'rust'; }
    if (f === 'herstem' && v.kandidaten.includes(id)) return P.has(id) ? 'praat' : 'kijkom';
    if (P.has(id)) return (this.fel ||= {})[id] ? 'wijs' : 'praat'; return mix;
  }
  loop(dt, t) {
    const v = this.v; if (!v) return; const f = v.fase; this.plek.nacht = f === 'nacht' ? (v.inslaap && t - (this.t1 || 0) < 1.6 ? 0 : 1) : 0; if (f !== 'nacht' || !v.check) this.tc = 0; if (f === 'einde') return;
    const pos = id => this.m.get(id)?.f.g.position, wakker = [], slaap = []; const sprekers = [...this.praten].filter(i => pos(i)); if ((this.wissel = (this.wissel || 0) - dt) < 0) { this.wissel = rnd(1.8, 3.4); this.fel = {}; for (const i of sprekers) this.fel[i] = Math.random() < .3; this.mikt = kies(this.L)?.id; if (['lobby', 'verhoor', 'herstem', 'rol'].includes(f)) this.mix[kies(this.L)?.id] = undefined; }
    for (const p of this.L) {
      const q = this.m.get(p.id), F = q.f, w = this.stand(p, q), k = q.vers ? 1 : 1 - Math.exp(-4 * dt), pl = q.pl; q.vers = 0; if (F.wat !== w) F.doe(w); const op = zacht(stuk(t, q.t0, q.t0 + .35)); F.g.scale.setScalar(f === 'lobby' ? .001 + veer(op) : 1);
      F.zet(lerp(F.g.position.x, pl.x, k), lerp(F.g.position.y, pl.y, k), lerp(F.g.position.z, pl.z, k), lerp(F.g.rotation.y, pl.r, k));
      F.tel.visible = w === 'bel'; F.map.visible = w === 'kaart'; F.laptop.visible = f === 'nacht' && v.stap === 'recherche' && !!v.wakker?.includes(p.id) && w !== 'kijkom'; if (f === 'nacht' && !v.inslaap) (v.wakker?.includes(p.id) ? wakker : slaap).push(F); else if (f === 'nacht' && w === 'slaap') slaap.push(F);
      // waar kijkt hij heen: naar wie praat, naar het doelwit, of gewoon rond
      let doel = null; if (f === 'uitslag') { const st = v.uitslag.stemmen.slice(0, this.s.n), mijn = st.find(x => x[0] === p.id); doel = this.s.klaar && v.uitslag.top.length === 1 ? v.uitslag.top[0] : mijn ? mijn[1] : st.length ? st[st.length - 1][1] : null; } else if (['verhoor', 'herstem', 'lobby'].includes(f)) doel = w === 'wijs' ? this.mikt : sprekers.find(i => i !== p.id) ?? null;
      const D = doel && doel !== p.id && pos(doel); if (D && w !== 'kijkom') { const h = klem(Math.atan2(D.x - F.g.position.x, D.z - F.g.position.z + 2.2) - F.g.rotation.y, -1.2, 1.2); F.kijk = w === 'wijs' ? null : [h, 0]; F.doelhoek = klem(h, -1, 1); } else F.kijk = null;
    }
    this.z.update(slaap); const uit = v.check && this.tc && t - this.tc > zoekUit(v.spelers.find(p => p.id === v.check.doel)?.naam.length || 5); this.licht.update(wakker, v.stap === 'recherche' ? (uit ? (v.check.snitch ? '#2bff88' : '#ff3040') : '#7dffc4') : v.stap === 'advocaat' ? '#ffd890' : '#8fd4ff', lerp(1, uit ? .9 : .45, this.op || 0));
    // ringen op de grond: rood voor een doelwit of kandidaat, blauw voor wie verdedigd wordt
    const R = f === 'nacht' ? [...new Set([v.doel, ...(v.stap === 'snitch' ? Object.values(v.keus || {}) : [])].filter(Boolean))].map(i => [i, '#ff3b2c']).concat(v.red && v.stap === 'advocaat' ? [[v.red, '#4a8dff']] : []) : f === 'herstem' ? v.kandidaten.map(i => [i, '#ff5e14']) : f === 'uitslag' && this.s.klaar ? v.uitslag.top.map(i => [i, '#ff3b2c']) : [];
    this.ringen.forEach((r, i) => { const d = R[i], P = d && pos(d[0]); r.material.opacity = lerp(r.material.opacity, P ? .95 : 0, .15); if (P) { r.material.color.set(d[1]); r.position.set(P.x, P.y + .05, P.z); r.scale.setScalar(1 + .07 * Math.sin(tijd.nu * 6)); } });
    if (this.p.licht) return this.kijkMee(dt, t, pos, sprekers);
    const sw = Math.sin(tijd.nu * .14), top = f === 'uitslag' && this.s.klaar && v.uitslag.top.length === 1 && pos(v.uitslag.top[0]), z = this.zoom = lerp(this.zoom || 0, top ? 1 : 0, 1 - Math.exp(-2 * dt)); if (top) this.zx = top.x; const x = (this.zx || 0) * z;
    // de rechercheur en de advocaat van dichtbij, links in beeld. Rechts staat zijn laptop of zijn dossier.
    const w = f === 'nacht' && !v.nep && !v.inslaap && v.stap !== 'snitch' && pos(v.wakker?.[0]), o = this.op = lerp(this.op || 0, w ? 1 : 0, 1 - Math.exp(-3.2 * dt)); if (w) this.wx = [w.x, w.y, w.z]; const [wx, wy, wz] = this.wx || [0, 0, 0], O = zacht(o), van = [sw * 1.3 * (1 - z) + x * .8, lerp(3.7, 3, z), lerp(14.6, 10.5, z)], naar = [sw * .3 * (1 - z) + x, lerp(2.35, 1.9, z), -.6];
    this.camera(0, [[0, van.map((a, i) => lerp(a, [wx + 2.05 + sw * .25, wy + 2.95, wz + 7.7][i], O)), naar.map((a, i) => lerp(a, [wx + 2.05, wy + 2.52, wz][i], O)), 33]]);
  }
  /* op het scherm van een speler staan de camera's niet in het beeld maar eronder. Daarom kijken we hier dichterbij, naar wie er toe doet. */
  kijkMee(dt, t, pos, sprekers) {
    const v = this.v, f = v.fase, n = Math.max(1, this.L.length), w = v.uitslag; let x = 0, y = n > 8 ? 1.95 : 1.55, z = -.9, b = 2 * Math.min(4.9, .72 * n) + 2.7, h = n > 8 ? 5.2 : 4.3;
    const bij = (ids, ruim = 3.4) => { const P = ids.map(pos).filter(Boolean); if (!P.length) return; const xs = P.map(p => p.x), a = Math.min(...xs), c = Math.max(...xs); x = (a + c) / 2; y = Math.max(...P.map(p => p.y)) + (f === 'nacht' ? 1.56 : 1.6); z = P[0].z; b = Math.max(3.4, c - a + ruim); h = f === 'nacht' ? 3.4 : 3.7; };
    if (f === 'nacht' && v.wakker?.length) bij(v.wakker); else if (f === 'uitslag') { if (this.s.klaar && w.top.length) bij(w.top); else if (this.s.n) bij([w.stemmen[this.s.n - 1][1]], 5.6); } else if (f === 'herstem') bij(v.kandidaten, 4.6);
    else if (f === 'verhoor' || f === 'lobby') { if ((this.focT = (this.focT || 0) - dt) < 0) { this.focT = rnd(3.5, 6); this.foc = this.foc || !sprekers.length ? null : kies(sprekers); } if (this.foc && this.praten.has(this.foc)) bij([this.foc], 5.4); }   // steeds even dichter bij wie er praat
    const zonder = f === 'nacht' && !!v.wakker?.length; if (zonder !== this.zonder) { this.zonder = zonder; this.oog = null; this.plek.tafelspul.forEach(m => { m.visible = !zonder; }); }   // wie wakker is, staat niet verstopt achter de tafel
    const D = [x, y, z, b, h], k = this.oog && this.t > .1 ? 1 - Math.exp(-2.6 * dt) : 1; this.oog = D.map((q, i) => lerp(this.oog?.[i] ?? q, q, k)); const [X, Y, Z, B, H_] = this.oog, sw = Math.sin(tijd.nu * .2); this.op = 1; this.kader([X * .75 + sw * .8, Y + 1.5, Z + 14.5], [X, Y, Z], B, H_);
  }
}

/* ---------- 2. de mugshots na de film ---------- */
export class Mugshots extends Ronde {
  maak() { this.plek = new Lineup(this.p); this.m = {}; }
  toon(v, s) { this.v = v; for (const p of v.spelers) if (!this.m[p.id] || this.m[p.id].o.kleur !== p.kleur) { if (this.m[p.id]) this.m[p.id].g.removeFromParent(); const f = this.m[p.id] = this.figuur(uiterlijk(p.id, p.kleur), -2.1, 0, 1, .12); f.hoe = ['boos', 'schrik', 'sip', 'juich', 'kijkom', 'sst', 'rust', 'denk'][p.id % 8]; } if (s.mug !== this.mug) { this.mug = s.mug; this.fl = 1; this.t2 = this.t; } }
  loop(dt) { this.fl = Math.max(0, (this.fl || 0) - dt * 4.5); this.p.eind.uniforms.flits.value = this.fl * this.fl * .9; this.v?.spelers.forEach((p, i) => { const f = this.m[p.id]; if (!f) return; const aan = i === this.mug; if (aan && !f.g.visible) f.vers = 1; f.g.visible = aan; f.doe(f.hoe); }); const a = this.t - (this.t2 || 0); if (this.p.licht && this.p.cam.aspect < 1.5) return this.kader([-1.5, 1.95, 7.7 - a * .5], [-2.1, 1.5, 0], 3.5, 3.6); this.camera(0, [[0, [-1.2, 1.95, 7.7 - a * .5], [-.55, 1.75, 0], 32]]); }
  bijStop() { this.p.eind.uniforms.flits.value = 0; }
}

/* ---------- 3. achter de tralies ---------- */
export class Cel extends Ronde {
  maak() {
    this.breed = .95;
    const g = this.g; { const m = deel('cel_muur', g, matVerf, false); m.position.z = -2.6; m.scale.set(1.75, 1.25, 1); } const vl = new T.Mesh(new T.PlaneGeometry(40, 22), new T.MeshStandardMaterial({ color: '#3d4f8c', roughness: .9 })); vl.rotation.x = -Math.PI / 2; vl.position.z = 6; vl.receiveShadow = true; g.add(vl); const br = deel('brits', g); br.position.set(2.5, 0, -1.6); this.tr = deel('tralies', g); this.tr.position.set(0, 0, 1.75); this.tr.scale.set(1.25, 1.12, 1);
    zon(g, '#dfe9ff', 1.7, [-4, 10, 9]); g.add(new T.HemisphereLight('#9db8ff', '#c98a78', 1)); this.straal = kegel(g, .75, 2.4, 7.4, '#9fc4ff', .34); this.straal.position.set(0, 5, -2.4); this.straal.quaternion.setFromUnitVectors(V3(0, -1, 0), V3(.12, -.78, .62).normalize()); plas(g, .4, .03, .9, 2.4, '#7fb0ff', .5); this.bl = new T.PointLight('#2f7bff', 0, 16, 1.5); this.bl.position.set(-6, 4, 5); this.rd = new T.PointLight('#ff3b2c', 0, 16, 1.5); this.rd.position.set(6, 4, 5); g.add(this.bl, this.rd);
    this.ag = [-1, 1].map(s => this.figuur({ ...ROLLEN.agent, ...(s > 0 ? { snor: 'krul', haar: '#c65a1e', huid: '#8a5230' } : {}) }, 0, 0, 0)); this.wie = null;
  }
  bijStart() { this.slag = 0; this.p.scene.background = new T.Color('#16285c'); }
  toon(v) { this.v = v; const id = v.ochtend.wie, p = v.spelers.find(q => q.id === id); if (id !== this.id || this.kl !== p.kleur) { this.id = id; this.kl = p.kleur; if (this.wie) { this.wie.g.removeFromParent(); this.f.splice(this.f.indexOf(this.wie), 1); } this.wie = this.figuur(uiterlijk(id, p.kleur), -9, 0, .2, 0, 'boei'); this.boei = deel('boeien', this.wie.romp); this.boei.position.set(0, .2, .74); this.boei.scale.setScalar(1.1); } }
  /* d = seconden sinds het begin van de ochtend: 2,6 hij wordt gebracht, 5,48 de deur slaat dicht */
  loop(dt, t) {
    const d = this.d = this.klok(), u = zacht(stuk(d, 2.6, 4.5)), dicht = stuk(d, 5.12, 5.48), W = this.wie; if (!W) return; W.zet(lerp(-7.5, 0, u), .1 * Math.abs(Math.sin(d * 8)) * (u < 1), .75, u < 1 ? .9 : 0); W.doe(d < 5.6 ? 'boei' : d < 6.6 ? 'schrik' : 'stang'); this.boei.visible = d < 5.6;
    this.ag.forEach((a, i) => { const s = i ? 1 : -1, k = zacht(stuk(d, 4.4, 5.1)), x = lerp(W.g.position.x + (i ? 1.5 : -1.5), s * 4.1, k), z = lerp(.7, 2.9, k); a.zet(x, 0, z, u < 1 ? 1.35 : k < 1 ? s * 1.1 : -s * .35); a.tempo = 9; a.doe(u < 1 || k > 0 && k < 1 ? 'ren' : d < 5.5 ? 'rust' : d < 8 ? (i ? 'juich' : 'wijs') : 'kijkom'); a.doelhoek = .8; });
    this.tr.position.y = lerp(9, 0, dicht * dicht); if (dicht >= 1 && !this.slag) { this.slag = 1; if (d < 6.2) { this.p.schok = .75; for (let i = -3; i <= 3; i++) this.p.vlieg.wolk(i * 1.1, .15, 2, 2, .15, '#c9d4f5'); } } const f = Math.sin(tijd.nu * 11) > 0, aan = stuk(d, 2.4, 3) * (1 - stuk(d, 9, 10.5) * .7); this.bl.intensity = f ? 34 * aan : 5 * aan; this.rd.intensity = f ? 5 * aan : 30 * aan;
    this.camera(d, [[2.4, [-2.4, 2.1, 10.4], [-2.2, 1.7, 0], 34], [4.6, [0, 2.1, 10.2], [0, 1.8, 0], 34], [5.4, [0, 2.0, 9.6], [0, 1.8, 0], 34], [9.3, [0, 1.95, 7.4], [0, 1.85, 0], 34], [10.4, [0, 2.3, 12.6], [0, 1.75, 0], 34]]);
  }
}

/* ---------- 4. de rechtbank: drie klappen met de hamer en hij is vrij ---------- */
const SLAG = [2.95, 3.65, 4.41];
export class Rechtbank extends Ronde {
  maak() {
    this.breed = .9;
    const g = this.g; deel('lambris', g, matVerf, false).position.z = -2.6; const s = deel('schild', g); s.position.set(0, 5.05, -2.45); this.b = deel('balie', g); this.b.position.set(0, .5, .9); const vl = new T.Mesh(new T.PlaneGeometry(40, 20), new T.MeshStandardMaterial({ color: '#7a3f2a', roughness: .8 })); vl.rotation.x = -Math.PI / 2; vl.position.z = 6; vl.receiveShadow = true; g.add(vl);
    zon(g, '#fff0d8', 2, [3, 9, 9]); g.add(new T.HemisphereLight('#ffe9cc', '#8a5a7a', 1)); straallicht(g, '#ffd9a0', 24, [0, 8, 4], [0, 3, -2], .5); kegel(g, .3, 2.2, 6, '#ffd9a0', .1).position.set(0, 8, .8); this.r = this.figuur({ ...ROLLEN.advocaat }, 0, 1.15, -.35, 0, 'hamer'); this.h = this.r.draagt('hamer'); const bl = deel('blok', g); bl.position.set(-.78, 1.9, .95); bl.scale.setScalar(.85);
    this.r.extra = (w) => { const d = this.klok(); if (d > 4.75) return; const v = SLAG.find(x => x > d - .02) ?? 9, a = v - d, h = a > .34 ? 1 : a > 0 ? (a / .34) ** .6 : 0; w.hR = [.42, .98 + .72 * h, .62 - .22 * h]; w.pR = [1, -.5, -.3]; w.uR = [0, -.75 + 1.35 * h, .65 + .1 * h, -1, 0, 0]; w.leun = .16 * (1 - h) - .06; w.snel = 34; w.mond = h < .3 ? .9 : .15; };
  }
  bijStart() { this.n = 0; this.feest = 0; this.p.scene.background = new T.Color('#3a1c14'); } toon(v, s) { this.v = v; this.s = s; }
  loop(dt) { const d = this.klok(), v = this.p.vlieg, o = this.o2 = lerp(this.o2 || 0, this.s?.o === 2 && !this.p.licht ? 1 : 0, 1 - Math.exp(-3 * dt)); SLAG.forEach((x, i) => { if (d > x && this.n === i) { this.n = i + 1; if (d < x + .5) { this.p.schok = .35 + i * .12; v.sterren(-.78, 2.05, 1.5, 9, 3.4); v.wolk(-.78, 2, 1.3, 3, .16, '#ffe9c8'); } } }); this.r.doe(d < 4.7 ? 'rust' : 'juich'); this.h.visible = d < 4.75; if (d > 4.62 && !this.feest) { this.feest = 1; if (d < 6) { v.confetti(-3, 2, 1.5, 60); v.confetti(3, 2, 1.5, 60); } } this.camera(d, [[2.5, [1.2, 2.9, 9.4], [0, 2.8, 0], 34], [4.4, [.2, 2.7, 7.2], [-.1, 2.7, 0], 34], [5.2, [0, 2.8, 9], [0, 2.9, 0], 34], [8, [0, 2.8, 8.4], [0, 2.9, 0], 34]].map(([t, a, b, c]) => [t, [a[0], a[1] + o * .4, a[2] + o * 1.6], [b[0], b[1] + o * .85, 0], c])); }   // staan de camera's in beeld, dan zakt de rechter onder de titel
}

/* ---------- 5. steen, papier, schaar: ieder met een reuzenhand boven zijn hoofd ---------- */
const VORM = { steen: 'hand_vuist', papier: 'hand_open', schaar: 'hand_schaar' };
export class Duel extends Ronde {
  maak() { const g = this.g; this.st = stralen(g, -5, '#24458f', '#182f6b'); const vl = new T.Mesh(new T.CylinderGeometry(9, 9.4, .4, 64), new T.MeshStandardMaterial({ color: '#2d4f9e', roughness: .8 })); vl.position.y = -.2; vl.receiveShadow = true; g.add(vl); zon(g, '#fff0dc', 2, [3, 10, 10]); g.add(new T.HemisphereLight('#b3c8ff', '#ff9a6a', 1)); this.w = []; }
  bijStart() { this.p.scene.background = new T.Color('#12265a'); }
  toon(v, s) {
    this.v = v; this.s = s; const k = v.sps.wie.join(); if (k !== this.k) { this.k = k; this.w.forEach(q => { q.f.g.removeFromParent(); q.h.removeFromParent(); this.f.splice(this.f.indexOf(q.f), 1); }); const n = v.sps.wie.length, br = Math.min(3.1, 7.2 / n); this.w = v.sps.wie.map((id, i) => { const p = v.spelers.find(q => q.id === id), x = (i - (n - 1) / 2) * br, f = this.figuur(uiterlijk(id, p.kleur), x, 0, 0, n === 2 ? (i ? -.5 : .5) : -x * .06, 'klop'), h = new T.Group(), d = {}; const mt = verf(); for (const s in VORM) { const m = deel(VORM[s], h, mt); m.position.set(0, .62, 0); m.rotation.set(0, 0, Math.PI); m.scale.setScalar(4.6); m.visible = false; const q = new T.Group(); q.add(m); m.position.set(0, 0, 0); m.rotation.set(0, 0, Math.PI); q.rotation.y = Math.PI / 2 * (s === 'steen' ? .8 : 1); h.add(q); d[s] = m; } this.g.add(h); return { id, f, h, d, x }; }); }
  }
  loop(dt, t) {
    const x = this.v?.sps; if (!x) return; this.st.material.uniforms.t.value = t; const u = x.uit, s = this.s.s || 0, ms = u ? this.nuMs() - u.van : 0;
    this.w.forEach(q => { const koos = x.gekozen.includes(q.id), vorm = u && s > 1 ? u.keus[q.id] : 'steen', verl = u && s > 2 && u.verliezers.includes(q.id) || x.klaar === q.id, wint = u && s > 2 && u.verliezers.length && !verl; for (const k in q.d) q.d[k].visible = (u || koos) && k === vorm; const bob = u && s < 2 ? Math.abs(Math.sin(ms / 800 * Math.PI)) : 0; q.h.position.set(q.x, 3.0 + bob * .75 - (verl ? .3 : 0), .2); q.sch = lerp(q.sch || 0, u || koos ? 1 : 0, .2); q.h.scale.setScalar(.01 + q.sch * (s === 2 ? 1.12 : wint ? 1.1 : verl ? .8 : 1)); q.h.rotation.z = verl ? .5 : .05 * Math.sin(t * 2 + q.x); q.f.doe(verl ? 'sip' : wint ? 'juich' : u && s < 2 ? 'klop' : u ? 'schrik' : koos ? 'kijkom' : 'denk'); });
    if (s !== this.os) { this.os = s; if (s === 2 && ms < 3400) { this.p.schok = .4; this.w.forEach(q => this.p.vlieg.sterren(q.x, 3.6, 1.2, 8, 5)); } } if (this.p.licht) return this.kader([Math.sin(t * .3) * .5, 2.6, 13], [0, 2.35, 0], this.w.length * 2.9 + 1.4, 5.7); this.camera(0, [[0, [Math.sin(t * .3) * .5, 2.6, 13], [0, 2.95, 0], 34]]);
  }
}

/* ---------- 6. weggegumd ---------- */
export class Gum extends Ronde {
  maak() {
    this.breed = 1;
    const g = this.g, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 512; x.fillStyle = '#fff6e4'; x.fillRect(0, 0, 512, 512); x.strokeStyle = '#a9c4ef'; x.lineWidth = 3; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, 512); x.moveTo(0, i * 64); x.lineTo(512, i * 64); x.stroke(); } const tx = new T.CanvasTexture(c); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(12, 7); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
    const m = new T.MeshStandardMaterial({ map: tx, roughness: 1 }); this.muur = new T.Mesh(new T.PlaneGeometry(48, 28), m); this.muur.position.set(0, 10, -1.6); this.muur.receiveShadow = true; g.add(this.muur); const vl = new T.Mesh(new T.PlaneGeometry(48, 28), m); vl.rotation.x = -Math.PI / 2; vl.position.set(0, 0, 12.4); vl.receiveShadow = true; g.add(vl);
    zon(g, '#fff4e4', 1.25, [4, 10, 9]); g.add(new T.HemisphereLight('#ffffff', '#ffe0c0', .95)); this.gum = deel('gum', g); this.gum.scale.setScalar(1.55); this.crew = [];
  }
  bijStart() { this.p.scene.background = new T.Color('#fff6e4'); this.p.eind.uniforms.vig.value = .28; this.klaar = 0; } bijStop() { this.p.eind.uniforms.vig.value = .5; }
  toon(v) {
    this.v = v; const id = v.weg.id, p = v.spelers.find(q => q.id === id), k = id + '/' + v.weg.van; if (k === this.k) return; this.k = k; [this.wie, ...this.crew].forEach(f => { if (f) { f.g.removeFromParent(); this.f.splice(this.f.indexOf(f), 1); } });
    this.wie = this.figuur({ ...uiterlijk(id, p.kleur), los: true }, 0, 0, 0, 0, 'schrik'); this.crew = vrij(v).filter(q => q.id !== id).slice(0, 4).map((q, i) => { const s = i % 2 ? 1 : -1, f = this.figuur(uiterlijk(q.id, q.kleur), s * 12, 0, .1, -s * .3, 'ren'); f.px = s * (2.4 + Math.floor(i / 2) * 1.75); return f; }); this.klaar = 0;
  }
  loop(dt) {
    const v = this.v, W = this.wie; if (!W) return; const d = this.klok(), D = 3.45, q = klem(d / D), N = 6, r = Math.min(N - 1e-4, q * N), i = Math.floor(r), f = r - i, e = .5 - .5 * Math.cos(f * Math.PI), y = lerp(3.05, -.1, q), x = (i % 2 ? 1 - e : e) * 2.7 - 1.35, weg = stuk(d, D, D + .45);
    W.wis(d < .15 ? 999 : y + .1); W.g.visible = q < 1; W.doe(d < .7 ? 'schrik' : 'zwaai'); W.kijk = d > .7 ? [0, .9] : null; this.gum.position.set(lerp(x, 7, zacht(weg)), y + .15 + 2.4 * zacht(weg) + .05 * Math.sin(d * 60) * (q < 1), .95); this.gum.rotation.set(.1, .2 * Math.sin(d * 9), Math.sin(d * 22) * .13); this.gum.visible = weg < 1;
    if (q < 1 && Math.random() < dt * 60) this.p.vlieg.een('feest', { x, y, z: 1, vx: rnd(-2, 2), vy: rnd(0, 2.4), vz: rnd(0, 1.5), g: 9, r: rnd(.05, .12), l: rnd(.7, 1.3), c: kies(['#ff8fa8', '#ffb3c4', '#f4e7cf']) });
    const open = v.weg.snitch !== null && d > 3.6; if (open && !this.klaar) { this.klaar = 1; this.t3 = this.t; if (v.weg.snitch) { for (const s of [-3, 0, 3]) this.p.vlieg.confetti(s, 1.5, 1.4, 50); this.p.vlieg.geld(0, .6, .6, 60, 9, 0); this.p.schok = .35; } }
    this.crew.forEach((c, i) => { const a = stuk(d, 3.9 + i * .18, 5 + i * .18), s = Math.sign(c.px); c.g.visible = a > 0; c.zet(lerp(s * 12, c.px, uitrol(a)), 0, .1, a < 1 ? -s * 1.3 : -s * .35); c.doe(a < 1 ? 'ren' : !open ? 'kijkom' : v.weg.snitch ? (i % 2 ? 'dans' : 'juich') : i % 2 ? 'sip' : 'schrik'); if (a >= 1 && !open) c.kijk = [-s * .7, -.2]; else c.kijk = null; });
    this.camera(d, [[0, [0, 1.9, 9.4], [0, 1.7, 0], 34], [3.4, [0, 1.8, 8.6], [0, 1.55, 0], 34], [5, [0, 2, 11.5], [0, 1.9, 0], 34], [30, [0, 2, 11], [0, 1.9, 0], 34]]);
  }
}

/* ---------- 7. het einde: wie overblijft, danst met de buit voor de bank ---------- */
export class Feest extends Ronde {
  maak() { this.plek = new Straat(this.p); this.w = []; }
  bijStart() { this.plek.open = 1; this.plek.loeit = 0; this.kw = 0; this.eerst = 1; }
  toon(v) { this.v = v; const k = v.seq + v.winnaars.join() + v.winnaar; if (k === this.k) return; this.k = k; this.f.slice().forEach(f => f.g.removeFromParent()); this.f.length = 0; const W = v.winnaars.map(id => v.spelers.find(p => p.id === id)), n = W.length, br = Math.min(1.75, 9.6 / Math.max(1, n)); this.w = W.map((p, i) => { const x = (i - (n - 1) / 2) * br, f = this.figuur(uiterlijk(p.id, p.kleur), x, .16, 1.7 - (i % 2) * .7 * (n > 5), -x * .05, 'dans'); f.buit(['stapel', 'zak', 'goudberg'][i % 3]); if (i % 2) f.rugzak(); return f; });
    v.spelers.filter(p => !v.winnaars.includes(p.id) && p.staat !== 'weg').slice(0, 6).forEach((p, i) => { const s = i % 2 ? 1 : -1; this.figuur(uiterlijk(p.id, p.kleur), s * (6.2 + Math.floor(i / 2) * 1.5), .16, .4, -s * .5, 'sip'); }); }
  loop(dt, t) { const v = this.p.vlieg; if (this.eerst) { this.eerst = 0; for (const s of [-4, 0, 4]) v.geld(s, 1.5, .6, 40, 9, .16); v.confetti(0, 3, 2, 90); } if ((this.kw += dt) > .12) { this.kw = 0; v.regen(0, 9.5, 1.4, 8, 2.6, 1, .16); } this.w.forEach((f, i) => { const q = Math.floor((t + i * 1.7) / 4) % 3; if (q === 2 && f.draag) f.doe('juich'); else f.doe('dans'); }); const s = Math.sin(t * .22); if (this.p.licht) return this.kader([s * 2.2, 2.2, 13.4], [0, 2, 0], Math.max(5.4, Math.min(1.75, 9.6 / Math.max(1, this.w.length)) * this.w.length + 2.4), 4.9); this.camera(0, [[0, [s * 2.6, 2.2, 13.4], [0, 2.6, 0], 35]]); }
}
export { Overval_ as Overval };
import Overval_ from './overval.js?v=42';
