// Kleine onderdelen die op de stream én op de telefoon staan: de borden met bedragen, het briefje van oma en het logo.
import { BEDRAGEN, euro } from './regels.js?v=43';
import { DEAL } from './config.js?v=43';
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
    const b = v.bod; if (!b) return; vul('.cnaam', 'Lieve ' + v.naam + ','); e.querySelectorAll('.czegel').forEach(z => { z.style.backgroundImage = `url(${new URL(`plaatjes/oma_${DEAL.oma}.webp`, import.meta.url)})`; }); vul('.cnr', 'Bod ' + (b.ronde + 1) + ' van 9'); vul('.ctekst', b.tekst); e.classList.toggle('scheur', v.fase === 'nee'); e.classList.toggle('deal', v.deal === true); st.textContent = v.deal ? DEAL.ja + '!' : '';
    const nk = v.naam + b.ronde + b.bedrag; if (nk === k) { if (v.fase !== 'bod') { clearInterval(rol); vul('.cbedrag', euro(b.bedrag)); } return; } k = nk; clearInterval(rol); const eind = euro(b.bedrag); e.style.setProperty('--n', Math.max(7, eind.length)); e.classList.remove('vers'); void e.offsetWidth; e.classList.add('vers'); if (direct) return vul('.cbedrag', eind); const t0 = performance.now(); vul('.cbedrag', '€ …');
    rol = setInterval(() => { const t = performance.now() - t0; if (t > 1450) { clearInterval(rol); vul('.cbedrag', eind); e.classList.add('staat'); return; } if (t > 450) vul('.cbedrag', eind.replace(/\d/g, () => Math.floor(Math.random() * 10))); }, 55); e.classList.remove('staat');
  } };
}
