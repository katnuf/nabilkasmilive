// ZONDER HOST: speel met vrienden, ieder op zijn eigen telefoon. Geen account nodig.
// Wie de kamer opent, is de baas: op zijn telefoon draaien de regels en hij stuurt iedereen wat er te zien is. De rest verbindt met zijn kamercode (PeerJS).
// Twee soorten: 'af' = op afstand, met camera en microfoon. 'samen' = samen in één kamer, zonder camera.
// Camera's: de twee spelers van het duel sturen hun beeld en geluid rechtstreeks naar elkaar en naar een paar meekijkers. Die geven het door aan de rest, zo hoeft geen telefoon het 15 keer te versturen.
// Wie niet speelt is alleen te zien als foto die steeds ververst, en zijn microfoon staat uit.
import { maakSpel, MATEN } from './regels.js?v=1';
import { muziekVoor } from './toneel.js?v=1';
import { maakTelefoon } from './telefoon.js?v=1';
import { maakBot } from './bots.js?v=1';
import * as KLANK from './klank.js?v=1';
import { maak, zie, zegOp, kast, openCam, camFout, begrens, speel, wakker } from './gedeeld.js?v=1';
const el = id => document.getElementById(id), ls = kast('localStorage'), ss = kast('sessionStorage'), SK = 'truthorbluf.kamer', VOOR = 'nabilkasmi-truthorbluf-', LET = 'BCDFGHJKLMNPRSTVWXZ', BOT = ['Kuif', 'Lok', 'Krul', 'Pluk', 'Bles', 'Toef', 'Plag', 'Kwast', 'Vlok', 'Donsje', 'Stoppel', 'Borstel', 'Kam', 'Piek', 'Wapper'];
const netjes = c => String(c || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5), schoon = n => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 14), nieuweCode = () => Array.from(crypto.getRandomValues(new Uint32Array(5)), n => LET[n % LET.length]).join(''), kaartje = () => Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join('');
const lees = s => { try { const m = typeof s === 'string' && s.length < 60000 ? JSON.parse(s) : null; return m && typeof m === 'object' ? m : null; } catch { return null; } };
const FOTO = /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/=]+$/, DUELF = ['schema', 'duel', 'finale', 'kijk', 'praat', 'haast', 'gekozen', 'open', 'uit', 'winnaar'];

/* wie stuurt zijn beeld naar wie? bron = de speler, tegen = zijn tegenstander, kijkers = de rest. Geeft [van, naar] paren. */
export function boom(bron, tegen, kijkers, direct = 4) { const uit = tegen ? [[bron, tegen]] : [], eerste = kijkers.slice(0, direct); for (const k of eerste) uit.push([bron, k]); kijkers.slice(direct).forEach((k, i) => uit.push([eerste[i % eerste.length], k])); return uit; }

