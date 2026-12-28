/* Scherm van de gast: camera aan, wachten tot Nabil hem binnenlaat, en meelezen. */
import { $, el, film, openCam, camFout } from './beeld.js?v=2';
const code = location.hash.slice(1), host = 'kasmi-verhalen-' + code;
const fout = t => { $('gFout').hidden = !t; $('gFout').textContent = t || ''; }, stand = t => { $('gS').textContent = t; };
if (!/^[0-9a-f]{24}$/.test(code)) { fout('Deze link klopt niet. Vraag Nabil om een nieuwe.'); $('gGa').disabled = true; }
let stream, peer, conn, binnen = false, tm;
$('gF').onsubmit = async e => {
  e.preventDefault(); fout(''); $('gGa').disabled = true;
  try { stream = await openCam(); } catch (x) { $('gGa').disabled = false; return fout(camFout(x)); }
  $('gF').hidden = $('gKop').hidden = true; $('gV').hidden = false; film($('gvI'), stream); $('gnI').textContent = $('gN').value.trim(); start();
};
function start() {
  stand('Verbinden met Nabil…'); peer = new Peer({ config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] } });
  peer.on('open', maak); peer.on('disconnected', () => setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000));
  peer.on('error', e => { console.warn(e.type); if (e.type === 'peer-unavailable') stand('Nabil heeft de studio nog niet open. We proberen het zo weer.'); opnieuw(); });
  // alleen de studio van Nabil mag bellen
  peer.on('call', c => { if (c.peer !== host) return c.close(); c.answer(stream); c.on('stream', s => { binnen = true; film($('gvN'), s); stand('Je bent in beeld.'); }); });
}
const opnieuw = () => { clearTimeout(tm); tm = setTimeout(maak, 5000); };
function maak() {
  if (peer.destroyed) return start(); if (conn?.open) return;
  const c = conn = peer.connect(host, { metadata: { naam: $('gN').value.trim() }, reliable: true });
  c.on('open', () => stand('Je staat in de wacht. Nabil laat je zo binnen.'));
  c.on('data', m => { if (m?.t !== 'V') return; const v = m.v; $('gTekst').hidden = !v; if (v) $('gTekst').replaceChildren(el('header', {}, el('b', {}, String(v.titel)), el('span', {}, String(v.rechts))), el('p', {}, String(v.tekst))); });
  c.on('close', () => { film($('gvN'), null); $('gTekst').hidden = true; stand(binnen ? 'Je bent uit beeld. Dit scherm mag dicht, of wacht tot Nabil je weer binnenlaat.' : 'Verbinding weg. We proberen het opnieuw.'); binnen = false; opnieuw(); });
}
