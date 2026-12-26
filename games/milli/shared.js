// Gedeeld door speler en host: tekenen van de studio, geluid, camera.
const $ = id => document.getElementById(id);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl = n => Number(n).toLocaleString('nl-NL');
const LET = ['A', 'B', 'C', 'D'];
const SNOR = '<svg class="snor" viewBox="-100 -34 200 64" aria-hidden="true"><use href="#stache"/></svg>';
// Eigen knoplogo's voor de hulplijnen
const ICO = {
  ff: '<svg viewBox="0 0 64 44" aria-hidden="true"><text x="32" y="32" text-anchor="middle" font-family="Saira,Arial" font-weight="800" font-size="29">50:50</text></svg>',
  chat: '<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M7 3h31a5 5 0 0 1 5 5v15a5 5 0 0 1-5 5H20l-9 9v-9H7a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Z"/><path d="M47 14h10a5 5 0 0 1 5 5v15a5 5 0 0 1-5 5h-2v8l-9-8H31a5 5 0 0 1-5-5v-2h14a7 7 0 0 0 7-7Z" opacity=".8"/><g fill="#b84300"><circle cx="13" cy="15.5" r="3"/><circle cx="22.5" cy="15.5" r="3"/><circle cx="32" cy="15.5" r="3"/></g></svg>',
  nabil: '<svg viewBox="0 0 64 56" aria-hidden="true"><path d="M32 2c11 0 18 8 18 20 0 14-8 25-18 25S14 36 14 22C14 10 21 2 32 2Z"/><g fill="#7a2700"><path d="M14 20C13 6 23 0 33 0s19 6 17 20c-3-7-7-9-18-9s-15 3-18 9Z"/><circle cx="25" cy="23" r="2.6"/><circle cx="39" cy="23" r="2.6"/><use href="#stache" transform="translate(32,34) scale(.21)"/></g></svg>',
  pas: '<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M10 22C12 11 21 5 32 5c8 0 14 3 18 8l6-5v18H38l6-6c-3-4-7-6-12-6-7 0-12 3-14 8Z"/><path d="M54 26C52 37 43 43 32 43c-8 0-14-3-18-8l-6 5V22h18l-6 6c3 4 7 6 12 6 7 0 12-3 14-8Z"/></svg>',
  stop: '<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M36 3h22v42H36v-6h16V9H36Z"/><path d="M24 11v9h20v8H24v9L6 24Z"/></svg>'
};
const LIFES = [['ff', '50-50'], ['chat', 'Vraag de chat'], ['nabil', 'Vraag Nabil'], ['pas', 'Pas']];
const CONF = ['Geen idee, puur gokje', 'Ik twijfel', 'Best wel zeker', 'Honderd procent zeker'];
const N = MILLI.ladder.length;

// Wat je houdt als je fout zit, en als je stopt.
const vast = right => { let v = 0; for (const s of MILLI.safe) if (right >= s) v = MILLI.ladder[s - 1]; return v; };
const verdiend = right => right ? MILLI.ladder[right - 1] : 0;

