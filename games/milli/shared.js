// Gedeeld door speler en host: tekenen van het beeld, de 3D-studio, geluid, camera.
// De bediening kan in een eigen venster staan (regie.html), daarom zoekt $ ook daar.
let regieDoc = null; const $ = id => document.getElementById(id) || regieDoc?.getElementById(id) || null;
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl = n => Number(n).toLocaleString('nl-NL');
const LET = ['A', 'B', 'C', 'D'];
const SNOR = '<svg class="snor" viewBox="-100 -34 200 64" aria-hidden="true"><use href="#stache"/></svg>';
const CAD = '<svg class="cad" viewBox="0 0 24 24" role="img" aria-label="met cadeau"><path d="M2 7h20v5H2ZM3.5 13.5h7.3V22H3.5ZM13.2 13.5h7.3V22h-7.3Z"/><path d="M12 7C9 1 3.5 2 5 5.2 6 7 9 7 12 7Zm0 0c3-6 8.5-5 7-1.8C18 7 15 7 12 7Z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
// Eigen knoplogo's voor de hulplijnen
const ICO = {
  ff: '<svg viewBox="0 0 64 44" aria-hidden="true"><text x="32" y="32" text-anchor="middle" font-family="Grand,Arial" font-weight="900" font-size="24" letter-spacing="-1">50:50</text></svg>',
  chat: '<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M7 3h31a5 5 0 0 1 5 5v15a5 5 0 0 1-5 5H20l-9 9v-9H7a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Z"/><path d="M47 14h10a5 5 0 0 1 5 5v15a5 5 0 0 1-5 5h-2v8l-9-8H31a5 5 0 0 1-5-5v-2h14a7 7 0 0 0 7-7Z" opacity=".8"/><g fill="#ffc02e"><circle cx="13" cy="15.5" r="3"/><circle cx="22.5" cy="15.5" r="3"/><circle cx="32" cy="15.5" r="3"/></g></svg>',
  nabil: '<svg viewBox="0 0 64 48" aria-hidden="true"><use href="#stache" transform="translate(32,26) scale(.32)"/></svg>',
  pas: '<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M10 22C12 11 21 5 32 5c8 0 14 3 18 8l6-5v18H38l6-6c-3-4-7-6-12-6-7 0-12 3-14 8Z"/><path d="M54 26C52 37 43 43 32 43c-8 0-14-3-18-8l-6 5V22h18l-6 6c3 4 7 6 12 6 7 0 12-3 14-8Z"/></svg>',
  stop: '<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M36 3h22v42H36v-6h16V9H36Z"/><path d="M24 11v9h20v8H24v9L6 24Z"/></svg>'
};
const LIFES = [['ff', '50-50'], ['chat', 'Vraag de chat'], ['nabil', 'Vraag Nabil'], ['pas', 'Pas']];
const N = MILLI.ladder.length;

// Wat je houdt als je stopt. Fout of te laat is 0.
const verdiend = right => right ? MILLI.ladder[right - 1] : 0;

