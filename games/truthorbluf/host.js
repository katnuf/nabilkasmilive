// DE KANT VAN NABIL: de regels, het streambeeld, wie er meedoet en alle camera's en microfoons. Alles loopt via zijn computer: spelers krijgen nooit elkaars IP-adres.
// Een telefoon krijgt alleen de stand (beeld() uit regels.js) en tekent het spel zelf. Wat er in een koffer zit gaat alleen naar de speler die mag kijken (geheim).
// De verbinding werkt zoals in De Letterkapper en Piratenruzie.
import { maakSpel, MATEN } from './regels.js?v=1';
import { maakToneel, muziekVoor } from './toneel.js?v=1';
import { maakRegie } from './regie.js?v=1';
import { maakBot } from './bots.js?v=1';
import * as KLANK from './klank.js?v=1';
import { maak, zie, zegOp, kast, openCam, camFout, begrens, speel } from './gedeeld.js?v=1';
const BOT = ['Kuif', 'Lok', 'Krul', 'Pluk', 'Bles', 'Toef', 'Plag', 'Kwast', 'Vlok', 'Donsje', 'Stoppel', 'Borstel', 'Kam', 'Piek', 'Wapper', 'Haarbal'];
export default async function (sessie) {
  const C = TOB, sid = sessie.sid, ss = kast('sessionStorage'), ls = kast('localStorage'), SK = 'truthorbluf.' + sid, el = id => document.getElementById(id), Rg = el('regie');
  /* ---------- het spel en de spelers ---------- */
  const oud = ss.get(SK); let vuil = true; const spel = maakSpel({ wijzig: () => { vuil = true; }, herstel: oud?.stand }), S = spel.S, G = { leden: oud?.leden || [], bots: oud?.bots || 0 };   // leden: iedereen die binnen is. mee = doet mee aan het toernooi
  if (!oud) { const o = ls.get('truthorbluf.inst'); if (o) Object.assign(S.inst, o); } else S.pauze = ['lobby', 'winnaar'].includes(S.fase) ? 0 : Date.now();
  const R = {}, conns = new Set(); let peer = null, spelers = [], zetten = [], stream = null, ikStil = false, hostb = ls.get('truthorbluf.hostb') ?? true, allen = false;
  const inZaal = () => ['lobby', 'winnaar'].includes(S.fase), lijn = p => R[p?.uid]?.conn, zend = (c, m) => { if (c?.open) c.send(m); }, lidVan = uid => G.leden.find(p => p.uid === uid), bewaar = () => ss.set(SK, { leden: G.leden.map(({ uid, naam, mee, stil, dicht }) => ({ uid, naam, mee, stil, dicht })), bots: G.bots, stand: spel.stand() });
  const stilte = p => Date.now() - (lijn(p)?.seen || 0) > 11000, zaal = () => [...G.leden.filter(p => p.mee).map(p => ({ id: p.uid, naam: p.naam })), ...Array.from({ length: G.bots }, (_, i) => ({ id: 'bot' + i, naam: BOT[i] }))].slice(0, 16);
  const lijst = () => S.fase === 'lobby' ? zaal() : S.spelers, lidOp = i => lidVan(lijst()[i]?.id), plek = uid => { const i = lijst().findIndex(p => p.id === uid); return i < 0 ? null : i; };
  const bot = maakBot(spel, i => !lidOp(i));

  /* ---------- het streambeeld ---------- */
  const vids = {}, toneel = maakToneel(el('box'), { vorm: 'lig', host: true, cam: id => { const v = maak('video'); v.autoplay = v.playsInline = true; v.muted = true; vids[id] = v; return v; } });
  const inDuel = () => { const v = S.rondes[S.r]?.[S.d]; return v && !['lobby', 'intro', 'spelers', 'schema', 'winnaar'].includes(S.fase) ? [v.a, v.b] : null; }, hoorbaar = i => { const p = lidOp(i); if (!p || p.stil) return false; const d = inDuel(); return allen || !d || d.includes(i); };
  const levend = i => { const p = lidOp(i); return p && !p.dicht && !p.camUit ? R[p.uid]?.stream || null : null; }, alleenBeeld = new WeakMap(), beeldVan = s => { if (!s?.getVideoTracks().length) return null; let b = alleenBeeld.get(s); if (!b || b.getVideoTracks()[0] !== s.getVideoTracks()[0]) { b = new MediaStream(s.getVideoTracks()); alleenBeeld.set(s, b); } return b; };
  // Het geluid van een speler loopt los van zijn plek in beeld: ook wie even niet te zien is, moet te horen kunnen zijn.
  function cams() { for (const [id, e] of Object.entries(toneel.cams)) { const s = id === 'h' ? beeldVan(stream) : beeldVan(levend(+id)); speel(vids[id], s); e.classList.toggle('beeld', !!s); } for (const r of Object.values(R)) if (r.oor) speel(r.oor, r.stream ? r.stream : null); }

  /* ---------- geluid mengen: iedere speler hoort Nabil en wie er mag praten ---------- */
  let ac = null, micB = null, oren = null, mengS = ''; const wek = () => { KLANK.wek(); try { ac ||= new AudioContext(); ac.resume(); oren ||= ac.createGain(); oren.connect(ac.destination); } catch { } }, bron = s => { const t = s?.getAudioTracks()[0]; return t && ac ? ac.createMediaStreamSource(new MediaStream([t])) : null; };
  function mengen() {
    if (ac) {
      for (const [uid, r] of Object.entries(R)) { if (r.van !== r.stream) { r.bron?.disconnect(); r.bron = bron(r.stream); r.van = r.stream; if (r.stream) { r.oor ||= Object.assign(new Audio(), { muted: true }); r.oor.srcObject = r.stream; r.oor.play().catch(() => { }); } } else r.bron?.disconnect(); }   // Chrome geeft pas geluid door als er ook een (gedempte) speler aan hangt
      micB?.disconnect(); const praat = lijst().map((p, i) => i).filter(hoorbaar).map(i => lijst()[i].id); if (S.fase === 'lobby') for (const p of G.leden) if (!p.stil && !praat.includes(p.uid)) praat.push(p.uid);
      for (const uid of praat) R[uid]?.bron?.connect(oren);
      for (const p of G.leden) { const r = R[p.uid]; if (!r?.uitg) continue; if (!ikStil) micB?.connect(r.uitg); for (const uid of praat) if (uid !== p.uid) R[uid]?.bron?.connect(r.uitg); }
    }
    cams();
  }
  const mengKijk = () => { const s = [S.fase === 'lobby', inDuel(), allen, ikStil, lijst().map(p => p.id)].join('|'); if (s !== mengS) { mengS = s; mengen(); } };

  /* ---------- de knoppen van Nabil ---------- */
  let zegT; const regie = maakRegie(Rg, { spel, start: begin, verbinding: true, bewaar: () => ls.set('truthorbluf.inst', S.inst) }), rg = regie.$, zeg = (t, duur = 9000) => { regie.zeg(t); clearTimeout(zegT); if (t) zegT = setTimeout(() => regie.zeg(''), duur); };
  function begin() { const z = zaal(); if (!MATEN.includes(z.length)) return zeg(`Er doen ${z.length} spelers mee. Dat moeten er 2, 4, 8 of 16 zijn.`); zeg(''); spel.begin(z); bewaar(); mengen(); }
  const knop = (r, t, f) => { const b = maak('button', 'kl', t); b.type = 'button'; b.onclick = f; r.append(b); return b; }, rijen = new Map(); let spelKs = null;
  function rij(p) {
    if (rijen.has(p.uid)) return rijen.get(p.uid); const e = maak('div'), t = maak('p'), n = maak('b'), s = maak('small'), r = maak('div', 'tegels'); t.append(n, s); e.append(t, r); const q = { e, n, s, mee: knop(r, '', () => { p.mee = !p.mee; na_(); }), stil: knop(r, '', () => { p.stil = !p.stil; na_(); }), dicht: knop(r, '', () => { p.dicht = !p.dicht; na_(); }) }; rijen.set(p.uid, q); return q;
  }
  function teken() {
    const z = zaal(), n = z.length, L = rg('stoelen'); for (const [uid, q] of rijen) if (!lidVan(uid)) { q.e.remove(); rijen.delete(uid); }
    for (const p of G.leden) { const q = rij(p), r = R[p.uid]; if (!q.e.isConnected || q.e.parentNode !== L) L.append(q.e); zegOp(q.n, p.naam); const pl = S.fase === 'lobby' ? null : S.spelers.find(x => x.id === p.uid); zegOp(q.s, [!r?.conn || stilte(p) ? 'even weg' : p.camUit ? 'camera uit' : r.niv ? ['', 'verbinding matig', 'verbinding slecht', 'verbinding heel slecht'][r.niv] : 'verbonden', S.fase === 'lobby' ? (p.mee ? 'doet mee' : 'kijkt mee') : pl ? pl.uit !== null ? 'ligt eruit' : 'zit er nog in' : 'kijkt mee'].join(', ')); zie(q.mee, S.fase === 'lobby'); zegOp(q.mee, p.mee ? 'Laat meekijken' : 'Laat meedoen'); zegOp(q.stil, p.stil ? 'Weer laten praten' : 'Dempen'); zegOp(q.dicht, p.dicht ? 'Camera weer tonen' : 'Camera verbergen'); }
    zegOp(rg('spelT'), S.fase !== 'lobby' ? 'Kiezen wie er meedoet kan weer in de wachtkamer.' : !G.leden.length ? 'Nog niemand binnen. Accepteer spelers in de lobby, dan komen ze hier vanzelf bij.' : MATEN.includes(n) ? `${n} spelers. Je kunt starten!` : `${n} ${n === 1 ? 'speler' : 'spelers'}. Dat moeten er 2, 4, 8 of 16 zijn.`);
    const K = rg('spelK'), ks = S.fase === 'lobby' ? n + '/' + G.bots + '/' + G.leden.filter(p => p.mee).length : ''; if (ks !== spelKs) { spelKs = ks; K.replaceChildren(); if (S.fase === 'lobby') { const op = MATEN.find(m => m > n), neer = [...MATEN].reverse().find(m => m < n), mensen = G.leden.filter(p => p.mee); if (G.bots) knop(K, 'Haal de computer eruit', () => { G.bots = 0; na_(); }); if (op && !MATEN.includes(n)) knop(K, `Vul aan tot ${op} met de computer`, () => { G.bots += op - n; na_(); }); if (neer && !MATEN.includes(n) && !G.bots) knop(K, `Loot wie er meedoen (${neer})`, () => { const m = [...mensen].sort(() => Math.random() - .5); m.slice(neer).forEach(p => { p.mee = false; }); na_(); }); } }
    rg('gouden').disabled = rg('gouden').disabled || (S.fase === 'lobby' && !MATEN.includes(n));
  }
  const na_ = () => { regie.toon(); teken(); mengen(); bewaar(); vuil = true; };
  rg('hostb').checked = hostb; rg('hostb').onchange = () => { hostb = rg('hostb').checked; ls.set('truthorbluf.hostb', hostb); vuil = true; }; rg('allen').onchange = () => { allen = rg('allen').checked; mengen(); }; rg('ikStil').onclick = () => { ikStil = !ikStil; rg('ikStil').setAttribute('aria-pressed', ikStil); zegOp(rg('ikStil'), ikStil ? 'Mijn microfoon weer aan' : 'Mijzelf dempen'); mengen(); };

  /* ---------- de lus: regels, stream en telefoons ---------- */
  let laatstS = 0, volg = -1; const stand = () => { const v = spel.beeld(); v.zaal = zaal().map(({ naam }) => ({ naam })); v.host = hostb ? 'Nabil' : null; v.camuit = lijst().map((p, i) => i).filter(i => !levend(i)); return v; };
  setInterval(() => {
    spel.tik(); bot(); if (!vuil && Date.now() - laatstS < 2500) return; vuil = false; laatstS = Date.now(); const v = stand(); toneel.toon(v); regie.toon(); KLANK.muziek(muziekVoor(v)); mengKijk(); cams(); const V = JSON.stringify(v);
    for (const p of G.leden) { const i = plek(p.uid); zend(lijn(p), { t: 'S', ik: i, g: i === null ? null : spel.geheim(i), v: V }); } if (S.stap !== volg) { volg = S.stap; bewaar(); teken(); beeldMaat(); } else if (S.fase === 'lobby') teken();
  }, 50);
  setInterval(teken, 1500);

  /* ---------- verbinding met de telefoons ---------- */
  let dagboek = ls.get('truthorbluf.netlog') || [], logT; const log = (uid, wat) => { dagboek.push(`${new Date().toLocaleTimeString('nl-NL')} ${lidVan(uid)?.naam || uid}: ${wat}`); dagboek = dagboek.slice(-400); clearTimeout(logT); logT = setTimeout(() => ls.set('truthorbluf.netlog', dagboek), 2000); };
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
    for (const c of conns) if (c.uid && !spelers.some(p => p.uid === c.uid)) { zend(c, { t: 'weg' }); G.leden = G.leden.filter(p => p.uid !== c.uid); R[c.uid]?.call?.close(); R[c.uid]?.bron?.disconnect(); delete R[c.uid]; setTimeout(() => c.close(), 400); vuil = true; }
    teken();
  }
  function binnen(c) {
    const p = spelers.find(p => p.uid === c.uid), naam = String(p?.username || 'Speler').slice(0, 16); let l = lidVan(c.uid); const nieuw = !l; if (nieuw) { l = { uid: c.uid, naam, mee: G.leden.filter(q => q.mee).length < 16 }; G.leden.push(l); if (G.bots) G.bots--; }
    const r = R[c.uid] ||= {}; if (r.conn && r.conn !== c) { const o = r.conn; r.conn = null; o.close(); } r.conn = c; r.mk = null; l.camUit = false; zend(c, moz.stand()); log(c.uid, 'verbonden'); if (!(c.media && r.stream && r.call?.peerConnection?.connectionState === 'connected')) bel(c.uid); if (nieuw && S.fase === 'lobby') KLANK.snd('kling'); na_();
  }
  function los(c) { conns.delete(c); const r = R[c.uid]; if (r?.conn === c) { log(c.uid, 'weg'); r.conn = null; r.wegT = Date.now(); const i = plek(c.uid); if (inDuel()?.includes(i)) zeg(`${lidVan(c.uid)?.naam} is even weg. Zet het spel op pauze, of laat de ander winnen.`, 20000); setTimeout(() => { if (!r.conn) { r.stream = null; mengen(); teken(); } }, r.call?.peerConnection?.connectionState === 'connected' ? 9000 : 0); } vuil = true; mengen(); teken(); }
  function hoor(c, m) {
    c.seen = Date.now(); if (m.t === 'join') { c.wil = true; c.media = !!m.media; if (c.uid) binnen(c); else koppel(); return; } const l = c.uid && lidVan(c.uid); if (!l || R[c.uid]?.conn !== c) return;
    if (m.t === 'cam') { l.camUit = !m.ok; if (m.ok && !m.zelfde) bel(c.uid); mengen(); vuil = true; return teken(); } if (m.t === 'doe' && S.fase !== 'lobby') { const i = plek(c.uid); if (i !== null) spel.doe(i, m.a); }
  }
  setInterval(() => { const nu = Date.now(); for (const p of [...G.leden]) { const c = lijn(p), r = R[p.uid]; if (c && nu - (c.seen || nu) > 20000) c.close(); if (!c && S.fase === 'lobby' && nu - (r?.wegT || (R[p.uid] = { ...r, wegT: nu }).wegT) > 45000) { G.leden = G.leden.filter(q => q !== p); vuil = true; } } }, 4000);

  /* ---------- beeld naar de telefoons: alle camera's in één beeld (mozaiek.js). Tijdens een duel alleen de twee spelers en Nabil, dan zijn ze groot en scherp. ---------- */
  const bronV = {}, vidVan = n => { if (!n) { speel(bronV.h ||= stilV(), beeldVan(stream)); return bronV.h; } const id = lijst()[n - 1]?.id, b = beeldVan(levend(n - 1)); if (!id) return null; speel(bronV[id] ||= stilV(), b); return bronV[id]; }, stilV = () => Object.assign(document.createElement('video'), { muted: true, autoplay: true, playsInline: true });
  let mozSpoor = null; const moz = maakMozaiek(() => { const d = inDuel(), wie = (d || lijst().map((p, i) => i)).filter(i => levend(i)).map(i => i + 1); return { ids: [...(hostb && stream?.getVideoTracks().length ? [0] : []), ...wie], groot: d ? wie : [], rustig: false, video: vidVan }; }, () => G.leden.forEach(p => zend(lijn(p), moz.stand())));
  const TRAP = [[1, 1], [.6, .75], [.35, .5], [.18, .34]], schaal = ([k, h], n) => [Math.round(k * TRAP[n || 0][0]), Math.round(h * TRAP[n || 0][1])];
  function maten() { for (const p of G.leden) { const r = R[p.uid], pc = r?.call?.peerConnection; if (pc?.connectionState !== 'connected') continue; const m = [schaal(C.terug, r.niv)], k = m.join(); if (r.uk !== k) { r.uk = k; begrens(pc, m); } } }
  const maat = p => { const d = S.rondes[S.r]?.[S.d], i = plek(p.uid), bezig = !inZaal() && !['intro', 'spelers'].includes(S.fase); return schaal(bezig && d && (d.a === i || d.b === i) || S.winnaar === i && S.fase === 'winnaar' ? C.groot : bezig ? C.klein : C.beeld, R[p.uid]?.niv); }; function beeldMaat() { for (const p of G.leden) { const r = R[p.uid]; if (!r?.conn?.open) continue; const m = maat(p), k = m.join(); if (r.mk !== k) { r.mk = k; zend(r.conn, { t: 'maat', m }); } } }
  function bel(uid) {
    const r = R[uid], l = lidVan(uid); if (!r?.conn || !peer || !ac || !l) return; r.call?.close(); r.uitg ||= ac.createMediaStreamDestination(); mozSpoor = moz.spoor();
    const c = r.call = peer.call(r.conn.peer, new MediaStream([r.uitg.stream.getAudioTracks()[0], mozSpoor]), { metadata: { maat: maat(l) } }); r.mk = null; r.uk = ''; r.net = null; r.belT = Date.now(); if (!c) return;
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
  setInterval(async () => { await Promise.all(G.leden.map(meetNet)); maten(); beeldMaat(); }, 3000);

  /* ---------- camera van Nabil: dezelfde keuze als bij de andere spellen ---------- */
  const keuzes = async () => { try { for (const d of await navigator.mediaDevices.enumerateDevices()) { const s = d.kind === 'videoinput' ? rg('cam') : d.kind === 'audioinput' ? rg('mic') : null; if (s && d.deviceId && d.label && ![...s.options].some(o => o.value === d.deviceId)) s.add(new Option(d.label, d.deviceId)); } } catch { } };
  async function pakCam() {
    const o = ls.get('milli.host') || {}, md = navigator.mediaDevices; let s;
    try { s = await openCam(o.cam, o.mic); } catch (e) { if (e?.name === 'NotAllowedError') throw e; const au = { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, a = await md.getUserMedia({ audio: { ...au, ...(o.mic ? { deviceId: { exact: o.mic } } : {}) } }).catch(() => md.getUserMedia({ audio: au })); let v; for (const d of (await md.enumerateDevices()).filter(d => d.kind === 'videoinput')) { try { v = await md.getUserMedia({ video: { deviceId: { exact: d.deviceId }, width: { ideal: 960 }, height: { ideal: 540 } } }); break; } catch { } } s = new MediaStream([...(v?.getTracks() || []), ...a.getTracks()]); }
    const was = stream; stream = s; if (!s.getVideoTracks().length) zeg('Je camera is in gebruik door een ander programma. Je geluid werkt wel. Zet in Streamlabs de virtuele camera aan en kies die bij Camera.', 20000);
    await keuzes(); for (const [k, t] of [['cam', s.getVideoTracks()[0]], ['mic', s.getAudioTracks()[0]]]) { const d = t?.getSettings().deviceId; if ([...rg(k).options].some(x => x.value === d)) rg(k).value = d; } zie(rg('camAan'), !s.getVideoTracks().length); micB?.disconnect(); micB = bron(s); was?.getTracks().forEach(t => t.stop()); mengen(); vuil = true;
  }
  const camStuk = e => { zie(rg('camAan'), true); zeg(camFout(e), 20000); console.error(e); };
  rg('camAan').onclick = () => { wek(); pakCam().catch(camStuk); }; for (const k of ['cam', 'mic']) rg(k).onchange = () => { ls.set('milli.host', { ...ls.get('milli.host'), cam: rg('cam').value, mic: rg('mic').value }); pakCam().catch(camStuk); };
  rg('rapport').onclick = () => { navigator.clipboard?.writeText(dagboek.join('\n')).then(() => zeg('Rapport gekopieerd.'), () => zeg('Kopiëren lukt hier niet.')); };

  /* ---------- de knoppen in een los venster (regie.html) ---------- */
  let venster = null; const terug = () => { if (Rg.ownerDocument !== document) document.body.append(Rg); Rg.hidden = true; venster = null; zie(el('openRegie'), true); };
  window.tobRegie = w => { if (venster && venster !== w && !venster.closed) return; venster = w; w.document.body.append(Rg); Rg.hidden = false; zie(el('openRegie'), false); w.addEventListener('keydown', toets); w.addEventListener('pointerdown', wek); w.addEventListener('pagehide', () => { if (venster === w) terug(); }); };
  setInterval(() => { if (venster?.closed) terug(); }, 1000);
  function openRegie() { if (venster && !venster.closed) return venster.focus(); const p = ls.get('truthorbluf.venster') || {}, b = p.w > 300 ? p.w : Math.min(1000, screen.availWidth), h = p.h > 300 ? p.h : Math.min(860, screen.availHeight - 60); let w = null; try { w = window.open('regie.html', 'tob-regie', `popup,width=${b},height=${h},left=${p.x ?? (screen.availLeft || 0) + 20},top=${p.y ?? (screen.availTop || 0) + 20}`); } catch { } if (!w) { zie(el('openRegie'), true); zegOp(el('openRegie'), 'Pop-ups staan uit. Sta ze toe en klik hier'); } }
  el('openRegie').onclick = e => { e.currentTarget.blur(); openRegie(); }; el('volS').onclick = e => { e.currentTarget.blur(); if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => { }); };
  let muisT; addEventListener('mousemove', () => { document.body.classList.add('muis'); clearTimeout(muisT); muisT = setTimeout(() => document.body.classList.remove('muis'), 3000); });
  const toets = e => { const a = e.target.ownerDocument?.activeElement; if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(a?.tagName)) return; wek(); if (e.code === 'Space') { e.preventDefault(); a?.blur?.(); rg('gouden').click(); } if (e.code === 'KeyP') rg('pauzeK').click(); if (e.code === 'KeyJ') rg('ikStil').click(); }; addEventListener('keydown', toets); addEventListener('pointerdown', wek);

  /* ---------- openen ---------- */
  const toon = w => { for (const x of ['laden', 'ipKeus', 'klaarK']) el(x).hidden = x !== w; };
  window.tob = { spel, toneel, G, R, regie, moz, begin };
  await new Promise(ok => { toon('klaarK'); el('kOpen').focus(); el('klaarK').onsubmit = e => { e.preventDefault(); wek(); openRegie(); ok(); }; });
  toon('laden'); KLANK.laad(); await toneel.laad().catch(e => console.error(e));
  const inst = await sessie.leesInstelling('turn').catch(() => null), turns = inst?.lijst || (inst?.tn && inst.tu ? [{ naam: 'Metered', krap: true, tn: inst.tn, tw: inst.tw, tu: inst.tu }] : []);
  if (!turns.length && !ls.get('milli.zonderIp')) { toon('ipKeus'); await new Promise(ok => { el('ipZo').onclick = () => { ls.set('milli.zonderIp', true); wek(); ok(); }; }); }
  el('open').hidden = true; el('studio').hidden = false; toneel.maat(); teken(); vuil = true; if (S.pauze) zeg('Het toernooi staat op pauze. Klik op Verder spelen als iedereen er weer is.', 30000);
  sessie.spelers(l => { spelers = l; koppel(); }); sessie.zetten(l => { zetten = l; koppel(); }); pakCam().catch(camStuk);
  // Tussenserver die Nabils IP-adres verbergt: dezelfde instellingen als Wie wil een Millie
  const ijs = t => ({ iceServers: [{ urls: t.tu.split(' '), username: t.tn, credential: t.tw }], iceTransportPolicy: 'relay' });
  async function relayOk(config) { let ok = false, pc; try { pc = new RTCPeerConnection(config); pc.createDataChannel('t'); await new Promise(async r => { setTimeout(r, 10000); pc.onicecandidate = e => { if (e.candidate?.candidate.includes('typ relay')) { ok = true; r(); } }; await pc.setLocalDescription(await pc.createOffer()); }); } catch (e) { console.error(e); } pc?.close(); return ok; }
  let turn = null; if (turns.length) { const ok = await Promise.all(turns.map(t => relayOk(ijs(t)))), w = turns.filter((t, i) => ok[i]); turn = w.find(t => !t.krap) || w[0] || null; }
  st('stIp', !turns.length ? 'Je IP-adres is niet verborgen' : turn ? 'IP-adres verborgen via ' + turn.naam : 'Tussenserver onbereikbaar. Check in Wie wil een Millie bij Verbinding instellen.');
  start(turn || turns[0] ? ijs(turn || turns[0]) : { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] });
  addEventListener('beforeunload', e => { if (!inZaal()) e.preventDefault(); });
}
