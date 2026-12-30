// DE SPELERSWAND: tijdens het spel zie je de spelers groot in beeld en geen 3D. Hoort bij camera.js (daar komt het beeld vandaan).
// Wie nu iets doet is het grootst, daarna de host en het maatje, daarna het andere team.
//
//   import { Spelers } from '../basis/spelers.js?v=41';
//   const wand = new Spelers($('#veld'));                                         // komt over de 3D heen, onder alles wat je er later in zet
//   wand.toon({ groot: [0], midden: ['host', 1], klein: [2, 3], rol: { 0: 'Beeldt uit', 1: 'Raadt' }, stil: [0] });
//   wand.ruimte = () => ({ boven: 120, onder: 90, links: 0, rechts: 0 });         // hoeveel pixels je borden aan elke kant nodig hebben
//   wand.weg();                                                                   // terug naar 3D met de camerabalk (animatie, uitslag, menu)
//   wand.aan                                                                      // staat de wand er? Teken de 3D dan niet, dat scheelt batterij
// wie is 0 t/m 3 of 'host'. Zet per beurt alles in één keer; de vakken schuiven vanzelf naar hun nieuwe plek.
import { cameras } from './camera.js?v=41';
const WIE = [0, 1, 'host', 2, 3], html = document.documentElement, body = document.body, klas = a => [html, body].forEach(e => e.classList.toggle('spelers', a)), klem = (v, a, b) => Math.max(a, Math.min(b, v));
const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/><path class="streep" d="M4 3 20 21"/></svg>';
export class Spelers {
  constructor(plek) {
    this.aan = false; this.ruimte = () => ({}); this.v = {}; const e = this.e = document.createElement('section'); e.className = 'spelerswand'; e.setAttribute('aria-label', 'De spelers'); const doek = plek.querySelector(':scope>canvas'); doek ? doek.after(e) : plek.prepend(e);
    for (const wie of WIE) { const k = document.createElement('button'); k.type = 'button'; k.className = 'speelvak ' + (wie === 'host' ? 'thost' : 't' + (wie >> 1)); k.innerHTML = `<img alt=""><span class="mic">${MIC}</span><i></i><b></b><em></em>`; cameras.ook(wie, k); k.onclick = () => this.bron(wie)?.click(); this.v[wie] = k; e.append(k); }
    addEventListener('piratenruzie:mic', q => { [0, 1, 2, 3].forEach(i => this.v[i].classList.toggle('stil', q.detail.aan[i] === false)); });
    new ResizeObserver(() => this.leg()).observe(e); addEventListener('resize', () => this.leg());
  }
  bron(wie) { return document.querySelector(`.kamera[data-wie="${wie}"]`); }
  /* namen, de tag van de host en de plaatjes komen uit de camerabalk, zodat ze overal hetzelfde zijn */
  naam() { for (const wie of WIE) { const q = this.bron(wie), k = this.v[wie]; if (!q) { clearTimeout(this.w); this.w = setTimeout(() => this.naam(), 80); return; } const b = q.querySelector('b'), c = k.querySelector('b'), i = k.querySelector(':scope>img'), s = q.querySelector(':scope>img').src; if (c.innerHTML !== b.innerHTML) { c.className = b.className; c.innerHTML = b.innerHTML; } if (i.src !== s) i.src = s; k.setAttribute('aria-label', q.getAttribute('aria-label') || ''); } }
  toon({ groot = [], midden = [], klein = [], rol = {}, bij = {} }) {
    globalThis.PIRATENWAND = this.stand = { groot, midden, klein }; const nieuw = !this.aan; this.aan = true; klas(true); cameras.stand('uit'); this.naam();
    for (const wie of WIE) { const k = this.v[wie]; for (const [s, l] of [['groot', groot], ['midden', midden], ['klein', klein]]) k.classList.toggle(s, l.includes(wie)); k.hidden = ![...groot, ...midden, ...klein].includes(wie); k.querySelector('i').textContent = rol[wie] || ''; k.querySelector('em').textContent = bij[wie] ?? ''; }
    if (nieuw) { this.e.classList.add('stilstaand'); requestAnimationFrame(() => requestAnimationFrame(() => this.e.classList.remove('stilstaand'))); } this.leg();
  }
  weg() { if (!this.aan) return; this.aan = false; globalThis.PIRATENWAND = null; klas(false); cameras.stand('balk'); }
  /* waar een kreet als 'Goed!' mag komen: onder het gezicht van wie aan de beurt is */
  plek() { const v = this.stand?.groot.map(i => this.v[i].style) || []; if (!v.length) return null; const n = q => parseFloat(q) || 0, l = Math.min(...v.map(q => n(q.left))), r = Math.max(...v.map(q => n(q.left) + n(q.width))); return { x: (l + r) / 2, y: n(v[0].top) + n(v[0].height) * .72 }; }
  leg() {
    if (!this.aan) return; const r = this.e.getBoundingClientRect(), q = { boven: 0, onder: 0, links: 0, rechts: 0, ...this.ruimte() }, W = r.width - q.links - q.rechts, H = r.height - q.boven - q.onder; if (W < 40 || H < 40) return;
    const { groot, midden, klein } = this.stand, g = klem(Math.min(W, H) * .022, 6, 16), zet = (wie, x, y, w, h) => { const s = this.v[wie].style; s.left = q.links + x + 'px'; s.top = q.boven + y + 'px'; s.width = w + 'px'; s.height = h + 'px'; };
    const naast = (l, x, y, w, h) => { const b = (w - g * (l.length - 1)) / l.length; l.forEach((v, i) => zet(v, x + i * (b + g), y, b, h)); }, onder = (l, x, y, w, h, deel) => { const d = deel || l.map(() => 1), s = d.reduce((a, b) => a + b, 0), vrij = h - g * (l.length - 1); let t = y; l.forEach((v, i) => { const b = vrij * d[i] / s; zet(v, x, t, w, b); t += b + g; }); };
    if (groot.length === 1 && W >= 540 && W < H * 1.6 && W > H * .8 && midden.length) { // bijna vierkant vak: de grootste bovenaan over de hele breedte, de rest op een rij eronder
      const h = H - g, a = h * .58, n = midden.length, m = klein.length, b = (W - g * (n + m - 1)) / (n * 1.4 + m); zet(groot[0], 0, 0, W, a); let x = 0; for (const v of [...midden, ...klein]) { const k = midden.includes(v) ? b * 1.4 : b; zet(v, x, a + g, k, h - a); x += k + g; }
    } else if (W > H * 1.05) { // breed scherm: van groot naar klein, van links naar rechts
      if (groot.length === 1 && midden.length + klein.length > 2) { const b = W - g * 2, a = b * .55, m = b * .27; zet(groot[0], 0, 0, a, H); onder(midden, a + g, 0, m, H); onder(klein, a + m + g * 2, 0, b - a - m, H); }
      else { const s = klem((H - g * 2) * .34 * 1.6, W * .17, W * .25), rest = [...midden, ...klein]; if (rest.length) { naast(groot, 0, 0, W - s - g, H); onder(rest, W - s, 0, s, H, rest.map(v => midden.includes(v) ? 1.3 : 1)); } else naast(groot, 0, 0, W, H); }
    } else if (groot.length === 1) { const h = H - g * 2; zet(groot[0], 0, 0, W, h * .47); naast(midden, 0, h * .47 + g, W, h * .3); naast(klein, 0, h * .77 + g * 2, W, h * .23); } // telefoon: van groot naar klein, van boven naar onder
    else { const h = H - g, rest = [...midden, ...klein]; naast(groot, 0, 0, W, rest.length ? h * .66 : H); if (rest.length) naast(rest, 0, h * .66 + g, W, h * .34); }
  }
}