function drawBoard(S, role) {
  const q = S.q, speler = role === 'speler', mine = speler && S.phase === 'q' && !S.busy;
  const eind = S.phase === 'end', haal = eind && S.how !== 'stop' && S.how !== 'win' ? 0 : S.right;   // verloren? Dan is de ladder leeg
  $('ladder').innerHTML = MILLI.ladder.map((p, i) => `<li class="${i < haal ? 'ok' : ''}${i === S.level && S.naam && S.phase !== 'end' ? S.phase === 'reveal' ? ' net' : ' now' : ''}"><span>${i + 1}</span>${SNOR}<b>${nl(p)}</b>${S.cad?.[i] ? CAD : ''}</li>`).join('');
  // Staand (telefoon en TikTok) zit de voortgang in de rand van de vraag: elf lampen, en een bordje met het bedrag
  const lamp = MILLI.ladder.map((p, i) => i < haal ? 'aan' : i === S.level && S.naam && !eind && S.phase !== 'reveal' ? 'nu' : '');
  if ($('lampjes').dataset.k !== lamp.join()) { $('lampjes').dataset.k = lamp.join(); $('lampjes').innerHTML = lamp.map(k => `<i class="${k}"></i>`).join(''); }
  $('bedrag').hidden = eind || !S.naam; $('bedrag').innerHTML = `${nl(MILLI.ladder[S.level])} ${S.cad?.[S.level] ? CAD : SNOR}`;
  $('stand').textContent = S.phase === 'end' ? 'Afgelopen' : S.phase === 'intro' ? '' : `Vraag ${S.level + 1} van ${N} voor ${nl(MILLI.ladder[S.level])} snorren`;

  // Goed? Dan kiest de speler zelf: door of claimen
  const kz = $('keuze'), cadHier = S.right > 0 && S.cad?.[S.right - 1]; kz.hidden = S.phase !== 'reveal' || (!speler && !cadHier);   // alleen als er een cadeau te winnen is, valt er iets te kiezen
  if (!kz.hidden) {
    const h = speler ? `<button type="button" class="knop" data-d="door">Volgende vraag</button>${cadHier ? `<button type="button" class="knop licht" data-d="claim"><b>Stop hier<small>en claim cadeau ${S.right}</small></b></button>` : ''}` : `<span>Doorgaan of cadeau ${S.right} claimen?</span>`;
    if (kz.dataset.k !== h) { kz.dataset.k = h; kz.innerHTML = h; }
  }

  $('stage').classList.toggle('vraagt', !!q && S.phase !== 'end');   // tijdens een vraag blijft die ook bij Camera 1, Camera 2 en Camera's in beeld
  // Vraag Nabil: grote letters, voor Nabil en op de telefoonversie. De speler ziet ze niet.
  const nk = $('nabilKies'); nk.hidden = !(!speler && S.nabil && S.nabil.pick == null && !S.vote?.open);
  if (!nk.hidden) { const h = LET.map((l, i) => q.opts[i] === null ? '' : `<button type="button" data-i="${i}" aria-label="${l}">${l}</button>`).join(''); if (nk.dataset.k !== S.nr + h) { nk.dataset.k = S.nr + h; nk.innerHTML = h; } }

  // Vraagbalk: vraag, of de uitslag aan het eind
  if (S.phase === 'end') {
    const t = { win: 'MILLIE! Jij bent een echte leeuw!', stop: 'Slim gestopt!', tijd: 'De tijd is om!', fout: 'Helaas, dat is fout!' }[S.how];
    $('vraag').innerHTML = `<span></span><br><strong>${nl(S.score)} snorren ${SNOR}</strong>`;
    $('vraag').firstChild.textContent = S.prijs ? S.naam + ' wint: ' + S.prijs + '!' : S.won && S.how === 'stop' ? 'Gewonnen! Cadeau ' + S.right + ' is voor jou!' : t;
  } else $('vraag').textContent = q ? q.text : role === 'host' && S.naam ? `Welkom ${S.naam}!` : 'Ben je er klaar voor?';
  $('vraag').parentNode.classList.toggle('lang', S.phase !== 'end' && !!q && q.text.length > 66);

  const sleutel = JSON.stringify([q, S.sel, S.phase, S.good, mine, S.riser, S.nabil?.pick, S.vote && !S.vote.open && S.vote.n]);
  if ($('opts').dataset.k !== sleutel) {
    $('opts').dataset.k = sleutel;
    $('opts').innerHTML = q ? q.opts.map((o, i) => {
      let c = o === null ? 'weg' : ''; if (S.sel === i) c += S.riser ? ' sel spannend' : ' sel';
      if (S.phase === 'reveal' || S.phase === 'end') { if (i === S.good) c += ' ok'; else if (S.sel === i) c += ' no'; }
      return `<div class="lijn"><button type="button" class="opt ${c}${o?.length > (S.vote && !S.vote.open || S.nabil?.pick === i ? 13 : 19) ? ' lang' : ''}" data-i="${i}" ${mine && o !== null ? '' : 'disabled'}><i>${LET[i]}</i><span>${o === null ? '' : esc(o)}</span>${o !== null && S.nabil?.pick === i ? `<em class="tn" title="Nabils gok">${SNOR}</em>` : ''}${o !== null && S.vote && !S.vote.open && S.vote.total ? `<em class="pct">${Math.round(S.vote.n[i] / S.vote.total * 100)}%</em>` : ''}</button></div>`;
    }).join('') : '';
  }
  $('opts').hidden = !q;

  // Hulplijnknoppen
  const stopMag = speler && cadHier && !S.busy && (S.phase === 'q' || S.phase === 'reveal');
  $('lifes').innerHTML = LIFES.map(([k, t]) => `<button type="button" class="life ${S.lives[k] ? '' : 'op'}" data-k="${k}" ${mine && S.lives[k] ? '' : 'disabled'}><i>${ICO[k]}</i><span>${t}</span></button>`).join('') +
    `<button type="button" class="life${speler && !stopMag ? ' uit' : ''}" data-k="stop" ${stopMag ? '' : 'disabled'}><i>${ICO.stop}</i><span>Stoppen</span></button>`;

  // Scherm in het midden: chatstemming en Nabils gok
  const v = S.vote; let html = '';
  if (v) html += `<div class="box${v.open ? '' : ' klaar'}"><h2>${v.open ? 'De chat stemt <span id="tik"></span>' : 'De chat zegt'}</h2><p>${v.open ? 'Typ A, B, C of D. ' : ''}<span style="white-space:nowrap">${v.total} ${v.total === 1 ? 'stem' : 'stemmen'}</span></p><div class="bars">` +
    LET.map((l, i) => { if (q && q.opts[i] === null) return ''; const p = v.total ? Math.round(v.n[i] / v.total * 100) : 0; return `<div data-i="${i}">${p}%<span><i style="height:${p}%"></i></span><b>${l}</b></div>`; }).join('') + '</div></div>';
  if (S.nabil) html += `<div class="box praat"><h2>Nabil ${S.nabil.pick == null ? 'denkt na…' : 'zegt ' + LET[S.nabil.pick]}</h2><p>${S.nabil.pick == null ? 'Hij weet het antwoord zelf ook niet.' : esc(q?.opts[S.nabil.pick] ?? '')}</p></div>`;
  $('hulp').innerHTML = html; $('hulp').hidden = !html || S.phase !== 'q';

  // Klok
  const kl = !!S.timer && S.phase === 'q'; $('tijd').hidden = !kl; $('vraagL').classList.toggle('klok', kl);
  clearInterval(tikT);
  const t0 = Date.now(), f = () => {
    const d = Date.now() - t0;
    if (S.vote?.open && $('tik')) $('tik').textContent = Math.max(0, Math.ceil((S.vote.left - d) / 1000)) + 's';
    if (S.timer) { const l = Math.max(0, S.timer.left - (S.timer.run ? d : 0)); $('tijd').textContent = Math.ceil(l / 1000); $('vraagL').style.setProperty('--t', 1 - Math.min(1, l / MILLI.seconds / 1000)); const bijna = kl && S.timer.run && l < 10000; $('vraagL').classList.toggle('bijna', bijna); if (W3 && bijna !== W3.stand.bijna) W3.zet({ ...W3.stand, bijna }); }
  };
  studio(S, role); toonShow(S); f(); if (S.vote?.open || S.timer?.run) tikT = setInterval(f, 100);
}
let tikT;

