import { ready, auth, db, isAdmin } from './kasmi.js?v=42';
import { GAMES } from '../games/games.js?v=42';
import {
  onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification,
  sendPasswordResetEmail, updateProfile, signOut, deleteUser, reauthenticateWithCredential, EmailAuthProvider
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {
  doc, collection, getDoc, setDoc, updateDoc, deleteDoc, writeBatch, onSnapshot, serverTimestamp, query, where, orderBy, limit, getCountFromServer
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';

const MIN_LEEFTIJD = 13;
const $ = id => document.getElementById(id);
const VIEWS = ['laden', 'login', 'vergeten', 'nieuw', 'mail', 'profiel', 'kijker', 'admin'];
let profiel = null, admin = false, alsKijker = false, foto = '', bezig = false, poll = 0;
let live = null, spelers = [], mijn = null;
let cadeaus = [], stopCad = null, adminCads = [], stopAdminCad = null, adressen = {};
let stopLive = null, stopSpelers = null, spelersSid = null;

/* ---------- hulpjes ---------- */
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k === 'class' ? n.className = v : k in n ? n[k] = v : n.setAttribute(k, v);
  n.append(...kids.filter(k => k != null && k !== false));
  return n;
}
const knop = (tekst, cls, fn) => el('button', { type: 'button', class: 'btn ' + cls, onclick: e => doe(e.currentTarget, fn) }, tekst);
function avatar(p, groot) {
  const a = el('span', { class: 'av' + (groot ? ' big' : '') });
  return vulAvatar(a, p);
}
function vulAvatar(a, p) {
  a.textContent = '';
  if (p?.photo) { const i = el('img', { alt: '' }); i.src = p.photo; i.style.cssText = 'width:100%;height:100%;object-fit:cover'; a.append(i); }
  else a.textContent = (p?.username || '?')[0].toUpperCase();
  return a;
}
function meld(tekst, fout) { const m = $('msg'); m.hidden = !tekst; m.textContent = tekst || ''; m.classList.toggle('err', !!fout); if (tekst) m.scrollIntoView({ block: 'nearest' }); }
function toon(v) {
  for (const x of VIEWS) $('v-' + x).hidden = x !== v;
  $('me').hidden = !auth?.currentUser;
  document.querySelector('#me [data-go]').hidden = !profiel;
  $('adminCad').hidden = v !== 'admin';
  $('terugSpel').hidden = !['admin', 'kijker'].includes(v) || !document.querySelector('iframe') || document.body.classList.contains('speelt');
  if (v !== 'mail') { clearInterval(poll); poll = 0; }
}
const FOUTEN = {
  'auth/email-already-in-use': 'Dit e-mailadres heeft al een account. Log in of vraag een nieuw wachtwoord aan.',
  'auth/invalid-credential': 'E-mailadres of wachtwoord klopt niet.',
  'auth/wrong-password': 'E-mailadres of wachtwoord klopt niet.',
  'auth/user-not-found': 'E-mailadres of wachtwoord klopt niet.',
  'auth/invalid-email': 'Dit e-mailadres klopt niet.',
  'auth/weak-password': 'Kies een sterker wachtwoord.',
  'auth/password-does-not-meet-requirements': 'Kies een sterker wachtwoord.',
  'auth/too-many-requests': 'Te vaak geprobeerd. Wacht een paar minuten en probeer het opnieuw.',
  'auth/network-request-failed': 'Geen verbinding. Check je internet en probeer het opnieuw.',
  'auth/user-disabled': 'Dit account is geblokkeerd.',
  'permission-denied': 'Dit mag niet of kan nu niet meer. Ververs de pagina en probeer het opnieuw.',
  'unavailable': 'Geen verbinding. Check je internet en probeer het opnieuw.'
};
function foutTekst(e) { console.error(e); return e.nl || FOUTEN[e.code] || 'Er ging iets mis. Probeer het opnieuw. (' + (e.code || e.message) + ')'; }
const nl = t => Object.assign(new Error(t), { nl: t });
async function doe(btn, fn) {
  if (btn) btn.disabled = true;
  meld('');
  try { await fn(); } catch (e) { meld(foutTekst(e), true); } finally { if (btn) btn.disabled = false; }
}
function formulier(id, fn) {
  $(id).addEventListener('submit', e => { e.preventDefault(); const f = e.target; doe(f.querySelector('button.btn:not([type=button])'), () => fn(f.elements, f)); });
}
async function verklein(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url;
    await img.decode().catch(() => { throw nl('Deze foto kan niet geopend worden. Kies een JPG of PNG.'); });
    const c = document.createElement('canvas'), m = Math.min(img.naturalWidth, img.naturalHeight); c.width = c.height = 160;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 160, 160);
    x.drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) / 2, m, m, 0, 0, 160, 160);
    return c.toDataURL('image/jpeg', .8);
  } finally { URL.revokeObjectURL(url); }
}
/* De homepage laat hiermee je naam rechtsboven zien, zonder Firebase te laden. */
function onthoud() {
  try { profiel ? localStorage.setItem('kasmiMe', JSON.stringify({ username: profiel.username, photo: profiel.photo })) : localStorage.removeItem('kasmiMe'); } catch (e) {}
}

