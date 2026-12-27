// Vragenlijst van "Wie wil een millie" versleutelen of weer openen. De repo is openbaar, dus zet NOOIT vragen.txt in de repo.
//   MILLI_CODE=... node scripts/milli-vragen.mjs open  > vragen.txt      (huidige lijst eruit halen)
//   MILLI_CODE=... node scripts/milli-vragen.mjs dicht < vragen.txt      (nieuwe lijst erin zetten)
//   Met 'extra' erachter (open extra / dicht extra) gaat het om extra.js: vragen die het spel toevoegt aan de lijst in de database.
// Regels: "# niveau" en daaronder "vraag|goed antwoord|fout|fout|fout".
import { readFileSync, writeFileSync } from 'node:fs';
const EXTRA = process.argv[3] === 'extra', F = new URL(EXTRA ? '../games/milli/extra.js' : '../games/milli/vragen.js', import.meta.url), code = (process.env.MILLI_CODE || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), N = 600000;
if (code.length < 12) { console.error('Zet MILLI_CODE (de regiecode).'); process.exit(1); }
const b64 = u => Buffer.from(u).toString('base64'), key = async (s, n) => crypto.subtle.deriveKey({ name: 'PBKDF2', salt: s, iterations: n, hash: 'SHA-256' }, await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
if (process.argv[2] === 'dicht') {
  const L = []; for (const r of readFileSync(0, 'utf8').split('\n')) { if (!r.trim()) continue; if (r[0] === '#') { L.push([]); continue; } const p = r.trim().split('|'); if (p.length !== 5 || new Set(p).size !== 5) throw Error('Foute regel: ' + r); L.at(-1).push(p); }
  if (L.length !== 11 || L.some(l => l.length < 2)) throw Error('Er moeten 11 niveaus zijn met minstens 2 vragen.');
  const s = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(s, N), new TextEncoder().encode(JSON.stringify(L)));
  writeFileSync(F, `// Versleutelde vragenlijst, zie scripts/milli-vragen.mjs\nwindow.${EXTRA ? 'MILLI_EXTRA' : 'MILLI_BANK'}=${JSON.stringify({ n: N, s: b64(s), iv: b64(iv), d: b64(d) })};\n`); console.error(L.flat().length + ' vragen versleuteld');
} else {
  const B = JSON.parse(readFileSync(F, 'utf8').match(/=(\{.*\});/)[1]), u = x => Buffer.from(x, 'base64');
  const L = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u(B.iv) }, await key(u(B.s), B.n), u(B.d))));
  console.log(L.map((l, i) => `# ${i + 1}\n` + l.map(q => q.join('|')).join('\n')).join('\n'));
}
