// Telepathie: de vijf camera's groot op een rij (speler 1, 2, host, 3, 4). Het beeld komt uit de gedeelde camera.js.
import { cameras } from '../../basis/camera.js?v=41';
const MIC = '<span class="mic"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/><path class="streep" d="M4 3 20 21"/></svg><span></span></span>', knop = w => document.querySelector(`#camerabalk [data-wie="${w}"]`) || document.querySelector(`.kamera[data-wie="${w}"]`);
export class Vijf {
  constructor(plek, P) {
    this.vak = []; this.woord = [0, 1, 2, 3].map(i => { const e = document.createElement('div'); e.className = `zeg c${i} t${i >> 1}`; e.append(document.createElement('span')); plek.append(e); return e; }); [0, 1, 'host', 2, 3].forEach(w => {
      const e = document.createElement('button'), i = w === 'host' ? 4 : w; e.type = 'button'; e.className = i === 4 ? 'cam host' : `cam c${i} t${i >> 1}`; e.innerHTML = `<img alt="">${MIC}<i class="stand"></i><b></b>`;
      cameras.ook(w, e); this.vak[i] = e; plek.append(e); e.querySelector('img').src = i === 4 ? '' : P['p' + i]; e.addEventListener('click', () => this.balk?.[w]?.click());
    });
    addEventListener('piratenruzie:mic', q => this.vak.forEach((e, i) => { const a = i === 4 || q.detail.aan[i] !== false; e.classList.toggle('hoor', a); e.querySelector('.mic span').textContent = a ? 'Microfoon aan' : 'Microfoon uit'; }));
    const zoek = () => { const b = document.querySelectorAll('.kamera[data-wie]'); if (!b.length) return setTimeout(zoek, 60); this.balk = {}; b.forEach(k => { this.balk[k.dataset.wie] = k; }); this.vak[4].querySelector('img').src = this.balk.host.querySelector('img').src; }; zoek();
  }
  /* aan: groot op een rij en de balk weg; uit: gewoon de gedeelde balk onder in beeld */
  groot(aan) { document.body.classList.toggle('vijf', aan); cameras.stand(aan ? 'uit' : 'balk'); }
  /* de host krijgt dezelfde tag als in de camerabalk */
  namen(n) { this.vak.forEach((e, i) => { if (i < 4) e.querySelector('b').textContent = n[i]; }); const zet = () => { const b = this.balk?.host.querySelector('b'); if (!b) return setTimeout(zet, 80); const q = this.vak[4].querySelector('b'); q.className = b.className; q.innerHTML = b.innerHTML; }; zet(); }
  rol(i, tekst = '', soort = '') { const e = this.vak[i]; e.querySelector('.stand').textContent = tekst; for (const k of ['bezig', 'klaar']) e.classList.toggle(k, soort === k); }
/* het antwoord staat onder de camera; lange antwoorden worden kleiner of komen op twee regels, nooit midden in een woord afgebroken */
  zei(i, tekst = '') { const e = this.woord[i], w = String(tekst).split(' '); let regels = [tekst]; if (tekst.length > 13 && w.length > 1) { let best = 99; for (let k = 1; k < w.length; k++) { const a = w.slice(0, k).join(' '), b = w.slice(k).join(' '), m = Math.max(a.length, b.length); if (m < best) { best = m; regels = [a, b]; } } } const l = Math.max(...regels.map(q => q.length), 1); e.firstChild.textContent = regels.join('\n'); e.style.setProperty('--fs', Math.min(regels.length > 1 ? 2.7 : 4.4, 45 / l).toFixed(2)); e.style.setProperty('--fp', Math.min(regels.length > 1 ? 4 : 5.6, 64 / l).toFixed(2)); e.classList.toggle('aan', !!tekst); }
  leeg() { for (let i = 0; i < 4; i++) { this.rol(i); this.zei(i); } this.groot(false); }
}
