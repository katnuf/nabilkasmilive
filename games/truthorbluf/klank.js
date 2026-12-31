// Geluid. Elk geluid is een mp3 in de map geluid: vervang het bestand en het klinkt meteen anders. g = hoe hard, lus = muziek die rondgaat (lengte in seconden, met een kwart seconde extra ervoor en erna).
// Alles is eigen werk, gemaakt met vrije opnames van echte instrumenten (VSCO 2 CE en VCSL, CC0).
export const GELUID = {
  // muziek: wachtkamer, elke plek zijn eigen muziek, de laatste tellen om te kiezen, en na afloop
  wacht: { lus: 19.2 }, west: { lus: 60 / 88 * 32 }, show: { lus: 60 / 112 * 32 }, maffia: { lus: 60 / 84 * 32 }, kluis: { lus: 60 / 126 * 32 }, haast: { lus: 60 / 140 * 32 }, einde: { lus: 60 / 118 * 32 },
  // de intro en de kluisdeur lopen gelijk met het beeld (toneel.js)
  intro: { g: .75 }, cut: { g: .8 }, truth: { g: .8 }, bluf: { g: .85 }, finale: { g: .9 }, klep: { g: .8 }, klik: { g: .6 },
  vs: { g: .8 }, tik: { g: .5 }, tel: { g: .6 }, kling: { g: .65 }, plop1: { g: .6 }, plop2: { g: .6 }, plop3: { g: .6 }, knop: { g: .5 }, gong: { g: .7 },
  ruilA: { g: .75 }, houA: { g: .75 }, zoef: { g: .6 }, dreun: { g: .7 }, trom: { g: .8 }, open: { g: .8 }, goud: { g: .85 }, door: { g: .75 }, win: { g: .9 }
};
let dicht = false, ac, fx, muz, vol = 70, mvol = 40, geladen = null, nu = null, wil = null, wacht; const buf = {};
try { const s = JSON.parse(localStorage.getItem('truthorbluf-vol')); if (s) [vol, mvol] = s; } catch { }
async function pak(n) { try { const r = await fetch(new URL(`geluid/${n}.mp3`, import.meta.url)); if (!r.ok) throw Error(r.status); buf[n] = await new (self.OfflineAudioContext || self.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(await r.arrayBuffer()); } catch (e) { console.warn('Geluid:', n, e); } }
export const laad = () => geladen ||= Promise.all(Object.keys(GELUID).map(pak));
export function wek() { try { if (!ac) { ac = new (self.AudioContext || self.webkitAudioContext)(); const rem = ac.createDynamicsCompressor(); rem.threshold.value = -9; rem.ratio.value = 7; rem.connect(ac.destination); fx = ac.createGain(); muz = ac.createGain(); fx.connect(rem); muz.connect(rem); zetVolume(vol, mvol); laad(); const w = wil; wil = null; muziek(w); } if (ac.state !== 'running') ac.resume().catch(() => { }); } catch (e) { console.warn(e); } }
/* alles uit of weer aan, met de geluidsknop op een telefoon */
export function stil(ja) { dicht = ja; if (ac) zetVolume(vol, mvol); }
export function snd(n, na = 0) { if (dicht || !ac || !buf[n] || ac.state !== 'running') return; const s = ac.createBufferSource(), a = ac.createGain(); s.buffer = buf[n]; a.gain.value = GELUID[n].g ?? 1; s.connect(a).connect(fx); s.start(ac.currentTime + Math.max(0, na)); }
export function muziek(n) { if (n === wil) return; wil = n; clearTimeout(wacht); if (!ac) return; const t = ac.currentTime; if (nu) { nu.a.gain.cancelScheduledValues(t); nu.a.gain.setTargetAtTime(0, t, .22); nu.s.stop(t + 1.2); nu = null; } if (!n) return; const begin = () => { if (wil !== n) return; if (!buf[n]) return wacht = setTimeout(begin, 250); const s = ac.createBufferSource(), a = ac.createGain(), g = GELUID[n]; s.buffer = buf[n]; s.loop = true; s.loopStart = .25; s.loopEnd = .25 + g.lus; a.gain.setValueAtTime(0, ac.currentTime); a.gain.linearRampToValueAtTime(g.g ?? 1, ac.currentTime + .35); s.connect(a).connect(muz); s.start(0, .25); nu = { s, a }; }; begin(); }
export const volumes = () => [vol, mvol];
export function zetVolume(v, m) { vol = v; mvol = m; try { localStorage.setItem('truthorbluf-vol', JSON.stringify([v, m])); } catch { } if (ac) { fx.gain.value = dicht ? 0 : v / 60; muz.gain.value = dicht ? 0 : m / 80; } }