function drawBoard(S, role) {
  const q = S.q, speler = role === 'speler', mine = speler && S.phase === 'q' && !S.busy;
  $('ladder').innerHTML = MILLI.ladder.map((p, i) => `<li class="${i < S.right ? 'ok' : ''}${i === S.level && !['end', 'intro', 'reveal'].includes(S.phase) ? ' now' : ''}${MILLI.safe.includes(i + 1) ? ' safe' : ''}"><span>${i + 1}</span>${SNOR}<b>${nl(p)}</b></li>`).join('');
  $('stand').textContent = S.phase === 'end' ? 'Afgelopen' : S.phase === 'intro' ? '' : `Vraag ${S.level + 1} van ${N} voor ${nl(MILLI.ladder[S.level])} snorren`;

  // Vraagbalk: vraag, of de uitslag aan het eind
  if (S.phase === 'end') {
    const t = { win: 'MILLIE! Jij bent een echte leeuw!', stop: 'Slim gestopt!', tijd: 'De tijd is om!', fout: 'Helaas, dat is fout!' }[S.how];
    $('vraag').innerHTML = `<span></span><br><strong>${nl(S.score)} snorren ${SNOR}</strong>`;
    $('vraag').firstChild.textContent = S.prijs ? S.naam + ' wint: ' + S.prijs + '!' : t;
  } else $('vraag').textContent = q ? q.text : 'Ben je er klaar voor?';

  const sleutel = JSON.stringify([q, S.sel, S.phase, S.good, mine]);
  if ($('opts').dataset.k !== sleutel) {
    $('opts').dataset.k = sleutel;
    $('opts').innerHTML = q ? q.opts.map((o, i) => {
      let c = o === null ? 'weg' : ''; if (S.sel === i) c += ' sel';
      if (S.phase === 'reveal' || S.phase === 'end') { if (i === S.good) c += ' ok'; else if (S.sel === i) c += ' no'; }
      return `<div class="lijn"><button type="button" class="ruit opt ${c}" data-i="${i}" ${mine && o !== null ? '' : 'disabled'}><i>${LET[i]}:</i><span>${o === null ? '' : esc(o)}</span></button></div>`;
    }).join('') : '';
  }
  $('opts').hidden = !q;

  // Hulplijnknoppen
  const stopMag = speler && S.right > 0 && !S.busy && (S.phase === 'q' || S.phase === 'reveal');
  $('lifes').innerHTML = LIFES.map(([k, t]) => `<button type="button" class="life ${S.lives[k] ? '' : 'op'}" data-k="${k}" ${mine && S.lives[k] ? '' : 'disabled'}><i>${ICO[k]}</i><span>${t}</span></button>`).join('') +
    `<button type="button" class="life${speler && !stopMag ? ' uit' : ''}" data-k="stop" ${stopMag ? '' : 'disabled'}><i>${ICO.stop}</i><span>Stoppen</span></button>`;

  // Scherm in het midden: chatstemming en Nabils gok
  const v = S.vote; let html = '';
  if (v) html += `<div class="box"><h2>${v.open ? 'De chat stemt <span id="tik"></span>' : 'De chat zegt'}</h2><p>${v.open ? 'Typ A, B, C of D. ' : ''}${v.total} ${v.total === 1 ? 'stem' : 'stemmen'}</p><div class="bars">` +
    LET.map((l, i) => { if (q && q.opts[i] === null) return ''; const p = v.total ? Math.round(v.n[i] / v.total * 100) : 0; return `<div>${p}%<span><i style="height:${p}%"></i></span><b>${l}</b></div>`; }).join('') + '</div></div>';
  if (S.nabil) html += `<div class="box praat"><h2>Nabil ${S.nabil.pick == null ? 'denkt na…' : 'zegt ' + LET[S.nabil.pick]}</h2><p>${S.nabil.pick == null ? 'Hij weet het antwoord zelf ook niet.' : esc(CONF[S.nabil.conf]) + '.'}</p></div>`;
  $('hulp').innerHTML = html; $('hulp').hidden = !html;

  // Klok
  $('klok').hidden = !S.timer || S.phase !== 'q';
  clearInterval(tikT);
  const t0 = Date.now(), f = () => {
    const d = Date.now() - t0;
    if (S.vote?.open && $('tik')) $('tik').textContent = Math.max(0, Math.ceil((S.vote.left - d) / 1000)) + 's';
    if (S.timer) { const l = Math.max(0, S.timer.left - (S.timer.run ? d : 0)); $('tijd').textContent = Math.ceil(l / 1000); $('ring').style.strokeDashoffset = 100 - Math.min(100, l / MILLI.seconds / 10); $('klok').classList.toggle('bijna', S.timer.run && l < 10000); }
  };
  f(); if (S.vote?.open || S.timer?.run) tikT = setInterval(f, 250);
}
let tikT;
$('vol').onclick = () => vergroot();
document.querySelectorAll('[data-lobby]').forEach(b => { b.onclick = () => { vergroot(false); try { parent.naarLobby(); } catch { } }; });
function volScherm(wissel) { try { if (document.fullscreenElement) { if (wissel) document.exitFullscreen(); } else document.documentElement.requestFullscreen?.().catch(() => { }); } catch { } }
// Vergroot: alleen het spel in beeld, de regieknoppen verschijnen bovenin als je de muis beweegt.
function vergroot(aan = !document.body.classList.contains('groot')) {
  document.body.classList.toggle('groot', aan);
  if (aan) { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => { }); }
  else if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) document.body.classList.remove('groot'); });
