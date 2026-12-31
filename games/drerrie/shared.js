// Gedeeld door speler, host en telefoonversie: tekenen van de studio, geluid, camera.
const $ = id => document.getElementById(id);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* Op de stream staat de professor echt in 3D boven het bord. Bij spelers en op de telefoonversie staat er een plaatje van hem in het bord. */
const PROFIMG = houding => `<img class="wp" src="plaatjes/prof_${houding}.webp?v=47" alt="">`;
const KLEUR = ['#ff6a14', '#3fa7ff', '#ffc93a'];   // de drie spelers, dezelfde kleuren als hun poppetje in wereld/figuur.js

const MIC = $('micAlle').innerHTML;
const HART = '<svg class="hart" viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21C5 15.5 1 11.7 1 7a6 6 0 0 1 11-3.3A6 6 0 0 1 23 7c0 4.700-4 8.500-11 14Z"/></svg>';

// Hoe breed een tekst is in de kleiletters (in em), zodat ook een lange naam precies past
document.fonts?.load('20px Kop').catch(() => { }); const meet = document.createElement('canvas').getContext('2d'); const breed = t => { meet.font = '100px Kop'; return (meet.measureText(t).width / 100 + .25).toFixed(2); }, langst = t => Math.max(...t.split(/[ -]/).map(breed));

// Drie spelers naast elkaar: camera met de seconden in beeld en de naam los op de onderrand.
$('stoelen').innerHTML = [0, 1, 2].map(i => `<div class="stoel" id="s${i}" style="--k:${KLEUR[i]}"><div class="si"><div class="cam"><video id="v${i}" autoplay playsinline></video><img class="pop" src="plaatjes/p${i}.webp?v=47" alt="" hidden><p id="p${i}">Vrije plek</p><em class="pog" hidden></em><strong class="pasT">Pas</strong><span class="harten" hidden></span><i class="glans"></i><button type="button" class="mic" data-i="${i}" hidden>${MIC}</button></div>
  <div class="plint"><b class="tijd"></b></div><div class="naam"><span class="nm"></span></div></div></div>`).join('');

// S komt altijd van de host. Hier wordt alleen getekend.
let S = null, sT = 0;   // sT = moment waarop S binnenkwam
const over = i => {   // seconden van speler i, nu
  const p = S?.sp[i]; if (!p) return 0;
  const k = S.klok; if (!k.run || S.beurt !== i) return p.t;
  return Math.max(0, p.t - Math.max(0, Date.now() - sT - k.straks) / 1000);
};
function zetS(nieuw) { S = nieuw; sT = Date.now(); }
const naamVan = i => S.sp[i]?.naam || (i === S.eruit && S.afval) || 'Speler ' + (i + 1), nm = i => esc(naamVan(i));

