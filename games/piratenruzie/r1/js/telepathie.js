// Ronde 1: Telepathie. Duo's typen zonder overleg hetzelfde antwoord; hun papegaaien roepen wat ze typten.
import * as T from '../../basis/three.js?v=44';
import { V3, deel, tijd, klem, lerp, rnd } from '../../basis/wereld.js?v=44';
import * as G from '../../basis/geluid.js?v=44';

/* Vragen met de antwoorden die mensen vaak geven (daar kiest de computer uit). */
export const VRAGEN = `Noem een automerk|BMW,Mercedes,Audi,Volkswagen,Toyota,Ferrari,Tesla
Noem iets wat je op een bruiloft ziet|bruid,taart,ringen,bloemen,bruidegom,jurk
Noem een smaak ijs|vanille,chocolade,aardbei,stracciatella,citroen,mango
Noem iets wat je in een koelkast vindt|melk,kaas,eieren,boter,cola,yoghurt
Noem een dier met strepen|zebra,tijger,wesp,bij,das
Noem iets wat rood is|tomaat,bloed,aardbei,brandweerauto,roos,hart
Noem een beroep in een uniform|politie,brandweer,piloot,soldaat,dokter
Noem een vakantieland|Spanje,Turkije,Marokko,Italië,Frankrijk,Griekenland
Noem iets wat je naar het strand meeneemt|handdoek,zonnebrand,parasol,zwembroek,bal,zonnebril
Noem een topping voor op pizza|salami,kaas,ananas,champignons,ui,paprika
Noem iets wat je met je ogen dicht kunt|slapen,dromen,denken,zingen,lopen
Noem een dier dat kan vliegen|vogel,duif,vleermuis,bij,vlieg,papegaai
Noem iets wat een piraat heeft|ooglapje,schip,papegaai,schat,haak,zwaard
Noem een sport met een bal|voetbal,tennis,basketbal,volleybal,hockey,golf
Noem iets wat altijd te laat komt|trein,bus,pakket,vrienden,loon
Noem een snack bij de snackbar|frikandel,kroket,friet,kaassoufflé,bamischijf,kapsalon
Noem iets wat je in bed doet, behalve slapen|lezen,Netflix,telefoon,eten,knuffelen
Noem een geluid waar je wakker van wordt|wekker,regen,baby,haan,buren,telefoon
Noem iets wat plakt|lijm,kauwgom,honing,plakband,stroop,sticker
Noem een cadeau voor je moeder|bloemen,parfum,ketting,chocola,kaart
Noem iets wat je op school kwijtraakt|pen,gum,jas,boek,beker,sleutel
Noem een groente die kinderen niet lusten|spruitjes,broccoli,spinazie,witlof,bloemkool
Noem iets wat je in een zwembad niet mag|rennen,plassen,duwen,duiken,eten
Noem een drankje met prik|cola,fanta,sprite,spa rood,sinas,7up
Noem iets wat je zegt als je je teen stoot|au,auw,ai,kak,verdorie
Noem een superkracht|vliegen,onzichtbaar,sterk,gedachten lezen,tijdreizen
Noem iets wat groter is dan een olifant|walvis,huis,vrachtwagen,vliegtuig,boot,dinosaurus
Noem een stad in Nederland|Amsterdam,Rotterdam,Utrecht,Den Haag,Eindhoven,Groningen
Noem iets waar je op kunt zitten|stoel,bank,kruk,fiets,paard,grond
Noem iets wat je onder je bed vindt|stof,sok,schoenen,doos,monster,speelgoed
Noem een kaartspel|pesten,poker,uno,toepen,ezelen,patience
Noem iets wat je nooit uitleent|telefoon,tandenborstel,geld,onderbroek,auto
Noem een kleur van een snor|zwart,bruin,grijs,rood,wit,blond
Noem iets wat je bij de kapper hoort|föhn,schaar,tondeuze,muziek,radio
Noem een ontbijt|brood,cornflakes,yoghurt,ei,pannenkoek,croissant
Noem iets wat smelt|ijs,boter,chocola,sneeuw,kaas,kaars
Noem een dier op de boerderij|koe,varken,kip,schaap,paard,geit
Noem iets wat je doet als het regent|binnen blijven,paraplu,schuilen,Netflix,slapen
Noem iets wat je op een verjaardag eet|taart,chips,kaas,worst,toastje
Noem een plek waar je stil moet zijn|bibliotheek,kerk,museum,bioscoop,school
Noem iets met wielen|auto,fiets,skateboard,bus,trein,step
Noem iets waar een baby van huilt|honger,luier,slaap,tandjes,lawaai`.split('\n').map(r => { const [v, a] = r.split('|'); return { v, a: a.split(',') }; });