let muisT; const muis = () => { document.body.classList.add('muis'); clearTimeout(muisT); muisT = setTimeout(() => document.body.classList.remove('muis'), 2500); };
addEventListener('mousemove', muis); addEventListener('touchstart', muis);
let mt; const meld = t => { document.querySelector('.melding')?.remove(); clearTimeout(mt); const d = document.createElement('div'); d.className = 'melding'; d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); mt = setTimeout(() => d.remove(), 6000); };

// Korte eigen geluidjes
let ac;
const wakeAudio = () => { try { ac ||= new AudioContext(); ac.resume(); } catch { } };
function snd(k) {
  if (!ac) return;
  const seq = { lock: [[196, 0, .5], [147, .15, .7]], ok: [[523, 0, .15], [659, .12, .15], [784, .24, .4]], no: [[220, 0, .3], [165, .25, .6]], win: [[523, 0, .15], [659, .13, .15], [784, .26, .15], [1047, .39, .8], [1319, .5, .8]], pop: [[440, 0, .08], [660, .07, .12]] }[k];
  for (const [f, t, d] of seq) {
    const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + t;
    o.type = k === 'no' || k === 'lock' ? 'sawtooth' : 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(.12, n + .02); g.gain.exponentialRampToValueAtTime(.0001, n + d);
    o.connect(g).connect(ac.destination); o.start(n); o.stop(n + d + .05);
  }
}
let prev = null;
function soundFor(S) {
  const p = prev; prev = { ph: S.phase, q: S.q?.text, n: S.nabil?.pick, v: S.vote?.open, pr: S.prijs };
  if (!p) return;
  if (S.phase !== p.ph) {
    if (S.phase === 'lock') snd('lock');
    if (S.phase === 'reveal') snd('ok');
    if (S.phase === 'end') { snd(S.how === 'win' ? 'win' : S.how === 'stop' ? 'ok' : 'no'); if (S.how === 'win') snorRegen(); }
  } else if (S.prijs && !p.pr) { snd('win'); snorRegen(); } else if (S.q?.text !== p.q || S.nabil?.pick !== p.n || S.vote?.open !== p.v) snd('pop');
}
function snorRegen() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const d = document.createElement('div'); d.className = 'regen'; d.setAttribute('aria-hidden', 'true');
  d.innerHTML = Array.from({ length: 40 }, () => `<svg viewBox="-100 -34 200 64" style="left:${Math.random() * 100}%;width:${30 + Math.random() * 60}px;animation-delay:${Math.random() * 2.5}s;color:${['#ffc64a', '#ff7a00', '#fff3e0', '#d44f00'][Math.random() * 4 | 0]}"><use href="#stache" fill="currentColor"/></svg>`).join('');
  document.body.append(d); setTimeout(() => d.remove(), 7000);
}

// Zuinig met de gratis tussenserver (500 MB per maand): beeld en geluid begrenzen.
function zuinig(call, kbps, hoogte) {
  const pc = call?.peerConnection; if (!pc) return;
  const zet = () => { for (const s of pc.getSenders()) {
    if (!s.track) continue; const p = s.getParameters(); if (!p.encodings?.length) continue;
    if (s.track.kind === 'video') { p.encodings[0].maxBitrate = kbps * 1000; p.encodings[0].maxFramerate = 24; const h = s.track.getSettings().height; if (h > hoogte) p.encodings[0].scaleResolutionDownBy = h / hoogte; }
    else p.encodings[0].maxBitrate = 28000;
    s.setParameters(p).catch(e => console.warn('Zuinig:', e));
  } };
  pc.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'connected') zet(); }); zet();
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
