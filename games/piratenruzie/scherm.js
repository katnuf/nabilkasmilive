// Het scherm van een speler: bovenin de camera's (of het spel), onderin wat hij nu moet doen.
// Nabils computer stuurt een beschrijving (RONDE.scherm in elke ronde) en krijgt terug wat de speler doet: doe(wat, waarde, moment).
// Wat er in een beschrijving kan staan:
//   kop, sub, groot      tekst: kopregel, uitleg, en iets wat heel groot moet (een woord, een getal)
//   klok {e, van, stil}  de tijd
//   lijst [{x, st, k, v}] regels; st = open, goed of fout; met k is het een knop: doe(k, v)
//   knop [{k, x, kl, uit}] knoppen: doe(k). kl 'alarm' = rood
//   typ {id, max}        invulvak: doe('typ', tekst)
//   bod {w, min, max}    hoger of lager: doe('keus', 1 of -1)
//   stuur {id}           stuurwiel met gas en rem: doe('stuur', {s, g, r})
//   boog, trek {w, ...}  richten en trekken in de finale: doe('grijp' | 'zet' | 'laat', waarde)
//   beeld                laat het spel zelf zien, precies zoals op de stream (beeld.js); film = een filmpje: het spel op volle breedte, zonder tekst eronder
//   zelf = je eigen camera groot; stil = je mic staat uit; fel, feest = kleur
// Los daarvan: roep(tekst, mis) laat een kreet over de camera's heen springen, zoals op de stream.
import { $, $$, maak, klem, TEAM } from './gedeeld.js?v=42';

const MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><rect x="8.500" y="2" width="7" height="12" rx="3.500" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/><path d="M3 3 21 21" stroke="#e0352b" stroke-width="4"/></svg>';
const WIEL = () => `<svg viewBox="-54 -54 108 108" aria-hidden="true"><circle r="34" fill="none" stroke="#1d2150" stroke-width="15"/>${Array.from({ length: 8 }, (_, i) => `<g transform="rotate(${i * 45})"><rect x="-3.200" y="-34" width="6.400" height="28" rx="2" fill="#a9683a" stroke="#1d2150" stroke-width="1.600"/><rect x="-4" y="-50" width="8" height="16" rx="4" fill="${i ? '#c98a52' : '#ff7d1a'}" stroke="#1d2150" stroke-width="1.600"/></g>`).join('')}<circle r="34" fill="none" stroke="#a9683a" stroke-width="10"/><circle r="34" fill="none" stroke="#ffc53a" stroke-width="2.500"/><circle r="10" fill="#ffc53a" stroke="#1d2150" stroke-width="2"/></svg>`;
export function maakScherm(root, { doe, nu = () => Date.now(), mic = true }) {
  root.innerHTML = `<header><b class="wij"></b><span class="ronde"></span><i class="noten t0"><img src="beeld/noot.webp" alt=""><b>0</b></i><i class="noten t1"><img src="beeld/noot.webp" alt=""><b>0</b></i></header>
    <section class="kijk"><div class="spel" hidden><video autoplay playsinline muted></video></div><div class="rijG"></div><div class="rijK"></div></section>
    <section class="doen"><div class="micuit" hidden>${MIC}Je microfoon staat uit</div><div class="klok" hidden><b></b></div><h2></h2><p class="grootw" hidden></p><p class="sub"></p>
      <form hidden autocomplete="off"><input autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Jouw antwoord"><button class="groot">Klaar</button></form>
      <ul hidden></ul><div class="bod" hidden><button type="button" aria-label="Eén minder">−</button><output></output><button type="button" aria-label="Eén meer">+</button></div><div class="knoppen" hidden></div>
      <div class="stuur" hidden><button type="button" class="rem">Rem</button><div class="wiel" role="slider" tabindex="0" aria-label="Stuur" aria-valuemin="-100" aria-valuemax="100">${WIEL()}</div><button type="button" class="gas">Gas</button></div>
      <div class="pad boog" hidden><svg viewBox="0 0 200 128" aria-hidden="true"><path d="M102.700 70A84 84 0 0 0 44.600 29.300" class="spoor"/><g class="k"><circle r="19"/><path d="M-7-7 7 7M7-7-7 7"/></g><circle cx="30" cy="112" r="7" class="as"/></svg></div>
      <div class="pad trek" hidden><svg viewBox="0 0 200 128" aria-hidden="true"><path class="vork" d="M168 24V104"/><path class="el" d="M168 26L150 58M168 102L150 70"/><g class="k"><circle r="19"/></g></svg></div></section>`;
  const q = s => $(s, root), zie = (e, a) => { if (e.hidden === !!a) e.hidden = !a; }, zet = (e, t) => { t = t ?? ''; if (e.textContent !== t) e.textContent = t; }, form = q('form'), invoer = q('input'), klok = q('.klok');
  let S = null, V = null, ik = 0;

  /* ---------- camera's: vakjes die uit het verzamelbeeld worden geknipt (mozaiek.js). 0 = Nabil, 1 t/m 4 = de spelers ---------- */
  const tegel = [0, 1, 2, 3, 4].map(n => { const e = maak('div', 'tegel ' + (n ? 't' + (n - 1 >> 1) : 'thost')), m = maak('img'), c = maak('canvas'), b = maak('b'); m.alt = ''; m.src = n ? `beeld/p${n - 1}.webp` : 'beeld/nabil.webp'; c.dataset.mz = n; c.style.visibility = 'hidden'; e.append(m, c, b); return { e, b }; });
  let legK = ''; function leg() { // wie iets doet staat groot, de rest klein eronder
    const g = S.zelf ? [ik + 1] : S.beeld ? [] : (V.groot.length ? V.groot.map(i => i + 1) : [0]), k = [0, 1, 2, 3, 4].filter(n => !g.includes(n)), s = JSON.stringify([g, k, !!S.beeld]); if (s === legK) return; legK = s;
    q('.rijG').replaceChildren(...g.map(n => tegel[n].e)); q('.rijK').replaceChildren(...k.map(n => tegel[n].e)); zie(q('.rijG'), g.length); zie(q('.spel'), S.beeld); speelSpel();
  }
  /* het spelbeeld heeft niet altijd dezelfde vorm. En iPhones zetten een video die even weg was stil: dan opnieuw starten */
  const beeldV = q('.spel video'), speelSpel = () => { if (S?.beeld && beeldV.srcObject && beeldV.paused) beeldV.play().catch(() => { }); }; const vorm = () => { if (beeldV.videoWidth > 80) root.style.setProperty('--vorm', (beeldV.videoWidth / beeldV.videoHeight).toFixed(3)); }; for (const n of ['resize', 'loadedmetadata']) beeldV.addEventListener(n, vorm); setInterval(speelSpel, 1000);
  function roep(t, mis) { if (S?.beeld) return; const k = q('.kijk'); $$('.roep', k).forEach(e => e.remove()); const e = maak('div', 'roep' + (mis ? ' mis' : ''), t); e.style.setProperty('--n', Math.max(5, t.length)); k.append(e); setTimeout(() => e.remove(), 1500); }

  function toon(m) {
    S = m.s; V = m.v; ik = m.ik; const t = ik >> 1, nieuw = root.dataset.kop !== S.kop; root.dataset.kop = S.kop || ''; root.className = `t${t}${S.beeld ? ' metspel' : ''}${S.film ? ' film' : ''}${S.typ ? ' typt' : ''}${S.fel ? ' fel' : ''}${S.feest ? ' feest' : ''}${S.stuur ? ' stuurt' : ''}${S.boog || S.trek ? ' schiet' : ''}${S.klok ? ' metklok' : ''}`;
    zet(q('header .wij'), TEAM[t]); zet(q('header .ronde'), V.ronde); $$('header .noten b', root).forEach((e, i) => zet(e, String(V.stand[i]))); tegel.forEach(({ e, b }, n) => { zet(b, n ? (n - 1 === ik ? 'Jij' : V.namen[n - 1]) : 'Nabil'); e.classList.toggle('jij', n - 1 === ik); e.classList.toggle('klap', !!n && V.klap === n - 1); e.classList.toggle('grijs', !!n && V.aura?.[n - 1] === -1); e.style.setProperty('--aura', n ? Math.max(0, V.aura?.[n - 1] || 0) : 0); });
    leg(); zet(q('h2'), S.kop); zet(q('.sub'), S.sub); zie(q('.sub'), S.sub); const gr = q('.grootw'); zet(gr, S.groot); zie(gr, S.groot); gr.style.setProperty('--n', Math.max(6, ...String(S.groot || '').split(' ').map(w => w.length), String(S.groot || '').length * .6)); if (nieuw) { const h = q('h2'); h.classList.remove('hop'); void h.offsetWidth; h.classList.add('hop'); }
    zie(q('.micuit'), mic && !V.mic); lijst(); typ(); bod(); knoppen(); stuur(); pads(); tik();
  }
  function tik() { const k = S?.klok; zie(klok, k); if (!k) return; const r = k.stil || Math.max(0, (k.e - nu()) / 1000), n = Math.ceil(r - .05); klok.style.setProperty('--r', klem(r / k.van)); zet(klok.firstChild, String(Math.max(0, n))); klok.classList.toggle('haast', n <= 5 && !k.stil); if (S.typ && r < .35 && !k.stil) verstuur(true); }
  setInterval(tik, 100);

  let lijstK = ''; function lijst() { const u = q('ul'), s = JSON.stringify(S.lijst || 0); zie(u, S.lijst?.length); if (s === lijstK) return; lijstK = s; u.replaceChildren(...(S.lijst || []).map(l => { const li = maak('li', l.st || ''), b = maak(l.k ? 'button' : 'span', '', l.x); if (l.k) { b.type = 'button'; b.onclick = () => doe(l.k, l.v); } li.append(b); return li; })); }
  let knopK = ''; function knoppen() { const d = q('.knoppen'), s = JSON.stringify((S.knop || []).map(k => k.k)); zie(d, S.knop?.length); if (s !== knopK) { knopK = s; d.replaceChildren(...(S.knop || []).map(k => { const b = maak('button'); b.type = 'button'; b.onpointerdown = e => { if (k.kl === 'alarm') { e.preventDefault(); if (!b.disabled) doe(k.k); } }; b.onclick = e => { if (k.kl !== 'alarm' || e.detail === 0) doe(k.k); }; return b; })); } (S.knop || []).forEach((k, i) => { const b = d.children[i]; zet(b, k.x); b.className = 'groot ' + (k.kl || ''); b.disabled = !!k.uit; }); }
  function bod() { const d = q('.bod'); zie(d, S.bod); if (!S.bod) return; const [a, o, b] = d.children; zet(o, String(S.bod.w)); a.disabled = S.bod.w <= S.bod.min; b.disabled = S.bod.w >= S.bod.max; }
  { const [a, , b] = q('.bod').children; for (const [e, d] of [[a, -1], [b, 1]]) { let k; const los = () => clearTimeout(k), stap = () => { if (e.disabled) return los(); doe('keus', d); k = setTimeout(stap, 110); }; e.onpointerdown = v => { if (v.button) return; doe('keus', d); k = setTimeout(stap, 420); }; for (const n of ['pointerup', 'pointerleave', 'pointercancel']) e.addEventListener(n, los); e.onclick = v => { if (v.detail === 0) doe('keus', d); }; } }

  /* typen (Telepathie) */
  let typId = null, klaarId = null; function typ() { zie(form, S.typ && klaarId !== S.typ.id); if (!S.typ) { typId = null; return; } if (S.typ.id !== typId) { typId = S.typ.id; invoer.value = ''; invoer.maxLength = S.typ.max || 28; if (klaarId !== typId) invoer.focus({ preventScroll: true }); } }
  function verstuur(tijd) { if (!S?.typ || klaarId === S.typ.id) return; const v = invoer.value.trim(); if (!v) { if (!tijd) invoer.focus(); return; } klaarId = S.typ.id; doe('typ', v); invoer.blur(); zie(form, false); } form.onsubmit = e => { e.preventDefault(); verstuur(); };

  /* sturen (Ooglapjes): draai aan het wiel, laat los en het veert terug */
  const W = { h: 0, vast: null, g: 0, r: 0, t: {}, laatst: '', op: 0 }, wiel = q('.wiel'), MAX = 125, hoek = e => { const r = wiel.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
  wiel.onpointerdown = e => { e.preventDefault(); wiel.setPointerCapture(e.pointerId); W.vast = { id: e.pointerId, a: hoek(e) }; }; wiel.onpointermove = e => { if (W.vast?.id !== e.pointerId) return; const a = hoek(e); let d = a - W.vast.a; if (d > 180) d -= 360; if (d < -180) d += 360; W.vast.a = a; W.h = klem(W.h + d, -MAX, MAX); }; wiel.onpointerup = wiel.onpointercancel = wiel.onlostpointercapture = e => { if (W.vast?.id === e.pointerId) W.vast = null; };
  for (const [k, n] of [['gas', 'g'], ['rem', 'r']]) { const b = q('.' + k); b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); W[n] = 1; b.classList.add('in'); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { W[n] = 0; b.classList.remove('in'); }; }
  const TOETS = { ArrowLeft: 'l', ArrowRight: 'e', ArrowUp: 'g', ArrowDown: 'r', KeyA: 'l', KeyD: 'e', KeyW: 'g', KeyS: 'r' };
  let trilT = 0; function stuur() { zie(q('.stuur'), S.stuur); if (!S.stuur) { W.h = 0; W.vast = null; W.laatst = ''; } else { if (S.stuur.trilt && !trilT) { try { navigator.vibrate?.(150); } catch { } } trilT = S.stuur.trilt; } }
  let vorig = performance.now(); setInterval(() => { const n = performance.now(), dt = Math.min(.1, (n - vorig) / 1000); vorig = n; if (!S?.stuur) return; const d = (W.t.e || 0) - (W.t.l || 0); if (d) W.h = klem(W.h + d * dt * (Math.sign(W.h) === -d ? 480 : 240), -MAX, MAX); else if (!W.vast) W.h *= Math.exp(-dt * 4.5); wiel.firstElementChild.style.rotate = W.h.toFixed(1) + 'deg'; wiel.setAttribute('aria-valuenow', Math.round(W.h / MAX * 100)); const x = { s: Math.round(W.h / MAX * 100) / 100, g: W.g || W.t.g ? 1 : 0, r: W.r || W.t.r ? 1 : 0 }, j = JSON.stringify(x); if (j !== W.laatst || n - W.op > 400) { W.laatst = j; W.op = n; doe('stuur', x); } }, 33);

  /* richten en trekken (finale): vasthouden, schuiven en samen loslaten. Zelfde maten als de vlakken in r1/js/spel.js */
  const PR = { x: 30, y: 112, r: 84 }, PK = { rust: 150, ver: 118 }, P = { vast: null, w: 0, id: null, op: 0, sinds: 0 };
  const soort = () => S?.boog ? 'boog' : S?.trek ? 'trek' : null, grens = v => soort() === 'boog' ? klem(v, S.boog.min, S.boog.max) : klem(v);
  const meet = (e, k) => { const r = q(`.pad.${k} svg`).getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 200; const y = (e.clientY - r.top) / r.height * 128; if (S[k].spiegel) x = 200 - x; return grens(k === 'boog' ? Math.atan2(PR.y - y, Math.max(1, x - PR.x)) * 180 / Math.PI : (PK.rust - x) / PK.ver); };
  for (const k of ['boog', 'trek']) { const p = q('.pad.' + k); p.onpointerdown = e => { if (soort() !== k || S[k].los) return; e.preventDefault(); try { p.setPointerCapture(e.pointerId); } catch { } P.vast = e.pointerId; P.sinds = performance.now(); P.w = meet(e, k); doe('grijp', P.w); tekenPad(); }; p.onpointermove = e => { if (P.vast !== e.pointerId || soort() !== k) return; P.w = meet(e, k); const n = performance.now(); if (n - P.op > 30) { P.op = n; doe('zet', P.w); } tekenPad(); }; for (const n of ['pointerup', 'pointercancel']) p.addEventListener(n, e => { if (P.vast !== e.pointerId) return; P.vast = null; doe('zet', P.w); doe('laat', 0, e.timeStamp); tekenPad(); }); p.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); p.oncontextmenu = e => e.preventDefault(); }
  function tekenPad() { const k = soort(); if (!k) return; const w = P.vast !== null ? P.w : S[k].vast || k === 'boog' ? S[k].w : 0, g = q(`.pad.${k} .k`); if (k === 'boog') { const a = w * Math.PI / 180; g.setAttribute('transform', `translate(${PR.x + Math.cos(a) * PR.r} ${PR.y - Math.sin(a) * PR.r})`); } else { const x = PK.rust - w * PK.ver; g.setAttribute('transform', `translate(${x} 64)`); const e = q('.pad.trek .el'); e.setAttribute('d', `M168 26L${x} 58M168 102L${x} 70`); e.style.strokeWidth = 9 - 4 * w; } }
  function pads() { const k = soort(); for (const n of ['boog', 'trek']) { const p = q('.pad.' + n); zie(p, k === n); if (k === n) { p.classList.toggle('spiegel', !!S[n].spiegel); p.classList.toggle('vast', P.vast !== null || !!S[n].vast); p.classList.toggle('los', !!S[n].los); } } if (!k) { P.vast = null; P.id = null; return; } if (P.id !== S[k].id + k) { P.id = S[k].id + k; P.vast = null; } if (P.vast !== null && !S[k].vast && !S[k].los && performance.now() - P.sinds > 700) { P.sinds = performance.now(); doe('grijp', P.w); } tekenPad(); }

  addEventListener('keydown', e => { if (e.target.closest?.('input')) return; const t = TOETS[e.code]; if (t && S?.stuur) { e.preventDefault(); W.t[t] = 1; } }); addEventListener('keyup', e => { const t = TOETS[e.code]; if (t) W.t[t] = 0; }); addEventListener('blur', () => { W.t = {}; W.g = W.r = 0; });
  return { toon, roep, video: beeldV, wacht: tekst => toon({ ik: 0, s: { kop: tekst }, v: { namen: ['', '', '', ''], stand: [0, 0], ronde: '', groot: [], mic: true } }) };
}
