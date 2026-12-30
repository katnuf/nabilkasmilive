// De animaties: de intro, een nieuwe ronde, de stemming, geschoren worden en de onthulling.
// Ze liggen als één laag over het beeld (#film) en gebruiken de echte camera's van de spelers. De tijden lopen gelijk met de geluiden in de map geluid.
const INTRO = 16600, ONTHUL = 6600, KLIP = {}, KAMER = ['theater', 'landhuis', 'verhoor', 'bewaking', 'kapsalon'], OM = [0, 900, 1700, 2400, 3000, 3500, 3900, 4200, 4450, 4650];
const ZIN = ['Te vertrouwen?', 'Of toch niet?', 'Kijk goed.', 'Weet iets.', 'Lacht te vroeg.', 'Zegt niks.', 'Te rustig.', 'Knippert vaak.', 'Ziet er eerlijk uit.', 'Heeft een plan.'];
let filmNu = null, filmWeg, filmDoek = [], animAan = true;
try { animAan = JSON.parse(localStorage.getItem('snor.anim')) ?? !RUSTIG; } catch { }
for (const k of ['snor', 'stoel']) { const v = KLIP[k] = document.createElement('video'); v.muted = v.playsInline = true; v.preload = 'auto'; v.className = 'klip'; }

/* Een ruimte beeldvullend. Eigen foto's (map film), liggend en staand apart gemaakt, dus scherp en zonder het raam van de studio ervoor. */
const foto = (id, l) => `film/${id}-${opTel ? 'staand' : 'liggend'}-${l}.webp?v=38`, kamer = (id, l) => `<i class="kmr"><img src="${foto(id, l)}" alt="" decoding="sync"></i>`;
/* alvast ophalen, dan staat elke plek er in de film meteen */
const FOTO = []; let fotoS = '';
function laadFilm() {
  const k = opTel ? 'staand' : 'liggend'; if (k === fotoS) return; fotoS = k; FOTO.length = 0;
  if (speler) return laadIntro(k); for (const id of [...KAMER, 'steeg']) for (const l of ['aan', 'uit']) { const i = new Image(); i.src = foto(id, l); FOTO.push(i); } for (const n in KLIP) { KLIP[n].src = `clip/${n}${opTel ? '-s' : ''}.mp4?v=38`; KLIP[n].load(); } }
/* Bij een speler is de intro één kant-en-klaar filmpje (film/intro-*.mp4), met alleen de camera's van de spelers er los overheen. Alle foto's
   en lagen los afspelen kost een telefoon veel te veel geheugen: een iPhone sluit de pagina dan af. We halen het filmpje al in de wachtkamer op. */
