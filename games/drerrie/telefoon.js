// Telefoonversie: het spel staand in beeld, voor TikTok. Kijkt alleen mee met het venster van Nabil (window.drerrieBeeld in host.js).
export default function () {
  document.body.classList.add('tel'); zetStaand(); document.title = 'Telefoonversie – De Slimste Drerrie';
  $('start').hidden = true; $('zaal').hidden = false; document.querySelectorAll('video').forEach(v => { v.muted = true; });   // geluid komt uit het grote venster
  let oud = '', wel = false;
  function kijk() {
    if (!window.opener || opener.closed) { if (wel) close(); return; }
    let b; try { b = opener.drerrieBeeld?.(); } catch (e) { console.warn(e); } if (!b) return; wel = true;
    film($('vNabil'), b.nabil); b.sp.forEach((s, i) => film($('v' + i), s)); $('stage').dataset.m = b.modus; $('pNabil').textContent = b.pN; $('pNabil').hidden = !b.pN;
    const k = JSON.stringify({ ...b.S, klok: b.S.klok.run, sp: b.S.sp.map((p, i) => p && b.S.klok.run && b.S.beurt === i ? { ...p, t: 0 } : p) }); if (k === oud) return; oud = k; zetS(b.S); drawStudio(); effecten();
  }
  setInterval(kijk, 150); kijk();
  document.body.ondblclick = () => volScherm(true);
}
