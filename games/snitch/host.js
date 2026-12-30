// Kant van Nabil: zet spelers op een plek, laat het spel lopen en geeft ieders geluid door. Opgezet zoals Wie is de Snor.
// Alles loopt via Nabil: spelers horen elkaar, maar krijgen nooit elkaars IP-adres of elkaars geheime info.
// Wie welke rol heeft, staat alleen in het geheugen (regel.S). De stream ziet een rol pas als die speler 's nachts wakker wordt.
// Het blok #regie (alle knoppen) verhuist naar een los venster (regie.html), zodat de kijkers alleen het spel zien.
const el = id => document.getElementById(id);
export default async function (spel) {
  const C = SNITCH, DEMO = !!spel.demo, SK = 'snitch.game.' + spel.sid, Rg = el('regie'), rg = id => Rg.querySelector('#' + id);
  const kast = o => ({ get: k => { try { return JSON.parse(o.getItem(k)); } catch { return null; } }, set: (k, v) => { try { o.setItem(k, JSON.stringify(v)); } catch { } } });
  const ss = kast(sessionStorage), ls = kast(localStorage);
  const kans = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 2 ** 32; };
  const st = (id, ok, t) => { rg(id).className = 'st ' + (ok === null ? '' : ok ? 'ja' : 'nee'); rg(id).textContent = t; };
  let zegT; const zeg = t => { const e = rg('regMeld'); e.textContent = t; e.hidden = false; clearTimeout(zegT); zegT = setTimeout(() => { e.hidden = true; }, 7000); };
  const leeg = () => ({ id: Date.now(), stoel: [], prijs: {} });
  const oud = DEMO ? null : ss.get(SK);
  let G = oud?.G || leeg(), V = null, vuil = true, stream = null, peer, spelers = [], zetten = [], conns = new Set(), queue = [], R = {}, stuk = null, turn = null, krap = false, zeker = null, geeft = false, ikStil = false;

  /* ---------- het spel zelf ---------- */
  const regel = maakSnitch({ kans, wijzig: () => { vuil = true; }, S: oud?.S || null }), fase = () => regel.S.fase, lobby = () => fase() === 'lobby';
  const INST = ['verhoor', 'erbij', 'herstem', 'sps', 'snitch', 'recherche', 'advocaat', 'buit', 'open'];
  if (!oud) regel.host({ t: 'inst', inst: { ...Object.fromEntries(INST.map(k => [k, C[k]])), ...ls.get('snitch.inst') } });
  // proefversie: met wie speel je zelf mee op het voorbeeldscherm?
  let proefId = 1, proef = null; const zelfE = el('zelf');
  const bots = maakSnitchBots(regel, () => G.stoel.map((p, i) => p.test && !(DEMO && zelfE.checked && proefId === i + 1) ? 0 : i + 1).filter(Boolean), kans);
  let bewaard = 0;
  setInterval(() => { regel.tik(); if (!['lobby', 'einde'].includes(fase())) bots(); if (vuil) { vuil = false; stuur(); } if (!DEMO && Date.now() - bewaard > 1200) { bewaard = Date.now(); ss.set(SK, { G, S: regel.S }); } tekenTijd(); }, 50);

  const stand = p => ({ stil: p?.stil || undefined, dicht: p?.dicht || undefined, test: p?.test || undefined, camUit: p?.camUit || undefined, los: p && !p.test && !R[p.uid]?.conn || undefined });
  const toneel = maakToneel(el('toneel'), {
    soort: 'studio', geluid: true,
    cam: id => id ? '<video autoplay playsinline hidden></video>' : '<video autoplay playsinline muted class="spiegel" hidden></video>',
    naTegels: () => cams(), klik: id => licht(id),
    status: id => { const p = G.stoel[id - 1]; return !id || !p || p.test ? '' : p.dicht ? 'Even verborgen' : !R[p.uid]?.conn ? 'Even weg…' : p.camUit ? 'Camera uit' : ''; },
    stil: id => id ? !!G.stoel[id - 1]?.stil : ikStil
  });
  /* ---------- wat de kijkers zien: grootte van de camera's ----------
     vorm: scene (camera's boven en onder), groot (camera's vullen het beeld), uit (alleen de scène). licht = wie er uitgelicht is. */
  const B = { vorm: 'scene', host: 'gewoon', namen: true, ...(DEMO ? {} : ls.get('snitch.beeld')), licht: [] };
  function zetBeeld(n) { Object.assign(B, n); toneel.zetStand(B); if (!DEMO) ls.set('snitch.beeld', { ...B, licht: [] }); beeldMaat(); lK = ''; teken(); }
  const licht = id => zetBeeld({ licht: B.licht.includes(id) ? B.licht.filter(i => i !== id) : [...B.licht, id].slice(-4) });
  function beeld() {
    const b = regel.beeld();
    if (lobby()) b.spelers = G.stoel.map((p, i) => ({ id: i + 1, naam: p.naam, kleur: KLEUREN[i % KLEUREN.length], staat: 'vrij' }));
    return b;
  }
  let geluidK = '';
  function stuur() {
    V = beeld(); toneel.toon(V); cams(); beeldMaat(); maten();
    const gk = JSON.stringify(regel.geluid()); if (gk !== geluidK) { geluidK = gk; mengen(); }
    // iedere speler krijgt alleen het openbare deel en zijn eigen geheimen
    G.stoel.forEach((p, i) => {
      const r = R[p.uid]; if (p.test || !r?.conn?.open) return;
      const v = lobby() ? { ...regel.beeld(false), spelers: V.spelers, ik: null, stoel: i + 1 } : regel.voor(i + 1);
      v.spelers = v.spelers.map(q => ({ ...q, ...stand(G.stoel[q.id - 1]) })); v.nabilStil = ikStil; zend(r.conn, { t: 'V', v });
    });
    if (proef) toonProef(); teken();
  }
  const bij = () => { vuil = true; };

  /* ---------- verbinding (zoals Wie is de Snor) ---------- */
  const zend = (c, m) => { if (c?.open) c.send(m); };
  let peerT; function start(config) {
    peer = new Peer({ ...C.broker, config });
    peer.on('open', id => { st('stNet', true, 'Online'); spel.zetStand({ peer: id }).catch(e => { console.error(e); st('stNet', false, 'Lobby onbereikbaar'); zeg('Spelers kunnen je niet vinden. Ververs de pagina.'); }); });
    peer.on('disconnected', () => { st('stNet', false, 'Opnieuw verbinden…'); setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000); });
    peer.on('error', e => { console.warn('Peer:', e.type); if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) st('stNet', false, 'Spelserver onbereikbaar'); if (peer.destroyed) { clearTimeout(peerT); peerT = setTimeout(() => start(config), 3000); } });
    peer.on('connection', c => {
      conns.add(c); c.seen = Date.now();
      c.on('data', m => { if (m && typeof m === 'object') try { bericht(c, m); } catch (e) { console.warn('Bericht:', e); } });
      setTimeout(() => { if (conns.has(c) && !c.open) { const p = vanWie(c); if (p) { stuk = p.username; rij(); } } }, 9000); c.on('open', () => { if (stuk) { stuk = null; rij(); } });
      c.on('close', () => los(c)); c.on('error', () => los(c));
      setTimeout(() => { if (!c.uid) { c.close(); conns.delete(c); } }, 30000);
    });
  }
  const vanWie = c => { const z = zetten.find(z => z.type === 'peer' && z.value === c.peer); return z && spelers.find(p => p.uid === z.uid); };
  const stoelVan = uid => G.stoel.findIndex(p => p.uid === uid);
  // Een verbinding hoort bij een account als die speler (ingelogd en geaccepteerd) zelf dit adres heeft doorgegeven.
  function koppel() {
    for (const c of conns) if (!c.uid) { const p = vanWie(c); if (p) { c.uid = p.uid; if (c.wil) binnen(c); } }
    for (const c of conns) if (c.uid && !spelers.some(p => p.uid === c.uid)) { zend(c, { t: 'weg' }); const i = stoelVan(c.uid); if (i >= 0 && lobby()) G.stoel.splice(i, 1); setTimeout(() => c.close(), 400); }
  }
  function binnen(c) {
    const naam = String(spelers.find(p => p.uid === c.uid)?.username || 'Speler').slice(0, 20), i = stoelVan(c.uid);
    if (i >= 0) { const r = R[c.uid] ||= {}; if (r.conn && r.conn !== c) { const o = r.conn; r.conn = null; o.close(); } r.conn = c; r.mk = null; G.stoel[i].camUit = false; zend(c, moz.stand()); if (lobby()) zend(c, { t: 'stoel', n: G.stoel.length }); log(c.uid, 'terug'); if (!(c.media && r.stream && r.call?.peerConnection?.connectionState === 'connected')) bel(c.uid); return bij(); }
    const al = queue.find(x => x.uid === c.uid);
    if (al) { if (al.conn !== c) { const o = al.conn; al.conn = c; o.close(); } } else queue.push({ conn: c, uid: c.uid, naam });
    rij();
  }
  function los(c) {
    conns.delete(c); const n = queue.length; queue = queue.filter(x => x.conn !== c); if (n !== queue.length) rij();
    const r = R[c.uid]; if (r?.conn === c) { log(c.uid, 'weg'); r.conn = null; if (r.call?.peerConnection?.connectionState !== 'connected') r.stream = null; else setTimeout(() => { if (!r.conn) { r.stream = null; mengen(); bij(); } }, 9000); mengen(); bij(); }
  }
  function bericht(c, m) {
    c.seen = Date.now();
    if (m.t === 'join') { c.wil = true; c.media = !!m.media; c.wat = String(m.wat || '').slice(0, 160); if (c.uid) binnen(c); else koppel(); return; }
    const i = c.uid ? stoelVan(c.uid) : -1, r = R[c.uid]; if (i < 0 || r?.conn !== c) return;
    if (m.t === 'cam') { G.stoel[i].camUit = !m.ok; if (m.ok && !m.zelfde) bel(c.uid); return bij(); }
    if (m.t === 'doe' && m.a && typeof m.a === 'object') regel.doe(i + 1, m.a);
  }
  setInterval(() => {
    const nu = Date.now();
    for (const x of queue) { zend(x.conn, { t: 'hi' }); if (nu - (x.conn.seen || nu) > 75000) x.conn.close(); }
    for (const p of G.stoel) { const c = R[p.uid]?.conn; if (c) { zend(c, { t: 'hi' }); if (nu - (c.seen || nu) > 20000) c.close(); } }
  }, 4000);

  /* ---------- beeld en geluid ----------
     Elke speler stuurt zijn camera en microfoon naar Nabil en krijgt één verbinding terug: het geluid dat hij op dat moment mag horen,
     en één beeld met alle camera's in vakjes (mozaiek.js). Nabil bepaalt per speler wat erin zit: zo horen 's nachts alleen de snitches elkaar. */
  let micB = null, samen = ls.get('snitch.samen') !== false;
  const levend = p => !p.test && !p.dicht && !p.camUit && R[p.uid]?.stream, vid = id => toneel.veld.querySelector(`.tegel[data-id="${id}"] video`);
  // wie staat er groot in beeld? Die krijgt een scherper vakje in het verzamelbeeld en stuurt zelf ook scherper.
  function uitgelicht() { const v = V; if (!v) return []; if (B.licht.some(Boolean) && ['lobby', 'rol', 'verhoor', 'herstem', 'uitslag'].includes(v.fase)) return B.licht.filter(Boolean); return v.fase === 'gum' ? [v.weg.id] : v.fase === 'ochtend' && v.ochtend.wie ? [v.ochtend.wie] : v.fase === 'sps' ? v.sps.wie : v.fase === 'nacht' ? v.wakker || [] : v.fase === 'einde' ? v.winnaars : []; }
  const moz = maakMozaiek(() => samen && G.stoel.length ? { ids: [...(stream?.getVideoTracks().length ? [0] : []), ...G.stoel.map((p, i) => levend(p) ? i + 1 : 0).filter(Boolean)], groot: uitgelicht().length <= 2 && fase() !== 'nacht' ? uitgelicht() : [], rustig: fase() === 'nacht', video: vid } : null, () => G.stoel.forEach(p => zend(R[p.uid]?.conn, moz.stand())));
  // Hoe goed is elke verbinding? r.niv: 0 = goed, 3 = heel slecht. zuinig = jouw computer kan het niet bijhouden. Hoe slechter, hoe kleiner het beeld: geluid gaat altijd voor.
  let zuinig = 0; const TRAP = [[1, 1, 15], [.55, .75, 12], [.3, .5, 10], [.14, .34, 6]];
  // wie slaapt, ziet alleen zichzelf: die krijgt even bijna geen beeld. Dat scheelt je computer veel werk.
  const slaapt = id => { const g = regel.geluid(); return !!g.kring && !g.kring.includes(id); };
  // [kbps, hoogte, beelden per seconde] van het verzamelbeeld naar een speler
  function uitMaat(r, id) { if (slaapt(id)) return [40, 180, 4]; const [f, h, b] = TRAP[Math.min(3, Math.max(r?.niv || 0, zuinig))], n = G.stoel.length, basis = krap ? 60 : n > 10 ? 300 : n > 6 ? 380 : 520; return [Math.round(basis * f), Math.round((krap ? 240 : MOZ.H + MOZ.S) * h), b]; }
  // [kbps, hoogte] van de camera van een speler naar jou
  const maat = r => { const n0 = G.stoel.length, [k, h] = C.beeld[krap ? 3 : n0 > 10 ? 2 : n0 > 7 ? 1 : 0], n = r?.niv || 0; return n ? [Math.round(k * [1, .7, .45, .25][n]), Math.round(h * [1, .8, .6, .45][n])] : [k, h]; };
  const scherp = (r, m) => (r?.niv || 0) > 1 ? maat(r) : r?.niv ? [Math.round(m[0] * .6), Math.round(m[1] * .75)] : m;
  function beeldMaat() {
    const u = uitgelicht();
    G.stoel.forEach((p, i) => { const r = R[p.uid]; if (!r?.conn?.open) return; const m = u.includes(i + 1) ? scherp(r, krap ? [260, 360] : u.length > 2 ? [600, 480] : [1100, 640]) : maat(r), k = m.join(); if (r.mk !== k) { r.mk = k; zend(r.conn, { t: 'maat', m }); } });
  }
  function bel(uid) {
    const r = R[uid], ac = KLANK.ac; if (!r?.conn || !peer || !ac) return; r.call?.close(); r.uitg ||= ac.createMediaStreamDestination();
    const c = r.call = peer.call(r.conn.peer, new MediaStream([r.uitg.stream.getAudioTracks()[0], moz.spoor()]), { metadata: { maat: maat(r) } }); r.mk = null; r.uk = ''; r.net = null; r.belT = Date.now(); if (!c) return;
    const pc = c.peerConnection; pc.addEventListener('connectionstatechange', () => {
      if (r.call !== c) return; const t = pc.connectionState; if (t === 'connected') { r.uk = ''; maten(); }
      if (t === 'failed' || t === 'disconnected') { log(uid, 'beeld ' + t); setTimeout(() => { if (r.call === c && r.conn && pc.connectionState !== 'connected') bel(uid); }, t === 'failed' ? 800 : 6000); }
    });
    c.on('stream', s => { if (r.call !== c || r.stream === s) return; r.stream = s; mengen(); bij(); }); mengen();
  }
  // Alleen iets veranderen als het echt anders moet, elke keer opnieuw instellen geeft een hapering
  function maten() { G.stoel.forEach((p, i) => { const r = R[p.uid], pc = r?.call?.peerConnection; if (pc?.connectionState !== 'connected') return; const m = uitMaat(r, i + 1), k = m.join(); if (r.uk !== k) { r.uk = k; begrens(pc, m); } }); }
  /* de verbinding bewaken: elke 3 seconden per speler kijken wat er kwijtraakt. Gaat het twee keer slecht, dan wordt het beeld kleiner. */
  const NET = ['goed', 'matig', 'slecht', 'heel slecht']; let dagboek = ls.get('snitch.netlog') || [], logT;
  function log(uid, wat) { const n = G.stoel.find(p => p.uid === uid)?.naam || spelers.find(p => p.uid === uid)?.username || uid; dagboek.push(`${new Date().toLocaleTimeString('nl-NL')} ${n}: ${wat}`); if (dagboek.length > 500) dagboek = dagboek.slice(-400); clearTimeout(logT); logT = setTimeout(() => ls.set('snitch.netlog', dagboek), 2000); }
  async function meetNet(p, i) {
    const r = R[p.uid], pc = r?.call?.peerConnection; if (!r?.conn?.open) return 0;
    if (pc?.connectionState === 'connected') r.losT = 0; else { r.losT ||= Date.now(); const dood = !pc || pc.connectionState === 'closed'; if (Date.now() - (r.belT || 0) > (dood ? 3500 : 12000) && (dood || Date.now() - r.losT > 5500)) { r.losT = 0; log(p.uid, 'geen beeldverbinding, opnieuw gebeld'); bel(p.uid); } return 0; }
    const c = r.call; let S; try { S = await pc.getStats(); } catch { return 0; } if (r.call !== c) return 0;
    const n = { t: Date.now(), bin: 0, kwijt: 0, fr: 0, ab: 0, rtt: 0, uit: 0, cpu: 0, kan: 0 };
    S.forEach(x => {
      if (x.type === 'inbound-rtp' && x.kind === 'video') { n.bin += x.packetsReceived || 0; n.kwijt += x.packetsLost || 0; n.fr = x.framesDecoded || 0; } if (x.type === 'inbound-rtp' && x.kind === 'audio') n.ab = x.packetsReceived || 0;
      if (x.type === 'remote-inbound-rtp' && x.kind === 'video') n.uit = x.fractionLost || 0; if (x.type === 'outbound-rtp' && x.kind === 'video') n.cpu = +(x.qualityLimitationReason === 'cpu');
      if (x.type === 'candidate-pair' && (x.nominated || x.selected) && x.state === 'succeeded') { n.rtt = Math.max(n.rtt, (x.currentRoundTripTime || 0) * 1000); n.kan = x.availableOutgoingBitrate || 0; }
    });
    const o = r.net; r.net = n; if (!o || n.t - o.t > 9000) return n.cpu; const bin = n.bin - o.bin, kw = Math.max(0, n.kwijt - o.kwijt), inL = bin + kw > 20 ? kw / (bin + kw) : 0, doel = uitMaat(r, i + 1)[0] * 1000;
    const slecht = inL > .08 || n.uit > .1 || n.rtt > 650 || n.kan && n.kan < doel * .7, goed = inL < .03 && n.uit < .04 && n.rtt < 400 && (!n.kan || n.kan > doel);
    r.sl = slecht ? (r.sl || 0) + 1 : 0; r.gd = goed ? (r.gd || 0) + 1 : 0; const was = r.niv || 0; if (r.sl >= 2 && was < 3) { r.niv = was + 1; r.sl = 0; r.gd = 0; } else if (r.gd >= 6 && was) { r.niv = was - 1; r.gd = 0; }
    n.tekst = `${Math.round(n.rtt)} ms, kwijt ${Math.round(inL * 100)}% in / ${Math.round(n.uit * 100)}% uit`; if ((r.niv || 0) !== was) { log(p.uid, `verbinding ${NET[r.niv]} (${n.tekst})`); lK = ''; teken(); }
    // staat het beeld stil?
    if (n.fr === o.fr && !p.camUit && !p.dicht) { r.vast = (r.vast || 0) + 1; if (r.vast === 2) { log(p.uid, n.ab > o.ab ? 'camera staat stil' : 'beeld en geluid staan stil'); zend(r.conn, { t: 'camhulp' }); } if (r.vast >= 5 && Date.now() - r.belT > 15000) { r.vast = 0; log(p.uid, 'opnieuw gebeld'); bel(p.uid); } } else r.vast = 0;
    return n.cpu;
  }
  let druk = 0, rust = 0; setInterval(async () => {
    const L = G.stoel.map((p, i) => [p, i]).filter(([p]) => !p.test); if (!L.length) return; const u = await Promise.all(L.map(([p, i]) => meetNet(p, i))), vol_ = u.filter(Boolean).length > L.length / 2;
    if (vol_) { rust = 0; if (++druk >= 2 && zuinig < 2) { zuinig++; druk = 0; dagboek.push(new Date().toLocaleTimeString('nl-NL') + ' je computer heeft het druk, beeld naar spelers kleiner'); } } else { druk = 0; if (zuinig && ++rust > 20) { zuinig--; rust = 0; } } beeldMaat(); maten();
  }, 3000);
  const bron = s => { const t = s?.getAudioTracks()[0], ac = KLANK.ac; return t && ac ? ac.createMediaStreamSource(new MediaStream([t])) : null; };
  /* Het geluid mengen. regel.geluid() zegt wie er mag praten (stil) en wie elkaar hoort (kring, 0 = Nabil).
     Overdag hoort iedereen iedereen. 's Nachts horen alleen de spelers die wakker zijn elkaar en Nabil; wie slaapt hoort niets. */
  let micOor = null;
  const hoorbaar = id => { const g = regel.geluid(), p = G.stoel[id - 1]; return !!p && !p.stil && !p.dicht && !g.stil.includes(id) && (!g.kring || g.kring.includes(id)); };
  function mengen() {
    const ac = KLANK.ac; if (!ac) return; const g = regel.geluid();
    for (const r of Object.values(R)) { if (r.van !== r.stream) { r.bron?.disconnect(); r.bron = bron(r.stream); r.oor = r.bron && ac.createAnalyser(); r.van = r.stream; } else r.bron?.disconnect(); } micB?.disconnect();
    for (const r of Object.values(R)) r.oor && r.bron?.connect(r.oor); if (micB) micB.connect(micOor ||= ac.createAnalyser());
    G.stoel.forEach((p, i) => {
      const r = R[p.uid]; if (!r?.uitg || g.kring && !g.kring.includes(i + 1)) return;   // deze speler slaapt: hij krijgt niets te horen
      if (!ikStil) micB?.connect(r.uitg);
      G.stoel.forEach((q, j) => { const b = q !== p && R[q.uid]?.bron; if (b && hoorbaar(j + 1)) b.connect(r.uitg); });
    });
    cams();
  }
  /* testspelers praten ook een beetje, zo zie je hoe het er met echte spelers uitziet */
  let nepP = [], nepT = 0; const nepPraat = () => { const nu = Date.now(); if (nu > nepT) { nepT = nu + 1500 + Math.random() * 2200; const k = G.stoel.map((p, i) => p.test && (!regel.S.spelers[i] || regel.S.spelers[i].staat === 'vrij') ? i + 1 : 0).filter(Boolean); nepP = ['lobby', 'verhoor', 'herstem'].includes(fase()) && k.length && Math.random() < .85 ? [k[Math.floor(Math.random() * k.length)]] : []; } return nepP; };
  let praatS = ''; const praatT = {}, pb = new Float32Array(1024);
  const hardop = a => { if (!a) return false; a.fftSize = 1024; a.getFloatTimeDomainData(pb); let s = 0; for (const x of pb) s += x * x; return s / 1024 > 2e-5; };
  // wie praat er? Dat licht op in de studio. Spelers zien het alleen van wie ze ook mogen horen.
  setInterval(() => {
    if (!G.stoel.length) return; const nu = Date.now(), l = regel.S.pauze ? [] : [...nepPraat()], g = regel.geluid();
    [[0, !ikStil && micOor], ...G.stoel.map((p, i) => [i + 1, hoorbaar(i + 1) && R[p.uid]?.oor])].forEach(([id, a]) => { if (hardop(a)) praatT[id] = nu; if (nu - (praatT[id] || 0) < 420) l.push(id); });
    const s = l.join(); if (s === praatS) return; praatS = s; toneel.praat(l); proef?.praat(l); G.stoel.forEach((p, i) => zend(R[p.uid]?.conn, { t: 'pr', l: g.kring && !g.kring.includes(i + 1) ? [] : l }));
  }, 130);
  // de camera's in de tegels van de studio. Het geluid van de stream komt hier vandaan: wie nu niet te horen mag zijn, staat stil.
  function cams() {
    const mijn = vid(0); if (mijn) film(mijn, stream?.getVideoTracks().length ? stream : null);
    G.stoel.forEach((p, i) => { const v = vid(i + 1); if (!v) return; film(v, p.dicht ? null : R[p.uid]?.stream || null); v.muted = !hoorbaar(i + 1); });
  }

  /* ---------- camera van Nabil ---------- */
  const lijst = async () => { try { for (const d of await navigator.mediaDevices.enumerateDevices()) { const sel = d.kind === 'videoinput' ? rg('cam') : d.kind === 'audioinput' ? rg('mic') : null; if (sel && d.deviceId && d.label && ![...sel.options].some(o => o.value === d.deviceId)) sel.add(new Option(d.label, d.deviceId)); } } catch { } };
  async function pakCam() {
    const o = ls.get('milli.host') || {}, md = navigator.mediaDevices;   // zelfde keuze als bij de andere spellen
    let s; try { s = await openCam(o.cam, o.mic); } catch (e) {
      if (e?.name === 'NotAllowedError') throw e;
      const au = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
      const a = await md.getUserMedia({ audio: { ...au, ...(o.mic ? { deviceId: { exact: o.mic } } : {}) } }).catch(() => md.getUserMedia({ audio: au }));
      let v; for (const d of (await md.enumerateDevices()).filter(d => d.kind === 'videoinput')) { try { v = await md.getUserMedia({ video: { deviceId: { exact: d.deviceId }, width: { ideal: 960 }, height: { ideal: 540 } } }); break; } catch { } }
      s = new MediaStream([...(v?.getTracks() || []), ...a.getTracks()]);
    }
    const was = stream; stream = s; const ok = s.getVideoTracks().length > 0;
    if (!ok) { rg('camInst').open = true; zeg('Je camera is in gebruik door een ander programma. Je geluid werkt wel. Zet in Streamlabs de virtuele camera aan en kies die bij Camera.'); }
    await lijst(); for (const [k, t] of [['cam', s.getVideoTracks()[0]], ['mic', s.getAudioTracks()[0]]]) { const id = t?.getSettings().deviceId; if ([...rg(k).options].some(x => x.value === id)) rg(k).value = id; }
    rg('camAan').hidden = ok; micB?.disconnect(); micB = bron(s); mengen(); was?.getTracks().forEach(t => t.stop()); s.getAudioTracks().forEach(t => { t.enabled = !ikStil; });
  }
  const camStuk = e => { rg('camInst').open = true; rg('camAan').hidden = false; zeg(camFout(e)); console.error(e); };
  rg('camAan').onclick = () => { KLANK.wek(); pakCam().catch(camStuk); };
  for (const k of ['cam', 'mic']) rg(k).onchange = () => { ls.set('milli.host', { ...ls.get('milli.host'), cam: rg('cam').value, mic: rg('mic').value }); pakCam().catch(camStuk); };

  /* ---------- plekken en wachtkamer ---------- */
  const nieuweMaat = () => { maten(); G.stoel.forEach(p => { if (lobby()) zend(R[p.uid]?.conn, { t: 'stoel', n: G.stoel.length }); }); };
  function zitten(x) { if (G.stoel.length >= C.max || !lobby()) return; queue = queue.filter(y => y !== x); G.stoel.push({ uid: x.uid, naam: x.naam, test: x.test }); if (!x.test) { R[x.uid] = { conn: x.conn }; zend(x.conn, moz.stand()); bel(x.uid); } nieuweMaat(); mengen(); rij(); bij(); }
  function naarRij(p) { if (p.test) return; const r = R[p.uid]; delete R[p.uid]; r?.call?.close(); r?.bron?.disconnect(); if (r?.conn) { zend(r.conn, { t: 'klaar', prijs: !!G.prijs[p.uid] }); if (spelers.some(q => q.uid === p.uid)) queue.push({ conn: r.conn, uid: p.uid, naam: p.naam }); } }
  function opstaan(i) { const [p] = G.stoel.splice(i, 1); naarRij(p); nieuweMaat(); mengen(); rij(); bij(); }
  const TEST = ['Appie', 'Samira', 'Moes', 'Bep', 'Joop', 'Fatih', 'Loes', 'Karim', 'Greet', 'Hans', 'Yara', 'Dex', 'Noor', 'Sjaak', 'Imane', 'Bram'];
  const testers = n => { for (let i = 0; i < n; i++) { const naam = TEST.find(t => !G.stoel.some(p => p.naam === t)); zitten({ uid: 'test' + Date.now() + i, naam, test: true }); } };
  function begin(intro = rg('intro').checked) { if (!lobby() || G.stoel.length < C.min) return bij(); G.id = Date.now(); G.prijs = {}; regel.host({ t: 'nieuw', namen: G.stoel.map(p => p.naam), intro }); rij(); }
  function klaar(zelfde) {
    const was = G.stoel; regel.host({ t: 'lobby' }); if (zelfde) { G.id = Date.now(); G.prijs = {}; } else { was.forEach(naarRij); G = leeg(); }
    rg('cadeau').hidden = true; nieuweMaat(); mengen(); rij(); bij();
  }
  function rij() {
    queue.forEach(x => zend(x.conn, { t: 'queue', bezig: !lobby() })); rg('wTel').textContent = 'In de wachtkamer: ' + queue.length; const kan = lobby() && G.stoel.length < C.max;
    rg('rijen').replaceChildren(...queue.map(x => { const li = document.createElement('li'), s = document.createElement('span'); s.textContent = x.naam; li.append(s); if (kan) li.append(knop('Zet in het spel', () => zitten(x))); return li; }));
    const uit = spelers.filter(p => stoelVan(p.uid) < 0 && !queue.some(x => x.uid === p.uid)).map(p => p.username);
    rg('nogUit').textContent = stuk && !queue.length ? stuk + ' kan geen verbinding maken. Check in Wie wil een Millie bij Verbinding instellen.' : uit.length ? 'Nog geen camera aan: ' + uit.slice(0, 8).join(', ') + (uit.length > 8 ? ` en ${uit.length - 8} anderen` : '') : '';
    teken();
  }

  /* ---------- dempen en verbergen ---------- */
  const echte = () => G.stoel.filter(p => !p.test), alleStil = () => echte().length > 0 && echte().every(p => p.stil);
  function demp(l, aan) { l.forEach(p => { p.stil = aan; }); mengen(); bij(); }
  const dempAlle = () => demp(echte(), !alleStil());
  // Jezelf dempen: de spelers horen je dan niet. Je microfoon in Streamlabs is iets anders, die staat daar los van.
  function dempIk() { ikStil = !ikStil; stream?.getAudioTracks().forEach(t => { t.enabled = !ikStil; }); mengen(); bij(); }
  rg('ikStil').onclick = e => { e.currentTarget.blur(); dempIk(); }; rg('dempAlle').onclick = e => { e.currentTarget.blur(); dempAlle(); };
  const pauze = () => { regel.host({ t: 'pauze', aan: !regel.S.pauze }); bij(); }; rg('pauzeK').onclick = e => { e.currentTarget.blur(); pauze(); };

  /* ---------- de bediening ---------- */
  const knop = (t, f, c = '') => { const x = document.createElement('button'); x.type = 'button'; x.className = 'knop s ' + c; x.textContent = t; x.onclick = () => { x.blur(); KLANK.wek(); f(); }; return x; };
  const vraagZeker = (k, f) => () => { if (zeker === k) { zeker = null; f(); } else { zeker = k; setTimeout(() => { if (zeker === k) { zeker = null; teken(); } }, 4000); } teken(); };
  let kK = '', lK = '';
  function tekenTijd() { const S = regel.S, e = rg('regTijd'), over = S.tot && !S.pauze ? Math.max(0, Math.ceil((S.tot - Date.now()) / 1000)) : null; e.hidden = over === null || S.fase === 'intro'; if (over !== null) { const t = over >= 60 ? Math.floor(over / 60) + ':' + String(over % 60).padStart(2, '0') : over + ' s'; if (e.textContent !== t) e.textContent = t; e.classList.toggle('haast', over <= 10); } }
  function teken() {
    const L = [], b = (t, f, c) => L.push([t, f, c]), f = fase(), n = G.stoel.length, S = regel.S, h = t => () => regel.host({ t }), nm = id => S.spelers.find(p => p.id === id)?.naam ?? '?';
    const vrij = S.spelers.filter(p => p.staat === 'vrij'), sn = vrij.filter(p => p.rol === 'snitch').length, klaarNa = !sn || sn >= vrij.length - sn;   // is het spel na deze stap voorbij?
    let t = { lobby: 'Regie', intro: 'De intro', rol: 'De rollen', nacht: 'Nacht ' + S.nacht, ochtend: 'Ochtend', verhoor: 'Het verhoor', herstem: 'Herstemmen', uitslag: 'De stemmen', sps: 'Steen, papier, schaar', gum: 'Weggegumd', einde: 'Afgelopen' }[f], u = '';
    if (f === 'lobby') {
      if (n >= C.min) { b(`Start met ${n} spelers`, () => begin()); u = `${SNITCHES(n)} ${SNITCHES(n) === 1 ? 'snitch' : 'snitches'}, 1 advocaat en 1 undercover rechercheur.`; }
      else u = queue.length ? 'Zet spelers in het spel. Jullie kunnen dan meteen praten.' : `Er zijn minstens ${C.min} spelers nodig. Wachten tot spelers hun camera aanzetten…`;
      if (queue.length > 1 && n < C.max) b('Zet iedereen in het spel', () => [...queue].forEach(zitten), n >= C.min ? 'licht' : '');
      if (n < C.max) b('Testspeler erbij', () => testers(1), 'licht'); if (n < C.min - 1) b(`Vul aan tot ${C.min} met testspelers`, () => testers(C.min - n), 'licht');
    }
    if (f === 'intro') { u = 'De intro loopt. Daarna krijgt iedereen zijn rol te zien.'; b('Sla de intro over', h('verder'), 'licht'); }
    if (f === 'rol') { const al = S.klaar.length >= S.spelers.length; u = `Iedereen bekijkt zijn rol. Begrepen: ${S.klaar.length} van de ${S.spelers.length}.`; b('Start nacht 1', h('verder'), al ? '' : 'licht'); }
    if (f === 'nacht') {
      const w = vrij.filter(p => p.rol === S.stap).map(p => p.naam);
      if (S.stap === 'in') { u = 'Iedereen gaat slapen. Zo worden de snitches wakker.'; b('Meteen door', h('verder'), 'licht'); }
      else if (S.nep) { u = S.stap === 'snitch' ? 'Er is geen snitch meer.' : `De ${S.stap === 'recherche' ? 'rechercheur' : 'advocaat'} is er niet meer bij. Laat de tijd lopen: zo merkt niemand het aan de lengte van de nacht.`; b('Toch meteen door', h('verder'), 'licht'); }
      else if (S.stap === 'snitch') { const kz = Object.entries(S.keus).map(([a, d]) => `${nm(+a)} kiest ${nm(d)}`); u = `Wakker: ${w.join(', ')}. Alleen zij horen jou nu. ${kz.length ? kz.join(', ') + '.' : 'Nog niemand gekozen.'}`; b('De snitches gaan slapen', h('verder'), kz.length ? '' : 'licht'); b('15 seconden erbij', h('tijd'), 'licht'); }
      else if (S.stap === 'recherche') { u = `Wakker: ${w.join(', ')}. Alleen hij hoort jou nu. ${S.check ? `${nm(S.check.doel)} is ${S.check.snitch ? 'een snitch' : 'geen snitch'}.` : 'Hij vult één naam in.'}`; b('De rechercheur gaat slapen', h('verder'), S.check ? '' : 'licht'); b('15 seconden erbij', h('tijd'), 'licht'); }
      else { u = `Wakker: ${w.join(', ')}. Alleen hij hoort jou nu. ${S.red ? `Hij verdedigt ${nm(S.red)}.` : 'Hij kiest wie hij verdedigt.'}`; b('Het wordt ochtend', h('verder'), S.red ? '' : 'licht'); b('15 seconden erbij', h('tijd'), 'licht'); }
    }
    if (f === 'ochtend') { const o = S.ochtend; u = o.wie ? `${nm(o.wie)} zit achter de tralies. Zijn microfoon staat uit.` : o.gered ? `Vrijgesproken: de advocaat verdedigde ${nm(S.red)}.` : 'Niemand is verlinkt.'; b(klaarNa ? 'Naar de einduitslag' : 'Start het verhoor', h('verder')); }
    if (f === 'verhoor' || f === 'herstem') { u = `Gestemd: ${Object.keys(S.stem).length} van de ${vrij.length}. Heeft iedereen gestemd, dan sluit de stemming vanzelf.`; b(S.inst.erbij + ' seconden erbij', h('tijd')); b(zeker === 'stem' ? 'Zeker weten?' : 'Stemming nu sluiten', vraagZeker('stem', h('verder')), 'licht'); }
    if (f === 'uitslag') { const x = S.uitslag, top = x.top; u = top.length === 1 ? `${nm(top[0])} heeft de meeste stemmen.` : top.length ? `Gelijkspel tussen ${top.map(nm).join(' en ')}.` : 'Niemand heeft gestemd.'; b(top.length === 1 ? `Gum ${nm(top[0])} weg` : !top.length ? 'Verder naar de nacht' : x.ronde === 1 ? 'Start het herstemmen' : 'Start steen, papier, schaar', h('verder')); }
    if (f === 'sps') { const x = S.sps; if (x.klaar) { u = `${nm(x.klaar)} heeft verloren.`; b(`Gum ${nm(x.klaar)} weg`, h('verder')); } else if (x.uit) u = 'De uitslag komt in beeld…'; else { u = `${x.wie.map(nm).join(' tegen ')}. Gekozen: ${Object.keys(x.keus).length} van de ${x.wie.length}.`; b('Meteen beslissen', h('verder'), 'licht'); } }
    if (f === 'gum') { const w = S.weg; if (w.open) { u = `${nm(w.id)} was ${S.spelers.find(p => p.id === w.id).rol === 'snitch' ? 'een snitch!' : 'onschuldig.'}`; b(klaarNa ? 'Naar de einduitslag' : 'Start nacht ' + (S.nacht + 1), h('verder')); } else { u = 'Spannend… de onthulling komt vanzelf.'; b('Onthul nu', h('verder'), 'licht'); } }
    if (f === 'einde') {
      u = `${S.winnaar === 'snitches' ? 'De snitches' : 'De boeven'} winnen. ${S.winnaars.length ? S.winnaars.map(nm).join(', ') + ` ${S.winnaars.length === 1 ? 'krijgt' : 'krijgen elk'} ${eur(S.deel)}.` : ''} Iedereen mag weer praten.`;
      const kan = S.winnaars.map(i => G.stoel[i - 1]).filter(p => p && !p.test && !G.prijs[p.uid]); kan.forEach((p, i) => b('Cadeau voor ' + p.naam, () => vraagCadeau(p), i ? 'licht' : ''));
      b('Zelfde spelers opnieuw', () => klaar(true), kan.length ? 'licht' : ''); b('Nieuwe spelers', () => klaar(false), 'licht');
    }
    if (S.pauze) { L.length = 0; t = 'Pauze'; u = 'Het spel staat stil. De tijd loopt niet door.'; b('Verder spelen', pauze); }
    if (!S.pauze && !['lobby', 'einde'].includes(f)) b(zeker === 'stop' ? 'Zeker weten?' : 'Stop dit spel', vraagZeker('stop', () => klaar(true)), 'licht');
    for (const x of Rg.querySelectorAll('[data-vorm]')) x.setAttribute('aria-pressed', x.dataset.vorm === B.vorm && !B.licht.length); rg('lichtUit').hidden = !B.licht.length; for (const x of Rg.querySelectorAll('[data-host]')) x.setAttribute('aria-pressed', x.dataset.host === B.host);
    rg('regT').textContent = t; rg('pauzeK').hidden = ['lobby', 'einde'].includes(f); rg('pauzeK').textContent = S.pauze ? 'Verder spelen' : 'Pauze';
    const k = JSON.stringify([u, L.map(x => [x[0], x[2]]), S.seq, G.id, !!S.pauze]);
    if (k !== kK) { kK = k; const p = document.createElement('p'); p.textContent = u; rg('knoppen').replaceChildren(p, ...L.map(a => knop(...a))); }
    const kn = (id, tekst, aan) => { const e = rg(id); if (e.textContent !== tekst) e.textContent = tekst; e.classList.toggle('rood', !!aan); };
    kn('ikStil', ikStil ? 'Mijn microfoon weer aan' : 'Mijzelf dempen', ikStil); kn('dempAlle', alleStil() ? 'Iedereen weer laten praten' : 'Iedereen dempen', alleStil()); rg('dempAlle').hidden = !echte().length;
    rg('spT').textContent = `Spelers (${n})${queue.length ? `, ${queue.length} ${queue.length === 1 ? 'wacht' : 'wachten'}` : ''}`; rg('wacht').hidden = !lobby() && !queue.length;
    // de lijst met spelers. Een rol staat er pas bij als de stream hem ook kent.
    const v = V || beeld(); if (v.spelers.length !== G.stoel.length && lobby()) return bij();
    const lk = JSON.stringify([v.spelers, f, zeker, B.licht, G.stoel.map(p => [R[p.uid]?.niv || 0, p.stil, p.dicht, !p.test && !R[p.uid]?.conn])]); if (lk === lK) return; lK = lk;
    rg('lijstje').replaceChildren(...v.spelers.map((q, i) => {
      const p = G.stoel[i], d = document.createElement('div'), nmE = document.createElement('b'); if (!p) return d; d.style.setProperty('--k', q.kleur); nmE.textContent = `${i + 1}. ${q.naam}${!p.test && !R[p.uid]?.conn ? ' (weg)' : ''}`; d.append(nmE); d.classList.toggle('uit', q.staat !== 'vrij');
      const chip = (tekst, rol) => { const x = document.createElement('small'); x.textContent = tekst; if (rol) x.dataset.rol = rol; d.append(x); };
      if (q.rol && f === 'einde') chip(ROL[q.rol].replace('Undercover r', 'R'), q.rol); if (q.staat === 'cel') chip('vast'); if (q.staat === 'weg') chip(q.bleek || 'weg'); const nv = !p.test && R[p.uid]?.niv; if (nv) chip(NET[nv]);
      const aan = B.licht.includes(i + 1), gr = knop(aan ? 'Klein' : 'Groot', () => licht(i + 1), aan ? 'aan' : 'licht'); gr.title = 'Deze camera groot in beeld'; d.append(gr);
      if (f === 'lobby') d.append(knop('Eruit', () => opstaan(i), 'licht')); else if (q.staat !== 'weg' && f !== 'einde') d.append(knop(zeker === 'w' + q.id ? 'Zeker?' : 'Eruit', vraagZeker('w' + q.id, () => regel.host({ t: 'weg', id: q.id })), zeker === 'w' + q.id ? 'rood' : 'licht'));
      if (!p.test) { d.append(knop(p.stil ? 'Demp uit' : 'Demp', () => demp([p], !p.stil), p.stil ? 'rood' : 'licht')); d.append(knop(p.dicht ? 'Toon' : 'Verberg', () => { p.dicht = !p.dicht; mengen(); bij(); }, p.dicht ? 'rood' : 'licht')); }
      return d;
    }));
  }
  // de tijden en de buit
  const I = () => regel.S.inst, bewaarInst = () => ls.set('snitch.inst', Object.fromEntries(INST.map(k => [k, I()[k]])));
  rg('inst').append(...[['verhoor', 'Verhoor en stemmen', 20, 900], ['erbij', 'Seconden erbij', 5, 120], ['herstem', 'Herstemmen', 10, 300], ['sps', 'Steen, papier, schaar', 5, 60], ['snitch', 'Nacht: snitches', 10, 300], ['recherche', 'Nacht: rechercheur', 10, 300], ['advocaat', 'Nacht: advocaat', 10, 300], ['buit', 'De buit in euro', 1, 1e9]].map(([k, n, a, z]) => {
    const l = document.createElement('label'), c = document.createElement('input'); c.type = 'number'; c.id = 'in-' + k; c.min = a; c.max = z; c.value = I()[k];
    c.onchange = () => { c.value = Math.max(a, Math.min(z, +c.value || I()[k])); regel.host({ t: 'inst', inst: { [k]: +c.value } }); bewaarInst(); }; l.append(n, c); return l;
  }));
  rg('open').checked = I().open; rg('open').onchange = e => { regel.host({ t: 'inst', inst: { open: e.target.checked } }); bewaarInst(); e.target.blur(); };
  rg('intro').checked = ls.get('snitch.intro') !== false; rg('intro').onchange = e => { ls.set('snitch.intro', e.target.checked); e.target.blur(); };
  rg('samen').checked = samen; rg('samen').onchange = e => { samen = e.target.checked; ls.set('snitch.samen', samen); G.stoel.forEach(p => zend(R[p.uid]?.conn, samen ? moz.stand() : { t: 'moz', n: -1 })); e.target.blur(); };
  rg('rapport').onclick = async e => { e.currentTarget.blur(); const t = ['Verbindingsrapport De Snitch', new Date().toLocaleString('nl-NL'), navigator.userAgent, `tussenserver: ${turn?.naam || 'geen'}, spelers: ${G.stoel.length}, zuinig: ${zuinig}`, ...G.stoel.map(p => p.test ? '' : `${p.naam}: ${NET[R[p.uid]?.niv || 0]}, ${R[p.uid]?.net?.tekst || 'geen meting'}, ${R[p.uid]?.conn?.wat || ''}`).filter(Boolean), '', ...dagboek.slice(-250)].join('\n'); try { await (Rg.ownerDocument.defaultView || window).navigator.clipboard.writeText(t); zeg('Het rapport staat op je klembord. Plak het in de chat.'); } catch { zeg('Kopiëren lukte niet. Klik eerst in dit venster en probeer het opnieuw.'); } };
  rg('vol').value = KLANK.vol; rg('vol').oninput = () => KLANK.zetVolume(+rg('vol').value); rg('vol').onchange = e => e.target.blur();
  rg('mvol').value = KLANK.mvol; rg('mvol').oninput = () => KLANK.zetMuziek(+rg('mvol').value); rg('mvol').onchange = e => e.target.blur();

  /* ---------- beeld, muziek, geluiden en effecten ---------- */
  const alle = s => Rg.querySelectorAll(s);
  for (const x of alle('[data-vorm]')) x.onclick = () => { x.blur(); zetBeeld({ vorm: x.dataset.vorm, licht: [] }); };
  for (const x of alle('[data-host]')) x.onclick = () => { x.blur(); zetBeeld({ host: x.dataset.host, licht: x.dataset.host === 'groot' ? [0] : B.licht.filter(Boolean) }); };
  rg('lichtUit').onclick = e => { e.currentTarget.blur(); zetBeeld({ licht: [], host: B.host === 'groot' ? 'gewoon' : B.host }); }; rg('namen').checked = B.namen; rg('namen').onchange = e => { zetBeeld({ namen: e.target.checked }); e.target.blur(); };
  for (const x of alle('[data-fx]')) x.onclick = () => { x.blur(); KLANK.wek(); toneel.effect(x.dataset.fx); };
  for (const x of alle('[data-snd]')) x.onclick = () => { x.blur(); KLANK.wek(); if (!KLANK.snd(x.dataset.snd)) setTimeout(() => KLANK.snd(x.dataset.snd), 500); };
  rg('stop').onclick = e => { e.currentTarget.blur(); for (const n in GELUID) if (!GELUID[n].lus) KLANK.stil(n, .1); };
  rg('muz').append(new Option('Past bij het moment', 'auto'), new Option('Geen muziek', ''), ...Object.entries({ wacht: 'Wachtkamer', nacht: 'Nacht', sluip: 'Spanning', verhoor: 'Verhoor', haast: 'Haast', duel: 'Duel', einde: 'Afloop' }).map(([k, n]) => new Option(n, k)));
  rg('muz').onchange = e => { KLANK.wek(); KLANK.kiesMuziek(e.target.value === 'auto' ? null : e.target.value); e.target.blur(); };
  rg('versies').append(...Object.keys(C.geluid).filter(k => GELUID[k]).map(k => { const d = document.createElement('div'), n = document.createElement('span'); n.textContent = GELUID[k].wat; const bs = ['A', 'B'].map(v => { const b = knop(v, () => { KLANK.kiesVersie(k, v); bs.forEach(x => x.setAttribute('aria-pressed', x.textContent === v)); KLANK.stil(k, .05); clearTimeout(d._t); if (!GELUID[k].lus) d._t = setTimeout(() => KLANK.snd(k), 400); }, 'licht'); b.setAttribute('aria-pressed', KLANK.versie(k) === v); return b; }); d.append(n, ...bs); return d; }));

  const toets = e => {
    const a = e.target.ownerDocument?.activeElement; if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(a?.tagName)) return; KLANK.wek();
    if (e.code === 'Space') { e.preventDefault(); a?.blur?.(); Rg.querySelector('#knoppen .knop:not(.licht):not(.rood)')?.click(); }
    const vm = { Digit1: 'scene', Digit2: 'groot', Digit3: 'uit' }[e.code]; if (vm) zetBeeld({ vorm: vm, licht: [] });
    if (e.code === 'KeyM') dempAlle(); if (e.code === 'KeyJ') dempIk(); if (e.code === 'KeyP') pauze();
  };
  addEventListener('keydown', toets); addEventListener('pointerdown', () => { KLANK.wek(); toneel.veld.querySelectorAll('video').forEach(v => { if (v.srcObject && v.paused) v.play().catch(() => { }); }); });
  let muisT; addEventListener('mousemove', () => { document.body.classList.add('muis'); clearTimeout(muisT); muisT = setTimeout(() => document.body.classList.remove('muis'), 3000); });
  el('vol_').onclick = e => { e.currentTarget.blur(); if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => { }); };
  document.addEventListener('fullscreenchange', () => { el('vol_').textContent = document.fullscreenElement ? 'Klein scherm' : 'Volledig scherm'; });

  /* ---------- de bediening in een los venster ---------- */
  let venster = null;
  const terugHalen = () => { if (Rg.ownerDocument !== document) el('studio').insertBefore(Rg, el('hoek')); venster = null; document.body.classList.remove('los'); el('openRegie').hidden = false; };
  window.snitchRegie = w => {
    if (venster && venster !== w && !venster.closed) return; venster = w; w.document.body.append(Rg); document.body.classList.add('los'); el('openRegie').hidden = true;
    w.addEventListener('keydown', toets); w.addEventListener('pointerdown', () => KLANK.wek()); w.addEventListener('pagehide', () => { if (venster === w) terugHalen(); }); w.document.title = 'Regie – De Snitch';
  };
  setInterval(() => { if (venster?.closed) terugHalen(); }, 1000);
  function openRegie() {
    if (venster && !venster.closed) return venster.focus(); const p = ls.get('snitch.venster') || {}, b = p.w > 300 ? p.w : Math.min(1100, screen.availWidth), h = p.h > 300 ? p.h : Math.min(900, screen.availHeight - 60);
    let w = null; try { w = window.open('regie.html', 'kasmi-regie', `popup,width=${b},height=${h},left=${p.x ?? (screen.availLeft || 0) + 20},top=${p.y ?? (screen.availTop || 0) + 20}`); } catch { }
    if (!w) zeg('Je browser hield het venster tegen. Sta pop-ups toe voor deze site en klik op "Open het regiepaneel los".');
  }
  el('openRegie').onclick = e => { e.currentTarget.blur(); openRegie(); };

  /* ---------- cadeau voor wie de buit wint ---------- */
  let voorWie = null;
  function vraagCadeau(p) { voorWie = p; rg('cadEerder').replaceChildren(...(ls.get('milli.cadeaus') || []).map(c => new Option(c))); rg('cadWie').textContent = 'Wat krijgt ' + p.naam + '?'; rg('cadWat').value = ''; rg('cadeau').hidden = false; rg('cadWat').focus(); }
  rg('cadNiet').onclick = () => { rg('cadeau').hidden = true; };
  rg('cadeau').onsubmit = async e => {
    e.preventDefault(); const p = rg('cadWat').value.trim(), g = G, w = voorWie; if (!p || !w || geeft) return rg('cadWat').focus(); geeft = true;
    try { await spel.geefCadeau(g.id + stoelVan(w.uid), w.uid, w.naam, p); g.prijs[w.uid] = p; rg('cadeau').hidden = true; zeg(`${w.naam} krijgt: ${p}`); ls.set('milli.cadeaus', [p, ...(ls.get('milli.cadeaus') || []).filter(x => x !== p)].slice(0, 12)); }
    catch (err) { console.error(err); zeg('Het cadeau is niet opgeslagen. Probeer het opnieuw.'); } geeft = false; bij();
  };

  /* ---------- proefversie: het scherm van één speler ernaast ---------- */
  function toonProef() {
    const sel = el('wie'), k = G.stoel.map(p => p.naam).join(); if (sel._k !== k) { sel._k = k; sel.replaceChildren(...G.stoel.map((p, i) => new Option(`${i + 1}. ${p.naam}`, i + 1))); proefId = Math.min(proefId, G.stoel.length) || 1; sel.value = proefId; }
    if (!G.stoel.length) return proef.wis();
    proef.toon(lobby() ? { ...regel.beeld(false), spelers: V.spelers, ik: null } : regel.voor(proefId));
  }

  /* ---------- openen ---------- */
  const laad3D = () => { KLANK.laad(); el('ladenT').textContent = 'De studio wordt opgebouwd…'; return toneel.laad(q => { el('balk').value = q; }).catch(e => { console.error(e); zeg('Het 3D-beeld kon niet laden. Het spel werkt wel. Ververs de pagina om het nog eens te proberen.'); }); };
  const toon = id => { for (const x of ['laden', 'ipKeus', 'klaarK']) el(x).hidden = x !== id; };
  if (DEMO) {
    document.body.classList.add('demo'); el('hoek').hidden = true; rg('camInst').hidden = true; el('proef').hidden = false;
    // het voorbeeldscherm draait in een eigen venstertje (meekijk.html), met dezelfde lichte 3D als bij een echte speler
    const pw = () => el('toneelP').contentWindow?.meekijk; proef = { toon: v => pw()?.toon(v), wis: () => pw()?.wis(), praat: l => pw()?.praat(l), maten() { } }; window.meekijkDoe = a => { KLANK.wek(); regel.doe(proefId, a); }; window.meekijkKlaar = () => toonProef(); el('toneelP').src = 'meekijk.html?v=42';
    el('wie').onchange = e => { proefId = +e.target.value; bij(); }; zelfE.onchange = bij;
    await laad3D(); el('start').hidden = true; el('studio').hidden = false; toneel.maten(); proef.maten(); testers(8); toneel.zetStand(B); bij(); window.snitchDemo = { regel, toneel, zetBeeld, testers, opstaan, begin, get G() { return G; } };
    addEventListener('pointerdown', () => KLANK.wek(), { once: true });
    return;
  }
  const inst = await spel.leesInstelling('turn').catch(() => null);
  const turns = inst?.lijst || (inst?.tn && inst.tu ? [{ naam: 'Metered', krap: true, tn: inst.tn, tw: inst.tw, tu: inst.tu }] : []);
  if (!turns.length && !ls.get('milli.zonderIp')) { toon('ipKeus'); await new Promise(ok => { el('ipZo').onclick = () => { ls.set('milli.zonderIp', true); ok(); }; }); }
  // Deze klik is ook nodig om het geluid van de spelers te mogen doorgeven en om het losse venster te mogen openen
  await new Promise(ok => { toon('klaarK'); el('kOpen').focus(); el('klaarK').onsubmit = e => { e.preventDefault(); KLANK.wek(); openRegie(); ok(); }; });
  toon('laden'); await laad3D(); el('start').hidden = true; el('studio').hidden = false; toneel.maten(); toneel.zetStand(B);
  bij(); spel.spelers(l => { spelers = l; koppel(); rij(); }); spel.zetten(l => { zetten = l; koppel(); rij(); }); pakCam().catch(camStuk);

  // Tussenserver die Nabils IP-adres verbergt: dezelfde instellingen als Wie wil een Millie
  const ijs = t => ({ iceServers: [{ urls: t.tu.split(' '), username: t.tn, credential: t.tw }], iceTransportPolicy: 'relay' });
  async function relayOk(config) { let ok = false, pc; try { pc = new RTCPeerConnection(config); pc.createDataChannel('t'); await new Promise(async r => { setTimeout(r, 10000); pc.onicecandidate = e => { if (e.candidate?.candidate.includes('typ relay')) { ok = true; r(); } }; await pc.setLocalDescription(await pc.createOffer()); }); } catch (e) { console.error(e); } pc?.close(); return ok; }
  if (turns.length) { const ok = await Promise.all(turns.map(t => relayOk(ijs(t)))), w = turns.filter((t, i) => ok[i]); turn = w.find(t => !t.krap) || w[0] || null; krap = !!turn?.krap; }
  if (!turns.length) st('stIp', null, 'IP-adres niet verborgen');
  else { st('stIp', !!turn, turn ? 'IP-adres verborgen via ' + turn.naam : 'Tussenserver onbereikbaar'); if (!turn) zeg('Spelers kunnen nu niet verbinden. Je gratis data is waarschijnlijk op. Check in Wie wil een Millie bij Verbinding instellen.'); else if (krap) zeg('Let op: je speelt op het kleine gratis plan van ' + turn.naam + '. Met zoveel camera\'s is dat snel op. Stel in Wie wil een Millie ExpressTURN in.'); }
  start(turn || turns[0] ? ijs(turn || turns[0]) : { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] });
  addEventListener('beforeunload', e => { if (!['lobby', 'einde'].includes(fase())) e.preventDefault(); });
}