let introB = {};
function laadIntro(k) {
  for (const n in KLIP) { KLIP[n].pause(); KLIP[n].removeAttribute('src'); KLIP[n].preload = 'none'; } const v = KLIP.intro ||= Object.assign(document.createElement('video'), { muted: true, playsInline: true, className: 'klip' }); v.setAttribute('playsinline', '');
  const recht = v.dataset.recht = new URL(`film/intro-${k}.mp4?v=38`, location.href).href, zet = () => { if (fotoS !== k || v.src === introB[k]) return; v.src = introB[k]; v.load(); setTimeout(() => { if (v.src === introB[k] && v.readyState < 1) { introB[k] = v.src = recht; v.load(); } }, 5000); }; if (introB[k]) return zet();
  fetch(`film/intro-${k}.mp4?v=38`).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => { introB[k] = URL.createObjectURL(b); zet(); }).catch(() => { introB[k] = recht; zet(); });
}
/* Camera van een speler groot in beeld: het getekende silhouet, met de echte camera eroverheen zodra die er is */
const kop = (p, c = '') => `<div class="kop ${c}" data-kop="${p.id}" style="--k:${p.kleur}">${mens(p.kleur, p.id - 1).replaceAll(`l${p.id - 1}"`, `f${p.id}${c}"`).replaceAll(`#l${p.id - 1})`, `#f${p.id}${c})`)}<canvas ${speler ? `data-mz="${p.id}"` : ''}></canvas></div>`;
function tekenKoppen() {
  if (speler) return tekenMoz();   // bij een speler komen de camera's uit het verzamelbeeld
  for (const c of filmDoek) {
    const d = c.parentElement, p = V?.spelers.find(x => x.id === +d.dataset.kop), v = document.querySelector(`#sp${d.dataset.kop} video`); if (!v || v.hidden || !v.videoWidth || p?.dicht || !d.offsetWidth || c.dataset.vast) continue;
    const W = c.width = Math.min(960, d.offsetWidth), H = c.height = Math.round(W * d.offsetHeight / d.offsetWidth), s = Math.max(W / v.videoWidth, H / v.videoHeight), w = v.videoWidth * s, h = v.videoHeight * s;
    c.getContext('2d').drawImage(v, (W - w) / 2, (H - h) * .35, w, h);
  }
}
function stopFilm() { if (!filmNu) return; clearTimeout(filmWeg); filmDoek = []; for (const k in KLIP) KLIP[k].pause();
  // alles meteen loslaten: Safari ruimt plaatjes en doeken anders pas veel later op, en dan loopt het geheugen van een telefoon vol
  const f = $('#film'); if (f) { f.getAnimations?.({ subtree: true }).forEach(a => a.cancel()); for (const k in KLIP) KLIP[k].remove(); f.querySelectorAll('canvas').forEach(c => { c.width = c.height = 0; }); f.querySelectorAll('img').forEach(i => i.removeAttribute('src')); f.remove(); }
  if (speler) for (const k in KLIP) if (KLIP[k].hasAttribute('src') && (k !== 'intro' || filmNu === 'intro')) { KLIP[k].removeAttribute('src'); KLIP[k].load(); } filmNu = null; document.body.classList.remove('filmt'); }
/* bouw de laag op en geef een hulpje terug: a(wat, stappen, begin, duur) in milliseconden vanaf het begin van de film */
function film_(n, html, duur, van) {
  stopFilm(); const f = document.createElement('div'); f.id = 'film'; f.className = 'f-' + n; f.innerHTML = html; $('#st').append(f); filmNu = n; document.body.classList.add('filmt'); if (!speler) f.querySelectorAll('.kmr img').forEach(i => i.decode?.().catch(() => { })); filmDoek = [...f.querySelectorAll('canvas')]; tekenKoppen(); filmWeg = setTimeout(stopFilm, duur - van);
  const a = (q, stap, t, d, ease = 'linear') => (typeof q === 'string' ? f.querySelectorAll(q) : [q]).forEach(e => { const x = e.animate(stap, { delay: t, duration: d, fill: 'both', easing: ease }); x.currentTime = van; });
  a.toon = (q, t, d) => (typeof q === 'string' ? f.querySelectorAll(q) : [q]).forEach(e => { const x = e.animate([{ visibility: 'visible' }, { visibility: 'visible' }], { delay: t, duration: d }); x.currentTime = van; });
  // korte flits. Zacht en niet vaker dan drie keer per seconde, dat is prettiger voor gevoelige ogen
  a.flits = (t, d = 140, o = .3) => { const e = f.querySelector('.fl'), x = e.animate([{ opacity: o }, { opacity: 0 }], { delay: t, duration: d }); x.currentTime = van; };
  a.klip = (k, t, d, snel = 1) => { const v = KLIP[k]; if (!v.hasAttribute('src')) v.src = k === 'intro' ? introB[fotoS] || v.dataset.recht : `clip/${k}${opTel ? '-s' : ''}.mp4?v=38`; f.querySelector(`[data-klip=${k}]`)?.append(v); v.playbackRate = snel; v.currentTime = Math.max(0, van - t) / 1000 * snel; setTimeout(() => { if (filmNu === n) v.play().catch(() => { }); }, Math.max(0, t - van)); };
  a.f = f; return a;
}
const SLAM = [{ opacity: 0, transform: 'scale(2.3)', filter: 'blur(14px)' }, { opacity: 1, transform: 'scale(.97)', filter: 'blur(0)', offset: .7 }, { opacity: 1, transform: 'scale(1)', filter: 'blur(0)' }];

