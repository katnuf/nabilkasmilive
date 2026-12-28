// Startlijst van "De Slimste Drerrie" versleutelen of weer openen. De repo is openbaar, dus zet NOOIT vragen.txt in de repo.
//   DRERRIE_CODE=... node scripts/drerrie-vragen.mjs open  > vragen.txt
//   DRERRIE_CODE=... node scripts/drerrie-vragen.mjs dicht oud.txt 3 < vragen.txt
// oud.txt = de vorige lijst, 3 = versienummer (ook VERSIE in games/drerrie/host.js ophogen). Het spel zet dan de nieuwe lijst in de
// database en houdt eigen vragen van Nabil. Dat gaat vanzelf, omdat de sleutel ook met de oude lijst zelf te openen is; anders vraagt het spel om de regiecode.
// Vorm: "# ronde 1" vraag | antwoord/ook goed   "# ronde 2" verband: a, b, c, d | verband: ... | verband: ...   "# finale" onderwerp | vijf antwoorden
import { readFileSync, writeFileSync } from 'node:fs';
const F = new URL('../games/drerrie/vragen.js', import.meta.url), code = (process.env.DRERRIE_CODE || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
if (code.length < 12) { console.error('Zet DRERRIE_CODE (de regiecode).'); process.exit(1); }
const b64 = u => Buffer.from(u).toString('base64'), u = x => Buffer.from(x, 'base64'), te = new TextEncoder(), rnd = n => crypto.getRandomValues(new Uint8Array(n));
const key = async (w, s, n) => crypto.subtle.deriveKey({ name: 'PBKDF2', salt: s, iterations: n, hash: 'SHA-256' }, await crypto.subtle.importKey('raw', te.encode(w), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
const aes = K => crypto.subtle.importKey('raw', K, 'AES-GCM', false, ['encrypt', 'decrypt']);
const lees = t => { const [r1, r2, r3] = t.split(/^# .*$/m).slice(1).map(x => x.trim()); if (!r3) throw Error('Er moeten drie delen zijn.'); return { r1, r2, r3 }; };
if (process.argv[2] === 'dicht') {
  const nieuw = lees(readFileSync(0, 'utf8')), oud = lees(readFileSync(process.argv[3], 'utf8')), versie = +process.argv[4], K = rnd(32), s = rnd(16), iv = rnd(12), k = {};
  for (const [naam, w, n] of [['code', code, 600000], ['r1', oud.r1, 100000], ['r2', oud.r2, 100000], ['r3', oud.r3, 100000]]) { const i = rnd(12); k[naam] = { n, iv: b64(i), d: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: i }, await key(w, s, n), K)) }; }
  const d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(K), te.encode(JSON.stringify({ ...nieuw, versie, oud })));
  writeFileSync(F, `// Versleutelde vragenlijst, zie scripts/drerrie-vragen.mjs\nwindow.DRERRIE_BANK=${JSON.stringify({ s: b64(s), k, iv: b64(iv), d: b64(d) })};\n`);
} else {
  const B = JSON.parse(readFileSync(F, 'utf8').match(/=(\{.*\});/)[1]), D = B.k.code;
  const K = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u(D.iv) }, await key(code, u(B.s), D.n), u(D.d));
  const L = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u(B.iv) }, await aes(K), u(B.d))));
  console.log(`# ronde 1\n${L.r1}\n# ronde 2\n${L.r2}\n# finale\n${L.r3}`);
}
