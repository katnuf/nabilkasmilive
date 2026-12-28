/* Studio van Nabil. Dit is het beeldvenster: camera's, licht, tekst en geluid. Alle knoppen staan in het blok #regie, dat verhuist naar het losse mixervenster. */
import { SPELLEN, LINK } from './config.js?v=2';
import { opslag, DEMO } from './data.js?v=2';
import { $, el, film, openCam, openBeeld, openMic, camFout } from './beeld.js?v=2';
import { maakAI, netjes, Wacht } from './ai.js?v=2';
import { SC, LETTER } from './scenes.js?v=2';
import { maakMix } from './muziek.js?v=2';
import * as T from './toneel.js?v=2';

const kast = o => ({ get: k => { try { return JSON.parse(o.getItem(k)); } catch { return null; } }, set: (k, v) => { try { o.setItem(k, JSON.stringify(v)); } catch { } } });
const ls = kast(localStorage), ss = kast(sessionStorage), VOLG = ['ruzie', 'geheim', 'storytime'], K = document.body.classList, R = $('regie'), r = id => R.querySelector('#' + id);
const st = (id, ok, t) => { r(id).className = 'st ' + (ok === null ? '' : ok ? 'ja' : 'nee'); r(id).textContent = t; };
const aantal = (n, [een, meer]) => n + ' ' + (n === 1 ? een : meer), klaarT = (n, w) => aantal(n, w) + (n === 1 ? ' staat klaar' : ' staan klaar');
/* Meldingen komen alleen in het mixervenster, nooit in beeld op stream. */
let mt; function meld(t) { clearTimeout(mt); r('melding').textContent = t; r('melding').hidden = false; mt = setTimeout(() => { r('melding').hidden = true; }, 9000); }
let D, alles = [], nu = null, zeker = null;
const keuze = { spel: 'ruzie', plek: { ruzie: 1, geheim: 1, storytime: 1 }, vrolijk: { ruzie: false, geheim: false, storytime: true }, gast: false };
{ const o = ls.get('verhalen.studio'); if (o) { for (const c of VOLG) { if (SC[LETTER[c] + o.plek?.[c]]) keuze.plek[c] = +o.plek[c]; if (typeof o.vrolijk?.[c] === 'boolean') keuze.vrolijk[c] = o.vrolijk[c]; } if (SPELLEN[o.spel]) keuze.spel = o.spel; } }
/* stand: wacht (uitnodiging op het papier), donker (spanning) of lees (verhaal in beeld) */
let S = { modus: keuze.spel, stand: 'wacht', id: null, nr: 0, blad: 0, bladen: 1, klaar: false };

const stop_ = (t, login) => { $('ladenT').textContent = t; $('naarLogin').hidden = !login; };
try {
  D = await opslag();
  if (!D.ingelogd) { stop_('Log eerst in met het account van Nabil.', true); throw 0; }
  if (!await D.isAdmin()) { stop_('Alleen Nabil en zijn team kunnen de studio openen.', true); throw 0; }
} catch (e) { if (e) { console.error(e); stop_('De studio kon niet laden. Ververs de pagina met Ctrl + F5.'); } throw e || new Error('geen toegang'); }
const mix = maakMix(R); T.begin(mix); mix.op.gast = v => { $('vG').volume = v; }; $('vG').volume = mix.gastSterk();