/* ---------- de 3D-studio (map drie). Zonder 3D-kaart blijft de foto van de studio staan ---------- */
let W3 = null, w3Oud = null, w3Wacht = null, w3Film = 0; const DRIE = { hulp: 3.6 };
const kortSter = n => { let h = 0; for (const c of String(n || '')) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h; };
const wStand = S => ({ fase: S.phase, naam: S.naam || '', right: S.phase === 'end' && (S.how === 'fout' || S.how === 'tijd') ? 0 : S.right, sel: S.sel, riser: !!S.riser, how: S.how, denk: !!S.nabil || !!S.vote, bijna: false });
/* wat verandert er? Daar hoort een animatie bij */
function wMoment(S, p) {
  if (S.show) return p?.show === S.show.k + S.nr ? null : [S.show.k, Math.max(0, MILLI.showSeconds - S.show.left / 1000)];
  if (p?.show && !S.show) return ['stop'];
  if (S.flits) return p?.flits === S.flits ? null : p ? [S.flits, 0, { weg: S.halve }] : null;
  if (!p || p.phase === S.phase && p.nr === S.nr) return null;
  if (S.phase === 'reveal') return ['goed', 0];
  if (S.phase === 'end') return S.how === 'win' ? ['win', 0] : S.how === 'stop' ? ['stop1', 0, { cadeau: !!S.won }] : ['fout', 0, { van: S.right }];
  return ['stop'];
}
function studio(S) {
  const p = w3Oud, m = wMoment(S, p); w3Oud = { phase: S.phase, nr: S.nr, flits: S.flits, show: S.show && S.show.k + S.nr };
  if (m && m[0] === 'win') { w3Film = performance.now() + 7100; setTimeout(() => film(), 7150); } if (S.phase !== 'end') w3Film = 0; film(S);
  if (S.phase === 'reveal' && m?.[0] === 'goed') pop(S);
  if (!W3) { w3Wacht = [S, m && m[0] !== 'stop' ? m : w3Wacht?.[1], performance.now()]; return; }
  W3.zet(wStand(S)); if (m) m[0] === 'stop' ? W3.stop() : W3.speel(m[0] === 'stop1' ? 'stop' : m[0], m[1], m[2]); W3.begin = performance.now() - (m?.[1] || 0) * 1000;
}
/* tijdens een film gaan vraag, antwoorden en ladder weg en staan de camera's in de hoeken */
let filmNu = '', filmS = null; function film(S = filmS) {
  filmS = S; const st = $('stage'), k = !S ? '' : S.show ? S.show.k : S.flits ? 'hulp' : S.phase === 'end' && w3Film > performance.now() ? 'win' : ''; if (k !== filmNu) { filmNu = k; st.classList.toggle('film', !!k); } st.classList.toggle('fnabil', S?.flits === 'nabil');
  const stil = S?.show?.k === 'start' && S.show.left > (MILLI.showSeconds - 3.1) * 1000; st.classList.toggle('stil', stil); if (stil) setTimeout(() => $('stage').classList.remove('stil'), S.show.left - (MILLI.showSeconds - 3.1) * 1000);
  /* aan het eind van de openingsshow schuift het spel zelf al in beeld */
  if (S?.show) { const ms = S.show.left - (MILLI.showSeconds - 5.15) * 1000, nr = S.show.k + S.nr; clearTimeout(filmT); filmT = setTimeout(() => { if (filmS?.show && filmS.show.k + filmS.nr === nr) { filmNu = 'x'; st.classList.remove('film'); } }, Math.max(0, ms)); }
} let filmT;
async function start3d() {
  if (W3 || start3d.bezig) return; start3d.bezig = true; const doek = $('drie');
  try {
    const m = await import('./drie/wereld.js?v=49'), licht = document.body.classList.contains('tel') || matchMedia('(pointer:coarse)').matches || new URLSearchParams(location.search).has('licht'); if (new URLSearchParams(location.search).has('geen3d')) throw Error('uitgezet');
    const w = new m.Wereld(doek, { licht }); let vorig = 0, traag = 0, tel = 0; const rustig = 1000 / 31, snel = licht ? rustig : 1000 / 62, meet = () => { const b = $('stage').getBoundingClientRect(), q = $('plek3d').getBoundingClientRect(); if (!b.width) return; w.maat(b.width, b.height); if (q.height > 20) w.plek = { x: (q.left + q.width / 2 - b.left) / b.width, y: (q.top + q.height / 2 - b.top) / b.height, w: q.width / b.width, h: q.height / b.height }; };
    w.meet = meet; new ResizeObserver(meet).observe($('stage')); new ResizeObserver(meet).observe($('plek3d')); W3 = w; if (w3Wacht) { const [S, mo, t] = w3Wacht, na = (performance.now() - t) / 1000; w.zet(wStand(S)); if (mo && mo[1] + na < 6) { w.speel(mo[0] === 'stop1' ? 'stop' : mo[0], mo[1] + na, mo[2]); w.begin = performance.now() - (mo[1] + na) * 1000; } } meet();
    const lus = nu => {
      requestAnimationFrame(lus); if (document.hidden || !doek.offsetParent) return; if (nu - vorig < (w.anim ? snel : rustig) - 4) return; const dt = Math.min(.25, (nu - vorig) / 1000 || .016); vorig = nu;
      /* loopt het beeld achter op het geluid, dan springt de animatie bij */
      if (w.anim) { const echt = (performance.now() - w.begin) / 1000; if (echt - w.anim.t > .14) w.anim.t = echt - dt; }
      w.stap(dt); w.teken(dt); doek.classList.add('aan');
      /* te zwaar voor deze computer? Dan minder scherp */
      if (!w.anim && ++tel > 30) { traag = traag * .96 + dt * .04; if (traag > (licht ? .06 : .042) && w.p.pr > .7) { w.p.pr = Math.max(.7, w.p.pr * .8); w.p.maat(w.p.w, w.p.h); tel = -30; traag = 0; } }
    }; requestAnimationFrame(lus);
  } catch (e) { console.warn('3D staat uit:', e.message); start3d.bezig = false; W3 = null; }
}
/* goed: het bedrag springt boven de speler uit */
function pop(S) { const el = $('show'); clearTimeout(pop.t); el.hidden = false; el.className = 'sgoed'; el.innerHTML = `<p class="kreet">${nl(MILLI.ladder[S.right - 1])}</p>`; pop.t = setTimeout(() => { if (el.className === 'sgoed') { el.hidden = true; el.innerHTML = ''; } }, 2600); }

