// Kleine onderdelen die op de stream én op de telefoon staan: de borden met bedragen, het briefje van oma en het logo.
import { BEDRAGEN, euro } from './regels.js?v=45';
import { DEAL } from './config.js?v=45';
export const maak = (tag, klas = '', tekst) => { const e = document.createElement(tag); if (klas) e.className = klas; if (tekst !== undefined) e.textContent = tekst; return e; };
export function titel() { const i = maak('img', 'titel'); i.src = new URL('plaatjes/titel.webp', import.meta.url); i.alt = DEAL.naam; return i; }

/* de bedragen: links de lage, rechts de hoge. Op de stream twee borden, op de telefoon één bord met vier rijtjes (vier = true). */
export function borden(vier = false) {
  const rij = BEDRAGEN.map((b, i) => maak('li', i < 13 ? 'laag' : 'hoog', euro(b))), links = maak('ul', 'geldbord ' + (vier ? 'vier' : 'links')), rechts = vier ? links : maak('ul', 'geldbord rechts'); links.append(...rij.slice(0, 13)); rechts.append(...rij.slice(13)); if (vier) rij.forEach((l, i) => { const k = i < 6 ? 0 : i < 13 ? 1 : i < 20 ? 2 : 3; l.style.gridArea = `${i - [0, 6, 13, 20][k] + 1} / ${k + 1}`; }); let t;
  return { links, rechts, vak: b => rij[BEDRAGEN.indexOf(b)], toon(v, wacht = 0) { clearTimeout(t); const zet = () => rij.forEach((l, i) => { const weg = v.weg?.includes(BEDRAGEN[i]); l.classList.toggle('weg', !!weg); l.classList.toggle('klopt', !weg && ['wissel', 'slot'].includes(v.fase)); }); const nieuw = v.fase === 'hand' && v.hand.open ? rij[BEDRAGEN.indexOf(v.hand.bedrag)] : null; rij.forEach(l => l.classList.toggle('raak', l === nieuw)); if (wacht) t = setTimeout(zet, wacht); else zet(); } };
}

/* het briefje van oma met haar bod. Bij "nee, oma" scheurt het doormidden. */
export function cheque() {
  const e = maak('div', 'cheque'), helft = k => {
    const d = maak('div', 'helft ' + k), kop = maak('div', 'ckop'), aan = maak('b', 'cnaam'), bed = maak('div', 'cbedrag'), o = maak('div', 'conder'), h = maak('div', 'chand'), z = maak('div', 'czegel'); kop.append(aan, maak('small', 'cnr')); h.append(maak('span', '', 'Liefs,'), maak('b', '', 'oma')); o.append(maak('p', 'ctekst'), h); d.append(z, kop, bed, o); return d;
  }; const A = helft('a'), B = helft('b'); B.setAttribute('aria-hidden', 'true'); const st = maak('div', 'cstempel'); e.append(A, B, st); let rol, k = '';
  const vul = (s, t) => e.querySelectorAll(s).forEach(x => { x.textContent = t; });
  return { e, toon(v, direct) {
    const b = v.bod; if (!b) return; vul('.cnaam', v.samen && v.fase !== 'deal' ? 'Lieve schatten,' : 'Lieve ' + v.naam + ','); e.querySelectorAll('.czegel').forEach(z => { z.style.backgroundImage = `url(${new URL(`plaatjes/oma_${DEAL.oma}.webp`, import.meta.url)})`; }); vul('.cnr', 'Bod ' + (b.ronde + 1) + ' van 9'); vul('.ctekst', b.tekst); e.classList.toggle('scheur', v.fase === 'nee'); e.classList.toggle('deal', v.deal === true); st.textContent = v.deal ? DEAL.ja + '!' : '';
    const nk = v.sp.map(p => p.naam).join() + b.ronde + '/' + b.bedrag; if (nk === k) { if (v.fase !== 'bod') { clearInterval(rol); vul('.cbedrag', euro(b.bedrag)); } return; } k = nk; clearInterval(rol); const eind = euro(b.bedrag); e.style.setProperty('--n', Math.max(7, eind.length)); e.classList.remove('vers'); void e.offsetWidth; e.classList.add('vers'); if (direct) return vul('.cbedrag', eind); const t0 = performance.now(); vul('.cbedrag', '€ …');
    rol = setInterval(() => { const t = performance.now() - t0; if (t > 1450) { clearInterval(rol); vul('.cbedrag', eind); e.classList.add('staat'); return; } if (t > 450) vul('.cbedrag', eind.replace(/\d/g, () => Math.floor(Math.random() * 10))); }, 55); e.classList.remove('staat');
  } };
}

/* de ranglijst: top 10, met wie er net speelde in het goud. Staat die niet in de top 10, dan komt zijn plek eronder. */
export function rangbord() {
  const e = maak('section', 'rang'), ol = maak('ol'), kop = maak('h2', '', 'Ranglijst'), onder = maak('div', 'ronder'); e.append(kop, ol, onder); let k = ''; const rij = (tag, plek, x, klas) => { const l = maak(tag, klas); l.append(maak('i', '', plek), maak('span', '', x.n), maak('b', '', euro(x.w))); return l; };
  return { e, toon(g) { const nk = JSON.stringify(g); if (!g || nk === k) return; k = nk; ol.replaceChildren(...g.top.map((x, i) => { const l = rij('li', i + 1, x, x.nu ? 'nu' : ''); l.style.setProperty('--i', g.top.length - i); return l; }), ...Array.from({ length: Math.max(0, 10 - g.top.length) }, (_, i) => rij('li', g.top.length + i + 1, { n: '…', w: 0 }, 'leeg'))); onder.replaceChildren(...g.nu.filter(x => x.plek > 10).map(x => rij('p', x.plek, { n: x.n, w: x.best }, 'nu'))); } };
}
/* één zin over je plek, voor bij de uitslag */
export const plekZin = (x, jij = false) => x.nieuw ? `${jij ? 'Jij komt' : x.n + ' komt'} op plek ${x.plek} van de ranglijst!` : `${jij ? 'Jij blijft' : x.n + ' blijft'} op plek ${x.plek}, met ${euro(x.best)}.`;
/* oma wijst iemand aan: de namen lichten om en om op, steeds langzamer */
export function omaKiest() {
  const e = maak('div', 'omakiest'), n = [maak('b'), maak('b')]; e.append(...n); let v = null; const stap = () => { if (v?.fase !== 'kijk') return; const t = v.pauze ? 9 : (Date.now() - v.van) / 1000, u = Math.min(1, t / 3.7), nog = Math.round(17 * (1 - u) ** 2), wie = (v.kijker + nog) % 2; n.forEach((b, i) => { b.classList.toggle('aan', i === wie); b.classList.toggle('vast', u >= 1 && i === wie); }); }; setInterval(stap, 50);
  return { e, toon(x) { v = x; e.classList.toggle('uit', x.fase !== 'kijk'); if (x.fase === 'kijk') { x.sp.forEach((p, i) => { n[i].textContent = p.naam; }); stap(); } } };
}