/* ---------- account ---------- */
async function stuurMail(user) {
  auth.languageCode = 'nl';
  /* De mail begint met 'Hallo <displayName>'. */
  if (user.displayName !== 'strijder') await updateProfile(user, { displayName: 'strijder' });
  await sendEmailVerification(user);
}
async function maakProfiel(user, f) {
  const username = f.username.value.trim(), lower = username.toLowerCase(), b = writeBatch(db);
  b.set(doc(db, 'usernames', lower), { uid: user.uid });
  b.set(doc(db, 'profiles', user.uid), { username, usernameLower: lower, photo: foto, createdAt: serverTimestamp() });
  b.set(doc(db, 'users', user.uid), { name: f.name.value.trim(), birthdate: f.birth.value, createdAt: serverTimestamp() });
  await b.commit();
}
function checkGegevens(f) {
  if (!f.name.value.trim()) throw nl('Vul je naam in.');
  const [j, m, d] = f.birth.value.split('-').map(Number), nu = new Date();
  let lft = nu.getFullYear() - j; if (nu.getMonth() + 1 < m || (nu.getMonth() + 1 === m && nu.getDate() < d)) lft--;
  if (lft < 0 || lft > 120) throw nl('Check je geboortedatum.');
  if (lft < MIN_LEEFTIJD) throw nl('Je moet minimaal ' + MIN_LEEFTIJD + ' jaar zijn voor een account.');
}
async function checkVrij(naam) {
  if ((await getDoc(doc(db, 'usernames', naam.trim().toLowerCase()))).exists()) throw nl('Deze gebruikersnaam is al bezet. Kies een andere.');
}
formulier('f-nieuw', async (f, form) => {
  checkGegevens(f); await checkVrij(f.username.value);
  bezig = true;
  try {
    let user = auth.currentUser;
    const nieuw = !user;
    if (nieuw) user = (await createUserWithEmailAndPassword(auth, f.email.value.trim(), f.pw.value)).user;
    await maakProfiel(user, f);
    if (nieuw) await stuurMail(user).catch(e => meld(foutTekst(e), true));
    form.reset(); foto = '';
  } finally { bezig = false; }
  await route();
});
formulier('f-login', async (f, form) => { await signInWithEmailAndPassword(auth, f.email.value.trim(), f.pw.value); form.reset(); });
formulier('f-vergeten', async f => {
  auth.languageCode = 'nl';
  await sendPasswordResetEmail(auth, f.email.value.trim()).catch(e => { if (e.code !== 'auth/user-not-found') throw e; });
  meld('Als dit adres een account heeft, staat er zo een mail in je inbox. Kijk ook bij spam.');
});
formulier('f-weg', async (f, form) => {
  const u = auth.currentUser;
  await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, f.pw.value));
  bezig = true;
  try {
    stopAlles();
    if (mijn && live?.sid && mijn.status !== 'rejected') await deleteDoc(doc(db, 'sessions', live.sid, 'players', u.uid));
    await deleteDoc(doc(db, 'verhaalLimiet', u.uid)).catch(e => console.warn(e));
    const b = writeBatch(db);
    cadeaus.forEach(c => b.delete(doc(db, 'prizes', c.id))); b.delete(doc(db, 'addresses', u.uid));
    b.delete(doc(db, 'usernames', profiel.usernameLower)); b.delete(doc(db, 'profiles', u.uid)); b.delete(doc(db, 'users', u.uid));
    await b.commit(); await deleteUser(u);
    form.reset();
  } finally { bezig = false; }
  await route(); meld('Je account is verwijderd.');
});
$('uit').onclick = e => doe(e.currentTarget, () => signOut(auth));
$('opnieuw').onclick = e => doe(e.currentTarget, async () => { await stuurMail(auth.currentUser); meld('De mail is opnieuw verstuurd.'); });
async function checkMail() {
  const u = auth.currentUser; if (!u) return false;
  await u.reload(); if (!auth.currentUser.emailVerified) return false;
  await auth.currentUser.getIdToken(true); await route(); return true;
}
$('bevestigd').onclick = e => doe(e.currentTarget, async () => { if (!await checkMail()) throw nl('Je mail is nog niet bevestigd. Klik eerst op de link in de mail.'); });
$('foto1').onchange = e => e.target.files[0] && doe(null, async () => { foto = await verklein(e.target.files[0]); vulAvatar(document.querySelector('[data-av=nieuw]'), { photo: foto }); });
$('foto2').onchange = e => e.target.files[0] && doe(null, async () => {
  const p = await verklein(e.target.files[0]);
  await updateDoc(doc(db, 'profiles', auth.currentUser.uid), { photo: p });
  profiel.photo = p; onthoud(); toonProfiel();
});
function toonProfiel() { laadAdres(); tekenCadeaus(); $('pNaam').textContent = profiel.username; vulAvatar(document.querySelector('[data-av=profiel]'), profiel); toon('profiel'); }
document.addEventListener('click', e => {
  const go = e.target.closest('[data-go]')?.dataset.go; if (!go) return;
  meld('');
  if (go === 'profiel') toonProfiel();
  else if (go === 'thuis') doe(null, route);
  else { if (go === 'nieuw') nieuwScherm(false); toon(go); }
});
function nieuwScherm(alleenProfiel) {
  $('nieuwKop').textContent = alleenProfiel ? 'Maak je account af' : 'Account aanmaken';
  document.querySelectorAll('.alleen-nieuw').forEach(n => { n.hidden = alleenProfiel; const i = n.querySelector('input'); if (i) i.disabled = alleenProfiel; });
  vulAvatar(document.querySelector('[data-av=nieuw]'), { photo: foto });
}