/* Zijn twee antwoorden hetzelfde? Hoofdletters, lidwoorden, meervoud en één typefout tellen niet. */
const kaal = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/^\s*(de|het|een|n|mijn|je)\s+/, '').replace(/\s+/g, '').trim();
const glad = q => q.replace(/([a-z])\1$/, '$1').replace(/v$/, 'f').replace(/z$/, 's').replace(/([aeou])\1([a-z])$/, '$1$2');
const vormen = s => new Set([s, ...['en', 's', 'eren', 'je', 'tje', 'pje'].filter(e => s.endsWith(e) && s.length - e.length >= 2).map(e => s.slice(0, -e.length))].map(glad));
function afstand(a, b) { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); } return d[a.length][b.length]; }
export function hetzelfde(a, b) { const x = kaal(a || ''), y = kaal(b || ''); if (!x || !y) return false; if (x === y) return true; const p = vormen(x), q = vormen(y); if ([...p].some(v => q.has(v))) return true; return Math.min(x.length, y.length) >= 6 && afstand(x, y) <= 1; }

export class Papegaai {
  constructor(n) {
    this.g = new T.Group(); this.lijf = new T.Group(); this.g.add(this.lijf); this.d = {}; for (const k of ['lijf', 'vL', 'vR']) this.d[k] = deel(`pg${n}_${k}`, this.lijf);
    const h = deel(`pg${n}_kop`, this.lijf), b = deel(`pg${n}_bek`, h); b.position.sub(h.position); this.kop = h; this.bek = b; this.f = rnd(9); this.kijk = 0; this.n = { v: 0, b: 0, y: 0, x: 0, z: 0, h: 0, l: 0 }; this.doe('rust');
  }
  doe(w, duur = 0) { this.wat = w; this.t0 = tijd.nu; this.duur = duur; }
  update(dt) {
    const t = tijd.nu, a = t - this.t0, n = this.n, f = this.f; if (this.duur && a > this.duur) this.doe('rust'); const knik = Math.sin(t * 1.1 + f) > .55;
    const w = { v: .04, b: 0, y: this.kijk + (this.kijk ? 0 : .35 * Math.sin(t * .8 + f)), x: knik ? .3 : 0, z: .05 * Math.sin(t * 3 + f), h: 0, l: .03 * Math.sin(t * 2 + f) }; let s = 12;
    if (this.wat === 'kraai') { w.b = .35 + .45 * Math.abs(Math.sin(a * 21)); w.v = .7 + .5 * Math.sin(a * 30); w.z = .22; w.h = .05 * Math.abs(Math.sin(a * 15)); w.l = -.12; s = 24; }
    if (this.wat === 'verbaasd') { w.x = .4; w.z = -.05; w.v = .12; w.l = .06; }
    if (this.wat === 'dans') { const q = t * 9 + f; w.v = .9 + .7 * Math.sin(q * 1.6); w.h = .16 * Math.abs(Math.sin(q)); w.b = .3 * Math.abs(Math.sin(q)); w.x = .35 * Math.sin(q * .5); w.l = .15 * Math.sin(q * .5); s = 20; }
    if (this.wat === 'sip') { w.z = -.38; w.v = 0; w.l = .1; w.y = 0; }
    const k = 1 - Math.exp(-s * dt); for (const q in w) n[q] = lerp(n[q], w[q], k);
    this.d.vL.rotation.x = -n.v; this.d.vR.rotation.x = n.v; this.bek.rotation.z = -n.b; this.kop.rotation.set(n.x, n.y, n.z); this.lijf.position.y = n.h; this.lijf.rotation.z = n.l;
  }
}