// De titels over de film heen. De tijden staan in milli.css en lopen gelijk met drie/wereld.js en met het geluid (intro1, laatste1, jingles)
let showNu = '';

function toonShow(S) {
  const win = S.phase === 'end' && S.how === 'win', k = S.show ? S.show.k + S.nr : S.flits ? 'h' + S.flits + S.nr : win ? 'win' + S.naam : ''; if (k === showNu) return; const eerst = showNu === ''; showNu = k;
  const el = $('show'), st = $('stage'); st.classList.toggle('opkomst', S.show?.k === 'start'); if (!k) { if (el.className !== 'sgoed') { el.hidden = true; el.innerHTML = ''; } return; } clearTimeout(pop.t);
  el.hidden = false; if (win) { if (w3Film < performance.now()) { el.hidden = true; return; } el.className = 'swin'; el.innerHTML = `<p class="kreet">Millie!</p><p class="naamb"><b>${esc(S.naam)}</b><em>is millionair!</em></p>`; setTimeout(() => { if (el.className === 'swin') el.hidden = true; }, 7300); return; }
  if (S.flits) { el.className = 'shulp'; el.innerHTML = `<p class="sub">Hulplijn</p><p class="kreet">${{ ff: '50-50', chat: 'Vraag de chat', nabil: 'Vraag Nabil', pas: 'Pas!' }[S.flits]}</p>`; return; }
  el.style.setProperty('--s0', (S.show.left / 1000 - MILLI.showSeconds) + 's'); const start = S.show.k === 'start'; el.className = start ? 'sstart' : 'slaatste';
  el.innerHTML = start ? `<img class="shlogo" src="${$('logoM').getAttribute('src')}" alt="Wie wil een millie?"><p class="naamb"><b>${esc(S.naam)}</b><em>wil een millie!</em></p>`
    : `<p class="kreet woorden"><span>De</span> <span>laatste</span> <span>vraag</span></p><p class="kreet miljoen">${nl(MILLI.ladder[N - 1])}</p><p class="naamb"><em>snorren</em>${SNOR}${S.cad?.[N - 1] ? '<em>en een cadeau</em>' + CAD : ''}</p>`;
  requestAnimationFrame(vlucht); vlucht();
}
// Aan het eind vliegt het logo precies naar zijn plek tussen de camera's
function vlucht() {
  const l = document.querySelector('.shlogo'), d = $('logoM'); if (!l) return; if (!d.offsetWidth) { l.classList.add('weg'); return; }
  l.style.setProperty('--tx', d.offsetLeft + d.offsetWidth / 2 - l.offsetLeft - l.offsetWidth / 2 + 'px'); l.style.setProperty('--ty', d.offsetTop + d.offsetHeight / 2 - l.offsetTop - l.offsetHeight / 2 + 'px'); l.style.setProperty('--ts', Math.min(d.offsetWidth / l.offsetWidth, d.offsetHeight / l.offsetHeight));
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
let mt; const meld = t => { const doc = regieDoc || document; for (const q of [document, regieDoc]) q?.querySelector('.melding')?.remove(); clearTimeout(mt); const d = doc.createElement('div'); d.className = 'melding'; d.setAttribute('role', 'status'); d.textContent = t; doc.body.append(d); mt = setTimeout(() => d.remove(), 6000); };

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
  else if (S.flits && !p.fl) effect(GEL['hulp_' + S.flits] ? 'hulp_' + S.flits : 'hulp', 'lock');
  else if (S.op && !p.op) effect('tijd', 'no');
  else if (S.sel != null && (S.sel !== p.sel || S.nr !== p.nr)) effect('klik', 'lock');
  else if (S.prijs && !p.pr) { if (!S.won) effect('gewonnen', 'win'); snorRegen(); }
  else if (S.nabil?.pick !== p.n || S.vote?.open !== p.v) snd('pop');
}
function snorRegen() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const d = document.createElement('div'); d.className = 'regen'; d.setAttribute('aria-hidden', 'true');
  d.innerHTML = Array.from({ length: 40 }, () => `<svg viewBox="-100 -34 200 64" style="left:${Math.random() * 100}%;width:${30 + Math.random() * 60}px;animation-delay:${Math.random() * 2.5}s;color:${['#ffc02e', '#a56bff', '#fff3dc', '#ff7d1a'][Math.random() * 4 | 0]}"><use href="#stache" fill="currentColor"/></svg>`).join('');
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
