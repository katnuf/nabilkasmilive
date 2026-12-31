// Telefoonversie: het spel staand in beeld, voor TikTok. Kijkt alleen mee met het venster van Nabil (window.drerrieBeeld in host.js).
export default function () {
  document.body.classList.add('tel'); zetStaand(); document.title = 'Telefoonversie – De Slimste Drerrie'; haalFilms();
  $('start').hidden = true; $('zaal').hidden = false; document.querySelectorAll('video').forEach(v => { v.muted = true; });   // geluid komt uit het grote venster
  let oud = '', studio = null;
  // Dit venster is geopend vanuit het beeldvenster of vanuit het regievenster
  const zoek = () => { for (const f of [() => studio, () => opener, () => opener.opener]) try { const w = f(); if (w && !w.closed && w.drerrieBeeld) return w; } catch { } return null; };
  function kijk() {
    const w = zoek(); if (!w) { if (studio?.closed) close(); return; } studio = w;
    let b; try { b = w.drerrieBeeld(); } catch (e) { console.warn(e); } if (!b) return;
    film($('vNabil'), b.nabil); b.sp.forEach((s, i) => film($('v' + i), s)); $('stage').dataset.m = b.modus; $('pNabil').textContent = b.pN; $('pNabil').hidden = !b.pN;
    const k = JSON.stringify({ ...b.S, klok: b.S.klok.run, sp: b.S.sp.map((p, i) => p && b.S.klok.run && b.S.beurt === i ? { ...p, t: 0 } : p) }); if (k === oud) return; oud = k; zetS(b.S); drawStudio(); effecten();
  }
  setInterval(kijk, 150); kijk();
  document.body.ondblclick = () => volScherm(true);
}
