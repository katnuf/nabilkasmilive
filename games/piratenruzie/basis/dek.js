// Twee ruime dekken, zodat er nooit iets door elkaar heen gaat. Gebruik in een ronde altijd een van deze twee, nooit de kale Boot:
//   Dek      met katapult: de finale (en Telepathie)
//   VrijDek  zonder katapult: alle andere rondes. new VrijDek(w, 'k', 1, 0, { voor: [1.85, .12], mid: [-.52, .2] }) met [x, z] op het dek
// Bij Dek: één piraat staat voorop op een kistje en wijst, de ander staat midscheeps achter de katapult.
import * as T from './three.js?v=39';
import { Boot, SLOOP } from './boot.js?v=39';
import { V3, deel, tijd, klem, lerp, zacht } from './wereld.js?v=39';

const MAAT = .84, KAT = -.16, MAST = -.35, HOP = .55, REK = 1.12, STAP = .56;
/* haalt het touw van de mast naar de boeg weg: dat liep dwars door de piraat die voorop staat */
function zonderTouw(g) {
  const p = g.attributes.position, ix = g.index ? g.index.array : null, n = ix ? ix.length : p.count, uit = []; let x1 = -9, y1 = 0, x0 = 9, y0 = 0;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); if (x > x1) { x1 = x; y1 = p.getY(i); } } x0 = -.05; y0 = -9; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) + .05) < .03) y0 = Math.max(y0, p.getY(i));
  y0 -= .3; const L = Math.hypot(x1 - x0, y1 - y0), touw = i => Math.abs((p.getX(i) - x0) * (y1 - y0) - (p.getY(i) - y0) * (x1 - x0)) / L < .09 && p.getX(i) > x0 - .05 && Math.abs(p.getZ(i)) < .3;
  for (let i = 0; i < n; i += 3) { const a = ix ? [ix[i], ix[i + 1], ix[i + 2]] : [i, i + 1, i + 2]; if (!(a.every(touw) && a.some(k => p.getX(k) > .2 || a.some(q => Math.abs(p.getX(q) - p.getX(k)) > .3)))) uit.push(...a); }
  const h = g.clone(); h.setIndex(uit); return h;
}
export class Dek extends Boot {
  constructor(...a) {
    super(...a); const i = this.i = { ...this.i }; i.kx += KAT; i.mx += MAST; i.zeil = [i.zeil[0] + .55, i.zeil[1], i.zeil[2] + MAST, i.zeil[3] + MAST];
    for (const k of ['voet', 'vork']) this.d[k].thuis.x += KAT; for (const k of ['mast', 'nest', 'vlag', 'zeil']) this.d[k].thuis.x += MAST;
    this.d.mast.geometry = zonderTouw(this.d.mast.geometry); this.zeilTop = this.d.zeil.thuis.y + 1.06;
    const s = this.stapje = new T.Group(); deel('kist_onder', s); deel('kist_deksel', s); s.position.set(3.1, i.dek + .02, .24); s.scale.set(.64, STAP / 1.245, .6); this.in.add(s); const q = this.kistplek = s.clone(); q.position.set(1.76, i.dek + .02, -.05); q.scale.set(.8, STAP / 1.245, .75); q.visible = false; this.in.add(q);
    this.voorop = V3(3.07, i.dek + .05 + STAP, .4); this.midscheeps = V3(.2, i.dek + .05, .3); this.man.forEach(m => { if (m.n === 0) { m.d.snorL.scale.z = m.d.snorR.scale.z = .86; m.d.hoed.scale.z = .88; } });      // de breedste snor en hoed net iets smaller, anders raken ze de katapult en de boeg
    this.klaar = 1; this.heel();
  }
  katapult(dt) {
    if (!this.klaar) return super.katapult(dt); super.katapult(dt); const u = tijd.nu - this.los0; if (u < 1.2) return;   // terugveren blijft zoals het was, alleen de trekafstand is korter
    const a = this.hoek * Math.PI / 180, af = .2 + REK * this.rek, M = this.midden(), p = this.pz = V3(M.x - Math.cos(a) * af, M.y - Math.sin(a) * af, 0);
    this.zak.position.copy(p); this.lading.position.set(p.x + Math.cos(a) * .12, p.y + Math.sin(a) * .12, 0);
    this.elas.forEach((e, i) => { const k = i ? 1 : -1, x = .29 * k, L = this.d.vork.rotation.z, t = V3(this.i.kx + x * Math.cos(L) - 1.9 * Math.sin(L), this.i.vz + x * Math.sin(L) + 1.9 * Math.cos(L), .5 * k), q = V3(p.x - Math.cos(a) * .02, p.y - Math.sin(a) * .02, .26 * k); this._d.subVectors(q, t); const n = this._d.length(); e.position.addVectors(q, t).multiplyScalar(.5); e.quaternion.setFromUnitVectors(this._o, this._d.normalize()); const r = .062 / Math.sqrt(Math.max(.7, n)); e.scale.set(r, n, r); });
  }
  /* de winnaars krijgen de schat: de katapult maakt plaats, de kist komt op een verhoging */
  naarFeest() { this.feest = 1; this.stapje.position.x = 2.82; this.d.kanon.visible = false; this.laad(false); this.kistplek.visible = true; }
  schatplek() { return this.punt(1.76, this.i.dek + .04 + STAP, 0); }
  /* de timmerman zet de laatst verloren stukken terug */
  maakHeel(stuk, totaal) { const tot = klem(stuk / totaal), n = Math.round(tot * SLOOP.length); while (this.weg > n) { const d = this.d[SLOOP[--this.weg]]; d.visible = true; d.position.copy(d.thuis); } this.hel = tot * .16; this.diep = tot * .34; }
  /* de boot meteen zo kapot als bij deze stand hoort, zonder dat er iets rondvliegt */
  zetStuk(stuk, totaal) { const tot = klem(stuk / totaal); this.weg = Math.round(tot * SLOOP.length); SLOOP.forEach((k, i) => { this.d[k].visible = i >= this.weg; }); this.hel = tot * .16; this.diep = tot * .34; }
  leun() { return this.klaar ? (this.hoek - 42) * .0042 : super.leun(); }
  /* wie staat voorop (die richt); null laat ze staan waar ze staan */
  rollen(r) {
    if (!this.klaar) return super.rollen(r); this.richter = null; const n = r ?? this.rol ?? 0, wissel = this.rol !== undefined && n !== this.rol; this.rol = n;
    this.man.forEach((m, j) => { if (wissel && !m.vrij) m.hop = { t: 0, van: m.plek.clone(), kant: j === n ? 1 : -1 }; m.doel.copy(j === n ? this.voorop : this.midscheeps); });
  }
  heel() { this.rol = this.klaar ? 0 : undefined; super.heel(); if (!this.klaar) return; this.op = this.feest = 0; this.kistplek.visible = false; this.stapje.position.x = 3.1; this.zeil(1); this.man.forEach((m, j) => { m.hop = null; m.doel.copy(j ? this.midscheeps : this.voorop); m.plek.copy(m.doel); m.g.position.copy(m.plek); m.dr = this.draaiVan(j); m.wijd = m.wijs = 0; }); this.stand(1); }
  draaiVan(j) { const m = this.man[j]; return j === this.rol ? (this.feest ? -1.5 : -1.25) : m.wat === 'trek' ? -.3 : -.95; }
  van_boord(j) { this.man[j].hop = null; super.van_boord(j); if (!this.klaar) return; const v = this.man[j].vrij; if (v && v.t === 0 && j === this.rol) v.v.x = this.kant * 1.5; this.stand(1); if (j !== this.rol) { this.op = Math.max(this.op, .7); } }
  stand(f) {
    this.man.forEach((m, j) => {
      if (m.vrij) m.g.scale.set(MAAT * this.kant, MAAT, MAAT); else { m.dr = lerp(m.dr, this.draaiVan(j), f); m.g.scale.setScalar(MAAT); m.g.rotation.set(0, m.dr + (m.hopD || 0), 0); }
      const d = m.d, hoog = ['juich', 'schrik', 'dans', 'drijf'].includes(m.wat) ? .88 : m.wat === 'boos' || m.wat === 'vuur' || m.wat === 'bah' ? .35 : 0; m.wijd = lerp(m.wijd, hoog, f); m.wijs = lerp(m.wijs, m.wat === 'richt' && j === this.rol && !m.vrij ? 1 : 0, f);
      d.armL.rotation.x += m.wijd; d.armR.rotation.x -= m.wijd; if (m.wat === 'trek') m.lijf.rotation.z *= .4; if (this.feest && j !== this.rol) m.lijf.rotation.x *= .4; if (j === this.rol && !m.vrij) { m.lijf.rotation.x *= .4; m.lijf.rotation.z *= .5; if (m.wat === 'dans') m.kop.rotation.y *= .4; }
      if (j === this.rol && !m.vrij) for (const k of ['armL', 'armR']) d[k].rotation.z = Math.max(d[k].rotation.z, 1.2);      // handen boven de reling
      if (m.wijs > .01) { const a = d.armL, w = Math.PI / 2 + Math.min(this.hoek, 46) * .0175; a.rotation.x = lerp(a.rotation.x, w, m.wijs); a.rotation.z = lerp(a.rotation.z, .1, m.wijs); d.armR.rotation.z = lerp(d.armR.rotation.z, 1.2, m.wijs); d.armR.rotation.x = lerp(d.armR.rotation.x, -.15, m.wijs); }
    });
  }
  /* het zeil rolt even op als de piraat eronder overboord vliegt of terugspringt, dan gaat hij er niet dwars doorheen */
  zeil(f) { const z = this.d.zeil, m = this.man[1 - this.rol]; this.op = lerp(this.op, m.vrij || m.hop ? 1 : this.zeilOp || 0, f); z.scale.y = lerp(.78, .3, this.op); z.position.y = this.zeilTop - z.scale.y; }
  update(dt) {
    if (!this.klaar) return super.update(dt);
    this.man.forEach((m, j) => {
      const h = m.hop; m.hopY = m.hopD = 0; if (m.vrij) return;
      if (j !== this.rol) m.doel.x = m.wat === 'trek' && this.pz ? klem(this.pz.x - .93, m.n % 2 ? -.2 : .04, .4) : this.feest ? -.08 : this.midscheeps.x;
      else m.doel.x = this.voorop.x - (this.feest ? .32 : 0);
      if (h) { h.t += dt; const u = klem(h.t / HOP), e = zacht(u), b = Math.sin(u * Math.PI); m.plek.set(lerp(h.van.x, m.doel.x, e), lerp(h.van.y, m.doel.y, e), lerp(h.van.z, m.doel.z, e) + h.kant * 2.3 * b); m.hopY = 1.5 * b; m.hopD = -h.kant * .5 * b; if (u >= 1) m.hop = null; }
    });
    const doel = this.man.map(m => m.hop ? m.doel.clone() : null); this.man.forEach(m => { if (m.hop) m.doel.copy(m.plek); });
    super.update(dt);
    this.man.forEach((m, j) => { if (doel[j]) { m.doel.copy(doel[j]); if (!m.vrij) m.g.position.y = m.plek.y + m.hopY; } }); this.stand(1 - Math.exp(-10 * dt)); this.zeil(1 - Math.exp(-(this.op < .5 ? 22 : 6) * dt));
  }
}

