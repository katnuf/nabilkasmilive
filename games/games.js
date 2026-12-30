/* Lijst met spellen in het admin-paneel. Nieuw spel: zet het in games/<id>/index.html en voeg hier een regel toe.
   url leeg = alleen de wachtruimte met join-verzoeken, zonder spelscherm. logo is optioneel (transparant).
   desc zien kijkers die willen joinen, kort staat op de kaart in het admin-paneel. binnenkort: true = wel op de kaart, nog niet te launchen. */
export const GAMES = [
  { id: 'miljonair', title: 'Wie wil een Millie?', kort: '11 vragen, van 1.000 tot een millie snorren.', desc: '11 vragen, van 1.000 tot een millie snorren. Camera en microfoon zijn verplicht en je komt live in beeld.', url: 'games/milli/', logo: 'games/milli/logo.webp' },
  { id: 'drerrie', title: 'De Slimste Drerrie', kort: '3 spelers, 3 rondes en één winnaar.', desc: '3 spelers, 3 rondes: vragen, de puzzel en de finale. Camera en microfoon zijn verplicht en je komt live in beeld.', url: 'games/drerrie/', logo: 'games/logo/drerrie.webp' },
  { id: 'snor', title: 'Wie is de Snor?', kort: '5 tot 10 spelers, en één saboteert stiekem de pot.', desc: '5 tot 10 spelers. Eén van jullie is de snor en saboteert stiekem de pot. Ontdek jij wie het is? Camera en microfoon zijn verplicht en je komt live in beeld.', url: 'games/snor/', logo: 'games/logo/snor.webp' },
  { id: 'snitch', title: 'De Snitch', kort: '6 tot 12 boeven, en een paar verlinken de rest.', desc: '6 tot 12 spelers. Jullie hebben een bank overvallen, maar een paar boeven verlinken de rest bij de politie. Ontdek jij wie de snitches zijn? Camera en microfoon zijn verplicht en je komt live in beeld.', url: 'games/snitch/', logo: 'games/logo/snitch.webp' },
  { id: 'piratenruzie', title: 'Piratenruzie', kort: '4 spelers, 2 teams, 5 rondes en een zeeslag.', desc: '4 spelers in 2 teams van 2. Vijf korte rondes, en daarna schieten jullie met kokosnoten op elkaars boot. Camera en microfoon zijn verplicht en je komt live in beeld.', url: 'games/piratenruzie/', logo: 'games/logo/piratenruzie.webp' }
];
