// Gedeeld door speler, host en telefoonversie: tekenen van de studio, geluid, camera.
const $ = id => document.getElementById(id);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SNORIMG = '<img class="snor" src="snor.webp" alt="" width="560" height="282">';

// Drie stoelen naast elkaar. De camera van de speler zit in de rugleuning, de klok zit tussen de armleuningen.
$('stoelen').innerHTML = [0, 1, 2].map(i => `<div class="stoel" id="s${i}"><div class="si">
  <svg viewBox="0 0 400 400" preserveAspectRatio="none" aria-hidden="true"><defs>
    <linearGradient id="r${i}" x2="0" y2="1"><stop stop-color="#3a50ff"/><stop offset=".6" stop-color="#1018c4"/><stop offset="1" stop-color="#050574"/></linearGradient>
    <linearGradient id="a${i}" x2="1"><stop stop-color="#02023e"/><stop offset=".3" stop-color="#1a28dc"/><stop offset="1" stop-color="#04046a"/></linearGradient>
    <linearGradient id="o${i}" x2="0" y2="1"><stop stop-color="#ffb340"/><stop offset="1" stop-color="#ff5a00"/></linearGradient></defs>
    <ellipse cx="200" cy="391" rx="196" ry="9" fill="#00001c" opacity=".8"/>
    <path d="M24 330V62Q24 4 88 4H312Q376 4 376 62V330Z" fill="url(#o${i})"/><path d="M34 330V66Q34 14 90 14H310Q366 14 366 66V330Z" fill="url(#r${i})"/>
    <path d="M52 282H348V390H52Z" fill="#02024a"/>
    <path d="M2 306Q2 270 36 270T70 306V390H2Z" fill="url(#a${i})"/><path d="M330 306Q330 270 364 270T398 306V390H330Z" fill="url(#a${i})"/>
    <path d="M2 308Q2 268 36 268T70 308Q36 296 2 308ZM330 308Q330 268 364 268T398 308Q364 296 330 308Z" fill="url(#o${i})"/>
    <path class="led" d="M16 326H26V380H16ZM374 326H384V380H374Z"/></svg>
  <div class="cam"><video id="v${i}" autoplay playsinline></video><div class="gezicht" hidden>${SNORIMG}</div><p id="p${i}">Vrije stoel</p><em class="pog" hidden></em></div>
  <div class="plint"><b class="tijd"></b><span class="nm"></span></div><strong class="pasT">Pas</strong></div></div>`).join('');

// S komt altijd van de host. Hier wordt alleen getekend.
let S = null, sT = 0;   // sT = moment waarop S binnenkwam
const over = i => {   // seconden van speler i, nu
  const p = S?.sp[i]; if (!p) return 0;
  const k = S.klok; if (!k.run || S.beurt !== i) return p.t;
  return Math.max(0, p.t - Math.max(0, Date.now() - sT - k.straks) / 1000);
};
function zetS(nieuw) { S = nieuw; sT = Date.now(); }
const nm = i => esc(S.sp[i]?.naam || 'Speler ' + (i + 1));