/* ---------- verhalen ---------- */
const klaarVoor = c => alles.filter(v => v.cat === c && v.status === 'klaar');
const probeer = async f => { try { return await f(); } catch (e) { console.error(e); meld('Dat is niet opgeslagen. Check je internet en probeer het opnieuw.'); } };
const blad = () => ({ id: nu.id, titel: nu.titel || SPELLEN[S.modus].knop, rechts: nu.naam ? 'Van ' + nu.naam : 'Anoniem', tekst: nu.verhaal || nu.tekst });
/* De gast leest mee met precies de bladzijde die in beeld is. */
const zichtbaar = () => S.stand === 'lees' && nu && S.tekst ? { titel: blad().titel, rechts: blad().rechts, tekst: S.tekst } : null;
const toonNu = zacht => Object.assign(S, T.toonBlad(blad(), S.blad, zacht));
function wacht() {
  nu = null; Object.assign(S, { stand: 'wacht', id: null, blad: 0, bladen: 1 }); const P = SPELLEN[S.modus], n = klaarVoor(S.modus).length;
  T.wacht({ titel: S.klaar && !n ? P.leeg : P.open, rechts: n ? klaarT(n, P.wat) : '', tekst: `${P.roep} Het mag anoniem.\nStuur in op ${LINK}` }); teken();
}
let lichtT;
function open(v) {
  nu = v; Object.assign(S, { stand: 'donker', id: v.id, nr: S.nr + 1, blad: 0, bladen: 1, tekst: '', klaar: false }); clearTimeout(lichtT);
  T.maakDonker(SPELLEN[S.modus].stuk + ' ' + S.nr, 'Niemand weet wat erin staat'); lichtT = setTimeout(lichtAan, 3600); teken();
}
function lichtAan() { clearTimeout(lichtT); if (S.stand !== 'donker' || !nu) return; S.stand = 'lees'; const id = nu.id; T.maakLicht(() => { if (nu?.id === id && S.stand === 'lees') { toonNu(); teken(); } }); teken(); }
/* Een verhaal is gehad zodra je naar het volgende gaat. */
function volgend() {
  const L = klaarVoor(S.modus), i = L.findIndex(v => v.id === S.id), af = nu, rest = L.filter(v => v.id !== S.id), n = L[i + 1] || rest[0];
  if (af && af.status === 'klaar') { alles = alles.map(v => v.id === af.id ? { ...v, status: 'gehad' } : v); probeer(() => D.zet(af.id, { status: 'gehad' })); }
  if (n) open(n); else { S.klaar = !!af || S.klaar; wacht(); }
}
function verder() { geluid(); if (S.stand === 'donker') return lichtAan(); if (S.stand === 'wacht') return void (klaarVoor(S.modus).length && volgend()); if (S.blad < S.bladen - 1) { S.blad++; toonNu(); teken(); } else volgend(); }
const terug = () => { if (S.stand === 'lees' && S.blad) { S.blad--; toonNu(true); teken(); } };
const vraagZeker = (k, f) => () => { if (zeker === k) { zeker = null; f(); } else { zeker = k; setTimeout(() => { if (zeker === k) { zeker = null; teken(); } }, 4000); } teken(); };
const knop = (t, f, c = '') => el('button', { type: 'button', class: 'knop s ' + c, onclick: e => { e.currentTarget.blur(); f(); } }, t);

/* ---------- plek, spel en gast kiezen ---------- */
async function plek() {
  const n = LETTER[S.modus] + keuze.plek[S.modus]; tekenKeus(); if (!await T.zetPlek(n, keuze.vrolijk[S.modus], keuze.gast)) return;
  labels(); if (S.stand === 'wacht') wacht(); else if (S.stand === 'lees' && nu) { toonNu(true); teken(); }
}
const kiesPlek = f => { f(); ls.set('verhalen.studio', { spel: keuze.spel, plek: keuze.plek, vrolijk: keuze.vrolijk }); geluid(); return plek(); };
function kiesSpel(c) { if (c === S.modus) return; clearTimeout(lichtT); nu = null; S = { modus: c, stand: 'wacht', id: null, nr: 0, blad: 0, bladen: 1, klaar: false }; $('tekst').style.visibility = 'hidden'; kiesPlek(() => { keuze.spel = c; }); }
r('spellen').append(...VOLG.map(c => { const b = el('button', { type: 'button', onclick: () => { b.blur(); kiesSpel(c); } }, { ruzie: 'Rechtbank', geheim: 'Detective', storytime: 'Verteller' }[c], el('small')); b.dataset.c = c; return b; }));
r('kGast').onclick = e => { const b = e.target.closest('button'); if (b) { b.blur(); zetGast(!!b.dataset.v); } };
r('kVr').onclick = e => { const b = e.target.closest('button'); if (b) { b.blur(); kiesPlek(() => { keuze.vrolijk[S.modus] = !!b.dataset.v; }); } };
let zesK = '';
function tekenKeus() {
  const c = S.modus, g = LETTER[c], vr = keuze.vrolijk[c], k = [c, vr, keuze.gast].join();
  if (k !== zesK) { zesK = k; r('zes').replaceChildren(...[1, 2, 3, 4, 5, 6].map(i => { const s = SC[g + i], v = vr && s.overz, b = el('button', { type: 'button', onclick: () => { b.blur(); kiesPlek(() => { keuze.plek[c] = i; }); } }, el('span', {}, v && s.naamz || s.naam)); b.dataset.i = i; b.style.backgroundImage = `url(${new URL('decor/' + T.sleutel(g + i, vr, keuze.gast) + '-klein.webp', location.href)})`; return b; })); }
  r('zes').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === keuze.plek[c])); r('kVr').hidden = !SC[g + keuze.plek[c]].overz;
  for (const [id, v] of [['kGast', keuze.gast], ['kVr', vr]]) r(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', !!b.dataset.v === v));
}

