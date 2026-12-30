// DE KANT VAN EEN SPELER op de stream. Nabil bepaalt alles: je krijgt de stand en alle camera's in één beeld, en je telefoon tekent het spel zelf (telefoon.js).
import { maakTelefoon, klokker } from './telefoon.js?v=42';
import { maak } from './toneel.js?v=42';
import { maakPop } from './poppen.js?v=42';
import * as KLANK from './klank.js?v=42';
import { kast, openCam, camFout, begrens, speel, legenda, wakker } from './gedeeld.js?v=42';
const el = id => document.getElementById(id);
export default function (sessie) {
  let stream = null, peer, conn, call, hostId = null, laatst = 0, mag = true, inSpel = false, tm, maat = KAPPER.beeld, camBezig = false, tel = null, v = null, vuil = false, ik = 0; const ls = kast('localStorage'), klok = klokker();
  const send = m => { if (conn?.open) conn.send(m); }, fout = t => { el('foutS').textContent = t; el('foutS').hidden = !t; }, vertel = k => { try { parent.spelKlaar(k); } catch { } }, naarLobby = () => { try { parent.naarLobby(); } catch { } };
  MZ.eigen = el('vIk'); MZ.bron = el('moz'); el('legendaS').replaceChildren(legenda()); el('laden').hidden = true; el('formS').hidden = false; el('nietNu').onclick = naarLobby;
  sessie.stand(s => { const p = typeof s?.peer === 'string' ? s.peer : null; if (p === hostId) return; hostId = p; if (peer?.open) maakConn(); });      // alleen Nabil kan de stand schrijven, dus dit adres is echt van hem
  const scherm = maak('div', 'los'), schermT = maak('b'), schermS = maak('span'); scherm.append(schermT, schermS); const wacht = (t, s = '', klaar = true) => { schermT.textContent = t; schermS.textContent = s; scherm.hidden = false; if (klaar) { inSpel = false; vertel(true); } };

  /* ---------- camera ---------- */
  const bewaak = () => stream.getTracks().forEach(t => t.addEventListener('ended', camWeg));
  function camWeg() {
    send({ t: 'cam', ok: false }); if (el('camTerug')) return; const b = maak('button', 'groot', 'Zet je camera weer aan'); b.type = 'button'; b.id = 'camTerug';
    b.onclick = async () => { try { stream.getTracks().forEach(t => t.stop()); stream = await openCam(); bewaak(); speel(el('vIk'), stream); b.remove(); send({ t: 'cam', ok: true }); } catch (e) { b.textContent = 'Lukt nog niet. Probeer opnieuw'; console.error(e); } }; document.body.append(b);
  }
  async function camOpnieuw() { // staat je camera stil (een belletje, een andere app)? Dan opnieuw starten, zonder de verbinding te verbreken
    if (camBezig || !stream || !mag) return; camBezig = true;
    try { const s = await openCam(), was = stream; stream = s; bewaak(); speel(el('vIk'), s); for (const x of call?.peerConnection?.getSenders() || []) { const t = s.getTracks().find(t => t.kind === x.track?.kind); if (t) await x.replaceTrack(t); } was.getTracks().forEach(t => t.stop()); if (call?.peerConnection) begrens(call.peerConnection, [maat]); el('camTerug')?.remove(); send({ t: 'cam', ok: true, zelfde: true }); } catch (e) { console.warn('Camera:', e); } camBezig = false;
  }
  const speelAf = () => { KLANK.wek(); for (const a of [el('aIk'), MZ.bron, MZ.eigen]) if (a?.srcObject && a.paused) a.play().catch(() => { }); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || !stream) return; speelAf(); setTimeout(() => { if (stream.getTracks().some(t => t.readyState === 'ended' || t.muted)) camOpnieuw(); }, 1500); if (inSpel && Date.now() - laatst > 7000) { laatst = Date.now(); clearTimeout(tm); if (peer?.open) maakConn(); else opnieuw(); } });
  addEventListener('online', () => { if (stream && mag && Date.now() - laatst > 5000) opnieuw(); }); addEventListener('pointerdown', speelAf);

  /* ---------- het spel op je scherm. De geluiden staan eerst uit: zonder oortjes komen die via je microfoon dubbel op de stream ---------- */
  function bouw() {
    let geluid = ls.get('letterkapper-geluid-stream') ?? false; KLANK.stil(!geluid); const doek = n => { const c = maak('canvas'); c.dataset.mz = n; c.style.visibility = 'hidden'; return c; }, hostG = [Object.assign(new Image(), { src: 'beeld/h_rust.webp', alt: '' }), doek(0)], uit = maak('div', 'stapelp'), t = maak('p', 'uitleg'); uit.append(legenda(), t);
    const voet = n => { t.textContent = n.fase === 'einde' ? 'Bedankt voor het spelen! Blijf hier als je nog eens mee wilt doen.' : `Je speelt voor ${n.team[ik >> 1]}, samen met ${n.spelers[ik ^ 1]}. Nabil begint zo.`; return [uit]; };
    tel = maakTelefoon(el('speel'), { cam: id => [maakPop(id).e, doek(id === 'h' ? 0 : +id[1] + 1)], doe: a => send({ t: 'doe', a }), voet, host: () => hostG, geluidKnop: { aan: () => geluid, wissel: () => { geluid = !geluid; ls.set('letterkapper-geluid-stream', geluid); KLANK.wek(); KLANK.stil(!geluid); return geluid; } } }); tel.e.append(scherm);
    KLANK.laad(); tel.laad().catch(e => console.error(e)); window.letterkapper = { tel, get v() { return v; } };
    addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const c = e.key === 'Enter' ? '⏎' : e.key === 'Backspace' ? '⌫' : /^[a-z]$/i.test(e.key) ? e.key.toLowerCase() : ''; if (c) { e.preventDefault(); tel.toets(c); } });
    setInterval(() => { if (document.hidden) return; if (v && (vuil || ['raad', 'laden', 'lade'].includes(v.fase))) { vuil = false; tel.zet(ik); tel.toon(klok.nu()); KLANK.muziek(v.muz); } tekenMoz(); }, 60);
  }

  /* ---------- meedoen. Wie zijn pagina ververst, doet vanzelf weer mee ---------- */
  const SM = 'kapper.mee', onthoud = aan => { try { aan ? sessionStorage.setItem(SM, JSON.stringify({ sid: sessie.sid, t: Date.now() })) : sessionStorage.removeItem(SM); } catch { } }; let terug = false; try { const o = JSON.parse(sessionStorage.getItem(SM)); terug = o?.sid === sessie.sid && Date.now() - o.t < 4 * 3600e3; } catch { }
  el('formS').addEventListener('submit', async e => {
    e.preventDefault(); fout(''); el('meeS').disabled = true; KLANK.wek(); try { document.documentElement.requestFullscreen?.().catch(() => { }); } catch { }
    try { stream = await openCam(); } catch (x) { el('meeS').disabled = false; return fout(camFout(x)); } onthoud(true); bewaak(); speel(el('vIk'), stream); wakker(); el('open').hidden = true; el('speel').hidden = false; bouw(); wacht('Verbinden met Nabil…'); verbind();
  });
  if (terug) { el('ok1').checked = el('ok2').checked = true; el('meeS').textContent = 'Weer meedoen'; setTimeout(() => { if (!stream && !el('meeS').disabled) el('formS').requestSubmit(); }, 300); }

  /* ---------- verbinding ---------- */
  let vT; function verbind() {
    peer = new Peer(KAPPER.broker);
    peer.on('open', async p => { try { await sessie.stuurZet('peer', p); } catch (e) { console.error(e); wacht('Je doet niet (meer) mee aan dit spel.'); return; } if (hostId) maakConn(); });
    peer.on('disconnected', () => setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000));
    peer.on('error', e => { console.warn('Peer:', e.type); if (peer.destroyed) { clearTimeout(vT); vT = setTimeout(verbind, 3000); } else if (e.type === 'peer-unavailable') opnieuw(); });
    peer.on('call', c => {
      if (c.peer !== hostId) return c.close();      // alleen Nabil mag bellen
      call?.close(); call = c; if (Array.isArray(c.metadata?.maat)) maat = c.metadata.maat; c.answer(stream); const pc = c.peerConnection; pc.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'connected') begrens(pc, [maat]); });
      c.on('stream', s => { if (c !== call) return; speel(el('aIk'), new MediaStream(s.getAudioTracks())); speel(MZ.bron, new MediaStream(s.getVideoTracks())); });
    });
  }
  function maakConn() {
    clearTimeout(tm); const was = conn; conn = null; try { was?.close(); } catch { } if (!hostId || !mag) return; const c = conn = peer.connect(hostId, { reliable: true });
    tm = setTimeout(() => { if (c === conn && !c.open) { if (!inSpel) wacht('Verbinden met Nabil lukt nog niet', 'We blijven het proberen…'); opnieuw(); } }, 12000);
    c.on('open', () => { clearTimeout(tm); laatst = Date.now(); c.send({ t: 'join', media: call?.peerConnection?.connectionState === 'connected' && inSpel }); });
    c.on('data', m => { if (c === conn) ontvang(m); }); c.on('close', () => { if (c === conn) opnieuw(); });
  }
  function opnieuw() { if (!mag) return; clearTimeout(tm); tm = setTimeout(() => { if (peer.open) maakConn(); else opnieuw(); }, 3000); }
  setInterval(() => { if (inSpel && Date.now() - laatst > 8000) wacht('Even geen verbinding', 'We proberen het opnieuw…', false); if (!conn?.open) return; send({ t: 'hi' }); if (Date.now() - laatst > 20000) { laatst = Date.now(); opnieuw(); } }, 4000); addEventListener('pagehide', () => { try { conn?.close(); } catch { } });
  function ontvang(m) {
    laatst = Date.now();
    if (m.t === 'S') { try { v = JSON.parse(m.v); } catch { return; } ik = m.ik; klok.geef(v); vuil = true; scherm.hidden = true; if (!inSpel) { inSpel = true; vertel(false); } MZ.ik = ik + 1; MZ.uit = Object.fromEntries(v.uit.filter(i => i !== ik).map(i => [i + 1, 1])); return; }
    if (m.t === 'moz') return mozNieuw(m);
    if (m.t === 'maat') { maat = m.m; const pc = call?.peerConnection; if (pc?.connectionState === 'connected') begrens(pc, [maat]); return; }
    if (m.t === 'camhulp') { if (document.visibilityState === 'visible') camOpnieuw(); return; }
    if (m.t === 'wacht') return wacht('Blijf hier!', 'Je staat in de wachtkamer. Zodra er een plek vrij is, kan Nabil je laten meespelen.');
    if (m.t === 'weg') { mag = false; onthoud(false); stream.getTracks().forEach(t => t.stop()); wacht('Je zit deze ronde niet in het spel.', 'Kijk mee op Twitch!'); conn.close(); }
  }
}
