// Gedeeld door speler, host en telefoonversie: tekenen van de studio, geluid, camera.
const $ = id => document.getElementById(id);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SNORIMG = '<img class="snor" src="snor.webp" alt="" width="560" height="282">';

const MIC = $('micAlle').innerHTML;
const HART = '<svg class="hart" viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21C5 15.5 1 11.7 1 7a6 6 0 0 1 11-3.3A6 6 0 0 1 23 7c0 4.700-4 8.500-11 14Z"/></svg>';

// Drie spelers naast elkaar: camera met daaronder de seconden en de naam.
$('stoelen').innerHTML = [0, 1, 2].map(i => `<div class="stoel" id="s${i}"><div class="si"><div class="cam"><video id="v${i}" autoplay playsinline></video><div class="gezicht" hidden>${SNORIMG}</div><p id="p${i}">Vrije plek</p><em class="pog" hidden></em><strong class="pasT">Pas</strong><span class="harten" hidden></span><i class="glans"></i><button type="button" class="mic" data-i="${i}" hidden>${MIC}</button></div>
  <div class="plint"><b class="tijd"></b></div><div class="naam"><span class="nm"></span></div></div></div>`).join('');

// S komt altijd van de host. Hier wordt alleen getekend.
let S = null, sT = 0;   // sT = moment waarop S binnenkwam
const over = i => {   // seconden van speler i, nu
  const p = S?.sp[i]; if (!p) return 0;
  const k = S.klok; if (!k.run || S.beurt !== i) return p.t;
  return Math.max(0, p.t - Math.max(0, Date.now() - sT - k.straks) / 1000);
};
function zetS(nieuw) { S = nieuw; sT = Date.now(); }
const nm = i => esc(S.sp[i]?.naam || (i === S.eruit && S.afval) || 'Speler ' + (i + 1));