/* ---------- welk scherm ---------- */
function stopAlles() { stopCad?.(); stopAdminCad?.(); stopCad = stopAdminCad = null; stopLive?.(); stopSpelers?.(); stopLive = stopSpelers = null; spelersSid = null; }
async function route() {
  const u = auth.currentUser;
  if (!u) { stopAlles(); cadeaus = []; adminCads = []; adressen = {}; $('prijs').close(); $('f-adres').reset(); adresGeladen = false; profiel = live = mijn = null; admin = alsKijker = false; onthoud(); return toon('login'); }
  const s = await getDoc(doc(db, 'profiles', u.uid));
  profiel = s.exists() ? s.data() : null; onthoud();
  if (!profiel) { nieuwScherm(true); return toon('nieuw'); }
  if (!u.emailVerified) {
    $('mailadres').textContent = u.email; toon('mail');
    if (!poll) poll = setInterval(() => { if (!document.hidden) checkMail().catch(() => {}); }, 5000);
    return;
  }
  if (!(await u.getIdTokenResult()).claims.email_verified) await u.getIdToken(true);
  /* Kwam je hier om een verhaal in te sturen, dan ga je na het inloggen meteen terug. */
  if (new URLSearchParams(location.search).get('terug') === 'verhalen') return location.replace('verhalen/?verder');
  admin = await isAdmin();
  toon(admin && !alsKijker ? 'admin' : 'kijker');
  stopAlles();
  volgCadeaus(u.uid);
  stopLive = onSnapshot(doc(db, 'state', 'live'), d => { live = d.exists() && d.data().sid ? d.data() : null; volgSpelers(); teken(); }, e => meld(foutTekst(e), true));
}
function volgSpelers() {
  const sid = live?.sid || null; if (sid === spelersSid) return;
  stopSpelers?.(); stopSpelers = null; spelersSid = sid; spelers = []; mijn = null;
  if (!sid) return;
  const fout = e => meld(foutTekst(e), true);
  if (admin && !alsKijker) stopSpelers = onSnapshot(collection(db, 'sessions', sid, 'players'), s => {
    spelers = s.docs.map(d => ({ uid: d.id, ...d.data() })).sort((a, b) => (a.at?.toMillis?.() ?? Infinity) - (b.at?.toMillis?.() ?? Infinity)); teken();
  }, fout);
  else stopSpelers = onSnapshot(doc(db, 'sessions', sid, 'players', auth.currentUser.uid), d => { mijn = d.exists() ? d.data() : null; teken(); }, fout);
}
function teken() { admin && !alsKijker ? tekenAdmin() : tekenKijker(); }

