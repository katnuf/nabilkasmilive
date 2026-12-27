/* Lijst met spellen in het admin-paneel. Nieuw spel: zet het in games/<id>/index.html en voeg hier een regel toe.
   url leeg = alleen de wachtruimte met join-verzoeken, zonder spelscherm. logo is optioneel. */
export const GAMES = [
  { id: 'miljonair', title: 'Wie wil een Millie?', desc: '11 vragen, van 1.000 tot een millie snorren. Camera en microfoon zijn verplicht en je komt live in beeld.', url: 'games/milli/', logo: 'games/milli/logo.webp' },
  { id: 'drerrie', title: 'De Slimste Drerrie', desc: '3 spelers, 3 rondes: vragen, de puzzel en de finale. Camera en microfoon zijn verplicht en je komt live in beeld.', url: 'games/drerrie/', logo: 'games/drerrie/logo.webp' }
];