function wandHtml(ik) {
  const c = S.cfg, v = S.v, kop = (l, r) => `<div class="kop"><b>${l}</b><span>${r || ''}</span></div>`, vol = S.sp.filter(Boolean).length;
  const wie = S.beurt >= 0 && !S.klaar ? `<i style="--k:${KLEUR[S.beurt]}"></i>` + (S.beurt === ik ? 'Jij bent aan de beurt' : nm(S.beurt) + ' is aan de beurt') : S.volgt >= 0 ? `<i style="--k:${KLEUR[S.volgt]}"></i>Volgende ${S.fase === 'r2' ? 'puzzel' : 'vraag'}: ${S.volgt === ik ? 'jij!' : nm(S.volgt)}` : '';
  const mid = (h, k, p, houding) => `<div class="uitleg3">${houding ? PROFIMG(houding) : ''}<div class="mid">${h ? `<h3>${h}</h3>` : ''}<h2>${k}</h2>${p ? `<p>${p}</p>` : ''}</div></div>`;
  switch (S.fase) {
    case 'wacht': return mid('', esc(S.tekst), '', 'praat');
    case 'intro': return mid('', vol ? 'Welkom in de denkzaal' : 'Wie is de slimste drerrie?', vol === 3 ? 'Alle spelers zijn er. We kunnen beginnen!' : vol ? `Nog ${3 - vol} ${vol === 2 ? 'plek' : 'plekken'} vrij` : 'Drie spelers, drie rondes, één winnaar.', 'zwaai');
    case 'open': return mid('', 'De Slimste Drerrie', 'Daar gaan we!', 'praat');
    case 'r1i': return mid('Ronde 1', 'Weet je het of pas je?', `${c.vragen} vragen. Goed is ${c.goed} seconden erbij. Nadenken kost tijd.`, 'praat');
    case 'r2i': return mid('Ronde 2', 'De puzzel', `Zoek 3 keer 4 woorden die bij elkaar horen. Elk verband is ${c.verband} seconden erbij. Je hebt ${c.hartjes} hartjes: zijn ze op, dan pas je.${vol > 2 ? ' Daarna valt er iemand af.' : ''}`, 'praat');
    case 'uit': return mid('Einde van ronde 2', 'Wie heeft de minste seconden?');
    case 'zoek': return mid('Wie valt er af?', 'Het is…');
    case 'dag': return mid('', `Helaas, ${nm(S.eruit)} ligt eruit`);
    case 'weg': return mid('Bedankt voor het spelen', `Dag ${nm(S.eruit)}!`);
    case 'r3i': return mid('De finale', 'Wat weet jij van…?', `Elk goed antwoord kost je tegenstander ${c.aftrek} seconden. Wie op 0 staat, verliest.`, 'praat');
    case 'einde': return `<div class="mid"><h3>De Slimste Drerrie ter Wereld is</h3><h2 class="wint" style="--e:${breed(naamVan(S.win))}">${nm(S.win)}</h2>${S.slot ? `<small class="slot">${S.slot.w ? `Winnende woord: <b>${esc(S.slot.w)}</b> (${esc(S.slot.o)})` : `De tijd van ${esc(S.slot.n)} was op`}</small>` : ''}${S.prijs ? `<p class="prijs">Gewonnen: <b>${esc(S.prijs)}</b></p>` : ''}</div>`;
    case 'r1': return kop(`Vraag ${S.qi + 1} van ${S.qn}`, wie) + `<div class="mid"><h2 class="vr ${v.tekst.length > 75 ? 'lang' : ''}">${esc(v.tekst)}</h2>${v.antw ? `<div class="antw">${esc(v.antw)}</div>` : ''}</div>`;
    case 'r2': {
      const mij = S.beurt === ik && !S.klaar;
      return kop(`Puzzel ${S.qi + 1} van ${S.qn}`, wie) + `<div class="gr">${v.woorden.map((w, i) => { const g = v.groep[i]; return `<button type="button" data-w="${i}" class="${g >= 0 ? 'g' + g : S.sel?.includes(i) ? 'sel' : ''}" ${mij && g < 0 ? '' : 'disabled'}><span style="--e:${breed(w)}">${esc(w)}</span></button>`; }).join('')}</div><div class="vb">${v.namen.map((n, i) => `<b class="${n ? 'g' + i : ''}">${n ? esc(n) : '?'}</b>`).join('')}</div>`;
    }
    case 'r3': return kop('Wat weet jij van…', wie) + `<div class="mid"><h2 class="ond" style="--e:${breed(v.tekst + '?')}">${esc(v.tekst)}?</h2></div><div class="fin">${v.slots.map((s, i) => `<b class="${v.wie[i] != null ? 'ok' : s ? 'mis' : ''}" style="--e:${langst(s || '')}">${s ? esc(s) : ''}</b>`).join('')}</div>`;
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
/* De filmpjes. Op de stream speelt het 3D-beeld ze live af (ZAAL, gezet door host.js). Spelers en de telefoonversie krijgen
   dezelfde filmpjes kant-en-klaar uit de map film/, liggend (l) of staand (s). [duur, tekst groot, vanaf, tekst klein, vanaf] in seconden. */
const FILM = { open: [5.8, '', 3.95, '', 0], r1i: [3.4, 'Ronde 1', 1.55, 'De vragen', 2.02], r2i: [3.4, 'Ronde 2', 1.55, 'De puzzel', 2.02], r3i: [4.9, 'De finale', 2.4, 'Wat weet jij van…?', 3.1], weg: [4.2, '', 2.3, '', 0], einde: [4.4, '', .75, 'is de slimste drerrie!', 1.25] };
let ZAAL = null, filmN = null, filmTm, filmK = 0;
const filmNaam = (n, S) => n === 'r3i' ? 'r3i_' + ([0, 1, 2].filter(i => S.sp[i] && i !== S.eruit).slice(0, 2).join('') || '02') : n === 'weg' ? 'weg_' + Math.max(0, S.eruit) : n === 'einde' ? 'einde_' + Math.max(0, S.win) : n;
const filmUrl = n => `film/${n}-${document.body.classList.contains('staand') ? 's' : 'l'}.mp4?v=47`;
const filmKast = {};   // al opgehaalde filmpjes, zodat ze meteen beginnen
const haalFilm = n => { const u = filmUrl(n); return filmKast[u] ??= fetch(u).then(r => { if (!r.ok) throw Error(u + ' ' + r.status); return r.blob(); }).then(b => URL.createObjectURL(b)).catch(e => { console.warn('Film:', e); delete filmKast[u]; return null; }); };
async function haalFilms() { for (const n of ['open', 'r1i', 'r2i', 'r3i_01', 'r3i_02', 'r3i_12', 'weg_0', 'weg_1', 'weg_2', 'einde_0', 'einde_1', 'einde_2']) await haalFilm(n); }
function filmUit() {
  clearTimeout(filmTm); if (!filmN) return; const n = filmN; filmN = null; filmK++; $('film').hidden = true; $('filmT').innerHTML = ''; delete $('stage').dataset.film; const v = $('filmV'); v.pause(); v.hidden = true;
  if (ZAAL) { if (n === 'einde' && S?.fase === 'einde') ZAAL.na = ZAAL.f0; else zaalStand(true); }
}
function filmAan(n) {
  const F = FILM[n]; if (!F || matchMedia('(prefers-reduced-motion:reduce)').matches) return; filmUit(); filmN = n; const k = ++filmK, i = n === 'weg' ? S.eruit : S.win, v = $('filmV');
  const groot = n === 'open' ? '<img src="logo.webp?v=47" alt="">' : n === 'weg' ? `<strong>Dag ${nm(i)}!</strong>` : n === 'einde' ? `<strong>${nm(i)}</strong>` : `<strong>${F[1]}</strong>`, e = breed(n === 'weg' ? `Dag ${naamVan(i)}!` : n === 'einde' ? naamVan(i) : F[1]);
  $('filmT').innerHTML = `<div class="ft" style="--a:${F[2]}s;--b:${F[4]}s;--e:${e}">${groot}${F[3] ? `<span>${F[3]}</span>` : ''}</div>`; $('film').hidden = false; $('stage').dataset.film = n;
  if (ZAAL) { v.hidden = true; ZAAL.na = 0; ZAAL.speel(n, { i, wie: [0, 1, 2].filter(j => S.sp[j] && !(n === 'r3i' && j === S.eruit)) }); }
  else { v.hidden = true; const t0 = performance.now(); haalFilm(filmNaam(n, S)).then(u => { if (!u || k !== filmK || filmN !== n) return; v.src = u; v.onloadeddata = () => { if (k !== filmK) return; const te = (performance.now() - t0) / 1000; if (te > .15) v.currentTime = Math.min(te, F[0] - .1); v.hidden = false; }; v.play().catch(() => { }); }); }
  filmTm = setTimeout(filmUit, F[0] * 1000);
}
/* Wat het 3D-beeld laat zien als er geen filmpje is */
let zaalF = '';
function zaalStand(opnieuw) { if (!ZAAL || filmN || !S) return; const st = ['uit', 'zoek', 'dag', 'weg'].includes(S.fase) ? 'wijd' : 'spel', k = st + (S.fase === 'einde' ? 'e' : ''); if (S.fase === 'einde' && ZAAL.film === 'einde') return; if (k === zaalF && !opnieuw && !ZAAL.film) return; zaalF = k; ZAAL.wie = [0, 1, 2].filter(i => S.sp[i]); if (S.fase === 'einde') { ZAAL.speel('einde', { i: S.win }); ZAAL.f0 = 6; ZAAL.na = 5; return; } ZAAL.rust(st); }
function drawStudio(ik = -1) {
  const h = wandHtml(ik); if (h !== wK) { wK = h; $('wandIn').innerHTML = h; }
  $('stage').dataset.f = S.fase; if (filmN && filmN !== S.fase) filmUit(); zaalStand(); if (ZAAL) { ZAAL.doel = S.fase === 'zoek' ? .55 : S.fase === 'dag' ? .3 : 0; ZAAL.praat = /^r\di$/.test(S.fase); ZAAL.blik = S.beurt >= 0 && !S.klaar ? [(S.beurt - .2) * .42, -.75] : S.klaar ? [.55, .1] : null; } const n = S.sp.filter(Boolean).length; $('stage').dataset.n = n;
  for (let i = 0; i < 3; i++) {
    const p = S.sp[i], e = $('s' + i), aan = S.beurt === i && !S.klaar, over = ['dag', 'weg'].includes(S.fase);
    e.hidden = !p && !['intro', 'wacht'].includes(S.fase);
    for (const [c, w] of Object.entries({ aan, leeg: !p, dicht: !!p?.dicht, gepast: !aan && !S.klaar && !!S.gepast?.includes(i) && S.pog?.i !== i, wint: S.fase === 'einde' && S.win === i, volgt: S.volgt === i, stil: !!p?.stil, af: over && S.eruit === i, rust: over && S.eruit !== i, vliegt: S.fase === 'weg' && S.eruit === i })) e.classList.toggle(c, w);
    e.querySelector('.nm').textContent = p ? p.naam : ''; e.querySelector('.pop').hidden = !p?.test;
    const mic = e.querySelector('.mic'); mic.hidden = !p || p.test || (!mic.onclick && !p.stil); mic.ariaLabel = p?.stil ? p.naam + ' weer laten praten' : (p?.naam || '') + ' dempen';
    const h = e.querySelector('.harten'), hv = S.fase === 'r2' && aan ? S.hart ?? 0 : -1; if (h.dataset.h !== String(hv)) { h.dataset.h = hv; h.hidden = hv < 0; h.innerHTML = hv < 0 ? '' : Array.from({ length: S.cfg.hartjes }, (_, k) => k < hv ? HART : HART.replace('"hart"', '"hart op"')).join(''); }
    const pg = S.pog?.i === i && !S.klaar ? S.pog : null, em = e.querySelector('.pog'); em.hidden = !pg; if (pg) em.textContent = pg.tekst;
    const t = !p ? 'Vrij' : p.dicht ? 'Even verborgen' : p.weg ? 'Even weg…' : p.camUit ? 'Camera of microfoon uit' : ''; if (e.dataset.t !== t) { e.dataset.t = t; $('p' + i).textContent = t; $('p' + i).hidden = !t; }
  }
  zoeklicht();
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
function film(v, s = null) { if (v.srcObject !== s) v.srcObject = s; if (s && v.paused) v.play().catch(() => { }); }

$('vol').onclick = () => vergroot();
const rechtop = matchMedia('(max-width:700px) and (orientation:portrait)');
const zetStaand = () => document.body.classList.toggle('staand', rechtop.matches && !$('stage').classList.contains('hst') || document.body.classList.contains('tel'));
rechtop.addEventListener('change', zetStaand); zetStaand();
document.querySelectorAll('[data-lobby]').forEach(b => { b.onclick = () => { vergroot(false); try { parent.naarLobby(); } catch { } }; });
function volScherm(wissel) { try { if (document.fullscreenElement) { if (wissel) document.exitFullscreen(); } else document.documentElement.requestFullscreen?.().catch(() => { }); } catch { } }
function vergroot(aan = !document.body.classList.contains('groot')) {
  document.body.classList.toggle('groot', aan);
  if (aan) { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => { }); }
  else if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) document.body.classList.remove('groot'); });