const FILMS = {
  /* 16,6 seconden: de snor in strijklicht, de steeg, vijf ruimtes, alle spelers, de stoel, het logo */
  intro(van) {
    const P = V.spelers, n = Math.max(1, P.length), per = 5000 / n;
    const a = film_('intro', `<div class="s" data-klip="snor"></div><div class="s d1">${kamer('steeg', 'aan')}${kamer('steeg', 'uit')}</div>${KAMER.map((k, i) => `<div class="s d2" data-i="${i}">${kamer(k, 'aan')}${kamer(k, 'uit')}</div>`).join('')}
      ${P.map((p, i) => `<div class="s d3 ${i % 2 ? 'om' : ''}" data-i="${i}" style="--k:${p.kleur}">${kop(p, 'ach')}${kop(p)}<div class="wie_"><h1 style="font-size:${Math.min(opTel ? 190 : 230, (opTel ? 1500 : 1500) / Math.max(4, p.naam.length))}px">${esc(p.naam)}</h1><p>${ZIN[(i * 7 + P.length) % ZIN.length]}</p></div></div>`).join('')}
      <div class="s d4" data-klip="stoel"></div><div class="s tx"><h1 class="t1">Eén van hen</h1><h1 class="t2">is de snor</h1></div>
      <div class="s d5">${kamer('kapsalon', 'uit')}<img src="${LOGO}" alt=""></div><i class="fl"></i>`, INTRO + 500, van), g = 'cubic-bezier(.2,.8,.3,1)';
    a.toon('[data-klip=snor]', 0, 2500); a.klip('snor', 0, 2500); a('[data-klip=snor]', [{ opacity: 0, transform: 'scale(1)' }, { opacity: 1, offset: .16 }, { opacity: 1, transform: 'scale(1.08)' }], 0, 2500);
    a.toon('.d1', 2500, 1500); a('.d1', [{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }], 2500, 1500); a('.d1 .kmr:last-of-type', [{ opacity: 0 }, { opacity: 0, offset: .74 }, { opacity: 1, offset: .75 }, { opacity: 1, offset: .82 }, { opacity: 0, offset: .83 }, { opacity: 0, offset: .92 }, { opacity: 1, offset: .93 }, { opacity: 1 }], 2500, 1500);
    a.f.querySelectorAll('.d2').forEach((e, i) => { const t = 4000 + i * 500; a.toon(e, t, 500); a(e, [{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }], t, 500); a(e.lastElementChild, [{ opacity: 0 }, { opacity: 0, offset: .58 }, { opacity: 1, offset: .6 }, { opacity: 1 }], t, 500); });
    a.f.querySelectorAll('.d3').forEach((e, i) => { const t = 6500 + i * per, z = i % 2 ? -1 : 1; a.toon(e, t, per); a(e.children[0], [{ transform: 'scale(1.15)' }, { transform: 'scale(1.3)' }], t, per); a(e.children[1], [{ transform: `translateX(${z * 160}px) scale(1.12)` }, { transform: 'translateX(0) scale(1)', offset: .22, easing: 'linear' }, { transform: `translateX(${z * -26}px) scale(1.04)` }], t, per, 'cubic-bezier(.1,.9,.3,1)'); a(e.querySelector('h1'), [{ transform: `translateX(${z * -260}px)`, opacity: 0 }, { transform: 'none', opacity: 1, offset: .2 }, { transform: `translateX(${z * 22}px)`, opacity: 1 }], t, per); a(e.querySelector('p'), [{ opacity: 0 }, { opacity: 0, offset: .4 }, { opacity: 1, offset: .44 }, { opacity: 1 }], t, per); if (t >= van) { setTimeout(() => { if (filmNu === 'intro') snd('naam'); }, t - van); } });
    a.toon('.d4', 11500, 2000); a.klip('stoel', 11500, 2000); a('.d4', [{ transform: 'scale(1.04)' }, { transform: 'scale(1.14)' }], 11500, 2000); a.toon('.t1', 11700, 780); a('.t1', SLAM, 11700, 260, g); a.toon('.t2', 12500, 1000); a('.t2', SLAM, 12500, 260, g);
    a.toon('.d5', 14000, 3100); a('.d5 .kmr', [{ transform: 'scale(1.14)', opacity: .9 }, { transform: 'scale(1)', opacity: .55 }], 14000, 3100); a('.d5>img', [{ transform: 'scale(1.9)', opacity: 0 }, { transform: 'scale(.96)', opacity: 1, offset: .06 }, { transform: 'scale(1)', offset: .1 }, { transform: 'scale(1.05)', opacity: 1 }], 14000, 3100);
    a.flits(2500, 160); a.flits(6500, 160); a.flits(11500, 160); a.flits(14000, 460, .95);
    a.f.animate([{ opacity: 1 }, { opacity: 0 }], { delay: INTRO, duration: 480, fill: 'both' }).currentTime = van;
    snd('intro', { van: van / 1000 });
  },
  /* 2,4 seconden: licht uit, kijk door een snor de nieuwe plek in */
  ronde(van, v) {
    const d = design === 'klassiek' ? 'kapsalon' : design;
    const a = film_('ronde', `<div class="s r1">${kamer(d, 'uit')}${kamer(d, 'aan')}</div><div class="s tx"><h1 class="t1 ${v.ronde + 1 === v.rondes ? 'lang' : ''}">${v.ronde + 1 === v.rondes ? 'Laatste ronde' : 'Ronde ' + (v.ronde + 1)}</h1><p class="t2">${design === 'klassiek' ? '' : DESIGNS[design]}</p></div>
      <svg class="s gat" viewBox="0 0 ${opTel ? '1080 1920' : '1920 958'}" preserveAspectRatio="xMidYMid slice"><path class="gp" fill-rule="evenodd" d="M-60000-60000H60000V60000H-60000z ${SNORP}"/></svg><i class="fl"></i>`, 2400, van);
    a.toon('.r1', 0, 2400); a('.r1', [{ transform: 'scale(1.3)' }, { transform: 'scale(1.05)', offset: .4 }, { transform: 'scale(1)' }], 0, 2400, 'cubic-bezier(.2,.7,.3,1)');
    a('.r1 .kmr:last-of-type', [{ opacity: 0 }, { opacity: 0, offset: .3 }, { opacity: 1, offset: .31 }, { opacity: 0, offset: .37 }, { opacity: 1, offset: .43 }, { opacity: 1, offset: .79 }, { opacity: 0, offset: .8 }, { opacity: 0, offset: .83 }, { opacity: 1, offset: .84 }, { opacity: 1 }], 0, 2400);
    const cx = opTel ? 540 : 960, cy = opTel ? 960 : 479; a.toon('.gat', 0, 760); a('.gp', [{ transform: `translate(${cx}px,${cy}px) scale(.02) translate(-50px,-17px)` }, { transform: `translate(${cx}px,${cy}px) scale(7) translate(-50px,-17px)`, offset: .42, easing: 'cubic-bezier(.6,0,.9,.4)' }, { transform: `translate(${cx}px,${cy}px) scale(8.4) translate(-50px,-17px)`, offset: .62, easing: 'cubic-bezier(.7,0,1,.5)' }, { transform: `translate(${cx}px,${cy}px) scale(210) translate(-50px,-13px)` }], 60, 700);
    a.toon('.t1', 500, 1900); a('.t1', SLAM, 500, 200, 'cubic-bezier(.2,.8,.3,1)'); a.toon('.t2', 800, 1600); a('.t2', [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], 800, 220, 'ease-out'); a.flits(500, 160);
    a.f.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 2080, duration: 320, fill: 'both' }).currentTime = van; snd('ronde', { van: van / 1000 });
  },
  /* 1,4 seconde: een duim drukt op het glas */
  stem(van) {
    const a = film_('stem', `<div class="s ddk"></div><div class="s md"><i class="afdr2"></i></div><i class="scan"></i><div class="s tx"><h1 class="t1">De test</h1><p class="t2">Wie is de snor?</p></div><i class="fl"></i>`, 1400, van);
    a('.ddk', [{ opacity: 0 }, { opacity: 1 }], 0, 90); a('.afdr2', [{ opacity: 0, transform: 'scale(1.7) rotate(-10deg)', filter: 'blur(26px)' }, { opacity: 1, transform: 'scale(.94) rotate(-4deg)', filter: 'blur(0)', offset: .12 }, { transform: 'scale(1) rotate(-4deg)', opacity: 1, offset: .2 }, { transform: 'scale(1.03) rotate(-4deg)', opacity: 1, offset: .8 }, { transform: 'scale(1.5) rotate(-2deg)', opacity: 0 }], 0, 1400);
    a('.scan', [{ transform: 'translateY(-60px)', opacity: 1 }, { transform: `translateY(${opTel ? 2400 : 1000}px)`, opacity: 1 }], 380, 640, 'ease-in-out'); a.toon('.t1', 140, 1260); a('.t1', SLAM, 140, 170); a.toon('.t2', 420, 980); a('.t2', [{ opacity: 0 }, { opacity: 1 }], 420, 120); a.flits(140, 150);
    a.f.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 1180, duration: 220, fill: 'both' }).currentTime = van; snd('stem', { van: van / 1000 });
  },
  /* 1 seconde: het scheermes gaat door de naam en door de camera */
  weg(van, v) {
    const p = v.spelers.find(x => x.id === v.uitslag.nu.p[0]), t = $('#sp' + p.id + ' .cam'), r = $('#rij'), sp = $('#sp' + p.id), s = speler && opTel ? sp : $('#spiegel'), bx = `left:${r.offsetLeft + sp.offsetLeft}px;top:${r.offsetTop + sp.offsetTop}px;width:${t.offsetWidth}px;height:${t.offsetHeight}px`;
    const a = film_('weg', `<div class="helft h1_" style="${bx}">${kop(p, 'hb')}</div><div class="helft h2_" style="${bx}">${kop(p, 'ho')}</div><div class="snede" style="left:${s.offsetLeft + s.offsetWidth / 2}px;top:${s.offsetTop + s.offsetHeight / 2}px"><i></i></div><img class="mes" src="clip/mes.webp?v=38" alt="" style="left:${s.offsetLeft + s.offsetWidth / 2}px;top:${s.offsetTop + s.offsetHeight / 2}px"><i class="fl"></i>`, 1300, van), W = s.offsetWidth;
    filmDoek.forEach(c => { c.dataset.vast = 1; if (speler && !c._ok) tekenMoz(); });
    a('.mes', [{ transform: `translate(-50%,-50%) translate(${W * .85}px,${-W * .36}px) rotate(-23deg) scale(1.25)`, opacity: 1 }, { transform: `translate(-50%,-50%) translate(${-W * .95}px,${W * .40}px) rotate(-23deg) scale(1.25)`, opacity: 1, offset: .96 }, { opacity: 0 }], 0, 340, 'cubic-bezier(.5,0,.6,1)');
    a('.snede i', [{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 1, offset: .3 }, { transform: 'scaleX(1) scaleY(.1)', opacity: 0 }], 150, 420, 'ease-out'); a.flits(300, 150, .28);
    a('.h1_', [{ transform: 'none', opacity: 1 }, { transform: 'translate(-34px,-40px) rotate(-9deg)', opacity: 1, offset: .55 }, { transform: 'translate(-60px,30px) rotate(-16deg)', opacity: 0 }], 300, 900, 'cubic-bezier(.2,.8,.4,1)'); a('.h2_', [{ transform: 'none', opacity: 1 }, { transform: 'translate(34px,26px) rotate(8deg)', opacity: 1, offset: .55 }, { transform: 'translate(60px,130px) rotate(15deg)', opacity: 0 }], 300, 900, 'cubic-bezier(.2,.8,.4,1)');
    const x = $(speler && opTel ? '#scherm' : '#spiegel').animate([0, -14, 12, -8, 5, 0].map((q, i) => ({ transform: `translate(${q}px,${i % 2 ? 7 : -5}px)` })).concat({ transform: 'none' }), { delay: 300, duration: 380 }); x.currentTime = van; snd('weg', { van: van / 1000 });
  },
  /* 6,6 seconden: twee over, het licht springt heen en weer, de stoel draait, en dan is het de camera van de snor */
  onthul(van, v) {
    const [l, r] = v.over.map(i => v.spelers.find(p => p.id === i));
    const a = film_('onthul', `<div class="s o1"><div class="hl li">${kop(l, 'fi')}<b style="--k:${l.kleur}">${esc(l.naam)}</b></div><div class="hl re">${kop(r, 'fi')}<b style="--k:${r.kleur}">${esc(r.naam)}</b></div><i class="naad"></i></div><div class="s zw"></div><div class="s d4" data-klip="stoel"></div><i class="fl"></i>`, ONTHUL + 500, van), donker_ = speler ? { opacity: .16 } : { filter: 'brightness(.16) saturate(.3)' }, licht = speler ? { opacity: 1 } : { filter: 'brightness(1.12) saturate(1.05)' }; // telefoons: geen filters
    a.toon('.o1', 0, 4800); a.f.querySelectorAll('.hl').forEach((e, k) => { OM.forEach((t, i) => { const aan = i % 2 === k, eind = OM[i + 1] ?? 4800; e.animate([aan ? licht : donker_, aan ? licht : donker_], { delay: t, duration: eind - t }).currentTime = van; }); a(e, [{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }], 0, 4800); });
    a.toon('.zw', 4800, 1800); a.toon('.d4', 4850, 1750); a.klip('stoel', 4850, 1750, .98); a('.d4', [{ transform: 'scale(1.05)', opacity: 0 }, { opacity: 1, offset: .12 }, { transform: 'scale(1.5)', opacity: 1 }], 4850, 1750, 'cubic-bezier(.5,0,.9,.6)');
    if (!speler) a('.d4', [{ filter: 'brightness(1)' }, { filter: 'brightness(5)' }], ONTHUL - 160, 160, 'ease-in'); a.flits(ONTHUL, 480, .95); snd('onthul', { van: van / 1000 });
  }
};
/* Dezelfde films op het scherm van een speler, maar licht: weinig lagen, geen wazige filters */
const SLAG = SLAM.map(({ filter, ...x }) => x);
const LICHT = {
  intro(van) {
    const P = V.spelers, per = 5000 / Math.max(1, P.length), a = film_('intro', `<div class="s licht_">${kamer('steeg', 'uit')}</div><div class="s licht_" data-klip="intro"></div><div class="s d3 licht_" hidden></div>`, INTRO + 500, van), d = a.f.lastElementChild, g = 'cubic-bezier(.1,.9,.3,1)'; a.klip('intro', 0, INTRO);
    // speelt hij niet, dan nog één keer rechtstreeks van de site
    const f = KLIP.intro, tik0 = Date.now() - van; setTimeout(() => { if (filmNu !== 'intro' || f.currentTime > van / 1000 + .1 || f.src === f.dataset.recht) return; introB = {}; f.src = f.dataset.recht; f.currentTime = (Date.now() - tik0) / 1000; f.play().catch(() => { }); }, 900);
    // één vak voor alle spelers: elke keer de volgende erin
    P.forEach((p, i) => { const t = 6500 + i * per; if (t + per <= van) return; setTimeout(() => {
      if (filmNu !== 'intro' || !d.isConnected) return; const z = i % 2 ? -1 : 1, D = 420; d.hidden = false; d.className = 's d3 licht_' + (i % 2 ? ' om' : ''); d.style.setProperty('--k', p.kleur);
      d.innerHTML = `${kop(p)}<div class="wie_"><h1 style="font-size:${Math.min(opTel ? 190 : 230, 1500 / Math.max(4, p.naam.length))}px">${esc(p.naam)}</h1><p>${ZIN[(i * 7 + P.length) % ZIN.length]}</p></div>`; tekenMoz();
      d.firstElementChild.animate([{ transform: `translateX(${z * 160}px) scale(1.1)` }, { transform: 'none' }], { duration: D, easing: g }); d.querySelector('h1').animate([{ transform: `translateX(${z * -220}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: D * .7, easing: g }); snd('naam');
    }, Math.max(0, t - van)); });
    setTimeout(() => { if (d.isConnected) { d.hidden = true; d.innerHTML = ''; } }, Math.max(0, 11500 - van)); a.f.animate([{ opacity: 1 }, { opacity: 0 }], { delay: INTRO, duration: 480, fill: 'both' }).currentTime = van; snd('intro', { van: van / 1000 });
  },
  ronde(van, v) {
    const d = design === 'klassiek' ? 'kapsalon' : design, laatste = v.ronde + 1 === v.rondes, a = film_('ronde', `<div class="s r1 licht_">${kamer(d, 'aan')}</div><div class="s tx"><h1 class="t1 ${laatste ? 'lang' : ''}">${laatste ? 'Laatste ronde' : 'Ronde ' + (v.ronde + 1)}</h1><p class="t2">${design === 'klassiek' ? '' : DESIGNS[design]}</p></div>`, 2400, van);
    a('.r1', [{ opacity: 0 }, { opacity: 0, offset: .2 }, { opacity: 1, offset: .21 }, { opacity: .1, offset: .26 }, { opacity: 1, offset: .32 }, { opacity: 1, offset: .79 }, { opacity: .15, offset: .81 }, { opacity: 1, offset: .84 }, { opacity: 1 }], 0, 2400); a('.r1 .kmr', [{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], 0, 2400, 'cubic-bezier(.2,.7,.3,1)');
    a.toon('.t1', 500, 1900); a('.t1', SLAG, 500, 200, 'cubic-bezier(.2,.8,.3,1)'); a.toon('.t2', 800, 1600); a('.t2', [{ opacity: 0 }, { opacity: 1 }], 800, 220); a.f.style.background = '#000';
    a.f.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 2080, duration: 320, fill: 'both' }).currentTime = van; snd('ronde', { van: van / 1000 });
  },
  stem(van) {
    const a = film_('stem', `<div class="s ddk"></div><div class="s md"><i class="afdr2"></i></div><div class="s tx"><h1 class="t1">De test</h1><p class="t2">Wie is de snor?</p></div>`, 1400, van);
    a('.ddk', [{ opacity: 0 }, { opacity: 1 }], 0, 90); a('.afdr2', [{ opacity: 0, transform: 'scale(1.5) rotate(-10deg)' }, { opacity: 1, transform: 'scale(.95) rotate(-4deg)', offset: .12 }, { transform: 'scale(1.03) rotate(-4deg)', opacity: 1, offset: .8 }, { transform: 'scale(1.3) rotate(-2deg)', opacity: 0 }], 0, 1400);
    a.toon('.t1', 140, 1260); a('.t1', SLAG, 140, 170); a.toon('.t2', 420, 980); a('.t2', [{ opacity: 0 }, { opacity: 1 }], 420, 120); a.f.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 1180, duration: 220, fill: 'both' }).currentTime = van; snd('stem', { van: van / 1000 });
  }
};
function speelFilm(n, begin = Date.now(), v = V) {
  const van = Math.max(0, Date.now() - begin); if (!animAan && n !== 'x') { if (n === 'onthul') snd(n, { van: van / 1000 }); else if (n !== 'intro') snd(n); return; }
  try { (speler && LICHT[n] || FILMS[n])(van, v); } catch (e) { console.warn('Animatie:', e); stopFilm(); }
}
/* de onthulling start vanzelf: zoveel seconden voordat de naam in beeld komt */
let onthulK = 0;
function filmTik() { if (filmDoek.length && !speler) tekenKoppen(); if (V?.fase === 'finale' && !V.onthuld && V.toonOp) { const b = V.toonOp - ONTHUL - off; if (Date.now() >= b && onthulK !== V.toonOp && nu() < V.toonOp - 200) { onthulK = V.toonOp; muziek(null); speelFilm('onthul', b); } } }