function wandHtml(ik) {
  const c = S.cfg, v = S.v, kop = (l, r) => `<div class="kop"><b>${l}</b><span>${r || ''}</span></div>`;
  const wie = S.beurt >= 0 && !S.klaar ? (S.beurt === ik ? 'Jij bent aan de beurt' : nm(S.beurt) + ' is aan de beurt') : S.volgt >= 0 ? `Volgende ${S.fase === 'r2' ? 'puzzel' : 'vraag'}: ${S.volgt === ik ? 'jij!' : nm(S.volgt)}` : '';
  switch (S.fase) {
    case 'wacht': return `<div class="mid"><h2>${esc(S.tekst)}</h2>${SNORIMG}</div>`;
    case 'intro': { const n = S.sp.filter(Boolean).length; return `<div class="mid"><h2>${n ? 'Welkom in de studio' : 'Wie is de slimste drerrie?'}</h2><p>${n === 3 ? 'Alle spelers zijn er. We kunnen beginnen!' : n ? `Nog ${3 - n} ${n === 2 ? 'plek' : 'plekken'} vrij` : 'Drie spelers, drie rondes, één winnaar.'}</p>${SNORIMG}</div>`; }
    case 'r1i': return `<div class="mid"><h3>Ronde 1</h3><h2>Weet je het of pas je?</h2><p>${c.vragen} vragen. Goed is ${c.goed} seconden erbij. Nadenken kost tijd.</p></div>`;
    case 'r2i': return `<div class="mid"><h3>Ronde 2</h3><h2>De puzzel</h2><p>Zoek 3 keer 4 woorden die bij elkaar horen. Elk verband is ${c.verband} seconden erbij. Je hebt ${c.hartjes} hartjes: zijn ze op, dan pas je.${S.sp.filter(Boolean).length > 2 ? ' Daarna valt er iemand af.' : ''}</p></div>`;
    case 'uit': return `<div class="mid"><h3>Einde van ronde 2</h3><h2>Wie heeft de minste seconden?</h2>${SNORIMG}</div>`;
    case 'zoek': return `<div class="mid"><h3>Wie valt er af?</h3><h2>Het is…</h2>${SNORIMG}</div>`;
    case 'dag': return `<div class="mid"><h3>Helaas, je ligt eruit</h3><h2 class="wint">${nm(S.eruit)}</h2><p>Goed gespeeld! Nog een laatste woord?</p></div>`;
    case 'weg': return `<div class="mid"><h3>Bedankt voor het spelen</h3><h2 class="wint">Dag ${nm(S.eruit)}!</h2></div>`;
    case 'r3i': return `<div class="mid"><h3>De finale</h3><h2>Wat weet jij van…?</h2><p>Elk goed antwoord kost je tegenstander ${c.aftrek} seconden. Wie op 0 staat, verliest.</p></div>`;
    case 'einde': return `<div class="mid"><h3>De Slimste Drerrie ter Wereld is</h3><h2 class="wint">${nm(S.win)}</h2>${S.slot ? `<small class="slot">${S.slot.w ? `Winnende woord: <b>${esc(S.slot.w)}</b> (${esc(S.slot.o)})` : `De tijd van ${esc(S.slot.n)} was op`}</small>` : ''}${S.prijs ? `<p>Gewonnen: ${esc(S.prijs)}</p>` : SNORIMG}</div>`;
    case 'r1': return kop(`Vraag ${S.qi + 1} van ${S.qn}`, wie) + `<div class="mid"><h2 class="vr ${v.tekst.length > 75 ? 'lang' : ''}">${esc(v.tekst)}</h2>${v.antw ? `<div class="antw">${esc(v.antw)}</div>` : ''}</div>`;
    case 'r2': {
      const mij = S.beurt === ik && !S.klaar;
      return kop(`Puzzel ${S.qi + 1} van ${S.qn}`, wie) + `<div class="gr">${v.woorden.map((w, i) => { const g = v.groep[i]; return `<button type="button" data-w="${i}" class="${g >= 0 ? 'g' + g : S.sel?.includes(i) ? 'sel' : ''}" ${mij && g < 0 ? '' : 'disabled'}><span style="--n:${Math.max(7, w.length)}">${esc(w)}</span></button>`; }).join('')}</div><div class="vb">${v.namen.map((n, i) => `<b class="${n ? 'g' + i : ''}">${n ? esc(n) : '?'}</b>`).join('')}</div>`;
    }
    case 'r3': return kop('Wat weet jij van…', wie) + `<div class="mid"><h2 class="ond" style="--l:${v.tekst.length + 1}">${esc(v.tekst)}?</h2></div><div class="fin">${v.slots.map((s, i) => `<b class="${v.wie[i] != null ? 'ok' : s ? 'mis' : ''}" style="--l:${Math.max(1, ...(s || '').split(/[ -]/).map(w => w.length))}">${s ? esc(s) : ''}</b>`).join('')}</div>`;
  }
  return '';
}
let wK = '', tikT, tikS = -1, tikB = -1, zT;
// Spanning voordat iemand afvalt: een spot die langs de spelers gaat, steeds langzamer, en bij de verliezer stopt
function zoeklicht() {
  if (S.fase !== 'zoek') { clearTimeout(zT); zT = 0; document.querySelectorAll('.spot').forEach(e => e.classList.remove('spot')); return; } if (zT) return;
  const l = [0, 1, 2].filter(i => S.sp[i]), N = 17, k0 = ((l.indexOf(S.eruit) - (N - 1)) % l.length + l.length) % l.length; let k = 0;
  (function stap() { document.querySelectorAll('.spot').forEach(e => e.classList.remove('spot')); $('s' + l[(k0 + k) % l.length]).classList.add('spot'); if (++k < N) zT = setTimeout(stap, 90 + k * k * 1.05); })();
}
// Animatie voor elke ronde: eerst het logo, dan de naam van de ronde, met een deuntje
let introF = null, introT;
function introUit() { introF = null; clearTimeout(introT); $('intro').hidden = true; $('intro').innerHTML = ''; }
function introAan(r) {
  const [a, b] = { r1i: ['Ronde 1', 'De vragen'], r2i: ['Ronde 2', 'De puzzel'], r3i: ['De finale', 'Wat weet jij van…?'] }[r] || []; if (!a) return;
  introUit(); introF = r; $('intro').className = r === 'r3i' ? '' : 'kort'; $('intro').innerHTML = `<div class="stralen"></div><div class="io"><img src="logo.webp" alt=""><strong>${a}</strong><span>${b}</span></div>`; $('intro').hidden = false; introT = setTimeout(introUit, r === 'r3i' ? 4900 : 3400);
}
function drawStudio(ik = -1) {
  const h = wandHtml(ik); if (h !== wK) { wK = h; $('wandIn').innerHTML = h; }
  $('stage').dataset.f = S.fase; const n = S.sp.filter(Boolean).length; $('stage').dataset.n = n;
  for (let i = 0; i < 3; i++) {
    const p = S.sp[i], e = $('s' + i), aan = S.beurt === i && !S.klaar, over = ['dag', 'weg'].includes(S.fase);
    e.hidden = !p && !['intro', 'wacht'].includes(S.fase);
    for (const [c, w] of Object.entries({ aan, leeg: !p, dicht: !!p?.dicht, gepast: !aan && !S.klaar && !!S.gepast?.includes(i) && S.pog?.i !== i, wint: S.fase === 'einde' && S.win === i, volgt: S.volgt === i, stil: !!p?.stil, af: over && S.eruit === i, rust: over && S.eruit !== i, vliegt: S.fase === 'weg' && S.eruit === i })) e.classList.toggle(c, w);
    e.querySelector('.nm').textContent = p ? p.naam : 'Vrij'; e.querySelector('.gezicht').hidden = !p?.test;
    const mic = e.querySelector('.mic'); mic.hidden = !p || p.test || (!mic.onclick && !p.stil); mic.ariaLabel = p?.stil ? p.naam + ' weer laten praten' : (p?.naam || '') + ' dempen';
    const h = e.querySelector('.harten'), hv = S.fase === 'r2' && aan ? S.hart ?? 0 : -1; if (h.dataset.h !== String(hv)) { h.dataset.h = hv; h.hidden = hv < 0; h.innerHTML = hv < 0 ? '' : Array.from({ length: S.cfg.hartjes }, (_, k) => k < hv ? HART : HART.replace('"hart"', '"hart op"')).join(''); }
    const pg = S.pog?.i === i && !S.klaar ? S.pog : null, em = e.querySelector('.pog'); em.hidden = !pg; if (pg) em.textContent = pg.tekst;
    const t = !p ? 'Vrije plek' : p.dicht ? 'Even verborgen' : p.weg ? 'Even weg…' : p.camUit ? 'Camera of microfoon uit' : ''; if (e.dataset.t !== t) { e.dataset.t = t; $('p' + i).textContent = t; $('p' + i).hidden = !t; }
  }
  zoeklicht(); if (introF && introF !== S.fase) introUit();
  clearInterval(tikT); tik(); if (S.klok?.run) tikT = setInterval(tik, 100);
}
function tik() {
  for (let i = 0; i < 3; i++) {
    const p = S.sp[i], n = Math.ceil(over(i)), e = $('s' + i), b = e.querySelector('.tijd'), t = p ? String(n) : ''; if (b.textContent !== t) b.textContent = t;
    const loopt = !!S.klok?.run && S.beurt === i, bijna = loopt && n <= 10; e.classList.toggle('bijna', bijna);
    if (loopt && tikB === i && n < tikS && n > 0) snd(bijna ? 'tiksnel' : 'tik'); if (S.beurt === i) { tikS = n; tikB = i; }
  }
  if (typeof S.ik === 'number') $('mijnT').textContent = Math.ceil(over(S.ik));
}
// Camera's: elke video krijgt beeld én geluid van één persoon
function film(v, s) { if (v.srcObject !== s) v.srcObject = s; if (s && v.paused) v.play().catch(() => { }); }