/* ---------- mixervenster bijwerken ---------- */
function teken() {
  const c = S.modus, P = SPELLEN[c], L = klaarVoor(c), rest = L.filter(v => v.id !== S.id).length, stuk = P.stuk.toLowerCase(), B = []; let u;
  r('spellen').querySelectorAll('button').forEach(b => { const n = klaarVoor(b.dataset.c).length; b.setAttribute('aria-pressed', b.dataset.c === c); b.querySelector('small').textContent = n ? n + ' klaar' : 'nog niks'; });
  if (S.stand === 'wacht') { if (L.length) { u = klaarT(L.length, P.wat) + '.'; B.push(knop(S.nr ? 'Volgende ' + stuk : P.eerste, verder, 'eerst')); } else u = `Er staan nu geen ${P.wat[1]} klaar. Komt er een binnen, dan zie je hier een knop.`; }
  else if (S.stand === 'donker') { u = 'Het licht is uit.'; B.push(knop('Licht aan', verder, 'eerst')); }
  else {
    const laatste = S.blad >= S.bladen - 1; u = `Bladzijde ${S.blad + 1} van ${S.bladen}. Hierna nog ${rest}.`;
    B.push(knop(laatste ? (rest ? (stuk === 'zaak' ? 'Volgende ' : 'Volgend ') + stuk : 'Afronden') : 'Volgende bladzijde', verder, 'eerst'));
    if (S.blad) B.push(knop('Bladzijde terug', terug, 'licht')); if (!laatste) B.push(knop('Sla over', volgend, 'licht'));
    B.push(knop(zeker === 'weg' ? 'Zeker weten?' : 'Verwijder dit verhaal', vraagZeker('weg', () => { const id = nu.id; nu = { ...nu, status: 'weg' }; alles = alles.map(v => v.id === id ? { ...v, status: 'weg' } : v); volgend(); probeer(() => D.weg([id])); }), zeker === 'weg' ? 'rood' : 'licht'));
  }
  r('uitleg').textContent = u; r('knoppen').replaceChildren(...B); r('lT').textContent = `Verhalen (${L.length})`;
  r('lijst').replaceChildren(...(L.length ? L.map(v => el('li', { class: v.id === S.id ? 'nu' : '' }, el('button', { type: 'button', onclick: () => { geluid(); open(v); } }, v.titel || (v.verhaal || v.tekst).slice(0, 50)))) : [el('li', {}, 'Nog niks')]));
  tekenChecks(); tekenAI(); zendGast();
}
/* Wat de AI niet vertrouwt of niet kon nakijken, komt nooit vanzelf op stream. */
let chK = '';
function tekenChecks() {
  const zonder = v => v.status === 'nieuw' && (!ai || v.kapot), C = alles.filter(v => v.status === 'check' || zonder(v)), k = JSON.stringify([C.map(v => [v.id, v.status, v.reden]), zeker]);
  r('dC').hidden = !C.length; r('cT').textContent = `Eerst zelf lezen (${C.length})`; r('cT').classList.toggle('roep', C.length > 0); if (k === chK) return; chK = k;
  r('checks').replaceChildren(...C.map(v => { const t = v.verhaal || (v.tekst && netjes(v.tekst)); return el('div', { class: 'chk' }, el('b', {}, `${SPELLEN[v.cat]?.knop || v.cat}: ${v.reden || 'nog niet nagekeken'}`), t && el('p', {}, t),
    el('div', { class: 'rijk' }, t && knop('Mag op stream', () => probeer(() => D.zet(v.id, { status: 'klaar', verhaal: t, titel: v.titel || '' }))), knop(zeker === v.id ? 'Zeker weten?' : 'Verwijder', vraagZeker(v.id, () => probeer(() => D.weg([v.id]))), zeker === v.id ? 'rood' : 'licht'))); }));
}

