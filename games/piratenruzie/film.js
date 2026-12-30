// De filmpjes op de telefoon: staande versies (9:16) van de animaties, vooraf opgenomen uit dezelfde 3D (scripts/piratenruzie/film.py).
// De telefoon haalt ze meteen bij het openen op en speelt ze zelf af. Zo loopt er nooit iets vast op een trage verbinding.
// Komt iemand halverwege binnen, dan begint het filmpje op het goede moment.
import { maak } from './gedeeld.js?v=44';
const FILMS = ['intro', 'r1', 'feest-k', 'feest-b', 'r2', 'tong-k', 'tong-b', 'tong-g', 'r3', 'r4', 'r5', 'r6', 'zink-k', 'zink-b', 'win-k', 'win-b'], bron = {}, eerst = [];
const adres = n => `staand/${n}.mp4?v=44`, rust = ms => new Promise(ok => setTimeout(ok, ms));
export const STIL = n => `staand/stil/${{ 'tong-k': 'r2', 'tong-b': 'r2', 'tong-g': 'r2', 'zink-k': 'lucht', 'zink-b': 'lucht' }[n] || n}.webp?v=44`;
let bezig = null;
export function haalFilms() { // een voor een, wat het eerst nodig is gaat voor
  return bezig ||= (async () => { let mis = 0; for (;;) { const n = eerst.find(q => !bron[q]) || FILMS.find(q => !bron[q]); if (!n) return; try { const r = await fetch(adres(n)); if (!r.ok) throw Error(r.status); bron[n] = URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: 'video/mp4' })); mis = 0; } catch (e) { console.warn('Film:', n, e.message); if (++mis > 40) return; await rust(Math.min(8000, 800 * mis)); } } })();
}
export function maakFilm(vak, nu) {
  const stil = maak('img', 'stil'), v = maak('video'); stil.alt = ''; v.muted = v.defaultMuted = v.playsInline = true; v.preload = 'auto'; v.disablePictureInPicture = true; for (const k of ['muted', 'playsinline', 'webkit-playsinline']) v.setAttribute(k, ''); vak.prepend(stil, v);
  let F = null, klok = 0, uit = 0;
  const speel = () => { if (F?.n && v.paused && !v.ended) v.play().catch(() => { }); };
  /* pas laten zien als het eerste beeld er echt is, anders flitst het zwart */
  const zichtbaar = () => { if (F?.n && !v.paused) v.classList.add('loopt'); };
  v.addEventListener('playing', () => { if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(zichtbaar); else setTimeout(zichtbaar, 60); }); addEventListener('pointerdown', speel); document.addEventListener('visibilitychange', () => { if (!document.hidden) { gelijk(); speel(); } });
  function gelijk() { if (!F?.n || F.lus || !v.duration) return; const t = (nu() - F.e) / 1000; if (t < v.duration - .1 && Math.abs(v.currentTime - t) > .6) v.currentTime = Math.max(0, t); }
  v.addEventListener('loadedmetadata', gelijk);
  v.addEventListener('error', () => { if (F?.n && v.src.startsWith('blob:')) { v.src = adres(F.n); speel(); } });      // lukt het niet uit het geheugen, dan gewoon vanaf de site
  return {
    /* f = { n: naam, e: begin, lus } of { stil: naam } voor alleen een plaatje */
    toon(f) {
      clearTimeout(uit); const s = f.stil || f.n; if (F && F.n === f.n && F.stil === f.stil && (F.lus || F.e === f.e)) return; const wissel = F?.n !== f.n || !f.lus; F = f; stil.src = STIL(s); if (!wissel) return;
      v.classList.remove('loopt'); clearInterval(klok); if (!f.n) { v.pause(); v.removeAttribute('src'); v.load(); return; }
      if (!bron[f.n]) eerst.unshift(f.n); v.loop = !!f.lus; v.src = bron[f.n] || adres(f.n); v.currentTime = 0; speel(); klok = setInterval(() => { gelijk(); speel(); }, 400);
    },
    weg() { if (!F) return; F = null; clearInterval(klok); uit = setTimeout(() => { v.pause(); v.classList.remove('loopt'); v.removeAttribute('src'); v.load(); }, 400); },      // meteen loslaten: een telefoon heeft maar weinig geheugen voor video
    get tijd() { return F?.n && !F.lus ? (nu() - F.e) / 1000 : 0; }, video: v
  };
}
