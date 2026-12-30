// ZONDER HOST: speel met vrienden, ieder op zijn eigen telefoon. Geen account en geen camera's nodig.
// Wie de kamer opent, is de baas: op zijn telefoon draaien de regels en hij stuurt iedereen wat er te zien is. De rest verbindt met zijn kamercode (PeerJS).
// Lege plekken speelt de computer. Valt iemand weg, dan neemt de computer het over tot hij terug is.
import { maakSpel, maakBot } from './regels.js?v=42';
import { maak } from './toneel.js?v=42';
import { maakTelefoon, klokker } from './telefoon.js?v=42';
import { maakPop } from './poppen.js?v=42';
import { kast, COMPUTER, legenda, wakker } from './gedeeld.js?v=42';
import * as KLANK from './klank.js?v=42';
const el = id => document.getElementById(id), ls = kast('localStorage'), ss = kast('sessionStorage'), SK = 'letterkapper.kamer', VOOR = 'nabilkasmi-letterkapper-', LET = 'BCDFGHJKLMNPRSTVWXZ', netjes = c => String(c || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5), schoon = n => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 12);
const nieuweCode = () => Array.from(crypto.getRandomValues(new Uint32Array(5)), n => LET[n % LET.length]).join(''), kaartje = () => Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join('');
const lees = s => { try { const m = typeof s === 'string' && s.length < 20000 ? JSON.parse(s) : null; return m && typeof m === 'object' ? m : null; } catch { return null; } };

