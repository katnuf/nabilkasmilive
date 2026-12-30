// Kant van de speler. Nabil bepaalt alles: je krijgt hier alleen jouw eigen rol en wat iedereen mag zien.
// Opgezet zoals Wie is de Snor: één verbinding met Nabil, met daarin het geluid dat jij mag horen en één beeld met alle camera's.
const el = id => document.getElementById(id);
export default function (spel) {
  let stream, peer, conn, call, camBezig = false, hostId = null, laatst = 0, mag = true, tm, maat = SNITCH.beeld[0], inSpel = false, wek, V = null, wachtTekst = 'Nabil zet het spel klaar…';
  const fout = t => { el('foutS').textContent = t; el('foutS').hidden = !t; };
  const send = m => { if (conn?.open) conn.send(m); };
  const vertel = k => { try { parent.spelKlaar(k); } catch { } };
  KLANK.alsTelefoon(); MZ.eigen = el('vIk'); MZ.bron = el('moz');
  const toneel = maakToneel(el('toneelS'), {
    soort: 'speler', geluid: true, animatie: aan => aan ? animaties(true) : animatiesUit('zelf'), doe: a => send({ t: 'doe', a }), wachtTekst: () => wachtTekst,
    cam: id => `<canvas data-mz="${id}"></canvas>`,
    status: id => { const p = V?.spelers.find(q => q.id === id); return !p ? '' : p.dicht ? 'Even verborgen' : p.los && id !== (V.ik?.id || V.stoel) ? 'Even weg…' : p.camUit ? 'Camera uit' : ''; },
    stil: id => id ? !!V?.spelers.find(q => q.id === id)?.stil : !!V?.nabilStil
  });
  // De animaties draaien op het toestel van de speler zelf. Viel de pagina de vorige keer om terwijl ze liepen, of heb je ze uitgezet, dan blijven ze uit.
  const S3 = 'snitch.3d', merk3 = w => { try { sessionStorage.setItem(S3, w); } catch { } }; let was3 = null; try { was3 = sessionStorage.getItem(S3); } catch { }
  async function animaties(zelf) { if (!zelf && (was3 === 'bezig' || was3 === 'uit')) { merk3('uit'); return; } merk3('bezig'); try { await toneel.laadLicht(animatiesUit); toneel.teken(); } catch (e) { console.warn('3D:', e); merk3('uit'); if (zelf) meld('De animaties werken niet op dit toestel. Het spel zelf wel.'); } }
  function animatiesUit(reden) { merk3('uit'); toneel.stop3D(); toneel.teken(); if (reden !== 'zelf') meld('De animaties zijn uitgezet, je toestel heeft het zwaar. Het spel gaat gewoon door.'); }
  const slaap3 = weg => { try { const s = sessionStorage.getItem(S3); if (toneel.d3 && s !== 'uit') merk3(weg ? 'ok' : 'bezig'); } catch { } }; addEventListener('pagehide', () => slaap3(true)); document.addEventListener('visibilitychange', () => slaap3(document.visibilityState === 'hidden'));
  // De camera's bijtekenen uit het verzamelbeeld. Wie slaapt, ziet alleen zichzelf: dan hoeft het maar af en toe.
  let laatstB = 0; const beeldje = () => { const t = performance.now(), traag = V?.fase === 'nacht' && !V.wakker; if (el('speel').hidden || document.hidden || t - laatstB < (traag ? 110 : 55)) return; laatstB = t; tekenMoz(); };
  if ('requestVideoFrameCallback' in HTMLVideoElement.prototype) { const f = () => { beeldje(); MZ.bron.requestVideoFrameCallback(f); }; MZ.bron.requestVideoFrameCallback(f); }
  setInterval(() => { if (MZ.bron.paused || !MZ.bron.videoWidth || !('requestVideoFrameCallback' in MZ.bron) || V?.fase === 'nacht') beeldje(); }, 66);
  // Tijdens de intro staat je microfoon even uit, anders hoort iedereen het geluid van jouw speaker erdoorheen
  setInterval(() => { const t = stream?.getAudioTracks()[0]; if (t) t.enabled = V?.fase !== 'intro'; }, 250);
  function zien(v) {
    V = v; MZ.ik = v.ik?.id || v.stoel || 0; MZ.uit = Object.fromEntries(v.spelers.filter(p => p.dicht || p.camUit || p.los && p.id !== MZ.ik).map(p => [p.id, 1]));
    el('speel').hidden = false; toneel.toon(v); tekenMoz();
  }
  function wacht(t, klaar = true) { wachtTekst = t; if (klaar) { inSpel = false; vertel(true); V = null; toneel.wis(); toneel.toon({ fase: 'lobby', seq: 0, spelers: [], ik: null, nu: Date.now() }); } else if (V) toneel.teken(); }
  el('laden').hidden = true; el('formS').hidden = false; setTimeout(() => animaties(false), 200);
  document.querySelectorAll('[data-lobby]').forEach(b => { b.onclick = () => { try { parent.naarLobby(); } catch { } }; });

  // Alleen Nabil kan de stand schrijven, dus dit adres is echt van hem.
  spel.stand(s => { const id = typeof s?.peer === 'string' ? s.peer : null; if (id === hostId) return; hostId = id; if (peer?.open) maakConn(); });

  const bewaak = () => stream.getTracks().forEach(t => t.addEventListener('ended', camWeg));
  function camWeg() {
    send({ t: 'cam', ok: false }); if (el('camTerug')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'knop'; b.id = 'camTerug'; b.textContent = 'Zet je camera weer aan';
    b.onclick = async () => { try { stream.getTracks().forEach(t => t.stop()); stream = await openCam(); bewaak(); film(el('vIk'), stream); b.remove(); send({ t: 'cam', ok: true }); } catch (e) { meld(camFout(e)); } };
    document.body.append(b);
  }
  // Staat je camera stil (een belletje, even een andere app)? Dan starten we hem opnieuw, zonder de verbinding te verbreken.
  async function camOpnieuw() {
    if (camBezig || !stream || !mag) return; camBezig = true;
    try { const s = await openCam(), was = stream; stream = s; bewaak(); film(el('vIk'), s); for (const x of call?.peerConnection?.getSenders() || []) { const t = s.getTracks().find(t => t.kind === x.track?.kind); if (t) await x.replaceTrack(t); } was.getTracks().forEach(t => t.stop()); if (call?.peerConnection) begrens(call.peerConnection, maat); el('camTerug')?.remove(); send({ t: 'cam', ok: true, zelfde: true }); } catch (e) { console.warn('Camera:', e); }
    camBezig = false;
  }
  const stuk_ = () => stream?.getTracks().some(t => t.readyState === 'ended' || t.muted);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || !stream) return; for (const a of [el('aIk'), MZ.bron, MZ.eigen]) if (a.srcObject && a.paused) a.play().catch(() => { }); setTimeout(() => { if (stuk_()) camOpnieuw(); }, 1500); if (inSpel && Date.now() - laatst > 7000) { laatst = Date.now(); clearTimeout(tm); if (peer?.open) maakConn(); else opnieuw(); } });
  addEventListener('online', () => { if (stream && mag && Date.now() - laatst > 5000) opnieuw(); });
  // Het scherm van je telefoon mag niet uitgaan tijdens het spel
  const wakker = async () => { try { if (mag && document.visibilityState === 'visible') wek = await navigator.wakeLock?.request('screen'); } catch { } };
  document.addEventListener('visibilitychange', wakker);
  // Viel de pagina weg of heb je hem ververst terwijl je meedeed? Dan doe je vanzelf weer mee, zonder alles opnieuw aan te klikken.
  const SM = 'snitch.mee', onthoud = aan => { try { aan ? sessionStorage.setItem(SM, JSON.stringify({ sid: spel.sid, t: Date.now() })) : sessionStorage.removeItem(SM); } catch { } }; let terug = false;
  try { const o = JSON.parse(sessionStorage.getItem(SM)); terug = o?.sid === spel.sid && Date.now() - o.t < 4 * 3600e3; } catch { }
  el('formS').addEventListener('submit', async e => {
    e.preventDefault(); fout(''); el('meeS').disabled = true; KLANK.wek();
    try { document.documentElement.requestFullscreen?.().catch(() => { }); } catch { }
    try { stream = await openCam(); } catch (err) { el('meeS').disabled = false; return fout(camFout(err)); } onthoud(true);
    bewaak(); film(el('vIk'), stream); el('start').hidden = true; el('speel').hidden = false; toneel.maten(); wakker(); wacht('Nabil zet het spel klaar…'); verbind();
  });
  if (terug) { el('ok1').checked = el('ok2').checked = true; el('meeS').textContent = 'Weer meedoen'; setTimeout(() => { if (!stream && !el('meeS').disabled) el('formS').requestSubmit(); }, 300); }
  const watIsDit = () => `${/iPhone|iPad|Android|Windows|Mac/.exec(navigator.userAgent)?.[0] || '?'} ${/(?:CriOS|FxiOS|Firefox|Edg|SamsungBrowser|Chrome|Version)\/[\d]+/.exec(navigator.userAgent)?.[0] || ''} ${innerWidth}x${innerHeight}${terug ? ', kwam terug' : ''}`;

  function net(weg) { el('netw').hidden = !weg; }
  let vT; function verbind() {
    peer = new Peer(SNITCH.broker);
    peer.on('open', async id => { try { await spel.stuurZet('peer', id); } catch (e) { console.error(e); meld('Je doet niet (meer) mee aan dit spel.'); return; } if (hostId) maakConn(); });
    peer.on('disconnected', () => setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000));
    peer.on('error', e => { console.warn('Peer:', e.type); if (peer.destroyed) { clearTimeout(vT); vT = setTimeout(verbind, 3000); } else if (e.type === 'peer-unavailable') opnieuw(); });
    peer.on('call', c => {
      if (c.peer !== hostId) return c.close();   // alleen Nabil mag bellen
      call?.close(); call = c; if (Array.isArray(c.metadata?.maat)) maat = c.metadata.maat; c.answer(stream); const pc = c.peerConnection;
      pc.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'connected') begrens(pc, maat); });
      c.on('stream', s => { if (c !== call) return; const a = el('aIk'); a.srcObject = new MediaStream(s.getAudioTracks()); a.play().catch(() => { }); MZ.bron.srcObject = new MediaStream(s.getVideoTracks()); MZ.bron.play().catch(() => { }); });
    });
  }
  addEventListener('pointerdown', () => { KLANK.wek(); for (const a of [el('aIk'), MZ.bron, MZ.eigen]) if (a.srcObject && a.paused) a.play().catch(() => { }); });
  function maakConn() {
    clearTimeout(tm); const was = conn; conn = null; try { was?.close(); } catch { } if (!hostId || !mag) return;
    const c = conn = peer.connect(hostId, { reliable: true });
    tm = setTimeout(() => { if (c === conn && !c.open) { if (!inSpel) wacht('Verbinden met Nabil lukt nog niet, we blijven proberen…'); opnieuw(); } }, 12000);
    c.on('open', () => { clearTimeout(tm); laatst = Date.now(); net(false); c.send({ t: 'join', wat: watIsDit(), media: call?.peerConnection?.connectionState === 'connected' && inSpel }); });
    c.on('data', m => { if (c === conn) ontvang(m); }); c.on('close', () => { if (c === conn) opnieuw(); });
  }
  function opnieuw() { if (!mag) return; net(inSpel); clearTimeout(tm); tm = setTimeout(() => { if (peer.open) maakConn(); else opnieuw(); }, 3000); }
  setInterval(() => { if (!conn?.open) return; send({ t: 'hi' }); if (Date.now() - laatst > 20000) { laatst = Date.now(); opnieuw(); } }, 4000);
  addEventListener('pagehide', () => { try { conn?.close(); } catch { } });

  function ontvang(m) {
    laatst = Date.now();
    if (m.t === 'weg') { mag = false; onthoud(false); stream.getTracks().forEach(t => t.stop()); wek?.release?.(); net(false); wacht('Je zit deze ronde niet in het spel. Kijk mee op Twitch!'); conn.close(); return; }
    if (m.t === 'queue') return wacht(m.bezig ? 'Er is een spel bezig. Blijf hier voor het volgende!' : 'Blijf hier, Nabil kiest wie er mee mag doen!');
    if (m.t === 'stoel') { inSpel = true; vertel(false); return wacht(m.n < SNITCH.min ? 'Je doet mee! We wachten nog op spelers.' : 'Je doet mee! Nabil begint zo.', false); }
    if (m.t === 'moz') return mozNieuw(m);
    if (m.t === 'camhulp') { if (document.visibilityState === 'visible') camOpnieuw(); return; }
    if (m.t === 'pr') return toneel.praat(m.l || []);
    if (m.t === 'maat') { maat = m.m; const pc = call?.peerConnection; if (pc?.connectionState === 'connected') begrens(pc, maat); return; }
    if (m.t === 'klaar') { if (m.prijs) { onthoud(false); vertel(true); try { parent.naarLobby(); } catch { } } return; }
    if (m.t !== 'V' || !m.v?.spelers) return;
    if (!inSpel) { inSpel = true; vertel(false); }
    zien(m.v);
  }
}