/* Het spel-iframe blijft staan zolang de sessie loopt, zodat een update van de lijst het spel niet herlaadt. */
const spelSrc = () => /^games\/[a-z0-9-]+\/$/.test(live?.url || '') ? live.url + '?sid=' + encodeURIComponent(live.sid) + '&v=42' : null;   /* v ophogen bij elke wijziging, anders gebruikt de browser oude bestanden */
function frame() {
  const src = live?.status === 'playing' && spelSrc(); if (!src) return null;
  const f = el('iframe', { title: live.title, allow: 'autoplay; fullscreen; camera; microphone' }); f.src = src; f.dataset.src = src; f.className = 'heel'; f.onload = () => f.focus(); return f;
}
function plaatsFrame(plek) {
  const n = frame(), oud = plek.firstElementChild;
  if (n && oud?.dataset.src === n.dataset.src) return;
  plek.replaceChildren(...(n ? [n] : [])); heel(true);
}
/* Nabil speelt in een eigen venster. Zo blijft deze lobby open op een ander scherm en komt hij niet op stream. */
let spelVenster = null;
function openVenster() {
  const src = spelSrc(); if (!src) return true;
  const w = window.open('', 'kasmi-spel', 'popup,width=' + Math.min(1600, screen.availWidth) + ',height=' + Math.min(900, screen.availHeight - 60));
  if (!w) return false;
  let zelfde = false; try { zelfde = w.location.search.includes('sid=' + live.sid); } catch (e) {}
  if (!zelfde) w.location.href = new URL(src, location.href).href;
  w.focus(); spelVenster = w; return true;
}
/* De lobby los: alleen wie wil meedoen en wie meedoet, zodat Nabil dat buiten de stream kan zetten. */
const LOS = new URLSearchParams(location.search).has('lobby');
if (LOS) { document.body.classList.add('los'); document.title = 'Lobby – NabilKasmiLive'; }
let lobbyVenster = null, wasLive = false;
function openLobby() {
  if (lobbyVenster && !lobbyVenster.closed) { lobbyVenster.focus(); return true; }
  lobbyVenster = window.open('account.html?lobby=1&v=42', 'kasmi-lobby', 'popup,width=' + Math.min(560, screen.availWidth) + ',height=' + Math.min(820, screen.availHeight - 60) + ',left=' + ((screen.availLeft || 0) + 20) + ',top=' + ((screen.availTop || 0) + 20));
  return !!lobbyVenster;
}
const POPUP = 'Je browser hield het spelvenster tegen. Sta pop-ups toe voor deze site en klik op Open het spel.';
function vensterVak(plek) {
  const src = live.status === 'playing' && spelSrc(); if (plek.dataset.src === (src || '')) return; plek.dataset.src = src || '';
  plek.replaceChildren(...(src ? [el('div', { class: 'box' }, el('h2', {}, 'Het spel staat in een eigen venster'), el('p', {}, 'Zet dat venster op het scherm dat je streamt. Spelers accepteer je in het losse lobbyvenster, of gewoon hier.'),
    el('div', { class: 'row' }, knop('Open het spel', 'ok', () => { if (!openVenster()) throw nl(POPUP); }), knop('Open de lobby los', 'alt', () => { if (!openLobby()) throw nl('Je browser hield het lobbyvenster tegen. Sta pop-ups toe voor deze site en probeer het opnieuw.'); })))] : []));
}
/* Het spel vult het hele venster. Het spel zelf kan naarLobby() aanroepen. */
function heel(aan) {
  const f = document.querySelector('iframe'); f?.classList.toggle('heel', aan);
  document.body.classList.toggle('speelt', !!f && aan); $('terugSpel').hidden = !f || aan;
}
window.naarLobby = () => { heel(false); scrollTo(0, 0); checkPrijs(); };
/* Het spel zegt hiermee dat de speler klaar is, zodat hij zijn cadeau te zien krijgt. */
window.spelKlaar = klaar => { spelBezig = !klaar; if (klaar) checkPrijs(); };
let spelBezig = false;
$('terugSpel').onclick = () => heel(true);
function vakken(v) {
  if (!v.firstElementChild?.dataset.vak) v.replaceChildren(el('div', { class: 'stack' }), el('div', {}));
  v.children[0].dataset.vak = '1';
  return [v.children[0], v.children[1]];
}

const logo = g => /^games\/[a-z0-9-]+\/[a-z0-9-]+\.(webp|png|svg)$/.test(g?.logo || '') ? el('img', { class: 'logo', src: g.logo, alt: g.title }) : null;

/* ---------- verhalen van kijkers: loopt altijd, los van de spellen ---------- */
const verhalenLogo = () => el('img', { class: 'logo', src: 'verhalen/logo-oranje.webp', alt: 'Verhalen van kijkers' });
/* Twee vensters: het beeld voor de stream, en de mixer met muziek, geluid en alle knoppen voor je andere scherm. */
function openVerhalen() {
  let p = {}; try { p = JSON.parse(localStorage.getItem('verhalen.venster')) || {}; } catch (e) {}
  const open = (url, naam, b, h, x, y) => { const w = window.open('', naam, 'popup,width=' + b + ',height=' + h + ',left=' + x + ',top=' + y); if (!w) return null; let daar = false; try { daar = w.location.pathname.endsWith(url); } catch (e) {} if (!daar) w.location.href = new URL(url, location.href).href; w.focus(); return w; };
  const x = screen.availLeft || 0, y = screen.availTop || 0, B = screen.availWidth, H = screen.availHeight - 60;
  window.verhalenStudio = open('verhalen/studio.html', 'kasmi-verhalen', Math.min(1600, B), Math.min(900, H), x, y);
  return !!open('verhalen/regie.html', 'kasmi-mixer', p.w > 300 ? p.w : Math.min(1160, B), p.h > 300 ? p.h : Math.min(900, H), p.x ?? x + 20, p.y ?? y + 20) && !!window.verhalenStudio;
}
function verhalenKaart(host) {
  if (!host) return el('a', { class: 'vhk', href: 'verhalen/' }, verhalenLogo(), el('span', {}, el('b', { class: 'open' }, 'Altijd open'), el('b', {}, 'Stuur je verhaal in'), el('span', {}, 'Een geheim, ruzie of storytime. Het mag anoniem.')));
  const tel = el('p', {}, 'Kijkers kunnen altijd insturen.');
  getCountFromServer(query(collection(db, 'verhalen'), where('status', 'in', ['nieuw', 'klaar', 'check']))).then(s => { const n = s.data().count; tel.textContent = n === 1 ? 'Er staat 1 verhaal voor je klaar.' : n ? 'Er staan ' + n + ' verhalen voor je klaar.' : 'Er zijn nog geen nieuwe verhalen.'; }).catch(e => console.warn('Verhalen:', e));
  return el('div', { class: 'g' }, el('div', { class: 'gl' }, verhalenLogo()), el('h2', {}, 'Verhalen van kijkers'), el('b', { class: 'open' }, 'Altijd open'), tel, knop('Launch', '', () => { if (!openVerhalen()) throw nl('Je browser hield een venster tegen. Sta pop-ups toe voor deze site en klik nog eens op Launch.'); }));
}