/* ---------- AI: één voor één, zolang de studio open staat ---------- */
let ai = null, aiStand = '', werkt = false, wachtTot = 0; const mis = {};
const teDoen = () => alles.filter(v => v.status === 'nieuw' && !v.kapot && (mis[v.id] || 0) < 3);
function tekenAI() { const n = teDoen().length; if (DEMO) return st('aSt', true, 'Voorbeeld met nepverhalen'); if (!ai) st('aSt', false, 'Nog geen AI-sleutel'); else st('aSt', !aiStand, aiStand || (n ? `Nog ${n} te gaan` : 'Alles is netjes gemaakt')); r('aT').textContent = n && ai ? `AI (nog ${n})` : 'AI'; r('aT').classList.toggle('roep', !ai || !!aiStand); }
async function werk() {
  if (!ai || werkt || Date.now() < wachtTot) return; const v = teDoen()[0]; if (!v) return; werkt = true;
  try {
    const u = await ai.herschrijf(v.cat, v.tekst); aiStand = '';
    await D.zet(v.id, { titel: u.titel, verhaal: u.verhaal, status: u.check ? 'check' : 'klaar', reden: u.check ? u.reden || 'De AI twijfelt' : '' });
  } catch (e) {
    console.error('AI:', e);
    if (e instanceof Wacht) { aiStand = e.message + (e.sleutel ? '. Vul een nieuwe in.' : '. Hij probeert het zo weer.'); wachtTot = Date.now() + 60000; setTimeout(werk, 60500); }
    else if ((mis[v.id] = (mis[v.id] || 0) + 1) >= 3) { const x = alles.find(y => y.id === v.id); if (x) await D.zet(v.id, { status: 'check', reden: 'De AI kwam er niet uit' }).catch(console.error); }
  } finally { werkt = false; teken(); if (Date.now() >= wachtTot) setTimeout(werk, 400); }
}
r('aF').onsubmit = async e => {
  e.preventDefault(); const s = r('aS').value.trim(), a = maakAI(s); st('aSt', null, 'Sleutel testen…');
  const ok = await a.test().catch(() => false); if (!ok) { st('aSt', false, 'Deze sleutel werkt niet. Kopieer hem opnieuw.'); return; }
  if (await probeer(async () => { await D.zetInst({ groq: s }); return true; })) { ai = a; aiStand = ''; wachtTot = 0; r('aS').value = ''; meld('De AI staat aan.'); teken(); werk(); }
};
D.leesInst().then(i => { if (i.groq) { ai = maakAI(i.groq); chK = ''; } teken(); werk(); }).catch(console.error);

/* ---------- al gehad ---------- */
async function laadGehad() {
  const L = await probeer(() => D.gehad()) || [];
  r('gehad').replaceChildren(...(L.length ? L.map(v => el('li', {}, el('button', { type: 'button', onclick: async () => { if (await probeer(async () => { await D.zet(v.id, { status: 'klaar' }); return true; })) { meld('Dit verhaal staat weer klaar.'); laadGehad(); } } }, 'Zet terug: ' + (v.titel || v.verhaal || v.tekst).slice(0, 50)))) : [el('li', {}, 'Nog niks')]));
  r('wisG').hidden = !L.length; r('wisG').textContent = 'Wis alles wat al gehad is'; let z = false;
  r('wisG').onclick = async () => { if (!z) { z = true; r('wisG').textContent = 'Zeker weten? Dit is voorgoed.'; return; } r('wisG').disabled = true; await probeer(() => D.weg(L.map(v => v.id))); r('wisG').disabled = false; laadGehad(); };
}
r('dH').addEventListener('toggle', () => { if (r('dH').open) laadGehad(); });

