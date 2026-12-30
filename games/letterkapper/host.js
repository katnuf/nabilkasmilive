// DE KANT VAN NABIL: de regels, het streambeeld, de plekken en alle camera's en microfoons. Alles loopt via zijn computer: spelers krijgen nooit elkaars IP-adres.
// Het spel loopt vanzelf door. Lege plekken speelt de computer, en valt een speler weg, dan neemt de computer het over tot hij terug is.
// Een telefoon krijgt alleen de stand (beeld() uit regels.js) en tekent het spel zelf. De verbinding werkt zoals in Piratenruzie.
import { maakSpel, maakBot } from './regels.js?v=43';
import { maakToneel, maak } from './toneel.js?v=43';
import { maakRegie } from './regie.js?v=43';
import { maakPop } from './poppen.js?v=43';
import * as KLANK from './klank.js?v=43';
import { kast, COMPUTER, openCam, camFout, begrens, speel } from './gedeeld.js?v=43';
export default async function (sessie) {
  const C = KAPPER, sid = sessie.sid, ss = kast('sessionStorage'), ls = kast('localStorage'), SK = 'kapper.potje.' + sid, el = id => document.getElementById(id), Rg = el('regie'), rg = id => Rg.querySelector('#' + id), zegOp = (e, t) => { if (e.textContent !== t) e.textContent = t; }, zie = (e, a) => { if (e.hidden === !!a) e.hidden = !a; };
  /* ---------- het spel en de plekken ---------- */
  const oud = ss.get(SK); let vuil = true; const spel = maakSpel({ wijzig: () => { vuil = true; }, gehad: ls.get('letterkapper-gehad') || [], bewaar: l => ls.set('letterkapper-gehad', l), herstel: oud?.stand }), S = spel.S, bot = maakBot(spel), G = { stoel: oud?.stoel || [null, null, null, null] };
  if (!oud) { const o = ls.get('kapper.inst'); if (o) { Object.assign(S.inst, o.inst); S.team = o.team || S.team; } } S.host = 'Nabil'; if (oud) S.pauze = S.fase !== 'lobby' && S.fase !== 'einde';
  const R = {}, conns = new Set(); let peer = null, spelers = [], zetten = [], wacht = [], stream = null, ikStil = false; const inZaal = () => ['lobby', 'einde'].includes(S.fase);
  const lijn = p => R[p.uid]?.conn, zend = (c, m) => { if (c?.open) c.send(m); }, stoelVan = uid => G.stoel.findIndex(p => p?.uid === uid), bewaar = () => ss.set(SK, { stoel: G.stoel, stand: spel.stand() });
  const stilte = p => Date.now() - (lijn(p)?.seen || 0) > 11000;      // een telefoon zegt elke 4 tellen hoi
  function werk() { const n = G.stoel.map((p, i) => p?.naam || COMPUTER[i]), b = G.stoel.map(p => !p || (lijn(p)?.open ? stilte(p) : Date.now() - (R[p.uid]?.wegT || 0) > 9000)); if (n.join('|') !== S.spelers.join('|') || b.join() !== S.inst.bot.join()) { S.spelers = n; S.inst.bot = b; vuil = true; } }

  /* ---------- het streambeeld ---------- */
  const toneel = maakToneel(el('box'), { cam: id => { const v = maak('video'); v.autoplay = v.playsInline = true; v.muted = id === 'h'; return [maakPop(id).e, v]; } }), vid = i => toneel.cams[i === 'h' ? 'h' : 'p' + i].querySelector('video');
  const levend = i => { const p = G.stoel[i]; return p && !p.dicht && !p.camUit ? R[p.uid]?.stream || null : null; }, alleenBeeld = new WeakMap(), beeldVan = s => { if (!s?.getVideoTracks().length) return null; let b = alleenBeeld.get(s); if (!b || b.getVideoTracks()[0] !== s.getVideoTracks()[0]) { b = new MediaStream(s.getVideoTracks()); alleenBeeld.set(s, b); } return b; };
  const aan = (id, ja) => { toneel.cams[id].classList.toggle('beeld', ja); toneel.cams[id].classList.toggle('zonder', !ja); };
  function cams() { speel(vid('h'), beeldVan(stream)); aan('h', !!beeldVan(stream)); for (let i = 0; i < 4; i++) { const p = G.stoel[i], s = levend(i) || (p && R[p.uid]?.stream && !p.stil ? R[p.uid].stream : null); speel(vid(i), s); vid(i).muted = !p || !!p.stil; aan('p' + i, !!levend(i)?.getVideoTracks().length); } }

  /* ---------- geluid mengen: iedere speler hoort Nabil en de drie anderen ---------- */
  let ac = null, micB = null; const wek = () => { KLANK.wek(); try { ac ||= new AudioContext(); ac.resume(); } catch { } }, bron = s => { const t = s?.getAudioTracks()[0]; return t && ac ? ac.createMediaStreamSource(new MediaStream([t])) : null; };
  function mengen() {
    if (ac) { for (const r of Object.values(R)) { if (r.van !== r.stream) { r.bron?.disconnect(); r.bron = bron(r.stream); r.van = r.stream; } else r.bron?.disconnect(); } micB?.disconnect(); G.stoel.forEach(p => { const r = p && R[p.uid]; if (!r?.uitg) return; if (!ikStil) micB?.connect(r.uitg); G.stoel.forEach(q => { const b = q && q !== p && !q.stil && R[q.uid]?.bron; if (b) b.connect(r.uitg); }); }); }
    cams();
  }

  /* ---------- de knoppen van Nabil ---------- */
  let zegT; const zeg = (t, duur = 9000) => { zegOp(rg('rZeg'), t); zie(rg('rZeg'), !!t); clearTimeout(zegT); if (t) zegT = setTimeout(() => zeg(''), duur); };
  const regie = maakRegie(Rg, { spel, toneel, bewaar: () => ls.set('kapper.inst', { inst: { sec: S.inst.sec, woorden: S.inst.woorden, zelf: S.inst.zelf, intro: S.inst.intro }, team: S.team }) });
  const knop = (r, t, f) => { const b = maak('button', 'klein', t); b.type = 'button'; b.onclick = f; r.append(b); return b; };
  const stoelen = [0, 1, 2, 3].map(i => { const e = maak('div', 't' + (i >> 1)), p = maak('p'), n = maak('b'), s = maak('small'), r = maak('div'), doe = f => () => { if (G.stoel[i]) f(G.stoel[i]); }; p.append(n, s); e.append(p, r); rg('stoelen').append(e); return { e, n, s, r, wissel: knop(r, 'Ander team', () => ruil(i)), stil: knop(r, 'Dempen', doe(p => { p.stil = !p.stil; na_(); })), dicht: knop(r, 'Camera verbergen', doe(p => { p.dicht = !p.dicht; na_(); })), weg: knop(r, 'Eruit', doe(() => eruit(i))) }; });
  function teken() {
    werk(); stoelen.forEach((q, i) => { const p = G.stoel[i], r = p && R[p.uid]; zegOp(q.n, p?.naam || 'Vrije plek'); zegOp(q.s, !p ? `computer (${COMPUTER[i]})` : !r?.conn || stilte(p) ? 'even weg, de computer speelt' : p.camUit ? 'camera uit' : r.niv ? ['', 'verbinding matig', 'verbinding slecht', 'verbinding heel slecht'][r.niv] : 'speelt mee'); zie(q.r, !!p); q.wissel.disabled = !inZaal(); if (p) { zegOp(q.stil, p.stil ? 'Weer laten praten' : 'Dempen'); zegOp(q.dicht, p.dicht ? 'Camera weer tonen' : 'Camera verbergen'); } });
    const vrij = G.stoel.some(p => !p); zie(rg('wachtV'), wacht.length); rg('wacht').replaceChildren(...wacht.map(w => { const e = maak('div'), r = maak('div'); e.append(maak('b', '', w.naam), r); knop(r, vrij ? 'Laat meespelen' : 'Alle plekken zijn bezet', () => { zitten(w); }).disabled = !vrij; return e; }));
  }
  rg('ikStil').onclick = () => { ikStil = !ikStil; rg('ikStil').setAttribute('aria-pressed', ikStil); zegOp(rg('ikStil'), ikStil ? 'Mijn microfoon weer aan' : 'Mijzelf dempen'); mengen(); };
  function zitten(w) { const i = [0, 2, 1, 3].find(k => !G.stoel[k]); if (i === undefined) return false; wacht = wacht.filter(x => x !== w); G.stoel[i] = { uid: w.uid, naam: w.naam }; R[w.uid] = { ...R[w.uid], conn: w.conn }; na_(); bel(w.uid); return true; }
  function eruit(i) { const p = G.stoel[i], r = R[p.uid]; G.stoel[i] = null; delete R[p.uid]; r?.call?.close(); r?.bron?.disconnect(); if (r?.conn?.open) { zend(r.conn, { t: 'wacht' }); if (spelers.some(q => q.uid === p.uid)) wacht.push({ uid: p.uid, naam: p.naam, conn: r.conn }); } na_(); }
  function ruil(i) { const t = i < 2 ? 2 : 0, j = [t, t + 1].find(k => !G.stoel[k]) ?? t + i % 2; [G.stoel[i], G.stoel[j]] = [G.stoel[j], G.stoel[i]]; na_(); }
  const na_ = () => { teken(); mengen(); bewaar(); vuil = true; };

  /* ---------- de lus: regels, stream en telefoons ---------- */
  let laatstS = 0, volg = -1; const stand = () => ({ ...spel.beeld(), stoel: G.stoel.map(p => !p ? 'bot' : lijn(p)?.open && !stilte(p) ? 'mens' : 'weg'), muz: spel.muziek(), uit: [0, 1, 2, 3].filter(i => !levend(i)) });
  const naar = (i, v) => zend(lijn(G.stoel[i]), { t: 'S', ik: i, v: JSON.stringify(v) });
  setInterval(() => {
    spel.tik(); bot(); if (vuil || Date.now() - laatstS > 2500) { vuil = false; laatstS = Date.now(); const v = stand(); toneel.toon(v); regie.toon(); KLANK.muziek(v.muz); G.stoel.forEach((p, i) => { if (p) naar(i, v); }); if (S.stap !== volg) { volg = S.stap; bewaar(); teken(); } } else if (['raad', 'lade'].includes(S.fase)) toneel.toon(stand()); if (mozSpoor) beeldMaat();
  }, 50);
  setInterval(() => { teken(); }, 1500);

  /* ---------- verbinding met de telefoons ---------- */
  let dagboek = ls.get('kapper.netlog') || [], logT; const log = (uid, wat) => { dagboek.push(`${new Date().toLocaleTimeString('nl-NL')} ${G.stoel.find(p => p?.uid === uid)?.naam || uid}: ${wat}`); dagboek = dagboek.slice(-400); clearTimeout(logT); logT = setTimeout(() => ls.set('kapper.netlog', dagboek), 2000); };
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
    for (const c of conns) if (c.uid && !spelers.some(p => p.uid === c.uid)) { zend(c, { t: 'weg' }); const i = stoelVan(c.uid); if (i >= 0) { G.stoel[i] = null; R[c.uid]?.call?.close(); delete R[c.uid]; } wacht = wacht.filter(x => x.uid !== c.uid); setTimeout(() => c.close(), 400); vuil = true; }
    teken();
  }
  function binnen(c) {
    const p = spelers.find(p => p.uid === c.uid), naam = String(p?.username || 'Speler').slice(0, 14), i = stoelVan(c.uid);
    if (i >= 0) { const r = R[c.uid] ||= {}; if (r.conn && r.conn !== c) { const o = r.conn; r.conn = null; o.close(); } r.conn = c; r.mk = null; G.stoel[i].camUit = false; zend(c, moz.stand()); log(c.uid, 'verbonden'); if (!(c.media && r.stream && r.call?.peerConnection?.connectionState === 'connected')) bel(c.uid); return na_(); }
    const al = wacht.find(x => x.uid === c.uid); if (al) { if (al.conn !== c) { const o = al.conn; al.conn = c; o.close(); } } else { const w = { conn: c, uid: c.uid, naam }; wacht.push(w); if (inZaal() && zitten(w)) { KLANK.snd('ting'); return; } } zend(c, { t: 'wacht' }); teken();
  }
  function los(c) { conns.delete(c); wacht = wacht.filter(x => x.conn !== c); const r = R[c.uid]; if (r?.conn === c) { log(c.uid, 'weg'); r.conn = null; r.wegT = Date.now(); setTimeout(() => { if (!r.conn) { r.stream = null; mengen(); teken(); } }, r.call?.peerConnection?.connectionState === 'connected' ? 9000 : 0); } vuil = true; mengen(); teken(); }
  function hoor(c, m) {
    c.seen = Date.now(); if (m.t === 'join') { c.wil = true; c.media = !!m.media; if (c.uid) binnen(c); else koppel(); return; }
    const i = c.uid ? stoelVan(c.uid) : -1; if (i < 0 || R[c.uid]?.conn !== c) return; if (m.t === 'cam') { G.stoel[i].camUit = !m.ok; if (m.ok && !m.zelfde) bel(c.uid); mengen(); vuil = true; return teken(); } if (m.t === 'doe') spel.zet(i, m.a);
  }
  setInterval(() => { const nu = Date.now(); for (const x of wacht) { zend(x.conn, { t: 'hi' }); if (nu - (x.conn.seen || nu) > 75000) x.conn.close(); } for (const p of G.stoel) { const c = p && lijn(p); if (c && nu - (c.seen || nu) > 20000) c.close(); } }, 4000);

  /* ---------- beeld naar de telefoons: alle camera's in één beeld (mozaiek.js) ---------- */
  let mozSpoor = null; const moz = maakMozaiek(() => ({ ids: [...(stream?.getVideoTracks().length ? [0] : []), ...[1, 2, 3, 4].filter(n => levend(n - 1))], groot: [], rustig: false, video: n => vid(n ? n - 1 : 'h') }), () => G.stoel.forEach(p => p && zend(lijn(p), moz.stand())));
  const TRAP = [[1, 1], [.6, .75], [.35, .5], [.18, .34]], schaal = ([k, h], n) => [Math.round(k * TRAP[n || 0][0]), Math.round(h * TRAP[n || 0][1])], isGroot = () => toneel.st.vorm === 'groot' || ['afval', 'lade', 'einde'].includes(S.fase) || S.soort === 'finale';
  function maten() { for (const p of G.stoel) { const r = p && R[p.uid], pc = r?.call?.peerConnection; if (pc?.connectionState !== 'connected') continue; const m = [schaal(C.terug, r.niv)], k = m.join(); if (r.uk !== k) { r.uk = k; begrens(pc, m); } } }
  const maat = r => schaal(isGroot() ? C.groot : C.beeld, r?.niv); function beeldMaat() { for (const p of G.stoel) { const r = p && R[p.uid]; if (!r?.conn?.open) continue; const m = maat(r), k = m.join(); if (r.mk !== k) { r.mk = k; zend(r.conn, { t: 'maat', m }); } } }
  function bel(uid) {
    const r = R[uid]; if (!r?.conn || !peer || !ac) return; r.call?.close(); r.uitg ||= ac.createMediaStreamDestination(); mozSpoor = moz.spoor();
    const c = r.call = peer.call(r.conn.peer, new MediaStream([r.uitg.stream.getAudioTracks()[0], mozSpoor]), { metadata: { maat: maat(r) } }); r.mk = null; r.uk = ''; r.net = null; r.belT = Date.now(); if (!c) return;
    const pc = c.peerConnection; pc.addEventListener('connectionstatechange', () => { if (r.call !== c) return; const t = pc.connectionState; if (t === 'connected') { r.uk = ''; maten(); } if (t === 'failed' || t === 'disconnected') { log(uid, 'beeld ' + t); setTimeout(() => { if (r.call === c && r.conn && pc.connectionState !== 'connected') bel(uid); }, t === 'failed' ? 800 : 6000); } });
    c.on('stream', s => { if (r.call !== c || r.stream === s) return; r.stream = s; vuil = true; mengen(); teken(); }); mengen();
  }
  /* elke 3 seconden kijken wat er kwijtraakt. Gaat het twee keer slecht, dan wordt het beeld kleiner: geluid gaat altijd voor. */
  async function meetNet(p) {
    const r = R[p.uid], pc = r?.call?.peerConnection; if (!r?.conn?.open) return; if (pc?.connectionState === 'connected') r.losT = 0; else { r.losT ||= Date.now(); const dood = !pc || pc.connectionState === 'closed'; if (Date.now() - (r.belT || 0) > (dood ? 3500 : 12000) && (dood || Date.now() - r.losT > 5500)) { r.losT = 0; log(p.uid, 'opnieuw gebeld'); bel(p.uid); } return; }
    let T; try { T = await pc.getStats(); } catch { return; } const n = { t: Date.now(), bin: 0, kwijt: 0, uit: 0, rtt: 0, fr: 0 }; T.forEach(x => { if (x.type === 'inbound-rtp' && x.kind === 'video') { n.bin += x.packetsReceived || 0; n.kwijt += x.packetsLost || 0; n.fr = x.framesDecoded || 0; } if (x.type === 'remote-inbound-rtp' && x.kind === 'video') n.uit = Math.max(n.uit, x.fractionLost || 0); if (x.type === 'candidate-pair' && (x.nominated || x.selected) && x.state === 'succeeded') n.rtt = Math.max(n.rtt, (x.currentRoundTripTime || 0) * 1000); });
    const o = r.net; r.net = n; if (!o || n.t - o.t > 9000) return; const bin = n.bin - o.bin, kw = Math.max(0, n.kwijt - o.kwijt), inL = bin + kw > 20 ? kw / (bin + kw) : 0, slecht = inL > .08 || n.uit > .1 || n.rtt > 650, goed = inL < .03 && n.uit < .04 && n.rtt < 400, was = r.niv || 0;
    r.sl = slecht ? (r.sl || 0) + 1 : 0; r.gd = goed ? (r.gd || 0) + 1 : 0; if (r.sl >= 2 && was < 3) { r.niv = was + 1; r.sl = r.gd = 0; } else if (r.gd >= 6 && was) { r.niv = was - 1; r.gd = 0; } if ((r.niv || 0) !== was) { log(p.uid, `verbinding naar trap ${r.niv} (${Math.round(n.rtt)} ms, kwijt ${Math.round(inL * 100)}% in, ${Math.round(n.uit * 100)}% uit)`); teken(); }
    if (n.fr === o.fr && !p.camUit && !p.dicht) { r.vast = (r.vast || 0) + 1; if (r.vast === 2) zend(r.conn, { t: 'camhulp' }); if (r.vast >= 5 && Date.now() - r.belT > 15000) { r.vast = 0; log(p.uid, 'beeld staat stil, opnieuw gebeld'); bel(p.uid); } } else r.vast = 0;
  }
  setInterval(async () => { await Promise.all(G.stoel.filter(Boolean).map(meetNet)); maten(); }, 3000);

  /* ---------- camera van Nabil: dezelfde keuze als bij de andere spellen ---------- */
  const lijst = async () => { try { for (const d of await navigator.mediaDevices.enumerateDevices()) { const s = d.kind === 'videoinput' ? rg('cam') : d.kind === 'audioinput' ? rg('mic') : null; if (s && d.deviceId && d.label && ![...s.options].some(o => o.value === d.deviceId)) s.add(new Option(d.label, d.deviceId)); } } catch { } };
  async function pakCam() {
    const o = ls.get('milli.host') || {}, md = navigator.mediaDevices; let s;
    try { s = await openCam(o.cam, o.mic); } catch (e) { if (e?.name === 'NotAllowedError') throw e; const au = { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, a = await md.getUserMedia({ audio: { ...au, ...(o.mic ? { deviceId: { exact: o.mic } } : {}) } }).catch(() => md.getUserMedia({ audio: au })); let v; for (const d of (await md.enumerateDevices()).filter(d => d.kind === 'videoinput')) { try { v = await md.getUserMedia({ video: { deviceId: { exact: d.deviceId }, width: { ideal: 960 }, height: { ideal: 540 } } }); break; } catch { } } s = new MediaStream([...(v?.getTracks() || []), ...a.getTracks()]); }
    const was = stream; stream = s; if (!s.getVideoTracks().length) zeg('Je camera is in gebruik door een ander programma. Je geluid werkt wel. Zet in Streamlabs de virtuele camera aan en kies die bij Camera.', 20000);
    await lijst(); for (const [k, t] of [['cam', s.getVideoTracks()[0]], ['mic', s.getAudioTracks()[0]]]) { const d = t?.getSettings().deviceId; if ([...rg(k).options].some(x => x.value === d)) rg(k).value = d; } zie(rg('camAan'), !s.getVideoTracks().length); micB?.disconnect(); micB = bron(s); was?.getTracks().forEach(t => t.stop()); mengen();
  }
  const camStuk = e => { zie(rg('camAan'), true); zeg(camFout(e), 20000); console.error(e); };
  rg('camAan').onclick = () => { wek(); pakCam().catch(camStuk); }; for (const k of ['cam', 'mic']) rg(k).onchange = () => { ls.set('milli.host', { ...ls.get('milli.host'), cam: rg('cam').value, mic: rg('mic').value }); pakCam().catch(camStuk); };
  rg('rapport').onclick = () => { navigator.clipboard?.writeText(dagboek.join('\n')).then(() => zeg('Rapport gekopieerd.'), () => zeg('Kopiëren lukt hier niet.')); };

  /* ---------- de knoppen in een los venster (regie.html) ---------- */
  let venster = null; const terug = () => { if (Rg.ownerDocument !== document) document.body.append(Rg); Rg.hidden = true; venster = null; zie(el('openRegie'), true); };
  window.kapperRegie = w => { if (venster && venster !== w && !venster.closed) return; venster = w; w.document.body.append(Rg); Rg.hidden = false; zie(el('openRegie'), false); w.addEventListener('keydown', toets); w.addEventListener('pointerdown', wek); w.addEventListener('pagehide', () => { if (venster === w) terug(); }); };
  setInterval(() => { if (venster?.closed) terug(); }, 1000);
  function openRegie() { if (venster && !venster.closed) return venster.focus(); const p = ls.get('kapper.venster') || {}, b = p.w > 300 ? p.w : Math.min(1000, screen.availWidth), h = p.h > 300 ? p.h : Math.min(860, screen.availHeight - 60); let w = null; try { w = window.open('regie.html', 'kapper-regie', `popup,width=${b},height=${h},left=${p.x ?? (screen.availLeft || 0) + 20},top=${p.y ?? (screen.availTop || 0) + 20}`); } catch { } if (!w) { zie(el('openRegie'), true); zegOp(el('openRegie'), 'Pop-ups staan uit. Sta ze toe en klik hier'); } }
  el('openRegie').onclick = e => { e.currentTarget.blur(); openRegie(); }; el('volS').onclick = e => { e.currentTarget.blur(); if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => { }); };
  let muisT; addEventListener('mousemove', () => { document.body.classList.add('muis'); clearTimeout(muisT); muisT = setTimeout(() => document.body.classList.remove('muis'), 3000); });
  const toets = e => { const a = e.target.ownerDocument?.activeElement; if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(a?.tagName)) return; wek(); if (e.code === 'Space') { e.preventDefault(); a?.blur?.(); rg('gouden').click(); } if (e.code === 'KeyP') rg('pauzeK').click(); if (e.code === 'KeyJ') rg('ikStil').click(); }; addEventListener('keydown', toets); addEventListener('pointerdown', wek);

  /* ---------- openen ---------- */
  const toon = w => { for (const x of ['laden', 'ipKeus', 'klaarK']) el(x).hidden = x !== w; };
  window.letterkapper = { spel, toneel, G, R, regie, get wacht() { return wacht; }, moz };
  await new Promise(ok => { toon('klaarK'); el('kOpen').focus(); el('klaarK').onsubmit = e => { e.preventDefault(); wek(); openRegie(); ok(); }; });
  toon('laden'); KLANK.laad(); await toneel.laad().catch(e => console.error(e));
  const inst = await sessie.leesInstelling('turn').catch(() => null), turns = inst?.lijst || (inst?.tn && inst.tu ? [{ naam: 'Metered', krap: true, tn: inst.tn, tw: inst.tw, tu: inst.tu }] : []);
  if (!turns.length && !ls.get('milli.zonderIp')) { toon('ipKeus'); await new Promise(ok => { el('ipZo').onclick = () => { ls.set('milli.zonderIp', true); wek(); ok(); }; }); }
  el('open').hidden = true; el('studio').hidden = false; teken(); vuil = true; if (S.pauze) zeg('Het potje staat op pauze. Klik op Verder spelen als iedereen er weer is.', 30000);
  sessie.spelers(l => { spelers = l; koppel(); }); sessie.zetten(l => { zetten = l; koppel(); }); pakCam().catch(camStuk);
  // Tussenserver die Nabils IP-adres verbergt: dezelfde instellingen als Wie wil een Millie
  const ijs = t => ({ iceServers: [{ urls: t.tu.split(' '), username: t.tn, credential: t.tw }], iceTransportPolicy: 'relay' });
  async function relayOk(config) { let ok = false, pc; try { pc = new RTCPeerConnection(config); pc.createDataChannel('t'); await new Promise(async r => { setTimeout(r, 10000); pc.onicecandidate = e => { if (e.candidate?.candidate.includes('typ relay')) { ok = true; r(); } }; await pc.setLocalDescription(await pc.createOffer()); }); } catch (e) { console.error(e); } pc?.close(); return ok; }
  let turn = null; if (turns.length) { const ok = await Promise.all(turns.map(t => relayOk(ijs(t)))), w = turns.filter((t, i) => ok[i]); turn = w.find(t => !t.krap) || w[0] || null; }
  st('stIp', !turns.length ? 'Je IP-adres is niet verborgen' : turn ? 'IP-adres verborgen via ' + turn.naam : 'Tussenserver onbereikbaar. Check in Wie wil een Millie bij Verbinding instellen.');
  start(turn || turns[0] ? ijs(turn || turns[0]) : { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] });
  addEventListener('beforeunload', e => { if (!inZaal()) e.preventDefault(); });
}
