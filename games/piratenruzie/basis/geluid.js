// Alle geluiden en muziek van Piratenruzie. De klanken zelf staan in klanken.js en muziek.js en worden gekozen op de pagina "Piratenruzie basis".
// start() bij de eerste klik, speel('raak'), speel('blij', .3) voor later, muziek('finale'), muziek(null) voor stilte, zet(false) voor geluid uit, pauze(true).
let ac, uit, muz, fx, nu = null, wil = null, beurt = 0; const buf = {}, laatst = {}, bron = {};
export const staat = { aan: true };
const doos = p => p.then(m => m.default, () => ({})), klanken = doos(import('./klanken.js?v=41')), stukken = doos(import('./muziek.js?v=41'));
const stil = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100);
const lees = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Promise((ja, nee) => { const p = stil.decodeAudioData(a.buffer, ja, nee); p?.catch?.(nee); }); };
klanken.then(async K => { for (const k in K) { bron[k] = K[k]; try { buf[k] = await lees(K[k].d); } catch { } } const M = await stukken; try { if (M.film) buf['m-film'] ||= await lees(M.film.d); } catch { } });
const LUID = { raak: .45, boem: .4, dreun: .45, toeter: .1, tijd: .3, bewijs: .35, afdruk: .35, los: .4, bots: .4, blij: .5, jammer: .5 }, ANDERS = { titel: 'film', intro: 'film', thema: 'film' }, WISSEL = { noot: .06, kraai: .07, plons: .06, bonk: .06, twang: .03, raak: .04 };
export function start() {
  if (ac) { if (ac.state !== 'running') ac.resume?.(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); uit = ac.createGain(); const rem = ac.createDynamicsCompressor(); rem.threshold.value = -8; rem.ratio.value = 8; rem.attack.value = .002; rem.release.value = .18; uit.connect(rem).connect(ac.destination);
    fx = ac.createGain(); muz = ac.createGain(); fx.gain.value = .9; muz.gain.value = MUZ; fx.connect(uit); muz.connect(uit); zet(staat.aan); if (wil) muziek(wil);
  } catch { ac = null; }
}
const MUZ = .5;
export function zet(a) { staat.aan = a; if (ac) uit.gain.setTargetAtTime(a ? 1 : 0, ac.currentTime, .02); }
/* Rekken klinkt door zolang er getrokken wordt: elke speel('rek') houdt hetzelfde geluid nog even vast en maakt het een tikje strakker. */
let trek = null; function rekken(t) {
  const v = bron.rek.v ?? 1; if (trek && t < trek.eind + .02) { const q = trek; q.g.gain.cancelScheduledValues(q.eind); q.eind = Math.max(q.eind, t + .3); q.hoog = Math.min(1.14, q.hoog + .009); q.s.playbackRate.setTargetAtTime(q.hoog, t, .12); q.g.gain.setValueAtTime(v, q.eind); q.g.gain.linearRampToValueAtTime(0, q.eind + .28); q.s.stop(q.eind + .3); return; }
  const s = ac.createBufferSource(), g = ac.createGain(), eind = t + .3; s.buffer = buf.rek; s.loop = true; s.loopStart = .5; s.loopEnd = 3; s.playbackRate.setValueAtTime(.94, t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .09); g.gain.setValueAtTime(v, eind); g.gain.linearRampToValueAtTime(0, eind + .28); s.connect(g).connect(fx); s.start(t, .1 + Math.random() * 2); s.stop(eind + .3); trek = { s, g, eind, hoog: .94 };
}
export function speel(n, na = 0) {
  if (!ac || !staat.aan || !buf[n]) return; const t = ac.currentTime + na; if (Math.abs(t - (laatst[n] ?? -9)) < .025) return; laatst[n] = t; if (n === 'rek') return rekken(t);
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; g.gain.value = bron[n].v ?? 1; if (WISSEL[n]) s.playbackRate.value = 1 + (Math.random() - .5) * 2 * WISSEL[n]; s.connect(g).connect(fx); s.start(t);
  if (LUID[n] && nu) { const m = muz.gain; m.setTargetAtTime(MUZ * LUID[n], t, .03); m.setTargetAtTime(MUZ, t + (n === 'toeter' ? s.buffer.duration * .7 : Math.min(1.4, s.buffer.duration * .5)), .35); }
}
export async function muziek(n) {
  wil = n; const ik = ++beurt; if (!ac) return; const M = await stukken; if (n && !M[n]) n = ANDERS[n] || 'spel'; if (ik !== beurt || nu?.n === n && n) return;
  let b = null; if (n && M[n]) { try { b = buf['m-' + n] ||= await lees(M[n].d); } catch { } if (ik !== beurt) return; }
  const t = ac.currentTime; if (nu) { nu.g.gain.cancelScheduledValues(t); nu.g.gain.setTargetAtTime(0, t, n ? .25 : .4); nu.s.stop(t + 2); nu = null; } if (!b) return;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .1; s.loopEnd = .1 + M[n].l; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(M[n].v ?? 1, t + .08); s.connect(g).connect(muz); s.start(t, .1); nu = { n, s, g };
}
let stilgezet = false; export const pauze = p => { stilgezet = p; if (ac) p ? ac.suspend() : ac.resume(); };
/* Begint de host vanuit zijn hostvenster, dan mag het spelscherm pas geluid maken na een klik op het spelscherm zelf. */
addEventListener('pointerdown', () => { if (ac && !stilgezet && ac.state === 'suspended') ac.resume(); }, true);
