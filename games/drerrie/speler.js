// Kant van de kijker. Nabil bepaalt alles: het goede antwoord komt hier pas binnen als de vraag voorbij is.
export default function (spel) {
  let naam = 'Jij'; try { naam = JSON.parse(localStorage.getItem('kasmiMe')).username || naam; } catch { }
  let stream, peer, conn, call, hostId = null, laatst = 0, mag = true, tm, ik = -1, sel = [], kern = '';
  const fout = t => { $('foutS').textContent = t; $('foutS').hidden = !t; };
  const send = m => { if (conn?.open) conn.send(m); };
  const nabil = t => { $('pNabil').textContent = t || ''; $('pNabil').hidden = !t; };
  const vertel = k => { try { parent.spelKlaar(k); } catch { } };
  if (spel.demo) {   // proefversie: dit scherm zit in een kader en praat met de pagina eromheen
    $('start').hidden = true; $('zaal').hidden = false; $('stage').classList.add('spl'); $('popH').hidden = false; conn = { open: true, send: m => parent.postMessage({ drerrie: m }, '*') }; DRERRIE.geluid = []; DRERRIE.muziek = {};
    haalFilms(); addEventListener('message', e => { if (e.source === parent && e.data?.drerrie) ontvang(e.data.drerrie); }); parent.postMessage({ drerrie: { t: 'klaar' } }, '*');
  }
  $('laden').hidden = true; $('formS').hidden = !!spel.demo;

  // Alleen Nabil kan de stand schrijven, dus dit adres is echt van hem.
  spel.stand(s => { const id = typeof s?.peer === 'string' ? s.peer : null; if (id === hostId) return; hostId = id; if (peer?.open) maakConn(); });

  const bewaak = () => stream.getTracks().forEach(t => t.addEventListener('ended', camWeg));
  function camWeg() {
    send({ t: 'cam', ok: false }); if (document.querySelector('#camTerug')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'knop'; b.id = 'camTerug'; b.textContent = 'Zet je camera weer aan';
    b.onclick = async () => { try { stream.getTracks().forEach(t => t.stop()); stream = await openCam(); bewaak(); mijzelf(); b.remove(); send({ t: 'cam', ok: true }); } catch (e) { meld(camFout(e)); } };
    document.body.append(b);
  }
  $('formS').addEventListener('submit', async e => {
    e.preventDefault(); fout(''); wakeAudio(); volScherm(); $('meeS').disabled = true;
    try { stream = await openCam(); } catch (err) { $('meeS').disabled = false; return fout(camFout(err)); }
    bewaak(); $('start').hidden = true; $('zaal').hidden = false; $('stage').classList.add('spl'); wacht('Nabil zet de denkzaal klaar…'); verbind(); haalFilms();
  });
  // Je eigen beeld: op je eigen stoel, of in de wachtkamer op de middelste
  function mijzelf() { const i = ik >= 0 ? ik : 1; [0, 1, 2].forEach(j => { const v = $('v' + j); v.classList.toggle('spiegel', j === i); if (j === i) { v.muted = true; film(v, stream); } else { v.muted = false; if (ik < 0) film(v, null); } }); }
  function wacht(t, stil) {
    muziek(stil ? null : 'intro'); filmUit();
    ik = -1; sel = []; call?.close(); call = null; film($('vNabil'), null); nabil('Nabil is zo bij je'); vertel(true);
    zetS({ fase: 'wacht', tekst: t, cfg: {}, beurt: -1, klaar: true, klok: {}, sp: [null, { naam, t: DRERRIE.start }, null] }); fxN = null; mijzelf(); drawStudio(); $('ctrl').hidden = true;
  }
  function verbind() {
    peer = new Peer(DRERRIE.broker);
    peer.on('open', async id => { try { await spel.stuurZet('peer', id); } catch (e) { console.error(e); meld('Je doet niet (meer) mee aan dit spel.'); return; } if (hostId) maakConn(); });
    peer.on('disconnected', () => setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000));
    peer.on('error', e => { if (peer.destroyed) setTimeout(verbind, 4000); else if (e.type === 'peer-unavailable') opnieuw(); });
    peer.on('call', c => {
      if (c.peer !== hostId) return c.close();   // alleen Nabil mag bellen
      call?.close(); call = c; c.answer(stream); const pc = c.peerConnection, maat = [c.metadata?.ruim ? [750, 480] : [300, 360]];
      pc.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'connected') begrens(pc, maat); });
      c.on('stream', () => beelden(c));
    });
  }
  // Drie vakken: eerst Nabil, dan de speler rechts van jou, dan de volgende
  function beelden(c = call) {
    const pc = c?.peerConnection; if (c !== call || !pc || ik < 0) return;
    const vak = kind => pc.getTransceivers().filter(t => t.mid != null && t.receiver.track.kind === kind).sort((a, b) => a.mid - b.mid).map(t => t.receiver.track), a = vak('audio'), v = vak('video'); if (v.length < 3) return;
    if (c.vakken !== ik) { c.vakken = ik; c.st = [0, 1, 2].map(k => new MediaStream([a[k], v[k]])); }
    film($('vNabil'), c.st[0]); nabil(''); for (const k of [1, 2]) { const j = (ik + k) % 3; film($('v' + j), S.sp[j] && !S.sp[j].test && !S.sp[j].weg ? c.st[k] : null); } mijzelf();
  }
  function maakConn() {
    clearTimeout(tm); const oud = conn; conn = null; try { oud?.close(); } catch { } if (!hostId || !mag) return;
    const c = conn = peer.connect(hostId, { reliable: true });
    tm = setTimeout(() => { if (c === conn && !c.open) { if (ik < 0) wacht('Verbinden met Nabil lukt nog niet, we blijven proberen…'); opnieuw(); } }, 12000);
    c.on('open', () => { clearTimeout(tm); laatst = Date.now(); c.send({ t: 'join' }); });
    c.on('data', m => { if (c === conn) ontvang(m); }); c.on('close', () => { if (c === conn) opnieuw(); });
  }
  function opnieuw() { if (!mag) return; if (ik >= 0) nabil('Verbinding weg, we proberen het opnieuw…'); clearTimeout(tm); tm = setTimeout(() => { if (peer.open) maakConn(); else opnieuw(); }, 3000); }
  if (!spel.demo) setInterval(() => { if (!conn?.open) return; send({ t: 'hi' }); if (Date.now() - laatst > 20000) { laatst = Date.now(); opnieuw(); } }, 4000);
  addEventListener('pagehide', () => { try { conn?.close(); } catch { } });

  function ontvang(m) {
    laatst = Date.now();
    if (m.t === 'weg') { mag = false; stream.getTracks().forEach(t => t.stop()); wacht('Je zit deze ronde niet in het spel. Kijk mee op Twitch!', true); film($('v1'), null); conn.close(); return; }
    if (m.t === 'queue') return wacht(m.dag ? 'Bedankt voor het spelen! Kijk de finale op Twitch.' : m.bezig ? 'Er is een spel bezig. Blijf hier voor het volgende!' : 'Blijf hier, Nabil kiest wie er mee mag doen!', m.bezig);
    if (m.t === 'klaar') { if (m.prijs) { vertel(true); vergroot(false); try { parent.naarLobby(); } catch { } } return; }
    if (m.t !== 'S') return;
    const oud = S, nieuw = ik < 0; ik = m.S.ik; zetS(m.S); if (S.vol && (S.vol.m !== volume.m || S.vol.e !== volume.e)) zetVolume(S.vol.m, S.vol.e); if (nieuw) { vertel(false); nabil(spel.demo ? '' : 'Nabil komt in beeld…'); $('ctrl').hidden = false; }
    // eigen selectie blijft staan tot de host iets anders zegt
    if (S.nr !== oud?.nr || S.beurt !== ik || S.fx?.n !== oud?.fx?.n) sel = []; S.sel = S.beurt === ik ? sel : S.sel;
    drawStudio(ik); beelden(); effecten(); bediening();
  }
  function bediening() {
    const mijn = S.beurt === ik && !S.klaar, r2 = S.fase === 'r2', p = S.sp[ik], k = [S.nr, mijn, S.fase].join(), ronde = ['r1', 'r2', 'r3'].includes(S.fase);
    $('ctrl').classList.toggle('mijn', mijn); $('inp').hidden = $('stuur').hidden = !mijn || r2; $('pas').hidden = !mijn; $('pas').textContent = S.fase === 'r3' ? 'Stop' : 'Pas';
    $('pas').disabled = $('stuur').disabled = S.pauze;
    $('ctrlT').textContent = ['zoek', 'uit'].includes(S.fase) ? 'Spannend…' : S.fase === 'open' ? 'Daar gaan we!' : S.fase === 'dag' || S.fase === 'weg' ? S.eruit === ik ? 'Neem afscheid van Nabil' : 'Jij zit in de finale!' : S.fase === 'einde' ? S.win === ik ? 'Jij bent de slimste drerrie!' : 'Goed gespeeld!' : mijn && r2 ? `Tik 4 woorden aan die bij elkaar horen (${sel.length} van 4). Nog ${S.hart} ${S.hart === 1 ? 'hartje' : 'hartjes'}` : S.pauze ? 'De klok staat stil' : ronde && !S.klaar && S.beurt >= 0 ? S.sp[S.beurt].naam + ' is aan de beurt' : S.volgt === ik ? `De volgende ${S.fase.startsWith('r2') ? 'puzzel' : 'vraag'} is voor jou!` : S.volgt >= 0 ? `Volgende ${S.fase.startsWith('r2') ? 'puzzel' : 'vraag'}: ` + S.sp[S.volgt].naam : 'Luister naar Nabil';
    if (mijn && !r2 && !S.pauze) $('ctrlT').textContent = 'Jij bent aan de beurt!'; if (p?.stil) $('ctrlT').textContent += ' (Nabil heeft je even gedempt)';
    if (k !== kern) { kern = k; $('inp').value = ''; if (mijn && !r2) $('inp').focus({ preventScroll: true }); else $('inp').blur(); }
  }
  // Toetsenbord open op een telefoon: alleen de vraag en je antwoord tonen, zodat alles erboven past
  let hoogst = 0, br = 0; const vv = window.visualViewport;
  const toets = () => { if (innerWidth !== br) { br = innerWidth; hoogst = 0; } const h = vv.height; hoogst = Math.max(hoogst, h); const aan = document.body.classList.contains('staand') && document.activeElement === $('inp') && h < hoogst * .78; document.body.classList.toggle('toets', aan); $('stage').style.setProperty('--zicht', h + 'px'); if (aan) scrollTo(0, 0); };
  if (vv) { vv.addEventListener('resize', toets); $('inp').addEventListener('focus', toets); $('inp').addEventListener('blur', toets); toets(); }
  $('ctrl').onsubmit = e => { e.preventDefault(); const v = $('inp').value.trim(); if (!v || S.beurt !== ik || S.klaar) return; send({ t: 'antw', v, q: S.nr }); $('inp').value = ''; $('inp').focus({ preventScroll: true }); };
  $('pas').onclick = () => { if (S.beurt === ik && !S.klaar) send({ t: 'pas', q: S.nr }); };
  $('wand').addEventListener('click', e => {
    const b = e.target.closest('[data-w]'); if (!b || S?.fase !== 'r2' || S.beurt !== ik || S.klaar || S.pauze) return;
    const i = +b.dataset.w; sel = sel.includes(i) ? sel.filter(x => x !== i) : [...sel, i].slice(-4); S.sel = sel; drawStudio(ik); bediening(); send({ t: 'sel', w: sel, q: S.nr });
  });
}