export default function () {
  let tel = null, naam = '', code = netjes(new URLSearchParams(location.search).get('kamer')), soort = 'af', stream = null, geluid = ls.get('truthorbluf-geluid') ?? true, v = null, ik = null, mijnId = null; KLANK.stil(!geluid); addEventListener('pointerdown', () => { KLANK.wek(); speelAf(); });
  const toon = x => { for (const s of ['laden', 'formK']) el(s).hidden = s !== x; el('open').hidden = !x; el('speel').hidden = !!x; }, fout = t => { el('foutK').textContent = t || ''; el('foutK').hidden = !t; }, knop = (t, f, k = '') => { const b = maak('button', 'kn ' + k, t); b.type = 'button'; b.onclick = f; return b; };
  /* ---------- het beginscherm ---------- */
  const metCode = !!code; el('naamK').value = ls.get('truthorbluf-naam') || ''; el('codeK').value = code; zie(el('nieuwV'), !metCode); zie(el('codeV'), !metCode); if (metCode) { const b = knop(`Meedoen met kamer ${code}`, () => el('meeK').onclick()); b.id = 'meeG'; el('foutK').after(b); const a = maak('a', 'tekstknop', 'Liever zelf een kamer openen'); a.href = location.pathname; a.style.textAlign = 'center'; el('formK').append(a); }
  const mijnNaam = () => { naam = schoon(el('naamK').value); if (!naam) { fout('Vul eerst je naam in.'); el('naamK').focus(); return false; } fout(''); ls.set('truthorbluf-naam', naam); KLANK.wek(); return true; };
  el('nieuwAf').onclick = () => { if (mijnNaam()) metCam(() => { soort = 'af'; baas(); }); }; el('nieuwSa').onclick = () => { if (mijnNaam()) { soort = 'samen'; baas(); } }; el('meeK').onclick = () => { if (!mijnNaam()) return; code = netjes(el('codeK').value); if (code.length !== 5) { fout('Een kamercode heeft 5 letters.'); return el('codeK').focus(); } gast(); };
  el('formK').onsubmit = e => { e.preventDefault(); if (metCode || netjes(el('codeK').value)) el('meeK').onclick(); };
  async function metCam(daarna) { try { stream ||= await openCam(); micStil(true); fout(''); zie(el('zonderCam'), false); } catch (e) { console.warn(e); toon('formK'); fout(camFout(e)); el('zonderCam').hidden = false; el('zonderCam').onclick = () => { stream = null; fout(''); daarna(); }; return; } daarna(); }
  const micStil = s => stream?.getAudioTracks().forEach(t => { t.enabled = !s; });

  /* ---------- camera's: wat er binnenkomt en wat er weg moet ---------- */
  let peer = null, binnen = {}, uitg = {}, lijnen = { uit: [], in: [] }, fotos = {}; const vakken = {}, eigenVid = () => Object.assign(maak('video'), { autoplay: true, playsInline: true });
  const cam = id => { const f = maak('img', 'foto'), vd = eigenVid(); f.alt = ''; f.hidden = true; vakken[id] = { f, v: vd }; return [f, vd]; };
  const speelAf = () => { for (const q of Object.values(vakken)) if (q.v.srcObject && q.v.paused) q.v.play().catch(() => { }); };
  function camsBij() { if (!tel || !v) return; for (const [id, q] of Object.entries(vakken)) { const e = tel.toneel.cams[id]; if (!e) continue; const pid = v.ids?.[id], ikke = pid && pid === mijnId, s = ikke ? stream : pid ? binnen[pid] : null, heeft = !!s?.getVideoTracks().some(t => t.readyState === 'live'); q.v.muted = !!ikke; speel(q.v, heeft || (s && !ikke) ? s : null); e.classList.toggle('beeld', heeft); e.classList.toggle('spiegel', !!ikke); const foto = !heeft && pid && fotos[pid]; zie(q.f, !!foto); if (foto && q.f.src !== foto) q.f.src = foto; } }
  const inDuel = () => v && v.a !== undefined && (ik === v.a || ik === v.b) && !['winnaar', 'schema', 'uit'].includes(v.fase);
  function lijnenBij(l) {
    lijnen = l; const wil = new Set(l.uit.map(x => x.n + '|' + x.b)); for (const k in uitg) if (!wil.has(k)) { uitg[k].call?.close(); delete uitg[k]; } for (const b in binnen) if (!l.in.some(x => x.b === b)) delete binnen[b];
    for (const x of l.uit) { const k = x.n + '|' + x.b; if (uitg[k]) continue; uitg[k] = { ...x }; } belt();
  }
  function belt() { // bellen wie mijn beeld (of het beeld dat ik doorgeef) moet krijgen
    if (!peer?.open) return; for (const [k, u] of Object.entries(uitg)) { const s = u.b === mijnId ? stream : binnen[u.b]; if (!s) continue; const pc = u.call?.peerConnection, leeft = pc && !['failed', 'closed', 'disconnected'].includes(pc.connectionState); if (u.s === s && leeft) continue; if (u.op && Date.now() - u.op < 7000 && u.s === s) continue; u.call?.close(); u.s = s; u.op = Date.now(); const c = u.call = peer.call(u.n, s, { metadata: { bron: u.b } }); if (!c) continue; const pc2 = c.peerConnection; pc2.addEventListener('connectionstatechange', () => { if (pc2.connectionState === 'connected') begrens(pc2, [u.t ? TOB.tegen : TOB.kijk]); }); }
  }
  function opBellen(c) { const b = c.metadata?.bron, mag = () => lijnen.in.some(x => x.b === b && x.v === c.peer); if (typeof b !== 'string') return c.close(); c.answer(); c.on('stream', s => { const pak = n => { if (!mag()) { if (n < 12) setTimeout(() => pak(n + 1), 400); else c.close(); return; } if (binnen[b] === s) return; binnen[b] = s; camsBij(); belt(); }; pak(0); }); c.on('close', () => { }); }
  setInterval(() => { if (soort === 'af') { belt(); camsBij(); micStil(!inDuel()); } }, 1200);
  /* een kleine foto van mezelf, voor als ik niet speel */
  const doek = maak('canvas'), dv = eigenVid(); doek.width = 144; doek.height = 108; dv.muted = true; function maakFoto() { if (!stream) return null; speel(dv, stream); if (!dv.videoWidth) return null; const x = doek.getContext('2d'), s = Math.max(144 / dv.videoWidth, 108 / dv.videoHeight), w = dv.videoWidth * s, h = dv.videoHeight * s; x.setTransform(-1, 0, 0, 1, 144, 0); x.drawImage(dv, (144 - w) / 2, (108 - h) / 2, w, h); return doek.toDataURL('image/jpeg', .5); }

  function scherm(opties) {
    toon(null); wakker(); history.replaceState(null, '', '?kamer=' + code); tel?.toneel.stop(); tel?.e.remove(); el('speel').replaceChildren();
    tel = maakTelefoon(el('speel'), { cam: soort === 'af' ? cam : () => [], samen: soort === 'samen', geluidKnop: { aan: () => geluid, wissel: () => { geluid = !geluid; ls.set('truthorbluf-geluid', geluid); KLANK.wek(); KLANK.stil(!geluid); return geluid; } }, ...opties }); KLANK.laad(); tel.laad().catch(e => console.error(e));
  }
  const teken = (n, i, g) => { v = n; ik = i; tel.toon(n, i, g); KLANK.muziek(muziekVoor(n)); if (soort === 'af') { micStil(!inDuel()); camsBij(); } };
  const delen = () => { const d = maak('div', 'rijtje'), b = maak('b', 'codeb', code), k = knop('Deel de link', async () => { const url = location.origin + location.pathname + '?kamer=' + code, t = 'Speel mee met Truth or Bluf! Kamer ' + code; try { if (navigator.share && matchMedia('(pointer:coarse)').matches) return await navigator.share({ title: 'Truth or Bluf', text: t, url }); } catch (e) { if (e?.name === 'AbortError') return; } try { await navigator.clipboard.writeText(url); k.textContent = 'Link gekopieerd'; } catch { k.textContent = 'Geef de code door'; } setTimeout(() => { k.textContent = 'Deel de link'; }, 2500); }, 'licht'); b.setAttribute('aria-label', 'Kamercode ' + [...code].join(' ')); d.append(b, k); return d; };

  /* ================= de baas: hier draait het spel ================= */
  function baas(oud = null) {
    let vuil = true, net = 'Kamer openen…', pogingen = 0, volg = ''; const conns = new Set(), spel = maakSpel({ wijzig: () => { vuil = true; }, herstel: oud?.stand }), S = spel.S; code = oud?.code || nieuweCode(); soort = oud?.soort || soort;
    const P = oud?.plekken.map(p => ({ ...p, conn: null, pid: null, wegT: p.ikke ? 0 : Date.now() })) || [{ naam, kaart: 'baas', ikke: true }], mij = P.find(p => p.ikke); let doel = oud?.doel || 0; const mensen = () => P.length, maatNu = () => { const m = mensen(); return doel >= m ? doel : MATEN.find(x => x >= Math.max(2, m)) || 16; };
    const zaal = () => { const l = P.slice(0, 16).map(p => ({ id: p.kaart, naam: p.naam })); for (let i = 0; l.length < maatNu(); i++) l.push({ id: 'bot' + i, naam: BOT[i] }); return l; }, lijst = () => S.fase === 'lobby' ? zaal() : S.spelers, van = id => P.find(p => p.kaart === id), plek = p => { const i = lijst().findIndex(q => q.id === p.kaart); return i < 0 ? null : i; }, bot = maakBot(spel, i => { const p = van(S.spelers[i]?.id); return !p || !p.ikke && p.wegT && Date.now() - p.wegT > 12000; }), pid = p => p?.ikke ? peer?.id : p?.pid;
    const zend = (c, m) => { if (c?.open) try { c.send(JSON.stringify(m)); } catch (e) { console.warn('Zenden:', e); } }, beeld = () => ({ ...spel.beeld(), zaal: zaal().map(({ naam }) => ({ naam })), ids: lijst().map(q => pid(van(q.id)) || null), kamer: mij.naam, soort });
    function rond() {
      const n = beeld(); mijnId = peer?.id || null; if (soort === 'af') lijnenMaken(n); const i = plek(mij); teken({ ...n, voetnr: net + doel + mensen() }, S.fase === 'lobby' ? null : i, S.fase === 'lobby' || i === null ? null : spel.geheim(i)); for (const p of P) if (p.conn) { const j = plek(p); zend(p.conn, { t: 'S', ik: S.fase === 'lobby' ? null : j, g: S.fase === 'lobby' || j === null ? null : spel.geheim(j), v: n, id: p.pid }); }
      ss.set(SK, { rol: 'baas', code, naam: mij.naam, soort, doel, stand: spel.stand(), plekken: P.map(({ naam, kaart, ikke }) => ({ naam, kaart, ikke })), op: Date.now() });
    }
    /* wie belt wie: alleen als de spelers van het duel (of de lijst) veranderen */
    function lijnenMaken(n) {
      const er = P.filter(p => pid(p) && (p.ikke || p.conn?.open)), ids = er.map(pid), k = DUELF.includes(n.fase) ? [n.ids[n.a], n.ids[n.b]].filter(Boolean) : [], s = JSON.stringify([k, ids]); if (s === volg) return; volg = s; const L = []; k.forEach((b, i) => { const rest = ids.filter(x => !k.includes(x)); if (i) rest.reverse(); for (const [van_, naar] of boom(b, k[1 - i], rest, TOB.direct)) L.push({ van: van_, naar, b, t: k.includes(naar) }); });
      for (const p of er) { const q = pid(p), l = { uit: L.filter(x => x.van === q).map(x => ({ n: x.naar, b: x.b, t: x.t })), in: L.filter(x => x.naar === q).map(x => ({ v: x.van, b: x.b })) }; p.ikke ? lijnenBij(l) : zend(p.conn, { t: 'L', l }); }
    }
    /* de knoppen in de wachtkamer en na afloop */
    const zaalE = maak('div', 'voet'), na = maak('div', 'voet'), codeB = maak('div'), netT = maak('p'), maten = maak('div', 'rijtje maten'), startK = knop('Start', () => { KLANK.snd('knop'); KLANK.wek(); spel.begin(zaal()); }), nog = knop('Nog een toernooi', () => spel.host({ t: 'lobby' })); na.append(nog); for (const m of MATEN) { const b = knop(String(m), () => { doel = m; vuil = true; tel.opnieuw(); }, 'licht'); b.setAttribute('aria-label', m + ' spelers'); b.dataset.m = m; maten.append(b); } zaalE.append(codeB, netT, maten, startK);
    const voet = n => { if (n.fase === 'winnaar') return [na]; const m = mensen(), d = maatNu(); zegOp(netT, net || (m === d ? `${m} spelers. Klaar om te starten!` : `${m} ${m === 1 ? 'speler' : 'spelers'}, de computer speelt ${d - m} erbij.`)); for (const b of maten.children) { b.disabled = +b.dataset.m < m; b.setAttribute('aria-pressed', +b.dataset.m === d); } startK.textContent = `Start met ${d}`; return [zaalE]; };
    scherm({ doe: a => { const i = plek(mij); if (i !== null) spel.doe(i, a); }, voet }); codeB.replaceChildren(delen());

    function online() {
      peer = new Peer(VOOR + code, TOB.broker); peer.on('open', () => { net = ''; pogingen = 0; vuil = true; }); peer.on('call', opBellen);
      peer.on('disconnected', () => setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000));
      peer.on('error', e => { console.warn('Peer:', e.type); if (e.type === 'unavailable-id' && !oud) { code = nieuweCode(); history.replaceState(null, '', '?kamer=' + code); codeB.replaceChildren(delen()); } if (['network', 'server-error', 'socket-error', 'socket-closed', 'unavailable-id'].includes(e.type)) { net = ++pogingen > 2 ? 'Samen spelen lukt nu niet, tegen de computer wel. We blijven het proberen.' : 'Kamer openen…'; vuil = true; } if (peer.destroyed) setTimeout(online, 3000); });
      peer.on('connection', c => { if (conns.size > 24) return c.close(); conns.add(c); c.gezien = Date.now(); c.on('data', s => { const m = lees(s); if (m) hoor(c, m); }); const los = () => { conns.delete(c); const p = P.find(q => q.conn === c); if (p) { p.conn = null; p.wegT = Date.now(); vuil = true; } }; c.on('close', los); c.on('error', los); });
    }
    function hoor(c, m) {
      c.gezien = Date.now(); let p = P.find(p => p.conn === c);
      if (m.t === 'mee' && !p && typeof m.kaart === 'string' && m.kaart.length > 8) { const kaart = m.kaart.slice(0, 40); p = P.find(q => q.kaart === kaart); if (!p) { if (P.length >= 16) return zend(c, { t: 'vol' }); p = { naam: schoon(m.naam) || 'Speler', kaart }; P.push(p); if (S.fase === 'lobby') KLANK.snd('kling'); } try { if (p.conn && p.conn !== c) p.conn.close(); } catch { } p.conn = c; p.pid = c.peer; p.wegT = 0; vuil = true; volg = ''; zend(c, { t: 'F', f: fotos }); return; }
      if (!p) return; if (p.wegT) { p.wegT = 0; vuil = true; } if (m.t === 'doe' && S.fase !== 'lobby') { const i = plek(p); if (i !== null) spel.doe(i, m.a); } if (m.t === 'foto' && typeof m.f === 'string' && m.f.length < 14000 && FOTO.test(m.f)) { fotos[p.pid] = m.f; nieuwF[p.pid] = m.f; camsBij(); } if (m.t === 'dag') { p.conn = null; p.wegT = Date.now() - 1e6; vuil = true; }
    }
    let nieuwF = {}; setInterval(() => { if (soort !== 'af') return; const f = maakFoto(); if (f && peer?.id && !['praat', 'haast', 'kijk'].includes(S.fase)) { fotos[peer.id] = f; nieuwF[peer.id] = f; } if (!Object.keys(nieuwF).length) return; for (const p of P) zend(p.conn, { t: 'F', f: nieuwF }); nieuwF = {}; camsBij(); }, 3500);
    online(); setInterval(() => { spel.tik(); bot(); if (vuil) { vuil = false; rond(); } }, 50);
    setInterval(() => { vuil = true; for (const p of [...P]) { if (p.conn && Date.now() - p.conn.gezien > 9000 && !p.wegT) p.wegT = Date.now(); if (!p.ikke && p.wegT && S.fase === 'lobby' && Date.now() - p.wegT > 15000) P.splice(P.indexOf(p), 1); } }, 2000);
    addEventListener('beforeunload', e => { if (!['lobby', 'winnaar'].includes(S.fase) && P.some(p => p.conn)) e.preventDefault(); }); window.tob = { spel, get tel() { return tel; }, P, get code() { return code; }, binnen: () => binnen, uitg: () => uitg, get v() { return v; } };
  }

  /* ================= een gast: ziet wat de baas stuurt ================= */
  function gast() {
    const bek = ss.get(SK), kaart = bek?.rol === 'gast' && bek.code === code ? bek.kaart : kaartje(); ss.set(SK, { rol: 'gast', code, naam, kaart, op: Date.now() });
    let conn = null, laatst = 0, ooit = false, klaar = false, tm; const send = m => { if (conn?.open) conn.send(JSON.stringify(m)); }, voetE = maak('div', 'voet'), t = maak('p'); voetE.append(t); const weg = maak('div', 'los'); weg.append(maak('b', '', 'Even geen verbinding'), maak('span', '', 'We proberen het opnieuw…')); weg.hidden = true;
    const voet = n => { t.textContent = n.fase === 'winnaar' ? `${n.kamer} kan nog een toernooi starten.` : `Je bent binnen! ${n.kamer} start het spel.`; return [voetE]; }, stop = x => { klaar = true; clearTimeout(tm); peer?.destroy(); ss.set(SK, null); toon('formK'); fout(x); };
    el('ladenT').textContent = 'Kamer zoeken…'; toon('laden'); el('naarLogin').hidden = true;
    function zoek() {
      peer = new Peer(TOB.broker); peer.on('open', bel); peer.on('call', opBellen); peer.on('disconnected', () => setTimeout(() => { if (!klaar && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000));
      peer.on('error', e => { console.warn('Peer:', e.type); if (klaar) return; if (e.type === 'peer-unavailable') { if (!ooit) return stop(`Kamer ${code} bestaat niet (meer). Klopt de code?`); return straks(); } if (peer.destroyed) setTimeout(zoek, 3000); });
    }
    const straks = () => { clearTimeout(tm); tm = setTimeout(() => { if (!klaar) peer.open ? bel() : straks(); }, 2500); };
    function bel() {
      clearTimeout(tm); const was = conn; conn = null; try { was?.close(); } catch { } const c = conn = peer.connect(VOOR + code, { reliable: true }); tm = setTimeout(() => { if (c === conn && !c.open) { if (!ooit) el('ladenT').textContent = 'Verbinden duurt lang. We blijven het proberen…'; bel(); } }, 12000);
      c.on('open', () => { clearTimeout(tm); laatst = Date.now(); c.send(JSON.stringify({ t: 'mee', naam, kaart })); }); c.on('close', () => { if (c === conn) straks(); });
      c.on('data', s => {
        if (c !== conn) return; const m = lees(s); if (!m) return; laatst = Date.now(); if (m.t === 'vol') return stop('Deze kamer is vol.'); if (m.t === 'L' && Array.isArray(m.l?.uit) && Array.isArray(m.l.in)) return lijnenBij(m.l); if (m.t === 'F' && m.f) { for (const k in m.f) if (FOTO.test(m.f[k])) fotos[k] = m.f[k]; return camsBij(); }
        if (m.t !== 'S' || !m.v?.spelers) return; mijnId = m.id; const eerst = !ooit; if (eerst) { ooit = true; soort = m.v.soort; const open = () => { scherm({ doe: a => send({ t: 'doe', a }), voet }); tel.e.append(weg); teken(v, ik, null); }; v = m.v; ik = m.ik; if (soort === 'af' && !stream && !zonder) { ooit = false; if (camVraag) return; camVraag = true; metCam(() => { zonder = !stream; ooit = true; toon(null); open(); belt(); }); return; } open(); } if (tel) teken(m.v, m.ik, m.g ?? null);
      });
    }
    let camVraag = false, zonder = false; zoek(); setInterval(() => { send({ t: 'hi' }); if (!ooit || klaar) return; weg.hidden = Date.now() - laatst < 6000; if (Date.now() - laatst > 12000) { laatst = Date.now() - 6500; if (peer.open) bel(); } }, 2500);
    setInterval(() => { if (soort === 'af' && v && !['praat', 'haast', 'kijk'].includes(v.fase)) { const f = maakFoto(); if (f) send({ t: 'foto', f }); } }, 3500);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && ooit && !klaar && Date.now() - laatst > 4000 && peer.open) bel(); }); addEventListener('pagehide', e => { if (!e.persisted) send({ t: 'dag' }); }); window.tob = { get tel() { return tel; }, get v() { return v; }, get conn() { return conn; }, binnen: () => binnen, uitg: () => uitg, get ik() { return ik; } };
  }

  /* wie zijn pagina ververst, zit vanzelf weer in dezelfde kamer */
  const o = ss.get(SK); if (o && o.code === code && Date.now() - o.op < 1800e3) { naam = o.naam; if (o.rol !== 'baas') return gast(); if (o.soort === 'af') return metCam(() => baas(o)); return baas(o); } toon('formK');
}