const HOED = [1.06, 1.56, 1.2, 1.55];       // zo hoog zit de bovenkant van elke hoed
export class Tele {
  constructor(c) { Object.assign(this, c); this.pg = [0, 1, 2, 3].map(i => { const p = new Papegaai(i); p.g.visible = false; return p; }); const $ = this.$ = s => document.querySelector(s);
    $('#antwoord').addEventListener('submit', e => { e.preventDefault(); this.stuur(); }); $('#verder').addEventListener('click', () => this.st === 'vraag' ? this.typen() : this.volgende()); $('#stil').addEventListener('click', () => this.mic(!this.micAan)); [0, 1].forEach(i => $('#telt' + i).addEventListener('click', () => { this.goed[i] = !this.goed[i]; G.speel('klik'); this.oordeelBeeld(); })); }
  dieren(dt) { for (const p of this.pg) if (p.g.visible) p.update(dt); }
  opHoed() { this.pg.forEach((p, i) => { this.boten[i >> 1].man[i % 2].kop.add(p.g); p.g.visible = true; p.g.position.set(-.02, HOED[i], 0); p.g.rotation.set(0, -.35, 0); p.g.scale.setScalar(.72); p.kijk = 0; p.doe('rust'); }); this.boten.forEach(b => { b.zeilOp = .8; }); }
  weg() { const v = this.$('#invoer'); v.value = ''; v.blur(); v.disabled = true; this.wie = undefined; this.pg.forEach(p => { p.g.visible = false; }); this.boten.forEach(b => { b.zeilOp = 0; }); for (const q of ['#vraag', '#typ', '#hostbalk']) this.$(q).classList.remove('aan'); document.body.classList.remove('praat'); this.vijf.leeg(); this.st = null; }
  /* Microfoons van alle spelers. Op de site luistert de verbinding naar deze gebeurtenis. */
  mic(aan) { this.micAan = aan; this.cameras.mic([aan, aan, aan, aan]); this.$('#stil').textContent = aan ? 'Iedereen stil' : 'Microfoons aan'; }
  /* groot: vijf op een rij tijdens de vraag, het typen en het napraten; anders in de balk onderin zodat je de papegaaien ziet */
  cams(groot, praat = false) { this.vijf.groot(groot); document.body.classList.toggle('praat', praat); for (let i = 0; i < 4; i++) this.vijf.zei(i, praat ? this.ant[i] || '…' : ''); this.status(); }
  status() { const typ = this.st === 'typ'; for (let i = 0; i < 4; i++) this.vijf.rol(i, typ ? (this.klaar[i] ? 'Klaar' : 'Typt') : '', typ ? (this.klaar[i] ? 'klaar' : 'bezig') : ''); }
  zet(st) { this.st = st; this.t = 0; this.op = {}; }
  bij(t, f) { if (this.t >= t && !this.op[t]) { this.op[t] = 1; f(); } }
  balk() { [0, 1].forEach(i => { const o = document.querySelectorAll('.team')[i].querySelector('ol'); o.innerHTML = Array.from({ length: this.n }, (_, k) => `<li class="${this.uit[i][k] === undefined ? 'leeg' : this.uit[i][k] ? '' : 'kapot'}"></li>`).join(''); this.beeld.tel(i, this.uit[i].filter(Boolean).length); }); }

