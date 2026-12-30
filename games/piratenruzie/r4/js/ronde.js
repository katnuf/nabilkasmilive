// DE SPELREGELS van ronde 4, zonder beeld. Alles wat het scherm of de host wil, gaat via doe(...).
// Je krijgt 5 woorden en 30 seconden. Je maatje raadt, jij tikt aan wat goed is. Zeg je het woord zelf, dan drukt de tegenstander af.
//
// Fases:  klaar (wissel van speler) -> tel (3-2-1) -> speel <-> reactie (afgedrukt: welk woord?) -> op (beurt voorbij) -> klaar ... -> uit
// Een woord is open, goed of fout.
import { kaarten } from './kaarten.js?v=42';

export const maatjeVan = p => p ^ 1, teamVan = p => p >> 1;
const TEL = 2700, REACTIE = 1300;

export class Ronde {
  constructor(opties, meld, oud) {
    this.meld = meld; this.o = { tijd: 30, beurten: 1, begint: 0, gebruikt: [], ...opties }; const rij = this.o.begint ? [2, 0, 3, 1] : [0, 2, 1, 3], volgorde = Array.from({ length: this.o.beurten }, () => rij).flat();
    this.s = oud || { v: 2, fase: 'klaar', beurt: 0, volgorde, kaarten: kaarten(volgorde.length, this.o.gebruikt).map(k => k.map(woord => ({ woord, st: 'open' }))), over: this.o.tijd * 1000, wacht: 0, kies: false, pauze: false };
  }
  get speler() { return this.s.volgorde[this.s.beurt]; } get maatje() { return maatjeVan(this.speler); } get team() { return teamVan(this.speler); }
  get kaart() { return this.s.kaarten[this.s.beurt]; } get laatste() { return this.s.beurt === this.s.volgorde.length - 1; }
  get score() { const uit = [0, 0]; this.s.kaarten.forEach((k, i) => { uit[teamVan(this.s.volgorde[i])] += k.filter(w => w.st === 'goed').length; }); return uit; }
  get winnaar() { const [a, b] = this.score; return a === b ? null : a > b ? 0 : 1; }
  get bezig() { return this.s.fase === 'speel' && !this.s.pauze; }
  open() { return this.kaart.filter(w => w.st === 'open'); }

  doe(wat, i) {
    const s = this.s, f = s.fase, w = this.kaart[i];
    if (wat === 'start' && f === 'klaar') { s.fase = 'tel'; s.wacht = TEL; return this.meld('tel'); }
    if (wat === 'woord' && w && f === 'reactie' && s.kies) return this.zei(w);                              // na een afdruk: dit woord werd gezegd
    if (wat === 'woord' && w && ['speel', 'op'].includes(f) && !s.pauze) {                                  // geraden, of een tik terugdraaien
      w.st = w.st === 'goed' ? 'open' : 'goed'; this.meld(w.st === 'goed' ? 'goed' : 'terug', w); if (f === 'speel' && !this.open().length) this.klaar(); return;
    }
    if (wat === 'afdruk' && this.bezig) { s.fase = 'reactie'; s.kies = true; s.wacht = REACTIE; this.meld('fout'); const o = this.open(); if (o.length === 1) this.zei(o[0]); return; }
    if (wat === 'vals' && f === 'reactie') { this.kaart.forEach(x => { if (x.net) { x.st = 'open'; delete x.net; } }); s.kies = false; s.fase = 'speel'; return this.meld('vals'); }
    if (wat === 'pauze' && ['speel', 'reactie', 'tel'].includes(f)) { s.pauze = !s.pauze; return this.meld('pauze', s.pauze); }
    if (wat === 'verder' && f === 'op') {
      if (this.laatste) { s.fase = 'uit'; return this.meld('uit', this.winnaar); }
      s.beurt++; s.fase = 'klaar'; s.over = this.o.tijd * 1000; return this.meld('klaar');
    }
  }
  zei(w) { if (w.st !== 'open') return; w.st = 'fout'; w.net = 1; this.s.kies = false; this.s.wacht = REACTIE; this.meld('gezegd', w); }
  klaar() { const s = this.s; s.fase = 'op'; s.pauze = s.kies = false; this.kaart.forEach(w => delete w.net); this.meld('op', this.kaart.every(w => w.st === 'goed')); }
  // ms sinds de vorige keer. De klok staat stil bij pauze en na een afdruk.
  tik(ms) {
    const s = this.s; if (s.pauze) return;
    if (s.fase === 'tel') { const was = Math.ceil(s.wacht / 900); s.wacht -= ms; if (s.wacht <= 0) { s.fase = 'speel'; this.meld('kaart', 'tel'); } else if (Math.ceil(s.wacht / 900) !== was) this.meld('tel'); }
    else if (s.fase === 'reactie' && !s.kies) { s.wacht -= ms; if (s.wacht <= 0) { this.kaart.forEach(w => delete w.net); if (!this.open().length) return this.klaar(); s.fase = 'speel'; this.meld('kaart', 'reactie'); } }
    else if (s.fase === 'speel') { const was = Math.ceil(s.over / 1000); s.over = Math.max(0, s.over - ms); const nu = Math.ceil(s.over / 1000); if (nu !== was) this.meld('seconde', nu); if (s.over <= 0) this.klaar(); }
  }
  gebruikt() { return this.s.kaarten.flat().map(w => w.woord); }
}
