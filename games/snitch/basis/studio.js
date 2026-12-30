// Het 3D-beeld: kiest bij elk moment in het spel de juiste scène en tekent die. Bij de host in volle kwaliteit, bij een speler in de lichte stand.
import { Podium, tijd, matVerf } from './kern.js?v=41';
import { Kamer, Mugshots, Cel, Rechtbank, Duel, Gum, Feest, Overval } from '../scenes/spel.js?v=41';
import { Droom, Onthul } from '../scenes/speler.js?v=41';
const NAAM = { kamer: Kamer, film: Overval, mug: Mugshots, cel: Cel, recht: Rechtbank, duel: Duel, gum: Gum, feest: Feest }, EIGEN = { onthul: Onthul, droom: Droom };
/* lichte stand: hoe scherp het beeld is. Gaat het te traag, dan zakt het vanzelf een trede. */
const SCHERP = [2, 1.5, 1.15, .85, .62];
export default class Studio {
  constructor(doek, hud, { nu = Date.now, licht = false, opTraag = null, spel = null } = {}) {
    this.p = new Podium(doek, { licht }); this.licht = licht; this.p.pr = 1; this.hud = hud; this.nu = nu; this.s = {}; this.rem = 0; this.vorig = performance.now(); this.lus = this.lus.bind(this); this.opTraag = opTraag; this.spel = spel; this.N = licht ? { ...NAAM, ...EIGEN } : NAAM;
    if (licht) { this.tel = matchMedia('(pointer:coarse)').matches; this.trede = this.tel ? 0 : 1; this.p.pr = Math.min(devicePixelRatio || 1, SCHERP[this.trede]); if (this.tel) this.rem = 29; this.gem = [0, 0]; }
  }
  scene(n) { return this.s[n] ||= Object.assign(new this.N[n](this.p, this.hud), { nuMs: this.nu, vast: true, spel: this.spel }); }
  /* alles één keer tekenen achter het laadscherm, dan hapert het later niet */
  async warm(voortgang = () => { }) { this.p.maat(640, 360); const N = Object.keys(this.N); for (const [i, n] of N.entries()) { const r = this.scene(n); r.klok = () => 0; r.g.visible = true; r.plek && r.plek.aan(true); this.p.cam.position.set(0, 2, 12); this.p.cam.lookAt(0, 2, 0); this.p.teken(.001); r.g.visible = false; r.plek && r.plek.aan(false); voortgang((i + 1) / N.length); await new Promise(q => setTimeout(q)); } this.p.scene.background = null; }
  /* bij een speler: de andere scènes rustig klaarzetten terwijl het beeld gewoon doorloopt */
  async klaarzetten() {
    for (const n of ['kamer', 'film', 'mug', 'onthul', 'droom', 'cel', 'recht', 'gum', 'duel', 'feest']) {
      await new Promise(q => setTimeout(q, 350)); if (this.uit) return; if (this.s[n] || this.nuR && this.nuR.v?.fase !== 'lobby') continue; const r = this.scene(n), nu = this.nuR, p = this.p, zicht = nu && [nu.g, nu.plek?.g].filter(Boolean); zicht?.forEach(g => { g.visible = false; }); r.g.visible = true; if (r.plek) r.plek.g.visible = true;
      try { p.r.setRenderTarget(p.cmp.readBuffer); p.r.compile(p.scene, p.cam); } catch { } p.r.setRenderTarget(null); r.g.visible = false; if (r.plek) r.plek.g.visible = false; zicht?.forEach(g => { g.visible = true; }); this.rust = performance.now() + 1500;
    }
  }
  start() { requestAnimationFrame(this.lus); }
  stop() { this.uit = true; try { this.p.r.dispose(); this.p.r.forceContextLoss(); } catch { } }
  maat(w, h, top = 0) { if (w > 2 && h > 2) this.p.maat(Math.round(w), Math.round(h), top); }
  welke(v, s) { const f = v.fase; if (this.licht) { if (f === 'rol' && v.ik) return 'onthul'; if (f === 'nacht' && !v.inslaap && !v.stap) return v.ik ? 'droom' : 'kamer'; } return f === 'intro' ? ('abf'.includes(s.scene) ? 'film' : 'mug') : f === 'ochtend' && s.o > 0 ? (v.ochtend.wie ? 'cel' : v.ochtend.gered ? 'recht' : 'kamer') : f === 'sps' ? 'duel' : f === 'gum' ? 'gum' : f === 'einde' && v.winnaars.length ? 'feest' : 'kamer'; }
  toon(v, s) {
    const n = this.welke(v, s), r = this.scene(n), van = v.fase === 'intro' ? v.intro.van : v.fase === 'ochtend' ? v.ochtend.van : v.fase === 'gum' ? v.weg.van : null; if (van) r.klok = () => (this.stilT ?? this.nu()) / 1000 - van / 1000; else r.klok ||= () => r.t;
    if (this.nuR !== r) r.t = 0;   // de scène begint opnieuw: eerst de klok terug, dan pas de stand doorgeven
    r.v = v; r.s = s; r.toon?.(v, s, v.fase); if (this.nuR !== r) { this.nuR?.stop(); this.nuR = r; this.naam = n; r.start(v); this.rust = performance.now() + 2000; if (n === 'film') r.t = Math.max(0, r.klok()); if (this.licht && !['film', 'mug'].includes(n) && v.fase !== 'lobby') this.vergeet('film', 'mug'); if (this.licht && v.fase === 'nacht') this.vergeet('onthul', 'gum', 'duel'); } this.stil = !!v.pauze;
  }
  /* een scène die niet meer nodig is helemaal opruimen: een telefoon heeft weinig geheugen */
  vergeet(...L) { for (const n of L) { const r = this.s[n]; if (!r || r === this.nuR) continue; delete this.s[n]; for (const g of [r.g, r.plek?.g]) { if (!g) continue; g.removeFromParent(); g.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.isSkinnedMesh) o.skeleton.dispose(); if (o.material && o.material !== matVerf && !o.material.isShaderMaterial) o.material.dispose(); }); } r.hud.remove(); } }
  praat(l) { const k = this.s.kamer; if (k) k.praten = new Set(l); }
  effect(n) { const v = this.p.vlieg; if (n === 'geld') for (const x of [-5, -2, 2, 5]) v.geld(x, 1.2, 2, 26, 9, .1); if (n === 'confetti') for (const x of [-4, 0, 4]) v.confetti(x, 1.5, 2.5, 60); if (n === 'schud') this.p.schok = 1; }
  stap(dt) { const r = this.nuR; if (!r) return; tijd.nu += dt; if (r === this.s.film && !this.stil) { const d = r.klok() - r.t; if (Math.abs(d) > .4) r.t = r.klok(); else dt += d * .1; } r.update(dt); }
  lus(n) {
    if (this.uit) return; requestAnimationFrame(this.lus); const d = n - this.vorig, dt = Math.min(this.licht ? .1 : .05, d / 1000); if (this.rem && d < this.rem) return; this.vorig = n; if (!this.nuR || document.hidden) return; this.stap(this.stil ? 0 : dt); this.p.teken(this.stil ? 0 : dt); this.naBeeld?.(); if (this.licht && !this.vast) this.meet(d, n);
  }
  /* kan dit toestel het bijhouden? Zo niet, dan een trede minder scherp. Lukt het zelfs dan niet, dan gaat 3D uit en blijft het gewone scherm over. */
  meet(d, n) {
    const g = this.gem; if (n < (this.rust || 0) || d > 4000) { g[0] = g[1] = 0; return; } g[0] += Math.min(d, 600); g[1]++; if (g[1] < 24 && g[0] < 1800 || g[1] < 3) return; const gem = g[0] / g[1]; g[0] = g[1] = 0;
    if (gem < 48) { this.slecht = 0; return; }
    if (this.trede < SCHERP.length - 1) { this.trede = gem > 200 ? SCHERP.length - 1 : this.trede + 1; this.p.pr = Math.min(devicePixelRatio || 1, SCHERP[this.trede]); this.p.maat(this.p.w, this.p.h); this.rust = n + 600; return; }
    if (gem > 125 && (this.slecht = (this.slecht || 0) + 1) >= 3) this.opTraag?.();
  }
}