  start(metFilm) {
    const I = this.inst(); this.ant = ['', '', '', '']; this.klaar = [0, 0, 0, 0]; this.n = I.vragen; this.nr = -1; this.uit = [[], []]; const v = [...VRAGEN]; for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } this.lijst = v.slice(0, this.n);
    this.boten.forEach(b => { b.heel(); b.toonNoten(0); b.doel = undefined; }); this.balk();
    const los = () => { document.body.classList.remove('film'); this.boten.forEach(b => { b.heel(); b.toonNoten(0); }); this.opHoed(); this.beeld.hud(true); this.fase('tele'); G.muziek('denk'); this.vraag(); };
    if (metFilm) { this.fase('film'); document.body.classList.add('film'); this.beeld.hud(false); this.film.telepathie(this.pg, los); } else los();
  }
  vraag() { this.nr++; this.q = this.lijst[this.nr]; this.ant = ['', '', '', '']; this.klaar = [0, 0, 0, 0]; this.$('#vraag small').textContent = `Vraag ${this.nr + 1} van ${this.n}`; this.$('#vraag b').textContent = this.q.v; this.$('#vraag').className = 'aan'; G.speel('ting'); this.boten.forEach(b => b.man.forEach(m => m.doe('rust'))); this.zet('vraag'); this.mic(false); this.cams(true); this.host('Laat ze typen'); }
  host(tekst) { this.$('#verder').textContent = tekst; this.$('#hostbalk').classList.add('aan'); this.$('#verder').focus({ preventScroll: true }); }
  typen() { this.zet('typ'); this.mic(false); this.$('#hostbalk').classList.remove('aan'); const tel = [0, 1, 2, 3].filter(i => this.opTel(i >> 1, i % 2)); this.ver = tel; this.rij = [0, 1, 2, 3].filter(i => !tel.includes(i) && this.mens(i >> 1, i % 2)); this.bots = [0, 1, 2, 3].filter(i => !this.rij.includes(i) && !tel.includes(i)).map(i => ({ i, op: rnd(1.6, 5.5) })); this.beurt(); }
  beurt() {
    const i = this.rij[0]; this.wie = i; this.tt = 0; const e = this.$('#typ'); this.badges(); this.$('#invoer').disabled = i === undefined; if (i === undefined) { this.$('#invoer').blur(); e.classList.remove('aan'); return; }
    const I = this.inst(); e.className = 'aan t' + (i >> 1); this.$('#typ label').textContent = `${I.namen[i]}, wat typ jij?`; this.$('#typ p').textContent = I.wie[i >> 1] === 'duo' ? 'Je maatje mag niet meekijken' : 'Probeer hetzelfde te typen als je maatje'; const v = this.$('#invoer'); v.value = ''; v.focus({ preventScroll: true });
  }
  stuur() { const i = this.wie; if (this.st !== 'typ' || i === undefined) return; const v = this.$('#invoer'); if (!v.value.trim() && this.tt < this.inst().typ) { v.focus(); return; } this.ant[i] = v.value.trim().slice(0, 28); this.klaar[i] = 1; v.value = ''; G.speel('klik'); this.rij.shift(); this.beurt(); }
  badges() { this.status(); }
  /* een antwoord van een telefoon */
  antwoord(i, tekst) { if (this.st !== 'typ' || !this.ver.includes(i) || this.klaar[i] || !String(tekst).trim()) return; this.ant[i] = String(tekst).trim().slice(0, 28); this.klaar[i] = 1; G.speel('klik'); this.badges(); }
  scherm(n, maatje) {
    const st = this.st, i = n >> 1, q = this.q?.v; if (st === 'slot') return { beeld: true, kop: 'Telepathie', uit: { win: this.win, noten: this.noten } }; if (!q || !st || st === 'klaar') return null; const zelf = this.ant[n] || 'niks', zijn = this.ant[n ^ 1] || 'niks';
    const rol = 'Telepathie', aan = 1; if (st === 'vraag') return { rol, aan, kop: q, sub: `Zo typ je hetzelfde als ${maatje}. Niet overleggen!`, stil: 1 };
    if (st === 'typ') return this.klaar[n] ? { rol: 'Verstuurd', kop: q, groot: this.ant[n], sub: 'Nog niks verklappen!', stil: 1 } : { rol, aan, kop: q, typ: { id: 'v' + this.nr, max: 28 }, sub: `Typ hetzelfde als ${maatje}`, stil: 1, klok: { r: this.inst().typ - this.t, van: this.inst().typ } };
    const pap = t => ({ team: t, a: [0, 1].map(j => st !== 'onthul' || this.t > (j ? 1.2 : .65) ? this.ant[t * 2 + j] || 'niks' : null), goed: st !== 'onthul' || this.t > 1.85 ? +!!this.goed[t] : null });      // de papegaaien verklappen de antwoorden, op hetzelfde moment als op de stream
    if (st === 'onthul') return { rol: this.team === i ? 'Jullie antwoorden' : 'Hun antwoorden', kop: q, sub: '', beeld: true, pap: pap(this.team) };
    return { rol: 'Jullie antwoorden', kop: q, sub: '', pap: pap(i) };
  }
  kiesBot() { const a = this.q.a, g = a.map((_, i) => [6, 4, 3, 2, 1.5, 1, 1][i] || 1); let r = Math.random() * g.reduce((x, y) => x + y); for (let i = 0; i < a.length; i++) if ((r -= g[i]) < 0) return a[i]; return a[0]; }
  onthul() { this.zet('onthul'); this.cams(false); this.$('#typ').classList.remove('aan'); this.stap = 0; this.goed = [0, 1].map(i => hetzelfde(this.ant[i * 2], this.ant[i * 2 + 1])); this.eerst = this.nr % 2; this.team = this.eerst; this.vlaggen(); G.speel('trom'); }
  /* boven elk poppetje de naam van de speler, zodat je ziet wie wat heeft getypt */
  vlaggen() { const i = this.team, n = this.inst().namen; [0, 1].forEach(j => this.beeld.naam(this.pg[i * 2 + j].kop, n[i * 2 + j], i)); }
  oordeelBeeld() { [0, 1].forEach(i => { this.uit[i][this.nr] = this.goed[i]; const e = this.$('#telt' + i); e.classList.toggle('ja', this.goed[i]); e.children[0].textContent = this.goed[i] ? 'Hetzelfde, telt mee' : 'Niet hetzelfde'; e.children[1].textContent = this.goed[i] ? 'Tik om af te keuren' : 'Tik om goed te keuren'; }); this.balk(); }
  volgende() { if (this.st !== 'oordeel') return; this.$('#hostbalk').classList.remove('aan'); if (this.nr + 1 < this.n) return this.vraag(); this.slot(); }
  slot() { // kokosnoten verdienen: winnaar 3, verliezer 1, gelijk 2
    this.cams(false); this.mic(true); this.$('#vraag').classList.remove('aan'); this.score = this.uit.map(u => u.filter(Boolean).length); const [a, b] = this.score; this.win = a === b ? null : a > b ? 0 : 1; this.noten = a === b ? [2, 2] : a > b ? [3, 1] : [1, 3]; document.body.classList.remove('tele'); document.querySelectorAll('.team ol').forEach(o => { o.innerHTML = ''; }); [0, 1].forEach(i => this.beeld.tel(i, 0)); this.zet('slot');
    this.beeld.tekst(this.win === null ? 'Gelijkspel!' : `${this.NAAM[this.win]} winnen Telepathie!`); G.muziek('feest'); this.boten.forEach((q, i) => { q.man.forEach(m => m.doe(this.win === null || this.win === i ? 'juich' : 'kijk')); [0, 1].forEach(j => this.pg[i * 2 + j].doe(this.win === null || this.win === i ? 'dans' : 'rust')); this.film.regen(q, this.noten[i], 1.2, .55); });
  }
  /* elke tel; geeft terug waar de camera heen moet */
  tik(ech) { const sm_ = () => this.w.cam.aspect < 1;
    this.t = (this.t || 0) + ech; const st = this.st, wijd = { p: V3(Math.sin(tijd.nu * .25) * 4, 6.2, 31), k: V3(0, 3.1, 0), s: 2.2, br: 1.72 };
    if (st === 'typ') {
      this.tt += ech; const T0 = this.inst().typ; this.$('#typ').style.setProperty('--r', klem(1 - this.tt / T0)); if (this.wie !== undefined && this.tt > T0) this.stuur();
      for (const b of this.bots) if (!this.klaar[b.i] && this.t > b.op) { this.klaar[b.i] = 1; this.ant[b.i] = this.kiesBot(); G.speel('tik'); this.badges(); } if (this.t > T0 + .8) this.ver.forEach(i => { this.klaar[i] = 1; }); if (this.klaar.every(Boolean)) this.onthul();
    }
    if (st === 'onthul') {
      const i = this.team, b = this.boten[i], [x, y] = [this.pg[i * 2], this.pg[i * 2 + 1]]; const zeg = (p, j) => { const l = (j === 0) === (b.kant < 0); p.doe('kraai', .9); this.beeld.ballon(p.kop, this.ant[i * 2 + j] || '…', l ? 'l' : 'r', 0, 't' + i); G.speel('kraai'); };
      this.bij(.65, () => zeg(x, 0)); this.bij(1.2, () => zeg(y, 1));
      this.bij(1.85, () => { const g = this.goed[i]; this.uit[i][this.nr] = g; this.balk(); const m = V3(b.x + b.kant * 1.5, .7, 2); this.beeld.strip(g ? 'Telepathie!' : 'Niet hetzelfde', m, g ? 'raak' : 'mis'); if (g) { [x, y].forEach(p => p.doe('dans', 1.6)); b.man.forEach(q => q.doe('juich', 1.6)); this.w.feest(b.x, 5, 1, 70); G.speel('blij'); G.speel('kraai', .2); } else { x.kijk = -b.kant * .9; y.kijk = b.kant * .9; [x, y].forEach(p => p.doe('verbaasd', 1.8)); b.man.forEach(q => q.doe('bah', 1.8)); G.speel('jammer'); } });
      if (this.t > 3.6) { [x, y].forEach(p => { p.kijk = 0; }); this.beeld.ballonWeg(); if (this.team === this.eerst) { this.team = 1 - this.eerst; this.t = 0; this.op = {}; this.vlaggen(); } else { this.zet('oordeel'); this.oordeelBeeld(); this.cams(true, true); this.mic(true); G.speel('ting'); this.host(this.nr + 1 >= this.n ? 'Naar de uitslag' : 'Volgende vraag'); } }
      const c = this.boten[this.team], sm = this.w.cam.aspect < 1; return { p: V3(c.x + c.kant * 1.9, 4.7, sm ? 13 : 13), k: V3(c.x + c.kant * 1.5, sm ? 4.5 : 4.7, 0), s: 5, br: sm ? 1.1 : 1.5 };
    }
    if (st === 'slot') { this.bij(3.6, () => { this.beeld.tekst(null); G.speel('blij'); }); if (this.t > 5.2) { this.zet('klaar'); const [a, b] = this.score; this.fase('teleklaar'); this.uitslag({ i: this.win, kop: this.win === null ? 'Gelijkspel!' : `${this.NAAM[this.win]} winnen!`, hoe: 'De kokosnoten zijn schoten voor de finale.', regels: this.score.map((s, i) => `${s} van ${this.n} hetzelfde, ${this.noten[i]} ${this.noten[i] === 1 ? 'kokosnoot' : 'kokosnoten'} erbij`), weer: this.weer, punten: this.noten, score: this.score }); } }
    if (st === 'klaar') { const c = this.win === null ? null : this.boten[this.win]; if (c) c.man.forEach(m => m.wat !== 'dans' && m.doe('dans')); return c ? { p: V3(c.x + c.kant * 2, 4.8, 19), k: V3(c.x + c.kant * 1.4, sm_() ? -2 : .4, 0), s: 1.8, br: 1.4 } : { ...wijd, k: V3(0, .6, 0) }; }
    return wijd;
  }
}
