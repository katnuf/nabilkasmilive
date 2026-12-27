// Kant van de kijker. Nabil bepaalt alles: je krijgt hier alleen jouw eigen rol en wat iedereen mag zien.
const el = id => document.getElementById(id);
export default function (spel) {
  let stream, peer, conn, call, hostId = null, laatst = 0, mag = true, tm, maat = SNOR.beeld[0], inSpel = false, wek;
  const fout = t => { el('foutS').textContent = t; el('foutS').hidden = !t; };
  const send = m => { if (conn?.open) conn.send(m); };
  const vertel = k => { try { parent.spelKlaar(k); } catch { } };
  speler = true; doe = a => send({ t: 'doe', a });
  el('laden').hidden = true; el('formS').hidden = false;
  document.querySelectorAll('[data-lobby]').forEach(b => { b.onclick = () => { try { parent.naarLobby(); } catch { } }; });

  // Alleen Nabil kan de stand schrijven, dus dit adres is echt van hem.
  spel.stand(s => { const id = typeof s?.peer === 'string' ? s.peer : null; if (id === hostId) return; hostId = id; if (peer?.open) maakConn(); });

  const bewaak = () => stream.getTracks().forEach(t => t.addEventListener('ended', camWeg));
  function camWeg() {
    send({ t: 'cam', ok: false }); if (el('camTerug')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'knop'; b.id = 'camTerug'; b.textContent = 'Zet je camera weer aan';
    b.onclick = async () => { try { stream.getTracks().forEach(t => t.stop()); stream = await openCam(); bewaak(); luister(); film(el('vIk'), stream); b.remove(); send({ t: 'cam', ok: true }); } catch (e) { meld(camFout(e)); } };
    document.body.append(b);
  }
  // Het scherm van je telefoon mag niet uitgaan tijdens het spel
  const wakker = async () => { try { if (mag && document.visibilityState === 'visible') wek = await navigator.wakeLock?.request('screen'); } catch { } };
  document.addEventListener('visibilitychange', wakker);
  el('formS').addEventListener('submit', async e => {
    e.preventDefault(); fout(''); el('meeS').disabled = true; maakOor();
    try { document.documentElement.requestFullscreen?.().catch(() => { }); } catch { }
    try { stream = await openCam(); } catch (err) { el('meeS').disabled = false; return fout(camFout(err)); }
    bewaak(); luister(); film(el('vIk'), stream); el('start').hidden = true; el('speel').hidden = false; wakker(); wacht('Nabil zet de kapperszaak klaar…'); verbind();
  });
  /* ---------- roepen: Het Doolhof stuur je met je stem ----------
     Het maakt niet uit wat je zegt: elk hard geluid boven je eigen achtergrondgeluid telt als één keer drukken. */
  let oor = null, ctx, gev = +(localStorage.getItem('snor.gev') ?? 55);
  const db = a => { const b = new Float32Array(a.fftSize); a.getFloatTimeDomainData(b); let s = 0; for (const x of b) s += x * x; return Math.max(-90, 10 * Math.log10(s / b.length + 1e-9)); };
  function meet(s) { const q = ctx.createMediaStreamSource(new MediaStream(s.getAudioTracks())), h = ctx.createBiquadFilter(), a = ctx.createAnalyser(), g = ctx.createGain(); h.type = 'highpass'; h.frequency.value = 140; a.fftSize = 1024; g.gain.value = 0; q.connect(h).connect(a).connect(g).connect(ctx.destination); return { a, stop: () => { q.disconnect(); g.disconnect(); } }; }
  const maakOor = () => { try { ctx ||= new AudioContext(); ctx.resume(); } catch { } };
  function luister() { try { oor?.stop(); oor = meet(stream); oor.vloer = -60; oor.piek = -44; } catch (e) { console.error(e); oor = null; } }
  // Kijkt Nabil met jou mee? Dan stuurt je telefoon door wat je aan het doen bent, ook voordat je het inlevert.
  let meting = null, roepN = 0, mee = 0, meeOud = '';
  function meeSturen() {
    if (!mee || P?.fase !== 'spel') return; const pad = document.querySelector('#scherm .pad'), l = { r: roepN };
    if (U.v !== null && U.v !== undefined) l.v = U.v; if (U.vak) l.vak = U.vak; if (U.k) l.k = U.k; if (el('mNiv') && meting) l.n = meting;
    if (pad && duim.aan) { const b = pad.getBoundingClientRect(); l.d = [+((duim.x - b.left) / b.width).toFixed(3), +((duim.y - b.top) / b.height).toFixed(3)]; }
    const s = JSON.stringify(l); if (s !== meeOud) { meeOud = s; send({ t: 'live', l }); }
  }
  let ander = null, los = true, hard = 0, laatstR = 0;
  setInterval(() => {
    if (!oor) return; if (ctx.state === 'suspended') ctx.resume();
    const n = db(oor.a); oor.vloer += (n - oor.vloer) * (n < oor.vloer ? .15 : .004); oor.vloer = Math.max(-72, Math.min(-36, oor.vloer));
    // praten de anderen net door je speaker? Dan moet je zelf iets harder zijn, anders druk je door hun stem
    // en wie net hard riep, moet dat blijven doen: zacht gepraat op de achtergrond telt dan niet mee
    oor.piek = Math.max(n, oor.piek - .02, -44);
    const grens = Math.max(-50, oor.vloer + 27 - gev * .2, oor.piek - 5 - gev * .12) + (ander && db(ander.a) > -40 ? 4 : 0), nu = Date.now();
    hard = n > grens ? hard + 1 : 0; if (n < grens - 4) los = true;
    const vak = el('roep'), niv = el('mNiv'); if (!vak || !niv) return;
    const pr = x => Math.max(0, Math.min(100, (x + 68) / 58 * 100)); meting = [Math.round(pr(n)), Math.round(pr(grens))]; niv.style.width = pr(n) + '%'; el('mGrens').style.left = pr(grens) + '%';
    const s = el('gev'); if (s && !s.dataset.ok) { s.dataset.ok = 1; s.value = gev; s.oninput = () => { gev = +s.value; try { localStorage.setItem('snor.gev', gev); } catch { } }; }
    if (hard < 2 || !los || nu - laatstR < 200) return; los = false; laatstR = nu; roepN++;
    vak.classList.add('aan'); setTimeout(() => vak.classList.remove('aan'), 260); if (vak.dataset.a && P?.fase === 'spel') { doe(JSON.parse(vak.dataset.a)); navigator.vibrate?.(30); }
  }, 30);

  function wacht(t, klaar = true) { P = null; wachtTekst = t; if (klaar) { inSpel = false; vertel(true); } telefoon(); }
  function net(weg) { el('netw').hidden = !weg; }
  function verbind() {
    peer = new Peer(SNOR.broker);
    peer.on('open', async id => { try { await spel.stuurZet('peer', id); } catch (e) { console.error(e); meld('Je doet niet (meer) mee aan dit spel.'); return; } if (hostId) maakConn(); });
    peer.on('disconnected', () => setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000));
    peer.on('error', e => { if (peer.destroyed) setTimeout(verbind, 4000); else if (e.type === 'peer-unavailable') opnieuw(); });
    peer.on('call', c => {
      if (c.peer !== hostId) return c.close();   // alleen Nabil mag bellen
      call?.close(); call = c; if (Array.isArray(c.metadata?.maat)) maat = c.metadata.maat; c.answer(stream); const pc = c.peerConnection;
      pc.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'connected') begrens(pc, maat); });
      c.on('stream', s => { if (c !== call) return; const a = el('aIk'); a.srcObject = new MediaStream(s.getAudioTracks()); a.play().catch(() => { }); try { ander?.stop(); ander = meet(s); } catch { ander = null; } });
    });
  }
  addEventListener('pointerdown', () => { const a = el('aIk'); if (a.srcObject && a.paused) a.play().catch(() => { }); });
  function maakConn() {
    clearTimeout(tm); const oud = conn; conn = null; try { oud?.close(); } catch { } if (!hostId || !mag) return;
    const c = conn = peer.connect(hostId, { reliable: true });
    tm = setTimeout(() => { if (c === conn && !c.open) { if (!inSpel) wacht('Verbinden met Nabil lukt nog niet, we blijven proberen…'); opnieuw(); } }, 12000);
    c.on('open', () => { clearTimeout(tm); laatst = Date.now(); net(false); c.send({ t: 'join' }); });
    c.on('data', m => { if (c === conn) ontvang(m); }); c.on('close', () => { if (c === conn) opnieuw(); });
  }
  function opnieuw() { if (!mag) return; net(inSpel); clearTimeout(tm); tm = setTimeout(() => { if (peer.open) maakConn(); else opnieuw(); }, 3000); }
  setInterval(() => { if (!conn?.open) return; send({ t: 'hi' }); if (Date.now() - laatst > 20000) { laatst = Date.now(); opnieuw(); } }, 4000);
  addEventListener('pagehide', () => { try { conn?.close(); } catch { } });

  // Van een tekening komt alleen binnen wat er nieuw bij is
  let tek = { k: '', l: [] };
  function plak(g) {
    const x = g.erbij; delete g.erbij; if (tek.k !== x.k) tek = { k: x.k, l: [] };
    if (x.i === undefined) { g.lijn = tek.l; return true; }
    if (x.i > tek.l.length || (x.p && (tek.l[x.i]?.p.length || 0) < x.p)) return false;
    x.l.forEach((l, j) => { const n = x.i + j; if (!j && x.p) tek.l[n] = { k: l.k, p: [...tek.l[n].p.slice(0, x.p), ...l.p] }; else tek.l[n] = l; }); g.lijn = tek.l; return true;
  }
  function ontvang(m) {
    laatst = Date.now();
    if (m.t === 'weg') { mag = false; stream.getTracks().forEach(t => t.stop()); wek?.release?.(); el('ikcam').hidden = true; net(false); wacht('Je zit deze ronde niet in het spel. Kijk mee op Twitch!'); conn.close(); return; }
    if (m.t === 'queue') return wacht(m.bezig ? 'Er is een spel bezig. Blijf hier voor het volgende!' : 'Blijf hier, Nabil kiest wie er mee mag doen!');
    if (m.t === 'stoel') { inSpel = true; vertel(false); return wacht(m.n < SNOR.min ? 'Je doet mee! We wachten nog op spelers.' : 'Je doet mee! Nabil begint zo.', false); }
    if (m.t === 'maat') { maat = m.m; const pc = call?.peerConnection; if (pc?.connectionState === 'connected') begrens(pc, maat); return; }
    if (m.t === 'kijk') { clearInterval(mee); mee = m.aan ? setInterval(meeSturen, 90) : 0; meeOud = ''; return; }
    if (m.t === 'klaar') { if (m.prijs) { vertel(true); try { parent.naarLobby(); } catch { } } return; }
    if (m.t !== 'V' || !m.v?.ik) return;
    if (m.v.game?.erbij && !plak(m.v.game)) return send({ t: 'alles' });
    if (!inSpel) { inSpel = true; vertel(false); }
    P = m.v; telId = P.ik.id; off = P.nu - Date.now(); telefoon();
  }
}
