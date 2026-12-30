// Geluid. Elk moment heeft een eigen naam. De versies zijn gekozen door Anas (30 december 2026), zie LEESMIJ.md.
// Bestanden: geluid/<naam>.mp3. Alles is zelf gemaakt, de bron staat in de map bron.
// lus = muziek die rondgaat, met de lengte in seconden. In het bestand zit voor en na de lus een kwart seconde extra, zo hoor je geen naad.
import { DEAL } from './config.js?v=44';
export const GELUID = {
  wacht: { lus: 24.827596, wat: 'Wachten' }, spel: { lus: 33.103447, wat: 'Koffers openen' }, spanning: { lus: 36.923084, wat: 'De laatste rondes' }, bank: { lus: 34.285714, wat: 'Oma rekent en belt' }, einde: { lus: 34.285714, wat: 'Na afloop' },
  intro: {}, gordijn: {}, kies: {}, klik: {}, opbouw: {}, open: {}, goed: {}, slecht: {}, kat: {}, koekoek: {}, bel: {}, hoorn: {}, koffer: {}, scheur: {}, hamer: {}, win: {}, verlies: {}
};
const lees = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, zet = (k, v) => { try { localStorage.setItem(k, v); } catch { } };
let ac, uitG, muzG, vol = lees('deal.vol', DEAL.volume), mvol = lees('deal.mvol', DEAL.muziek), aanK = 'koffer.aan', aan = lees(aanK, { muziek: true, geluid: true }), geladen = null, muz = null, muzT, vast = null, auto = null;
const buf = {}, bezig = {}, loopt = {}, straks = {};
function pak(n) { return bezig[n] ||= (async () => { try { const r = await fetch(new URL(`geluid/${n}.mp3`, import.meta.url)); if (!r.ok) throw Error(r.status); buf[n] = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(await r.arrayBuffer()); const w = straks[n]; delete straks[n]; if (w) for (const [t, o] of w) snd(n, { ...o, van: (o.van || 0) + (performance.now() - t) / 1000 }); } catch (e) { delete bezig[n]; console.warn('Geluid:', n, e); } })(); }
export const laad = () => geladen ||= Promise.all(Object.keys(GELUID).map(n => pak(n)));
const sterkte = () => { if (uitG) uitG.gain.value = aan.geluid ? vol / 50 : 0; if (muzG) { muzG.gain.cancelScheduledValues(0); muzG.gain.value = aan.muziek ? mvol / 50 : 0; } };
export function wek() { try { if (!ac) { ac = new AudioContext(); uitG = ac.createGain(); uitG.connect(ac.destination); muzG = ac.createGain(); muzG.connect(ac.destination); sterkte(); laad(); muziek(auto); } if (ac.state !== 'running') ac.resume(); } catch { } }
/* één geluid spelen. van = seconden dat het al bezig had moeten zijn (negatief = straks), duur = na zoveel seconden zacht uit */
export function snd(n, { van = 0, g = 1, naar = null, duur = 0 } = {}) {
  if (!ac) return null; const b = buf[n]; if (!b) { pak(n); (straks[n] ||= []).push([performance.now(), { van, g, duur }]); return null; } if (van >= b.duration) return null;
  const s = ac.createBufferSource(), a = ac.createGain(), t = ac.currentTime + Math.max(0, -van); s.buffer = b; a.gain.value = g; s.connect(a).connect(naar || uitG); s.start(t, Math.max(0, van)); if (duur) { a.gain.setValueAtTime(g, t + duur - .5); a.gain.linearRampToValueAtTime(0, t + duur); s.stop(t + duur + .02); }
  const x = { s, a }; (loopt[n] ||= new Set()).add(x); s.onended = () => loopt[n].delete(x); return x;
}
export function stil(n, d = .15) { delete straks[n]; if (!ac) return; for (const x of loopt[n] || []) { const t = ac.currentTime; x.a.gain.cancelScheduledValues(t); x.a.gain.setValueAtTime(x.a.gain.value, t); x.a.gain.linearRampToValueAtTime(0, t + d); try { x.s.stop(t + d + .02); } catch { } } }
export function alleStil() { for (const n in GELUID) if (!GELUID[n].lus) stil(n, .1); }
export function muziek(n) {
  auto = n; if (vast !== null) n = vast || null; if (!ac || n === muz) return; clearTimeout(muzT); if (muz) stil(muz, .7); muz = n; if (!n) return;
  const begin = () => { if (muz !== n) return; if (!buf[n]) { pak(n); return muzT = setTimeout(begin, 200); } const x = snd(n, { naar: muzG, van: .25 }); if (x) { x.s.loop = true; x.s.loopStart = .25; x.s.loopEnd = .25 + GELUID[n].lus; } }; begin();
}
export function kiesMuziek(n) { vast = n; muziek(auto); }
/* de muziek even zacht, zodat een belangrijk geluid goed te horen is */
export function demp(d) { if (!muzG || !aan.muziek) return; const t = ac.currentTime, v = mvol / 50, g = muzG.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v * .2, t + .25); g.setValueAtTime(v * .2, t + d); g.linearRampToValueAtTime(v, t + d + 1); }
export const volumes = () => ({ vol, mvol }), staatAan = () => ({ ...aan });
export function zetVolume(v) { vol = v; zet('deal.vol', v); sterkte(); }
export function zetMuziek(v) { mvol = v; zet('deal.mvol', v); sterkte(); }
export function zetAan(wat, ja) { aan = { ...aan, [wat]: ja }; zet(aanK, JSON.stringify(aan)); sterkte(); }
/* een speler op de stream begint zonder geluid, anders komt alles via zijn microfoon dubbel op de stream */
export function streamStand() { aanK = 'koffer.aan.stream'; aan = lees(aanK, { muziek: false, geluid: false }); sterkte(); }
