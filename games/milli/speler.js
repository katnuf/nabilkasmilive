// Kant van de kijker. Nabil bepaalt alles: het goede antwoord komt hier pas binnen na het onthullen.
export default function (spel) {
  let naam = 'Jij'; try { naam = JSON.parse(localStorage.getItem('kasmiMe')).username || naam; } catch { }
  let stream, peer, conn, call, hostId = null, S = null, kies = null, laatst = 0, cad = null, klaar = false, mag = true, tm;
  const fout = t => { $('foutS').textContent = t; $('foutS').hidden = !t; };
  const send = m => { if (conn?.open) conn.send(m); };
  const tekst = (id, t) => { $(id).textContent = t || ''; $(id).hidden = !t; };
  $('laden').hidden = true; $('formS').hidden = false;
  $('vSpeler').muted = true; $('vSpeler').classList.add('spiegel');

  // Alleen Nabil kan de stand schrijven, dus dit adres is echt van hem.
  spel.stand(s => { const id = typeof s?.peer === 'string' ? s.peer : null; if (id === hostId) return; hostId = id; if (peer?.open) maakConn(); });

  const bewaak = () => stream.getTracks().forEach(t => t.addEventListener('ended', camWeg));
  function camWeg() {
    send({ t: 'cam', ok: false }); tekst('pSpeler', 'Je camera of microfoon staat uit');
    const b = document.createElement('button'); b.type = 'button'; b.className = 'knop s'; b.textContent = 'Zet weer aan';
    b.onclick = async () => {
      try { stream.getTracks().forEach(t => t.stop()); stream = await openCam(); bewaak(); $('vSpeler').srcObject = stream; tekst('pSpeler', ''); send({ t: 'cam', ok: true }); }
      catch (e) { meld(camFout(e)); }
    };
    $('pSpeler').append(b);
  }

  $('formS').addEventListener('submit', async e => {
    e.preventDefault(); fout(''); wakeAudio(); volScherm(); $('meeS').disabled = true;
    try { stream = await openCam(); } catch (err) { $('meeS').disabled = false; return fout(camFout(err)); }
    bewaak(); $('start').hidden = true; $('zaal').hidden = false; $('vSpeler').srcObject = stream; $('nSpeler').textContent = naam;
    wacht('Nabil zet de studio klaar…', ''); start3d(); verbind();
  });

  function wacht(t, links) {
    S = null; prev = null; kies = null; tekst('pNabil', links);
    drawBoard({ phase: 'intro', level: 0, right: 0, lives: { ff: true, chat: true, nabil: true, pas: true }, cad }, 'speler'); muziek(null);
    $('vraag').textContent = t; $('zeker').hidden = $('opnieuw').hidden = $('naarCad').hidden = true;
  }
  function verbind() {
    peer = new Peer(MILLI.broker);
    peer.on('open', async id => {
      // Via het account doorgeven welk adres van mij is, zodat Nabil zeker weet wie ik ben.
      try { await spel.stuurZet('peer', id); } catch (e) { console.error(e); meld('Je doet niet (meer) mee aan dit spel.'); return; }
      if (hostId) maakConn();
    });
    peer.on('disconnected', () => setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000));
    peer.on('error', e => { if (peer.destroyed) setTimeout(verbind, 4000); else if (e.type === 'peer-unavailable') opnieuw(); });
    peer.on('call', c => {
      if (c.peer !== hostId) return c.close();   // alleen Nabil mag bellen
      call?.close(); call = c; c.answer(stream); c.metadata?.ruim ? zuinig(c, 1400, 540) : zuinig(c, 480, 480);
      c.on('stream', s => { $('vNabil').srcObject = s; $('vNabil').play().catch(() => { }); nabil(); });
    });
  }
  function maakConn() {
    clearTimeout(tm); const oud = conn; conn = null; try { oud?.close(); } catch { }
    if (!hostId || !mag) return;
    const c = conn = peer.connect(hostId, { reliable: true });
    tm = setTimeout(() => { if (c === conn && !c.open) { if (!S) $('vraag').textContent = 'Verbinden met Nabil lukt nog niet, we blijven proberen…'; opnieuw(); } }, 12000);
    c.on('open', () => { clearTimeout(tm); laatst = Date.now(); if (!klaar) c.send({ t: 'join' }); });
    c.on('data', m => { if (c === conn) ontvang(m); });
    c.on('close', () => { if (c === conn) opnieuw(); });
  }
  function opnieuw() {
    if (!mag) return; if (S && !klaar) tekst('pNabil', 'Verbinding weg, we proberen het opnieuw…');
    clearTimeout(tm); tm = setTimeout(() => { if (peer.open) maakConn(); else opnieuw(); }, 3000);
  }
  setInterval(() => { if (!conn?.open) return; send({ t: 'hi' }); if (Date.now() - laatst > 20000) { laatst = Date.now(); opnieuw(); } }, 4000);
  addEventListener('pagehide', () => { try { conn?.close(); } catch { } });

  // Heeft Nabil de speler verborgen, dan ziet en hoort de speler hem ook niet
  function nabil() { const v = $('vNabil'), weg = !!S?.dicht; v.muted = weg; v.style.visibility = weg ? 'hidden' : ''; tekst('pNabil', weg ? 'Nabil is zo terug' : v.srcObject ? '' : 'Nabil komt in beeld…'); }
  function ontvang(m) {
    laatst = Date.now();
    if (m.t === 'weg') { mag = false; vertel(true); conn.close(); call?.close(); stream.getTracks().forEach(t => t.stop()); wacht('Je zit deze ronde niet in het spel. Kijk mee op Twitch!', ''); $('vNabil').srcObject = null; return; }
    if (m.t === 'queue') { klaar = false; cad = m.cad; wacht(m.n > 1 ? `Je bent nummer ${m.pos} van ${m.n}. Blijf hier!` : 'Blijf hier, je kunt zo aan de beurt zijn!', 'Nabil kiest wie er speelt'); }
    if (m.t === 'S') {
      vertel(false);
      klaar = false; if (m.S.naam) $('nSpeler').textContent = m.S.naam;
      if (!S || S.nr !== m.S.nr || S.phase !== m.S.phase || m.S.busy || m.S.right !== S.right) kies = null;
      S = m.S; nabil(); if (S.vol && (S.vol.m !== volume.m || S.vol.e !== volume.e)) zetVolume(S.vol.m, S.vol.e); soundFor(S); teken();
    }
    if (m.t === 'klaar') { klaar = true; const won = S?.prijs; setTimeout(() => { if (klaar) { vertel(true); if (won) lobby(); } }, 1500); teken(); call?.close(); call = null; $('vNabil').srcObject = null; tekst('pNabil', 'Bedankt voor het spelen!'); }
  }
  function teken() {
    if (!S) return; drawBoard(S, 'speler');
    const cadHier = S.right > 0 && S.cad?.[S.right - 1]; if (!cadHier) kies = null;
    $('zeker').hidden = kies !== 'stop';
    if (kies === 'stop') $('zekerT').textContent = `Hier stoppen en cadeau ${S.right} claimen?`;
    if (kies === 'stop') $('keuze').hidden = true;
    $('opnieuw').hidden = !klaar; $('naarCad').hidden = !(S.phase === 'end' && S.prijs);
  }
  // De accountpagina laat het gewonnen cadeau zien zodra de speler klaar is
  const vertel = k => { try { parent.spelKlaar(k); } catch { } };
  const lobby = () => { vergroot(false); try { parent.naarLobby(); } catch { } };
  $('naarCad').onclick = () => { vertel(true); lobby(); };
  // Antwoord aanklikken gaat meteen naar Nabil. Wisselen mag tot hij het antwoord laat zien.
  $('opts').addEventListener('click', e => { const b = e.target.closest('.opt'); if (!b || b.disabled || S?.phase !== 'q') return; kies = null; const i = +b.dataset.i; if (i === S.sel) return; send({ t: 'pick', i, q: S.nr }); });
  $('lifes').addEventListener('click', e => { const b = e.target.closest('.life'); if (!b || b.disabled) return; if (b.dataset.k === 'stop') { kies = 'stop'; return teken(); } kies = null; send({ t: 'life', k: b.dataset.k, q: S.nr }); });
  $('keuze').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || S?.phase !== 'reveal') return; if (b.dataset.d === 'claim') { kies = 'stop'; return teken(); } b.disabled = true; setTimeout(() => { b.disabled = false; }, 3000); send({ t: 'door', q: S.nr }); });
  $('zNee').onclick = () => { kies = null; teken(); };
  $('zJa').onclick = () => { if (kies === 'stop') send({ t: 'stop', q: S.nr }); kies = null; $('zeker').hidden = true; };
  $('opnieuw').onclick = () => { klaar = false; if (conn?.open) send({ t: 'join' }); else maakConn(); };
}