/* ---------- kijker ---------- */
function tekenKijker() {
  const [info, spel] = vakken($('v-kijker')), uid = auth.currentUser?.uid; if (!uid) return;
  const uit = [], sid = live?.sid, ref = sid && doc(db, 'sessions', sid, 'players', uid);
  const weg = () => knop('Toch niet meedoen', 'alt s', () => deleteDoc(ref));
  if (!live) uit.push(el('h1', {}, 'Hoi ' + profiel.username + '!'), el('p', {}, 'Er staat nu geen spel klaar. Laat deze pagina open: zodra Nabil een spel start, zie je het hier vanzelf.'), el('div', { class: 'row' }, el('a', { class: 'btn', href: 'https://www.twitch.tv/nabilkasmilive' }, 'Kijk op Twitch')));
  else {
    uit.push(el('span', { class: 'live' }, live.status === 'playing' ? 'Spel is bezig' : 'Nieuw spel'), logo(live) || el('div', { class: 'big' }, live.title));
    if (live.desc) uit.push(el('p', {}, live.desc));
    if (!mijn) uit.push(live.open
      ? el('div', { class: 'row' }, knop('Join game', '', () => setDoc(ref, { username: profiel.username, photo: profiel.photo, status: 'pending', at: serverTimestamp() })))
      : el('p', { class: 'msg' }, 'Je kunt nu niet meer joinen. Kijk mee op Twitch!'));
    else if (mijn.status === 'pending') uit.push(el('p', { class: 'msg' }, 'Je aanvraag is verstuurd. Wachten tot Nabil je accepteert…'), el('div', { class: 'row' }, weg()));
    else if (mijn.status === 'accepted') uit.push(el('p', { class: 'msg', style: 'background:var(--ok)' }, live.status === 'playing' ? 'Je doet mee. Veel succes!' : 'Je bent geaccepteerd! Het spel begint zo.'), live.status !== 'playing' && el('div', { class: 'row' }, weg()));
    else uit.push(el('p', { class: 'msg' }, 'Je zit deze ronde niet in het spel. Kijk mee op Twitch!'));
  }
  if (mijn?.status !== 'accepted') uit.push(verhalenKaart(false));
  if (admin) uit.push(el('div', { class: 'row' }, knop('Terug naar admin', 'alt s', () => { alsKijker = false; return route(); })));
  info.replaceChildren(...uit.filter(Boolean));
  if (mijn?.status === 'accepted') plaatsFrame(spel); else { spel.replaceChildren(); heel(false); }
}

