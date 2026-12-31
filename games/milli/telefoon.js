// Telefoonversie: het spel staand in beeld, voor TikTok. Kijkt alleen mee met het venster van Nabil (window.milliBeeld in host.js).
export default function () {
  document.body.classList.add('tel'); zetStaand(); document.title = 'Telefoonversie – Wie wil een millie';
  $('start').hidden = true; $('zaal').hidden = false; $('vSpeler').muted = $('vNabil').muted = true;   // geluid komt uit het grote venster
  const film = (v, s) => { if (v.srcObject !== s) v.srcObject = s; if (s && v.paused) v.play().catch(() => { }); };
  const tekst = (id, t) => { $(id).textContent = t; $(id).hidden = !t; };
  let oud = '', wel = false;
  function kijk() {
    if (!window.opener || opener.closed) return wel ? close() : ($('vraag').textContent = 'Open de telefoonversie vanuit de regie.');
    let b; try { b = opener.milliBeeld?.(); } catch (e) { console.warn(e); } if (!b) return; wel = true;
    film($('vNabil'), b.nabil); film($('vSpeler'), b.speler); $('camS').classList.toggle('dicht', b.dicht); $('stage').dataset.m = b.modus;
    tekst('pSpeler', b.pS); tekst('pNabil', b.pN); $('nSpeler').textContent = b.S?.naam || 'Speler';
    // Alleen opnieuw tekenen als er iets verandert; de klok loopt zelf door
    const k = JSON.stringify([b.cad, b.S], (n, w) => n === 'left' ? undefined : w); if (k === oud) return; oud = k;
    if (b.S) { soundFor(b.S); drawBoard(b.S, 'tel'); }
    else { prev = null; drawBoard({ phase: 'intro', level: 0, right: 0, lives: { ff: true, chat: true, nabil: true, pas: true }, cad: b.cad }, 'tel'); $('vraag').textContent = 'Wie wil een millie'; }
  }
  setInterval(kijk, 150); kijk(); start3d();
  $('nabilKies').onclick = e => { const b = e.target.closest('button'); if (b) opener?.milliGok?.(+b.dataset.i); };
  document.body.ondblclick = () => volScherm(true);
}
