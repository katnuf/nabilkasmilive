/* Muziek en mixer. Het geluid komt uit het beeldvenster, de knoppen staan in het losse mixervenster. Elk liedje is een naadloze lus: vooraan en achteraan zit een stukje extra, zodat hij midden in de noot rond kan. */
import { el } from './beeld.js?v=2';
export const LIEDJES = [
  ['Spannend', { verhoor: ['Verhoorkamer', 'Een klok, een hartslag en losse pianonoten.', 75.78947], spoor: ['Op het spoor', 'Snelle strijkers en trommels, de zaak loopt.', 64], tenen: ['Op je tenen', 'Sluipend en een beetje grappig.', 71.11111] }],
  ['Vrolijk', { zon: ['Zonnestraal', 'Snaren, handgeklap en fluit.', 71.11111], swing: ['Swing', 'Piano, klarinet en blazers.', 69.56522], strand: ['Strandtent', 'Marimba en bongo’s.', 76.8] }],
  ['Achtergrond', { avond: ['Late avond', 'Lofi, rustig ritme.', 75.78947], haard: ['Haardvuur', 'Harp, piano en cello.', 78.26087], nacht: ['Nachtrit', 'Rustige groove, fijn om over te praten.', 83.47826] }]
];
export function maakMix(R) {   // R = het blok met de knoppen; dat verhuist naar het mixervenster en weer terug
  const $ = id => R.querySelector('#' + id);
  const KAN = { muziek: ['Muziek', 44], sfeer: ['Sfeer', 12], effect: ['Effecten', 51], gast: ['Gast', 90], alles: ['Alles', 80] };
  let ac, G = {}, M = {}, nu = null, bron = null, cache = {}, beurt = 0; const std = Object.fromEntries(Object.entries(KAN).map(([k, v]) => [k, { v: v[1], uit: false }]));
  try { for (const [k, v] of Object.entries(JSON.parse(localStorage.getItem('verhalen.mixer')) || {})) if (std[k] && v.v >= 0 && v.v <= 100) std[k] = { v: +v.v, uit: !!v.uit }; } catch { }
  const sterk = k => std[k].uit ? 0 : (std[k].v / 100) ** 1.7 * (k === 'alles' ? 1.45 : 1.6);
  const alle = Object.assign({}, ...LIEDJES.map(g => g[1])), api = { op: {}, start, kijkGast, get ac() { return ac; }, bus: k => G[k], get muziek() { return nu; } };
  function start() {
    if (!ac) {
      ac = new AudioContext(); const lim = ac.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 6; lim.connect(ac.destination);
      for (const k of ['alles', 'muziek', 'sfeer', 'effect', 'gast']) { G[k] = ac.createGain(); G[k].gain.value = sterk(k); const m = M[k] = ac.createAnalyser(); m.fftSize = 1024; G[k].connect(m); if (k !== 'gast') G[k].connect(k === 'alles' ? lim : G.alles); }   // de stem van de gast speelt uit zijn eigen video, hier alleen voor het metertje
    }
    ac.resume(); return ac;
  }
  let gastB = null;
  function kijkGast(st) { gastB?.disconnect(); gastB = null; if (st?.getAudioTracks().length && ac) { gastB = ac.createMediaStreamSource(st); gastB.connect(G.gast); } }
  async function haal(n) { return cache[n] ||= fetch(new URL(`muziek/${n}.mp3?v=2`, import.meta.url)).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).catch(e => { delete cache[n]; throw e; }); }
  function stil(b, d) { if (!b) return; const t = ac.currentTime; b.g.gain.cancelScheduledValues(t); b.g.gain.setTargetAtTime(0, t, d / 3); b.s.stop(t + d + .3); }
  async function speel(n) {
    start(); const mijn = ++beurt; nu = n; toon(true); let b; try { b = await haal(n); } catch (e) { console.warn('Muziek:', e); if (mijn === beurt) { nu = null; toon(); $('mNu').textContent = 'Dit liedje laadt niet. Probeer het nog een keer.'; } return; }
    if (mijn !== beurt) return; stil(bron, 1.1); const s = ac.createBufferSource(), g = ac.createGain(), L = alle[n][2]; s.buffer = b; s.loop = true; s.loopStart = .12; s.loopEnd = .12 + L; g.gain.value = 0; g.gain.setTargetAtTime(1, ac.currentTime, .12); s.connect(g).connect(G.muziek); s.start(0, .25); bron = { s, g };
    for (const k of Object.keys(cache)) if (k !== n) delete cache[k]; toon(); api.op.muziek?.();
  }
  function stop() { beurt++; nu = null; stil(bron, .9); bron = null; toon(); api.op.muziek?.(); }
  let laatst = 'verhoor';
  function toon(laadt) {
    if (nu) laatst = nu; R.querySelectorAll('#mLijst button').forEach(b => b.setAttribute('aria-pressed', b.dataset.n === nu)); $('mSpeel').textContent = nu ? 'Stop muziek' : 'Speel muziek'; $('mSpeel').classList.toggle('licht', !!nu);
    $('mNu').replaceChildren(el('b', {}, alle[laatst][0]), laadt ? 'Even laden…' : nu ? alle[nu][1] + ' Blijft spelen tot je stopt.' : alle[laatst][1]);
  }
  $('mSpeel').onclick = () => nu ? stop() : speel(laatst);
  $('mLijst').append(...LIEDJES.map(([soort, l]) => el('div', {}, el('h3', {}, soort), ...Object.entries(l).map(([n, v]) => { const b = el('button', { type: 'button', textContent: v[0], onclick: () => nu === n ? stop() : speel(n) }); b.dataset.n = n; b.setAttribute('aria-pressed', false); return b; }))));
  const bewaar = () => { try { localStorage.setItem('verhalen.mixer', JSON.stringify(std)); } catch { } }, zet = k => { const c = std[k], r = $('v-' + k), u = $('u-' + k); r.value = c.v; r.style.setProperty('--v', c.v + '%'); r.closest('.kan').classList.toggle('dicht', c.uit); $('g-' + k).textContent = c.uit ? 'uit' : c.v; u.setAttribute('aria-pressed', c.uit); u.textContent = c.uit ? 'Uit' : 'Aan'; if (G[k] && k !== 'gast') G[k].gain.setTargetAtTime(sterk(k), ac.currentTime, .03); if (k === 'gast' || k === 'alles') api.op.gast?.(api.gastSterk()); };
  api.gastSterk = () => std.gast.uit || std.alles.uit ? 0 : Math.min(1, (std.gast.v / 90) ** 1.7 * (std.alles.v / 80) ** 1.7);
  $('mix').append(...Object.entries(KAN).map(([k, v]) => { const r = el('input', { type: 'range', min: 0, max: 100, id: 'v-' + k, oninput: () => { start(); std[k] = { v: +r.value, uit: false }; zet(k); bewaar(); } }); return el('div', { class: 'kan', id: 'k-' + k, hidden: k === 'gast' }, el('label', { for: 'v-' + k }, v[0]), el('output', { id: 'g-' + k }), r, el('i', { class: 'meter', id: 'm-' + k }), el('button', { type: 'button', id: 'u-' + k, 'aria-label': v[0] + ' dempen', onclick: () => { start(); std[k].uit = !std[k].uit; zet(k); bewaar(); } })); }));
  Object.keys(KAN).forEach(zet); toon();
  const buf = new Float32Array(1024), P = {};
  setInterval(() => { if (ac?.state !== 'running') return; for (const k in M) { M[k].getFloatTimeDomainData(buf); let p = 0; for (const x of buf) p = Math.max(p, Math.abs(x)); const db = Math.max(0, Math.min(1, 1 + 20 * Math.log10(p + 1e-6) / 42)); P[k] = Math.max(db, (P[k] || 0) - .05); $('m-' + k).style.setProperty('--m', P[k].toFixed(3)); } }, 50);
  return Object.assign(api, { speel, stop, std });
}