function wandHtml(ik) {
  const c = S.cfg, v = S.v, kop = (l, r) => `<div class="kop"><b>${l}</b><span>${r || ''}</span></div>`;
  const wie = S.beurt >= 0 && !S.klaar ? (S.beurt === ik ? 'Jij bent aan de beurt' : nm(S.beurt) + ' is aan de beurt') : '';
  switch (S.fase) {
    case 'wacht': return `<div class="mid"><h2>${esc(S.tekst)}</h2>${SNORIMG}</div>`;
    case 'intro': { const n = S.sp.filter(Boolean).length; return `<div class="mid"><h2>${n ? 'Welkom in de studio' : 'Wie is de slimste drerrie?'}</h2><p>${n === 3 ? 'De stoelen zijn bezet. We kunnen beginnen!' : n ? `Nog ${3 - n} ${n === 2 ? 'stoel' : 'stoelen'} vrij` : 'Drie stoelen, drie spelers, één winnaar.'}</p>${SNORIMG}</div>`; }
    case 'r1i': return `<div class="mid"><h3>Ronde 1</h3><h2>Weet je het of pas je?</h2><p>${c.vragen} vragen. Goed is ${c.goed} seconden erbij. Nadenken kost tijd.</p></div>`;
    case 'r2i': return `<div class="mid"><h3>Ronde 2</h3><h2>De puzzel</h2><p>Zoek 3 keer 4 woorden die bij elkaar horen. Elk verband is ${c.verband} seconden erbij.${S.sp.filter(p => p && !p.uit).length > 2 ? ' Daarna valt er iemand af.' : ''}</p></div>`;
    case 'uit': return `<div class="mid"><h3>Einde van ronde 2</h3><h2>Wie heeft de minste seconden?</h2>${SNORIMG}</div>`;
    case 'r3i': return `<div class="mid"><h3>${S.eruit >= 0 ? nm(S.eruit) + ' valt af' : 'De finale'}</h3><h2>Wat weet jij van…?</h2><p>Elk goed antwoord kost je tegenstander ${c.aftrek} seconden. Wie op 0 staat, verliest.</p></div>`;
    case 'einde': return `<div class="mid"><h3>De Slimste Drerrie ter Wereld is</h3><h2 class="wint">${nm(S.win)}</h2>${S.prijs ? `<p>Gewonnen: ${esc(S.prijs)}</p>` : SNORIMG}</div>`;
    case 'r1': return kop(`Vraag ${S.qi + 1} van ${S.qn}`, wie) + `<div class="mid"><h2 class="vr ${v.tekst.length > 75 ? 'lang' : ''}">${esc(v.tekst)}</h2>${v.antw ? `<div class="antw">${esc(v.antw)}</div>` : ''}</div>`;
    case 'r2': {
      const mij = S.beurt === ik && !S.klaar;
      return kop(`Puzzel ${S.qi + 1} van ${S.qn}`, wie) + `<div class="gr">${v.woorden.map((w, i) => { const g = v.groep[i]; return `<button type="button" data-w="${i}" class="${g >= 0 ? 'g' + g : S.sel?.includes(i) ? 'sel' : ''}" ${mij && g < 0 ? '' : 'disabled'}><span style="--n:${Math.max(7, w.length)}">${esc(w)}</span></button>`; }).join('')}</div><div class="vb">${v.namen.map((n, i) => `<b class="${n ? 'g' + i : ''}">${n ? esc(n) : '?'}</b>`).join('')}</div>`;
    }
    case 'r3': return kop('Wat weet jij van…', wie) + `<div class="mid"><h2 class="ond">${esc(v.tekst)}?</h2></div><div class="fin">${v.slots.map((s, i) => `<b class="${v.wie[i] != null ? 'ok' : s ? 'mis' : ''}">${s ? esc(s) : ''}</b>`).join('')}</div>`;
  }
  return '';
}
let wK = '', tikT, tikS = -1;
function drawStudio(ik = -1) {
  const h = wandHtml(ik); if (h !== wK) { wK = h; $('wandIn').innerHTML = h; }
  $('stage').dataset.f = S.fase;
  for (let i = 0; i < 3; i++) {
    const p = S.sp[i], e = $('s' + i), aan = S.beurt === i && !S.klaar;
    e.classList.toggle('aan', aan); e.classList.toggle('uit', !!p?.uit); e.classList.toggle('leeg', !p); e.classList.toggle('dicht', !!p?.dicht);
    e.classList.toggle('gepast', !aan && !S.klaar && !!S.gepast?.includes(i) && S.pog?.i !== i); e.classList.toggle('wint', S.fase === 'einde' && S.win === i);
    e.querySelector('.nm').textContent = p ? p.naam : 'Vrij'; e.querySelector('.gezicht').hidden = !p?.test;
    const pg = S.pog?.i === i && !S.klaar ? S.pog : null, em = e.querySelector('.pog'); em.hidden = !pg; if (pg) em.textContent = pg.tekst;
    const t = !p ? 'Vrije stoel' : p.dicht ? 'Even verborgen' : p.weg ? 'Even weg…' : p.camUit ? 'Camera of microfoon uit' : ''; if (e.dataset.t !== t) { e.dataset.t = t; $('p' + i).textContent = t; $('p' + i).hidden = !t; }
  }
  clearInterval(tikT); tik(); if (S.klok?.run) tikT = setInterval(tik, 100);
}
function tik() {
  for (let i = 0; i < 3; i++) {
    const p = S.sp[i], n = Math.ceil(over(i)), e = $('s' + i), b = e.querySelector('.tijd'), t = p ? String(n) : ''; if (b.textContent !== t) b.textContent = t;
    const bijna = S.klok?.run && S.beurt === i && n <= 10; e.classList.toggle('bijna', bijna);
    if (bijna && n !== tikS && n > 0) { snd('tik'); } if (S.beurt === i) tikS = n;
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

// Eigen geluidjes
let ac, volume = DRERRIE.volume; try { volume = JSON.parse(localStorage.getItem('drerrie.volume')) ?? volume; } catch { }
function zetVolume(v) { volume = v; try { localStorage.setItem('drerrie.volume', JSON.stringify(v)); } catch { } }
const wakeAudio = () => { try { ac ||= new AudioContext(); ac.resume(); } catch { } };
function snd(k) {
  if (!ac || !volume) return;
  const seq = {
    goed: [[587, 0, .16], [880, .1, .4], [1175, .2, .5]], fout: [[196, 0, .25], [147, .16, .5]], pas: [[392, 0, .12], [294, .1, .25]], tik: [[1150, 0, .05]],
    vraag: [[440, 0, .09], [660, .08, .16]], ronde: [[294, 0, .3], [440, .16, .3], [587, .32, .3], [880, .48, .9]], raak: [[784, 0, .1], [1047, .08, .3]],
    eruit: [[330, 0, .4], [277, .3, .4], [220, .6, 1]], win: [[523, 0, .18], [659, .15, .18], [784, .3, .18], [1047, .45, .9], [1319, .6, 1]]
  }[k] || [];
  for (const [f, t, d] of seq) {
    const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + t;
    o.type = k === 'fout' || k === 'eruit' ? 'sawtooth' : 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(Math.max(.0002, (k === 'tik' ? .12 : .3) * volume / 100), n + .015); g.gain.exponentialRampToValueAtTime(.0001, n + d);
    o.connect(g).connect(ac.destination); o.start(n); o.stop(n + d + .05);
  }
}
// Elke gebeurtenis (fx) heeft een eigen nummer, zodat geluid en beeld precies één keer komen
let fxN = null;
function effecten() {
  const f = S.fx; if (!f) return; if (fxN === null) { fxN = f.n; return; } if (f.n === fxN) return; fxN = f.n; snd(f.k);
  if (f.i >= 0 && f.t) { const e = document.createElement('div'); e.className = 'fx fx-' + f.k; e.textContent = f.t; $('s' + f.i).firstElementChild.append(e); setTimeout(() => e.remove(), 1600); }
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
    video: { width: { ideal: 960 }, height: { ideal: 540 }, frameRate: { ideal: 30, max: 30 }, ...(cam ? { deviceId: { exact: cam } } : { facingMode: 'user' }) },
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
    if (video) { e.maxFramerate = 24; const y = s.track.getSettings().height; if (y > h) e.scaleResolutionDownBy = y / h; else delete e.scaleResolutionDownBy; }
    s.setParameters(p).catch(e => console.warn('Begrens:', e));
  }
}