let muisT; const muis = () => { document.body.classList.add('muis'); document.body.classList.remove('muisweg'); clearTimeout(muisT); muisT = setTimeout(() => { document.body.classList.remove('muis'); document.body.classList.toggle('muisweg', $('stage').classList.contains('hst')); }, 2500); };
addEventListener('mousemove', muis); addEventListener('touchstart', muis);
let mt; const meld = t => { document.querySelector('.melding')?.remove(); clearTimeout(mt); const d = document.createElement('div'); d.className = 'melding'; d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); mt = setTimeout(() => d.remove(), 6000); };

// Geluid: losse geluidjes en muziek per ronde, uit de map geluid/
let ac; const volume = (() => { try { return { ...DRERRIE.volume, ...JSON.parse(localStorage.getItem('drerrie.vol')) }; } catch { return { ...DRERRIE.volume }; } })();
const bufs = {}; let muz = null, muzWil = null, muzStil = 0;
const laadGeluid = n => bufs[n] ??= fetch('geluid/' + n + '.mp3?v=47').then(r => { if (!r.ok) throw Error(n + ' ' + r.status); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).catch(e => { console.error('Geluid:', e); delete bufs[n]; return null; });
const wakeAudio = () => { try { const nieuw = !ac; ac ||= new AudioContext(); ac.resume(); if (nieuw) { DRERRIE.geluid.forEach(laadGeluid); Object.values(DRERRIE.muziek).forEach(m => laadGeluid(m[0])); } } catch { } };
function zetVolume(m, e) { volume.m = m; volume.e = e; try { localStorage.setItem('drerrie.vol', JSON.stringify(volume)); } catch { } muzSterkte(); }
const muzSterkte = () => muz?.g.gain.setTargetAtTime(volume.m / 100 * (S?.klaar || S?.pauze ? .45 : 1), ac.currentTime, .15);
async function snd(k, straks = 0) {
  if (!ac || !volume.e || !DRERRIE.geluid.includes(k)) return; const t0 = ac.currentTime, b = await laadGeluid(k); if (!b) return;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = volume.e / 100 * (k === 'tik' ? .55 : 1); s.connect(g).connect(ac.destination); s.start(straks ? Math.max(ac.currentTime, t0 + straks) : 0);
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
  const f = S.fx; if (!f) { fxN ??= 0; return; } if (fxN === null) { fxN = f.n; return; } if (f.n === fxN) return; fxN = f.n; snd(f.k === 'intro' && S.fase === 'r3i' ? 'introfinale' : f.k); if (f.k === 'zwaai') snd('luik', 1.85); if (f.k === 'open' || f.k === 'intro' || f.k === 'zwaai' || f.k === 'win') filmAan(S.fase);
  if (ZAAL && !filmN) { const st = { goed: 'goed', verband: 'goed', raak: 'goed', fout: 'fout', hart: 'fout', pas: 'fout', vraag: 'rust' }[f.k]; if (st) { ZAAL.stem = st; ZAAL.stemT = ZAAL.nu(); } }
  if (f.i >= 0 && (f.t || f.k === 'hart')) { const e = document.createElement('div'); e.className = 'fx fx-' + f.k; e.textContent = f.t; if (f.k === 'hart') e.innerHTML = HART; $('s' + f.i).querySelector('.cam').append(e); setTimeout(() => e.remove(), 1600); }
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
