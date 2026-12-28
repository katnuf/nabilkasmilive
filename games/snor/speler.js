// Kant van de kijker. Nabil bepaalt alles: je krijgt hier alleen jouw eigen rol en wat iedereen mag zien.
const el = id => document.getElementById(id);
export default function (spel) {
  let stream, peer, conn, call, camBezig = false, hostId = null, laatst = 0, mag = true, tm, maat = SNOR.beeld[0], inSpel = false, wek;
  const fout = t => { el('foutS').textContent = t; el('foutS').hidden = !t; };
  const send = m => { if (conn?.open) conn.send(m); };
  const vertel = k => { try { parent.spelKlaar(k); } catch { } };
  speler = true; doe = a => send({ t: 'doe', a });
  /* ---------- de show op je eigen scherm: dezelfde studio als bij Nabil, met iedereen uit het verzamelbeeld ----------
     Staand: iedereen bovenin en je eigen scherm onderin. Liggend of op een computer: links de studio, rechts je eigen scherm. */
  const bd = document.body.classList; let show = false, knipT = -1, introW = 0;
  el('hostcam').querySelector('video').remove(); el('hostcam').querySelector('svg').insertAdjacentHTML('afterend', '<canvas data-mz="0"></canvas>'); MZ.eigen = el('vIk'); MZ.bron = el('moz');
  try { oorAan = localStorage.getItem('snor.oor') !== '0'; } catch { } vol = 26; mvol = 12;
  function richting() {
    if (!show) return; const st = innerWidth < innerHeight * 1.12; if (st === opTel && (bd.contains('sta') || bd.contains('lig'))) return schaal(); stopFilm(); opTel = st; bd.toggle('sta', st); bd.toggle('telv', st); bd.toggle('lig', !st);
    const d = design; design = ''; if (d) zetDesign(d); laadFilm(); rijKey = ''; schikK = ''; el('scherm').classList.remove('vol_'); el('scherm').style.top = ''; schaal(); if (V) teken();
  }
  function toonShow(aan) { if (show === aan) return; show = aan; bd.toggle('spl', aan); bd.toggle('zit', aan); el('studio').hidden = !aan; if (aan) richting(); else { stopFilm(); muziek(null); bd.remove('sta', 'lig', 'telv'); V = null; el('scherm').classList.remove('vol_'); el('scherm').style.top = ''; } }
  function teken() { studio(); telefoon(); schik(); tekenMoz(); }
  addEventListener('resize', richting); new ResizeObserver(() => { if (show && opTel && V) schik(); }).observe(el('scherm'));
  // Tik op iemand om hem groot te zien, en nog een keer om terug te gaan
  el('st').addEventListener('click', e => { const b = e.target.closest('.sp, #hostcam'); if (!b || !show) return; const id = b.id === 'hostcam' ? 0 : +b.id.slice(2); tikId = tikId === id ? null : id; schik(); });
  // De camera's bijtekenen: vlot als er gepraat wordt, rustig tijdens een spel (dan zijn ze klein) en niet als er een film overheen ligt zonder camera's
  let laatstB = 0; const beeldje = () => { const t = performance.now(), klein = opTel && V && !V.pauze && ['spel', 'test', 'rol'].includes(V.fase); if (!show || document.hidden || t - laatstB < (klein ? 115 : 55) || filmNu && !filmDoek.length && !document.querySelector('#film canvas')) return; laatstB = t; tekenMoz(); }; if ('requestVideoFrameCallback' in HTMLVideoElement.prototype) { const f = () => { beeldje(); MZ.bron.requestVideoFrameCallback(f); }; MZ.bron.requestVideoFrameCallback(f); } setInterval(() => { if (MZ.bron.paused || !MZ.bron.videoWidth || !('requestVideoFrameCallback' in MZ.bron)) beeldje(); }, 66);
  // Tijdens de intro staat je microfoon even uit, anders hoort iedereen het geluid van jouw speaker erdoorheen
  const micStil = () => { const t = stream?.getAudioTracks()[0]; if (t) t.enabled = filmNu !== 'intro'; }; setInterval(micStil, 250);
  function zien(v) {
    const s = v.sh || {}; V = P = v; el('hostcam').classList.toggle('stil', !!s.m); telId = MZ.ik = v.ik.id; off = v.nu - Date.now(); MZ.uit = Object.fromEntries(v.spelers.filter(p => p.dicht || p.camUit || p.los && p.id !== v.ik.id).map(p => [p.id, 1])); if (!TIK.includes(v.fase) && !v.pauze) tikId = null;
    toonShow(true); animAan = !!s.a && !RUSTIG; if (s.d) { zetDesign(s.d); } if (knipT !== s.k) { if (knipT >= 0) knip(); knipT = s.k; } teken();
    if ((s.i || 0) !== introW) { const was = introW; introW = s.i || 0; if (introW) speelFilm('intro', introW - off); else if (filmNu === 'intro' && nu() - was < INTRO - 200) { stopFilm(); stil('intro', .3); stil('naam', .1); } }
  }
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
  // Staat je camera stil (een belletje, even een andere app)? Dan starten we hem opnieuw, zonder de verbinding te verbreken.
  async function camOpnieuw() {
    if (camBezig || !stream || !mag) return; camBezig = true;
    try { const s = await openCam(), oud = stream; stream = s; bewaak(); luister(); film(el('vIk'), s); for (const x of call?.peerConnection?.getSenders() || []) { const t = s.getTracks().find(t => t.kind === x.track?.kind); if (t) await x.replaceTrack(t); } oud.getTracks().forEach(t => t.stop()); if (call?.peerConnection) begrens(call.peerConnection, maat); el('camTerug')?.remove(); send({ t: 'cam', ok: true, zelfde: true }); } catch (e) { console.warn('Camera:', e); }
    camBezig = false;
  }
  const stuk_ = () => stream?.getTracks().some(t => t.readyState === 'ended' || t.muted);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || !stream) return; for (const a of [el('aIk'), MZ.bron, MZ.eigen]) if (a.srcObject && a.paused) a.play().catch(() => { }); setTimeout(() => { if (stuk_()) camOpnieuw(); }, 1500); if (inSpel && Date.now() - laatst > 7000) { laatst = Date.now(); clearTimeout(tm); if (peer?.open) maakConn(); else opnieuw(); } });
  addEventListener('online', () => { if (stream && mag && Date.now() - laatst > 5000) opnieuw(); });
  // Het scherm van je telefoon mag niet uitgaan tijdens het spel
  const wakker = async () => { try { if (mag && document.visibilityState === 'visible') wek = await navigator.wakeLock?.request('screen'); } catch { } };
  document.addEventListener('visibilitychange', wakker);
  el('formS').addEventListener('submit', async e => {
    e.preventDefault(); fout(''); el('meeS').disabled = true; maakOor(); wakeAudio();
    try { document.documentElement.requestFullscreen?.().catch(() => { }); } catch { }
    try { stream = await openCam(); } catch (err) { el('meeS').disabled = false; return fout(camFout(err)); } onthoud(true);
    bewaak(); luister(); film(el('vIk'), stream); el('start').hidden = true; el('speel').hidden = false; wakker(); wacht('Nabil zet de kapperszaak klaar…'); verbind();
  });
  /* ---------- roepen: Het Doolhof stuur je met je stem ----------
     Het maakt niet uit wat je zegt: elk hard geluid boven je eigen achtergrondgeluid telt als één keer drukken. */
  // Viel de pagina weg of heb je hem ververst terwijl je meedeed? Dan doe je vanzelf weer mee, zonder alles opnieuw aan te klikken.
  const SM = 'snor.mee', onthoud = aan => { try { aan ? sessionStorage.setItem(SM, JSON.stringify({ sid: spel.sid, t: Date.now() })) : sessionStorage.removeItem(SM); } catch { } }; let terug = false;
  try { const o = JSON.parse(sessionStorage.getItem(SM)); terug = o?.sid === spel.sid && Date.now() - o.t < 4 * 3600e3; } catch { }
  if (terug) { el('ok1').checked = true; el('meeS').textContent = 'Weer meedoen'; setTimeout(() => { if (!stream && !el('meeS').disabled) el('formS').requestSubmit(); }, 300); }
  const watIsDit = () => `${/iPhone|iPad|Android|Windows|Mac/.exec(navigator.userAgent)?.[0] || '?'} ${/(?:CriOS|FxiOS|Firefox|Edg|SamsungBrowser|Chrome|Version)\/[\d]+/.exec(navigator.userAgent)?.[0] || ''} ${innerWidth}x${innerHeight}${terug ? ', kwam terug' : ''}`;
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

  function wacht(t, klaar = true) { P = null; if (klaar) toonShow(false); wachtTekst = t; if (klaar) { inSpel = false; vertel(true); } telefoon(); }
  function net(weg) { el('netw').hidden = !weg; }
  let vT; function verbind() {
    peer = new Peer(SNOR.broker);
    peer.on('open', async id => { try { await spel.stuurZet('peer', id); } catch (e) { console.error(e); meld('Je doet niet (meer) mee aan dit spel.'); return; } if (hostId) maakConn(); });
    peer.on('disconnected', () => setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000));
    peer.on('error', e => { console.warn('Peer:', e.type); if (peer.destroyed) { clearTimeout(vT); vT = setTimeout(verbind, 3000); } else if (e.type === 'peer-unavailable') opnieuw(); });
    peer.on('call', c => {
      if (c.peer !== hostId) return c.close();   // alleen Nabil mag bellen
      call?.close(); call = c; if (Array.isArray(c.metadata?.maat)) maat = c.metadata.maat; c.answer(stream); const pc = c.peerConnection;
      pc.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'connected') begrens(pc, maat); });
      c.on('stream', s => { if (c !== call) return; const a = el('aIk'); a.srcObject = new MediaStream(s.getAudioTracks()); a.play().catch(() => { }); MZ.bron.srcObject = new MediaStream(s.getVideoTracks()); MZ.bron.play().catch(() => { }); try { ander?.stop(); ander = meet(s); } catch { ander = null; } });
    });
  }
  addEventListener('pointerdown', () => { wakeAudio(); for (const a of [el('aIk'), MZ.bron, MZ.eigen]) if (a.srcObject && a.paused) a.play().catch(() => { }); });
  function maakConn() {
    clearTimeout(tm); const oud = conn; conn = null; try { oud?.close(); } catch { } if (!hostId || !mag) return;
    const c = conn = peer.connect(hostId, { reliable: true });
    tm = setTimeout(() => { if (c === conn && !c.open) { if (!inSpel) wacht('Verbinden met Nabil lukt nog niet, we blijven proberen…'); opnieuw(); } }, 12000);
    c.on('open', () => { clearTimeout(tm); laatst = Date.now(); net(false); c.send({ t: 'join', wat: watIsDit(), media: call?.peerConnection?.connectionState === 'connected' && inSpel }); });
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
    if (m.t === 'weg') { mag = false; onthoud(false); stream.getTracks().forEach(t => t.stop()); wek?.release?.(); el('ikcam').hidden = true; net(false); wacht('Je zit deze ronde niet in het spel. Kijk mee op Twitch!'); conn.close(); return; }
    if (m.t === 'queue') return wacht(m.bezig ? 'Er is een spel bezig. Blijf hier voor het volgende!' : 'Blijf hier, Nabil kiest wie er mee mag doen!');
    if (m.t === 'stoel') { inSpel = true; vertel(false); wachtTekst = m.n < SNOR.min ? 'Je doet mee! We wachten nog op spelers.' : 'Je doet mee! Nabil begint zo.'; return P?.ik ? telefoon() : wacht(wachtTekst, false); }
    if (m.t === 'moz') return mozNieuw(m);
    if (m.t === 'camhulp') { if (document.visibilityState === 'visible') camOpnieuw(); return; }
    if (m.t === 'pr') { const l = m.l || []; praat = new Set(l); document.querySelectorAll('.sp').forEach(e => e.classList.toggle('praat', praat.has(+e.id.slice(2)))); el('hostcam').classList.toggle('praat', praat.has(0)); return; }
    if (m.t === 'maat') { maat = m.m; const pc = call?.peerConnection; if (pc?.connectionState === 'connected') begrens(pc, maat); return; }
    if (m.t === 'kijk') { clearInterval(mee); mee = m.aan ? setInterval(meeSturen, 90) : 0; meeOud = ''; return; }
    if (m.t === 'klaar') { if (m.prijs) { onthoud(false); vertel(true); try { parent.naarLobby(); } catch { } } return; }
    if (m.t !== 'V' || !m.v?.ik) return;
    if (m.v.game?.erbij && !plak(m.v.game)) return send({ t: 'alles' });
    if (!inSpel) { inSpel = true; vertel(false); }
    zien(m.v);
  }
}