/* ---------- camera van Nabil: zelfde keuze als bij de andere spellen ---------- */
let stream = null, camBezig = false, gNaam = '', camT = 'Camera staat uit';
function labels() { const n = $('nN'), g = $('nG'), aan = !$('vN').hidden, gA = !$('vG').hidden; $('persA').hidden = aan; $('persB').hidden = gA; n.textContent = aan ? 'Nabil' : camT; n.hidden = aan && !keuze.gast; g.textContent = gA ? gNaam || 'Gast' : 'De gast komt zo'; g.hidden = false; }
const vulLijst = async () => { try { for (const d of await navigator.mediaDevices.enumerateDevices()) for (const s of d.kind === 'videoinput' ? [r('cam'), r('gCam')] : d.kind === 'audioinput' ? [r('mic')] : []) if (d.deviceId && d.label && ![...s.options].some(o => o.value === d.deviceId)) s.append(el('option', { value: d.deviceId }, d.label)); } catch { } };
async function pakCam() {
  if (camBezig) return; const o = ls.get('milli.host') || {}; camBezig = true; camT = 'Camera start…'; labels();
  try {
    let s; try { s = await openCam(o.cam, o.mic); } catch (e) { if (e?.name === 'NotAllowedError') throw e; const a = await openMic(o.mic).catch(() => openMic()), v = await openBeeld().catch(() => null); s = new MediaStream([...(v?.getTracks() || []), ...a.getTracks()]); }
    const oud = stream; stream = s; const b = s.getVideoTracks().length > 0; film($('vN'), b ? s : null); camT = 'Camera staat uit'; r('camAan').hidden = b; st('cSt', b, b ? 'Je camera staat aan' : 'Je camera is bezet');
    if (!b) { r('dK').open = true; meld('Je camera is in gebruik door een ander programma. Zet in Streamlabs de virtuele camera aan en kies die hier.'); }
    await vulLijst(); for (const [k, t] of [['cam', s.getVideoTracks()[0]], ['mic', s.getAudioTracks()[0]]]) { const id = t?.getSettings().deviceId; if ([...r(k).options].some(x => x.value === id)) r(k).value = id; }
    oud?.getTracks().forEach(t => t.stop()); if (gConn) bel();
  } finally { camBezig = false; labels(); }
}
const camStuk = e => { camT = 'Camera staat uit'; labels(); console.error(e); r('camAan').hidden = false; r('dK').open = true; st('cSt', false, 'Je camera staat uit'); if (!DEMO) meld(camFout(e)); };
r('camAan').onclick = () => pakCam().catch(camStuk);
for (const k of ['cam', 'mic']) r(k).onchange = () => { ls.set('milli.host', { ...ls.get('milli.host'), cam: r('cam').value, mic: r('mic').value }); pakCam().catch(camStuk); };