/* ---------- admin ---------- */
const liveRef = () => doc(db, 'state', 'live');
const nieuwSid = () => [...crypto.getRandomValues(new Uint8Array(10))].map(b => b.toString(16).padStart(2, '0')).join('');
const launch = g => setDoc(liveRef(), { sid: nieuwSid(), gameId: g.id, title: g.title, desc: g.desc || '', url: g.url || '', logo: g.logo || '', status: 'lobby', open: true, at: serverTimestamp() });
const zet = (p, status) => updateDoc(doc(db, 'sessions', live.sid, 'players', p.uid), { status });
async function iedereen(lijst) {
  for (let i = 0; i < lijst.length; i += 400) { const b = writeBatch(db); lijst.slice(i, i + 400).forEach(p => b.update(doc(db, 'sessions', live.sid, 'players', p.uid), { status: 'accepted' })); await b.commit(); }
}
function lijstje(titel, lijst, leeg, acties) {
  return el('section', {}, el('h2', {}, titel + ' (' + lijst.length + ')'), el('ul', { class: 'pl' },
    ...(lijst.length ? lijst.map(p => el('li', {}, avatar(p), el('b', {}, p.username), ...acties(p))) : [el('li', { class: 'none' }, leeg)])));
}
function tekenAdmin() {
  const v = $('v-admin');
  if (LOS) { if (live) wasLive = true; else if (wasLive) window.close(); }
  if (!live && LOS) { v.dataset.mode = 'leeg'; v.replaceChildren(el('div', { class: 'box' }, el('h2', {}, 'Er is nu geen spel bezig'), el('p', {}, 'Launch een spel op je accountpagina. Dan zie je hier wie er wil meedoen.'))); return; }
  if (!live) {
    if (v.dataset.mode === 'kies') return; setTimeout(() => heel(false)); /* niet overschrijven terwijl je typt */
    v.dataset.mode = 'kies';
    const naam = el('input', { id: 'eigen', maxLength: 60, placeholder: 'Bijvoorbeeld: Fortnite met kijkers' });
    v.replaceChildren(el('div', { class: 'box kies' }, el('h1', {}, 'Kies een spel'), el('p', {}, 'Launch een spel en je kijkers zien meteen de knop Join game.'),
      el('div', { class: 'games' }, verhalenKaart(true),
        ...GAMES.map(g => { const k = knop(g.binnenkort ? 'Komt eraan' : 'Launch', '', () => launch(g)); k.disabled = !!g.binnenkort; return el('div', { class: 'g' }, el('div', { class: 'gl' }, logo(g)), el('h2', {}, g.title), el('p', {}, g.kort || g.desc), k); })),
        el('div', { class: 'eigen' }, el('label', {}, el('span', {}, 'Eigen spel'), naam), knop('Launch', 'org', () => { if (!naam.value.trim()) throw nl('Vul eerst een naam in voor je spel.'); return launch({ id: 'eigen', title: naam.value.trim() }); })),
      el('div', { class: 'row' }, knop('Bekijk als kijker', 'alt s', () => { alsKijker = true; return route(); }))));
    return;
  }
  if (v.dataset.mode !== 'live') { v.dataset.mode = 'live'; v.replaceChildren(el('div', { class: 'box' }), el('div', {}), el('div', { class: 'box' })); }
  const [kop, spel, lijsten] = v.children, wacht = spelers.filter(p => p.status === 'pending'), mee = spelers.filter(p => p.status === 'accepted'), niet = spelers.filter(p => p.status === 'rejected');
  kop.replaceChildren(el('span', { class: 'live' }, live.status === 'playing' ? 'Spel is bezig' : live.open ? 'Kijkers kunnen joinen' : 'Joinen is gesloten'), el('h1', {}, live.title),
    el('div', { class: 'row' },
      !LOS && live.status !== 'playing' && knop('Start spel', 'ok', async () => { const ok = openVenster(); openLobby(); spelVenster?.focus(); await updateDoc(liveRef(), { status: 'playing', open: false }); if (!ok) throw nl(POPUP); }),
      knop(live.open ? 'Sluit joinen' : 'Open joinen', 'alt', () => updateDoc(liveRef(), { open: !live.open })),
      !LOS && knop('Stop spel', '', async () => { await deleteDoc(liveRef()); try { spelVenster?.close(); lobbyVenster?.close(); } catch (e) {} spelVenster = lobbyVenster = null; })));
  if (!LOS) vensterVak(spel);
  lijsten.replaceChildren(el('div', { class: 'lists' },
    lijstje('Wil meedoen', wacht, 'Nog geen aanvragen.', p => [knop('Accepteer', 'ok s', () => zet(p, 'accepted')), knop('Weiger', 'alt s', () => zet(p, 'rejected'))]),
    lijstje('Doet mee', mee, 'Nog niemand.', p => [knop('Eruit', 'alt s', () => zet(p, 'rejected'))]),
    niet.length > 0 && lijstje('Geweigerd', niet, '', p => [knop('Toch accepteren', 'alt s', () => zet(p, 'accepted'))])),
    ...(wacht.length > 1 ? [el('div', { class: 'row' }, knop('Accepteer iedereen (' + wacht.length + ')', 'ok', () => iedereen(wacht)))] : []));
}

