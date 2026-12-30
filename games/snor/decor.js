// De designs. Elk design is een ruimte met twee beelden uit de map decor: licht aan en licht uit.
// Valt het licht uit, dan staat hij er ineens. Dat gebeurt op spannende momenten, en soms heel even zomaar.
const DESIGNS = { kapsalon: 'De Kapsalon', verhoor: 'De Verhoorkamer', steeg: 'De Steeg', theater: 'Het Theater', landhuis: 'Het Landhuis', bewaking: 'De Bewakingskamer', klassiek: 'Klassiek' };
const RUSTIG = matchMedia('(prefers-reduced-motion:reduce)').matches;
let design = '', donker = false, knipN = 0;

// op het staande scherm van een speler staat niet de studiomuur, maar de ruimte zelf achter de camera's
const decorPad = (id, l) => speler && opTel ? foto(id, l) : `decor/${id}-${opTel ? 'staand' : 'liggend'}-${l}.webp?v=42`;
function zetDesign(id) {
  if (!DESIGNS[id]) id = 'klassiek'; if (id === design) return; design = id;
  const st = $('#st'); st.dataset.design = id;
  for (const l of ['uit', 'aan']) {
    const i = $('#d-' + l); if (id === 'klassiek') { i.removeAttribute('src'); continue; }
    i.src = decorPad(id, l);
  }
  weer.length = 0;
}

// alvast ophalen, zodat de volgende plek er meteen staat
const laadDecor = id => { for (const l of ['aan', 'uit']) new Image().src = decorPad(id, l); };

// Wanneer is het donker: als iedereen zijn rol bekijkt, zolang de uitslag spannend is, bij wie weg moet, en bij de laatste vraag
const nacht = v => { const u = v.uitslag?.nu; return v.fase === 'rol' || v.fase === 'finale' && !v.onthuld || v.fase === 'uitslag' && (!u || !u.klaar && u.af !== false); };
function zetLicht(uit) { if (uit === donker) return; donker = uit; $('#st').classList.toggle('donker', uit); if (uit) snd('licht', { g: V?.fase === 'uitslag' && V.uitslag?.nu?.nr > 1 ? .4 : 1 }); }
// Het licht hapert even. Wie goed kijkt, ziet hem staan.
function knip() {
  if (design === 'klassiek' || donker || RUSTIG) return; knipN++;
  const st = $('#st'); st.classList.remove('knip'); void st.offsetWidth; st.classList.add('knip'); setTimeout(() => st.classList.remove('knip'), 900); snd('knip');
}

/* ---------- regen, stof en vonken: een klein doek in de spiegel ---------- */
const weer = [], SOORT = { steeg: 'regen', kapsalon: 'stof', verhoor: 'stof', theater: 'stof', landhuis: 'vonk' };
let weerT = 0;
function tekenWeer(t) {
  if (speler) return void setTimeout(tekenWeer, 5000);   // niet op de telefoon van een speler, dat scheelt batterij
  requestAnimationFrame(tekenWeer); if (t - weerT < 32) return; const dt = Math.min(.1, (t - weerT) / 1000); weerT = t;
  const c = $('#weer'), s = SOORT[design]; if (!s || RUSTIG || document.hidden || !c.offsetParent) { if (c._vol) { c._vol = 0; c.getContext('2d').clearRect(0, 0, c.width, c.height); } return; }
  const x = c.getContext('2d'), W = c.width, H = c.height, r = Math.random; x.clearRect(0, 0, W, H); c._vol = 1;
  const n = { regen: 130, stof: 42, vonk: 26 }[s];
  while (weer.length < n) weer.push(s === 'regen' ? { x: r() * W * 1.15, y: r() * H, z: .35 + r() * .65 } : s === 'stof' ? { x: r() * W, y: r() * H, z: r(), a: r() * 6 } : { x: W * (.70 + r() * .1), y: H * (.6 + r() * .3), z: r(), a: r() * 6 });
  if (s === 'regen') {
    x.lineCap = 'round'; for (const p of weer) { p.y += (520 + 420 * p.z) * dt; p.x -= 70 * p.z * dt; if (p.y > H + 20) { p.y = -20; p.x = r() * W * 1.15; } x.strokeStyle = `rgba(190,208,255,${.10 + .22 * p.z})`; x.lineWidth = .5 + p.z * .8; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x + 1.6 * p.z, p.y - 13 - 15 * p.z); x.stroke(); }
  } else for (const p of weer) {
    p.a += dt; if (s === 'stof') { p.x += Math.sin(p.a * .5) * 5 * dt + 2 * dt; p.y -= (2 + 5 * p.z) * dt; if (p.y < -4) { p.y = H + 4; p.x = r() * W; } if (p.x > W) p.x = 0; x.fillStyle = `rgba(255,226,180,${donker ? .08 : .12 + .24 * p.z * (.6 + .4 * Math.sin(p.a * 2))})`; x.beginPath(); x.arc(p.x, p.y, .7 + p.z * 1.2, 0, 7); x.fill(); }
    else { p.x += Math.sin(p.a * 2.4) * 16 * dt; p.y -= (22 + 40 * p.z) * dt; if (p.y < H * .25) { p.y = H * .88; p.x = W * (.70 + r() * .1); } const o = Math.max(0, (p.y / H - .25) / .63); x.fillStyle = `rgba(255,${150 + 60 * p.z | 0},60,${donker ? 0 : o * (.35 + .5 * p.z)})`; x.beginPath(); x.arc(p.x, p.y, .6 + p.z, 0, 7); x.fill(); }
  }
}
requestAnimationFrame(tekenWeer);
