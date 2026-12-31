// DE KANT VAN EEN SPELER op de stream. Nabil bepaalt alles: je krijgt de stand en de camera's, en je telefoon tekent het spel zelf (telefoon.js).
import { maakTelefoon } from './telefoon.js?v=45';
import { maakMomenten } from './momenten.js?v=45';
import { maak } from './delen.js?v=45';
import * as KLANK from './klank.js?v=45';
import { kast, openCam, camFout, begrens, speel, camTegel, wakker } from './gedeeld.js?v=45';
import { VERBINDING } from './verbinding.js?v=45';
const el = id => document.getElementById(id);
export default function (sessie) {
  let stream = null, peer, conn, call, hostId = null, laatst = 0, mag = true, inSpel = false, tm, maat = VERBINDING.speler, camBezig = false, tel = null, verschil = [];
  const send = m => { if (conn?.open) conn.send(m); }, fout = t => { el('foutS').textContent = t; el('foutS').hidden = !t; }, vertel = k => { try { parent.spelKlaar(k); } catch { } }, naarLobby = () => { try { parent.naarLobby(); } catch { } };
  el('laden').hidden = true; el('formS').hidden = false; el('nietNu').onclick = naarLobby; KLANK.streamStand();
  sessie.stand(s => { const p = typeof s?.peer === 'string' ? s.peer : null; if (p === hostId) return; hostId = p; if (peer?.open) maakConn(); });      // alleen Nabil kan de stand schrijven, dus dit adres is echt van hem
  const scherm = maak('div', 'los'), schermT = maak('b'), schermS = maak('span'); scherm.append(schermT, schermS); const wacht = (t, s = '', klaar = true) => { schermT.textContent = t; schermS.textContent = s; scherm.hidden = false; if (klaar) { inSpel = false; vertel(true); } };

  /* ---------- camera ---------- */
  const B = { host: camTegel('plaatjes/host.webp'), speler: camTegel('plaatjes/speler1.webp', true), speler2: camTegel('plaatjes/speler3.webp') }, toonCam = (id, s) => { const v = B[id][1]; speel(v, s); v.hidden = !s; };
  const bewaak = () => stream.getTracks().forEach(t => t.addEventListener('ended', camWeg));
  function camWeg() {
    send({ t: 'cam', ok: false }); B.speler[1].hidden = true; if (el('camTerug')) return; const b = maak('button', 'knop goud', 'Zet je camera weer aan'); b.type = 'button'; b.id = 'camTerug';
    b.onclick = async () => { try { stream.getTracks().forEach(t => t.stop()); stream = await openCam(); bewaak(); toonCam('speler', stream); b.remove(); send({ t: 'cam', ok: true }); } catch (e) { b.textContent = 'Lukt nog niet. Probeer opnieuw'; console.error(e); } }; document.body.append(b);
  }
  async function camOpnieuw() { // staat je camera stil (een belletje, een andere app)? Dan opnieuw starten, zonder de verbinding te verbreken
    if (camBezig || !stream || !mag) return; camBezig = true;
    try { const s = await openCam(), was = stream; stream = s; bewaak(); toonCam('speler', s); for (const x of call?.peerConnection?.getSenders() || []) { const t = s.getTracks().find(t => t.kind === x.track?.kind); if (t) await x.replaceTrack(t); } was.getTracks().forEach(t => t.stop()); if (call?.peerConnection) begrens(call.peerConnection, maat); el('camTerug')?.remove(); send({ t: 'cam', ok: true, zelfde: true }); } catch (e) { console.warn('Camera:', e); } camBezig = false;
  }
  const speelAf = () => { KLANK.wek(); for (const a of [el('aIk'), B.host[1], B.speler[1], B.speler2[1]]) if (a.srcObject && a.paused) a.play().catch(() => { }); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || !stream) return; speelAf(); setTimeout(() => { if (stream.getTracks().some(t => t.readyState === 'ended' || t.muted)) camOpnieuw(); }, 1500); if (inSpel && Date.now() - laatst > 7000) { laatst = Date.now(); clearTimeout(tm); if (peer?.open) maakConn(); else opnieuw(); } });
  addEventListener('online', () => { if (stream && mag && Date.now() - laatst > 5000) opnieuw(); }); addEventListener('pointerdown', speelAf);

  /* ---------- het spel op je scherm ---------- */
  function bouw() {
    const momenten = maakMomenten(); let k = ''; tel = maakTelefoon(el('speel'), { cam: id => B[id], host: 'Nabil', doe: a => send({ t: 'doe', a }), klank: KLANK, wacht: () => 'Nabil begint zo.' }); tel.e.append(scherm); tel.laad().catch(e => { console.error(e); tel.e.classList.add('zonder3d'); }); window.oma = { tel };
    /* de klok van Nabil loopt nooit precies gelijk met die van je telefoon: alle tijden gaan een stukje opzij */
    tel.geef = v => { verschil.push(Date.now() - v.nu); verschil = verschil.slice(-12); const d = Math.min(...verschil); v.van += d; if (v.tot) v.tot += d; const nk = JSON.stringify([v.fase, v.seq, v.pauze, v.ik, v.geheim]); if (nk === k) return; k = nk; tel.toon(v); momenten(v); KLANK.muziek(v.pauze ? null : v.muz); };
  }

  /* ---------- meedoen. Wie zijn pagina ververst, doet vanzelf weer mee ---------- */
  const SM = 'oma.mee', ss = kast('sessionStorage'), onthoud = aan => ss.set(SM, aan ? { sid: sessie.sid, t: Date.now() } : null), o = ss.get(SM), terug = o?.sid === sessie.sid && Date.now() - o.t < 4 * 3600e3;
  el('formS').addEventListener('submit', async e => {
    e.preventDefault(); fout(''); el('meeS').disabled = true; KLANK.wek(); try { document.documentElement.requestFullscreen?.().catch(() => { }); } catch { }
    try { stream = await openCam(); } catch (x) { el('meeS').disabled = false; return fout(camFout(x)); } onthoud(true); bewaak(); wakker(); el('open').hidden = true; el('speel').hidden = false; toonCam('speler', stream); bouw(); wacht('Verbinden met Nabil…'); verbind();
  });
  if (terug) { el('ok1').checked = el('ok2').checked = true; el('meeS').textContent = 'Weer meedoen'; setTimeout(() => { if (!stream && !el('meeS').disabled) el('formS').requestSubmit(); }, 300); }

  /* ---------- verbinding ---------- */
  let vT; function verbind() {
    peer = new Peer({ ...VERBINDING.broker });
    peer.on('open', async p => { try { await sessie.stuurZet('peer', p); } catch (e) { console.error(e); wacht('Je doet niet (meer) mee aan dit spel.'); return; } if (hostId) maakConn(); });
    peer.on('disconnected', () => setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000));
    peer.on('error', e => { console.warn('Peer:', e.type); if (peer.destroyed) { clearTimeout(vT); vT = setTimeout(verbind, 3000); } else if (e.type === 'peer-unavailable') opnieuw(); });
    peer.on('call', c => {
      if (c.peer !== hostId) return c.close();      // alleen Nabil mag bellen
      call?.close(); call = c; if (Array.isArray(c.metadata?.maat)) maat = c.metadata.maat; c.answer(stream); const pc = c.peerConnection; pc.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'connected') begrens(pc, maat); });
      c.on('stream', s => { if (c !== call) return; speel(el('aIk'), new MediaStream(s.getAudioTracks())); const w = pc.getTransceivers().map(t => t.receiver.track).filter(t => t.kind === 'video'); ['host', 'speler2'].forEach((id, i) => { if (w[i] && B[id][1].srcObject?.getVideoTracks()[0] !== w[i]) toonCam(id, new MediaStream([w[i]])); else if (!w[i]) B[id][1].hidden = true; }); });      // eerst Nabil, dan de andere speler
    });
  }
  function maakConn() {
    clearTimeout(tm); const was = conn; conn = null; try { was?.close(); } catch { } if (!hostId || !mag) return; const c = conn = peer.connect(hostId, { reliable: true });
    tm = setTimeout(() => { if (c === conn && !c.open) { if (!inSpel) wacht('Verbinden met Nabil lukt nog niet', 'We blijven het proberen…'); opnieuw(); } }, 12000);
    c.on('open', () => { clearTimeout(tm); laatst = Date.now(); verschil = []; c.send({ t: 'join', media: call?.peerConnection?.connectionState === 'connected' && inSpel }); });
    c.on('data', m => { if (c === conn) ontvang(m); }); c.on('close', () => { if (c === conn) opnieuw(); });
  }
  function opnieuw() { if (!mag) return; clearTimeout(tm); tm = setTimeout(() => { if (peer.open) maakConn(); else opnieuw(); }, 3000); }
  setInterval(() => { if (inSpel && Date.now() - laatst > 8000) wacht('Even geen verbinding', 'We proberen het opnieuw…', false); if (!conn?.open) return; send({ t: 'hi' }); if (Date.now() - laatst > 20000) { laatst = Date.now(); opnieuw(); } }, 4000); addEventListener('pagehide', () => { try { conn?.close(); } catch { } });
  function ontvang(m) {
    laatst = Date.now();
    if (m.t === 'S') { let v; try { v = JSON.parse(m.v); } catch { return; } scherm.hidden = true; if (!inSpel) { inSpel = true; vertel(false); } return tel.geef(v); }
    if (m.t === 'maat') { maat = m.m; const pc = call?.peerConnection; if (pc?.connectionState === 'connected') begrens(pc, maat); return; }
    if (m.t === 'camhulp') { if (document.visibilityState === 'visible') camOpnieuw(); return; }
    if (m.t === 'wacht') { call?.close(); call = null; B.host[1].hidden = B.speler2[1].hidden = true; KLANK.muziek(null); return wacht('Blijf hier!', 'Je staat in de wachtkamer. Nabil kan je zo aan de beurt laten.'); }
    if (m.t === 'weg') { mag = false; onthoud(false); stream.getTracks().forEach(t => t.stop()); wacht('Je zit deze ronde niet in het spel.', 'Kijk mee op Twitch!'); conn.close(); }
  }
}