/* Een dek waar niemand schiet: geen katapult en geen mand, de piraten iets kleiner en ver genoeg uit elkaar, het zeil hoger dan hun hoeden. */
export class VrijDek extends Boot {
  constructor(w, tag, kant, i, o = {}) {
    super(w, tag, kant, i); this.o = { voor: [tag === 'k' ? 2.05 : 1.85, .12], mid: [-.55, .2], mast: -.75, op: .5, ton: tag === 'k', draai: -1.25, ...o }; const m = this.o.mast; this.i = { ...this.i, mx: this.i.mx + m }; for (const k of ['mast', 'nest', 'vlag', 'zeil']) this.d[k].thuis.x += m;
    this.d.mast.geometry = zonderTouw(this.d.mast.geometry); this.zeilTop = this.d.zeil.thuis.y + 1.06; this.vp = [this.o.voor, this.o.mid].map(([x, z]) => V3(x, this.i.dek + .05, z));
    this.man.forEach(p => { if (p.n === 0) { p.d.snorL.scale.z = p.d.snorR.scale.z = .86; p.d.hoed.scale.z = .88; } }); this.klaar = 1; this.heel();
  }
  rollen(r) { if (!this.klaar) return super.rollen(r); this.richter = null; this.man.forEach((m, j) => m.doel.copy(this.vp[j])); }
  toonNoten() { super.toonNoten(0); }
  heel() { super.heel(); if (!this.klaar) return; this.d.kanon.visible = this.d.mand.visible = false; this.d.ton.visible = this.o.ton; super.toonNoten(0); this.man.forEach((m, j) => { m.doel.copy(this.vp[j]); m.plek.copy(m.doel); m.g.position.copy(m.plek); m.g.rotation.set(0, this.o.draai, 0); m.g.scale.setScalar(MAAT); }); this.zeil(); }
  zeil() { const z = this.d.zeil, s = lerp(.78, .3, this.o.op); z.scale.y = s; z.position.y = this.zeilTop - s; }
  update(dt) { super.update(dt); if (!this.klaar) return; this.zeil(); this.man.forEach(m => { if (!m.vrij) m.g.scale.setScalar(MAAT); }); }
}
