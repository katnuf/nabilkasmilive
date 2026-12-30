// Losse plaatjes voor wat de telefoon zelf tekent (finale en Ooglapjes), gemaakt uit de 3D-modellen met scripts/piratenruzie/sprites.py. Ze worden pas opgehaald als ze nodig zijn.
const L = {};
export function los(n) { let p = L[n]; if (!p) { p = L[n] = new Image(); p.decoding = 'async'; p.src = n === 'noot' ? 'beeld/noot.webp?v=44' : `staand/los/${n}.webp?v=44`; } return p.complete && p.naturalWidth ? p : null; }
export const haalLos = lijst => lijst.forEach(los);
/* dikke letters met een inktrand, zoals op de stream */
export function letter(x, t, X, Y, maat, kleur = '#ffd23a', rand = .26) { x.font = `900 ${maat}px Grand, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = maat * rand; x.strokeStyle = '#1d2150'; x.strokeText(t, X, Y); x.fillStyle = kleur; x.fillText(t, X, Y); }
