// Geluid van de studio. Alle geluiden zijn eigen werk en staan in de map geluid. Welke versie je hoort (A, B of C) staat in config.js.
// De TikTok-versie is altijd stil. Op de telefoon van een speler klinkt alleen wat bij de show hoort: geen muziek onder het praten,
// en niks tijdens een spel, want anders hoort zijn microfoon het. Met het luidsprekertje zet hij het uit.
let ac, uitG, muzG, vol = SNOR.volume, mvol = SNOR.muziek, stom = false, oorAan = true;
const OOR = ['intro', 'naam', 'ronde', 'stem', 'span', 'blijft', 'weg', 'onthul', 'finale', 'geld', 'licht'], magK = n => !stom && (!speler || oorAan && OOR.includes(n) && V?.fase !== 'spel');
try { vol = JSON.parse(localStorage.getItem('snor.vol')) ?? vol; mvol = JSON.parse(localStorage.getItem('snor.mvol')) ?? mvol; } catch { }
const buf = {}, loopt = {}, LUS = { wacht: 19.2, spel: 19.2, overleg: 19.2, finale: 9.6 };
const wakeAudio = () => { try { if (!ac) { ac = new AudioContext(); uitG = ac.createGain(); uitG.gain.value = vol / 50; uitG.connect(ac.destination); muzG = ac.createGain(); muzG.gain.value = mvol / 50; muzG.connect(ac.destination); if (!stom) laadGeluid(); } ac.resume(); } catch { } };
function zetVolume(v) { vol = v; try { localStorage.setItem('snor.vol', v); } catch { } if (uitG) uitG.gain.value = v / 50; }
function zetMuziek(v) { mvol = v; try { localStorage.setItem('snor.mvol', v); } catch { } if (muzG) muzG.gain.value = v / 50; }
const pakGeluid = (n, stijl = SNOR.geluid[n]) => fetch(`geluid/${n}${stijl}.mp3?v=35`).then(r => { if (!r.ok) throw Error(n); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).then(b => { buf[n] = b; }).catch(e => console.warn('Geluid:', e));
let geladen; const laadGeluid = () => geladen ||= Promise.all(Object.keys(SNOR.geluid).filter(n => !speler || OOR.includes(n)).map(n => pakGeluid(n)));

/* één geluid spelen; van = aantal seconden dat het al bezig had moeten zijn */
function snd(n, { van = 0, g = 1, naar = uitG } = {}) {
  if (!ac || !magK(n) || !buf[n] || naar === uitG && !vol || van >= buf[n].duration) return null;
  const s = ac.createBufferSource(), a = ac.createGain(); s.buffer = buf[n]; a.gain.value = g; s.connect(a).connect(naar); s.start(ac.currentTime + Math.max(0, -van), Math.max(0, van)); const x = { s, a, n }; (loopt[n] ||= new Set()).add(x); s.onended = () => loopt[n].delete(x); return x;
}
/* zacht stoppen */
function stil(n, d = .12) { for (const x of loopt[n] || []) { const t = ac.currentTime; x.a.gain.cancelScheduledValues(t); x.a.gain.setValueAtTime(x.a.gain.value, t); x.a.gain.linearRampToValueAtTime(0, t + d); try { x.s.stop(t + d + .02); } catch { } } }

/* achtergrondmuziek: elke lus loopt uit onder de volgende, zo hoor je geen naad. In de wachtkamer valt er na twee rondjes even stilte. */
let muz = null, muzT, muzN = 0;
function muziek(n) {
  if (!ac || stom) return; if (n && !magK(n)) n = null; if (n === muz) return; clearTimeout(muzT); if (muz) stil(muz, .9); muz = n; muzN = 0; if (!n) return;
  let op = ac.currentTime + .15; const ronde = () => { if (muz !== n) return; if (buf[n]) { if (!(n === 'wacht' && muzN % 3 === 2) && mvol) snd(n, { van: Math.min(0, ac.currentTime - op), naar: muzG }); muzN++; op += LUS[n]; } else op = ac.currentTime + .4; muzT = setTimeout(ronde, Math.max(100, (op - ac.currentTime - .5) * 1000)); }; ronde();
}