/* ---------- cadeaus ---------- */
const STATUS = { open: ['Wacht op antwoord', ''], ja: ['Adres nog nodig', 'let'], klaar: ['Klaar om te versturen', 'ok'], verstuurd: ['Verstuurd', 'ok'], nee: ['Niet gewild', ''] };
const zetCadeau = (c, status) => updateDoc(doc(db, 'prizes', c.id), { status, statusAt: serverTimestamp() });
const tijd = c => c.at?.toMillis?.() ?? Date.now();
function volgCadeaus(uid) {
  stopCad = onSnapshot(query(collection(db, 'prizes'), where('uid', '==', uid)), s => {
    cadeaus = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => tijd(b) - tijd(a)); tekenCadeaus(); checkPrijs();
  }, e => console.error(e));
  if (admin) stopAdminCad = onSnapshot(query(collection(db, 'prizes'), orderBy('at', 'desc'), limit(200)), s => {
    adminCads = s.docs.map(d => ({ id: d.id, ...d.data() })); tekenAdminCad();
  }, e => console.error(e));
  tekenAdminCad();
}
function tekenCadeaus() {
  $('mijnCad').hidden = !cadeaus.length;
  $('cadLijst').replaceChildren(...cadeaus.map(c => {
    const [t, k] = c.status === 'klaar' ? ['We sturen hem naar je op', 'ok'] : c.status === 'ja' ? ['Vul je adres in', 'let'] : STATUS[c.status] || [c.status, ''];
    return el('li', {}, el('b', {}, c.prize), c.status === 'open' ? knop('Wil ik deze?', 'org s', () => vraagPrijs(c)) : el('span', { class: 'pil ' + k }, t));
  }));
  const n = cadeaus.filter(c => c.status === 'ja');
  $('adresMsg').hidden = !n.length; $('adresMsg').textContent = n.length ? 'Je cadeau (' + n.map(c => c.prize).join(', ') + ') staat klaar. Vul je adres in, dan sturen we het op.' : '';
}
/* Laat een gewonnen cadeau zien zodra de speler niet meer in het spel zit. */
function checkPrijs() {
  const c = cadeaus.find(c => c.status === 'open');
  if (!c || $('prijs').open || !profiel || (spelBezig && document.body.classList.contains('speelt'))) return;
  vraagPrijs(c);
}
function venster(...k) { $('prijsIn').replaceChildren(...k); if (!$('prijs').open) $('prijs').showModal(); }
$('prijs').addEventListener('cancel', e => e.preventDefault());
const dicht = () => { $('prijs').close(); setTimeout(checkPrijs, 300); };
function vraagPrijs(c) {
  const err = el('p', { class: 'msg err', hidden: true });
  const kies = (status, dan) => async () => { try { await zetCadeau(c, status); c.status = status; dan(); } catch (e) { err.hidden = false; err.textContent = foutTekst(e); } };
  const start = () => venster(el('h1', { id: 'prijsKop' }, 'Gefeliciteerd!'), el('p', {}, 'Je hebt gewonnen:'), el('div', { class: 'cadeau' }, c.prize), el('p', {}, el('b', {}, 'Wil je deze prijs krijgen?')),
    el('div', { class: 'row', style: 'justify-content:center' }, knop('Ja, graag!', 'ok', kies('ja', ja)), knop('Nee, bedankt', 'alt', zeker)), err);
  const zeker = () => venster(el('h1', { id: 'prijsKop' }, 'Weet je het zeker?'), el('p', {}, 'Dan vervalt je prijs: ' + c.prize + '.'),
    el('div', { class: 'row', style: 'justify-content:center' }, knop('Toch wel!', 'ok', kies('ja', ja)), knop('Ja, ik hoef hem niet', 'alt', kies('nee', nee))), err);
  const nee = () => venster(el('h1', { id: 'prijsKop' }, 'Jammer!'), el('p', {}, 'Tot de volgende keer!'), knop('Sluiten', '', dicht));
  const ja = () => venster(el('h1', { id: 'prijsKop' }, 'Lekker!'), el('p', {}, 'Wil je je cadeau krijgen, dan moet je je adres invullen. Dan kunnen we het pakketje naar je opsturen.'),
    knop('Naar mijn accountinstellingen', '', () => { $('prijs').close(); heel(false); toonProfiel(); $('adres').scrollIntoView({ behavior: 'smooth' }); $('f-adres').elements.naam.focus({ preventScroll: true }); }));
  start();
}