/* ---------- gast: een tweede camera, of via een link ---------- */
let peer = null, gConn = null, gCall = null, lokaal = null, wachters = [], code = ss.get('verhalen.gast');
if (!code) { code = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join(''); ss.set('verhalen.gast', code); }
const gastLink = () => new URL('gast.html#' + code, location.href).href.replace(/\?[^#]*/, '');
function zetGast(aan) { if (keuze.gast === aan) return; keuze.gast = aan; r('dG').hidden = r('k-gast').hidden = !aan; if (aan) { r('dG').open = true; bron(); } else { lokaal?.getTracks().forEach(t => t.stop()); lokaal = null; gastWeg(); sluitPeer(); } geluid(); plek(); }
r('gCam').onchange = () => bron();
async function bron() {
  lokaal?.getTracks().forEach(t => t.stop()); lokaal = null; const id = r('gCam').value; r('gLink').hidden = !!id;
  if (!id) { film($('vG'), null); $('vG').muted = false; labels(); vulLijst(); return startPeer(); }
  gastWeg(); sluitPeer(); st('gSt', null, 'Camera van je gast start…'); try { lokaal = await openBeeld(id); $('vG').muted = true; film($('vG'), lokaal); st('gSt', true, 'Je gast is in beeld'); } catch (e) { st('gSt', false, 'Camera werkt niet'); meld(camFout(e, 'tweede camera')); } labels();
}
r('gLink').onclick = async () => { const l = gastLink(), w = R.ownerDocument.defaultView; try { await w.navigator.clipboard.writeText(l); meld('Link gekopieerd. Stuur hem alleen naar je gast.'); } catch { w.prompt('Kopieer deze link voor je gast:', l); } };
function sluitPeer() { peer?.destroy(); peer = null; wachters = []; tekenWacht(); }
async function startPeer() {
  if (peer || DEMO) { if (DEMO) st('gSt', null, 'In het voorbeeld werkt de link niet'); return; } st('gSt', null, 'Verbinden…');
  const i = await D.leesTurn().catch(() => null), t = i?.lijst?.[0]; if (peer || !keuze.gast) return;
  const p = peer = new Peer('kasmi-verhalen-' + code, { config: t ? { iceServers: [{ urls: t.tu.split(' '), username: t.tn, credential: t.tw }], iceTransportPolicy: 'relay' } : { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] } });
  p.on('open', () => st('gSt', true, t ? 'De link werkt. Je IP-adres is verborgen.' : 'De link werkt. Je gast kan je IP-adres zien, dus stuur hem alleen naar iemand die je vertrouwt.'));
  p.on('disconnected', () => setTimeout(() => { if (peer === p && !p.destroyed) p.reconnect(); }, 2000));
  p.on('error', e => { console.warn('Gast:', e.type); if (peer === p && e.type !== 'peer-unavailable') { st('gSt', false, 'Verbinding weg, opnieuw proberen…'); if (p.destroyed || e.type === 'unavailable-id') { p.destroy(); peer = null; setTimeout(() => { if (keuze.gast && !r('gCam').value) startPeer(); }, 5000); } } });
  p.on('connection', c => { const w = { c, naam: String(c.metadata?.naam || 'Gast').slice(0, 30) }; c.on('open', () => { wachters.push(w); tekenWacht(); r('dG').open = true; }); const weg = () => { wachters = wachters.filter(x => x !== w); if (gConn === c) gastWeg(); tekenWacht(); }; c.on('close', weg); c.on('error', weg); });
}
function tekenWacht() {
  r('gT').textContent = wachters.length ? `Gast (${wachters.length} wacht)` : 'Gast'; r('gT').classList.toggle('roep', wachters.length > 0);
  r('gWacht').replaceChildren(...wachters.map(w => el('div', { class: 'chk' }, el('b', {}, w.naam + ' wil in beeld'), el('div', { class: 'rijk' }, knop('Laat binnen', () => { gastWeg(); gConn = w.c; gNaam = w.naam; wachters = wachters.filter(x => x !== w); tekenWacht(); bel(); zendGast(); }), knop('Nee', () => { w.c.close(); wachters = wachters.filter(x => x !== w); tekenWacht(); }, 'licht')))),
    ...(gConn ? [knop('Haal je gast uit beeld', gastWeg, 'licht')] : []));
}
/* Zonder camera of microfoon sturen we zwart beeld en stilte, anders komt het beeld van de gast ook niet binnen. */
function uitgaand() {
  const c = el('canvas', { width: 32, height: 18 }), x = c.getContext('2d'); x.fillRect(0, 0, 32, 18);
  return new MediaStream([stream?.getAudioTracks()[0] || new AudioContext().createMediaStreamDestination().stream.getAudioTracks()[0], stream?.getVideoTracks()[0] || c.captureStream(1).getVideoTracks()[0]]);
}
function bel() {
  gCall?.close(); if (!peer || !gConn) return; const c = gCall = peer.call(gConn.peer, uitgaand()); if (!c) return;
  c.on('stream', s => { if (gCall !== c) return; film($('vG'), s); $('vG').muted = false; mix.kijkGast(s); labels(); st('gSt', true, 'Je gast is in beeld'); });
  c.peerConnection.addEventListener('connectionstatechange', () => { if (gCall === c && c.peerConnection.connectionState === 'failed') setTimeout(() => { if (gCall === c) bel(); }, 1500); });
}
function gastWeg() { const c = gConn; gConn = null; gCall?.close(); gCall = null; c?.close(); gNaam = ''; mix.kijkGast(null); if (!lokaal) film($('vG'), null); labels(); tekenWacht(); }
let zK = ''; function zendGast() { if (!gConn?.open) { zK = ''; return; } const m = { t: 'V', v: zichtbaar() }, k = JSON.stringify(m); if (k !== zK) { zK = k; gConn.send(m); } }


/* ---------- geluid ---------- */
function geluid() { T.geluidAan(); const kijk = () => { r('stil').hidden = mix.ac.state === 'running'; }; mix.ac.onstatechange = kijk; setTimeout(kijk, 600); }
R.addEventListener('click', e => { if (e.target.closest('.balk')) geluid(); }); addEventListener('pointerdown', () => { if (mix.ac) geluid(); });

/* ---------- het losse mixervenster ---------- */
const toets = e => { const a = e.target.ownerDocument?.activeElement; if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA|BUTTON|SUMMARY|^A$/.test(a?.tagName)) return; if (e.code === 'Space' || e.code === 'ArrowRight') { e.preventDefault(); verder(); } if (e.code === 'ArrowLeft') terug(); };
addEventListener('keydown', toets);
let mixer = null;
const terugHalen = () => { if (R.ownerDocument !== document) $('zolang').append(R); mixer = null; K.add('los'); };
window.verhalenRegie = w => { if (mixer && mixer !== w && !mixer.closed) return; mixer = w; w.document.body.append(R); K.remove('los'); w.addEventListener('keydown', toets); w.addEventListener('pagehide', () => { if (mixer === w) terugHalen(); }); w.document.title = 'Mixer – Verhalen van kijkers'; };
setInterval(() => { if (mixer?.closed) terugHalen(); }, 1000);
$('openMixer').onclick = e => {
  e.currentTarget.blur(); if (mixer && !mixer.closed) return mixer.focus(); const p = ls.get('verhalen.venster') || {}, b = p.w > 300 ? p.w : Math.min(1160, screen.availWidth), h = p.h > 300 ? p.h : Math.min(900, screen.availHeight - 60);
  if (!window.open('regie.html', 'kasmi-mixer', `popup,width=${b},height=${h},left=${p.x ?? (screen.availLeft || 0) + 20},top=${p.y ?? (screen.availTop || 0) + 20}`)) $('openMixer').textContent = 'Sta pop-ups toe en klik nog eens';
};

/* ---------- beeldvenster ---------- */
const schaal = () => { $('st').style.transform = `scale(${$('box').clientWidth / 1920})`; }; new ResizeObserver(schaal).observe($('box'));
$('vol').onclick = e => { e.currentTarget.blur(); if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => { }); };
document.addEventListener('fullscreenchange', () => { $('vol').textContent = document.fullscreenElement ? 'Klein scherm' : 'Volledig scherm'; });
let muisT; addEventListener('mousemove', () => { K.add('muis'); clearTimeout(muisT); muisT = setTimeout(() => K.remove('muis'), 3000); });

$('laden').hidden = true; $('box').hidden = $('hoek').hidden = false; K.add('los'); schaal(); labels(); teken(); await plek();
D.volg(l => { alles = l; if (S.id) nu = alles.find(v => v.id === S.id) || nu; if (S.stand === 'wacht') wacht(); else teken(); werk(); }, e => { console.error(e); meld('De verhalen konden niet laden. Ververs het beeldvenster.'); });
pakCam().catch(camStuk);