export default function () {
  let tel = null, naam = '', code = netjes(new URLSearchParams(location.search).get('kamer')), geluid = ls.get('letterkapper-geluid') ?? true; KLANK.stil(!geluid); addEventListener('pointerdown', () => KLANK.wek());
  const toon = x => { for (const s of ['laden', 'formK']) el(s).hidden = s !== x; el('open').hidden = !x; el('speel').hidden = !!x; }, fout = t => { el('foutK').textContent = t || ''; el('foutK').hidden = !t; };
  const knop = (t, f, k = 'groot') => { const b = maak('button', k, t); b.type = 'button'; b.onclick = f; return b; };
  /* ---------- het beginscherm ---------- */
  el('legendaK').replaceChildren(legenda()); el('naamK').value = ls.get('letterkapper-naam') || ''; el('codeK').value = code; const metCode = !!code; el('nieuwV').hidden = metCode; el('codeV').hidden = metCode; el('meeK').textContent = metCode ? `Meedoen met kamer ${code}` : 'Meedoen'; el('meeK').classList.toggle('klein', !metCode); el('meeK').classList.toggle('groot', metCode); if (metCode) { el('formK').append(el('meeK')); const a = maak('a', 'tekstknop', 'Liever zelf een kamer openen'); a.href = location.pathname; el('formK').append(a); }
  const mijnNaam = () => { naam = schoon(el('naamK').value); if (!naam) { fout('Vul eerst je naam in.'); el('naamK').focus(); return false; } fout(''); ls.set('letterkapper-naam', naam); KLANK.wek(); return true; };
  el('nieuwK').onclick = () => { if (mijnNaam()) baas(); }; el('meeK').onclick = () => { if (!mijnNaam()) return; code = netjes(el('codeK').value); if (code.length !== 5) { fout('Een kamercode heeft 5 letters.'); return el('codeK').focus(); } gast(); };
  el('formK').onsubmit = e => { e.preventDefault(); (metCode || netjes(el('codeK').value) ? el('meeK') : el('nieuwK')).click(); };

  function scherm(opties) {
    toon(null); wakker(); history.replaceState(null, '', '?kamer=' + code); tel?.e.remove();
    tel = maakTelefoon(el('speel'), { cam: id => maakPop(id).e, geluidKnop: { aan: () => geluid, wissel: () => { geluid = !geluid; ls.set('letterkapper-geluid', geluid); KLANK.wek(); KLANK.stil(!geluid); return geluid; } }, ...opties });
    KLANK.laad(); tel.laad().catch(e => console.error(e)); addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input')) return; const c = e.key === 'Enter' ? '⏎' : e.key === 'Backspace' ? '⌫' : /^[a-z]$/i.test(e.key) ? e.key.toLowerCase() : ''; if (c) { e.preventDefault(); tel.toets(c); } });
  }
  /* de code en de deelknop */
  const delen = () => { const d = maak('div', 'code'), b = maak('b', '', code), k = knop('Deel de link', async () => { const url = location.origin + location.pathname + '?kamer=' + code, t = 'Speel mee met De Letterkapper! Kamer ' + code; try { if (navigator.share && matchMedia('(pointer:coarse)').matches) return await navigator.share({ title: 'De Letterkapper', text: t, url }); } catch (e) { if (e?.name === 'AbortError') return; } try { await navigator.clipboard.writeText(url); k.textContent = 'Link gekopieerd'; } catch { k.textContent = 'Geef de code door'; } setTimeout(() => { k.textContent = 'Deel de link'; }, 2500); }, 'klein'); b.setAttribute('aria-label', 'Kamercode ' + [...code].join(' ')); d.append(b, k); return d; };

  /* ================= de baas: hier draait het spel ================= */
  function baas(oud = null) {
    let vuil = true, peer = null, net = 'Kamer openen…', pogingen = 0; const conns = new Set();
    const spel = maakSpel({ wijzig: () => { vuil = true; }, gehad: ls.get('letterkapper-gehad') || [], bewaar: l => ls.set('letterkapper-gehad', l), herstel: oud?.stand }), S = spel.S, bot = maakBot(spel); S.host = null;
    const P = oud?.plekken.map((p, i) => ({ ...p, conn: null, weg: p.soort === 'mens' && i !== oud.ik ? Date.now() : 0 })) || COMPUTER.map((n, i) => i ? { naam: n, soort: 'bot' } : { naam, soort: 'mens' }); let ik = oud?.ik ?? 0; code = oud?.code || nieuweCode();
    const inZaal = () => ['lobby', 'einde'].includes(S.fase);
    function werk() { for (const [i, p] of P.entries()) if (p.soort === 'mens' && p.weg && inZaal() && Date.now() - p.weg > 12000) P[i] = { naam: COMPUTER[i], soort: 'bot' }; const n = P.map(p => p.naam), b = P.map((p, i) => i !== ik && (p.soort === 'bot' || !!p.weg && Date.now() - p.weg > 9000)); if (n.join() !== S.spelers.join() || b.join() !== S.inst.bot.join()) { S.spelers = n; S.inst.bot = b; vuil = true; } }
    const beeld = () => ({ ...spel.beeld(), stoel: P.map(p => p.soort === 'bot' ? 'bot' : p.weg ? 'weg' : 'mens'), muz: spel.muziek(), kamer: P[ik].naam });
    const zend = (c, m) => { if (c?.open) try { c.send(JSON.stringify(m)); } catch (e) { console.warn('Zenden:', e); } };
    function rond() { const v = beeld(); tel.zet(ik); tel.toon(v); KLANK.muziek(v.muz); P.forEach((p, i) => { if (p.conn) zend(p.conn, { t: 'S', ik: i, v }); }); if (S.fase !== 'raad') ss.set(SK, { rol: 'baas', code, naam, ik, stand: spel.stand(), plekken: P.map(({ naam, soort, kaart }) => ({ naam, soort, kaart })), op: Date.now() }); }
    const ruil = (a, b) => { if (S.fase !== 'lobby' || a === b || P[b]?.soort !== 'bot') return; P[b] = P[a]; P[a] = { naam: COMPUTER[a], soort: 'bot' }; if (ik === a) ik = b; werk(); vuil = true; tel.opnieuw(); };
    /* de knoppen in de wachtkamer en na afloop */
    const netT = maak('p', 'uitleg klein_'), hulp = maak('p', 'uitleg klein_ lang_', 'Lege plekken speelt de computer. Tik op een camera om van plek te wisselen.'), duo = maak('div', 'kiesduo'), kort = [2, 4].map(n => { const b = maak('button', '', n === 2 ? 'Kort potje' : 'Gewoon potje'); b.type = 'button'; b.onclick = () => { spel.host({ t: 'inst', w: { woorden: n } }); ls.set('letterkapper-woorden', n); }; duo.append(b); return b; }), startK = knop('Start het spel', () => { KLANK.snd('klik'); spel.begin(); }), terugK = knop('Terug naar de kamer', () => spel.host({ t: 'lobby' }), 'klein'), zaal = maak('div', 'stapelp'), na = maak('div', 'stapelp'), codeB = maak('div'); zaal.append(codeB, netT, hulp, duo); S.inst.woorden = ls.get('letterkapper-woorden') === 2 ? 2 : S.inst.woorden;
    const voet = v => { const n = v.stoel.filter(q => q === 'mens').length; netT.textContent = net; netT.hidden = !net; kort.forEach((b, i) => b.setAttribute('aria-pressed', S.inst.woorden === [2, 4][i])); if (v.fase === 'einde') { startK.textContent = 'Nog een keer'; na.append(startK, terugK); return [na]; } startK.textContent = n > 1 ? `Start met ${n} spelers` : 'Start het spel'; zaal.append(startK); return [zaal]; };
    scherm({ doe: a => { spel.zet(ik, a); }, voet, klikCam: id => ruil(ik, +id[1]) }); codeB.replaceChildren(delen()); werk();

    function online() {
      peer = new Peer(VOOR + code, KAPPER.broker); peer.on('open', () => { net = ''; pogingen = 0; vuil = true; tel.opnieuw(); });
      peer.on('disconnected', () => setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000));
      peer.on('error', e => { console.warn('Peer:', e.type); if (e.type === 'unavailable-id' && !oud) { code = nieuweCode(); history.replaceState(null, '', '?kamer=' + code); codeB.replaceChildren(delen()); } if (['network', 'server-error', 'socket-error', 'socket-closed', 'unavailable-id'].includes(e.type)) { net = ++pogingen > 2 ? 'Samen spelen lukt nu niet, alleen spelen wel. We blijven het proberen.' : 'Kamer openen…'; tel.opnieuw(); } if (peer.destroyed) setTimeout(online, 3000); });
      peer.on('connection', c => { if (conns.size > 12) return c.close(); conns.add(c); c.gezien = Date.now(); c.on('data', s => { const m = lees(s); if (m) hoor(c, m); }); const los = () => { conns.delete(c); const p = P.find(q => q.conn === c); if (p) { p.conn = null; p.weg = Date.now(); vuil = true; } }; c.on('close', los); c.on('error', los); });
    }
    function hoor(c, m) {
      c.gezien = Date.now(); const i = P.findIndex(p => p.conn === c);
      if (m.t === 'mee' && i < 0 && typeof m.kaart === 'string' && m.kaart.length > 8) {
        const nm = schoon(m.naam) || 'Speler'; let j = P.findIndex(p => p.kaart === m.kaart); if (j < 0) j = [2, 1, 3, 0].find(k => P[k].soort === 'bot') ?? -1; if (j < 0) return zend(c, { t: 'vol' });
        try { P[j].conn?.close(); } catch { } P[j] = { naam: nm, soort: 'mens', kaart: m.kaart.slice(0, 40), conn: c, weg: 0 }; werk(); vuil = true; if (inZaal()) KLANK.snd('ting'); return;
      }
      if (i < 0) return; if (P[i].weg) { P[i].weg = 0; vuil = true; } if (m.t === 'doe') spel.zet(i, m.a); if (m.t === 'plek' && Number.isInteger(m.i)) ruil(i, m.i); if (m.t === 'dag') { P[i].conn = null; P[i].weg = Date.now() - 1e6; vuil = true; }
    }
    online(); setInterval(() => { spel.tik(); bot(); if (vuil) { vuil = false; rond(); } else if (['raad', 'laden', 'lade'].includes(S.fase)) tel.toon(beeld()); }, 50);
    setInterval(() => { werk(); vuil = true; for (const p of P) if (p.conn && Date.now() - p.conn.gezien > 9000 && !p.weg) p.weg = Date.now(); }, 2000);
    addEventListener('beforeunload', e => { if (!inZaal() && P.filter(p => p.conn).length) e.preventDefault(); }); window.letterkapper = { spel, get tel() { return tel; }, P, get code() { return code; } };
  }

  /* ================= een gast: ziet wat de baas stuurt ================= */
  function gast() {
    const bek = ss.get(SK), kaart = bek?.rol === 'gast' && bek.code === code ? bek.kaart : kaartje(); ss.set(SK, { rol: 'gast', code, naam, kaart, op: Date.now() });
    let peer = null, conn = null, laatst = 0, ik = 0, ooit = false, v = null, vuil = false, klaar = false, tm; const klok = klokker(), send = m => { if (conn?.open) conn.send(JSON.stringify(m)); };
    const wachtT = maak('p', 'uitleg'), uit = maak('div', 'stapelp'); uit.append(legenda(), wachtT); const weg = maak('div', 'los'); weg.append(maak('b', '', 'Even geen verbinding'), maak('span', '', 'We proberen het opnieuw…')); weg.hidden = true;
    const voet = n => { wachtT.textContent = n.fase === 'einde' ? `${n.kamer} kan nog een potje starten.` : `Je bent binnen! ${n.kamer} start het spel. Tik op een lege plek om van team te wisselen.`; return [uit]; };
    const stop = t => { klaar = true; clearTimeout(tm); peer?.destroy(); ss.set(SK, null); toon('formK'); fout(t); };
    const nee = () => { el('ladenT').textContent = 'Kamer zoeken…'; toon('laden'); }; nee(); el('naarLogin').hidden = true;
    function zoek() {
      peer = new Peer(KAPPER.broker); peer.on('open', bel); peer.on('disconnected', () => setTimeout(() => { if (!klaar && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000));
      peer.on('error', e => { console.warn('Peer:', e.type); if (klaar) return; if (e.type === 'peer-unavailable') { if (!ooit) return stop(`Kamer ${code} bestaat niet (meer). Klopt de code?`); return straks(); } if (peer.destroyed) setTimeout(zoek, 3000); });
    }
    const straks = () => { clearTimeout(tm); tm = setTimeout(() => { if (!klaar) peer.open ? bel() : straks(); }, 2500); };
    function bel() {
      clearTimeout(tm); const was = conn; conn = null; try { was?.close(); } catch { } const c = conn = peer.connect(VOOR + code, { reliable: true }); tm = setTimeout(() => { if (c === conn && !c.open) { if (!ooit) el('ladenT').textContent = 'Verbinden duurt lang. We blijven het proberen…'; bel(); } }, 12000);
      c.on('open', () => { clearTimeout(tm); laatst = Date.now(); c.send(JSON.stringify({ t: 'mee', naam, kaart })); }); c.on('close', () => { if (c === conn) straks(); });
      c.on('data', s => { if (c !== conn) return; const m = lees(s); if (!m) return; laatst = Date.now(); if (m.t === 'vol') return stop('Deze kamer is vol.'); if (m.t !== 'S' || !m.v?.spelers) return; v = m.v; ik = m.ik; klok.geef(v); vuil = true; if (!ooit) { ooit = true; scherm({ doe: a => send({ t: 'doe', a }), voet, klikCam: id => { if (v.fase === 'lobby') send({ t: 'plek', i: +id[1] }); } }); tel.e.append(weg); } });
    }
    zoek(); setInterval(() => { if (!ooit || klaar) return; const stil_ = Date.now() - laatst > 6000; weg.hidden = !stil_; if (stil_ && !conn?.open) return; if (vuil || ['raad', 'laden', 'lade'].includes(v.fase)) { vuil = false; tel.zet(ik); tel.toon(klok.nu()); KLANK.muziek(v.muz); } }, 60);
    setInterval(() => { send({ t: 'hi' }); if (ooit && !klaar && Date.now() - laatst > 12000) { laatst = Date.now() - 6500; if (peer.open) bel(); } }, 2500); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && ooit && !klaar && Date.now() - laatst > 4000 && peer.open) bel(); }); addEventListener('pagehide', e => { if (!e.persisted) send({ t: 'dag' }); });
    window.letterkapper = { get tel() { return tel; }, get v() { return v; }, get conn() { return conn; } };
  }

  /* wie zijn pagina ververst, zit vanzelf weer in dezelfde kamer */
  const o = ss.get(SK); if (o && o.code === code && Date.now() - o.op < 1800e3) { naam = o.naam; return o.rol === 'baas' ? baas(o) : gast(); } toon('formK');
}
