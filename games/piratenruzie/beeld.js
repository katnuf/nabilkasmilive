// Het beeld van het spel voor de telefoons: de 3D van de ronde, met daaroverheen alles wat de stream óók ziet (titels, tekstballonnen, kreten, uitslag).
// Dat zijn gewone html-elementen en die zitten niet in het 3D-doek. Daarom tekenen we ze hier na op één doek, en dat doek gaat als video naar de spelers.
// Een ronde zegt met RONDE.lagen (css-keuze) welke elementen mee moeten, en met RONDE.heel of het hele beeld nodig is (filmpje) of alleen het midden (tijdens het spel).
const RAD = Math.PI / 180, DICHT = /^(SCRIPT|STYLE|TEMPLATE|NAV|BUTTON|INPUT|SELECT|svg)$/i, stijlen = new WeakMap(), regelsVan = new WeakMap(), maten = {};
const stijl = e => { let s = stijlen.get(e); if (!s) stijlen.set(e, s = e.ownerDocument.defaultView.getComputedStyle(e)); return s; };
const px = s => parseFloat(s) || 0, leeg = k => !k || k === 'transparent' || /,\s*0\)$|\/ 0\)$/.test(k);
/* draaiing en grootte van één element, uit rotate, scale en transform */
function draai(s) { let h = 0, m = 1; if (s.rotate && s.rotate !== 'none') h += px(s.rotate) * RAD; if (s.scale && s.scale !== 'none') m *= parseFloat(s.scale); const t = /^matrix\(([^,]+),([^,]+)/.exec(s.transform); if (t) { h += Math.atan2(+t[2], +t[1]); m *= Math.hypot(+t[1], +t[2]); } return [h, m]; }

export function maakBeeld() {
  const c = document.createElement('canvas'), x = c.getContext('2d', { alpha: false }); c.width = 960; c.height = 540; x.fillStyle = '#0b4f8a'; x.fillRect(0, 0, 960, 540);
  let B = null, spoor = null;      // B = het stuk van het scherm dat meegaat: { l, t, w, h, k }

  const vak = (w, h, r) => { x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, Math.min(r, w / 2, h / 2)); };
  const zetOp = (r, h, m) => { x.translate(r.left + r.width / 2, r.top + r.height / 2); x.rotate(h); x.scale(m, m); };
  const rond = (s, w) => s.borderTopLeftRadius.endsWith('%') ? px(s.borderTopLeftRadius) / 100 * w : px(s.borderTopLeftRadius);
  function schaduwen(s, w, h, r) { // alleen de harde randen en schaduwen van onze kaarten; zachte schaduw slaan we over
    if (s.boxShadow === 'none') return; for (const q of s.boxShadow.split(/,(?![^(]*\))/).reverse()) { if (q.includes('inset')) continue; const [ox, oy, wazig, erbij] = (q.replace(/(rgba?|color)\([^)]*\)/, '').match(/-?[\d.]+px/g) || []).map(px), k = /(rgba?|color)\([^)]*\)/.exec(q)?.[0]; if (!k || leeg(k) || wazig > 1) continue; x.fillStyle = k; x.beginPath(); x.roundRect(-w / 2 + ox - erbij, -h / 2 + oy - erbij, w + erbij * 2, h + erbij * 2, Math.max(0, Math.min(r + erbij, w / 2 + erbij, h / 2 + erbij))); x.fill(); }
  }
  function plaatje(b, bw, bh, w, h, soort) { if (!bw || !bh) return; const f = soort === 'contain' ? Math.min(w / bw, h / bh) : soort === 'cover' ? Math.max(w / bw, h / bh) : 0; if (!f) return x.drawImage(b, -w / 2, -h / 2, w, h); const W = bw * f, H = bh * f; if (soort === 'cover') { const sw = w / f, sh = h / f; x.drawImage(b, (bw - sw) / 2, (bh - sh) / 2, sw, sh, -w / 2, -h / 2, w, h); } else x.drawImage(b, -W / 2, -H / 2, W, H); }
  /* waar breekt de tekst af? Dat onthouden we zolang tekst en breedte hetzelfde blijven */
  function regels(n, ouder) {
    const sleutel = n.data + ouder.offsetWidth + stijl(ouder).fontSize, oud = regelsVan.get(n); if (oud?.sleutel === sleutel) return oud; const r = n.ownerDocument.createRange(), uit = []; r.selectNodeContents(n);
    if (r.getClientRects().length < 2) uit.push([0, n.data.length]); else { let van = 0, vorig = -1e9; for (let i = 0; i < n.data.length; i++) { r.setStart(n, i); r.setEnd(n, i + 1); const q = r.getClientRects()[0]; if (!q || !q.width) continue; if (q.left < vorig - 2) { uit.push([van, i]); van = i; } vorig = q.left; } uit.push([van, n.data.length]); }
    const o = { sleutel, uit, r }; regelsVan.set(n, o); return o;
  }
  function tekst(n, ouder, s, h, m) {
    if (!n.data.trim()) return; const { uit, r } = regels(n, ouder), f = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; x.font = f; const mt = maten[f] ||= (q => (q.fontBoundingBoxAscent - q.fontBoundingBoxDescent) / 2)(x.measureText('H')), rand = px(s.webkitTextStrokeWidth);
    for (const [a, b] of uit) { const t = n.data.slice(a, b).replace(/\s+/g, ' ').trim(); if (!t) continue; try { r.setStart(n, a); r.setEnd(n, b); } catch { continue; } const q = r.getBoundingClientRect(); if (!q.width) continue; x.save(); zetOp(q, h, m); x.font = f; x.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing; x.textAlign = 'center'; if (rand) { x.lineWidth = rand; x.lineJoin = 'round'; x.strokeStyle = s.webkitTextStrokeColor; x.strokeText(t, 0, mt); } x.fillStyle = s.color; x.fillText(t, 0, mt); x.restore(); }
  }
  function verf(e, h, m, diep = 0) {
    if (DICHT.test(e.tagName) || diep > 8) return; const s = stijl(e); if (s.display === 'none' || s.visibility === 'hidden') return; const zicht = +s.opacity; if (zicht < .02) return;
    const [dh, dm] = draai(s); h += dh; m *= dm; if (m < .02) return; const r = e.getBoundingClientRect(), w = e.offsetWidth, hg = e.offsetHeight; if (!r.width && !e.childNodes.length) return; x.save(); x.globalAlpha *= zicht;
    const rad = rond(s, w); x.save(); zetOp(r, h, m); schaduwen(s, w, hg, rad); const verloop = s.backgroundImage.startsWith('linear') && s.backgroundImage.match(/(rgba?|color)\([^)]*\)/g);
    if (!leeg(s.backgroundColor)) { x.fillStyle = s.backgroundColor; vak(w, hg, rad); x.fill(); } if (verloop) { const g = x.createLinearGradient(...(/^linear-gradient\((rgb|color)/.test(s.backgroundImage) ? [0, -hg / 2, 0, hg / 2] : [-w / 2, 0, w / 2, 0])); try { verloop.forEach((k, i) => g.addColorStop(verloop.length < 2 ? 0 : i / (verloop.length - 1), k)); x.fillStyle = g; vak(w, hg, rad); x.fill(); } catch { } }
    if (e.classList.contains('ballon')) { const k = e.classList.contains('l') ? .32 : e.classList.contains('r') ? -.32 : 0, f = px(s.fontSize); for (const [b, o, kl] of [[.5, .86, '#1d2150'], [.31, .5, s.backgroundColor]]) { x.fillStyle = kl; x.beginPath(); x.moveTo(k * w - b * f, hg / 2 - 1); x.lineTo(k * w + b * f, hg / 2 - 1); x.lineTo(k * w, hg / 2 + o * f); x.fill(); } }
    const T = e.tagName; if (T === 'IMG' || T === 'VIDEO' || T === 'CANVAS') { if (rad) { vak(w, hg, rad); x.clip(); } try { if (T === 'IMG') { if (e.complete) plaatje(e, e.naturalWidth, e.naturalHeight, w, hg, s.objectFit); } else if (T === 'VIDEO') plaatje(e, e.videoWidth, e.videoHeight, w, hg, s.objectFit); else x.drawImage(e, -w / 2, -hg / 2, w, hg); } catch { } }
    x.restore(); if (s.overflowX !== 'visible' && s.overflowX !== 'auto') { const nu = x.getTransform(); zetOp(r, h, m); vak(w, hg, rad); x.clip(); x.setTransform(nu); }      // wat buiten een kaart valt, blijft weg
    for (const k of e.childNodes) if (k.nodeType === 3) tekst(k, e, s, h, m); else if (k.nodeType === 1) verf(k, h, m, diep + 1); x.restore();
  }
  function wortel(e, midden) { let h = 0, m = 1; for (let o = e.parentElement; o && o !== e.ownerDocument.body; o = o.parentElement) { const s = stijl(o); if (s.display === 'none') return; const [a, b] = draai(s); h += a; m *= b; }
    x.save(); if (midden) { const r = e.getBoundingClientRect(), f = Math.min(1, (B.w - 12) / Math.max(1, r.width)), w = r.width * f, l = Math.max(B.l + 6, Math.min(B.l + B.w - 6 - w, r.left + (r.width - w) / 2)); if (r.width) { x.translate(l, r.top + r.height / 2); x.scale(f, f); x.translate(-r.left, -r.top - r.height / 2); } }      // tijdens het spel gaat alleen het midden mee: schuif een kreet dan naar binnen
    verf(e, h, m); x.restore(); }
  /* vlak = het element waarvan het beeld meegaat; bij een ronde is dat het 3D-doek, daar komt ook de achtergrond vandaan */
  function teken(vlak, lagen, heel) {
    const r = vlak.getBoundingClientRect(); if (r.width < 40 || r.height < 40) return; let a = r.width / r.height, l = r.left, w = r.width; const max = heel ? 2.2 : 1.36; if (a > max) { w = r.height * max; l += (r.width - w) / 2; a = max; }
    const b = Math.round(Math.sqrt((heel ? 518400 : 420000) * a) / 8) * 8, hg = Math.round(b / a / 8) * 8; if (Math.abs(c.width - b) > 8 || Math.abs(c.height - hg) > 8) { c.width = b; c.height = hg; } const k = c.width / w; B = { l, t: r.top, w, h: r.height, k };
    x.setTransform(k, 0, 0, c.height / r.height, -l * k, -r.top * c.height / r.height); x.globalAlpha = 1; x.fillStyle = '#0b4f8a'; x.fillRect(l, r.top, w, r.height); if (vlak.tagName === 'CANVAS') x.drawImage(vlak, r.left, r.top, r.width, r.height);
    for (const e of lagen) try { wortel(e, !heel); } catch (f) { console.warn('Beeld:', f); }
  }
  return { doek: c, teken, spoor: () => { if (!spoor) { spoor = c.captureStream(24).getVideoTracks()[0]; spoor.contentHint = 'motion'; } return spoor; } };
}