$('vol').onclick = () => vergroot();
const rechtop = matchMedia('(max-width:700px) and (orientation:portrait)');
const zetStaand = () => document.body.classList.toggle('staand', rechtop.matches || document.body.classList.contains('tel'));
rechtop.addEventListener('change', zetStaand); zetStaand();
document.querySelectorAll('[data-lobby]').forEach(b => { b.onclick = () => { vergroot(false); try { parent.naarLobby(); } catch { } }; });
function volScherm(wissel) { try { if (document.fullscreenElement) { if (wissel) document.exitFullscreen(); } else document.documentElement.requestFullscreen?.().catch(() => { }); } catch { } }
function vergroot(aan = !document.body.classList.contains('groot')) {
  document.body.classList.toggle('groot', aan);
  if (aan) { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => { }); }
  else if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) document.body.classList.remove('groot'); });
let muisT; const muis = () => { document.body.classList.add('muis'); clearTimeout(muisT); muisT = setTimeout(() => document.body.classList.remove('muis'), 2500); };
addEventListener('mousemove', muis); addEventListener('touchstart', muis);
let mt; const meld = t => { document.querySelector('.melding')?.remove(); clearTimeout(mt); const d = document.createElement('div'); d.className = 'melding'; d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); mt = setTimeout(() => d.remove(), 6000); };

