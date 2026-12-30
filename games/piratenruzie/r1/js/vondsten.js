// Wat er in de schatkist kan zitten (finale). Los van de 3D, want de telefoons gebruiken deze lijst ook.
const I = s => `<svg viewBox="0 0 64 64" fill="none" stroke="#1d2150" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${s}</svg>`;
/* nu: gebeurt meteen op de boot; anders geldt het voor het volgende schot. kan: alleen als het zin heeft */
export const VONDST = {
  extra: { goed: 1, nu: 1, kop: 'Extra kokosnoot', uit: 'Jullie krijgen er een schot bij.', noot: '+1', kan: () => true },
  reus: { goed: 1, kop: 'Reuzennoot', uit: 'Het volgende schot telt voor twee treffers.', noot: '×2', kan: t => t.noten > 0 },
  heel: { goed: 1, nu: 1, kop: 'Timmerman', uit: 'Eén treffer op jullie boot wordt gerepareerd.', kan: t => t.stuk > 0, beeld: I('<path d="M12 52 36 28" stroke="#1d2150" stroke-width="13"/><path d="M12 52 36 28" stroke="#c98148" stroke-width="6"/><path d="M27 19 40 6l18 18-13 13z" fill="#cfd8e6"/><path d="m33 13 18 18"/>') },
  kijker: { goed: 1, kop: 'Toverkijker', uit: 'Bij het volgende schot zie je waar de noot landt.', kan: t => t.noten > 0, beeld: I('<path d="m6 40 28-16 7 12-28 16z" fill="#c98148"/><path d="m34 24 17-10 9 15-19 7z" fill="#ffc53a"/><path d="M22 47v11M22 47l-8 11M22 47l9 11"/>') },
  schild: { goed: 1, nu: 1, kop: 'Zeepbel', uit: 'De volgende treffer op jullie boot ketst af.', kan: t => !t.schild, beeld: I('<circle cx="32" cy="32" r="25" fill="#bfeefa"/><path d="M17 27c2-6 7-10 13-11" stroke="#fff" stroke-width="6"/><circle cx="43" cy="43" r="3" fill="#fff" stroke="none"/>') },
  steel: { goed: 0, nu: 1, kop: 'Dief!', uit: 'Een meeuw pikt een kokosnoot van jullie.', plaat: 'meeuw', kan: t => t.noten > 0 },
  slap: { goed: 0, kop: 'Slap elastiek', uit: 'Het volgende schot gaat minder ver.', kan: t => t.noten > 0, beeld: I('<path d="M32 60V38M32 38 14 24V8M32 38l18-14V8" stroke-width="12"/><path d="M32 60V38M32 38 14 24V8M32 38l18-14V8" stroke="#e0352b" stroke-width="5"/><path d="M14 12c4 26 32 26 36 0" stroke="#1d2150"/>') },
  lek: { goed: 0, nu: 1, kop: 'Lek!', uit: 'Jullie boot verliest een leven.', kan: (t, n) => t.stuk < n - 1, beeld: I('<path d="M32 5c12 16 19 25 19 35a19 19 0 0 1-38 0C13 30 20 21 32 5z" fill="#4fc3e8"/><path d="M22 41c1 6 5 10 11 10" stroke="#fff"/>') },
  mist: { goed: 0, kop: 'Dichte mist', uit: 'Het volgende schot is zonder bolletjes.', kan: t => t.noten > 0, beeld: I('<path d="M17 34a11 11 0 0 1 1-22 15 15 0 0 1 28 3 10 10 0 0 1 1 19z" fill="#fff"/><path d="M8 45h34M50 45h6M14 56h8M30 56h26"/>') },
  woest: { goed: 0, kop: 'Woeste zee', uit: 'Bij het volgende schot schommelt jullie boot.', kan: t => t.noten > 0, beeld: I('<path d="M4 44c0-22 14-34 30-30 12 3 14 17 4 19-6 1-9-4-7-8-9 1-10 13 0 17 9 3 20 1 29-6v20H4z" fill="#4fc3e8"/>') },
};
export const NIKS = { goed: 0, niks: 1, kop: 'Oude sok', uit: 'Er zat niks in. Alleen een stinksok.', beeld: I('<path d="M22 6h18v28l12 9c7 6 1 17-8 15L24 47c-3-2-3-5-2-8z" fill="#ffc53a"/><path d="M22 15h18"/>') };
