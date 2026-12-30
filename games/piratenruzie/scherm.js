// Het scherm van een speler, gemaakt voor een telefoon die rechtop staat.
// Nabils computer stuurt een beschrijving (RONDE.scherm in elke ronde) en krijgt terug wat de speler doet: doe(wat, waarde, moment).
// Er komt géén video van het spel over de lijn, alleen de camera's: animaties zijn staande filmpjes (film.js) en de rest tekent de telefoon zelf.
//
// Schermvullend:
//   film {n, e}          een filmpje, met het moment waarop het begon
//   uit {win, noten, na, nr, eind}  de uitslag van een ronde of van het hele spel (win null = gelijk)
//   golf {nr, naam}      de golf tussen twee rondes, met de tussenstand
//   lobby                de wachtkamer: beide teams met hun camera's
// Tijdens een ronde: bovenin de camera's (of het spel), onderin de kaart met wat hij nu moet doen.
//   rol, aan             het lintje op de kaart: Jij raadt, Kijk mee. aan = hij moet nu iets doen (oranje)
//   kop, sub, groot      tekst: kopregel, uitleg, en iets wat heel groot moet (een woord, een getal)
//   klok {e, van, stil}  de tijd
//   lijst [{x, st, k, v}] regels; st = open, goed of fout; met k is het een knop: doe(k, v)
//   knop [{k, x, kl, uit}] knoppen: doe(k). kl 'alarm' = rood
//   typ {id, max}        invulvak: doe('typ', tekst)
//   bod {w, min, max}    hoger of lager: doe('keus', 1 of -1)
//   stuur {id}           stuurwiel met gas en rem: doe('stuur', {s, g, r}); blind = donker scherm met ooglapjes
//   boog, trek {w, ...}  richten en trekken in de finale: doe('grijp' | 'zet' | 'laat', waarde)
//   zee                  de zeeslag van de finale (zee.js); vaart = de kaart van Ooglapjes (kaart.js), het parcours komt via vast()
//   pap {team, a, goed}  de papegaaien die de antwoorden verklappen (Telepathie)
//   beeld                alleen nog voor een spelscherm dat al openstond toen deze versie live ging; mag weg
//   zelf = je eigen camera groot; stil = je mic staat uit; fel = kleur
// Los daarvan: roep(tekst, mis) laat een kreet over de camera's heen springen, zoals op de stream.
import { $, $$, maak, klem, TEAM } from './gedeeld.js?v=44';
import { maakFilm, haalFilms, STIL } from './film.js?v=44';
import { maakZee } from './zee.js?v=44';
import { maakKaart } from './kaart.js?v=44';
import { haalLos } from './los.js?v=44';
import { VONDST, NIKS } from './r1/js/vondsten.js?v=44';

const MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><rect x="8.500" y="2" width="7" height="12" rx="3.500" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/><path d="M3 3 21 21" stroke="#e0352b" stroke-width="4"/></svg>';
const WIEL = () => `<svg viewBox="-54 -54 108 108" aria-hidden="true"><circle r="34" fill="none" stroke="#1d2150" stroke-width="15"/>${Array.from({ length: 8 }, (_, i) => `<g transform="rotate(${i * 45})"><rect x="-3.200" y="-34" width="6.400" height="28" rx="2" fill="#a9683a" stroke="#1d2150" stroke-width="1.600"/><rect x="-4" y="-50" width="8" height="16" rx="4" fill="${i ? '#c98a52' : '#ff7d1a'}" stroke="#1d2150" stroke-width="1.600"/></g>`).join('')}<circle r="34" fill="none" stroke="#a9683a" stroke-width="10"/><circle r="34" fill="none" stroke="#ffc53a" stroke-width="2.500"/><circle r="10" fill="#ffc53a" stroke="#1d2150" stroke-width="2"/></svg>`;
const ROND = { Telepathie: 'r1', 'Tong Verloren': 'r2', Ooglapjes: 'r3', 'Het verboden woord': 'r4', 'Aura farm': 'r5', 'De finale': 'lucht' }, TEAMK = ['Krulsnorren', 'Borstelsnorren'];
export function maakScherm(root, { doe, nu = () => Date.now(), mic = true }) {
  const ploeg = t => `<section class="ploeg t${t}"><h3>${TEAM[t]}</h3><div><span></span><span></span></div></section>`, buit = t => `<div class="t${t}"><h3>${TEAMK[t]}</h3><p></p><b></b></div>`;
  root.innerHTML = `<div class="achter"><img alt=""></div>
    <header><i class="noten t0"><img src="beeld/noot.webp" alt="Kokosnoten Krulsnorren"><b>0</b></i><span class="ronde"></span><i class="noten t1"><b>0</b><img src="beeld/noot.webp" alt="Kokosnoten Borstelsnorren"></i></header>
    <section class="kijk"><div class="spel" hidden><canvas></canvas><div class="vondst" hidden><small></small><i></i><strong></strong><span></span></div></div>
      <div class="pap" hidden>${[0, 1].map(j => `<div><p class="ballon"></p><img alt=""><b></b></div>`).join('')}<strong class="oordeel" hidden></strong></div><div class="rijG"></div><div class="rijK"></div></section>
    <section class="doen"><div class="lint"><b class="rol"></b><span class="micuit" hidden>${MIC}Mic uit</span></div><div class="klok" hidden><b></b></div><h2></h2><p class="grootw" hidden></p><p class="sub"></p>
      <form hidden autocomplete="off"><input autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Jouw antwoord"><button class="groot">Klaar</button></form>
      <ul hidden></ul><div class="bod" hidden><button type="button" aria-label="Eén minder">−</button><output></output><button type="button" aria-label="Eén meer">+</button></div><div class="knoppen" hidden></div>
      <div class="stuur" hidden><button type="button" class="rem">Rem</button><div class="wiel" role="slider" tabindex="0" aria-label="Stuur" aria-valuemin="-100" aria-valuemax="100">${WIEL()}</div><button type="button" class="gas">Gas</button></div>
      <div class="pad boog" hidden><svg viewBox="0 0 200 128" aria-hidden="true"><path d="M102.700 70A84 84 0 0 0 44.600 29.300" class="spoor"/><path class="arm" d="M30 112L80 50"/><g class="k"><circle r="19"/><path d="M-7-7 7 7M7-7-7 7"/></g><circle cx="30" cy="112" r="9" class="as"/></svg></div>
      <div class="pad trek" hidden><svg viewBox="0 0 200 128" aria-hidden="true"><path class="vork" d="M168 24V104"/><path class="el" d="M168 26L150 58M168 102L150 70"/><g class="k"><circle r="21"/><image href="beeld/noot.webp" x="-22" y="-22" width="44" height="44"/></g></svg></div></section>
    <section class="toneel" hidden><div class="ploegen">${ploeg(0)}${ploeg(1)}</div>
      <div class="lobby" hidden><div class="nabil"></div><p><strong></strong><span></span></p></div>
      <div class="eind" hidden><p class="top"><small></small><strong></strong></p><div class="onder"><div class="buit">${buit(0)}${buit(1)}</div><em></em></div></div></section>
    <section class="golf" aria-live="polite"><small></small><strong></strong><div><span class="t0"><img src="beeld/noot.webp" alt="Krulsnorren"><b>0</b></span><span class="t1"><b>0</b><img src="beeld/noot.webp" alt="Borstelsnorren"></span></div></section>`;
  const q = s => $(s, root), zie = (e, a) => { if (e.hidden === !!a) e.hidden = !a; }, zet = (e, t) => { t = t ?? ''; if (e.textContent !== t) e.textContent = t; }, form = q('form'), invoer = q('input'), klok = q('.klok'), toneel = q('.toneel'), film = maakFilm(toneel, nu);
  let S = null, V = null, ik = 0; haalFilms();

  /* ---------- camera's: vakjes die uit het verzamelbeeld worden geknipt (mozaiek.js). 0 = Nabil, 1 t/m 4 = de spelers ---------- */
  const tegel = [0, 1, 2, 3, 4].map(n => { const e = maak('div', 'tegel ' + (n ? 't' + (n - 1 >> 1) : 'thost')), m = maak('img'), c = maak('canvas'), b = maak('b'); m.alt = ''; m.src = n ? `beeld/p${n - 1}.webp` : 'beeld/nabil.webp'; c.dataset.mz = n; c.style.visibility = 'hidden'; e.append(m, c, b); return { e, b }; });
  let legK = ''; function leg() { // wie iets doet staat groot, de rest klein eronder. In de wachtkamer en de intro staat iedereen bij zijn team
    const team = S.lobby || S.film?.n === 'intro', vol = S.zee || S.vaart || S.pap, g = team ? [] : S.zelf ? [ik + 1] : vol ? [] : S.blind ? [(ik ^ 1) + 1] : (V.groot.length ? V.groot.map(i => i + 1) : [0]), k = team ? [] : [0, 1, 2, 3, 4].filter(n => !g.includes(n)), s = JSON.stringify([!!team, g, k]); if (s === legK) return; legK = s;
    if (team) { $$('.ploeg span', root).forEach((e, i) => e.replaceChildren(tegel[i + 1].e)); q('.nabil').replaceChildren(tegel[0].e); return; } q('.rijG').replaceChildren(...g.map(n => tegel[n].e)); q('.rijK').replaceChildren(...k.map(n => tegel[n].e)); zie(q('.rijG'), g.length); q('.rijG').classList.toggle('twee', g.length > 1);
  }
  function roep(t, mis) { if (!S || S.film || S.uit || S.golf || S.lobby || S.zee || S.pap) return; const k = q('.kijk'); $$('.roep', k).forEach(e => e.remove()); const e = maak('div', 'roep' + (mis ? ' mis' : ''), t); e.style.setProperty('--n', Math.max(5, t.length)); k.append(e); setTimeout(() => e.remove(), 1500); }

  /* ---------- wat de telefoon zelf tekent: de zeeslag (finale) en de kaart (Ooglapjes) ---------- */
  const zee = maakZee(nu), kaart = maakKaart(nu), doek = q('.spel canvas'), px = doek.getContext('2d', { alpha: false }); let loopt = false, vorigT = 0;
  function lus(t) { const w = S?.zee ? zee : S?.vaart ? kaart : null; if (!w) { loopt = false; return; } requestAnimationFrame(lus); const dt = Math.min(.06, (t - vorigT) / 1000); if (dt < .012) return; vorigT = t; const d = Math.min(2, devicePixelRatio || 1), B = doek.clientWidth, H = doek.clientHeight; if (B < 20 || H < 20) return; if (Math.abs(doek.width - B * d) > 1 || Math.abs(doek.height - H * d) > 1) { doek.width = Math.round(B * d); doek.height = Math.round(H * d); } px.setTransform(d, 0, 0, d, 0, 0); w.teken(px, B, H, dt); }
  let vondstK = ''; function spelbeeld() {
    zie(q('.spel'), S.zee || S.vaart); if (S.zee) zee.nieuw(S.zee); if (S.vaart) kaart.nieuw(S.vaart); if ((S.zee || S.vaart) && !loopt) { loopt = true; vorigT = performance.now(); requestAnimationFrame(lus); }
    const k = S.zee?.vondst || '', e = q('.vondst'); if (k === vondstK) return; vondstK = k; zie(e, k); if (!k) return; const v = VONDST[k] || NIKS, [a, i, b, c] = e.children; e.classList.toggle('pech', !v.goed); zet(a, v.niks ? 'Niks' : v.goed ? 'Voordeel!' : 'Pech!'); i.innerHTML = v.noot ? `<img src="beeld/noot.webp" alt=""><u>${v.noot}</u>` : v.plaat ? '<img src="staand/los/meeuwa.webp?v=44" alt=""><u>−1</u>' : v.beeld; zet(b, v.kop); zet(c, v.uit);
  }
  function papegaai() { const e = q('.pap'), p = S.pap; zie(e, p); if (!p) return; e.className = 'pap t' + p.team; [0, 1].forEach(j => { const d = e.children[j], [b, m, n] = d.children, i = p.team * 2 + j, x = p.a[j], src = `staand/los/pap${i}${x === null ? 'a' : 'b'}.webp?v=44`; zet(b, x ?? ''); d.classList.toggle('zegt', x !== null); b.style.setProperty('--n', Math.max(7, ...String(x ?? '').split(' ').map(w => w.length))); if (!m.src.endsWith(src)) m.src = src; zet(n, i === ik ? 'Jij' : V.namen[i]); }); const o = q('.oordeel'); zie(o, p.goed !== null); zet(o, p.goed ? 'Telepathie!' : 'Niet hetzelfde'); o.classList.toggle('mis', !p.goed); e.classList.toggle('blij', !!p.goed); }

  /* ---------- schermvullend: filmpje, uitslag, wachtkamer en de golf ertussen ---------- */
  const golf = q('.golf'); let golfT = 0;
  function golven() { const g = S.golf; if (g) { zet(golf.children[0], !g.nr ? '' : g.nr === 6 ? 'Tijd voor' : `Ronde ${g.nr}`); zet(golf.children[1], g.nr ? g.naam : ''); golf.children[1].style.setProperty('--n', Math.max(6, ...g.naam.split(' ').map(w => w.length))); golf.children[2].hidden = !(g.nr > 1); $$('b', golf).forEach((b, i) => zet(b, String(V.stand[i]))); golf.style.transition = ''; if (golf.className !== 'golf dicht') { golf.className = 'golf dicht'; golfT = setTimeout(() => { toneel.classList.remove('inlobby'); q('.ploegen').classList.remove('aan'); zie(q('.lobby'), false); zie(q('.eind'), false); film.toon({ stil: { 0: 'intro', 6: 'r6' }[g.nr] || 'r' + g.nr }); }, 460); } } else if (golf.className === 'golf dicht') { clearTimeout(golfT); golf.className = 'golf weg'; golfT = setTimeout(() => { golf.style.transition = 'none'; golf.className = 'golf'; }, 520); } }
  let uitK = ''; function groots() {
    const f = S.film, u = S.uit, l = S.lobby; if (f || u || l) { zie(toneel, true); toneel.classList.remove('weg'); film.toon(f ? f : l ? { stil: 'intro' } : u.win === null ? { stil: 'intro' } : { n: 'feest-' + 'kb'[u.win], lus: true, e: 0 }); } else if (!toneel.hidden && !S.golf) { toneel.classList.add('weg'); film.weg(); setTimeout(() => { if (toneel.classList.contains('weg')) zie(toneel, false); }, 260); }
    if (!S.golf) { toneel.classList.toggle('inlobby', !!l); zie(q('.lobby'), l); zie(q('.eind'), u); q('.ploegen').classList.toggle('aan', !!l); } if (l) { zet(q('.lobby strong'), S.kop); zet(q('.lobby p span'), S.sub); }
    if (u) { const s = JSON.stringify(u); if (s !== uitK) { const [a, b] = q('.eind .top').children, wij = u.win === ik >> 1; zet(a, u.eind ? 'Einde van de ruzie' : V.ronde); zet(b, u.win === null ? 'Gelijkspel!' : wij ? 'Jullie winnen!' : `${TEAMK[u.win]} winnen!`); b.style.setProperty('--n', u.win === null ? 10 : wij ? 8 : 14); zie(q('.buit'), u.noten); $$('.buit>div', root).forEach((e, i) => { const n = u.noten?.[i] || 0; e.children[1].replaceChildren(...Array.from({ length: Math.min(5, n) }, (_, k) => { const m = maak('img'); m.src = 'beeld/noot.webp'; m.alt = ''; m.style.animationDelay = .35 + k * .22 + 's'; return m; })); zet(e.children[2], `+${n}`); }); } zet(q('.eind em'), u.eind ? (u.win === ik >> 1 ? 'De zee is van jullie.' : 'Volgende keer beter.') : u.na ? `Hierna: ${u.na}` : ''); uitK = s; } else uitK = '';
  }
  /* de teams stellen zich voor tijdens de intro, op dezelfde tel als op de stream */
  setInterval(() => { if (S?.film?.n !== 'intro') return; const t = film.tijd; q('.ploegen').classList.toggle('aan', t > 1.35 && t < 4.35); }, 60);

  function toon(m) {
    S = m.s; V = m.v; ik = m.ik; if (S.film && !S.film.n) S = { ...S, film: { n: typeof S.film === 'string' ? S.film : { ...ROND, 'De finale': 'r6' }[V.ronde] || 'intro', e: nu() } };      // Nabil heeft nog een oudere versie open staan
    const t = ik < 0 ? 0 : ik >> 1, K = (S.kop || '') + (S.rol || ''), nieuw = root.dataset.kop !== K; root.dataset.kop = K; root.className = `t${t}${S.typ ? ' typt' : ''}${S.fel ? ' fel' : ''}${S.stuur ? ' stuurt' : ''}${S.blind ? ' blind' : ''}${S.boog || S.trek ? ' schiet' : ''}${S.zee || S.vaart ? ' metspel' : ''}${S.vaart ? ' metkaart' : ''}${S.pap ? ' metpap' : ''}${S.klok ? ' metklok' : ''}${S.lijst && S.knop ? ' krap' : ''}${S.aan ? ' aandebeurt' : ''}`;
    zet(q('header .ronde'), V.ronde); $$('header .noten', root).forEach((e, i) => { const b = $('b', e), n = String(S.zee ? S.zee.n[i] : V.stand[i]); e.classList.toggle('wij', i === t); if (b.textContent !== n) { b.textContent = n; e.classList.remove('hop'); void e.offsetWidth; e.classList.add('hop'); } }); tegel.forEach(({ e, b }, n) => { zet(b, n ? (n - 1 === ik ? 'Jij' : V.namen[n - 1]) : 'Nabil'); e.classList.toggle('jij', n - 1 === ik); e.classList.toggle('klap', !!n && V.klap === n - 1); e.classList.toggle('grijs', !!n && V.aura?.[n - 1] === -1); e.style.setProperty('--aura', n ? Math.max(0, V.aura?.[n - 1] || 0) : 0); });
    const a = q('.achter img'), as = STIL(S.pap ? 'lucht' : ROND[V.ronde] || 'intro'); if (!a.src.endsWith(as)) a.src = as;
    golven(); groots(); if (S.golf || S.film || S.uit || S.lobby) { if (!S.golf) leg(); if (S.golf || S.film) voorlos(); if (loopt === false) zie(q('.spel'), false); typ(); stuur(); pads(); return; }
    leg(); spelbeeld(); papegaai(); zet(q('.rol'), S.rol); zie(q('.rol'), S.rol); zet(q('h2'), S.kop); zie(q('h2'), S.kop); zet(q('.sub'), S.sub); zie(q('.sub'), S.sub); const gr = q('.grootw'); zet(gr, S.groot); zie(gr, S.groot); gr.style.setProperty('--n', Math.max(6, ...String(S.groot || '').split(' ').map(w => w.length), String(S.groot || '').length * .6)); if (nieuw) { const h = q('.doen'); h.classList.remove('spring'); void h.offsetWidth; h.classList.add('spring'); }
    zie(q('.micuit'), mic && !V.mic); lijst(); typ(); bod(); knoppen(); stuur(); pads(); tik();
  }
  /* plaatjes alvast ophalen op het moment dat hun ronde begint */
  let gehaald = ''; function voorlos() { const n = S.golf?.naam || V.ronde; if (n === gehaald) return; gehaald = n; if (n === 'Telepathie') haalLos([0, 1, 2, 3].flatMap(i => [`pap${i}a`, `pap${i}b`])); if (n === 'Ooglapjes') haalLos(['water', 'boven0', 'boven1', 'rots0', 'rots1', 'rots2', 'ton', 'eilandboven', 'landA', 'landB', 'schatboven']); if (n === 'De finale') haalLos(['lucht', 'eiland', 'eilandopen', 'meeuwa', 'meeuwb', 'noot', ...[0, 1].flatMap(i => [0, 1, 2, 3, 4, 5, 6].map(k => `boot${i}${k}`))]); }
  function tik() { const k = S?.klok; zie(klok, k); if (!k) return; const r = k.stil || Math.max(0, (k.e - nu()) / 1000), n = Math.ceil(r - .05); klok.style.setProperty('--r', klem(r / k.van)); zet(klok.firstChild, String(Math.max(0, n))); klok.classList.toggle('haast', n <= 5 && !k.stil); if (S.typ && r < .35 && !k.stil) verstuur(true); }
  setInterval(tik, 100);

  let lijstK = ''; function lijst() { const u = q('ul'), s = JSON.stringify(S.lijst || 0); zie(u, S.lijst?.length); if (s === lijstK) return; lijstK = s; u.className = (S.lijst || []).length > 6 ? 'veel' : ''; u.replaceChildren(...(S.lijst || []).map(l => { const li = maak('li', l.st || ''), b = maak(l.k ? 'button' : 'span', '', l.x); if (l.k) { b.type = 'button'; b.onclick = () => doe(l.k, l.v); } li.append(b); return li; })); }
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
  function tekenPad() { const k = soort(); if (!k) return; const w = P.vast !== null ? P.w : S[k].vast || k === 'boog' ? S[k].w : 0, g = q(`.pad.${k} .k`); if (k === 'boog') { const a = w * Math.PI / 180; const gx = PR.x + Math.cos(a) * PR.r, gy = PR.y - Math.sin(a) * PR.r; g.setAttribute('transform', `translate(${gx} ${gy})`); q('.pad.boog .arm').setAttribute('d', `M${PR.x} ${PR.y}L${gx} ${gy}`); } else { const x = PK.rust - w * PK.ver; g.setAttribute('transform', `translate(${x} 64)`); const e = q('.pad.trek .el'); e.setAttribute('d', `M168 26L${x} 58M168 102L${x} 70`); e.style.strokeWidth = 9 - 4 * w; } }
  function pads() { const k = soort(); for (const n of ['boog', 'trek']) { const p = q('.pad.' + n); zie(p, k === n); if (k === n) { p.classList.toggle('spiegel', !!S[n].spiegel); p.classList.toggle('vast', P.vast !== null || !!S[n].vast); p.classList.toggle('los', !!S[n].los); } } if (!k) { P.vast = null; P.id = null; return; } if (P.id !== S[k].id + k) { P.id = S[k].id + k; P.vast = null; } if (P.vast !== null && !S[k].vast && !S[k].los && performance.now() - P.sinds > 700) { P.sinds = performance.now(); doe('grijp', P.w); } tekenPad(); }

  addEventListener('keydown', e => { if (e.target.closest?.('input')) return; const t = TOETS[e.code]; if (t && S?.stuur) { e.preventDefault(); W.t[t] = 1; } }); addEventListener('keyup', e => { const t = TOETS[e.code]; if (t) W.t[t] = 0; }); addEventListener('blur', () => { W.t = {}; W.g = W.r = 0; });
  return { toon, roep, vast: kaart.vast, wacht: tekst => toon({ ik: -1, s: { lobby: 1, kop: tekst, sub: '' }, v: { namen: ['', '', '', ''], stand: [0, 0], ronde: '', groot: [], mic: true } }) };
}
