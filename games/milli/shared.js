// Gedeeld door speler en host: tekenen van de studio, geluid, camera.
const $ = id => document.getElementById(id);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl = n => Number(n).toLocaleString('nl-NL');
const LET = ['A', 'B', 'C', 'D'];
const SNOR = '<svg class="snor" viewBox="-100 -34 200 64" aria-hidden="true"><use href="#stache"/></svg>';
const CAD = '<svg class="cad" viewBox="0 0 24 24" role="img" aria-label="met cadeau"><path d="M2 7h20v5H2ZM3.5 13.5h7.3V22H3.5ZM13.2 13.5h7.3V22h-7.3Z"/><path d="M12 7C9 1 3.5 2 5 5.2 6 7 9 7 12 7Zm0 0c3-6 8.5-5 7-1.8C18 7 15 7 12 7Z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
// Eigen knoplogo's voor de hulplijnen
const ICO = {
  ff: '<svg viewBox="0 0 64 44" aria-hidden="true"><text x="32" y="32" text-anchor="middle" font-family="Montserrat,Arial" font-weight="900" font-size="23" letter-spacing="-1.4">50:50</text></svg>',
  chat: '<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M7 3h31a5 5 0 0 1 5 5v15a5 5 0 0 1-5 5H20l-9 9v-9H7a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Z"/><path d="M47 14h10a5 5 0 0 1 5 5v15a5 5 0 0 1-5 5h-2v8l-9-8H31a5 5 0 0 1-5-5v-2h14a7 7 0 0 0 7-7Z" opacity=".8"/><g fill="#2a1109"><circle cx="13" cy="15.5" r="3"/><circle cx="22.5" cy="15.5" r="3"/><circle cx="32" cy="15.5" r="3"/></g></svg>',
  nabil: '<svg viewBox="0 0 64 56" aria-hidden="true"><path d="M32 2c11 0 18 8 18 20 0 14-8 25-18 25S14 36 14 22C14 10 21 2 32 2Z"/><g fill="#2a1109"><path d="M14 20C13 6 23 0 33 0s19 6 17 20c-3-7-7-9-18-9s-15 3-18 9Z"/><circle cx="25" cy="23" r="2.6"/><circle cx="39" cy="23" r="2.6"/><use href="#stache" transform="translate(32,34) scale(.21)"/></g></svg>',
  pas: '<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M10 22C12 11 21 5 32 5c8 0 14 3 18 8l6-5v18H38l6-6c-3-4-7-6-12-6-7 0-12 3-14 8Z"/><path d="M54 26C52 37 43 43 32 43c-8 0-14-3-18-8l-6 5V22h18l-6 6c3 4 7 6 12 6 7 0 12-3 14-8Z"/></svg>',
  stop: '<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M36 3h22v42H36v-6h16V9H36Z"/><path d="M24 11v9h20v8H24v9L6 24Z"/></svg>'
};
// De gebogen vorm (tekening van Anas): een streep die open buigt, recht doorloopt en terugbuigt naar een streep
const vormPad = (w, h, c) => { const m = h / 2, a = c * .4, b = c * .52, f = n => n.toFixed(1); return `M0 ${f(m)}C${f(a)} ${f(m)} ${f(b)} 0 ${f(c)} 0H${f(w - c)}C${f(w - b)} 0 ${f(w - a)} ${f(m)} ${f(w)} ${f(m)}C${f(w - a)} ${f(m)} ${f(w - b)} ${f(h)} ${f(w - c)} ${f(h)}H${f(c)}C${f(b)} ${f(h)} ${f(a)} ${f(m)} 0 ${f(m)}Z`; };
function vormen() {
  const s = $('stage').getBoundingClientRect(); if (!s.width) return;
  const rechtopstaand = document.body.classList.contains('staand'), u = s.width / 100 * (rechtopstaand ? 1.7 : 1);
  // Het logo staat midden tussen de camera's. Komt daar een vakje bij (stemmen, knoppen), dan schuift het logo eronder en valt er niets overheen
  const lo = $('logoM').style, cam = $('camN');
  if (rechtopstaand) lo.width = lo.left = lo.top = '';
  else if (cam.offsetHeight || $('camS').offsetHeight) {
    const c = cam.offsetHeight ? cam : $('camS'), vak = ['hulp', 'keuze', 'zeker', 'opnieuw', 'naarCad'].map($).filter(e => e.offsetHeight).map(e => e.offsetTop + e.offsetHeight + .9 * u);
    const top = Math.max(c.offsetTop, ...vak), onder = c.offsetTop + c.offsetHeight, d = Math.max(0, Math.min(15.8 * u, onder - top));
    lo.width = d + 'px'; lo.left = 39.5 * u - d / 2 + 'px'; lo.top = (top + onder - d) / 2 + 'px';
  }
  for (const el of document.querySelectorAll('.ruit,#ladder :is(.now,.net),#nabilKies button')) {
    const r = el.getBoundingClientRect(), w = r.width, h = r.height; if (!w || !h) continue;
    const ladder = el.tagName === 'LI', vraag = el.classList.contains('vraag'), p = (el.closest('.lijn') || el).getBoundingClientRect();
    // De streep loopt door tot de rand van het beeld, of tot het antwoord ernaast
    const L = !el.closest('.lijn') ? 0 : r.left - (p.left - s.left < s.width * .05 ? s.left : p.left), R = ladder ? parseFloat(getComputedStyle(el.closest('.bord')).paddingRight) || 0 : !el.closest('.lijn') ? 0 : (s.right - p.right < s.width * .05 ? s.right : p.right) - r.right;
    const k = [w, h, L, R].map(n => n.toFixed(1)).join(); let v = el.querySelector(':scope>.vorm'); if (v?.dataset.k === k) continue;
    const c = Math.min(h * .95, w * (vraag || el.classList.contains('naamb') ? .117 : ladder ? .1 : el.classList.contains('opt') ? .17 : .25)), d = vormPad(w, h, c), dik = Math.max(1.5, (vraag ? .34 : .29) * u), g = .6 * u;
    if (!v) { v = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); v.setAttribute('class', 'vorm'); v.setAttribute('aria-hidden', 'true'); el.prepend(v); }
    v.dataset.k = k; v.setAttribute('viewBox', `0 0 ${w} ${h}`);
    v.innerHTML = `<path class="vs" d="M${-L} ${h / 2}H0M${w} ${h / 2}H${w + R}" stroke-width="${dik}"/><path class="vm" d="M0 ${h / 2}H${w}" stroke-width="${dik}"/><path class="vv" d="${d}"/>` +
      (vraag ? `<clipPath id="vk"><path d="${d}"/></clipPath><g clip-path="url(#vk)"><rect class="vt" width="${w}" height="${h}"/></g>` : '') +
      `<path class="vb" d="${vormPad(w - .6 * c, h - 2 * g, c * .74)}" transform="translate(${.3 * c},${g})" stroke-width="${Math.max(1, .09 * u)}"/><path class="vr" d="${d}" stroke="url(#zilver)" stroke-width="${dik}"/>`;
  }
}
const LIFES = [['ff', '50-50'], ['chat', 'Vraag de chat'], ['nabil', 'Vraag Nabil'], ['pas', 'Pas']];
const N = MILLI.ladder.length;

