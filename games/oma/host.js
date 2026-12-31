// DE KANT VAN NABIL: de regels, het streambeeld, wie er speelt en de camera's. Eén of twee spelers, de rest zit in de wachtkamer.
// De telefoon van de speler krijgt alleen de stand (beeld() uit regels.js) en tekent het spel zelf. Wat er in de koffers zit, gaat nooit de deur uit.
import { maakDeal } from './regels.js?v=45';
import { maakToneel } from './toneel.js?v=45';
import { maakRegie } from './regie.js?v=45';
import { maakMomenten } from './momenten.js?v=45';
import { maakRang } from './ranglijst.js?v=45';
import { maak } from './delen.js?v=45';
import * as KLANK from './klank.js?v=45';
import { kast, kans, openCam, camFout, begrens, speel, camTegel } from './gedeeld.js?v=45';
import { VERBINDING as C } from './verbinding.js?v=45';
export default async function (sessie) {
  const sid = sessie.sid, ss = kast('sessionStorage'), ls = kast('localStorage'), SK = 'oma.potje.' + sid, el = id => document.getElementById(id), Rg = el('regie'), rg = id => Rg.querySelector('#' + id), zegOp = (e, t) => { if (e.textContent !== t) e.textContent = t; }, zie = (e, a) => { if (e.hidden === !!a) e.hidden = !a; };
  /* ---------- het spel ---------- */
  const oud = ss.get(SK); let vuil = true; const spel = maakDeal({ kans, wijzig: () => { vuil = true; }, S: oud?.S || null }), S = spel.S, bezig = () => !['lobby', 'einde'].includes(S.fase), momenten = maakMomenten();
  if (!oud) Object.assign(S.inst, ls.get('oma.inst') || {}); else if (bezig() && !S.pauze) S.pauze = oud.t;      // na verversen staat het potje op pauze
  let G = Array.isArray(oud?.G) && S.sp ? oud.G : [];     // wie er spelen: [{ naam, uid }]. Zonder uid zit de speler naast Nabil en drukt Nabil zelf.
  const zaal = new Map(), conns = new Set(); const R = {}; let peer = null, spelers = [], zetten = [], stream = null, ikStil = false;      // R[uid] = de verbinding met wie er speelt
  const zend = (c, m) => { if (c?.open) c.send(m); }, lijn = p => p?.uid ? zaal.get(p.uid)?.conn : null, van = p => p?.uid ? R[p.uid] ||= {} : {}, zit = uid => G.findIndex(p => p.uid && p.uid === uid), stilte = c => Date.now() - (c?.seen || 0) > 11000, bewaar = () => ss.set(SK, { S, G, t: Date.now() });

  /* ---------- het streambeeld ---------- */
  const beelden = {}, toneel = maakToneel(el('box'), { host: 'Nabil', cam: id => beelden[id] = camTegel(`plaatjes/${id === 'host' ? 'host' : id === 'speler' ? 'speler1' : 'speler3'}.webp`) }), vid = id => beelden[id][1], TEGEL = ['speler', 'speler2'], oor = [0, 1].map(() => { const a = new Audio(); a.autoplay = true; return a; });
  const alleenBeeld = new WeakMap(), beeldVan = s => { if (!s?.getVideoTracks().length) return null; let b = alleenBeeld.get(s); if (!b || b.getVideoTracks()[0] !== s.getVideoTracks()[0]) { b = new MediaStream(s.getVideoTracks()); alleenBeeld.set(s, b); } return b; };
  const beeldP = p => { const st = p && van(p).stream; return st && !p.dicht && !p.camUit ? beeldVan(st) : null; };
  function cams() { const h = beeldVan(stream); speel(vid('host'), h); vid('host').hidden = !h; TEGEL.forEach((id, i) => { const p = G[i], b = beeldP(p), g = p && !p.stil && van(p).stream?.getAudioTracks().length ? van(p).stream : null; speel(vid(id), b); vid(id).hidden = !b; speel(oor[i], g); }); }

  /* ---------- wat Nabil naar een speler stuurt: zijn eigen camera, die van de andere speler, en hun geluid door elkaar ---------- */
  let ac = null, micB = null; const zwart = [], wek = () => { KLANK.wek(); try { ac ||= new AudioContext(); ac.resume(); } catch { } for (const a of oor) if (a.srcObject && a.paused) a.play().catch(() => { }); };
  const leeg = n => zwart[n] ||= (() => { const c = document.createElement('canvas'); c.width = 320; c.height = 240; const x = c.getContext('2d'); let k = 0; const t = () => { x.fillStyle = k++ % 2 ? '#2a1a12' : '#2b1b13'; x.fillRect(0, 0, 320, 240); }; t(); setInterval(t, 1000); return c.captureStream(2).getVideoTracks()[0]; })();
  const bron = st => { const t = st?.getAudioTracks()[0]; return t && ac ? ac.createMediaStreamSource(new MediaStream([t])) : null; }, uitG = p => van(p).uitg ||= ac.createMediaStreamDestination();
  function mengen() {                                        // iedereen hoort Nabil en de andere speler, nooit zichzelf
    if (ac) { micB?.disconnect(); for (const p of G) { const q = van(p); if (!p.uid) continue; if (q.vanS !== q.stream) { q.bron?.disconnect(); q.bron = bron(q.stream); q.vanS = q.stream; } else q.bron?.disconnect(); } for (const p of G) { if (!p.uid) continue; if (!ikStil) micB?.connect(uitG(p)); for (const o of G) if (o !== p && !o.stil) van(o).bron?.connect(uitG(p)); } }
    cams(); G.forEach(stuurBeeld);
  }
  const wil = p => { const o = G.find(x => x !== p); return [stream?.getVideoTracks()[0] || leeg(0), ...(o ? [beeldP(o)?.getVideoTracks()[0] || leeg(1)] : [])]; }, zenders = pc => pc.getTransceivers().filter(t => t.receiver.track.kind === 'video').map(t => t.sender);
  function stuurBeeld(p) { const pc = p.uid && van(p).call?.peerConnection; if (!pc || pc.connectionState !== 'connected') return; const w = wil(p); zenders(pc).forEach((z, i) => { if (w[i] && z.track !== w[i]) z.replaceTrack(w[i]).then(() => { van(p).uk = ''; maten(); }).catch(() => { }); }); }

  /* ---------- wie speelt er ---------- */
  const rij = () => [...zaal.values()].filter(w => w.conn?.open && zit(w.uid) < 0).map(w => ({ naam: w.naam, uid: w.uid }));
  function ophangen(uid) { const r = R[uid]; if (!r) return; delete R[uid]; r.call?.close(); r.bron?.disconnect(); }
  function kiesSpelers(l) {
    for (const p of G) if (p.uid && !l.some(x => x.uid === p.uid)) { zend(lijn(p), { t: 'wacht' }); ophangen(p.uid); }
    G = l.slice(0, 2).map(x => G.find(p => x.uid && p.uid === x.uid) || { naam: x.naam, uid: x.uid || null }); for (const p of G) if (p.uid && (!van(p).call || van(p).n !== G.length)) bel(p); mengen();
  }
  function begin(l) { wek(); if (l) kiesSpelers(l); if (!G.length) return; laatstV = 0; spel.host({ t: 'nieuw', namen: G.map(p => p.naam) }); bewaar(); tekenSpeler(); }
  function klaar() { kiesSpelers([]); spel.host({ t: 'lobby' }); bewaar(); tekenSpeler(); }

  /* ---------- de ranglijst: iedereen die ooit speelde. Staat in de database (alleen Nabil kan erbij), met een kopie op zijn computer ---------- */
  const rangB = await sessie.leesInstelling('oma').catch(e => { console.warn('Ranglijst:', e); return null; }), rang = maakRang({ lijst: rangB?.lijst || ls.get('oma.rang') || [], schrijf: l => { ls.set('oma.rang', l); sessie.zetInstelling('oma', { lijst: l }).catch(e => { console.error('Ranglijst:', e); zeg('De ranglijst kon niet online bewaard worden. Hij staat wel op deze computer.'); }); } });
  const telMee = () => { if (S.fase === 'einde' && !S.rang) spel.host({ t: 'rang', rang: rang.voeg(S.sp.map((p, i) => ({ id: G[i]?.uid || 'naam:' + p.naam.toLowerCase(), n: p.naam, w: p.win }))) }); };

  /* ---------- de knoppen van Nabil ---------- */
  let zegT; const zeg = (t, duur = 9000) => { zegOp(rg('rZeg'), t); zie(rg('rZeg'), !!t); clearTimeout(zegT); if (t) zegT = setTimeout(() => zeg(''), duur); };
  const regie = maakRegie(Rg, { spel, toneel, rij, begin, klaar, rang, toestel: i => !!lijn(G[i])?.open });
  rg('ikStil').onclick = () => { ikStil = !ikStil; mengen(); rg('ikStil').setAttribute('aria-pressed', ikStil); zegOp(rg('ikStil'), ikStil ? 'Mijn microfoon weer aan' : 'Mijzelf dempen'); };
  const vakken = [0, 1].map(i => { const e = maak('div', 'spv'), n = maak('b'), s = maak('p'), t = maak('div', 'tegels'), knop = f => { const b = maak('button', 'knop wijn'); b.type = 'button'; b.onclick = () => { b.blur(); if (G[i]) f(G[i]); mengen(); vuil = true; bewaar(); tekenSpeler(); }; t.append(b); return b; }; e.append(n, s, t); rg('spelerv').append(e); const q = { e, n, s, t, stil: knop(p => { p.stil = !p.stil; }), dicht: knop(p => { p.dicht = !p.dicht; }), bel: knop(p => bel(p)) }; zegOp(q.bel, 'Camera opnieuw verbinden'); return q; });
  function tekenSpeler() {
    zie(rg('spelerv'), G.length); vakken.forEach((q, i) => { const p = G[i]; zie(q.e, p); if (!p) return; const c = lijn(p), r = van(p); zegOp(q.n, p.naam); zegOp(q.s, !p.uid ? 'zit naast jou. Jij drukt op de knoppen.' : !c?.open || stilte(c) ? 'even geen verbinding. Komt vanzelf terug, en intussen kun jij drukken.' : p.camUit ? 'camera staat uit' : r.call?.peerConnection?.connectionState !== 'connected' ? 'camera verbindt…' : ['speelt mee op de telefoon', 'verbinding matig', 'verbinding slecht', 'verbinding heel slecht'][r.niv || 0]); zie(q.t, p.uid); zegOp(q.stil, p.stil ? 'Weer laten praten' : 'Dempen'); zegOp(q.dicht, p.dicht ? 'Camera weer tonen' : 'Camera verbergen'); });
  }

  /* ---------- de lus: regels, stream en telefoon ---------- */
  let laatstV = 0, volg = -1;
  setInterval(() => {
    spel.tik(); telMee(); if (!vuil && Date.now() - laatstV < 2500) return; const echt = vuil; vuil = false; laatstV = Date.now(); const v = spel.beeld();
    G.forEach((p, i) => zend(lijn(p), { t: 'S', v: JSON.stringify({ ...v, ik: i, geheim: spel.geheim(i), muz: spel.muziek() }) }));      // geheim() is leeg, behalve voor wie van oma mag kijken
    if (echt) { toneel.toon(v); regie.toon(); momenten(v); KLANK.muziek(v.pauze ? null : spel.muziek()); if (S.seq !== volg) { volg = S.seq; bewaar(); ls.set('oma.inst', S.inst); } maten(); }
  }, 50);
  setInterval(() => { tekenSpeler(); regie.toon(); }, 1500);

  /* ---------- verbinding met de telefoons ---------- */
  let dagboek = ls.get('oma.netlog') || [], logT; const log = (uid, wat) => { dagboek.push(`${new Date().toLocaleTimeString('nl-NL')} ${zaal.get(uid)?.naam || uid}: ${wat}`); dagboek = dagboek.slice(-400); clearTimeout(logT); logT = setTimeout(() => ls.set('oma.netlog', dagboek), 2000); };
  const st = (e, t) => zegOp(rg(e), t); let peerT;
  function start(config) {
    peer = new Peer({ ...C.broker, config });
    peer.on('open', p => { st('stNet', 'Online, spelers kunnen verbinden'); sessie.zetStand({ peer: p }).catch(e => { console.error(e); st('stNet', 'Lobby onbereikbaar. Ververs de pagina.'); }); });
    peer.on('disconnected', () => { st('stNet', 'Opnieuw verbinden…'); setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000); });
    peer.on('error', e => { console.warn('Peer:', e.type); if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) st('stNet', 'Spelserver onbereikbaar'); if (peer.destroyed) { clearTimeout(peerT); peerT = setTimeout(() => start(config), 3000); } });
    peer.on('connection', c => { conns.add(c); c.seen = Date.now(); c.on('data', m => { if (m && typeof m === 'object') try { hoor(c, m); } catch (e) { console.warn('Bericht:', e); } }); c.on('close', () => los(c)); c.on('error', () => los(c)); setTimeout(() => { if (!c.uid) { c.close(); conns.delete(c); } }, 30000); });
  }
  const vanWie = c => { const z = zetten.find(z => z.type === 'peer' && z.value === c.peer); return z && spelers.find(p => p.uid === z.uid); };
  // Een verbinding hoort bij een account als die speler (ingelogd en geaccepteerd) zelf dit adres heeft doorgegeven.
  function koppel() {
    for (const c of conns) if (!c.uid) { const p = vanWie(c); if (p) { c.uid = p.uid; if (c.wil) binnen(c); } }
    for (const c of conns) if (c.uid && !spelers.some(p => p.uid === c.uid)) { zend(c, { t: 'weg' }); zaal.delete(c.uid); if (zit(c.uid) >= 0) { ophangen(c.uid); mengen(); } setTimeout(() => c.close(), 400); }
    regie.toon(); tekenSpeler();
  }
  function binnen(c) {
    const p = spelers.find(p => p.uid === c.uid), naam = String(p?.username || 'Speler').slice(0, 20), was = zaal.get(c.uid); zaal.set(c.uid, { uid: c.uid, naam, conn: c }); if (was?.conn && was.conn !== c) was.conn.close(); log(c.uid, 'verbonden');
    const i = zit(c.uid); if (i >= 0) { const g = G[i], q = van(g); g.camUit = false; laatstV = 0; q.mk = ''; if (!(c.media && q.stream && q.call?.peerConnection?.connectionState === 'connected')) bel(g); } else zend(c, { t: 'wacht' }); regie.toon(); tekenSpeler();
  }
  function los(c) { conns.delete(c); const w = zaal.get(c.uid); if (w?.conn === c) { log(c.uid, 'weg'); w.conn = null; const p = G[zit(c.uid)]; if (p) setTimeout(() => { if (!lijn(p) && zit(p.uid) >= 0) { ophangen(p.uid); mengen(); } }, van(p).call?.peerConnection?.connectionState === 'connected' ? 9000 : 0); else zaal.delete(c.uid); } regie.toon(); tekenSpeler(); }
  const MAG = ['wijs', 'pak', 'neem', 'deal', 'geen', 'wissel', 'gezien', 'steel'];
  function hoor(c, m) {
    c.seen = Date.now(); if (m.t === 'join') { c.wil = true; c.media = !!m.media; if (c.uid) binnen(c); else koppel(); return; }
    const i = c.uid && zaal.get(c.uid)?.conn === c ? zit(c.uid) : -1; if (i < 0) return; if (m.t === 'cam') { G[i].camUit = !m.ok; if (m.ok && !m.zelfde) bel(G[i]); mengen(); return tekenSpeler(); } if (m.t === 'doe' && MAG.includes(m.a?.t)) spel.doe({ t: m.a.t, k: +m.a.k || 0, ja: !!m.a.ja }, i);      // i: regels.js kijkt of deze speler dit mag
  }
  setInterval(() => { const nu = Date.now(); for (const w of zaal.values()) { if (!w.conn) continue; const mee = zit(w.uid) >= 0; if (!mee) zend(w.conn, { t: 'hi' }); if (nu - (w.conn.seen || nu) > (mee ? 20000 : 75000)) w.conn.close(); } }, 4000);

  /* ---------- camera's: Nabil belt wie er spelen. Video 1 is Nabil, video 2 de andere speler ---------- */
  const TRAP = [[1, 1], [.6, .75], [.35, .5], [.18, .34]], schaal = ([k, h], n) => [Math.round(k * TRAP[n || 0][0]), Math.round(h * TRAP[n || 0][1])], isGroot = () => regie.stand().vorm === 'groot' || ['geheim', 'praat', 'steel'].includes(S.fase), maat = p => schaal(isGroot() ? C.spelerGroot : C.speler, van(p).niv);
  function maten() { for (const p of G) { const r = p.uid && R[p.uid], pc = r?.call?.peerConnection; if (pc?.connectionState !== 'connected') continue; const u = schaal(C.host, r.niv), k = u.join(); if (r.uk !== k) { r.uk = k; begrens(pc, u); } const m = maat(p), q = m.join(); if (r.mk !== q) { r.mk = q; zend(lijn(p), { t: 'maat', m }); } } }
  function bel(p) {
    const c0 = lijn(p), r = van(p); if (!p.uid || !c0?.open || !peer || !ac) return; r.call?.close(); const c = r.call = peer.call(c0.peer, new MediaStream([uitG(p).stream.getAudioTracks()[0], ...wil(p)]), { metadata: { maat: maat(p) } }); r.n = G.length; r.mk = r.uk = ''; r.net = null; r.belT = Date.now(); if (!c) return;
    const pc = c.peerConnection; pc.addEventListener('connectionstatechange', () => { if (r.call !== c) return; const t = pc.connectionState; if (t === 'connected') { r.uk = ''; stuurBeeld(p); maten(); tekenSpeler(); } if (t === 'failed' || t === 'disconnected') { log(p.uid, 'beeld ' + t); setTimeout(() => { if (r.call === c && R[p.uid] === r && lijn(p) && pc.connectionState !== 'connected') bel(p); }, t === 'failed' ? 800 : 6000); } });
    c.on('stream', st => { if (r.call !== c || r.stream === st) return; r.stream = st; vuil = true; mengen(); tekenSpeler(); });
  }
  /* elke 3 seconden kijken wat er kwijtraakt. Gaat het twee keer slecht, dan wordt het beeld kleiner: geluid gaat altijd voor. */
  async function meetNet(p) {
    if (!lijn(p)?.open) return; const r = van(p), pc = r.call?.peerConnection; if (pc?.connectionState === 'connected') r.losT = 0; else { r.losT ||= Date.now(); const dood = !pc || pc.connectionState === 'closed'; if (Date.now() - (r.belT || 0) > (dood ? 3500 : 12000) && (dood || Date.now() - r.losT > 5500)) { r.losT = 0; log(p.uid, 'opnieuw gebeld'); bel(p); } return; }
    let T; try { T = await pc.getStats(); } catch { return; } const n = { t: Date.now(), bin: 0, kwijt: 0, uit: 0, rtt: 0, fr: 0 }; T.forEach(x => { if (x.type === 'inbound-rtp' && x.kind === 'video') { n.bin += x.packetsReceived || 0; n.kwijt += x.packetsLost || 0; n.fr += x.framesDecoded || 0; } if (x.type === 'remote-inbound-rtp' && x.kind === 'video') n.uit = Math.max(n.uit, x.fractionLost || 0); if (x.type === 'candidate-pair' && (x.nominated || x.selected) && x.state === 'succeeded') n.rtt = Math.max(n.rtt, (x.currentRoundTripTime || 0) * 1000); });
    const o = r.net; r.net = n; if (!o || n.t - o.t > 9000 || R[p.uid] !== r) return; const bin = n.bin - o.bin, kw = Math.max(0, n.kwijt - o.kwijt), inL = bin + kw > 20 ? kw / (bin + kw) : 0, slecht = inL > .08 || n.uit > .1 || n.rtt > 650, goed = inL < .03 && n.uit < .04 && n.rtt < 400, was = r.niv || 0;
    r.sl = slecht ? (r.sl || 0) + 1 : 0; r.gd = goed ? (r.gd || 0) + 1 : 0; if (r.sl >= 2 && was < 3) { r.niv = was + 1; r.sl = r.gd = 0; } else if (r.gd >= 6 && was) { r.niv = was - 1; r.gd = 0; } if ((r.niv || 0) !== was) log(p.uid, `verbinding naar trap ${r.niv} (${Math.round(n.rtt)} ms, kwijt ${Math.round(inL * 100)}% in, ${Math.round(n.uit * 100)}% uit)`);
    if (n.fr === o.fr && !p.camUit && !p.dicht) { r.vast = (r.vast || 0) + 1; if (r.vast === 2) zend(lijn(p), { t: 'camhulp' }); if (r.vast >= 5 && Date.now() - r.belT > 15000) { r.vast = 0; log(p.uid, 'beeld staat stil, opnieuw gebeld'); bel(p); } } else r.vast = 0;
  }
  setInterval(async () => { await Promise.all(G.map(meetNet)); maten(); }, 3000);

  /* ---------- camera van Nabil: dezelfde keuze als bij de andere spellen ---------- */
  const lijst = async () => { try { for (const d of await navigator.mediaDevices.enumerateDevices()) { const s = d.kind === 'videoinput' ? rg('cam') : d.kind === 'audioinput' ? rg('mic') : null; if (s && d.deviceId && d.label && ![...s.options].some(o => o.value === d.deviceId)) s.add(new Option(d.label, d.deviceId)); } } catch { } };
  async function pakCam() {
    const o = ls.get('milli.host') || {}, md = navigator.mediaDevices; let s;
    try { s = await openCam(o.cam, o.mic); } catch (e) { if (e?.name === 'NotAllowedError') throw e; const au = { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, a = await md.getUserMedia({ audio: { ...au, ...(o.mic ? { deviceId: { exact: o.mic } } : {}) } }).catch(() => md.getUserMedia({ audio: au })); let v; for (const d of (await md.enumerateDevices()).filter(d => d.kind === 'videoinput')) { try { v = await md.getUserMedia({ video: { deviceId: { exact: d.deviceId }, width: { ideal: 960 }, height: { ideal: 540 } } }); break; } catch { } } s = new MediaStream([...(v?.getTracks() || []), ...a.getTracks()]); }
    const was = stream; stream = s; if (!s.getVideoTracks().length) zeg('Je camera is in gebruik door een ander programma. Je geluid werkt wel. Zet in Streamlabs de virtuele camera aan en kies die bij Camera.', 20000);
    await lijst(); for (const [k, t] of [['cam', s.getVideoTracks()[0]], ['mic', s.getAudioTracks()[0]]]) { const d = t?.getSettings().deviceId; if ([...rg(k).options].some(x => x.value === d)) rg(k).value = d; } zie(rg('camAan'), !s.getVideoTracks().length); micB?.disconnect(); micB = bron(s); mengen(); setTimeout(() => was?.getTracks().forEach(t => t.stop()), 300);
  }
  const camStuk = e => { zie(rg('camAan'), true); zeg(camFout(e), 20000); console.error(e); };
  rg('camAan').onclick = () => { wek(); pakCam().catch(camStuk); }; for (const k of ['cam', 'mic']) rg(k).onchange = () => { ls.set('milli.host', { ...ls.get('milli.host'), cam: rg('cam').value, mic: rg('mic').value }); pakCam().catch(camStuk); };
  rg('rapport').onclick = () => { navigator.clipboard?.writeText(dagboek.join('\n')).then(() => zeg('Rapport gekopieerd.'), () => zeg('Kopiëren lukt hier niet.')); };

  /* ---------- de knoppen in een los venster (regie.html) ---------- */
  let venster = null; const terug = () => { if (Rg.ownerDocument !== document) document.body.append(Rg); Rg.hidden = true; venster = null; zie(el('openRegie'), true); };
  window.omaRegie = w => { if (venster && venster !== w && !venster.closed) return; venster = w; w.document.body.append(Rg); Rg.hidden = false; zie(el('openRegie'), false); w.addEventListener('keydown', regie.toets); w.addEventListener('pointerdown', wek); w.addEventListener('pagehide', () => { if (venster === w) terug(); }); };
  setInterval(() => { if (venster?.closed) terug(); }, 1000);
  function openRegie() { if (venster && !venster.closed) return venster.focus(); const p = ls.get('oma.venster') || {}, b = p.w > 300 ? p.w : Math.min(1000, screen.availWidth), h = p.h > 300 ? p.h : Math.min(860, screen.availHeight - 60); let w = null; try { w = window.open('regie.html', 'oma-regie', `popup,width=${b},height=${h},left=${p.x ?? (screen.availLeft || 0) + 20},top=${p.y ?? (screen.availTop || 0) + 20}`); } catch { } if (!w) { zie(el('openRegie'), true); zegOp(el('openRegie'), 'Pop-ups staan uit. Sta ze toe en klik hier'); } }
  el('openRegie').onclick = e => { e.currentTarget.blur(); openRegie(); }; el('volS').onclick = e => { e.currentTarget.blur(); if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => { }); };
  let muisT; addEventListener('mousemove', () => { document.body.classList.add('muis'); clearTimeout(muisT); muisT = setTimeout(() => document.body.classList.remove('muis'), 3000); }); addEventListener('pointerdown', wek);

  /* ---------- openen ---------- */
  const toon = w => { for (const x of ['laden', 'ipKeus', 'klaarK']) el(x).hidden = x !== w; };
  window.oma = { spel, toneel, regie, zaal, get G() { return G; }, get R() { return R; } };
  await new Promise(ok => { toon('klaarK'); el('kOpen').focus(); el('klaarK').onsubmit = e => { e.preventDefault(); wek(); openRegie(); ok(); }; });
  toon('laden'); KLANK.laad(); toneel.zetStand({ vorm: 'scene', host: 'gewoon', namen: true });
  const inst = await sessie.leesInstelling('turn').catch(() => null), turns = inst?.lijst || (inst?.tn && inst.tu ? [{ naam: 'Metered', krap: true, tn: inst.tn, tw: inst.tw, tu: inst.tu }] : []);
  if (!turns.length && !ls.get('milli.zonderIp')) { toon('ipKeus'); await new Promise(ok => { el('ipZo').onclick = () => { ls.set('milli.zonderIp', true); wek(); ok(); }; }); }
  el('open').hidden = true; el('studio').hidden = false; await toneel.laad().catch(e => { console.error(e); zeg('Het 3D-beeld laadt niet op deze computer. Het spel zelf werkt wel.', 20000); }); tekenSpeler(); vuil = true; if (S.pauze) zeg('Het potje staat op pauze. Klik op Verder spelen als iedereen er weer is.', 30000);
  sessie.spelers(l => { spelers = l; koppel(); }); sessie.zetten(l => { zetten = l; koppel(); }); pakCam().catch(camStuk);
  // Tussenserver die Nabils IP-adres verbergt: dezelfde instellingen als Wie wil een Millie
  const ijs = t => ({ iceServers: [{ urls: t.tu.split(' '), username: t.tn, credential: t.tw }], iceTransportPolicy: 'relay' });
  async function relayOk(config) { let ok = false, pc; try { pc = new RTCPeerConnection(config); pc.createDataChannel('t'); await new Promise(async r => { setTimeout(r, 10000); pc.onicecandidate = e => { if (e.candidate?.candidate.includes('typ relay')) { ok = true; r(); } }; await pc.setLocalDescription(await pc.createOffer()); }); } catch (e) { console.error(e); } pc?.close(); return ok; }
  let turn = null; if (turns.length) { const ok = await Promise.all(turns.map(t => relayOk(ijs(t)))), w = turns.filter((t, i) => ok[i]); turn = w.find(t => !t.krap) || w[0] || null; }
  st('stIp', !turns.length ? 'Je IP-adres is niet verborgen' : turn ? 'IP-adres verborgen via ' + turn.naam : 'Tussenserver onbereikbaar. Check in Wie wil een Millie bij Verbinding instellen.');
  start(turn || turns[0] ? ijs(turn || turns[0]) : { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] });
  addEventListener('beforeunload', e => { if (bezig()) e.preventDefault(); });
}