// Geluid: losse geluidjes en muziek per ronde, uit de map geluid/
let ac; const volume = (() => { try { return { ...DRERRIE.volume, ...JSON.parse(localStorage.getItem('drerrie.vol')) }; } catch { return { ...DRERRIE.volume }; } })();
const bufs = {}; let muz = null, muzWil = null, muzStil = 0;
const laadGeluid = n => bufs[n] ??= fetch('geluid/' + n + '.mp3?v=38').then(r => { if (!r.ok) throw Error(n + ' ' + r.status); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).catch(e => { console.error('Geluid:', e); delete bufs[n]; return null; });
const wakeAudio = () => { try { const nieuw = !ac; ac ||= new AudioContext(); ac.resume(); if (nieuw) { DRERRIE.geluid.forEach(laadGeluid); Object.values(DRERRIE.muziek).forEach(m => laadGeluid(m[0])); } } catch { } };
function zetVolume(m, e) { volume.m = m; volume.e = e; try { localStorage.setItem('drerrie.vol', JSON.stringify(volume)); } catch { } muzSterkte(); }
const muzSterkte = () => muz?.g.gain.setTargetAtTime(volume.m / 100 * (S?.klaar || S?.pauze ? .45 : 1), ac.currentTime, .15);
async function snd(k) {
  if (!ac || !volume.e || !DRERRIE.geluid.includes(k)) return; const b = await laadGeluid(k); if (!b) return;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = volume.e / 100 * (k === 'tik' ? .55 : 1); s.connect(g).connect(ac.destination); s.start();
}
async function muziek(k) {
  if (muzWil === k) return muzSterkte(); muzWil = k;
  if (muz) { muz.g.gain.setTargetAtTime(0, ac.currentTime, .15); muz.s.stop(ac.currentTime + .9); muz = null; }
  const M = DRERRIE.muziek[k]; if (!M || !ac) return void (ac || (muzWil = null)); const b = await laadGeluid(M[0]); if (!b || muzWil !== k || muz) return;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .1; s.loopEnd = .1 + M[1]; g.gain.value = 0; s.connect(g).connect(ac.destination); s.start(0, .1); muz = { s, g }; muzSterkte();
}
// Elke gebeurtenis (fx) heeft een eigen nummer, zodat geluid en beeld precies één keer komen
let fxN = null;
function effecten() {
  muziek(DRERRIE.muziek[S.fase] ? S.fase : null);
  const f = S.fx; if (!f) { fxN ??= 0; return; } if (fxN === null) { fxN = f.n; return; } if (f.n === fxN) return; fxN = f.n; snd(f.k === 'intro' && S.fase === 'r3i' ? 'introfinale' : f.k); if (f.k === 'intro') introAan(S.fase);
  if (f.i >= 0 && (f.t || f.k === 'hart')) { const e = document.createElement('div'); e.className = 'fx fx-' + f.k; e.textContent = f.t; if (f.k === 'hart') e.innerHTML = HART; $('s' + f.i).querySelector('.cam').append(e); setTimeout(() => e.remove(), 1600); }
  if (f.k === 'win') regen();
}
function regen() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const d = document.createElement('div'); d.className = 'regen'; d.setAttribute('aria-hidden', 'true');
  d.innerHTML = Array.from({ length: 36 }, () => `<img src="snor.webp" alt="" style="left:${Math.random() * 100}%;width:${36 + Math.random() * 70}px;animation-delay:${Math.random() * 2.5}s">`).join('');
  document.body.append(d); setTimeout(() => d.remove(), 7500);
}

// Camera en microfoon: allebei verplicht
async function openCam(cam, mic) {
  const s = await navigator.mediaDevices.getUserMedia({
    // telefoons geven 4:3, dan staat er meer van je gezicht in beeld
    video: { width: { ideal: 960 }, height: { ideal: matchMedia('(pointer:coarse)').matches ? 720 : 540 }, frameRate: { ideal: 30, max: 30 }, ...(cam ? { deviceId: { exact: cam } } : { facingMode: 'user' }) },
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, ...(mic ? { deviceId: { exact: mic } } : {}) }
  });
  if (!s.getVideoTracks().length || !s.getAudioTracks().length) { s.getTracks().forEach(t => t.stop()); throw new DOMException('', 'NotFoundError'); }
  return s;
}
const camFout = e => ({
  NotAllowedError: 'Je browser blokkeert je camera of microfoon. Klik op het slotje of camera-icoon naast de link, zet camera én microfoon op toestaan en probeer het opnieuw.',
  NotFoundError: 'Ik vind geen camera of microfoon. Sluit ze aan en probeer het opnieuw.',
  NotReadableError: 'Je camera is al in gebruik door een ander programma. Sluit dat programma en probeer het opnieuw.',
  OverconstrainedError: 'Deze camera of microfoon is er niet meer. Kies een andere.'
}[e?.name] || 'Je camera en microfoon konden niet worden gestart. Open de link in Chrome, Safari of Edge en probeer het opnieuw.');
// Beeld begrenzen, zodat de verbinding soepel blijft. lijst = [kbps, hoogte] per verzonden video.
function begrens(pc, lijst) {
  let v = 0;
  for (const t of pc.getTransceivers()) {
    const s = t.sender, video = t.receiver.track.kind === 'video', [kbps, h] = video ? lijst[v++] || lijst.at(-1) : [28, 0]; if (!s.track) continue;
    const p = s.getParameters(); if (!p.encodings?.length) continue; const e = p.encodings[0]; e.maxBitrate = kbps * 1000;
    if (video) { e.maxFramerate = 24; const m = s.track.getSettings(), y = Math.min(m.width || m.height, m.height); if (y > h) e.scaleResolutionDownBy = y / h; else delete e.scaleResolutionDownBy; }
    s.setParameters(p).catch(e => console.warn('Begrens:', e));
  }
}
