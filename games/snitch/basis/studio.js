// Het 3D-beeld van de stream: kiest bij elk moment in het spel de juiste scène en tekent die.
import { Podium, tijd } from './kern.js?v=38';
import { Kamer, Mugshots, Cel, Rechtbank, Duel, Gum, Feest, Overval } from '../scenes/spel.js?v=38';
const NAAM = { kamer: Kamer, film: Overval, mug: Mugshots, cel: Cel, recht: Rechtbank, duel: Duel, gum: Gum, feest: Feest };
export default class Studio {
  constructor(doek, hud, { nu = Date.now } = {}) { this.p = new Podium(doek); this.p.pr = 1; this.hud = hud; this.nu = nu; this.s = {}; this.rem = 0; this.vorig = performance.now(); this.lus = this.lus.bind(this); }
  scene(n) { return this.s[n] ||= Object.assign(new NAAM[n](this.p, this.hud), { nuMs: this.nu, vast: true }); }
  /* alles één keer tekenen achter het laadscherm, dan hapert het later niet */
  async warm(voortgang = () => { }) { this.p.maat(640, 360); const N = Object.keys(NAAM); for (const [i, n] of N.entries()) { const r = this.scene(n); r.klok = () => 0; r.g.visible = true; r.plek && r.plek.aan(true); this.p.cam.position.set(0, 2, 12); this.p.cam.lookAt(0, 2, 0); this.p.teken(.001); r.g.visible = false; r.plek && r.plek.aan(false); voortgang((i + 1) / N.length); await new Promise(q => setTimeout(q)); } this.p.scene.background = null; }
  start() { requestAnimationFrame(this.lus); }
  maat(w, h) { if (w > 2 && h > 2) this.p.maat(Math.round(w), Math.round(h)); }
  welke(v, s) { const f = v.fase; return f === 'intro' ? ('abf'.includes(s.scene) ? 'film' : 'mug') : f === 'ochtend' && s.o > 0 ? (v.ochtend.wie ? 'cel' : v.ochtend.gered ? 'recht' : 'kamer') : f === 'sps' ? 'duel' : f === 'gum' ? 'gum' : f === 'einde' && v.winnaars.length ? 'feest' : 'kamer'; }
  toon(v, s) {
    const n = this.welke(v, s), r = this.scene(n), van = v.fase === 'intro' ? v.intro.van : v.fase === 'ochtend' ? v.ochtend.van : v.fase === 'gum' ? v.weg.van : null; if (van) r.klok = () => (this.stilT ?? this.nu()) / 1000 - van / 1000; else r.klok ||= () => r.t;
    if (this.nuR !== r) r.t = 0;   // de scène begint opnieuw: eerst de klok terug, dan pas de stand doorgeven
    r.v = v; r.s = s; r.toon?.(v, s, v.fase); if (this.nuR !== r) { this.nuR?.stop(); this.nuR = r; r.start(v); if (n === 'film') r.t = Math.max(0, r.klok()); } this.stil = !!v.pauze;
  }
  praat(l) { const k = this.s.kamer; if (k) k.praten = new Set(l); }
  effect(n) { const v = this.p.vlieg; if (n === 'geld') for (const x of [-5, -2, 2, 5]) v.geld(x, 1.2, 2, 26, 9, .1); if (n === 'confetti') for (const x of [-4, 0, 4]) v.confetti(x, 1.5, 2.5, 60); if (n === 'schud') this.p.schok = 1; }
  stap(dt) { const r = this.nuR; if (!r) return; tijd.nu += dt; if (r === this.s.film && !this.stil) { const d = r.klok() - r.t; if (Math.abs(d) > .4) r.t = r.klok(); else dt += d * .1; } r.update(dt); }
  lus(n) { requestAnimationFrame(this.lus); const dt = Math.min(.05, (n - this.vorig) / 1000); if (this.rem && n - this.vorig < this.rem) return; this.vorig = n; if (!this.nuR || document.hidden) return; this.stap(this.stil ? 0 : dt); this.p.teken(this.stil ? 0 : dt); }
}
