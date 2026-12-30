// De kant van een speler. Nabil bepaalt alles: je krijgt alleen wat jij mag zien, en stuurt terug wat je doet.
// Eén verbinding met Nabil: het geluid dat je mag horen en alle camera's in één beeld. De animaties en het spel zelf tekent de telefoon zelf (scherm.js).
import { maakScherm } from './scherm.js?v=44';
import { openCam, camFout, begrens, speel } from './gedeeld.js?v=44';
const el = id => document.getElementById(id);
export default function (spel) {
  let stream = null, peer, conn, call, hostId = null, laatst = 0, mag = true, inSpel = false, tm, maat = PIRAAT.beeld, camBezig = false, wek, scherm, verschil = 0, beste = 1e9;
  const send = m => { if (conn?.open) conn.send(m); }, fout = t => { el('foutS').textContent = t; el('foutS').hidden = !t; }, vertel = k => { try { parent.spelKlaar(k); } catch { } }, naarLobby = () => { try { parent.naarLobby(); } catch { } };
  const nu = () => Date.now() + verschil;      // de klok van Nabils computer, zodat 'tegelijk loslaten' eerlijk is
  MZ.eigen = el('vIk'); MZ.bron = el('moz'); el('laden').hidden = true; el('formS').hidden = false; el('nietNu').onclick = naarLobby;
  spel.stand(s => { const p = typeof s?.peer === 'string' ? s.peer : null; if (p === hostId) return; hostId = p; if (peer?.open) maakConn(); });      // alleen Nabil kan de stand schrijven, dus dit adres is echt van hem
  const wacht = (t, klaar = true) => { scherm.wacht(t); if (klaar) { inSpel = false; vertel(true); } };

  /* ---------- camera ---------- */
  const bewaak = () => stream.getTracks().forEach(t => t.addEventListener('ended', camWeg));
  function camWeg() {
    send({ t: 'cam', ok: false }); if (el('camTerug')) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'groot'; b.id = 'camTerug'; b.textContent = 'Zet je camera weer aan';
    b.onclick = async () => { try { stream.getTracks().forEach(t => t.stop()); stream = await openCam(); bewaak(); speel(el('vIk'), stream); b.remove(); send({ t: 'cam', ok: true }); } catch (e) { b.textContent = 'Lukt nog niet. Probeer opnieuw'; console.error(e); } }; document.body.append(b);
  }
  async function camOpnieuw() { // staat je camera stil (een belletje, een andere app)? Dan opnieuw starten, zonder de verbinding te verbreken
    if (camBezig || !stream || !mag) return; camBezig = true;
    try { const s = await openCam(), was = stream; stream = s; bewaak(); speel(el('vIk'), s); for (const x of call?.peerConnection?.getSenders() || []) { const t = s.getTracks().find(t => t.kind === x.track?.kind); if (t) await x.replaceTrack(t); } was.getTracks().forEach(t => t.stop()); if (call?.peerConnection) begrens(call.peerConnection, [maat]); el('camTerug')?.remove(); send({ t: 'cam', ok: true, zelfde: true }); } catch (e) { console.warn('Camera:', e); } camBezig = false;
  }
  const speelAf = () => { for (const a of [el('aIk'), MZ.bron, MZ.eigen]) if (a?.srcObject && a.paused) a.play().catch(() => { }); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || !stream) return; wakker(); speelAf(); setTimeout(() => { if (stream.getTracks().some(t => t.readyState === 'ended' || t.muted)) camOpnieuw(); }, 1500); if (inSpel && Date.now() - laatst > 7000) { laatst = Date.now(); clearTimeout(tm); if (peer?.open) maakConn(); else opnieuw(); } });
  addEventListener('online', () => { if (stream && mag && Date.now() - laatst > 5000) opnieuw(); }); addEventListener('pointerdown', speelAf);
  const wakker = async () => { try { if (mag && document.visibilityState === 'visible') wek = await navigator.wakeLock?.request('screen'); } catch { } };      // het scherm van je telefoon blijft aan

  /* ---------- meedoen. Wie zijn pagina ververst, doet vanzelf weer mee ---------- */
  const SM = 'piraat.mee', onthoud = aan => { try { aan ? sessionStorage.setItem(SM, JSON.stringify({ sid: spel.sid, t: Date.now() })) : sessionStorage.removeItem(SM); } catch { } }; let terug = false; try { const o = JSON.parse(sessionStorage.getItem(SM)); terug = o?.sid === spel.sid && Date.now() - o.t < 4 * 3600e3; } catch { }
  el('formS').addEventListener('submit', async e => {
    e.preventDefault(); fout(''); el('meeS').disabled = true; try { document.documentElement.requestFullscreen?.().catch(() => { }); } catch { }
    try { stream = await openCam(); } catch (x) { el('meeS').disabled = false; return fout(camFout(x)); } onthoud(true); bewaak(); speel(el('vIk'), stream); wakker();
    el('open').hidden = true; el('speel').hidden = false; document.body.classList.add('opTelefoon'); scherm = maakScherm(el('speel'), { nu, doe: (w, x, moment) => send({ t: 'doe', w, x, op: (moment ? performance.timeOrigin + moment : Date.now()) + verschil }) }); wacht('Verbinden met Nabil…'); verbind();
  });
  if (terug) { el('ok1').checked = el('ok2').checked = true; el('meeS').textContent = 'Weer meedoen'; setTimeout(() => { if (!stream && !el('meeS').disabled) el('formS').requestSubmit(); }, 300); }
  setInterval(() => { if (scherm && !document.hidden) tekenMoz(); }, 60);

  /* ---------- verbinding ---------- */
  let vT; function verbind() {
    peer = new Peer(PIRAAT.broker);
    peer.on('open', async p => { try { await spel.stuurZet('peer', p); } catch (e) { console.error(e); wacht('Je doet niet (meer) mee aan dit spel.'); return; } if (hostId) maakConn(); });
    peer.on('disconnected', () => setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000));
    peer.on('error', e => { console.warn('Peer:', e.type); if (peer.destroyed) { clearTimeout(vT); vT = setTimeout(verbind, 3000); } else if (e.type === 'peer-unavailable') opnieuw(); });
    peer.on('call', c => {
      if (c.peer !== hostId) return c.close();      // alleen Nabil mag bellen
      call?.close(); call = c; if (Array.isArray(c.metadata?.maat)) maat = c.metadata.maat; c.answer(stream); const pc = c.peerConnection; pc.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'connected') begrens(pc, [maat]); });
      c.on('stream', s => { if (c !== call) return; const v = pc.getTransceivers().map(t => t.receiver.track).filter(t => t.kind === 'video'); speel(el('aIk'), new MediaStream(s.getAudioTracks())); speel(MZ.bron, new MediaStream(v.slice(0, 1))); });
    });
  }
  function maakConn() {
    clearTimeout(tm); const was = conn; conn = null; try { was?.close(); } catch { } if (!hostId || !mag) return; const c = conn = peer.connect(hostId, { reliable: true });
    tm = setTimeout(() => { if (c === conn && !c.open) { if (!inSpel) wacht('Verbinden met Nabil lukt nog niet, we blijven proberen…'); opnieuw(); } }, 12000);
    c.on('open', () => { clearTimeout(tm); laatst = Date.now(); beste = 1e9; c.send({ t: 'join', media: call?.peerConnection?.connectionState === 'connected' && inSpel }); for (let i = 0; i < 6; i++) setTimeout(() => send({ t: 'klok', a: performance.now() }), 300 + i * 400); });
    c.on('data', m => { if (c === conn) ontvang(m); }); c.on('close', () => { if (c === conn) opnieuw(); });
  }
  function opnieuw() { if (!mag) return; clearTimeout(tm); tm = setTimeout(() => { if (peer.open) maakConn(); else opnieuw(); }, 3000); }
  setInterval(() => { if (!conn?.open) return; send({ t: 'hi' }); if (Math.random() < .3) send({ t: 'klok', a: performance.now() }); if (Date.now() - laatst > 20000) { laatst = Date.now(); opnieuw(); } }, 4000); addEventListener('pagehide', () => { try { conn?.close(); } catch { } });

  function ontvang(m) {
    laatst = Date.now();
    if (m.t === 'S') { if (!inSpel) { inSpel = true; vertel(false); } MZ.ik = m.ik + 1; MZ.uit = Object.fromEntries(m.v.uit.filter(i => i !== m.ik).map(i => [i + 1, 1])); return scherm.toon(m); }
    if (m.t === 'vast') return scherm.vast(m.d);      // het parcours van Ooglapjes
    if (m.t === 'roep') return scherm.roep(String(m.x).slice(0, 24), m.mis);
    if (m.t === 'klok') { const rtt = performance.now() - m.a; if (rtt < beste + 15) { beste = Math.min(beste, rtt); verschil = m.b + rtt / 2 - Date.now(); } return; }
    if (m.t === 'moz') return mozNieuw(m);
    if (m.t === 'maat') { maat = m.m; const pc = call?.peerConnection; if (pc?.connectionState === 'connected') begrens(pc, [maat]); return; }
    if (m.t === 'camhulp') { if (document.visibilityState === 'visible') camOpnieuw(); return; }
    if (m.t === 'wacht') return wacht('Blijf hier, Nabil kiest de teams!');
    if (m.t === 'klaar') return wacht('Bedankt voor het spelen! Blijf hier als je nog eens mee wilt doen.');
    if (m.t === 'weg') { mag = false; onthoud(false); stream.getTracks().forEach(t => t.stop()); wek?.release?.(); wacht('Je zit deze ronde niet in het spel. Kijk mee op Twitch!'); conn.close(); }
  }
}