/* ---------- adres ---------- */
let adresGeladen = false;
async function laadAdres() {
  if (adresGeladen || !auth.currentUser) return;
  try {
    const s = await getDoc(doc(db, 'addresses', auth.currentUser.uid)); adresGeladen = true;
    $('adresWeg').hidden = !s.exists(); if (!s.exists()) return;
    const f = $('f-adres').elements, a = s.data(); for (const k of ['naam', 'land', 'postcode', 'nummer', 'straat', 'plaats']) f[k].value = a[k];
  } catch (e) { console.error(e); }
}
const postcode = (v, land) => { const p = v.toUpperCase().replace(/[^0-9A-Z]/g, ''); return land === 'NL' ? (/^[1-9]\d{3}[A-Z]{2}$/.test(p) ? p.slice(0, 4) + ' ' + p.slice(4) : null) : (/^[1-9]\d{3}$/.test(p) ? p : null); };
/* Nederlandse adressen opzoeken bij het Kadaster (PDOK): vult straat en plaats in en controleert of het adres bestaat. */
async function zoekAdres(pc, nummer) {
  const n = /^\d+/.exec(nummer.trim())?.[0]; if (!n) return null;
  const r = await fetch('https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?rows=1&fl=straatnaam,woonplaatsnaam&q=*:*&fq=type:adres&fq=postcode:' + pc.replace(' ', '') + '&fq=huisnummer:' + n, { signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error('PDOK ' + r.status);
  const d = (await r.json()).response.docs[0]; return d ? { straat: d.straatnaam, plaats: d.woonplaatsnaam } : null;
}
for (const k of ['postcode', 'nummer']) $('f-adres').elements[k].addEventListener('change', async () => {
  const f = $('f-adres').elements, pc = f.land.value === 'NL' && postcode(f.postcode.value, 'NL'); if (!pc || !/^\s*\d/.test(f.nummer.value)) return;
  try { const a = await zoekAdres(pc, f.nummer.value); if (a) { f.postcode.value = pc; f.straat.value = a.straat; f.plaats.value = a.plaats; } } catch (e) { console.warn(e); }
});
formulier('f-adres', async f => {
  const t = k => f[k].value.trim(), land = f.land.value, pc = postcode(f.postcode.value, land), uid = auth.currentUser.uid;
  if (t('naam').split(/\s+/).length < 2) throw nl('Vul je voor- én achternaam in.');
  if (!pc) throw nl(land === 'NL' ? 'Deze postcode klopt niet. Schrijf hem zo: 1234 AB.' : 'Deze postcode klopt niet. Schrijf hem zo: 1000.');
  if (!/^\d/.test(t('nummer'))) throw nl('Vul een huisnummer in, bijvoorbeeld 12 of 12 A.');
  if (!t('straat') || !t('plaats')) throw nl('Vul je straat en plaats in.');
  let straat = t('straat'), plaats = t('plaats');
  if (land === 'NL') {
    let a; try { a = await zoekAdres(pc, t('nummer')); } catch (e) { console.warn(e); a = undefined; }
    if (a === null) throw nl('Dit adres bestaat niet. Check je postcode en huisnummer.');
    if (a) { straat = a.straat; plaats = a.plaats; }
  }
  const b = writeBatch(db), klaar = cadeaus.filter(c => c.status === 'ja');
  b.set(doc(db, 'addresses', uid), { naam: t('naam'), straat, nummer: t('nummer'), postcode: pc, plaats, land, updatedAt: serverTimestamp() });
  klaar.forEach(c => b.update(doc(db, 'prizes', c.id), { status: 'klaar', statusAt: serverTimestamp() }));
  await b.commit();
  f.postcode.value = pc; f.straat.value = straat; f.plaats.value = plaats; $('adresWeg').hidden = false;
  meld(klaar.length ? 'Je adres is opgeslagen. We sturen je cadeau naar je op!' : 'Je adres is opgeslagen.');
});
$('adresWeg').onclick = e => doe(e.currentTarget, async () => { await deleteDoc(doc(db, 'addresses', auth.currentUser.uid)); $('f-adres').reset(); $('adresWeg').hidden = true; meld('Je adres is gewist.'); });

/* ---------- cadeaus voor de admin ---------- */
function tekenAdminCad() {
  const v = $('adminCad');
  if (!admin) return v.replaceChildren();
  if (!v.firstChild) {
    const wie = el('input', { maxLength: 20, autocapitalize: 'none', spellcheck: false }), wat = el('input', { maxLength: 80, placeholder: 'Bijvoorbeeld: cap van Nabil' });
    v.append(el('h2', {}, 'Cadeaus'), el('p', { class: 'hint' }, 'Adressen blijven verborgen tot je op Toon adres klikt. Doe dat nooit als dit scherm op stream staat.'), el('ul', { class: 'pl', id: 'admCads' }),
      el('details', {}, el('summary', {}, el('b', {}, 'Zelf een cadeau geven')), el('div', { style: 'display:grid;gap:12px;margin-top:12px' }, el('label', {}, 'Gebruikersnaam', wie), el('label', {}, 'Cadeau', wat),
        knop('Geef cadeau', 'org', async () => {
          const naam = wie.value.trim(), prize = wat.value.trim(); if (!naam || !prize) throw nl('Vul een gebruikersnaam en een cadeau in.');
          const s = await getDoc(doc(db, 'usernames', naam.toLowerCase())); if (!s.exists()) throw nl('Deze gebruikersnaam bestaat niet.');
          await setDoc(doc(db, 'prizes', 'los_' + nieuwSid()), { uid: s.data().uid, username: naam, prize, status: 'open', at: serverTimestamp(), statusAt: serverTimestamp() });
          wie.value = wat.value = ''; meld('Gelukt. ' + naam + ' krijgt het cadeau te zien.');
        }))));
  }
  const rang = { klaar: 0, ja: 1, open: 2, verstuurd: 3, nee: 4 };
  const L = [...adminCads].sort((a, b) => rang[a.status] - rang[b.status] || tijd(b) - tijd(a));
  $('admCads').replaceChildren(...(L.length ? L.map(c => {
    const [t, k] = STATUS[c.status] || [c.status, ''], a = adressen[c.id];
    return el('li', {}, el('b', {}, c.username + ': ' + c.prize), el('span', { class: 'pil ' + k }, t),
      c.status === 'klaar' && knop(a ? 'Verberg adres' : 'Toon adres', 'alt s', async () => {
        if (a) delete adressen[c.id]; else { const s = await getDoc(doc(db, 'addresses', c.uid)); if (!s.exists()) throw nl('Deze speler heeft zijn adres gewist.'); const d = s.data(); adressen[c.id] = d.naam + '\n' + d.straat + ' ' + d.nummer + '\n' + d.postcode + '  ' + d.plaats + '\n' + (d.land === 'BE' ? 'België' : 'Nederland'); }
        tekenAdminCad();
      }),
      c.status === 'klaar' && knop('Verstuurd', 'ok s', () => { delete adressen[c.id]; return zetCadeau(c, 'verstuurd'); }),
      ['open', 'nee'].includes(c.status) && knop('Verwijder', 'alt s', () => deleteDoc(doc(db, 'prizes', c.id))),
      a && el('div', {}, a));
  }) : [el('li', { class: 'none' }, 'Nog geen cadeaus gegeven.')]));
}

/* ---------- start ---------- */
if (!ready) { $('v-laden').firstElementChild.textContent = 'Accounts komen er zo aan. Probeer het later nog eens!'; }
else { auth.languageCode = 'nl'; onAuthStateChanged(auth, () => { if (!bezig) { $('v-admin').dataset.mode = ''; route().catch(e => { toon('laden'); meld(foutTekst(e), true); }); } }); }