// Wat je houdt als je fout zit, en als je stopt.
const vast = right => { let v = 0; for (const s of MILLI.safe) if (right >= s) v = MILLI.ladder[s - 1]; return v; };
const verdiend = right => right ? MILLI.ladder[right - 1] : 0;

function drawBoard(S, role) {
  const q = S.q, speler = role === 'speler', mine = speler && S.phase === 'q' && !S.busy;
  $('ladder').innerHTML = MILLI.ladder.map((p, i) => `<li class="${i < S.right ? 'ok' : ''}${i === S.level && S.naam && S.phase !== 'end' ? S.phase === 'reveal' ? ' net' : ' now' : ''}${MILLI.safe.includes(i + 1) ? ' safe' : ''}"><span>${i + 1}</span>${SNOR}<b>${nl(p)}</b>${S.cad?.[i] ? CAD : ''}</li>`).join('');
  $('stand').textContent = S.phase === 'end' ? 'Afgelopen' : S.phase === 'intro' ? '' : `Vraag ${S.level + 1} van ${N} voor ${nl(MILLI.ladder[S.level])} snorren`;

  // Goed? Dan kiest de speler zelf: door of claimen
  const kz = $('keuze'), cadHier = S.right > 0 && S.cad?.[S.right - 1]; kz.hidden = S.phase !== 'reveal' || (!speler && !cadHier);   // alleen als er een cadeau te winnen is, valt er iets te kiezen
  if (!kz.hidden) {
    const h = speler ? `<button type="button" class="knop" data-d="door">Volgende vraag</button>${cadHier ? `<button type="button" class="knop licht" data-d="claim"><b>Stop hier<small>en claim cadeau ${S.right}</small></b></button>` : ''}` : `<span>Doorgaan of cadeau ${S.right} claimen?</span>`;
    if (kz.dataset.k !== h) { kz.dataset.k = h; kz.innerHTML = h; }
  }

  $('stage').classList.toggle('vraagt', !!q && S.phase !== 'end');   // tijdens een vraag blijft die ook bij Camera 1, Camera 2 en Camera's in beeld
  // Vraag Nabil: grote letters, voor Nabil en op de telefoonversie. De speler ziet ze niet.
  const nk = $('nabilKies'); nk.hidden = !(!speler && S.nabil && S.nabil.pick == null);
  if (!nk.hidden) { const h = LET.map((l, i) => q.opts[i] === null ? '' : `<button type="button" data-i="${i}" aria-label="${l}">${l}</button>`).join(''); if (nk.dataset.k !== S.nr + h) { nk.dataset.k = S.nr + h; nk.innerHTML = h; } }

  // Vraagbalk: vraag, of de uitslag aan het eind
  if (S.phase === 'end') {
    const t = { win: 'MILLIE! Jij bent een echte leeuw!', stop: 'Slim gestopt!', tijd: 'De tijd is om!', fout: 'Helaas, dat is fout!' }[S.how];
    $('vraag').innerHTML = `<span></span><br><strong>${nl(S.score)} snorren ${SNOR}</strong>`;
    $('vraag').firstChild.textContent = S.prijs ? S.naam + ' wint: ' + S.prijs + '!' : S.won && S.how === 'stop' ? 'Gewonnen! Cadeau ' + S.right + ' is voor jou!' : t;
  } else $('vraag').textContent = q ? q.text : role === 'host' && S.naam ? `Welkom ${S.naam}!` : 'Ben je er klaar voor?';
  $('vraag').parentNode.classList.toggle('lang', S.phase !== 'end' && !!q && q.text.length > 70);

  const sleutel = JSON.stringify([q, S.sel, S.phase, S.good, mine, S.riser, S.nabil?.pick, S.vote && !S.vote.open && S.vote.n]);
  if ($('opts').dataset.k !== sleutel) {
    $('opts').dataset.k = sleutel;
    $('opts').innerHTML = q ? q.opts.map((o, i) => {
      let c = o === null ? 'weg' : ''; if (S.sel === i) c += S.riser ? ' sel spannend' : ' sel';
      if (S.phase === 'reveal' || S.phase === 'end') { if (i === S.good) c += ' ok'; else if (S.sel === i) c += ' no'; }
      return `<div class="lijn"><button type="button" class="ruit opt ${c}${o?.length > (S.vote && !S.vote.open || S.nabil?.pick === i ? 13 : 20) ? ' lang' : ''}" data-i="${i}" ${mine && o !== null ? '' : 'disabled'}><i>${LET[i]}</i><span>${o === null ? '' : esc(o)}</span>${o !== null && S.nabil?.pick === i ? `<em class="tn" title="Nabils gok">${SNOR}</em>` : ''}${o !== null && S.vote && !S.vote.open && S.vote.total ? `<em class="pct">${Math.round(S.vote.n[i] / S.vote.total * 100)}%</em>` : ''}</button></div>`;
    }).join('') : '';
  }
  $('opts').hidden = !q;

  // Hulplijnknoppen
  const stopMag = speler && cadHier && !S.busy && (S.phase === 'q' || S.phase === 'reveal');
  flits(S.flits);
  $('lifes').innerHTML = LIFES.map(([k, t]) => `<button type="button" class="life ${S.lives[k] ? '' : 'op'}" data-k="${k}" ${mine && S.lives[k] ? '' : 'disabled'}><i>${ICO[k]}</i><span>${t}</span></button>`).join('') +
    `<button type="button" class="life${speler && !stopMag ? ' uit' : ''}" data-k="stop" ${stopMag ? '' : 'disabled'}><i>${ICO.stop}</i><span>Stoppen</span></button>`;

  // Scherm in het midden: chatstemming en Nabils gok
  const v = S.vote; let html = '';
  if (v) html += `<div class="box${v.open ? '' : ' klaar'}"><h2>${v.open ? 'De chat stemt <span id="tik"></span>' : 'De chat zegt'}</h2><p>${v.open ? 'Typ A, B, C of D. ' : ''}<span style="white-space:nowrap">${v.total} ${v.total === 1 ? 'stem' : 'stemmen'}</span></p><div class="bars">` +
    LET.map((l, i) => { if (q && q.opts[i] === null) return ''; const p = v.total ? Math.round(v.n[i] / v.total * 100) : 0; return `<div>${p}%<span><i style="height:${p}%"></i></span><b>${l}</b></div>`; }).join('') + '</div></div>';
  if (S.nabil) html += `<div class="box praat"><h2>Nabil ${S.nabil.pick == null ? 'denkt na…' : 'zegt ' + LET[S.nabil.pick]}</h2><p>${S.nabil.pick == null ? 'Hij weet het antwoord zelf ook niet.' : esc(q?.opts[S.nabil.pick] ?? '')}</p></div>`;
  $('hulp').innerHTML = html; $('hulp').hidden = !html || S.phase !== 'q';

  // Klok
  const kl = !!S.timer && S.phase === 'q'; $('tijd').hidden = !kl; $('vraagL').classList.toggle('klok', kl);
  clearInterval(tikT);
  const t0 = Date.now(), f = () => {
    const d = Date.now() - t0;
    if (S.vote?.open && $('tik')) $('tik').textContent = Math.max(0, Math.ceil((S.vote.left - d) / 1000)) + 's';
    if (S.timer) { const l = Math.max(0, S.timer.left - (S.timer.run ? d : 0)); $('tijd').textContent = Math.ceil(l / 1000); $('vraagL').style.setProperty('--t', 1 - Math.min(1, l / MILLI.seconds / 1000)); $('vraagL').classList.toggle('bijna', kl && S.timer.run && l < 10000); }
  };
  toonShow(S); vormen(); f(); if (S.vote?.open || S.timer?.run) tikT = setInterval(f, 100);
}
const vormKijk = new ResizeObserver(vormen); for (const k of ['stage', 'vraagL', 'opts', 'ladder', 'nabilKies', 'hulp', 'keuze', 'zeker', 'opnieuw', 'naarCad']) vormKijk.observe($(k));
let tikT, flitsNu = null;
// Openingsshow en de laatste vraag, over het hele beeld. Alle tijden staan in milli.css (vanaf --s0) en lopen gelijk met geluid/intro1 en geluid/laatste1
let showNu = '';
function toonShow(S) {
  const k = S.show ? S.show.k + S.nr : ''; if (k === showNu) return; showNu = k;
  const el = $('show'), st = $('stage'); el.hidden = !k; st.classList.toggle('opkomst', !!k); st.classList.toggle('metlogo', S.show?.k === 'start'); if (!k) { el.innerHTML = ''; return; }
  st.style.setProperty('--s0', (S.show.left / 1000 - MILLI.showSeconds) + 's');
  const start = S.show.k === 'start', balk = t => `<div class="lijn shbalk"><div class="ruit naamb"><span>${t}</span></div></div>`;
  const snorren = Array.from({ length: 26 }, (_, i) => { const h = i / 26 * 6.283 + Math.random() * .2, d = 26 + Math.random() * 34; return `<svg class="snor" viewBox="-100 -34 200 64" style="--x:${(Math.cos(h) * d).toFixed(1)};--y:${(Math.sin(h) * d * .8).toFixed(1)};--r:${Math.round(Math.random() * 500 - 250)}deg;--g:${(2.5 + Math.random() * 4).toFixed(1)};color:${['#ff9a45', '#ff7a1c', '#f6ece6'][i % 3]}"><use href="#stache"/></svg>`; }).join('');
  el.className = start ? 'sstart' : 'slaatste';
  el.innerHTML = `<div class="shk"><div class="shbg"></div><div class="nacht"></div>${[14, 86, 32, 68].map((x, i) => `<i class="straal" style="--i:${i};left:${x}%;--h:${[16, -16, 8, -8][i]}deg"></i>`).join('')}<div class="stralen"></div><i class="ring"></i><i class="ring r2"></i><i class="ring r3"></i><div class="knal">${snorren}</div></div>` + (start
    ? `<img class="shlogo" src="logo.webp" alt="Wie wil een millie?" width="640" height="640">${balk(`<b>${esc(S.naam)}</b><em>wil een millie!</em>`)}`
    : `<p class="woorden"><span>De</span> <span>laatste</span> <span>vraag</span></p><p class="miljoen">${nl(MILLI.ladder[N - 1])}</p>${balk(`<em>snorren</em>${SNOR}${S.cad?.[N - 1] ? '<em>en een cadeau</em>' + CAD : ''}`)}`) + '<i class="flitslicht"></i>';
  requestAnimationFrame(vlucht); vlucht();
}
// Aan het eind vliegt het logo precies naar zijn plek tussen de camera's
function vlucht() {
  const l = document.querySelector('.shlogo'), d = $('logoM'); if (!l) return;
  if (!d.offsetWidth) { l.classList.add('weg'); return; }
  l.style.setProperty('--tx', d.offsetLeft + d.offsetWidth / 2 - l.offsetLeft - l.offsetWidth / 2 + 'px'); l.style.setProperty('--ty', d.offsetTop + d.offsetHeight / 2 - l.offsetTop - l.offsetHeight / 2 + 'px'); l.style.setProperty('--ts', d.offsetWidth / l.offsetWidth);
}
// Groot in beeld: hulplijn ingeschakeld
function flits(k) {
  if (k === flitsNu) return; flitsNu = k; $('flits').hidden = !k; if (!k) return;
  $('flits').innerHTML = `<div class="stralen"></div><div class="fl"><p>Hulplijn ingeschakeld</p><i>${ICO[k]}</i><strong>${LIFES.find(l => l[0] === k)[1]}</strong></div>`;
}
$('vol').onclick = () => vergroot();
// Rechtop (telefoon, of het staande venster voor TikTok) krijgt een eigen indeling
const rechtop = matchMedia('(max-width:700px) and (orientation:portrait)');
const zetStaand = () => document.body.classList.toggle('staand', rechtop.matches || document.body.classList.contains('tel'));
rechtop.addEventListener('change', zetStaand); zetStaand();
document.querySelectorAll('[data-lobby]').forEach(b => { b.onclick = () => { vergroot(false); try { parent.naarLobby(); } catch { } }; });
function volScherm(wissel) { try { if (document.fullscreenElement) { if (wissel) document.exitFullscreen(); } else document.documentElement.requestFullscreen?.().catch(() => { }); } catch { } }
// Vergroot: alleen het spel in beeld. De bediening staat in één balk helemaal bovenaan en is alleen te zien als je de muis beweegt.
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
const wakeAudio = () => { try { ac ||= new AudioContext(); ac.resume(); laadAlles(); } catch { } };
function snd(k) {
  if (!ac) return;
  const seq = { lock: [[196, 0, .5], [147, .15, .7]], ok: [[523, 0, .15], [659, .12, .15], [784, .24, .4]], no: [[220, 0, .3], [165, .25, .6]], win: [[523, 0, .15], [659, .13, .15], [784, .26, .15], [1047, .39, .8], [1319, .5, .8]], pop: [[440, 0, .08], [660, .07, .12]] }[k];
  for (const [f, t, d] of seq) {
    const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + t;
    o.type = k === 'no' || k === 'lock' ? 'sawtooth' : 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(Math.max(.0002, .12 * volume.e / 100), n + .02); g.gain.exponentialRampToValueAtTime(.0001, n + d);
    o.connect(g).connect(ac.destination); o.start(n); o.stop(n + d + .05);
  }
}
// Gekozen geluiden (config.js, geluid). Muziek loopt naadloos rond en wisselt met het spel mee.
const volume = (() => { try { return { ...MILLI.volume, ...JSON.parse(localStorage.getItem('milli.volume')) }; } catch { return { ...MILLI.volume }; } })();
const bufs = {}; let muz = null, muzWil = null, muzNa = 0;
const GEL = MILLI.geluid || {};
const laadGeluid = n => bufs[n] ??= fetch('geluid/' + n + '.mp3').then(r => { if (!r.ok) throw Error(n + ' ' + r.status); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).catch(e => { console.error('Geluid:', e); delete bufs[n]; return null; });
const naamVan = k => Array.isArray(GEL[k]) ? GEL[k][0] : GEL[k];
function laadAlles() { if (ac) for (const k in GEL) if (GEL[k]) laadGeluid(naamVan(k)); }
function zetVolume(m, e) { volume.m = m; volume.e = e; try { localStorage.setItem('milli.volume', JSON.stringify(volume)); } catch { } if (muz) muz.g.gain.setTargetAtTime(m / 100, ac.currentTime, .05); }
async function effect(k, reserve) {
  if (!ac) return; if (!GEL[k]) return reserve && snd(reserve);
  const b = await laadGeluid(naamVan(k)); if (!b) return;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = volume.e / 100; s.connect(g).connect(ac.destination); s.start(); return g;
}
async function muziek(k) {
  if (muzWil === k) return; muzWil = k;
  if (muz) { muz.g.gain.setTargetAtTime(0, ac.currentTime, .12); muz.s.stop(ac.currentTime + .7); muz = null; }
  if (!k || !GEL[k] || !ac) return;
  const rust = muzNa - performance.now(); if (rust > 0) { await new Promise(r => setTimeout(r, rust)); if (muzWil !== k || muz) return; }
  const [n, d] = GEL[k], b = await laadGeluid(n); if (!b || muzWil !== k || muz) return;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .1; s.loopEnd = .1 + d;
  g.gain.value = 0; g.gain.setTargetAtTime(volume.m / 100, ac.currentTime + .1, .25); s.connect(g).connect(ac.destination); s.start(0, .1); muz = { s, g };
}
let prev = null, showGel = null, showEind = 0;
function soundFor(S) {
  const p = prev; prev = { ph: S.phase, nr: S.nr, sel: S.sel, fl: S.flits, sh: S.show?.k, ri: S.riser, op: S.op, n: S.nabil?.pick, v: S.vote?.open, pr: S.prijs };
  // Eerst het startgeluid (of de belletjes van goed) laten uitklinken, dan pas de muziek
  if (p && S.phase !== p.ph) { const g = S.phase === 'q' && p.ph === 'intro' && !S.show ? 'start' : S.phase === 'reveal' ? 'goed' : null; if (g && GEL[g]?.[1] > 0) muzNa = performance.now() + GEL[g][1] * 1000; }
  muziek(S.phase !== 'q' || S.show || S.flits || S.op || S.sel != null ? null : 'vraag');
  if (!p) return;
  if (S.show && !p.sh) { showGel = null; effect(S.show.k === 'start' ? 'intro' : 'laatste', 'pop').then(g => { showGel = g; }); showEind = performance.now() + S.show.left; return; }
  if (p.sh && !S.show && showGel && performance.now() < showEind - 400) showGel.gain.setTargetAtTime(0, ac.currentTime, .1);   // overgeslagen
  if (S.phase !== p.ph) {
    if (S.phase === 'q' && p.ph === 'intro') effect('start', 'pop');
    else if (S.phase === 'q') snd('pop');
    if (S.phase === 'reveal') effect('goed', 'ok');
    if (S.phase === 'end') { if (S.won) { effect('gewonnen', 'win'); snorRegen(); } else if (S.how === 'fout') effect('fout', 'no'); else if (S.how === 'stop') effect('goed', 'ok'); }
  } else if (S.riser && !p.ri) effect('riser', 'lock');
  else if (S.flits && !p.fl) effect('hulp', 'lock');
  else if (S.op && !p.op) effect('tijd', 'no');
  else if (S.sel != null && (S.sel !== p.sel || S.nr !== p.nr)) effect('klik', 'lock');
  else if (S.prijs && !p.pr) { if (!S.won) effect('gewonnen', 'win'); snorRegen(); }
  else if (S.nabil?.pick !== p.n || S.vote?.open !== p.v) snd('pop');
}
function snorRegen() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const d = document.createElement('div'); d.className = 'regen'; d.setAttribute('aria-hidden', 'true');
  d.innerHTML = Array.from({ length: 40 }, () => `<svg viewBox="-100 -34 200 64" style="left:${Math.random() * 100}%;width:${30 + Math.random() * 60}px;animation-delay:${Math.random() * 2.5}s;color:${['#ff9a45', '#ff7a1c', '#f6ece6', '#d44f00'][Math.random() * 4 | 0]}"><use href="#stache" fill="currentColor"/></svg>`).join('');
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
  pc.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'connected') zet(); }); zet(); pc.zuinig = zet;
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
