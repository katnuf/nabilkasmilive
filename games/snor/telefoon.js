// Telefoonversie: het spel staand in beeld, voor TikTok. Kijkt alleen mee met het venster van Nabil (window.snorBeeld in host.js).
export default function () {
  const el = id => document.getElementById(id); opTel = stom = true; document.body.classList.add('telv'); document.title = 'TikTok-versie – Wie is de Snor?';
  el('zaal').setAttribute('viewBox', '0 0 1920 1080'); el('zaal').style.height = '1920px'; el('zaal').style.width = '1080px';
  el('start').hidden = true; el('studio').hidden = false; schaal(); laadFilm(); let wel = false, streams = {}, knipT = -1, introW = 0;
  const cams = () => V?.spelers.forEach(p => { const v = document.querySelector(`#sp${p.id} video`); if (v) { v.muted = true; film(v, p.dicht ? null : streams[p.id]); } }); rijKlaar = cams;
  function kijk() {
    if (!window.opener || opener.closed) { if (wel) close(); return; }
    let b; try { b = opener.snorBeeld?.(); } catch (e) { console.warn(e); } if (!b?.V) return; wel = true;
    zetDesign(b.design); if (knipT !== b.knipN) { if (knipT >= 0) knip(); knipT = b.knipN; } streams = b.sp; film(el('vNabil'), b.nabil); el('pNabil').textContent = b.pN; el('pNabil').hidden = !b.pN; el('hostcam').classList.toggle('stil', !!b.ikStil);
    if (animAan !== b.animAan) animAan = b.animAan; const wasI = introW; introW = b.introT;
    if (V !== b.V) { V = b.V; off = 0; studio(); } cams(); if (V.onthuld) filmSnor(V.spelers.find(p => p.id === V.snor)?.dicht ? null : streams[V.snor]);
    toonKijk(b.kijk); if (b.kijk) { film(el('kVid'), b.kS); el('kP').textContent = b.kP; el('kP').hidden = !b.kP; }
    if (introW !== wasI) { if (introW) speelFilm('intro', introW); else if (filmNu === 'intro' && Date.now() - wasI < INTRO - 200) stopFilm(); }
  }
  setInterval(kijk, 120); kijk();
  document.body.ondblclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch { } };
}
