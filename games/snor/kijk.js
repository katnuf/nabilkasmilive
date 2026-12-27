// Meekijken: Nabil klikt op een speler en de kijkers zien zijn camera groot, met ernaast wat er op zijn telefoon gebeurt.
// De rest van de spelers staat dan klein onderin. Wordt gebruikt door host.js en telefoon.js (TikTok).
// k = { v, l }: v komt uit regel.meekijk() en verraadt nooit wie de snor is, l is wat de speler op dit moment doet (schuiven, duim, microfoon).
let kijkS = '', kijkR = 0;
function toonKijk(k) {
  const st = $('#st'), tel = $('#kTel'), sch = $('#scherm');
  if (!k) { if (KIJK) { KIJK = P = null; kijkS = ''; st.classList.remove('kijkt'); $('#kijk').hidden = $('#kNaam').hidden = true; document.querySelectorAll('.sp.volg').forEach(e => e.classList.remove('volg')); film($('#kVid'), null); } return; }
  const v = k.v, id = v.ik.id, p = v.spelers.find(x => x.id === id), g = v.game, l = k.l || {}, nieuw = KIJK?.v.ik.id !== id;
  if (sch.parentNode !== tel) { tel.append(sch); new ResizeObserver(pasKijk).observe(sch); }
  KIJK = k; P = v; telId = id;
  if (nieuw) {
    st.classList.add('kijkt'); $('#kijk').hidden = $('#kNaam').hidden = false; $('#kijk').style.setProperty('--k', p.kleur); kijkR = l.r || 0;
    $('#kMens').innerHTML = mens(p.kleur, id - 1).replaceAll(`l${id - 1}"`, 'lk"').replaceAll(`#l${id - 1})`, '#lk)');
    $('#kNaam').innerHTML = `<span>We kijken mee met</span><b style="color:${p.kleur};font-size:${Math.min(118, (opTel ? 640 : 1000) / Math.max(5, p.naam.length))}px">${esc(p.naam)}</b>`;
    for (const e of [$('#kijk'), $('#kNaam')]) if (animAan) e.animate([{ opacity: 0, transform: 'scale(1.04)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
  }
  for (const x of v.spelers) $('#sp' + x.id)?.classList.toggle('volg', x.id === id);
  // alleen opnieuw tekenen als er iets veranderd is
  const s = JSON.stringify([id, v.seq, v.ik.g, { ...g, lijn: 0 }, l.vak, l.k, v.spelers.length]);
  if (s !== kijkS || telSl === '') { kijkS = s; telefoon(); if (l.vak || l.k) { U.vak = l.vak | 0; U.k = l.k | 0; telefoon(); } }
  const sl = sch.querySelector('#sl'); if (sl && l.v !== undefined && +sl.value !== l.v) { U.v = l.v; sl.value = l.v; sch.querySelector('#sv').textContent = get(+sl.value, g.e); }
  const nv = sch.querySelector('#mNiv'); if (nv && l.n) { nv.style.width = l.n[0] + '%'; sch.querySelector('#mGrens').style.left = l.n[1] + '%'; }
  if ((l.r || 0) !== kijkR) { kijkR = l.r || 0; const e = sch.querySelector('#roep'); if (e) { e.classList.add('aan'); setTimeout(() => e.classList.remove('aan'), 320); } }
}
/* het telefoonscherm past altijd in het vak, hoe lang het ook is */
function pasKijk() { const e = $('#scherm'), t = $('#kTel'); if (e.offsetHeight) e.style.setProperty('--s', Math.min((t.clientWidth - 30) / 420, (t.clientHeight - 24) / e.offsetHeight).toFixed(4)); }
/* elke beeldverversing: de echte tijd bij Blind Klokken, en het rondje met de duim bij Niet Loslaten */
function kijkTik(t) {
  if (!KIJK) return; const g = P.game, G = P.ik.g, sch = $('#scherm');
  if (g.id === 'klok') { const e = sch.querySelector('.echt'); if (e && G.tijd === null) zetT(e, t < g.start ? String(Math.ceil((g.start - t) / 1000)) : komma((t - g.start) / 1000)); }
  if (g.id === 'vast') { const p = sch.querySelector('.pad'); if (p) { const r = rondje(G.zaad, g.start && g.sub === 'loop' ? (t - g.start) / 1000 : 0), e = p.firstElementChild, d = KIJK.l?.d; e.style.left = r.x * 100 + '%'; e.style.top = r.y * 100 + '%'; e.classList.toggle('vast', G.vast); let u = p.querySelector('.duimp'); if (!u) { u = document.createElement('i'); u.className = 'duimp'; p.append(u); } u.hidden = !d; if (d) { u.style.left = d[0] * 100 + '%'; u.style.top = d[1] * 100 + '%'; } } }
}
